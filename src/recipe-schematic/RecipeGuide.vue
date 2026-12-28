<script>
// Several component recipes can be open on one page.
let keyboardOwner = null
</script>

<script setup>
import { nextTick, onMounted, onBeforeUnmount, ref } from 'vue'

const root = ref(null)
const current = ref(0)
const total = ref(0)
const name = ref('')
const controls = ref(null)
const groups = new Map()
const forward = ref(null)

function takeFocus() {
  if (current.value) keyboardOwner = root.value
}

function navigate(event) {
  if (!current.value || keyboardOwner !== root.value || event.defaultPrevented ||
      event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (event.target !== document.body && event.target !== document &&
      !controls.value.contains(event.target)) return
  const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
  if (!delta) return
  event.preventDefault()
  const id = current.value + delta
  if (id >= 1 && id <= total.value) show(id)
}

onMounted(() => {
  for (const cell of root.value.querySelectorAll('rect[data-guide]')) {
    const id = Number(cell.dataset.guide)
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(cell)
  }
  total.value = groups.size
  document.addEventListener('keydown', navigate)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', navigate)
  if (keyboardOwner === root.value) keyboardOwner = null
})

async function show(id) {
  const starting = !current.value
  for (const cell of groups.get(current.value) || []) cell.setAttribute('visibility', 'hidden')
  current.value = id > total.value ? 0 : id
  const cells = groups.get(current.value)
  if (!cells) {
    keyboardOwner = null
    await nextTick()
    controls.value?.querySelector('button')?.focus({ preventScroll: true })
    return
  }
  takeFocus()
  name.value = cells[0].dataset.action
  for (const cell of cells) cell.setAttribute('visibility', 'visible')
  await nextTick()
  if (starting) forward.value?.focus({ preventScroll: true })
  const bounds = cells.map(cell => cell.getBoundingClientRect())
  const top = Math.min(...bounds.map(r => r.top))
  const bottom = Math.max(...bounds.map(r => r.bottom))
  const safeTop = parseFloat(getComputedStyle(controls.value).top) + controls.value.offsetHeight + 12
  if (top < safeTop || bottom > window.innerHeight - 20) {
    const space = Math.max(0, window.innerHeight - safeTop - (bottom - top))
    window.scrollBy(0, top - safeTop - space / 3)
  }
  const pane = cells[0].ownerSVGElement.parentElement
  pane.scrollLeft += Math.min(...bounds.map(r => r.left)) - pane.getBoundingClientRect().left - 12
}
</script>

<template>
  <div ref="root" class="recipe-guide">
    <div v-if="total" ref="controls" class="guide-bar" @focusin="takeFocus" :class="{ active: current }">
      <button v-if="!current" type="button" class="primary" @click="show(1)">Start</button>
      <template v-else>
        <span role="status">{{ current }} / {{ total }} · {{ name }}</span>
        <button type="button" aria-keyshortcuts="ArrowLeft" :disabled="current === 1" @click="show(current - 1)"><b aria-hidden="true">←</b> Back</button>
        <button ref="forward" type="button" class="primary" :aria-keyshortcuts="current < total ? 'ArrowRight' : undefined" @click="show(current + 1)">{{ current === total ? 'Finish' : 'Next' }}<b v-if="current < total" aria-hidden="true"> →</b></button>
        <button type="button" @click="show(0)">Exit</button>
      </template>
    </div>
    <slot />
  </div>
</template>

<style scoped>
.guide-bar {
  /* On mobile only the 48px Menu row stays pinned. */
  top:calc(var(--vp-layout-top-height, 0px) + 48px); z-index:4;
  display:flex; flex-wrap:wrap; align-items:center; gap:6px;
  background:var(--vp-c-bg); padding:6px 0; font-size:14px;
}
/* VitePress fixes the main header at 960px and hides the local
   navigation at 1280px or when there are no outline headings. */
@media (min-width:960px) {
  .guide-bar { top:calc(var(--vp-layout-top-height, 0px) + var(--vp-nav-height, 64px)); }
}
@media (min-width:960px) and (max-width:1279.98px) {
  html:has(.VPLocalNav:not(.empty)) .guide-bar {
    top:calc(var(--vp-layout-top-height, 0px) + var(--vp-nav-height, 64px) + 48px);
  }
}
.guide-bar.active { position:sticky; border-bottom:1px solid var(--vp-c-divider); }
.guide-bar span { flex:1 1 160px; font-weight:600; overflow-wrap:anywhere; }
.guide-bar button:disabled { opacity:.45; cursor:default; }
@media (max-width:540px) { .guide-bar span { flex-basis:100%; } }
@media print { .guide-bar, .recipe-guide :deep([data-guide]) { display:none; } }
</style>
