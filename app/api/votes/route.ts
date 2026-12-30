import { NextResponse, type NextRequest } from 'next/server';
import { errorResponse, readJson } from '@/lib/gallery/http';
import { clientCountry, ensureVid } from '@/lib/gallery/server-cookies';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { castVote, ServiceError } from '@/lib/gallery/service';
import { isGender } from '@/lib/gallery/types';

export const dynamic = 'force-dynamic';

/**
 * POST /api/votes
 * body: { handA, handB, chosen: 'A' | 'B', voterGender?: 'F' | 'M' | null }
 * Records one blind vote (same-gender pair) and returns the reveal + updated progress.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await readJson(req);
    const handA = typeof body.handA === 'string' ? body.handA : '';
    const handB = typeof body.handB === 'string' ? body.handB : '';
    const chosen = body.chosen === 'A' || body.chosen === 'B' ? body.chosen : null;
    if (!handA || !handB || !chosen) throw new ServiceError('invalid_body', 400);

    const res = NextResponse.json({});
    const vid = ensureVid(req, res);
    const voterGender = isGender(body.voterGender) ? body.voterGender : null;

    const result = await castVote({
      voterId: vid,
      handA,
      handB,
      chosen,
      voterGender,
      voterCountry: clientCountry(req),
      locale: getServerLocale(),
    });
    return NextResponse.json(result, { headers: res.headers });
  } catch (e) {
    return errorResponse(e);
  }
}
