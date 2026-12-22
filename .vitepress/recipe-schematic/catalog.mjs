import { readdirSync, readFileSync } from 'node:fs'

// Build once and pass the same title index to Markdown and the client editor.
export function recipeCatalog(directory) {
  const titles = new Map()
  for (const file of readdirSync(directory)) {
    if (!file.endsWith('.md') || file === 'index.md') continue
    const title = readFileSync(new URL(file, directory), 'utf8').match(/^# +(.+)$/m)?.[1].trim().toLowerCase()
    if (!title) continue
    // Ambiguous titles require explicit links.
    titles.set(title, titles.has(title) ? null : '/recipes/' + encodeURIComponent(file.slice(0, -3)) + '.html')
  }
  return Object.fromEntries(titles)
}
