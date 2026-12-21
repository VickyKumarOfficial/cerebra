import { pages } from './pages.js'
import { research } from './research.js'
import { posts, postPath } from './posts.js'

export const origin = 'https://www.cerebralabs.dev'
export const absolute = (path) => new URL(path, origin).href
export const researchPath = (item) => '/research/' + item.slug + '/'
export const routes = [
  ...Object.keys(pages).map((key) => key ? '/' + key + '/' : '/'),
  ...research.map(researchPath),
  ...posts.map(postPath),
]

export function metadata(path) {
  const post = posts.find((p) => postPath(p) === path)
  const study = research.find((s) => researchPath(s) === path)
  const page = post || study || pages[path.split('/')[1]]
  if (!page) throw new Error('Missing metadata for ' + path)
  const url = absolute(path)
  const title = page.title + ' | Cerebra Labs'
  const description = study?.summary || page.description
  const image = absolute(page.image || '/art/ink/share.jpg')
  const preview = post?.share ? absolute(post.share) : image
  const org = { '@id': origin + '/#organization' }
  const site = { '@id': origin + '/#website' }
  const graph = [
    { '@type': 'Organization', ...org, name: 'Cerebra Labs', url: absolute('/'), logo: absolute('/brand.png') },
    { '@type': 'WebSite', ...site, name: 'Cerebra Labs', url: absolute('/'), publisher: org },
    {
      '@type': path === '/blog/' ? 'CollectionPage' : 'WebPage',
      '@id': url + '#page', url, name: title, description, isPartOf: site, inLanguage: 'en',
    },
  ]
  if (post) {
    graph.push({
      '@type': 'BlogPosting', '@id': url + '#article', url, headline: post.title,
      description, image: post.share ? [image, preview] : image, datePublished: post.date, dateModified: post.updated || post.date,
      author: org, publisher: org, mainEntityOfPage: { '@id': url + '#page' },
      articleSection: post.topic, inLanguage: 'en',
    })
  }
  if (path === '/blog/') {
    graph.push({
      '@type': 'Blog', name: 'Cerebra Labs Robotics Journal', url, publisher: org,
      blogPost: posts.map((entry) => ({ '@type': 'BlogPosting', headline: entry.title, url: absolute(postPath(entry)) })),
    })
  }
  if (path !== '/') {
    const trail = [['Cerebra Labs', '/']]
    if (post) trail.push(['Robotics journal', '/blog/'])
    trail.push([page.title, path])
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: trail.map(([name, href], i) => ({
        '@type': 'ListItem', position: i + 1, name, item: absolute(href),
      })),
    })
  }
  return {
    title, url,
    names: {
      description, robots: 'index, follow, max-image-preview:large',
      'twitter:card': 'summary_large_image', 'twitter:title': title,
      'twitter:description': description, 'twitter:image': preview,
    },
    properties: {
      'og:site_name': 'Cerebra Labs', 'og:title': title, 'og:description': description,
      'og:url': url, 'og:type': post ? 'article' : 'website', 'og:image': preview,
      'og:image:alt': page.alt || 'Cerebra Labs. A robotic hand touches a vermilion sphere.',
      ...(post ? { 'article:published_time': post.date + 'T00:00:00Z', 'article:section': post.topic } : {}),
    },
    schema: { '@context': 'https://schema.org', '@graph': graph },
  }
}

// Only home and research pages change without a full document navigation.
export function syncHead(path) {
  const head = metadata(path)
  document.title = head.title
  document.querySelector('link[rel="canonical"]')?.setAttribute('href', head.url)
  for (const [key, values] of [['name', head.names], ['property', head.properties]]) {
    for (const [name, value] of Object.entries(values)) {
      document.querySelector('meta[' + key + '="' + name + '"]')?.setAttribute('content', value)
    }
  }
  const ld = document.getElementById('site-schema')
  if (ld) ld.textContent = JSON.stringify(head.schema)
}
