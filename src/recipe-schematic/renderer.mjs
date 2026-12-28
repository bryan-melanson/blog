import { durations, protectTimes, timerText } from './timers.mjs'
// Recipe Schematic 0637b24 with blog notes and numbered finishing steps.
function parse(source) {
  const g = {
    title: 'Untitled recipe',
    meta: [],
    notes: [],
    ingredients: new Map(),
    steps: [],
    optional: new Set(),
    choices: [],
    choiceOptions: new Set(),
    uses: new Map(),
    links: new Map(),
  }
  const known = new Set()
  let section = '',
    control = null,
    last = '',
    n = 0,
    parallelId = 0
  function fail(message) {
    throw Error('Line ' + n + ' · ' + message)
  }
  function add(key, label) {
    if (known.has(key)) fail('Duplicate name ' + key)
    known.add(key)
    g.ingredients.set(key, label)
    return key
  }
  function splitList(value) {
    const items = []
    let item = '',
      quoted = false
    for (const char of value) {
      if (char === '"') quoted = !quoted
      if (char === ',' && !quoted) {
        items.push(item.trim())
        item = ''
      } else item += char
    }
    if (quoted) fail('Unclosed quote')
    items.push(item.trim())
    return items
  }
  function addRepeat(frequency, instructions, condition) {
    if (!last) fail('Repeat needs a preceding result')
    if (!instructions.length) fail('Repeat needs an instruction')
    const output = '$' + n
    known.add(output)
    const params = [frequency, ...instructions, 'until ' + condition].join(', ')
    g.steps.push({
      inputs: [last],
      action: 'repeat',
      params,
      outputs: [output],
      outputLabels: {},
      out: output,
      repeat: { frequency, instructions, condition },
      parallel: null,
    })
    last = output
  }
  function addPipeline(s, parallelGroup = control?.type === 'parallel' ? control.id : null) {
    const parts = s.split(/->|→/).map((x) => x.trim())
    if (parts.length < 2 || parts.length > 3) fail('Expected inputs -> action -> result')
    const inputs = parts[0].split('+').map((x, i) => {
      x = x.trim()
      if (!x && !i && last === null) fail('Name an output after a split')
      if (!x && !i && last) return last
      if (known.has(x)) return x
      if (/^\d.*\s+\S/.test(x)) return add('@' + n + '_' + i, x)
      fail(x ? 'Unknown input ' + x : 'Missing input')
    })
    const action = parts[1].match(/^([a-zA-Z_]\w*)(?:\s*\(([^()]*)\))?$/)
    if (!action) fail('Expected action or action(parameters)')
    const result = parts[2] ?? '$' + n
    const split = result.startsWith('[') && result.endsWith(']')
    const implicit = parts.length === 2
    const declarations = split ? splitList(result.slice(1, -1)) : [result]
    if (split && declarations.length < 2) fail('A split needs at least two outputs')
    const outputs = []
    const outputLabels = {}
    for (const declaration of declarations) {
      const match = implicit
        ? [declaration, declaration]
        : declaration.match(/^([a-zA-Z_]\w*)(?:\s+"([^"]+)")?$/)
      if (!match || (!split && match[2])) fail('Invalid result name')
      const name = match[1]
      if (known.has(name)) fail('Duplicate name ' + name)
      known.add(name)
      outputs.push(name)
      if (match[2]) outputLabels[name] = match[2]
    }
    last = split ? null : outputs[0]
    g.steps.push({
      inputs,
      action: action[1],
      params: action[2] || '',
      outputs,
      outputLabels,
      out: last,
      parallel: parallelGroup,
    })
  }
  for (const raw of source.split(/\r?\n/)) {
    n++
    const s = raw.trim()
    if (!s || s.startsWith('#')) continue

    if (control?.type === 'split') {
      const closing = s.endsWith(']')
      const declaration = (closing ? s.slice(0, -1) : s).replace(/,$/, '').trim()
      if (declaration) control.declarations.push(declaration)
      if (closing) {
        const split = control
        control = split.parent
        addPipeline(
          split.prefix + '[' + split.declarations.join(', ') + ']',
          control?.type === 'parallel' ? control.id : null
        )
      }
      continue
    }
    if (control?.type === 'repeat') {
      const end = s.match(/^}\s*until\s+"([^"]+)"$/)
      if (end) {
        addRepeat(control.frequency, control.instructions, end[1])
        control = null
      } else control.instructions.push(s)
      continue
    }
    if (control?.type === 'parallel' && s === '}') {
      control = null
      continue
    }
    const inlineRepeat = s.match(/^repeat\s+(.+?)\s*{\s*(.+?)\s*}\s*until\s+"([^"]+)"$/)
    if (inlineRepeat) {
      addRepeat(inlineRepeat[1], [inlineRepeat[2]], inlineRepeat[3])
      continue
    }
    const repeat = s.match(/^repeat\s+(.+?)\s*{$/)
    if (repeat) {
      control = { type: 'repeat', frequency: repeat[1], instructions: [] }
      continue
    }
    if (/^parallel\s*{$/.test(s)) {
      control = { type: 'parallel', id: ++parallelId }
      continue
    }
    const splitStart = s.match(/^(.*(?:->|→))\s*\[$/)
    if (splitStart) {
      control = {
        type: 'split',
        prefix: splitStart[1] + ' ',
        declarations: [],
        parent: control?.type === 'parallel' ? control : null,
      }
      continue
    }
    if (s === '}') {
      if (!section) fail('Unexpected }')
      section = ''
      continue
    }
    if (/^(ingredients|steps)\s*\{$/.test(s)) {
      if (section) fail('Close ' + section + ' first')
      section = s.split(/\s|\{/)[0]
      continue
    }
    if (section === 'ingredients') {
      const m = s.match(/^(optional\s+)?(\w+)\s+(.+)$/)
      if (!m) fail('Expected name and quantity')
      add(
        m[2],
        m[3].startsWith('"') && m[3].endsWith('"')
          ? m[3].slice(1, -1)
          : m[3] + ' ' + m[2].replaceAll('_', ' ')
      )
      if (m[1]) g.optional.add(m[2])
      continue
    }
    if (!section && /^recipe\s+".+"$/.test(s)) {
      g.title = s.split('"')[1]
      continue
    }
    if (!section && /^note ".+"$/.test(s)) {
      g.notes.push(s.slice(6, -1))
      continue
    }
    if (!section && /^prep ".+"$/.test(s)) {
      g.meta.push(s.slice(6, -1))
      continue
    }
    if (!section && /^(oven|pan)\s+/.test(s)) {
      g.meta.push(s.replaceAll('"', ''))
      continue
    }
    const optional = s.match(/^optional\s+([a-zA-Z_]\w*)$/)
    if (optional) {
      if (!known.has(optional[1])) fail('Unknown optional ingredient ' + optional[1])
      g.optional.add(optional[1])
      continue
    }
    const choice = s.match(/^choose\s+([a-zA-Z_]\w*)\s+\[(.+)]$/)
    if (choice) {
      const options = splitList(choice[2])
      if (options.length < 2 || options.some((name) => !/^[a-zA-Z_]\w*$/.test(name)))
        fail('A choice needs at least two valid names')
      for (const name of options) {
        if (!known.has(name)) add(name, name.replaceAll('_', ' '))
        g.choiceOptions.add(name)
      }
      g.choices.push({ name: choice[1], options })
      g.meta.push('Choose ' + choice[1].replaceAll('_', ' ') + ': ' + options.join(' or '))
      continue
    }
    const use = s.match(/^use\s+(?:"([^"]+)"|\[([^\]]+)\]\((\S+)\))\s*(?:->|→)\s*([a-zA-Z_]\w*)$/)
    if (use) {
      const [, quoted, label, url, key] = use
      if (url) {
        const href = recipeUrl(url)
        if (!href) fail('Use a #fragment, a site path starting with / or a full HTTP or HTTPS URL')
        g.links.set(key, href)
      }
      add(key, 'Use recipe: ' + (quoted || label))
      g.uses.set(key, quoted || label)
      last = key
      continue
    }
    if (/^use\s/.test(s)) fail('Expected use "Title" -> key or use [Title](url) -> key')
    addPipeline(s)
  }
  if (control?.type === 'split') fail('Missing ] for split')
  if (control) fail('Missing } for ' + control.type)
  if (section) fail('Missing } for ' + section)
  if (!g.steps.length) fail('Add a step to begin')
  return g
}

// Absolute destinations keep links usable in downloaded SVG files.
function recipeUrl(value) {
  if (/[\\\s\x00-\x1f]/.test(value)) return
  if (/^#[\p{L}\p{M}\p{N}_.:%-]+$/u.test(value)) return value
  if (/^\/(?!\/)/.test(value)) {
    value = value.replace(/^\/blog\//, '/').replace(/^(\/recipes\/[\w-]+)(?=[?#]|$)/, '$1.html')
    return new URL(value.slice(1), 'https://bryan-melanson.github.io/blog/').href
  }
  if (!/^https?:\/\//i.test(value)) return
  try { return new URL(value).href } catch { return }
}

function linkStart(href) {
  const target = href.startsWith('#') ? '' : ' target="_blank" rel="noopener noreferrer"'
  const url = href.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  return '<a href="' + url + '"' + target + ' text-decoration="underline" style="cursor:pointer">'
}

// Use the standard two-column grid as the minimum canvas for display.
// The list layout has its own smaller type scale. Exports keep intrinsic sizing.
function svgStart(minWidth, gridWidth) {
  if (!minWidth) return '<svg '
  const scale = gridWidth ? Math.min(1, gridWidth / 1180) : 1
  return `<svg style="display:block;width:${100 * scale}%;min-width:${minWidth * scale}px;height:auto" `
}

function guideLayer(steps, enabled) {
  const ids = new Map(steps.map((step, i) => [step, i + 1]))
  let layer = ''
  return {
    mark(step, left, top, right, bottom) {
      if (!enabled || !ids.has(step)) return
      const name = step.action.replaceAll('_', ' ').replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;').replaceAll('"', '&quot;')
      layer += `<rect data-guide="${ids.get(step)}" data-action="${name}" x="${left + 2}" y="${top + 2}" width="${right - left - 4}" height="${bottom - top - 4}" fill="#ffe596" stroke="#ac6200" stroke-width="3" pointer-events="none" visibility="hidden"/>`
    },
    get markup() { return layer }
  }
}

function listSvg(g, links, timers, minWidth) {
  const guide = guideLayer(g.steps, minWidth)
  let timedStep = null
  const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const ink = '#213e36',
    accent = '#b44726'
  let body = '',
    y = 0
  function label(x, v, s, size = 15, color = ink, face = 'sans-serif') {
    body +=
      '<text x="' +
      x +
      '" y="' +
      v +
      '" font-family="' +
      face +
      '" font-size="' +
      size +
      '" fill="' +
      color +
      '">' +
      (timedStep ? timerText(s, timedStep, esc) : esc(s)) +
      '</text>'
  }
  function lines(x, v, s, limit, size = 15, color = ink, face) {
    const chunks = s.match(new RegExp('.{1,' + limit + '}(?:\\s|$)|.{1,' + limit + '}', 'g')) || []
    for (const chunk of chunks) {
      label(x, v, chunk.trim(), size, color, face)
      v += size + 6
    }
    return v
  }
  function inputLabel(key, refs) {
    let value = g.ingredients.get(key) ?? refs.get(key) ?? key
    if (g.optional.has(key)) value += ' (optional)'
    const choice = g.choices.find(({ options }) => options.includes(key))
    if (choice) value += ' (choose ' + choice.name.replaceAll('_', ' ') + ')'
    return value
  }
  function outputLabel(step, name) {
    const result = name.replaceAll('_', ' ')
    return step.outputLabels?.[name] ? result + ' · ' + step.outputLabels[name] : result
  }
  y = lines(32, 54, g.title, 24, 34, ink, 'Georgia,serif')
  y = lines(34, y - 5, [...g.notes, ...g.meta].join('   /   ').toUpperCase(), 56, 13, accent) + 30
  const refs = new Map()
  for (const [idx, step] of g.steps.entries()) {
    const start = y
    for (const input of step.inputs) {
      const name = inputLabel(input, refs)
      if (links.has(input)) body += linkStart(links.get(input))
      y = lines(34, y, name, 26, 15, refs.has(input) ? accent : ink) + 5
      if (links.has(input)) body += '</a>'
    }
    const end = y - 26
    const mid = (start + end) / 2 - 5
    body +=
      '<path d="M288 ' +
      (start - 13) +
      ' h10 V' +
      (end + 4) +
      ' h-10 M298 ' +
      mid +
      ' H332" stroke="#9aa99c" fill="none" stroke-width="1.5"/>'
    body += '<circle cx="346" cy="' + mid + '" r="14" fill="' + ink + '"/>'
    label(346 - 3.6 * String(idx + 1).length, mid + 4, String(idx + 1), 12, 'white', 'monospace')
    let v = lines(372, mid + 6, step.action.replaceAll('_', ' ').toUpperCase(), 19, 17)
    timedStep = timers && step.action
    const params = step.params.replaceAll(',', ' · ')
    if (timedStep) {
      // Break between words, keeping time values and units together.
      let line = ''
      for (const word of protectTimes(params).split(' ')) {
        if (line && line.length + word.length + 1 > 25) {
          label(372, v, line, 14, accent)
          v += 20
          line = ''
        }
        line += (line ? ' ' : '') + word
      }
      if (line) {
        label(372, v, line, 14, accent)
        v += 20
      }
    } else v = lines(372, v, params, 25, 14, accent)
    timedStep = null
    if (step.parallel) v = lines(372, v, 'PARALLEL ' + step.parallel, 25, 13, accent)
    for (const name of step.outputs) {
      const result = name.startsWith('$') ? '' : outputLabel(step, name)
      refs.set(name, 'From ' + (idx + 1) + (result ? ' · ' + result : ''))
      if (result) v = lines(372, v, '→ ' + result, 25, 14)
    }
    y = Math.max(y, v) + 3
    guide.mark(step, 26, start - 29, 614, y)
    body += '<path d="M32 ' + y + ' H608" stroke="#dddcd1"/>'
    y += 34
  }
  return (
    svgStart(minWidth) + 'xmlns="http://www.w3.org/2000/svg" width="640" height="' +
    y +
    '" viewBox="0 0 640 ' +
    y +
    '"><rect width="100%" height="100%" fill="#fffdf5"/>' +
    guide.markup + body +
    '</svg>'
  )
}
// Each preparation occupies a contiguous range of ingredient rows.
// Inputs first used at different depths leave open space before their join.
function svg(g, recipes = {}, { timers = false, minWidth = 0 } = {}) {
  const guideSteps = []
  const links = new Map(g.links)
  for (const [key, title] of g.uses) {
    const name = title.trim().toLowerCase()
    if (!links.has(key) && Object.hasOwn(recipes, name) && recipes[name])
      links.set(key, recipeUrl(recipes[name]))
  }
  const used = new Set(),
    nodes = new Map(),
    rows = [],
    cells = [],
    widths = [488]
  const preferredActionWidth = Math.ceil(widths[0] * 0.4)
  const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  function measure(s) {
    return Math.round(
      1.06 *
        [...s].reduce(
          (v, c) =>
            v +
            (/['il.,:;! ]/.test(c)
              ? 7
              : /[ftjr()\/]/.test(c)
              ? 10
              : /[mwMW]/.test(c)
              ? 22
              : /[A-Z]/.test(c)
              ? 18
              : 15),
          0
        )
    )
  }
  function wrap(s, max, timed = false) {
    const keep = timers && timed
    if (keep) s = protectTimes(s)
    const lines = []
    let line = ''
    for (const word of s.split(keep ? /[^\S\u00a0]+/ : /\s+/)) {
      if (line && measure(line + ' ' + word) > max) {
        lines.push(line)
        line = ''
      }
      line += (line ? ' ' : '') + word
    }
    return [...lines, line]
  }
  function distribute(a, b, h) {
    const missing = h - rows.slice(a, b).reduce((s, r) => s + r.h, 0)
    if (missing > 0) for (let i = a; i < b; i++) rows[i].h += missing / (b - a)
  }
  function inputLabel(key) {
    let value = g.ingredients.get(key) ?? references.get(key) ?? key
    if (g.optional.has(key)) value += ' (optional)'
    const choice = g.choices.find(({ options }) => options.includes(key))
    if (choice) value += ' (choose ' + choice.name.replaceAll('_', ' ') + ')'
    return value
  }
  function outputLabel(step, name) {
    const result = name.replaceAll('_', ' ')
    return step.outputLabels?.[name] ? result + ' · ' + step.outputLabels[name] : result
  }
  const splits = [],
    references = new Map()
  for (const step of g.steps) {
    for (const key of step.inputs) {
      // Shared outputs cannot be represented by a single merged cell.
      if (used.has(key)) return listSvg(g, links, timers, minWidth)
      used.add(key)
    }
    if (step.outputs.length === 1) nodes.set(step.out, step)
    else {
      const id = splits.length + 1
      splits.push(step)
      for (const name of step.outputs)
        references.set(name, '[' + id + '] ' + outputLabel(step, name))
    }
  }
  function visit(key) {
    const step = typeof key === 'object' ? key : nodes.get(key)
    if (!step) {
      const lines = wrap(inputLabel(key), 470)
      rows.push({ href: links.get(key), lines, h: 12 + 35 * lines.length })
      return 0
    }
    // Walk back only through unshared, sequential outputs.
    const chain = [step]
    let first = step
    while (!first.parallel && first.outputs.length === 1 && first.inputs.length === 1) {
      const previous = nodes.get(first.inputs[0])
      if (!previous || previous.parallel) break
      chain.push(previous)
      first = previous
    }
    const a = rows.length
    const depth = 1 + Math.max(...first.inputs.map(visit))
    const b = rows.length
    // Children are visited first. Only direct ingredients still need a right edge.
    for (let i = a; i < b; i++) {
      const row = rows[i]
      if (!row.instruction && row.endDepth == null) {
        row.endDepth = depth
        row.owner = first
      }
    }
    const lines = wrap(first.action.replaceAll('_', ' '), preferredActionWidth - 28)
    if (step.parallel) lines.push('parallel ' + step.parallel)
    for (const arg of first.params
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)) {
      const t = arg.match(/^(\d+)([FC])$/)
      const range = arg.match(/^(\d+)\.\.(\d+)([a-z]+)$/i)
      if (t) {
        const temp = t[1] + '°' + t[2]
        lines.push(lines.at(-1).endsWith('°F') && t[2] === 'C' ? '(' + temp + ')' : temp)
      } else if (range && !(timers && durations(arg).length)) lines.push(range[1] + ' to ' + range[2], range[3])
      else lines.push(...wrap(arg, 155, true))
    }
    widths[depth] = Math.max(
      widths[depth] || 71,
      ...lines.map((l) => Math.min(230, measure(l) + 28))
    )
    distribute(a, b, lines.length * 35 + 12)
    cells.push({ a, b, depth, lines, owner: first, action: first.action, split: step.outputs.length > 1 })
    if (step.outputs.length > 1) {
      const labels = step.outputs.map((name) => references.get(name))
      const lines = labels.flatMap((label) => wrap(label, 390))
      distribute(a, b, lines.length * 35 + 12)
      cells.at(-1).labels = lines
    }
    // Add continuations after the ingredient cell but inside its parent's span.
    // Defer measuring until every branch has contributed its column widths.
    // Follow the drawn branches in input order. Complete each preparation
    // before its parent action, including any numbered continuations.
    chain.reverse()
    guideSteps.push(...chain)
    chain.slice(1).forEach((instruction, index) => {
      rows.push({ instruction, depth, number: index + 1, h: 0 })
    })
    return depth
  }
  for (const split of splits) visit(split)
  const roots = [...nodes.keys()].filter((k) => !used.has(k))
  // A single unbranched mixture can alternate ingredient rows and full-width steps.
  // Keep the dependency grid for splits, shared mixtures and parallel work.
  const sequential = roots.length === 1 && !splits.length &&
    [...g.ingredients.keys()].every(key => used.has(key) || g.choiceOptions.has(key)) &&
    g.steps.every((step, i) => !step.parallel && (!i || step.inputs.includes(g.steps[i - 1].out))) &&
    g.steps.some((step, i) => i > 1 && step.inputs.length > 1 && g.steps[i - 1].inputs.length === 1)
  const finishing = []
  if (sequential) {
    widths.push(640)
    finishing.push(...g.steps)
    roots.length = 0
  } else if (roots.length === 1 && [...g.ingredients.keys(), ...references.keys()].every(k => used.has(k) || g.choiceOptions.has(k))) {
    let step = nodes.get(roots[0])
    while (!step.parallel && step.inputs.length === 1 && nodes.has(step.inputs[0])) {
      finishing.push(step)
      step = nodes.get(step.inputs[0])
    }
    finishing.reverse()
    roots[0] = step.out
  }
  for (const key of roots) visit(key)
  for (const key of g.ingredients.keys())
    if (!used.has(key) && !g.choiceOptions.has(key)) visit(key)
  const guide = guideLayer(guideSteps.concat(finishing), minWidth)
  // Give short actions 40% of the ingredient width. Deep grids share the
  // standard action area so repeated short verbs don't shrink the whole recipe.
  if (widths.length > 1) {
    const minimum = Math.min(preferredActionWidth, Math.floor(640 / (widths.length - 1)))
    for (let i = 1; i < widths.length; i++) widths[i] = Math.max(widths[i], minimum)
  }
  const offsets = (sizes, start) => sizes.reduce((arr, w) => [...arr, arr.at(-1) + w], [start])
  if (splits.length) {
    const required = Math.max(...cells.filter((c) => c.split).map((c) => c.depth))
    while (widths.length <= required + 1) widths.push(0)
    const free = widths.slice(required + 1).reduce((a, b) => a + b, 0)
    widths[widths.length - 1] += Math.max(0, 420 - free)
  }
  // Reserve room for details even on branches with only one narrow action cell.
  const detailDepth = rows.reduce((depth, row) =>
    row.instruction?.params ? Math.min(depth, row.depth) : depth,
    finishing.some(step => step.params) ? widths.length - 1 : Infinity)
  if (Number.isFinite(detailDepth)) {
    const span = widths.slice(1, detailDepth + 1).reduce((sum, width) => sum + width, 0)
    widths[detailDepth] += Math.max(0, 280 - span)
  }
  const x = offsets(widths, 26),
    right = x.at(-1),
    w = right + 26
  const headers = g.meta.map((s) =>
    wrap(
      s
        .replace(/^oven /, 'Preheat oven to ')
        .replace(/(\d)([FC])$/, '$1°$2')
        .replace(/^pan (.*)$/, '$1 pan'),
      right - 50
    )
  )
  if (g.notes.length) {
    headers.unshift(...g.notes.map(note => wrap(note, right - 50)))
  }
  const top = offsets(
    headers.map((l) => 12 + 35 * l.length),
    26
  )
  const numberEnd = 96
  function layoutRow(step, right) {
    const divider = x[1] // Same grid line as the ingredient/action boundary.
    const action = step.action.replaceAll('_', ' ')
    if (sequential) {
      const additions = step.inputs.filter(key => !nodes.has(key))
      if (additions.length) {
        const ingredients = additions.map(key => ({
          href: links.get(key), lines: wrap(inputLabel(key), widths[0] - 28)
        }))
        const title = action[0].toUpperCase() + action.slice(1)
        const lines = wrap(title + (step.params ? ' (' + step.params + ')' : ''), widths[1] - 28, true)
        const ingredientHeight = ingredients.reduce((sum, item) => sum + 12 + 35 * item.lines.length, 0)
        return { action, ingredients, lines, ingredientHeight, height: Math.max(ingredientHeight, 24 + 35 * lines.length) }
      }
    }
    const parts = step.params.replace(/(\d)\.\.(\d)/g, '$1–$2')
      .replace(/(\d)([FC])\b/g, '$1°$2').replace(/(\d)(min|hr)\b/g, '$1 $2')
      .split(',').map(s => s.trim()).filter(Boolean)
    const timed = s => /\d\s*(?:°[FC]|hours?|hrs?|minutes?|mins?|seconds?|secs?|h|s)\b/i.test(s)
    const detailWidth = right - divider - 28
    const times = parts.filter(timed)
    const conditions = parts.filter(s => !timed(s)).join(', ')
    const bold = []
    for (const value of times) {
      const joined = bold.at(-1) + ' · ' + value
      if (bold.length && measure(joined) <= detailWidth) bold[bold.length - 1] = joined
      else bold.push(...wrap(value, detailWidth, true))
    }
    const detail = conditions ? wrap(conditions, detailWidth, true) : []
    const end = parts.length ? divider : right
    const lines = wrap(action[0].toUpperCase() + action.slice(1), end - numberEnd - 28)
    return { action, lines, end, bold, detail, divider, height: 24 + 35 * Math.max(lines.length, bold.length + detail.length) }
  }
  for (const row of rows) {
    if (!row.instruction) continue
    row.layout = layoutRow(row.instruction, x[row.depth + 1])
    row.h = Math.max(row.h, row.layout.height)
  }
  const y = offsets(rows.map(row => row.h), top.at(-1)),
    finishRows = finishing.map(step => layoutRow(step, right)),
    edges = offsets(finishRows.map(row => row.height), y.at(-1)),
    bottom = edges.at(-1),
    h = bottom + 26
  let labels = '',
    backgrounds = '',
    path = ''
  function boxText(lines, l, r, t, b, left = false, action = null) {
    lines.forEach((s, i) => {
      const interactive = timers && action
      const extra = interactive ? 30 * durations(s).length : 0
      const sizing = ' textLength="' + Math.min(measure(s) + extra, r - l - 20) + '" lengthAdjust="spacingAndGlyphs"'
      const v = (t + b) / 2 + (i - (lines.length - 1) / 2) * 35 + 10
      labels +=
        '<text x="' +
        (left ? l + 12 : (l + r) / 2) +
        '" y="' +
        v +
        '" text-anchor="' +
        (left ? 'start' : 'middle') +
        '"' + sizing + '>' +
        (interactive ? timerText(s, action, esc) : esc(s)) +
        '</text>'
    })
  }
  headers.forEach((lines, i) => {
    boxText(lines, 26, right, top[i], top[i + 1])
    path += 'M26 ' + top[i + 1] + 'H' + right
  })
  function drawInstruction({ action, lines, end, bold, detail, divider }, number, right, t, b) {
    path += `M26 ${t}H${right}M${numberEnd} ${t}V${b}`
    backgrounds += `<rect x="28" y="${t + 2}" width="${numberEnd - 30}" height="${b - t - 4}" fill="#eff6ed"/>`
    labels += '<g fill="#376848" font-weight="bold">'
    boxText([String(number)], 26, numberEnd, t, b)
    labels += '</g>'
    boxText(lines, numberEnd, end, t, b, true)
    if (end === right) return
    path += `M${divider} ${t}V${b}`
    labels += '<g font-weight="bold">'
    boxText(bold, divider, right, t, b - 35 * detail.length, true, action)
    labels += '</g>'
    boxText(detail, divider, right, t + 35 * bold.length, b, true, action)
  }
  rows.forEach((row, i) => {
    if (row.instruction) {
      const edge = x[row.depth + 1]
      guide.mark(row.instruction, 26, y[i], edge, y[i + 1])
      drawInstruction(row.layout, row.number, edge, y[i], y[i + 1])
      path += `M26 ${y[i + 1]}H${edge}V${y[i]}`
      return
    }
    const edge = x[row.endDepth] ?? right
    guide.mark(row.owner, 26, y[i], edge, y[i + 1])
    path += `M${edge} ${y[i]}V${y[i + 1]}`
    if (row.href) labels += linkStart(row.href)
    boxText(row.lines, 26, edge, y[i], y[i + 1], true)
    if (row.href) labels += '</a>'
    path += 'M26 ' + y[i + 1] + 'H' + edge
  })
  let number = 0
  finishRows.forEach((row, i) => {
    const { lines, ingredients, ingredientHeight } = row
    const t = edges[i], b = edges[i + 1]
    if (ingredients) {
      number = 0
      path += `M26 ${t}H${right}M${x[1]} ${t}V${b}`
      const extra = (b - t - ingredientHeight) / ingredients.length
      let start = t
      ingredients.forEach((item, index) => {
        const stop = start + 12 + 35 * item.lines.length + extra
        guide.mark(finishing[i], 26, start, x[1], stop)
        if (index) path += `M26 ${start}H${x[1]}`
        if (item.href) labels += linkStart(item.href)
        boxText(item.lines, 26, x[1], start, stop, true)
        if (item.href) labels += '</a>'
        start = stop
      })
      guide.mark(finishing[i], x[1], t, right, b)
      boxText(lines, x[1], right, t, b, true, row.action)
      return
    }
    guide.mark(finishing[i], 26, t, right, b)
    drawInstruction(row, ++number, right, t, b)
  })
  for (const { a, b, depth: d, lines, labels, action, owner } of cells) {
    guide.mark(owner, x[d], y[a], labels ? right : x[d + 1], y[b])
    if (labels) {
      boxText(labels, x[d + 1], right, y[a], y[b], true)
      path += 'M26 ' + y[b] + 'H' + right
    }
    boxText(lines, x[d], x[d + 1], y[a], y[b], false, action)
    path +=
      'M' +
      x[1] +
      ' ' +
      y[a] +
      'H' +
      x[d + 1] +
      'V' +
      y[b] +
      'H' +
      x[1] +
      'M' +
      x[d] +
      ' ' +
      y[a] +
      'V' +
      y[b]
  }
  return (
    svgStart(minWidth, w) + 'xmlns="http://www.w3.org/2000/svg" width="' +
    w +
    '" height="' +
    h +
    '" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '"><title>' +
    esc(g.title) +
    '</title><rect width="100%" height="100%" fill="white"/><rect x="21" y="21" width="' +
    (right - 16) +
    '" height="' +
    (bottom - 16) +
    '" fill="none" stroke="#fffde0" stroke-width="10"/>' +
    // Paint dividers above the active row, including the number and time columns.
    backgrounds + guide.markup + '<path d="' +
    path +
    '" stroke="#376848" fill="none" stroke-width="2.6"/><rect x="26" y="26" width="' +
    (right - 26) +
    '" height="' +
    (bottom - 26) +
    '" stroke="#32693c" fill="none" stroke-width="4"/><g font-family="Trebuchet MS,Arial,sans-serif" font-size="30" fill="#161616">' +
    labels +
    '</g></svg>'
  )
}
export { parse, svg }
