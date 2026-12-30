import { NextResponse } from 'next/server';
import { ServiceError } from './service';

export function errorResponse(e: unknown): NextResponse {
  if (e instanceof ServiceError) {
    return NextResponse.json({ error: e.code }, { status: e.status });
  }
  console.error('[gallery] unexpected error', e);
  return NextResponse.json({ error: 'internal' }, { status: 500 });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
