import { apiJson } from '../../../../lib/api-security';

export const runtime = 'nodejs';

export async function GET() {
  return apiJson(
    {
      status: 'ok',
      service: 'modern-speedtest-public-api',
      version: 'v1',
      timestamp: new Date().toISOString(),
    },
    200,
  );
}