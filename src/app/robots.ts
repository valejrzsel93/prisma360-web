import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/catalogo';
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin'] }], sitemap: `${SITE}/sitemap.xml` };
}
