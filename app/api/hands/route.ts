import { NextResponse, type NextRequest } from 'next/server';
import { errorResponse, readJson } from '@/lib/gallery/http';
import { ensureVid } from '@/lib/gallery/server-cookies';
import { commitVerifiedHand, ServiceError } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * POST /api/hands  body: { verifyId }
 * Commits a pending verified upload as a public hand.
 * Responds with { code, deleteToken } — the delete token is shown to the client only once
 * (the server keeps just its sha256 hash).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await readJson(req);
    const verifyId = typeof body.verifyId === 'string' ? body.verifyId : '';
    if (!verifyId) throw new ServiceError('verify_required', 400);

    const res = NextResponse.json({});
    const vid = ensureVid(req, res);
    const result = await commitVerifiedHand(vid, verifyId);
    return NextResponse.json(
      { code: result.code, deleteToken: result.deleteToken, hand: result.hand },
      { headers: res.headers },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
