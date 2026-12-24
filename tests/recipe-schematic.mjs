import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import MarkdownIt from 'markdown-it'
import plugin from '../.vitepress/recipe-schematic/markdown-it.mjs'
import { parse, svg } from '../src/recipe-schematic/renderer.mjs'

const md = new MarkdownIt().use(plugin)
const read = name => readFileSync(new URL('../src/recipe-schematic/' + name + '.recipe', import.meta.url), 'utf8')

for (const name of ['ChocTops', 'MolassesRaisinBread', 'AdvancedSoup', 'FermentedPickles']) {
  const source = read(name)
  const markup = md.render('```recipe\n' + source + '\n```')
  const preview = svg(parse(source))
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
  const image = svg(parse(source), catalog)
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

// Continuation lines in a branched mixture use a real hanging indent.
const restLine = bread.match(/<text x="([\d.]+)"[^>]*>2\. Rest \(10 minutes, until<\/text>/)
const foamLine = bread.match(/<text x="([\d.]+)"[^>]*>foaming\)<\/text>/)
assert.ok(restLine && foamLine)
assert.ok(Number(foamLine[1]) > Number(restLine[1]))
assert.doesNotMatch(foamLine[0], /textLength|lengthAdjust/)
