type JsonObject = Record<string, unknown>;

async function fetchJson(url: string): Promise<JsonObject | null> {
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
      headers: {
        Accept: 'application/json',
        'User-Agent': 'modern-speedtest/1.0',
      },
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as JsonObject;
  } catch {
    return null;
  }
}

function readString(data: JsonObject | null, keys: string[]): string {
  if (!data) {
    return '';
  }

  for (const key of keys) {
    const value = data[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }

  return '';
}

function readNestedString(data: JsonObject | null, path: string[]): string {
  if (!data) {
    return '';
  }

  let current: unknown = data;
  for (const key of path) {
    if (!current || typeof current !== 'object' || !(key in (current as JsonObject))) {
      return '';
    }
    current = (current as JsonObject)[key];
  }

  return typeof current === 'string' && current.trim().length > 0 ? current.trim() : '';
}

export interface NetworkIdentity {
  isp: string;
  ip: string;
}

export async function lookupNetworkIdentity(): Promise<NetworkIdentity> {
  const [ipify, ipapi, ipwho, ipinfo] = await Promise.all([
    fetchJson('https://api.ipify.org?format=json'),
    fetchJson('https://ipapi.co/json/'),
    fetchJson('https://ipwho.is/'),
    fetchJson('https://ipinfo.io/json'),
  ]);

  const ip =
    readString(ipapi, ['ip']) ||
    readString(ipwho, ['ip']) ||
    readString(ipinfo, ['ip']) ||
    readString(ipify, ['ip']);

  const isp =
    readString(ipapi, ['org', 'asn_org']) ||
    readNestedString(ipwho, ['connection', 'isp']) ||
    readNestedString(ipwho, ['connection', 'org']) ||
    readString(ipinfo, ['org']) ||
    'Unknown ISP';

  return { ip, isp };
}