import { SpeedTestResult } from '../types';

const STORAGE_KEY = 'speedTestResults';

type LegacySpeedTestResult = {
  speed?: number;
  latencyMs?: number;
  jitterMs?: number;
  packetLossPct?: number;
  isp?: string;
  timestamp?: string;
};

function normalizeResult(input: SpeedTestResult | LegacySpeedTestResult): SpeedTestResult {
  const legacySpeed =
    'speed' in input && typeof input.speed === 'number' ? input.speed : 0;
  const downloadSpeed =
    'downloadSpeed' in input && typeof input.downloadSpeed === 'number'
      ? input.downloadSpeed
      : legacySpeed;
  const uploadSpeed =
    'uploadSpeed' in input && typeof input.uploadSpeed === 'number'
      ? input.uploadSpeed
      : Number((downloadSpeed * 0.35).toFixed(2));
  const latencyMs =
    'latencyMs' in input && typeof input.latencyMs === 'number'
      ? input.latencyMs
      : 0;
  const jitterMs =
    'jitterMs' in input && typeof input.jitterMs === 'number'
      ? input.jitterMs
      : 0;
  const packetLossPct =
    'packetLossPct' in input && typeof input.packetLossPct === 'number'
      ? input.packetLossPct
      : 0;

  return {
    downloadSpeed,
    uploadSpeed,
    latencyMs,
    jitterMs,
    packetLossPct,
    isp: typeof input.isp === 'string' ? input.isp : 'Unknown ISP',
    timestamp: typeof input.timestamp === 'string' ? input.timestamp : new Date().toISOString(),
  };
}

export function getStoredResults(): SpeedTestResult[] {
  if (typeof window === 'undefined') {
    return [];
  }

  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as Array<SpeedTestResult | LegacySpeedTestResult>;
    if (!Array.isArray(parsed)) {
      return [];
    }

    const normalized = parsed.map(normalizeResult);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  } catch {
    return [];
  }
}

export function storeResult(result: SpeedTestResult): void {
  const current = getStoredResults();
  const next = [result, ...current].slice(0, 50);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export function clearStoredResults(): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem(STORAGE_KEY);
}

export function getBestResult(): SpeedTestResult | null {
  const results = getStoredResults();
  if (results.length === 0) {
    return null;
  }

  return results.reduce((best, current) => {
    return current.downloadSpeed > best.downloadSpeed ? current : best;
  });
}
