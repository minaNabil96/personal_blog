'use client'

import { useEffect } from 'react'

/**
 * Keeps `<html lang dir>` correct after a client-side language switch.
 *
 * The server renders the right attributes for the page that was requested, but
 * the root layout does not re-render when only the `[locale]` segment changes,
 * so without this the document would still claim the previous language.
 */
export function LocaleHtmlAttributes({
  locale,
  dir,
}: {
  locale: string
  dir: 'ltr' | 'rtl'
}) {
  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = dir
  }, [locale, dir])

  return null
}
