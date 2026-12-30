import { NextResponse, type NextRequest } from 'next/server';
import { errorResponse, readJson } from '@/lib/gallery/http';
import { verifyHand } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * POST /api/hands/verify
 * body: { imageDataUrl, country, ageBand, gender, handType, locale, mockScenario? }
 * One bundled Vision AI call: ① back of a hand ② clean & safe ③ not a screen/print re-photo
 * + the warm one-liner (generated once). On pass, the result is held pending (15 min)
 * and committed by POST /api/hands with { verifyId }.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await readJson(req);
    const result = await verifyHand({
      imageDataUrl: typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '',
      country: typeof body.country === 'string' ? body.country : '',
      ageBand: typeof body.ageBand === 'string' ? body.ageBand : '',
      gender: typeof body.gender === 'string' ? body.gender : '',
      handType: typeof body.handType === 'string' ? body.handType : '',
      locale: typeof body.locale === 'string' ? body.locale : 'en',
      mockScenario: typeof body.mockScenario === 'string' ? body.mockScenario : null,
    });
    return NextResponse.json(result);
  } catch (e) {
    return errorResponse(e);
  }
}
