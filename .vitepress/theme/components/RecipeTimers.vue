<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { checkRemaining, clock, remaining, tick } from '../../../src/recipe-schematic/timers.mjs'

const key = 'recipe-schematic.timers.v1'
const timers = ref([])
const now = ref(Date.now())
const collapsed = ref(false)
const permission = ref('unsupported')
const message = ref('')
const temporary = ref(false)
const next = computed(() => Math.min(...timers.value.map(t => remaining(t, now.value))))
let interval
watch(() => timers.value.some(t => !t.done && t.until !== null), running => {
  if (running) interval = window.setInterval(update, 500)
  else window.clearInterval(interval)
})

function save() {
  try { localStorage.setItem(key, JSON.stringify(timers.value)) }
  catch { temporary.value = true }
}
function restore() {
  try {
    const values = JSON.parse(localStorage.getItem(key) || '[]')
    timers.value = values.filter(t => t && typeof t.name === 'string' &&
      Number.isFinite(t.duration) && Number.isFinite(t.left) &&
      (t.until === null || Number.isFinite(t.until)))
  } catch { temporary.value = true }
}
function update() {
  if (!timers.value.length) return
  now.value = Date.now()
  for (const timer of timers.value) {
    const alert = tick(timer, now.value)
    if (!alert) continue
    save()
    collapsed.value = false
    message.value = timer.name + ' · ' + alert
    if (permission.value === 'granted') {
      try { new Notification(timer.name, { body: alert, tag: timer.id }) }
      catch { permission.value = 'unsupported' }
    }
  }
}
async function enableAlerts() {
  try { permission.value = await Notification.requestPermission() }
  catch { permission.value = 'unsupported' }
}
function activate(event) {
  if (event.type === 'keydown' && (event.repeat || !['Enter', ' '].includes(event.key))) return
  const target = event.target.closest?.('.recipe-schematic [data-recipe-ms], .editor .diagram [data-recipe-ms]')
  if (!target) return
  event.preventDefault()
  const duration = Number(target.dataset.recipeMs)
  const check = Number(target.dataset.checkMs)
  const svg = target.ownerSVGElement
  const recipe = svg.querySelector('title')?.textContent || svg.getAttribute('aria-label') || ''
  const name = [recipe, target.dataset.step].filter(Boolean).join(' · ')
  now.value = Date.now()
  timers.value.unshift({
    id: globalThis.crypto?.randomUUID?.() ?? String(Date.now() + Math.random()), name, duration, check,
    until: now.value + duration, left: duration, checked: false, done: false
  })
  message.value = name + ' started'
  collapsed.value = false
  save()
}
function toggle(timer) {
  update()
  if (timer.done) return
  if (timer.until === null) timer.until = now.value + timer.left
  else {
    timer.left = remaining(timer, now.value)
    timer.until = null
  }
  save()
}
function reset(timer) {
  now.value = Date.now()
  Object.assign(timer, { checked: false, done: false, until: now.value + timer.duration, left: timer.duration })
  message.value = timer.name + ' restarted'
  save()
}
function cancel(timer) {
  timers.value = timers.value.filter(t => t.id !== timer.id)
  message.value = ''
  save()
}
function sync(event) {
  if (event.key === key) {
    restore()
    update()
  }
}
onMounted(() => {
  if ('Notification' in window && window.isSecureContext) permission.value = Notification.permission
  restore()
  update()
  document.addEventListener('click', activate)
  document.addEventListener('keydown', activate)
  document.addEventListener('visibilitychange', update)
  window.addEventListener('storage', sync)
})
onUnmounted(() => {
  window.clearInterval(interval)
  document.removeEventListener('click', activate)
  document.removeEventListener('keydown', activate)
  document.removeEventListener('visibilitychange', update)
  window.removeEventListener('storage', sync)
})
</script>

<template>
  <aside v-if="timers.length" class="recipe-timers" aria-label="Recipe timers">
    <button class="timer-header" :aria-expanded="!collapsed" @click="collapsed = !collapsed">
      <span>◷ &nbsp;{{ timers.length }} {{ timers.length === 1 ? 'timer' : 'timers' }}</span>
      <span v-if="collapsed">{{ clock(next) }}</span>
      <span>{{ collapsed ? 'Show' : 'Minimize' }}</span>
    </button>
    <span class="timer-live" role="status">{{ message }}</span>
    <div v-show="!collapsed" class="timer-list">
      <div v-for="t in timers" :key="t.id" class="timer-item" :class="{ ready: t.done || t.checked }">
        <strong>{{ t.name }}</strong>
        <div class="readout">
          <time>{{ clock(remaining(t, now)) }}</time>
          <span>{{ t.done ? 'Time is up' : t.until === null ? 'Paused' : t.checked ? 'Check now' : 'Running' }}</span>
        </div>
        <small v-if="t.check && !t.checked && !t.done">First check at {{ clock(checkRemaining(t)) }} remaining</small>
        <div class="timer-controls">
          <button class="primary" v-if="!t.done" @click="toggle(t)">{{ t.until === null ? 'Resume' : 'Pause' }}</button>
          <button @click="reset(t)">Restart</button>
          <button @click="cancel(t)">{{ t.done ? 'Dismiss' : 'Cancel' }}</button>
        </div>
      </div>
      <div class="timer-help">
        <button v-if="permission === 'default'" @click="enableAlerts">Enable notifications</button>
        <span v-else-if="permission === 'granted'">Notifications enabled</span>
        <span v-else>In-page alerts only</span>
        <div>Keep this tab open. Background alerts can be delayed.</div>
        <div v-if="temporary">Storage unavailable. Timers will clear on refresh.</div>
      </div>
    </div>
  </aside>
</template>

<style>
@media screen {
  [data-recipe-ms] { cursor:pointer; fill:#3451b2; text-decoration:underline; }
  [data-recipe-ms]:hover, [data-recipe-ms]:focus-visible { fill:#25378a; outline:2px solid #3451b2; outline-offset:3px; }
}
.recipe-timers {
  position:fixed; right:16px; bottom:calc(16px + env(safe-area-inset-bottom)); z-index:60;
  width:min(324px, calc(100vw - 32px)); background:var(--vp-c-bg); color:var(--vp-c-text-1);
  border:1px solid var(--vp-c-divider); border-radius:12px; box-shadow:var(--vp-shadow-3); overflow:hidden; font-size:14px;
  line-height:1.4; font-variant-numeric:tabular-nums;
}
.recipe-timers .timer-live { position:absolute; width:1px; height:1px; clip-path:inset(50%); overflow:hidden; }
.recipe-timers .timer-header, .recipe-timers .readout { display:flex; justify-content:space-between; align-items:center; gap:10px; }
.recipe-timers .timer-header { width:100%; background:var(--vp-c-bg-soft); color:var(--vp-c-text-1); border-bottom:1px solid var(--vp-c-divider); padding:9px 16px; font-size:13px; font-weight:600; }
.recipe-timers .timer-header span:last-child, .recipe-timers .timer-help button { color:var(--vp-c-brand-1); }
.recipe-timers .timer-header:hover { background:var(--vp-c-default-soft); }
.recipe-timers .timer-list { max-height:55vh; overflow:auto; overscroll-behavior:contain; }
.recipe-timers .timer-item { padding:14px 16px; border-bottom:1px solid var(--vp-c-divider); overflow-wrap:anywhere; }
.recipe-timers .readout { margin-top:6px; }
.recipe-timers time { font-family:var(--vp-font-family-mono); font-size:26px; font-weight:600; }
.recipe-timers .ready .readout span { background:var(--vp-c-warning-soft); color:var(--vp-c-warning-1); padding:4px 9px; border-radius:8px; font-weight:bold; }
.recipe-timers .timer-controls { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }

.recipe-timers .timer-help { padding:12px 16px; color:var(--vp-c-text-2); font-size:12px; }
.recipe-timers .timer-help button { text-decoration:underline; font-weight:600; margin-bottom:4px; }
@media print {
  .recipe-timers, .recipe-clock { display:none !important; }
}
</style>
