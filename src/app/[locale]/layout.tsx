import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { Navbar, Footer } from '@/components/layout'
import { ConnectionKeepAlive } from '@/components/ConnectionKeepAlive'
import { StaleBuildBanner } from '@/components/StaleBuildBanner'
import { JsonLd } from '@/components/JsonLd'
import { LocaleHtmlAttributes } from '@/components/LocaleHtmlAttributes'
import { hasAuthCookie } from '@/lib/supabase/server'
import { hasLocale } from '@/lib/i18n/dictionaries'
import { LOCALES, type Locale } from '@/lib/seo/site'
import { organizationSchema, personSchema, websiteSchema } from '@/lib/seo/schema'

type Props = {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale: rawLocale } = await params

  // Without this any unknown first segment (`/sitemap.xml`, `/favicon.png`, a
  // typo) matches `[locale]` and dies inside the dictionary loader with a 500.
  if (!hasLocale(rawLocale)) notFound()

  const locale = rawLocale as Locale
  const dir = locale === 'ar' ? 'rtl' : 'ltr'

  // Cookie presence only: verifying the session here cost a Supabase round trip
  // on every page view, public pages included. The dashboard and every server
  // action verify the user for real.
  const isAuthenticated = await hasAuthCookie()

  return (
    <div dir={dir} className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      <LocaleHtmlAttributes locale={locale} dir={dir} />
      <JsonLd
        data={[organizationSchema(), websiteSchema(locale), personSchema(locale)]}
      />
      <ConnectionKeepAlive />
      <StaleBuildBanner />
      <Navbar isAuthenticated={isAuthenticated} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
