const prod = process.env.NODE_ENV === 'production';
// Política de contenido: solo recursos propios y el proyecto Supabase (fotos, API, panel). Next.js requiere scripts/estilos en línea.
const csp = [
  "default-src 'self'", `script-src 'self' 'unsafe-inline'${prod ? '' : " 'unsafe-eval'"}`, "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co", "font-src 'self' data:", "connect-src 'self' https://*.supabase.co",
  "frame-ancestors 'self'", "base-uri 'self'", "form-action 'self'", "object-src 'none'", ...(prod ? ['upgrade-insecure-requests'] : []),
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' }],
  },
  async headers() {
    return [{ source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }, { source: '/(.*)', headers: [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ] }];
  },
};
module.exports = nextConfig;
