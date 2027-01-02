import { NextResponse, type NextRequest } from 'next/server';
import { errorResponse, readJson } from '@/lib/gallery/http';
import { readVid } from '@/lib/gallery/server-cookies';
import { deleteHand, getArchive, getHandCrown, getHandPublicState, getProgress } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * GET /api/hands/[code] — public state only (`active | hidden | deleted | missing`).
 * Used by middleware to answer HTTP 410 Gone for deleted codes, and by the archive card.
 *
 * With `?view=card` it also returns the archive card data (`archive`) and the visitor's vote
 * progress — the /h/[code] page reads this in mock mode, where only the API function sees new
 * uploads and votes (see lib/gallery/server-api.ts). The plain call stays state-only.
 */
export async function GET(req: NextRequest, { params }: { params: { code: string } }) {
  const state = await getHandPublicState(params.code);
  const headers = { 'Cache-Control': 'no-store' };
  if (req.nextUrl.searchParams.get('view') === 'card') {
    if (state !== 'active') {
      return NextResponse.json({ code: params.code, state, archive: null }, { headers });
    }
    const [archive, crown, progress] = await Promise.all([
      getArchive(params.code),
      getHandCrown(params.code),
      getProgress(readVid(req)),
    ]);
    return NextResponse.json({ code: params.code, state, archive, crown, progress }, { headers });
  }
  return NextResponse.json({ code: params.code, state }, { headers });
}

/** DELETE /api/hands/[code]  body: { token } — immediate delete, verified against the stored hash. */
export async function DELETE(req: NextRequest, { params }: { params: { code: string } }) {
  try {
    const body = await readJson(req);
    const token = typeof body.token === 'string' ? body.token : '';
    const ok = await deleteHand(params.code, token);
    if (!ok) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
