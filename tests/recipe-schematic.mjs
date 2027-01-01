import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import MarkdownIt from 'markdown-it'
import plugin from '../.vitepress/recipe-schematic/markdown-it.mjs'
import { parse, svg } from '../src/recipe-schematic/renderer.mjs'

const md = new MarkdownIt().use(plugin)
const read = name => readFileSync(new URL('../src/recipe-schematic/' + name + '.recipe', import.meta.url), 'utf8')

for (const name of ['ChocTops', 'CinnamonRolls', 'CinnamonFilling', 'CreamCheeseIcing', 'MolassesRaisinBread', 'AdvancedSoup', 'FermentedPickles']) {
  const source = read(name)
  const markup = md.render('```recipe\n' + source + '\n```')
  const preview = svg(parse(source), {}, { timers: true, minWidth: 620 })
  assert.ok(markup.includes(preview.slice(preview.indexOf('xmlns='))), name)
  assert.doesNotMatch(preview, /NaN|undefined/)
}

const bread = svg(parse(read('MolassesRaisinBread')))
assert.match(bread, /Makes 4 loaves/)
assert.match(bread, /40–50 min/)
const soup = svg(parse(read('AdvancedSoup')))
for (const label of ['1/4 cup', '3 tbsp', 'Use recipe: Crusty Bread', 'Fresh herbs (optional)'])
  assert.ok(soup.includes(label), label)
assert.equal(soup.match(/parallel 1/g).length, 2)
const pickles = svg(parse(read('FermentedPickles'))).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
assert.match(pickles, /Choose vessel: jar or crock/)
assert.match(pickles, /Repeat daily.*until sour enough.*Refrigerate/i)
const sample = parse(`ingredients {
  salt "Salt"
}
optional salt
1 loaf -> divide -> [
  half "50%",
  other "50%"
]
half + salt -> season
repeat hourly { check } until "ready"
`)
assert.ok(sample.optional.has('salt'))
assert.equal(sample.steps[0].outputLabels.other, '50%')
assert.equal(sample.steps.at(-1).repeat.condition, 'ready')
assert.throws(() => md.render('```recipe\noptional unknown\n```'), /Unknown optional ingredient/)
assert.match(md.render('```js\nx\n```'), /language-js/)
console.log('Recipe preview and Markdown checks passed')

import { recipeCatalog } from '../.vitepress/recipe-schematic/catalog.mjs'
const catalog = recipeCatalog(new URL('../src/recipes/', import.meta.url))
const linkedMd = new MarkdownIt().use(plugin, catalog)
const reference = title => 'use ' + title + ' -> bread\nbread -> toast'
const local = 'https://bryan-melanson.github.io/blog/recipes/molasses-raisin-bread.html'
for (const [title, href] of [
  ['"molasses raisin BREAD"', local],
  ['[Bread](/recipes/molasses-raisin-bread)', local],
  ['[Molasses Raisin Bread](https://example.com/bread?a=1&b=2)', 'https://example.com/bread?a=1&amp;b=2']
]) {
  const source = reference(title)
  const image = svg(parse(source), catalog, { timers: true, minWidth: 620 })
  assert.ok(image.includes('<a href="' + href + '"'), image)
  assert.ok(linkedMd.render('```recipe\n' + source + '\n```').includes(image.slice(image.indexOf('xmlns='))))
}
assert.doesNotMatch(svg(parse(reference('"Unknown"')), catalog), /<a /)
assert.equal(svg(parse(reference('"Choc Tops"') + '\nbread -> slice'), catalog).match(/<a href=/g).length, 2)
for (const url of ['javascript:alert(1)', 'data:text/html,test', '//example.com', 'https://'])
  assert.throws(() => parse(reference('[Bread](' + url + ')')), /site path/)
console.log('Recipe link checks passed')

const grouped = svg(parse(`1 cup milk -> stir
-> proof(5 min)
+ 1 egg -> beat
-> rest
+ 1 tsp sugar -> mix`))
const rowNumbers = image => [...image.matchAll(/<text x="61" [^>]*>(\d+)<\/text>/g)].map(m => Number(m[1]))
assert.deepEqual(rowNumbers(grouped), [1, 1])
assert.match(grouped, />Stir<.*>Proof<.*>5 min<.*>Beat<.*>Rest<.*>Mix</s)
assert.doesNotMatch(grouped, /NaN|undefined/)
const batches = svg(parse(`1 cup milk -> stir
-> proof(5 min, until foamy)
-> stir_again
+ 1 egg -> beat
-> rest
-> chill
+ 1 tsp sugar -> mix
-> serve`))
assert.deepEqual(rowNumbers(batches), [1, 2, 1, 2, 1])
assert.match(batches, />Proof<.*>5 min<.*>until foamy<.*>Stir again</s)


const { createMarkdownRenderer } = await import('vitepress')
const page = await createMarkdownRenderer(process.cwd(), {
  config(md) { md.use(plugin, catalog) }
})
const renderPage = (target, headings) => page.render(
  '```recipe\n' + reference(target) + '\n```\n\n' + headings, {})
const heading = '## Molasses Raisin Bread'
const samePage = renderPage('"molasses raisin bread"', heading)
assert.match(samePage, /<a href="#molasses-raisin-bread" text-decoration=/)
assert.ok(renderPage('"Molasses Raisin Bread"', heading + '\n\n' + heading).includes(local))
assert.match(renderPage('[Bread](#other)', '## Bread\n\n## Other'), /<a href="#other" text-decoration=/)

// Each branch keeps its ingredient action and starts numbering below it.
assert.deepEqual(rowNumbers(bread), [1, 1, 1, 2, 3, 4, 5, 6])
assert.match(bread, />Rest<.*>10 minutes<.*>until foaming</s)
assert.doesNotMatch(bread, />\d+\. /)
const branches = svg(parse(`1 cup milk -> heat
-> rest(10 min)
-> cool -> base
2 eggs -> beat
-> chill -> foam
base + foam -> fold
-> wait
+ 1 tbsp sugar -> sprinkle
-> serve`))
assert.deepEqual(rowNumbers(branches), [1, 2, 1, 1, 1])
for (const label of ['heat', 'Rest', 'Cool', 'beat', 'Chill', 'fold', 'Wait', 'sprinkle', 'Serve'])
  assert.equal(branches.split('>' + label + '<').length, 2, label)
assert.doesNotMatch(branches, /NaN|undefined|>\d+\. /)

// Details start at the same inset from the ingredient divider at every depth.
const choc = svg(parse(read('ChocTops')))
const narrow = svg(parse('1 cup milk -> stir\n-> bake(350F, 20..25min)'))
for (const diagram of [choc, narrow, svg(parse(read('CinnamonRolls')))]) {
  assert.match(diagram, /M514 [\d.]+V[\d.]+/)
  assert.match(diagram, /<text x="526" [^>]*>350°F · 20–25 min</)
}
assert.match(choc, /<text x="526" [^>]*>until brown</)
assert.match(bread, /<text x="526" [^>]*>until foaming</)

// The yeast skips "stir" and meets "sprinkle on top" directly.
assert.match(bread, /M514 355V402M26 402H514/)
const yeastEdge = bread.match(/M(\d+) 402V449M26 449H\1/)[1]
assert.ok(Number(yeastEdge) > 514)
assert.ok(bread.includes('M514 308H' + yeastEdge + 'V402'))
assert.doesNotMatch(bread, /M514 402V449/)
assert.match(bread, /M514 449V543/) // Rest details stay on the original divider.

// Later additions can skip multiple action columns.
const additions = svg(parse(`1 cup water + 2 tsp sugar -> stir
+ 16g yeast -> sprinkle
+ 1 cup flour -> mix`))
const grid = additions.match(/<path d="([^"]+)/)[1]
const edges = [...grid.matchAll(/M(\d+) \d+V\d+M26 \d+H\1/g)].map(m => Number(m[1]))
assert.equal(edges[0], edges[1])
assert.ok(edges[1] < edges[2] && edges[2] < edges[3])

import { checkRemaining, durations, tick, remaining, clock } from '../src/recipe-schematic/timers.mjs'
const interactive = source => svg(parse(source), {}, { timers: true })
const cinnamon = interactive(read('CinnamonRolls'))
assert.equal(cinnamon.match(/data-recipe-ms=/g).length, 5)
assert.match(cinnamon, /data-recipe-ms="1800000" data-check-ms="0" data-step="Cover and proof"/)
assert.match(cinnamon, /data-recipe-ms="1500000" data-check-ms="1200000" data-step="Bake"/)
assert.match(interactive(read('MolassesRaisinBread')), /data-recipe-ms="10800000" data-check-ms="7200000"/)
assert.doesNotMatch(svg(parse(read('CinnamonRolls'))), /recipe-clock|data-recipe-ms|tabindex/)
assert.doesNotMatch(interactive('1 cup milk -> heat(350F)'), /data-recipe-ms/)
assert.match(interactive('1 cup milk -> heat(3 min)\n+ 1 egg -> mix'), /data-recipe-ms="180000"/)
assert.match(interactive('ingredients {\nmilk 1 cup\n}\nmilk -> heat(60s)\nmilk -> chill'), /data-recipe-ms="60000"/)
assert.deepEqual(durations('1 hr 30 min, 20..25min, 2 days, 5s').map(d=>d.end),[5400000,1500000,172800000,5000])
assert.deepEqual(durations('12 inches, 2..3 cups, 350°F, 0 min, 5–2 mins'), [])
const [bakeRange] = durations('20–25 min')
const bakeTimer = { duration: bakeRange.end, check: bakeRange.check, until: bakeRange.end }
assert.equal(clock(checkRemaining(bakeTimer)), '00:05:00')
assert.equal(tick(bakeTimer, 1199999), undefined)
assert.equal(tick(bakeTimer, 1200000), 'Check now · 00:05:00 left')
assert.equal(tick(bakeTimer, 1500000), 'Time is up')
const timer = { duration: 25000, check: 20000, until: 30000 }
assert.equal(tick(timer,24999),undefined)
assert.match(tick(timer,25000),/Check now/)
assert.equal(tick(timer,25999),undefined)
const refreshed = JSON.parse(JSON.stringify(timer))
assert.equal(tick(refreshed,26000),undefined)
assert.equal(tick(refreshed,30000),'Time is up')
assert.equal(tick(refreshed,31000),undefined)
assert.equal(remaining({until:null,left:2000},90000),2000)
assert.equal(clock(5400000),'01:30:00')
console.log('Interactive times, static exports, ranges and timer milestones passed')

for (const name of ['CinnamonRolls', 'CinnamonFilling', 'CreamCheeseIcing', 'MolassesRaisinBread']) {
  const source = read(name)
  const graph = parse(source)
  assert.doesNotMatch(svg(graph), /<svg style=/)
  for (const minWidth of [520, 620]) {
    const image = minWidth === 520
      ? svg(graph, {}, { timers: true, minWidth })
      : md.render('```recipe\n' + source + '\n```')
    const [, percent, minimum, width] = image.match(/<svg [^>]*?width:([\d.]+)%;min-width:([\d.]+)px[^>]*viewBox="0 0 (\d+)/)
    for (const container of [375, 900]) {
      const scale = Math.max(Number(minimum), container * percent / 100) / width
      const expected = Math.max(container, minWidth) / Math.max(1180, Number(width))
      assert.ok(Math.abs(scale - expected) < 1e-6, name)
    }
  }
}
console.log('Recipe grid text scales match on mobile and desktop')

function guideCounts(source) {
  const graph = parse(source)
  const markup = svg(graph, {}, { timers: true, minWidth: 620 })
  assert.doesNotMatch(svg(graph), /data-guide=/)
  const ids = [...markup.matchAll(/data-guide="(\d+)"/g)].map(match => Number(match[1]))
  const counts = graph.steps.map((_, index) => ids.filter(id => id === index + 1).length)
  assert.ok(counts.every(Boolean), graph.title)
  return counts
}
const rollsGuide = guideCounts(read('CinnamonRolls'))
assert.deepEqual(rollsGuide.slice(0, 5), [4, 1, 5, 4, 2])
assert.deepEqual(rollsGuide.slice(5, 12), Array(7).fill(1))
assert.deepEqual(guideCounts(read('CreamCheeseIcing')), [3, 4, 1])
assert.deepEqual(guideCounts('ingredients {\nmilk 1 cup\n}\nmilk -> heat(60s)\nmilk -> chill'), [1, 1])
for (const name of ['ChocTops', 'AdvancedSoup', 'FermentedPickles', 'MolassesRaisinBread']) guideCounts(read(name))
console.log('Cooking guide groups, numbered instructions and shared inputs passed')

const cookingGrid = svg(parse(read('CinnamonRolls')), {}, { timers: true, minWidth: 620 })
const riseHighlight = cookingGrid.indexOf('data-action="rise in warm place"')
assert.ok(riseHighlight > 0)
assert.ok(cookingGrid.lastIndexOf('fill="#eff6ed"') < riseHighlight)
assert.ok(cookingGrid.lastIndexOf('data-guide=') < cookingGrid.indexOf('<path d='))
assert.ok(cookingGrid.indexOf('<path d=') < cookingGrid.indexOf('<text '))

for (const options of [{}, { timers: true, minWidth: 620 }]) {
  const filling = svg(parse(read('CinnamonFilling')), {}, options)
  assert.match(filling, />mix into<.*>even paste</s)
  assert.match(filling, /M514 26H710V167/)
  assert.match(svg(parse('1 cup flour + 1 tsp salt -> mix'), {}, options), /M514 26H710V120/)
}

// The bread source lists yeast first, but the grid starts with flour and salt.
// After resting, combine those branches before starting the wet ingredients.
const breadArticle = readFileSync(new URL('../src/recipes/molasses-raisin-bread.md', import.meta.url), 'utf8')
for (const source of [read('MolassesRaisinBread'), breadArticle.split('```recipe')[1].split('```')[0]]) {
  const image = svg(parse(source), {}, { timers: true, minWidth: 620 })
  const cells = [...image.matchAll(/data-guide="(\d+)" data-action="([^"]+)" x="([\d.]+)" y="([\d.]+)"/g)]
  const block = n => cells.filter(m => Number(m[1]) === n)
  assert.deepEqual([1,2,3,4,5,6,7].map(n => block(n)[0][2]),
    ['mix', 'stir', 'sprinkle on top', 'rest', 'mix', 'mix', 'mix slowly'])
  assert.deepEqual([1,2,3,4,5,6].map(n => block(n).length), [3,3,2,1,1,5])
  assert.equal(block(1)[0][4], block(5)[0][4])
  assert.ok(Number(block(5)[0][3]) > Number(block(3).at(-1)[3]))
}

const boil = interactive('2 cups vinegar -> boil(5 minutes)')
assert.equal(interactive('2 cups vinegar -> boil (5 minutes)'), boil)
assert.equal(interactive('2 cups vinegar -> boil   (5 minutes)'), boil)
assert.match(boil, /data-recipe-ms="300000"/)
assert.throws(() => parse('2 cups vinegar -> boil (5 minutes'), /Expected action/)
const picklesPage = page.render(readFileSync(new URL('../src/recipes/mustard-pickles.md', import.meta.url), 'utf8'), {})
assert.match(picklesPage, /href="#brine"/)
assert.match(picklesPage, /data-recipe-ms="43200000"/)
assert.match(picklesPage, /data-recipe-ms="300000"/)

const flan = svg(parse(readFileSync(new URL('../src/recipes/flan-for-one.md', import.meta.url), 'utf8')
  .match(/```recipe\n([\s\S]*?)```/)[1]))
assert.match(flan, /text-anchor="start"[^>]*>Boil without stirring</)
assert.match(flan, /text-anchor="start"[^>]*>stir over low</)
