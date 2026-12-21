function parse(source) {
  const g={title:'Untitled recipe',meta:[],notes:[],ingredients:new Map(),steps:[]}
  const known=new Set()
  let block='',last='',n=0
  function fail(message){throw Error('Line '+n+' · '+message)}
  function add(key,label){
    if(known.has(key)) fail('Duplicate name '+key)
    known.add(key)
    g.ingredients.set(key,label)
    return key
  }
  for(const raw of source.split(/\r?\n/)){
    n++
    const s=raw.trim()
    if(!s||s.startsWith('#'))continue
    if(s==='}'){
      if(!block)fail('Unexpected }')
      block=''
      continue
    }
    if(/^(ingredients|steps)\s*\{$/.test(s)){
      if(block)fail('Close '+block+' first')
      block=s.split(/\s|\{/)[0]
      continue
    }
    if(block==='ingredients'){
      const m=s.match(/^(\w+)\s+(.+)$/)
      if(!m)fail('Expected name and quantity')
      add(m[1],m[2].startsWith('"') && m[2].endsWith('"') ? m[2].slice(1,-1) : m[2]+' '+m[1].replaceAll('_',' '))
      continue
    }
    if(!block && /^recipe\s+".+"$/.test(s)){g.title=s.split('"')[1];continue}
    if (!block && /^note ".+"$/.test(s)) {
      g.notes.push(s.slice(6, -1))
      continue
    }
    if(!block && /^prep ".+"$/.test(s)){g.meta.push(s.slice(6,-1));continue}
    if(!block && /^(oven|pan)\s+/.test(s)){g.meta.push(s.replaceAll('"',''));continue}
    const parts=s.split(/->|→/).map(x=>x.trim())
    if(parts.length<2||parts.length>3)fail('Expected inputs -> action -> result')
    const inputs=parts[0].split('+').map((x,i)=>{
      x=x.trim()
      if(!x&&!i&&last===null)fail('Name an output after a split')
      if(!x&&!i&&last)return last
      if(known.has(x))return x
      if(/^\d.*\s+\S/.test(x))return add('@'+n+'_'+i,x)
      fail(x?'Unknown input '+x:'Missing input')
    })
    const action=parts[1].match(/^([a-zA-Z_]\w*)(?:\(([^()]*)\))?$/)
    if(!action)fail('Expected action or action(parameters)')
    const result=parts[2]??'$'+n
    const split=result.startsWith('[')&&result.endsWith(']')
    const outputs=split?result.slice(1,-1).split(',').map(x=>x.trim()):[result]
    if(split&&outputs.length<2)fail('A split needs at least two outputs')
    for(const name of outputs){
      if(parts.length===3&&!/^[a-zA-Z_]\w*$/.test(name))fail('Invalid result name')
      if(known.has(name))fail('Duplicate name '+name)
      known.add(name)
    }
    last=split?null:result
    g.steps.push({inputs,action:action[1],params:action[2]||'',outputs,out:last})
  }
  if(block)fail('Missing } for '+block)
  if(!g.steps.length)fail('Add a step to begin')
  return g
}

function listSvg(g){
  const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const ink='#213e36',accent='#b44726'
  let body='',y=0
  function label(x,v,s,size=15,color=ink,face='sans-serif'){
    body+='<text x="'+x+'" y="'+v+'" font-family="'+face+'" font-size="'+size+'" fill="'+color+'">'+esc(s)+'</text>'
  }
  function lines(x,v,s,limit,size=15,color=ink,face){
    const chunks=s.match(new RegExp('.{1,'+limit+'}(?:\\s|$)|.{1,'+limit+'}','g'))||[]
    for(const chunk of chunks){label(x,v,chunk.trim(),size,color,face);v+=size+6}
    return v
  }
  y=lines(32,54,g.title,24,34,ink,'Georgia,serif')
  y=lines(34,y-5,[...(g.notes.length ? [g.notes.join(' · ')] : []), ...g.meta].join('   /   ').toUpperCase(),56,13,accent)+30
  const refs=new Map()
  for(const [idx,step] of g.steps.entries()){
    const start=y
    for(const input of step.inputs){
      const name=g.ingredients.get(input)??refs.get(input)
      y=lines(34,y,name,26,15,refs.has(input)?accent:ink)+5
    }
    const end=y-26
    const mid=(start+end)/2-5
    body+='<path d="M288 '+(start-13)+' h10 V'+(end+4)+' h-10 M298 '+mid+' H332" stroke="#9aa99c" fill="none" stroke-width="1.5"/>'
    body+='<circle cx="346" cy="'+mid+'" r="14" fill="'+ink+'"/>'
    label(346-3.6*String(idx+1).length,mid+4,String(idx+1),12,'white','monospace')
    let v=lines(372,mid+6,step.action.replaceAll('_',' ').toUpperCase(),19,17)
    v=lines(372,v,step.params.replaceAll(',',' · '),25,14,accent)
    for(const name of step.outputs){
      const result=name.startsWith('$')?'':name.replaceAll('_',' ')
      refs.set(name,'From '+(idx+1)+(result?' · '+result:''))
      if(result)v=lines(372,v,'→ '+result,25,14)
    }
    y=Math.max(y,v)+3
    body+='<path d="M32 '+y+' H608" stroke="#dddcd1"/>'
    y+=34
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="'+y+'" viewBox="0 0 640 '+y+'"><rect width="100%" height="100%" fill="#fffdf5"/>'+body+'</svg>'
}
// Each preparation occupies a contiguous range of ingredient rows.
// Inputs first used at different depths leave open space before their join.
function svg(g) {
  const used = new Set(),
    nodes = new Map(),
    rows = [],
    cells = [],
    widths = [488]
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
  function wrap(s, max) {
    const lines = []
    let line = ''
    for (const word of s.split(/\s+/)) {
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
  const splits = [],
    references = new Map()
  for (const step of g.steps) {
    for (const key of step.inputs) {
      // Shared outputs cannot be represented by a single merged cell.
      if (used.has(key)) return listSvg(g)
      used.add(key)
    }
    if (step.outputs.length === 1) nodes.set(step.out, step)
    else {
      const id = splits.length + 1
      splits.push(step)
      for (const name of step.outputs)
        references.set(name, '[' + id + '] ' + name.replaceAll('_', ' '))
    }
  }
  function visit(key) {
    const step = typeof key === 'object' ? key : nodes.get(key)
    if (!step) {
      const lines = wrap(g.ingredients.get(key) ?? references.get(key), 470)
      rows.push({ lines, h: 12 + 35 * lines.length })
      return 0
    }
    const a = rows.length
    const depth = 1 + Math.max(...step.inputs.map(visit))
    const b = rows.length
    const lines = step.action.split('_')
    for (const arg of step.params
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)) {
      const t = arg.match(/^(\d+)([FC])$/)
      const range = arg.match(/^(\d+)\.\.(\d+)([a-z]+)$/i)
      if (t) {
        const temp = t[1] + '°' + t[2]
        lines.push(lines.at(-1).endsWith('°F') && t[2] === 'C' ? '(' + temp + ')' : temp)
      } else if (range) lines.push(range[1] + ' to ' + range[2], range[3])
      else lines.push(...wrap(arg, 155))
    }
    widths[depth] = Math.max(
      widths[depth] || 71,
      ...lines.map((l) => Math.min(230, measure(l) + 28))
    )
    distribute(a, b, lines.length * 35 + 12)
    cells.push({ a, b, depth, lines, split: step.outputs.length > 1 })
    if (step.outputs.length > 1) {
      const labels = step.outputs.map((name) => references.get(name))
      const lines = labels.flatMap((label) => wrap(label, 390))
      distribute(a, b, lines.length * 35 + 12)
      cells.at(-1).labels = lines
    }
    return depth
  }
  for (const split of splits) visit(split)
  const roots = [...nodes.keys()].filter((k) => !used.has(k))
  // Only peel off the final chain that acts on the entire mixture.
  const finishing = []
  if (roots.length === 1 && [...g.ingredients.keys(), ...references.keys()].every(k => used.has(k))) {
    let step = nodes.get(roots[0])
    while (step.inputs.length === 1 && nodes.has(step.inputs[0])) {
      finishing.push(step)
      step = nodes.get(step.inputs[0])
    }
    finishing.reverse()
    roots[0] = step.out
  }
  for (const key of roots) visit(key)
  for (const key of g.ingredients.keys()) if (!used.has(key)) visit(key)
  const offsets = (sizes, start) => sizes.reduce((arr, w) => [...arr, arr.at(-1) + w], [start])
  if (splits.length) {
    const required = Math.max(...cells.filter((c) => c.split).map((c) => c.depth))
    while (widths.length <= required + 1) widths.push(0)
    const free = widths.slice(required + 1).reduce((a, b) => a + b, 0)
    widths[widths.length - 1] += Math.max(0, 420 - free)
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
  const y = offsets(
      rows.map((r) => r.h),
      top.at(-1)
    ),
    numberEnd = 96,
    divider = Math.round(numberEnd + (right - numberEnd) * 0.57),
    finishRows = finishing.map(step => {
      const action = step.action.replaceAll('_', ' ')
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
        else bold.push(...wrap(value, detailWidth))
      }
      const detail = conditions ? wrap(conditions, detailWidth) : []
      const end = parts.length ? divider : right
      const lines = wrap(action[0].toUpperCase() + action.slice(1), end - numberEnd - 28)
      return { lines, end, bold, detail, height: 24 + 35 * Math.max(lines.length, bold.length + detail.length) }
    }),
    edges = offsets(finishRows.map(row => row.height), y.at(-1)),
    bottom = edges.at(-1),
    h = bottom + 26
  let labels = '',
    path = ''
  function boxText(lines, l, r, t, b, left = false) {
    lines.forEach((s, i) => {
      const v = (t + b) / 2 + (i - (lines.length - 1) / 2) * 35 + 10
      labels +=
        '<text x="' +
        (left ? l + 12 : (l + r) / 2) +
        '" y="' +
        v +
        '" text-anchor="' +
        (left ? 'start' : 'middle') +
        '" textLength="' +
        Math.min(measure(s), r - l - 20) +
        '" lengthAdjust="spacingAndGlyphs">' +
        esc(s) +
        '</text>'
    })
  }
  headers.forEach((lines, i) => {
    boxText(lines, 26, right, top[i], top[i + 1])
    path += 'M26 ' + top[i + 1] + 'H' + right
  })
  rows.forEach((row, i) => {
    boxText(row.lines, 26, x[1], y[i], y[i + 1], true)
    path += 'M26 ' + y[i + 1] + 'H' + x[1]
  })
  path += 'M' + x[1] + ' ' + y[0] + 'V' + y.at(-1)
  finishRows.forEach(({ lines, end, bold, detail }, i) => {
    const t = edges[i], b = edges[i + 1]
    path += `M26 ${t}H${right}M${numberEnd} ${t}V${b}`
    labels += `<rect x="28" y="${t + 2}" width="${numberEnd - 30}" height="${b - t - 4}" fill="#eff6ed"/>`
    labels += '<g fill="#376848" font-weight="bold">'
    boxText([String(i + 1)], 26, numberEnd, t, b)
    labels += '</g>'
    boxText(lines, numberEnd, end, t, b, true)
    if (end === right) return
    path += `M${divider} ${t}V${b}`
    labels += '<g font-weight="bold">'
    boxText(bold, divider, right, t, b - 35 * detail.length, true)
    labels += '</g>'
    boxText(detail, divider, right, t + 35 * bold.length, b, true)
  })
  for (const { a, b, depth: d, lines, labels } of cells) {
    if (labels) {
      boxText(labels, x[d + 1], right, y[a], y[b], true)
      path += 'M26 ' + y[b] + 'H' + right
    }
    boxText(lines, x[d], x[d + 1], y[a], y[b])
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
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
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
    '" fill="none" stroke="#fffde0" stroke-width="10"/><path d="' +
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
if(typeof module!=='undefined')module.exports={parse,svg}
