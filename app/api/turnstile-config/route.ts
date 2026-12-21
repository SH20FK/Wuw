import { NextRequest, NextResponse } from 'next/server';

const cleanKey = (key: string | undefined): string => {
  if (!key) return '';
  return key.trim().replace(/^['"]|['"]$/g, '');
};

export async function GET(req: NextRequest) {
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
  
  const isProd = host.includes('sh20fk.ru');
  
  const rawSiteKey = cleanKey(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
  const rawSecretKey = cleanKey(process.env.TURNSTILE_SECRET_KEY);

  const isSiteKeyConfigured = rawSiteKey && !rawSiteKey.startsWith('1x');
  const isSecretKeyConfigured = rawSecretKey && !rawSecretKey.startsWith('1x');
  
  const useProdKeys = isProd && isSiteKeyConfigured && isSecretKeyConfigured;
  
  const siteKey = useProdKeys ? rawSiteKey : '1x00000000000000000000BB';
    
  return NextResponse.json({ siteKey });
}
