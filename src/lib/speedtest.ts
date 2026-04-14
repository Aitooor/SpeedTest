export type SpeedTestPhase = 'warmup' | 'download' | 'upload' | 'finalizing';

export interface SpeedTestCallbacks {
  onPhaseChange: (phase: SpeedTestPhase) => void;
  onProgress: (progress: number) => void;
  onSpeedUpdate: (value: { downloadSpeed: number; uploadSpeed: number; latencyMs: number; jitterMs: number; packetLossPct: number }) => void;
}

export interface SpeedTestOptions {
  signal?: AbortSignal;
}

export interface SpeedTestResult {
  downloadSpeed: number;
  uploadSpeed: number;
  latencyMs: number;
  jitterMs: number;
  packetLossPct: number;
}

type LatencyMetrics = {
  latencyMs: number;
  jitterMs: number;
  packetLossPct: number;
};

const DOWN_ENDPOINT = 'https://speed.cloudflare.com/__down';
const UP_ENDPOINT = 'https://speed.cloudflare.com/__up';
const LATENCY_ENDPOINT = 'https://speed.cloudflare.com/cdn-cgi/trace';
const MAX_RANDOM_CHUNK_SIZE = 65_536;
const LATENCY_SAMPLE_ATTEMPTS = 5;

function nowMs(): number {
  return performance.now();
}

function mbpsFromBytesAndMs(bytes: number, elapsedMs: number): number {
  if (elapsedMs <= 0) {
    return 0;
  }
  return (bytes * 8) / (elapsedMs / 1000) / 1_000_000;
}

function withTimeoutSignal(timeoutMs: number): AbortSignal {
  return AbortSignal.timeout(timeoutMs);
}

function withCombinedSignal(timeoutMs: number, signal?: AbortSignal): AbortSignal {
  const timeoutSignal = withTimeoutSignal(timeoutMs);

  if (!signal) {
    return timeoutSignal;
  }

  return AbortSignal.any([timeoutSignal, signal]);
}

function throwIfAborted(signal?: AbortSignal): void {
  if (!signal?.aborted) {
    return;
  }

  throw signal.reason instanceof Error ? signal.reason : new DOMException('Aborted', 'AbortError');
}

function createUploadPayload(size: number): Uint8Array {
  const payload = new Uint8Array(size);

  for (let offset = 0; offset < size; offset += MAX_RANDOM_CHUNK_SIZE) {
    const end = Math.min(offset + MAX_RANDOM_CHUNK_SIZE, size);
    crypto.getRandomValues(payload.subarray(offset, end));
  }

  return payload;
}

async function measureLatency(callbacks: SpeedTestCallbacks, signal?: AbortSignal): Promise<LatencyMetrics> {
  const samples: number[] = [];
  let failedSamples = 0;

  for (let attempt = 0; attempt < LATENCY_SAMPLE_ATTEMPTS; attempt += 1) {
    throwIfAborted(signal);

    try {
      const started = nowMs();
      const response = await fetch(`${LATENCY_ENDPOINT}?seed=${Date.now()}-${attempt}`, {
        cache: 'no-store',
        mode: 'cors',
        signal: withCombinedSignal(4000, signal),
      });

      if (!response.ok) {
        failedSamples += 1;
        continue;
      }

      await response.text();
      const elapsed = nowMs() - started;
      samples.push(elapsed);
      const average = samples.reduce((total, value) => total + value, 0) / Math.max(samples.length, 1);
      const jitter = samples.length > 1
        ? samples.slice(1).reduce((total, value, index) => total + Math.abs(value - samples[index]), 0) / (samples.length - 1)
        : 0;
      callbacks.onProgress(0.02 + attempt * 0.012);
      callbacks.onSpeedUpdate({
        downloadSpeed: 0,
        uploadSpeed: 0,
        latencyMs: Number(average.toFixed(1)),
        jitterMs: Number(jitter.toFixed(1)),
        packetLossPct: Number(((failedSamples / LATENCY_SAMPLE_ATTEMPTS) * 100).toFixed(1)),
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }

      failedSamples += 1;
    }
  }

  if (samples.length === 0) {
    return { latencyMs: 0, jitterMs: 0, packetLossPct: 100 };
  }

  const average = samples.reduce((total, value) => total + value, 0) / samples.length;
  const jitter = samples.length > 1
    ? samples.slice(1).reduce((total, value, index) => total + Math.abs(value - samples[index]), 0) / (samples.length - 1)
    : 0;

  return {
    latencyMs: Number(average.toFixed(1)),
    jitterMs: Number(jitter.toFixed(1)),
    packetLossPct: Number(((failedSamples / LATENCY_SAMPLE_ATTEMPTS) * 100).toFixed(1)),
  };
}

async function runDownloadPhase(callbacks: SpeedTestCallbacks, durationMs: number, latency: LatencyMetrics, signal?: AbortSignal): Promise<number> {
  callbacks.onPhaseChange('download');

  const started = nowMs();
  let bytesTotal = 0;
  let speedMbps = 0;

  while (nowMs() - started < durationMs) {
    throwIfAborted(signal);

    const blockSize = 25_000_000;
    const t0 = nowMs();
    const response = await fetch(`${DOWN_ENDPOINT}?bytes=${blockSize}&seed=${Date.now()}`, {
      cache: 'no-store',
      mode: 'cors',
      signal: withCombinedSignal(7000, signal),
    });

    if (!response.ok) {
      throw new Error('Download endpoint unavailable');
    }

    const buffer = await response.arrayBuffer();
    const t1 = nowMs();
    const chunkBytes = buffer.byteLength;
    bytesTotal += chunkBytes;

    const chunkMbps = mbpsFromBytesAndMs(chunkBytes, t1 - t0);
    const avgMbps = mbpsFromBytesAndMs(bytesTotal, t1 - started);
    speedMbps = avgMbps * 0.72 + chunkMbps * 0.28;

    const progress = Math.min((t1 - started) / durationMs, 1);
    callbacks.onProgress(0.1 + progress * 0.5);
    callbacks.onSpeedUpdate({
      downloadSpeed: Number(speedMbps.toFixed(2)),
      uploadSpeed: 0,
      latencyMs: latency.latencyMs,
      jitterMs: latency.jitterMs,
      packetLossPct: latency.packetLossPct,
    });
  }

  return Number(speedMbps.toFixed(2));
}

async function runUploadPhase(
  callbacks: SpeedTestCallbacks,
  durationMs: number,
  baselineDownloadMbps: number,
  latency: LatencyMetrics,
  signal?: AbortSignal,
): Promise<number> {
  callbacks.onPhaseChange('upload');

  const started = nowMs();
  let bytesTotal = 0;
  let speedMbps = 0;

  while (nowMs() - started < durationMs) {
    throwIfAborted(signal);

    const blockSize = 2_000_000;
    const payload = createUploadPayload(blockSize);
    const payloadBuffer = payload.buffer.slice(
      payload.byteOffset,
      payload.byteOffset + payload.byteLength,
    ) as ArrayBuffer;

    const t0 = nowMs();
    const response = await fetch(`${UP_ENDPOINT}?seed=${Date.now()}`, {
      method: 'POST',
      cache: 'no-store',
      mode: 'cors',
      body: payloadBuffer,
      signal: withCombinedSignal(7000, signal),
    });

    if (!response.ok) {
      throw new Error('Upload endpoint unavailable');
    }

    await response.arrayBuffer().catch(() => undefined);
    const t1 = nowMs();

    bytesTotal += blockSize;
    const chunkMbps = mbpsFromBytesAndMs(blockSize, t1 - t0);
    const avgMbps = mbpsFromBytesAndMs(bytesTotal, t1 - started);
    speedMbps = avgMbps * 0.72 + chunkMbps * 0.28;

    const progress = Math.min((t1 - started) / durationMs, 1);
    callbacks.onProgress(0.65 + progress * 0.3);
    callbacks.onSpeedUpdate({
      downloadSpeed: baselineDownloadMbps,
      uploadSpeed: Number(speedMbps.toFixed(2)),
      latencyMs: latency.latencyMs,
      jitterMs: latency.jitterMs,
      packetLossPct: latency.packetLossPct,
    });
  }

  return Number(speedMbps.toFixed(2));
}

export async function runRealSpeedTest(callbacks: SpeedTestCallbacks, options: SpeedTestOptions = {}): Promise<SpeedTestResult> {
  const { signal } = options;

  throwIfAborted(signal);
  callbacks.onPhaseChange('warmup');
  callbacks.onProgress(0.05);

  await new Promise<void>((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      signal?.removeEventListener('abort', handleAbort);
      resolve();
    }, 450);

    const handleAbort = () => {
      window.clearTimeout(timeoutId);
      reject(signal?.reason instanceof Error ? signal.reason : new DOMException('Aborted', 'AbortError'));
    };

    signal?.addEventListener('abort', handleAbort, { once: true });
  });

  const latency = await measureLatency(callbacks, signal);
  callbacks.onProgress(0.08);

  const downloadSpeed = await runDownloadPhase(callbacks, 7000, latency, signal);
  let uploadSpeed = 0;

  try {
    uploadSpeed = await runUploadPhase(callbacks, 5500, downloadSpeed, latency, signal);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }

    uploadSpeed = 0;
    callbacks.onSpeedUpdate({
      downloadSpeed: Number(Math.max(0, downloadSpeed).toFixed(2)),
      uploadSpeed: 0,
      latencyMs: latency.latencyMs,
      jitterMs: latency.jitterMs,
      packetLossPct: latency.packetLossPct,
    });
  }

  callbacks.onPhaseChange('finalizing');
  callbacks.onProgress(1);

  return {
    downloadSpeed: Number(Math.max(0, downloadSpeed).toFixed(2)),
    uploadSpeed: Number(Math.max(0, uploadSpeed).toFixed(2)),
    latencyMs: latency.latencyMs,
    jitterMs: latency.jitterMs,
    packetLossPct: latency.packetLossPct,
  };
}
