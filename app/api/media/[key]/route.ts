import { NextResponse } from 'next/server';
import { getStorage } from '@/lib/gallery/storage';

export const dynamic = 'force-dynamic';

/** Serves images saved by the mock storage adapter (`.data/uploads/<key>`). */
export async function GET(_req: Request, { params }: { params: { key: string } }) {
  const img = await getStorage().readImage(params.key);
  if (!img) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  return new NextResponse(new Uint8Array(img.buffer), {
    status: 200,
    headers: {
      'Content-Type': img.contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
