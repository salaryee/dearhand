import { NextResponse, type NextRequest } from 'next/server';
import { errorResponse, readJson } from '@/lib/gallery/http';
import { deleteHand, getHandPublicState } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * GET /api/hands/[code] — public state only (`active | hidden | deleted | missing`).
 * Used by middleware to answer HTTP 410 Gone for deleted codes, and by the archive card.
 */
export async function GET(_req: NextRequest, { params }: { params: { code: string } }) {
  const state = await getHandPublicState(params.code);
  return NextResponse.json({ code: params.code, state }, { headers: { 'Cache-Control': 'no-store' } });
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
