import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const dynamic = 'force-static';

const size = { width: 1200, height: 630 };

const loadFont = async (file: string): Promise<ArrayBuffer> => {
  const buf = await readFile(path.join(process.cwd(), 'public', 'fonts', file));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
};

const CHIPS = ['명함 이메일 인증', '손등 · 자필 프로필', 'AI 매칭'];

export async function GET() {
  const [regular, bold, pen] = await Promise.all([
    loadFont('og-body-400.ttf'),
    loadFont('og-body-700.ttf'),
    loadFont('og-pen.ttf'),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          background: '#FAF8F5',
          padding: '52px 64px 44px',
          fontFamily: 'NotoKR',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: -110,
            top: -140,
            width: 420,
            height: 420,
            borderRadius: '50%',
            background: '#F7EDEE',
            display: 'flex',
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: 150,
            bottom: -190,
            width: 360,
            height: 360,
            borderRadius: '50%',
            background: '#F3ECE1',
            display: 'flex',
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                background: '#6B2C3F',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FBF6F5',
                fontSize: 26,
                fontFamily: 'Pen',
              }}
            >
              D
            </div>
            <div style={{ marginLeft: 13, fontSize: 23, fontWeight: 700, letterSpacing: '-0.6px', color: '#1A1A1D' }}>
              디어핸드
            </div>
            <div style={{ marginLeft: 9, fontSize: 17, color: '#A9805A', letterSpacing: '0.4px' }}>DearHand</div>
          </div>
          <div style={{ fontSize: 19, color: '#78716B', letterSpacing: '0.4px' }}>dearhand.com</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 58, fontFamily: 'Pen', color: '#6B2C3F' }}>
          <div style={{ fontSize: 78, lineHeight: 1.2 }}>얼굴보다 먼저,</div>
          <div style={{ fontSize: 78, lineHeight: 1.2 }}>손끝과 글씨로 건네는 안부</div>
        </div>

        <div style={{ marginTop: 24, fontSize: 27, lineHeight: 1.45, color: '#3F3B38', letterSpacing: '-0.4px' }}>
          명함 이메일로 직장만 인증하고, 손등과 자필로 먼저 마음을 건네요.
        </div>

        <div style={{ display: 'flex', alignItems: 'center', marginTop: 'auto' }}>
          {CHIPS.map((chip) => (
            <div
              key={chip}
              style={{
                display: 'flex',
                alignItems: 'center',
                height: 44,
                padding: '0 20px',
                marginRight: 10,
                borderRadius: 999,
                border: '1px solid #EAE3D9',
                background: '#FFFFFF',
                color: '#3F3B38',
                fontSize: 18,
                letterSpacing: '-0.2px',
              }}
            >
              {chip}
            </div>
          ))}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              height: 44,
              padding: '0 20px',
              borderRadius: 999,
              background: '#6B2C3F',
              color: '#FBF6F5',
              fontSize: 18,
              letterSpacing: '-0.2px',
            }}
          >
            2026 크리스마스 · 블라인드 소개팅
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'NotoKR', data: regular, weight: 400, style: 'normal' },
        { name: 'NotoKR', data: bold, weight: 700, style: 'normal' },
        { name: 'Pen', data: pen, weight: 400, style: 'normal' },
      ],
      headers: {
        'Cache-Control': 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800',
      },
    },
  );
}
