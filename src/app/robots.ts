import type { MetadataRoute } from 'next'
import { isDemoMode } from '@/demo/demo-mode'

export default function robots(): MetadataRoute.Robots {
  return { rules: isDemoMode ? { userAgent: '*', allow: '/' } : { userAgent: '*', disallow: '/' } }
}
