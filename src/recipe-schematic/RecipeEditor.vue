<script setup>
import { ref, computed, onMounted } from 'vue'
import { parse, svg } from './renderer.mjs'
import choc from './ChocTops.recipe?raw'
import rolls from './CinnamonRolls.recipe?raw'
import filling from './CinnamonFilling.recipe?raw'
import icing from './CreamCheeseIcing.recipe?raw'
import molasses from './MolassesRaisinBread.recipe?raw'
import soup from './AdvancedSoup.recipe?raw'
import pickles from './FermentedPickles.recipe?raw'

const blank = `recipe "Untitled Recipe"
# note "Makes 4 servings"
# prep "Preheat oven to 350°F"

ingredients {
  # flour "2 cups flour"
  # salt "1 tsp salt"
}

steps {
  # flour + salt -> mix
}
`

const examples = {
  'Blank Template': blank,
  'Choc Tops': choc,
  'Cinnamon Rolls': rolls,
  'Cinnamon Filling': filling,
  'Cream Cheese Icing': icing,
  'Molasses Raisin Bread': molasses,
  'Soup and Toast': soup,
  'Fermented Pickles': pickles
}
const selected = ref('Choc Tops')
const source = ref(choc)
onMounted(() => {
  const slug = new URLSearchParams(window.location.search).get('recipe')
  const name = Object.keys(examples).find(key => key.toLowerCase().replaceAll(' ', '-') === slug)
  if (name) replace(name, examples[name])
})
const file = ref(null)
const preview = computed(() => {
  try {
    const graph = parse(source.value)
    return { image: svg(graph, __RECIPE_CATALOG__), title: graph.title,
      status: (graph.ingredients.size - graph.choiceOptions.size - graph.uses.size) +
        ' ingredients · ' + graph.steps.length + ' steps' }
  } catch (error) {
    if (error.message.endsWith('Add a step to begin')) {
      return { empty: true, status: 'Add a step to start the preview.' }
    }
    return { status: error.message }
  }
})
function replace(name, text) {
  if (source.value !== examples[selected.value] && !confirm('Replace your current edits?')) return
  selected.value = name
  source.value = text
}
function choose(event) {
  const name = event.target.value
  replace(name, examples[name])
  event.target.value = selected.value
}
async function openFile(event) {
  const input = event.target
  if (input.files.length) replace('', await input.files[0].text())
  input.value = ''
}
function download(data, extension, type) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([data], { type }))
  link.download = (preview.value.title || 'schematic').replace(/[^\w-]+/g, '-') + extension
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
function printDiagram() { window.print() }
</script>

<template>
  <div class="editor">
    <div class="tools">
      <select aria-label="Example recipe" :value="selected" @change="choose">
        <option disabled value="">Opened file</option>
        <option v-for="(_, name) in examples" :key="name">{{ name }}</option>
      </select>
      <input ref="file" hidden type="file" accept=".recipe,.txt" @change="openFile">
      <button @click="file.click()">Open</button>
      <button @click="download(source, '.recipe', 'text/plain')">Save .recipe</button>
      <button :disabled="!preview.image" @click="printDiagram">Print / PDF</button>
      <button class="export" :disabled="!preview.image" @click="download(preview.image, '.svg', 'image/svg+xml')">Export SVG</button>
    </div>
    <div class="panels">
      <div class="input">
        <label for="recipe-source">Recipe source</label>
        <textarea id="recipe-source" v-model="source" spellcheck="false" wrap="off" />
        <div role="status" :class="{ error: !preview.image && !preview.empty }">{{ preview.status }}</div>
      </div>
      <div class="output">
        <strong>Preview</strong>
        <p v-if="preview.empty">Write your ingredients and steps, or remove the # before the example ingredients and step to try them.</p>
        <div v-if="preview.image" class="diagram" role="group" :aria-label="preview.title" v-html="preview.image"></div>
      </div>
    </div>
    <details>
      <summary>Syntax guide</summary>
      Write one step per line. Combine inputs with <code>+</code> and introduce an action with <code>-></code>.
      Start with either symbol to reuse the last result. Use <code>eggs -> separate -> [yolks, whites]</code>
      to split an ingredient, then name the part you need in the next step.
      Use <code>prep "Preheat oven"</code> for a preparation step, <code>note "Prep: 30 min"</code> for each line in Notes, and <code>#</code> for comments.
      <p><strong>Soup and Toast</strong> shows how to label portions and prepare two dishes together.</p>
      <ul>
        <li>Mark an ingredient with <code>optional herbs "Fresh herbs"</code> or add <code>optional herbs</code> after declaring it.</li>
        <li><code>use "Molasses Raisin Bread" -> bread</code> links to a matching blog recipe. Unmatched or ambiguous names stay plain text.</li>
        <li>Set a link explicitly with <code>use [Bread](/recipes/molasses-raisin-bread) -> bread</code> or use a full HTTPS URL. Links open the recipe without importing its steps.</li>
        <li>Label portions with <code>butter -> divide -> [a "4 tbsp", b "3 tbsp"]</code>. You can put each portion on its own line.</li>
        <li>Put independent steps inside <code>parallel { … }</code> on separate lines. Use their named outputs to bring them together.</li>
      </ul>
      <p><strong>Fermented Pickles</strong> shows how to list alternatives and repeat a check.</p>
      <ul>
        <li><code>choose vessel [jar, crock]</code> lists the options above the diagram.</li>
        <li><code>repeat daily { check progress } until "ready"</code> applies to the previous result. Continue with <code>-></code>.</li>
      </ul>
    </details>
  </div>
</template>

<style scoped>
:global(.schematic-page .VPDoc .content-container) { max-width: 1100px !important; }
.tools { display:flex; flex-wrap:wrap; gap:8px; margin:24px 0 16px; }
button, select { background:var(--vp-c-default-soft); color:var(--vp-c-text-1); padding:6px 14px; border-radius:20px; font-size:14px; font-weight:600; cursor:pointer; }
select { appearance:auto; margin-right:auto; }
button:hover, select:hover { background:var(--vp-c-default-3); }
.export { background:var(--vp-button-brand-bg); color:var(--vp-button-brand-text); }
.export:hover { background:var(--vp-button-brand-hover-bg); }
button:disabled { opacity:.5; cursor:default; }
.panels { display:grid; grid-template-columns:minmax(0, 1fr); gap:20px; }
label, .output strong { display:block; margin-bottom:8px; font-weight:600; }
textarea, .diagram { width:100%; border:1px solid var(--vp-c-divider); border-radius:8px; }
textarea { display:block; padding:14px; height:clamp(280px,38vh,420px); resize:vertical; background:var(--vp-code-block-bg); color:var(--vp-c-text-1); font:14px/1.6 var(--vp-font-family-mono); }
textarea:focus { outline:2px solid var(--vp-c-brand-1); }
.diagram { overflow:auto; background:white; }
.diagram :deep(svg) { display:block; width:100%; min-width:520px; height:auto; }
[role=status] { color:var(--vp-c-text-2); font-size:13px; margin-top:6px; }
.error { color:var(--vp-c-danger-1); }
summary { cursor:pointer; font-weight:600; }
details { margin-top:16px; }
@media(max-width:800px) {
  textarea { height:280px; }
}
@media print {
  :global(.schematic-page .VPNav), :global(.schematic-page .VPLocalNav), :global(.schematic-page .VPFooter), :global(.schematic-page .VPDocFooter), :global(.schematic-page .vp-doc > div > :not(.editor)), .tools, .input, strong, details { display:none !important; }
  .panels { display:block; }
  .diagram :deep(svg) { min-width:0; max-height:90vh; }
}
</style>
