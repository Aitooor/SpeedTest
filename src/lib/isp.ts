export async function fetchISP(): Promise<string> {
  try {
    const response = await fetch('/api/isp', { cache: 'no-store' });
    if (!response.ok) {
      return 'Unknown ISP';
    }

    const data = (await response.json()) as { isp?: string };
    return data.isp ?? 'Unknown ISP';
  } catch {
    return 'Unknown ISP';
  }
}
