import { NextResponse, type NextRequest } from 'next/server';
import { errorResponse } from '@/lib/gallery/http';
import { ensureVid } from '@/lib/gallery/server-cookies';
import { getProgress, markSessionRef } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * GET /api/session?ref=<code>
 * Ensure the anonymous visitor id cookie, record a shared-link source (`?ref=`) on the session
 * (that visitor unlocks upload after 1 vote), and return vote progress.
 */
export async function GET(req: NextRequest) {
  try {
    const res = NextResponse.json({});
    const vid = ensureVid(req, res);
    const ref = req.nextUrl.searchParams.get('ref');
    if (ref) await markSessionRef(vid, ref);
    const progress = await getProgress(vid);
    return NextResponse.json({ progress }, { headers: res.headers });
  } catch (e) {
    return errorResponse(e);
  }
}
