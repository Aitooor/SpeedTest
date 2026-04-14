import { NextResponse } from 'next/server';
import { lookupNetworkIdentity } from '../../../lib/isp-service';

export async function GET() {
    const identity = await lookupNetworkIdentity();

    return NextResponse.json(
        {
            isp: identity.isp,
            ip: identity.ip,
        },
        { status: 200 },
    );
}