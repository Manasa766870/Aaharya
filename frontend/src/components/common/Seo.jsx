import { useEffect } from 'react'

export default function Seo({
  title,
  description,
  path,
  noindex = false,
  structuredData,
}) {
  useEffect(() => {
    document.title = title

    const setMeta = (name, content) => {
      let element = document.querySelector(`meta[name="${name}"]`)
      if (!element) {
        element = document.createElement('meta')
        element.setAttribute('name', name)
        document.head.appendChild(element)
      }
      element.setAttribute('content', content)
    }

    setMeta('description', description)
    setMeta('robots', noindex ? 'noindex,nofollow' : 'index,follow')
    setMeta('og:title', title)
    setMeta('og:description', description)
    setMeta('og:type', 'website')

    let canonical = document.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.setAttribute('rel', 'canonical')
      document.head.appendChild(canonical)
    }
    canonical.setAttribute('href', `${window.location.origin}${path || window.location.pathname}`)

    let schema = document.querySelector('script[data-aaharya-seo]')
    if (structuredData) {
      if (!schema) {
        schema = document.createElement('script')
        schema.setAttribute('type', 'application/ld+json')
        schema.setAttribute('data-aaharya-seo', 'true')
        document.head.appendChild(schema)
      }
      schema.textContent = JSON.stringify(structuredData)
    } else if (schema) {
      schema.remove()
    }
  }, [title, description, path, noindex, structuredData])

  return null
}
