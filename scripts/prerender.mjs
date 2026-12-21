import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { renderToString } from 'react-dom/server'
import { createElement } from 'react'
import { absolute, routes, metadata } from '../src/seo.js'
import { posts, postPath } from '../src/posts.js'

const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;')

function tags(path) {
  const { title, url, names, properties, schema } = metadata(path)
  return [
    '<title>' + escape(title) + '</title>',
    '<link rel="canonical" href="' + escape(url) + '" />',
    '<link rel="alternate" type="application/rss+xml" title="Cerebra Labs Robotics Journal" href="' + absolute('/feed.xml') + '" />',
    ...Object.entries(names).map(([k, v]) => '<meta name="' + k + '" content="' + escape(v) + '" />'),
    ...Object.entries(properties).map(([k, v]) => '<meta property="' + k + '" content="' + escape(v) + '" />'),
    '<script id="site-schema" type="application/ld+json">' + JSON.stringify(schema).replaceAll('<', '\\u003c') + '</script>',
  ].join('\n    ')
}

// Catch broken routes and metadata before replacing any HTML.
if (new Set(routes).size !== routes.length) throw new Error('Duplicate URL')
for (const post of posts) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug)) throw new Error('Invalid slug ' + post.slug)
  if (new Date(post.date).toISOString().slice(0, 10) !== post.date) throw new Error('Invalid publication date')
  await access('dist' + post.image)
  if (post.share) await access('dist' + post.share)
}
const descriptions = new Set()
const titles = new Set()
const template = await readFile('dist/index.html', 'utf8')
const vite = await createServer({
  mode: 'production', configFile: false, appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
})
try {
  const { App } = await vite.ssrLoadModule('/src/App.jsx')
  for (const path of routes) {
    const { title, names } = metadata(path)
    if (!names.description || descriptions.has(names.description) || titles.has(title)) {
      throw new Error('Missing or duplicate metadata for ' + path)
    }
    descriptions.add(names.description)
    titles.add(title)
    const content = renderToString(createElement(App, { path }))
    const html = template.replace('<title>Cerebra Labs</title>', () => tags(path))
      .replace('<div id="root"></div>', () => '<div id="root">' + content + '</div>')
    if (!html.includes('rel="canonical"') || !html.includes('<h1')) throw new Error('Missing page content for ' + path)
    await mkdir('dist' + path, { recursive: true })
    await writeFile('dist' + path + 'index.html', html)
  }
} finally {
  await vite.close()
}

const sitemap = routes.map((path) => {
  const post = posts.find((item) => postPath(item) === path)
  const modified = post ? '<lastmod>' + (post.updated || post.date) + '</lastmod>' : ''
  return '  <url><loc>' + absolute(path) + '</loc>' + modified + '</url>'
})
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.join('\n')}
</urlset>
`)
await writeFile('dist/robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + absolute('/sitemap.xml') + '\n')
const items = posts.map((post) => {
  const link = absolute(postPath(post))
  return `<item>
      <title>${escape(post.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <description>${escape(post.intro)}</description>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
    </item>`
})
await writeFile('dist/feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Cerebra Labs Robotics Journal</title>
    <link>${absolute('/blog/')}</link>
    <atom:link href="${absolute('/feed.xml')}" rel="self" type="application/rss+xml"/>
    <description>Practical guides to robot learning and manipulation from Cerebra Labs.</description>
    <language>en</language>
    ${items.join('\n    ')}
  </channel>
</rss>
`)
console.log('Prerendered', routes.length, 'pages, sitemap, robots.txt and RSS feed')
