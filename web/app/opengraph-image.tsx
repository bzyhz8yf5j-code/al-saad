import { ImageResponse } from 'next/og';

export const alt = 'السعد — وقف رقمي وأثرٌ باقٍ';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          direction: 'rtl',
          padding: '72px 82px',
          color: '#f7f1e6',
          background:
            'radial-gradient(circle at 82% 14%, rgba(212,175,55,.24), transparent 30%), linear-gradient(145deg, #0f684f 0%, #0b3d2e 52%, #06130f 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <div
            style={{
              width: 92,
              height: 92,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 28,
              border: '2px solid rgba(226,191,88,.75)',
              color: '#e2bf58',
              fontSize: 56,
              fontWeight: 800,
            }}
          >
            س
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>السعد</div>
            <div style={{ marginTop: 10, color: '#e2bf58', fontSize: 25, fontWeight: 700 }}>
              وقف رقمي وأثرٌ باقٍ
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 920 }}>
          <div style={{ fontSize: 42, fontWeight: 750, lineHeight: 1.45 }}>
            القرآن والصلاة والذكر والدعاء والصحبة النافعة في تجربة عربية واحدة
          </div>
          <div style={{ marginTop: 26, color: '#d8e4dc', fontSize: 24 }}>
            alsaad.app
          </div>
        </div>
      </div>
    ),
    size,
  );
}
