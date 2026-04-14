import { NextRequest } from 'next/server';
import { apiJson, requirePublicApiAccess } from '../../../../../lib/api-security';
import { lookupNetworkIdentity } from '../../../../../lib/isp-service';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const access = requirePublicApiAccess(request, 'network-identity');
  if (!access.ok) {
    return access.response;
  }

  const identity = await lookupNetworkIdentity();

  return apiJson(
    {
      data: identity,
      meta: {
        scope: 'network-identity',
      },
    },
    200,
    access.requestId,
    access.rateLimit,
  );
}