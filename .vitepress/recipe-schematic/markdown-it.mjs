import { parse, svg } from '../../src/recipe-schematic/renderer.mjs'

export default function recipeSchematic(md) {
  const fence = md.renderer.rules.fence
  md.renderer.rules.fence = function (tokens, index, options, env, renderer) {
    const token = tokens[index]
    if (token.info.trim().split(/\s+/)[0] !== 'recipe') {
      return fence(tokens, index, options, env, renderer)
    }

    try {
      const graph = parse(token.content)
      const alt = md.utils.escapeHtml(graph.title || 'Recipe schematic')
      const diagram = svg(graph).replace('<svg ', () =>
        `<svg role="img" aria-label="${alt}" style="display:block;width:100%;min-width:620px;height:auto" `)
      return `<div class="recipe-schematic" v-pre style="overflow-x:auto">${diagram}</div>\n`
    } catch (error) {
      const line = token.map ? ' at line ' + (token.map[0] + 1) : ''
      throw new Error('Invalid recipe' + line + ': ' + error.message)
    }
  }
}
