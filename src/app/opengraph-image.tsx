import { ImageResponse } from 'next/og';

export const alt = 'LeanMenu — Healthier recipes, checked against your allergies';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#faf6ec',
          padding: '64px',
          color: '#2c2a22',
          fontFamily: 'system-ui, sans-serif',
          border: '18px solid #e7ead1',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            style={{
              width: '60px',
              height: '60px',
              borderRadius: '16px',
              backgroundColor: '#e7ead1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '30px',
              color: '#3a441c',
              fontWeight: 800,
            }}
          >
            L
          </div>
          <div style={{ fontSize: '32px', fontWeight: 700, color: '#3a441c' }}>LeanMenu</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '920px' }}>
          <div style={{ fontSize: '64px', fontWeight: 800, lineHeight: 1.08, color: '#2c2a22' }}>
            Healthier recipes, checked against your allergies.
          </div>
          <div style={{ fontSize: '28px', lineHeight: 1.35, color: '#55503f' }}>
            Real ingredient-weight nutrition, smart swaps, meal planning, and instant photo scans.
          </div>
        </div>

        <div style={{ display: 'flex', gap: '14px' }}>
          {['Allergy-checked', 'Calculated nutrition', 'Free early access'].map((label) => (
            <div
              key={label}
              style={{
                backgroundColor: '#3a441c',
                color: '#faf6ec',
                padding: '12px 24px',
                borderRadius: '999px',
                fontSize: '22px',
                fontWeight: 600,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
