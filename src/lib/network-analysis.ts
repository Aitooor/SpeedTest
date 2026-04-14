export type NetworkCapabilityTier = 'standard' | 'near-gigabit' | 'gigabit';
export type LatencyQualityTier = 'excellent' | 'good' | 'medium' | 'high' | 'unknown';
export type LatencyQualityProfile = 'general' | 'gaming' | 'video-calls' | 'streaming' | 'remote-work';

export interface NetworkAnalysisInput {
  downloadSpeed: number;
  uploadSpeed: number;
  bestDownloadSpeed?: number | null;
  bestUploadSpeed?: number | null;
}

export interface NetworkAnalysisResult {
  observedPeakMbps: number;
  scaleMaxMbps: 1000 | 10000;
  thresholdMbps: number;
  tier: NetworkCapabilityTier;
  supportsGigabit: boolean;
  isNearGigabit: boolean;
}

export interface NetworkHealthInput {
  downloadSpeed: number;
  uploadSpeed: number;
  latencyMs: number;
  jitterMs: number;
  packetLossPct: number;
  profile?: LatencyQualityProfile;
}

export interface NetworkHealthResult {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  profile: LatencyQualityProfile;
  latencyQuality: LatencyQualityTier;
  breakdown: {
    speed: number;
    latency: number;
    jitter: number;
    packetLoss: number;
  };
}

const GIGABIT_THRESHOLD_MBPS = 900;
const NEAR_GIGABIT_THRESHOLD_MBPS = 700;

const QUALITY_THRESHOLDS: Record<LatencyQualityProfile, { excellent: number; good: number; medium: number; high: number }> = {
  general: {
    excellent: 20,
    good: 40,
    medium: 80,
    high: 999,
  },
  gaming: {
    excellent: 10,
    good: 25,
    medium: 45,
    high: 999,
  },
  'video-calls': {
    excellent: 30,
    good: 60,
    medium: 100,
    high: 999,
  },
  streaming: {
    excellent: 35,
    good: 70,
    medium: 120,
    high: 999,
  },
  'remote-work': {
    excellent: 25,
    good: 50,
    medium: 90,
    high: 999,
  },
};

const SCORE_TARGETS: Record<LatencyQualityProfile, {
  downloadTarget: number;
  uploadTarget: number;
  latencyIdeal: number;
  latencyPoor: number;
  jitterIdeal: number;
  jitterPoor: number;
  lossIdeal: number;
  lossPoor: number;
}> = {
  general: {
    downloadTarget: 120,
    uploadTarget: 25,
    latencyIdeal: 20,
    latencyPoor: 120,
    jitterIdeal: 10,
    jitterPoor: 60,
    lossIdeal: 0.2,
    lossPoor: 6,
  },
  gaming: {
    downloadTarget: 60,
    uploadTarget: 15,
    latencyIdeal: 10,
    latencyPoor: 70,
    jitterIdeal: 6,
    jitterPoor: 30,
    lossIdeal: 0.1,
    lossPoor: 3,
  },
  'video-calls': {
    downloadTarget: 35,
    uploadTarget: 15,
    latencyIdeal: 25,
    latencyPoor: 150,
    jitterIdeal: 12,
    jitterPoor: 70,
    lossIdeal: 0.2,
    lossPoor: 4,
  },
  streaming: {
    downloadTarget: 50,
    uploadTarget: 12,
    latencyIdeal: 35,
    latencyPoor: 180,
    jitterIdeal: 15,
    jitterPoor: 90,
    lossIdeal: 0.3,
    lossPoor: 5,
  },
  'remote-work': {
    downloadTarget: 45,
    uploadTarget: 20,
    latencyIdeal: 20,
    latencyPoor: 120,
    jitterIdeal: 8,
    jitterPoor: 45,
    lossIdeal: 0.1,
    lossPoor: 3,
  },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function normalizeProfile(profile: LatencyQualityProfile | string | null | undefined): LatencyQualityProfile {
  return profile === 'gaming'
    || profile === 'video-calls'
    || profile === 'streaming'
    || profile === 'remote-work'
    || profile === 'general'
    ? profile
    : 'general';
}

function sanitizeSpeed(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

export function getLatencyQualityTier(
  latencyMs: number | null | undefined,
  profile?: LatencyQualityProfile,
): LatencyQualityTier {
  if (typeof latencyMs !== 'number' || !Number.isFinite(latencyMs) || latencyMs <= 0) {
    return 'unknown';
  }

  const thresholds = QUALITY_THRESHOLDS[normalizeProfile(profile)];

  if (latencyMs <= thresholds.excellent) {
    return 'excellent';
  }

  if (latencyMs <= thresholds.good) {
    return 'good';
  }

  if (latencyMs <= thresholds.medium) {
    return 'medium';
  }

  return 'high';
}

function scoreHigherBetter(value: number, target: number): number {
  if (!Number.isFinite(value) || value <= 0 || target <= 0) {
    return 0;
  }

  return clamp((value / target) * 100, 0, 100);
}

function scoreLowerBetter(value: number, ideal: number, poor: number): number {
  if (!Number.isFinite(value) || value < 0 || poor <= ideal) {
    return 0;
  }

  if (value <= ideal) {
    return 100;
  }

  if (value >= poor) {
    return 0;
  }

  const ratio = (value - ideal) / (poor - ideal);
  return clamp(100 - ratio * 100, 0, 100);
}

export function calculateNetworkHealth(input: NetworkHealthInput): NetworkHealthResult {
  const profile = normalizeProfile(input.profile);
  const targets = SCORE_TARGETS[profile];
  const latencyQuality = getLatencyQualityTier(input.latencyMs, profile);

  const speedScore =
    scoreHigherBetter(sanitizeSpeed(input.downloadSpeed), targets.downloadTarget) * 0.65
    + scoreHigherBetter(sanitizeSpeed(input.uploadSpeed), targets.uploadTarget) * 0.35;
  const latencyScore = scoreLowerBetter(input.latencyMs, targets.latencyIdeal, targets.latencyPoor);
  const jitterScore = scoreLowerBetter(input.jitterMs, targets.jitterIdeal, targets.jitterPoor);
  const packetLossScore = scoreLowerBetter(input.packetLossPct, targets.lossIdeal, targets.lossPoor);

  const weightedScore =
    speedScore * 0.35
    + latencyScore * 0.35
    + jitterScore * 0.2
    + packetLossScore * 0.1;

  const score = Number(clamp(weightedScore, 0, 100).toFixed(1));
  const grade: NetworkHealthResult['grade'] =
    score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 55 ? 'D' : 'F';

  return {
    score,
    grade,
    profile,
    latencyQuality,
    breakdown: {
      speed: Number(speedScore.toFixed(1)),
      latency: Number(latencyScore.toFixed(1)),
      jitter: Number(jitterScore.toFixed(1)),
      packetLoss: Number(packetLossScore.toFixed(1)),
    },
  };
}

export function analyzeNetworkCapability(input: NetworkAnalysisInput): NetworkAnalysisResult {
  const observedPeakMbps = Math.max(
    sanitizeSpeed(input.downloadSpeed),
    sanitizeSpeed(input.uploadSpeed),
    sanitizeSpeed(input.bestDownloadSpeed),
    sanitizeSpeed(input.bestUploadSpeed),
  );

  const supportsGigabit = observedPeakMbps >= GIGABIT_THRESHOLD_MBPS;
  const isNearGigabit = observedPeakMbps >= NEAR_GIGABIT_THRESHOLD_MBPS && observedPeakMbps < GIGABIT_THRESHOLD_MBPS;
  const tier: NetworkCapabilityTier = supportsGigabit ? 'gigabit' : isNearGigabit ? 'near-gigabit' : 'standard';

  return {
    observedPeakMbps: Number(observedPeakMbps.toFixed(2)),
    scaleMaxMbps: supportsGigabit ? 10000 : 1000,
    thresholdMbps: GIGABIT_THRESHOLD_MBPS,
    tier,
    supportsGigabit,
    isNearGigabit,
  };
}