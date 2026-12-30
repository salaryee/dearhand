import { NextResponse, type NextRequest } from 'next/server';
import { errorResponse } from '@/lib/gallery/http';
import { readVid } from '@/lib/gallery/server-cookies';
import { getPair } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/** GET /api/pair?exclude=code1,code2 — next same-gender blind pair (never the voter's own hand). */
export async function GET(req: NextRequest) {
  try {
    const excludeParam = req.nextUrl.searchParams.get('exclude') ?? '';
    const exclude = excludeParam
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.length <= 40)
      .slice(0, 24);
    const pair = await getPair(readVid(req), exclude);
    return NextResponse.json({ pair }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return errorResponse(e);
  }
}
