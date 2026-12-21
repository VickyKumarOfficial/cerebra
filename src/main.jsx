import React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import { research } from './research'
import { researchPath } from './seo'

const root = document.getElementById('root')
const url = new URL(location.href)
const legacy = research.find((item) => item.slug === url.searchParams.get('research'))
if (legacy && ['/', '/index.html'].includes(url.pathname)) {
  url.pathname = researchPath(legacy)
  url.searchParams.delete('research')
  location.replace(url)
} else {
  const path = url.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/')
  const app = <App path={path} />
  if (root.hasChildNodes()) hydrateRoot(root, app)
  else createRoot(root).render(app)
}
