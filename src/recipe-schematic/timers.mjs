// Match explicit durations only in step parameters. A range has one unit.
const number = String.raw`\d+(?:\.\d+)?`
const unit = String.raw`(?:days?|d|hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\b`
const amount = new RegExp(`(${number})\\s*(${unit})`, 'gi')
const duration = new RegExp(
  String.raw`(?<![\w./])(${number})(?:\s*(?:\.\.|–|—|-|to)\s*(${number}))?\s*(${unit})(?:\s+${number}\s*${unit})*`, 'gi'
)
const ms = (n, u) => Math.round(Number(n) * ({ d:86400, h:3600, m:60, s:1 })[u[0].toLowerCase()] * 1000)

export function durations(text) {
  const matches = []
  for (const [raw, lo, hi, u] of text.matchAll(duration)) {
    const parts = [...raw.matchAll(amount)]
    const end = hi ? ms(hi, u) : parts.reduce((sum, [, n, unit]) => sum + ms(n, unit), 0)
    const check = hi ? ms(lo, u) : 0
    if (hi && (parts.length !== 1 || !check || check >= end)) continue
    if (end >= 1000 && Number.isSafeInteger(end) && end < 8e15) matches.push({ raw, check, end })
  }
  return matches
}

// Avoid wrapping a clickable time across two SVG text nodes.
export function protectTimes(s) {
  return s.replace(duration, match => match.replaceAll(' ', '\u00a0'))
}

export function timerText(s, action, escape) {
  let result = '', cursor = 0
  const name = action.replaceAll('_', ' ')
  const label = name.charAt(0).toUpperCase() + name.slice(1)
  for (const { raw, check, end } of durations(s)) {
    const start = s.indexOf(raw, cursor)
    const attr = v => escape(v).replaceAll('"', '&quot;')
    result += escape(s.slice(cursor, start)) +
      `<tspan role="button" tabindex="0" data-recipe-ms="${end}" data-check-ms="${check}" data-step="${attr(label)}" aria-label="Start timer for ${attr(label)}, ${attr(raw)}"><tspan class="recipe-clock" aria-hidden="true">◷ </tspan>${escape(raw)}</tspan>`
    cursor = start + raw.length
  }
  return result + escape(s.slice(cursor))
}

export function remaining(timer, now) {
  return timer.until === null ? timer.left : Math.max(0, timer.until - now)
}

export function clock(ms) {
  const seconds = Math.ceil(ms / 1000)
  const pad = value => String(value).padStart(2, '0')
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(pad).join(':')
}

// Recipe ranges store the first check as elapsed time. The display counts down.
export function checkRemaining(timer) {
  return timer.duration - timer.check
}

export function tick(timer, now) {
  if (timer.until === null || timer.done) return
  const left = remaining(timer, now)
  if (!left) {
    timer.done = true
    return 'Time is up'
  }
  if (timer.check && !timer.checked && left <= checkRemaining(timer)) {
    timer.checked = true
    return 'Check now · ' + clock(left) + ' left'
  }
}
