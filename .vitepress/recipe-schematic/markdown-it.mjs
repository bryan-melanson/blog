import { parse, svg } from '../../src/recipe-schematic/renderer.mjs'

export default function recipeSchematic(md, recipes) {
  const fence = md.renderer.rules.fence
  md.renderer.rules.fence = function (tokens, index, options, env, renderer) {
    const token = tokens[index]
    if (token.info.trim().split(/\s+/)[0] !== 'recipe') {
      return fence(tokens, index, options, env, renderer)
    }

    try {
      const graph = parse(token.content)
      // Prefer unique headings on this page, using VitePress's actual IDs.
      if (graph.uses.size) {
        const headings = new Map()
        tokens.forEach((heading, i) => {
          if (heading.type !== 'heading_open') return
          const id = heading.attrGet('id')
          const title = tokens[i + 1]?.content.trim().toLowerCase()
          if (id && title) headings.set(title, headings.has(title) ? null : id)
        })
        for (const [key, title] of graph.uses) {
          const id = headings.get(title.trim().toLowerCase())
          if (id && !graph.links.has(key)) graph.links.set(key, '#' + id)
        }
      }
      const alt = md.utils.escapeHtml(graph.title || 'Recipe schematic')
      const image = svg(graph, recipes, { timers: true })
      const diagram = image.replace('<svg ', () =>
        `<svg role="${graph.uses.size || image.includes('data-recipe-ms=') ? 'group' : 'img'}" aria-label="${alt}" style="display:block;width:100%;min-width:620px;height:auto" `)
      return `<div class="recipe-schematic" v-pre style="overflow-x:auto">${diagram}</div>\n`
    } catch (error) {
      const line = token.map ? ' at line ' + (token.map[0] + 1) : ''
      throw new Error('Invalid recipe' + line + ': ' + error.message)
    }
  }
}
