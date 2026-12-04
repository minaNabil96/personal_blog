import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import '@fontsource/tajawal/400.css'
import '@fontsource/tajawal/700.css'
import './globals.css'
import Providers from '@/components/providers'
import { AUTHOR_NAME, DEFAULT_LOCALE, HTML_LANG, SITE_NAME, SITE_URL, isLocale } from '@/lib/seo/site'

const defaultOgImage = `${SITE_URL}/og-default.png`

/**
 * Any metadata field named here is inherited by every page, so pages only
 * declare their own title/description/canonical (see `lib/seo/metadata.ts`).
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    template: `%s | ${SITE_NAME}`,
    default: SITE_NAME,
  },
  description: `${AUTHOR_NAME}'s personal blog about programming, technology, and AI`,
  applicationName: SITE_NAME,
  authors: [{ name: AUTHOR_NAME, url: `${SITE_URL}/en/about` }],
  creator: AUTHOR_NAME,
  publisher: AUTHOR_NAME,
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: `${AUTHOR_NAME}'s personal blog about programming, technology, and AI`,
    images: [
      {
        url: defaultOgImage,
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: `${AUTHOR_NAME}'s personal blog about programming, technology, and AI`,
    images: [defaultOgImage],
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION,
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/a_png_logo_for_tech_an.png', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-icon.png',
  },
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The root layout cannot read route params, so the proxy forwards the locale
  // as a request header. Without it /ar renders with lang="en", which search
  // engines read as "this page is English".
  const requestHeaders = await headers()
  const headerLocale = requestHeaders.get('x-locale')
  const locale = isLocale(headerLocale) ? headerLocale : DEFAULT_LOCALE

  return (
    <html
      lang={HTML_LANG[locale]}
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      className="antialiased"
    >
      <body className="min-h-screen font-['Tajawal',sans-serif]">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
