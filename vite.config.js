import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { pages } from './src/pages.js'

// Give each entry a real file and share metadata on static hosts.
function sitePages() {
  return {
    name: 'site-pages',
    enforce: 'post',
    generateBundle(_, bundle) {
      const home = bundle['index.html'].source
      for (const [slug, page] of Object.entries(pages)) {
        const title = page.title + ' | Cerebra Labs'
        const source = home
          .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
          .replace(/(property="og:title" content=")[^"]+/, '$1' + title)
          .replace(
            /((?:name="description"|property="og:description")\s+content=")[^"]+/g,
            '$1' + page.description,
          )
        this.emitFile({ type: 'asset', fileName: slug + '/index.html', source })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), sitePages()],
})
