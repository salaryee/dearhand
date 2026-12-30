import { NextResponse, type NextRequest } from 'next/server';
import { errorResponse, readJson } from '@/lib/gallery/http';
import { clientIpFromHeaders, consumeReportSlot, hashIp } from '@/lib/gallery/ratelimit';
import { ensureVid } from '@/lib/gallery/server-cookies';
import { reportHand, ServiceError } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * POST /api/reports  body: { handCode, reason? }
 * One report per visitor (session) AND per IP hash per hand; the IP is stored only as
 * sha256(date|scope|salt|ip). A simple in-memory hourly rate limit caps spam. 3 distinct
 * reporters auto-hide the hand.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await readJson(req);
    const handCode = typeof body.handCode === 'string' ? body.handCode : '';
    if (!handCode) throw new ServiceError('invalid_body', 400);
    const reason = typeof body.reason === 'string' ? body.reason : null;

    const ip = clientIpFromHeaders(req.headers);
    if (!consumeReportSlot(ip)) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    }
    const reporterIpHash = hashIp(ip, 'report');

    const res = NextResponse.json({});
    const vid = ensureVid(req, res);
    const result = await reportHand({ reporterId: vid, handCode, reason, reporterIpHash });
    return NextResponse.json(result, { headers: res.headers });
  } catch (e) {
    return errorResponse(e);
  }
}
