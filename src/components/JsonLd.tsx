/**
 * `JSON.stringify` output is safe inside a <script> only after escaping `<`,
 * which would otherwise allow `</script>` in post content to break out.
 */
export function JsonLd({ data }: { data: unknown }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c')
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
