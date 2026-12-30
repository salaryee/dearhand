import { NextResponse, type NextRequest } from 'next/server';
import { errorResponse } from '@/lib/gallery/http';
import { ensureVid } from '@/lib/gallery/server-cookies';
import { getProgress } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/** GET /api/session — ensure the anonymous visitor id cookie and return vote progress. */
export async function GET(req: NextRequest) {
  try {
    const res = NextResponse.json({});
    const vid = ensureVid(req, res);
    const progress = await getProgress(vid);
    return NextResponse.json({ progress }, { headers: res.headers });
  } catch (e) {
    return errorResponse(e);
  }
}
