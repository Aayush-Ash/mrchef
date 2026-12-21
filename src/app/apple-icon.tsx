import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#e7ead1',
          borderRadius: '36px',
          color: '#3a441c',
          fontSize: '96px',
          fontWeight: 800,
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        L
      </div>
    ),
    { ...size },
  );
}
