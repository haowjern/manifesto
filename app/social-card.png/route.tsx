import { readFileSync } from 'node:fs';
import { ImageResponse } from 'next/og';
import { defaultLocale, localeConfig } from '../i18n/messages';
import { socialCard } from '../social-card';

export const dynamic = 'force-static';

const tokens = readFileSync('app/tokens.css', 'utf8');

function color(token: string): string {
  const hex = tokens.match(new RegExp(`--${token}:\\s*(#[a-f0-9]{3,6});`, 'i'))?.[1];
  if (!hex) throw new Error(`Missing social card color token: ${token}`);
  return hex;
}

export function GET() {
  const { title, description } = localeConfig(defaultLocale).messages;
  const red = color('flag-red');
  const yellow = color('flag-yellow');

  return new ImageResponse(
    (
      <div style={{
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        width: '100%', height: '100%', padding: '68px 90px',
        background: color('header-surface'), color: color('header-text'),
      }}>
        <div style={{ width: 90, height: 7, background: yellow, marginBottom: 28 }} />
        <div style={{ fontSize: 90, fontWeight: 700, lineHeight: 1.05, maxWidth: 850 }}>
          {title}
        </div>
        <div style={{ marginTop: 26, color: color('header-text-muted'), fontSize: 32, lineHeight: 1.35, maxWidth: 830 }}>
          {description}
        </div>
        <div style={{ display: 'flex', position: 'absolute', left: 0, right: 0, bottom: 0, height: 12 }}>
          <div style={{ width: '78%', background: red }} />
          <div style={{ width: '22%', background: yellow }} />
        </div>
      </div>
    ),
    { width: socialCard.width, height: socialCard.height },
  );
}
