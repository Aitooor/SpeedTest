import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

type RateLimitMeta = {
  limit: number;
  remaining: number;
  resetAt: number;
};

const rateLimitStore = new Map<string, RateLimitEntry>();
const DEFAULT_RATE_LIMIT = 60;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function getConfiguredApiKeys(): string[] {
  return (process.env.SPEEDTEST_API_KEYS ?? '')
    .split(',')
    .map((key) => key.trim())
    .filter(Boolean);
}

function extractApiKey(request: NextRequest): string {
  const headerKey = request.headers.get('x-api-key');
  if (headerKey) {
    return headerKey.trim();
  }

  const authHeader = request.headers.get('authorization') ?? '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }

  return '';
}

function isValidApiKey(candidate: string, allowedKeys: string[]): boolean {
  const candidateBuffer = Buffer.from(candidate);

  return allowedKeys.some((allowedKey) => {
    const allowedBuffer = Buffer.from(allowedKey);

    if (allowedBuffer.length !== candidateBuffer.length) {
      return false;
    }

    return timingSafeEqual(allowedBuffer, candidateBuffer);
  });
}

function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0]?.trim() || 'unknown';
  }

  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

function buildRateLimitKey(scope: string, clientIp: string, apiKey: string): string {
  const apiKeyFingerprint = createHash('sha256').update(apiKey).digest('hex').slice(0, 16);
  return `${scope}:${clientIp}:${apiKeyFingerprint}`;
}

function applyRateLimit(scope: string, clientIp: string, apiKey: string): RateLimitMeta | null {
  const limit = parsePositiveInt(process.env.SPEEDTEST_API_RATE_LIMIT, DEFAULT_RATE_LIMIT);
  const windowMs = parsePositiveInt(process.env.SPEEDTEST_API_RATE_LIMIT_WINDOW_MS, DEFAULT_RATE_LIMIT_WINDOW_MS);
  const now = Date.now();
  const key = buildRateLimitKey(scope, clientIp, apiKey);

  for (const [entryKey, entryValue] of rateLimitStore.entries()) {
    if (entryValue.resetAt <= now) {
      rateLimitStore.delete(entryKey);
    }
  }

  const entry = rateLimitStore.get(key);

  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { limit, remaining: limit - 1, resetAt: now + windowMs };
  }

  if (entry.count >= limit) {
    return null;
  }

  entry.count += 1;
  rateLimitStore.set(key, entry);

  return { limit, remaining: Math.max(limit - entry.count, 0), resetAt: entry.resetAt };
}

function baseHeaders(requestId: string, rateLimit?: RateLimitMeta): HeadersInit {
  const headers: Record<string, string> = {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-Request-Id': requestId,
  };

  if (rateLimit) {
    headers['X-RateLimit-Limit'] = String(rateLimit.limit);
    headers['X-RateLimit-Remaining'] = String(rateLimit.remaining);
    headers['X-RateLimit-Reset'] = new Date(rateLimit.resetAt).toISOString();
  }

  return headers;
}

export function apiJson(body: unknown, status = 200, requestId: string = randomUUID(), rateLimit?: RateLimitMeta) {
  return NextResponse.json(body, {
    status,
    headers: baseHeaders(requestId, rateLimit),
  });
}

export function apiError(status: number, code: string, message: string, requestId: string = randomUUID(), rateLimit?: RateLimitMeta) {
  return apiJson(
    {
      error: {
        code,
        message,
        requestId,
      },
    },
    status,
    requestId,
    rateLimit,
  );
}

export function requireJsonRequest(request: NextRequest, requestId: string) {
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return apiError(415, 'unsupported_media_type', 'Expected application/json request body.', requestId);
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength && Number.parseInt(contentLength, 10) > 8_192) {
    return apiError(413, 'payload_too_large', 'Request body is too large.', requestId);
  }

  return null;
}

export function requirePublicApiAccess(request: NextRequest, scope: string) {
  const requestId = randomUUID();
  const configuredKeys = getConfiguredApiKeys();

  if (configuredKeys.length === 0) {
    return {
      ok: false as const,
      response: apiError(503, 'api_not_configured', 'Public API is not configured on this deployment.', requestId),
    };
  }

  const providedKey = extractApiKey(request);
  if (!providedKey) {
    return {
      ok: false as const,
      response: apiError(401, 'missing_api_key', 'Provide an API key using x-api-key or Authorization: Bearer.', requestId),
    };
  }

  if (!isValidApiKey(providedKey, configuredKeys)) {
    return {
      ok: false as const,
      response: apiError(401, 'invalid_api_key', 'The provided API key is invalid.', requestId),
    };
  }

  const clientIp = getClientIp(request);
  const rateLimit = applyRateLimit(scope, clientIp, providedKey);
  if (!rateLimit) {
    return {
      ok: false as const,
      response: apiError(429, 'rate_limit_exceeded', 'Too many requests. Please retry later.', requestId),
    };
  }

  return {
    ok: true as const,
    requestId,
    clientIp,
    rateLimit,
  };
}