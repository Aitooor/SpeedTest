import { NextRequest } from 'next/server';
import {
  analyzeNetworkCapability,
  calculateNetworkHealth,
  getLatencyQualityTier,
  LatencyQualityProfile,
} from '../../../../../lib/network-analysis';
import { apiError, apiJson, requireJsonRequest, requirePublicApiAccess } from '../../../../../lib/api-security';

export const runtime = 'nodejs';

type AnalyzeRequestBody = {
  downloadSpeed?: unknown;
  uploadSpeed?: unknown;
  bestDownloadSpeed?: unknown;
  bestUploadSpeed?: unknown;
  latencyMs?: unknown;
  jitterMs?: unknown;
  packetLossPct?: unknown;
  qualityProfile?: unknown;
  isp?: unknown;
  timestamp?: unknown;
};

function readNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100_000) {
    throw new Error(`Invalid numeric field: ${fieldName}`);
  }

  return value;
}

function readOptionalNumber(value: unknown, fieldName: string): number | null {
  if (value == null) {
    return null;
  }

  return readNumber(value, fieldName);
}

function readQualityProfile(value: unknown): LatencyQualityProfile {
  if (value == null) {
    return 'general';
  }

  if (value === 'general' || value === 'gaming' || value === 'video-calls' || value === 'streaming' || value === 'remote-work') {
    return value;
  }

  throw new Error('Invalid qualityProfile. Use general, gaming, video-calls, streaming, or remote-work.');
}

export async function POST(request: NextRequest) {
  const access = requirePublicApiAccess(request, 'network-analyze');
  if (!access.ok) {
    return access.response;
  }

  const jsonRequirement = requireJsonRequest(request, access.requestId);
  if (jsonRequirement) {
    return jsonRequirement;
  }

  let body: AnalyzeRequestBody;

  try {
    body = (await request.json()) as AnalyzeRequestBody;
  } catch {
    return apiError(400, 'invalid_json', 'Request body must be valid JSON.', access.requestId, access.rateLimit);
  }

  try {
    const downloadSpeed = readNumber(body.downloadSpeed, 'downloadSpeed');
    const uploadSpeed = readNumber(body.uploadSpeed, 'uploadSpeed');
    const bestDownloadSpeed = body.bestDownloadSpeed == null ? null : readNumber(body.bestDownloadSpeed, 'bestDownloadSpeed');
    const bestUploadSpeed = body.bestUploadSpeed == null ? null : readNumber(body.bestUploadSpeed, 'bestUploadSpeed');
    const latencyMs = readOptionalNumber(body.latencyMs, 'latencyMs');
    const jitterMs = readOptionalNumber(body.jitterMs, 'jitterMs');
    const packetLossPct = readOptionalNumber(body.packetLossPct, 'packetLossPct');
    const qualityProfile = readQualityProfile(body.qualityProfile);
    const analysis = analyzeNetworkCapability({
      downloadSpeed,
      uploadSpeed,
      bestDownloadSpeed,
      bestUploadSpeed,
    });

    const latencyQuality = latencyMs === null ? null : getLatencyQualityTier(latencyMs, qualityProfile);
    const hasHealthInputs = latencyMs !== null && jitterMs !== null && packetLossPct !== null;
    const health = hasHealthInputs
      ? calculateNetworkHealth({
        downloadSpeed,
        uploadSpeed,
        latencyMs,
        jitterMs,
        packetLossPct,
        profile: qualityProfile,
      })
      : null;

    return apiJson(
      {
        data: {
          input: {
            downloadSpeed,
            uploadSpeed,
            bestDownloadSpeed,
            bestUploadSpeed,
            latencyMs,
            jitterMs,
            packetLossPct,
            qualityProfile,
            isp: typeof body.isp === 'string' ? body.isp.trim() || null : null,
            timestamp: typeof body.timestamp === 'string' ? body.timestamp : null,
          },
          analysis: {
            observedPeakMbps: analysis.observedPeakMbps,
            thresholdMbps: analysis.thresholdMbps,
            scaleMaxMbps: analysis.scaleMaxMbps,
            tier: analysis.tier,
            supportsGigabit: analysis.supportsGigabit,
            isNearGigabit: analysis.isNearGigabit,
            latencyQuality,
            health,
          },
        },
        meta: {
          scope: 'network-analyze',
          evaluatedAt: new Date().toISOString(),
        },
      },
      200,
      access.requestId,
      access.rateLimit,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid request body.';
    return apiError(400, 'invalid_payload', message, access.requestId, access.rateLimit);
  }
}