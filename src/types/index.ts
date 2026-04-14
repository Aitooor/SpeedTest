export interface SpeedTestResult {
  downloadSpeed: number;
  uploadSpeed: number;
  latencyMs: number;
  jitterMs: number;
  packetLossPct: number;
  isp: string;
  timestamp: string;
}