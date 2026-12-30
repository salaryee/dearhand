import { NextResponse, type NextRequest } from 'next/server';
import { errorResponse, readJson } from '@/lib/gallery/http';
import { getDict, isLocaleCode } from '@/lib/gallery/i18n';
import { clientIpFromHeaders, consumeVisionSlot } from '@/lib/gallery/ratelimit';
import { ServiceError, verifyHand } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * POST /api/hands/verify
 * body: { imageDataUrl, country, ageBand, gender, handType, locale, adultConfirmed, mockScenario? }
 * Guards: adultConfirmed must be true; image <= 500 KB decoded (413); per-IP daily limit (429)
 * and a global daily circuit breaker (503) protect the Vision AI budget.
 * One bundled Vision AI call: ① back of a hand ② clean & safe (adult only) ③ not a screen/print re-photo
 * + the warm one-liner (generated once). On pass, the result is held pending (15 min)
 * and committed by POST /api/hands with { verifyId }.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await readJson(req);
    const locale = isLocaleCode(body.locale) ? body.locale : 'en';
    const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '';

    // Cheap pre-checks first so rejected bodies never burn a Vision slot.
    if (body.adultConfirmed !== true) throw new ServiceError('adult_required', 400);
    if (!imageDataUrl.startsWith('data:image/')) throw new ServiceError('image_required', 400);

    const ip = clientIpFromHeaders(req.headers);
    const gate = consumeVisionSlot(ip);
    if (!gate.ok) {
      const dict = getDict(locale);
      const message = gate.code === 'vision_circuit_open' ? dict.upload.circuitOpen : dict.upload.ipLimit;
      return NextResponse.json({ error: gate.code, message }, { status: gate.status });
    }

    const result = await verifyHand({
      imageDataUrl,
      country: typeof body.country === 'string' ? body.country : '',
      ageBand: typeof body.ageBand === 'string' ? body.ageBand : '',
      gender: typeof body.gender === 'string' ? body.gender : '',
      handType: typeof body.handType === 'string' ? body.handType : '',
      locale,
      adultConfirmed: body.adultConfirmed === true,
      mockScenario: typeof body.mockScenario === 'string' ? body.mockScenario : null,
    });
    return NextResponse.json(result);
  } catch (e) {
    return errorResponse(e);
  }
}
