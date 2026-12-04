import { getDictionary } from '@/lib/i18n/dictionaries'
import AboutSection from '@/components/about/AboutSection'
import { pageMetadata } from '@/lib/seo/metadata'
import { DEFAULT_LOCALE, isLocale } from '@/lib/seo/site'
import type { Metadata } from 'next'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  return pageMetadata('about', '/about', isLocale(locale) ? locale : DEFAULT_LOCALE)
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params
  const dict = await getDictionary(locale as 'ar' | 'en' | 'ru')
  return <AboutSection dictionary={dict} />
}