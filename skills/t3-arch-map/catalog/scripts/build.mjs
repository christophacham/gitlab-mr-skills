#!/usr/bin/env node
// Build an inline architecture map: map.json -> one self-contained HTML page for T3's html_render.
// Usage: node build.mjs map.json map.html [--check]
//        node build.mjs --catalog catalog.html [--check]
//   Lays nodes out on a grid, validates ids, endpoints and evidence refs, checks that every drawing type
//   in TYPES is accounted for in "coverage", and injects the data into ../assets/engine.html.
//   --check also writes <out>.check.html with every tab stacked, for one preview.
//   --catalog builds one page from every template in ../assets/templates, to show all types or to test a new one.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const checkArg = args.find(a => a === '--check' || a.startsWith('--check='));
const check = !!checkArg, checkTabs = checkArg && checkArg.includes('=') ? checkArg.slice(8).split(',').filter(Boolean) : null;
const catalog = args.includes('--catalog');
const pos = args.filter(a => !a.startsWith('--')), inp = catalog ? null : pos[0], out = catalog ? pos[0] : pos[1];
if (!out) { console.error('usage: node build.mjs map.json map.html [--check | --check=tabId,tabId]\n       node build.mjs --catalog catalog.html [--check]'); process.exit(2); }
const errors = [], warns = [], missing = [];
const err = m => errors.push(m), warn = m => warns.push(m);

const CANVAS = 712, PADX = 10, GAP = 60, TOP = 44, CHAR = 7.1, TITLE_CHAR = 8.6;
const NODE_KINDS = ['focus', 'own', 'hl', 'ext', 'person', 'data', 'missing'];
const STYLES = ['accent', 'ink', 'muted', 'blocked'];
const BLOCKS = ['view', 'flow', 'table', 'cards', 'score', 'code', 'sim', 'text'];
const TONES = ['good', 'warn', 'bad'], MARKS = ['hl', 'down', 'dim'], CHANGES = ['added', 'changed', 'removed'];
const checkChange = (x, where) => {
  if (x.change == null) { if (x.was != null) err(`${where}: "was" needs change: "changed"`); return; }
  if (!CHANGES.includes(x.change)) err(`${where}: change must be one of ${CHANGES.join(', ')}`);
  textOk(x.was, where, 'was');
  if (x.change === 'changed' && !x.was) warn(`${where}: changed, but no "was" saying what it was before`);
};
// Every drawing type the skill knows: [key, name, group, the question it answers].
// Each has a template in ../assets/templates/<key>.json and a row in ../references/types.md.
const TYPES = [
  ['c4', 'C4 levels', 'Structure', 'What is this, who uses it, what is inside?'],
  ['zones', 'Landscape with zones', 'Structure', 'What sits where, and who runs it?'],
  ['inspector', 'Record inspector', 'Structure', 'What is in this record, and what joins to what?'],
  ['graph', 'Connection graph', 'Structure', 'Who depends on whom?'],
  ['layered', 'Layers', 'Structure', 'Which part may call which?'],
  ['pipeline', 'Pipeline', 'Behaviour', 'What happens to one item, stage by stage?'],
  ['scenario', 'Scenario switch', 'Behaviour', 'Which path does this case take?'],
  ['sequence', 'Sequence flow', 'Behaviour', 'Who says what to whom, in what order?'],
  ['statesim', 'State simulator', 'Behaviour', 'Which moves are possible from here?'],
  ['statemachine', 'State machine', 'Behaviour', 'What are the rules for each state?'],
  ['process', 'Process walk', 'Behaviour', 'Who does which step, and when is it done?'],
  ['lanes', 'Swim lanes', 'Behaviour', 'Who acts, and who waits?'],
  ['todayvs', 'Today and target', 'Decide', 'What exists, and what is wanted?'],
  ['options', 'Options side by side', 'Decide', 'Which options are there?'],
  ['matrix', 'Weighted scorecard', 'Decide', 'Does the choice hold if priorities shift?'],
  ['outage', 'Failure walk', 'Decide', 'What breaks if this part fails?'],
  ['overlay', 'Lens overlay', 'Decide', 'Where is the data? Who owns what?'],
  ['beforeafter', 'Before and after', 'Decide', 'What did this change do?'],
  ['history', 'History and why', 'Decide', 'Why is it built this way?'],
  ['boundary', 'Boundaries and forbidden paths', 'Risk', 'What must never happen?'],
  ['risk', 'Risk register', 'Risk', 'What could go wrong, and how bad?'],
  ['switches', 'Switches and settings', 'Risk', 'Which settings change behaviour?'],
  ['evidence', 'Evidence table', 'Risk', 'How sure are we of each claim?'],
  ['adr', 'Decision record', 'Architecture set', 'What was decided, and why?'],
  ['deploy', 'Infrastructure and deployment', 'Architecture set', 'What runs where, and in how many copies?'],
  ['functional', 'Functional architecture', 'Architecture set', 'Is every function done by some part?'],
  ['interfaces', 'Interface register', 'Architecture set', 'What exactly crosses each connection?'],
  ['security', 'Security architecture', 'Architecture set', 'Who is trusted with what?'],
  ['reliability', 'Reliability and recovery', 'Architecture set', 'How does it fail, and how does it come back?'],
  ['figjam', 'FigJam board', 'Tools', 'Can the team move the boxes in a workshop?'],
  ['mermaid', 'Diagram as text', 'Tools', 'Can the drawing live next to the code?'],
];

// --catalog: merge every template into one map. The templates describe a made-up system, so their refs are not checked.
function loadCatalog() {
  const dir = path.join(here, '..', 'assets', 'templates'), slug = g => g.toLowerCase().replace(/\W+/g, '-');
  const m = {title: 'Every drawing type, shown once on a made-up system',
    lede: 'Beacon books time on ground antennas for satellite operators. It does not exist: **every name, number and path here is invented**, so the templates can be copied without leaking anything real.',
    figures: [{value: String(TYPES.length), label: 'drawing types'}, {value: String(new Set(TYPES.map(t => t[2])).size), label: 'groups'}, {value: '1', label: 'made-up system'}],
    nodeKindLabels: {own: 'part of Beacon', ext: 'outside Beacon, or an end state', hl: 'the subject', data: 'stored data', missing: 'does not exist yet'},
    kinds: {}, views: [], flows: [], sheets: [], tabs: [], coverage: {}};
  const groups = new Map();
  for (const [k, , group] of TYPES) {
    const f = path.join(dir, k + '.json');
    if (!fs.existsSync(f)) { err(`catalog: no template assets/templates/${k}.json`); continue; }
    const t = JSON.parse(fs.readFileSync(f, 'utf8'));
    Object.assign(m.kinds, t.kinds || {});
    for (const key of ['views', 'flows']) for (const x of t[key] || []) if (!m[key].some(y => y.id === x.id)) m[key].push(x);
    if (t.history) { m.history = t.history; m.coverage[k] = {tab: 'history'}; continue; }
    const about = t.about ? [`**Use it when** ${t.about.when}`, `**What makes it this type:** ${t.about.what}`] : [];
    if (!groups.has(group)) groups.set(group, []);
    for (const s of t.sheets || []) { m.sheets.push({...s, intro: [...about, ...[].concat(s.intro || [])]}); groups.get(group).push(s.id); }
    m.coverage[k] = {tab: slug(group)};
  }
  m.tabs = [...groups].map(([g, ids]) => ({id: slug(g), label: g, sheets: ids}));
  if (m.history) m.tabs.push({id: 'history', label: 'History', history: true});
  // the starter map must name every type too, so a new map begins complete
  const starter = JSON.parse(fs.readFileSync(path.join(dir, '_map.json'), 'utf8'));
  for (const [k] of TYPES) if (!starter.coverage || !starter.coverage[k]) err(`assets/templates/_map.json: coverage has no entry for "${k}"`);
  return m;
}
const map = catalog ? loadCatalog() : JSON.parse(fs.readFileSync(inp, 'utf8'));
const base = catalog ? here : path.dirname(path.resolve(inp));

// ---- evidence refs -------------------------------------------------------
const home = process.env.HOME || '';
const roots = Object.fromEntries(Object.entries(map.roots || {}).map(([k, v]) => [k, path.resolve(base, String(v).replace(/^~(?=\/|$)/, home))]));
const defRoot = Object.values(roots)[0];
const lineCount = new Map();
function checkRef(r, where) {
  if (typeof r !== 'string' || !r) return err(`${where}: a ref must be a non-empty string`);
  if (/^https?:\/\//.test(r) || r.startsWith('?')) return;
  if (catalog) return; // the templates describe a made-up system, so there are no files to check
  let m = r.match(/^commit:([0-9a-f]{6,40})(?:@([\w-]+))?$/i);
  if (m) {
    const root = m[2] ? roots[m[2]] : defRoot;
    if (!root) return err(`${where}: ${r}: unknown root`);
    try { execFileSync('git', ['-C', root, 'cat-file', '-e', m[1] + '^{commit}'], {stdio: 'ignore'}); }
    catch { err(`${where}: ${r}: commit not found in ${root}`); }
    return;
  }
  m = r.match(/^(?:@([\w-]+)\/)?([^:]+?)(?::(\d+)(?:-(\d+))?)?$/);
  if (!m) return err(`${where}: ${r}: unrecognised ref (use path:line, @root/path:line, commit:sha, a URL, or ?text for unverified)`);
  const root = m[1] ? roots[m[1]] : defRoot;
  if (!root) return err(`${where}: ${r}: ${m[1] ? `no root "${m[1]}"` : 'no roots in map.json'}`);
  const p = path.resolve(root, m[2]);
  if (!fs.existsSync(p)) return err(`${where}: ${r}: no such file or directory under ${root}`);
  const rel = path.relative(fs.realpathSync(root), fs.realpathSync(p));
  if (rel.startsWith('..') || path.isAbsolute(rel)) return err(`${where}: ${r}: points outside its root ${root}; add a root for it`);
  if (m[3]) {
    if (fs.statSync(p).isDirectory()) return err(`${where}: ${r}: a line number on a directory`);
    if (!lineCount.has(p)) { const t = fs.readFileSync(p, 'utf8'); lineCount.set(p, t === '' ? 0 : t.split('\n').length - (t.endsWith('\n') ? 1 : 0)); }
    const n = lineCount.get(p), lo = +m[3], hi = +(m[4] || m[3]);
    if (lo < 1 || hi < lo || hi > n) err(`${where}: ${r}: lines out of range (file has ${n})`);
  }
}
const refsOf = (o, where, optional = false) => {
  if (o.refs != null && !Array.isArray(o.refs)) return err(`${where}: refs must be an array of strings`);
  const rs = o.refs || []; rs.forEach(r => checkRef(r, where)); if (!rs.length && !optional) missing.push(where);
};
const textOk = (x, where, what) => { if (x != null && typeof x !== 'string' && !(Array.isArray(x) && x.every(s => typeof s === 'string'))) err(`${where}: ${what} must be a string or an array of strings`); };

// ---- text --------------------------------------------------------------
function wrap(text, max) {
  const lines = [];
  for (const para of String(text || '').split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/).filter(Boolean)) {
      if (line && (line + ' ' + w).length > max) { lines.push(line); line = w; } else line = line ? line + ' ' + w : w;
    }
    lines.push(line);
  }
  return lines.length === 1 && !lines[0] ? [] : lines;
}

// ---- grid layout ---------------------------------------------------------
function segHitsRect(x1, y1, x2, y2, r) {
  let t0 = 0, t1 = 1; const dx = x2 - x1, dy = y2 - y1;
  for (const [p, q] of [[-dx, x1 - r.x], [dx, r.x + r.w - x1], [-dy, y1 - r.y], [dy, r.y + r.h - y1]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}
const viewIds = new Set();
function layoutView(v, vi) {
  const where = `view ${v.id || '#' + vi}`;
  if (!v.id) err(`${where}: needs an id`); else if (viewIds.has(v.id)) err(`${where}: duplicate view id`); viewIds.add(v.id);
  if (!v.title) err(`${where}: needs a title`);
  const cols = v.cols || 3;
  if (!(Number.isInteger(cols) && cols >= 1 && cols <= 5)) err(`${where}: cols must be a whole number from 1 to 5`);
  const colW = CANVAS / cols, ids = new Set();
  if (!Array.isArray(v.nodes || []) || !Array.isArray(v.edges || [])) { err(`${where}: nodes and edges must be arrays`); v.nodes = []; v.edges = []; }
  v.nodes = v.nodes || []; v.edges = v.edges || [];
  if (!v.nodes.length) err(`${where}: has no nodes`);
  textOk(v.intro, where, 'intro');
  for (const n of v.nodes) {
    const w2 = `${where} node ${n.id}`;
    if (!n.id) err(`${where}: a node has no id`); else if (ids.has(n.id)) err(`${w2}: duplicate id`); ids.add(n.id);
    if (!n.label) err(`${w2}: needs a label`);
    if (!NODE_KINDS.includes(n.kind)) err(`${w2}: kind "${n.kind}" is not one of ${NODE_KINDS.join(', ')}`);
    const span = n.span || 1;
    if (!(Number.isInteger(span) && span >= 1)) { err(`${w2}: span must be a whole number of 1 or more`); n.span = 1; }
    if (!Number.isInteger(n.col) || !Number.isInteger(n.row) || n.row < 0) { err(`${w2}: needs integer col and row`); n.col = n.col | 0; n.row = Math.max(0, n.row | 0); }
    if (n.col < 0 || n.col + span > cols) err(`${w2}: col ${n.col} + span ${span} is outside ${cols} columns`);
    n.w = colW * span - 2 * PADX; n.x = n.col * colW + PADX;
    checkChange(n, w2);
    const textW = n.w - 28 - (n.num ? 30 : 0);
    if ((n.label || '').length * TITLE_CHAR > textW) warn(`${w2}: label may overflow its box (shorten, use span, or fewer cols)`);
    if (n.tech && n.tech.length * CHAR > n.w - 24) warn(`${w2}: tech line may overflow its box`);
    if (n.fields != null && !(Array.isArray(n.fields) && n.fields.every(f => typeof f === 'string'))) { err(`${w2}: fields must be an array of strings`); n.fields = []; }
    if (n.fields) {
      n.h = 70 + n.fields.length * 18;
      for (const f of n.fields) if (f.length * 7.8 > n.w - 24) warn(`${w2}: field "${f}" may overflow its box`);
    } else {
      const max = Math.floor((n.w - 28) / CHAR);
      n.lines = wrap(n.desc, max);
      if (n.lines.some(l => l.length > max)) warn(`${w2}: a word in desc is too long for the box (a path?); move it to info or refs`);
      n.h = 60 + Math.max(1, n.lines.length) * 16 + (n.num ? 6 : 0);
    }
    textOk(n.info, w2, 'info');
    if (!n.info || !n.info.length) warn(`${w2}: no info paragraphs; clicking it explains nothing`);
    refsOf(n, w2);
  }
  for (let i = 0; i < v.nodes.length; i++) for (let j = i + 1; j < v.nodes.length; j++) {
    const a = v.nodes[i], b = v.nodes[j];
    if (a.row === b.row && a.col < b.col + (b.span || 1) && b.col < a.col + (a.span || 1)) err(`${where}: ${a.id} and ${b.id} share a grid cell`);
  }
  const rows = v.nodes.length ? Math.max(...v.nodes.map(n => n.row)) + 1 : 1;
  const rowH = Array(rows).fill(40);
  for (const n of v.nodes) rowH[n.row] = Math.max(rowH[n.row], n.h);
  const rowY = []; let y = TOP;
  for (let r = 0; r < rows; r++) { rowY[r] = y; y += rowH[r] + GAP; }
  for (const n of v.nodes) n.y = rowY[n.row] + (rowH[n.row] - n.h) / 2;
  v.zones = (v.zones || []).map(z => {
    const c = z.col | 0, r = z.row | 0, c1 = c + (z.cols || 1) - 1, r1 = Math.min(r + (z.rows || 1) - 1, rows - 1);
    if (c1 >= cols || r >= rows) err(`${where} zone "${z.label}": outside the grid`);
    const i = z.inset | 0; // a zone drawn inside another zone: inset 1 pulls it in so both borders show
    return {label: z.label, x: c * colW + 2 + 8 * i, y: rowY[Math.min(r, rows - 1)] - 32, w: (z.cols || 1) * colW - 4 - 16 * i, h: rowY[r1] + rowH[r1] + 16 - 8 * i - (rowY[Math.min(r, rows - 1)] - 32)};
  });
  v.W = CANVAS; v.H = y - GAP + 30;
  const byId = Object.fromEntries(v.nodes.map(n => [n.id, n])), pairs = new Map(), placed = [];
  const bx = n => ({cx: n.x + n.w / 2, cy: n.y + n.h / 2, hw: n.w / 2, hh: n.h / 2});
  const edgePt = (b, tx, ty) => { const dx = tx - b.cx, dy = ty - b.cy, t = Math.min(dx ? b.hw / Math.abs(dx) : 1e9, dy ? b.hh / Math.abs(dy) : 1e9); return [b.cx + dx * t, b.cy + dy * t]; };
  const labelRect = e => { const a = bx(byId[e.from]), b = bx(byId[e.to]), k = e.bend || 0, len = Math.hypot(b.cx - a.cx, b.cy - a.cy) || 1;
    const cx = (a.cx + b.cx) / 2 - (b.cy - a.cy) / len * k, cy = (a.cy + b.cy) / 2 + (b.cx - a.cx) / len * k, p1 = edgePt(a, cx, cy), p2 = edgePt(b, cx, cy);
    const ls = String(e.label).split('\n'), w = Math.max(...ls.map(l => l.length * 6.6)), h = ls.length * 15;
    return {x: (k ? .25 * p1[0] + .5 * cx + .25 * p2[0] : (p1[0] + p2[0]) / 2) - w / 2, y: (k ? .25 * p1[1] + .5 * cy + .25 * p2[1] : (p1[1] + p2[1]) / 2) - h / 2, w, h}; };
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const e of v.edges) {
    const w2 = `${where} edge ${e.from}->${e.to}`;
    if (e.id != null) { if (typeof e.id !== 'string' || !e.id || ids.has(e.id)) err(`${w2}: edge id "${e.id}" must be a string no node or other edge in the view uses`); ids.add(e.id); }
    if (!byId[e.from] || !byId[e.to]) { err(`${w2}: unknown endpoint`); continue; }
    if (e.from === e.to) { err(`${w2}: an edge to itself can't be drawn here; show it as a step in a flow`); continue; }
    if (!map.kinds || !map.kinds[e.kind]) err(`${w2}: kind "${e.kind}" is not declared in "kinds"`);
    checkChange(e, w2);
    if (e.change !== 'removed' && [byId[e.from], byId[e.to]].some(n => n.change === 'removed')) warn(`${w2}: connects to a removed box but is not marked removed`);
    textOk(e.info, w2, 'info');
    if (!e.info || !e.info.length) warn(`${w2}: no info paragraphs`);
    refsOf(e, w2);
    const key = [e.from, e.to].sort().join('|');
    if (pairs.has(key) && !e.bend && !pairs.get(key).bend) warn(`${w2}: overlaps another edge between the same boxes; give one of them a bend`);
    pairs.set(key, e);
    if (e.label) { const r = labelRect(e);
      const over = v.nodes.find(n => hit(r, n));
      if (over) warn(`${w2}: label "${e.label}" is drawn over ${over.id}; put the two boxes in different rows, leave a column between them, or drop the label`);
      else if (r.x < 0 || r.x + r.w > CANVAS || r.y < 0 || r.y + r.h > v.H) warn(`${w2}: label "${e.label}" runs off the canvas; break it with \\n or shorten it`);
      else if (placed.some(p => hit(r, p))) warn(`${w2}: label "${e.label}" overlaps another edge label; shorten one or move a node`);
      placed.push(r); }
    if (!e.bend) {
      const a = byId[e.from], b = byId[e.to];
      for (const n of v.nodes) if (n !== a && n !== b && segHitsRect(a.x + a.w / 2, a.y + a.h / 2, b.x + b.w / 2, b.y + b.h / 2, {x: n.x + 4, y: n.y + 4, w: n.w - 8, h: n.h - 8}))
        warn(`${w2}: passes through ${n.id}; move a node or give the edge a bend`);
    }
  }
}

// ---- validate everything -------------------------------------------------
if (!map.title) err('map: needs a title');
if (!map.kinds || !Object.keys(map.kinds).length) err('map: declare edge kinds in "kinds"');
for (const [k, d] of Object.entries(map.kinds || {})) if (!STYLES.includes(d.style)) err(`kind ${k}: style must be one of ${STYLES.join(', ')}`);
for (const k of ['views', 'flows', 'sheets', 'figures']) if (map[k] != null && !Array.isArray(map[k])) { err(`map: ${k} must be an array`); map[k] = []; }
(map.views || []).forEach(layoutView);

const flowIds = new Set();
for (const f of map.flows || []) {
  const where = `flow ${f.id}`;
  if (!f.id || flowIds.has(f.id) || viewIds.has(f.id)) err(`${where}: missing or duplicate id`); flowIds.add(f.id);
  if (!f.title) err(`${where}: needs a title`);
  if (!Array.isArray(f.parts) || !Array.isArray(f.steps) || !f.steps.length) { err(`${where}: needs a parts array and a non-empty steps array`); continue; }
  const parts = new Set(f.parts.map(p => p.id));
  if (parts.size !== f.parts.length || f.parts.some(p => !p.id || !p.label)) err(`${where}: every participant needs a unique id and a label`);
  if (parts.size < 2) err(`${where}: needs at least two participants`);
  if (parts.size > 7) warn(`${where}: ${parts.size} participants get cramped at 728px; split the flow`);
  const bw = Math.min(124, (W0 => (W0 - 140) / (f.parts.length - 1))(Math.max(712, f.parts.length * 104)) - 8);
  f.parts.forEach(p => { if (p.label && p.label.length * 7.4 > bw - 6) warn(`${where} participant ${p.id}: label "${p.label}" is wider than its box; shorten it`); });
  f.parts.forEach(p => { textOk(p.info, `${where} participant ${p.id}`, 'info'); refsOf(p, `${where} participant ${p.id}`, true); });
  const W = Math.max(712, f.parts.length * 104);
  f.steps.forEach((s, i) => {
    const w2 = `${where} step ${i + 1}`;
    if (!parts.has(s.from) || !parts.has(s.to)) err(`${w2}: unknown participant ${!parts.has(s.from) ? s.from : s.to}`);
    if (!s.label) err(`${w2}: needs a label`);
    else if (s.label.length * 7 > W - 60) warn(`${w2}: label is too long for one line; shorten it and move detail to text`);
    textOk(s.text, w2, 'text');
    refsOf(s, w2);
  });
}

const h = map.history;
if (h) {
  const lanes = Array.isArray(h.lanes) ? h.lanes : [];
  if (!lanes.length) err('history: needs lanes');
  if (!Array.isArray(h.events)) { err('history: events must be an array'); h.events = []; }
  const evIds = new Set();
  for (const [i, c] of (h.cards || []).entries()) {
    if (!c.title || (c.items != null && !Array.isArray(c.items))) err(`history card ${i + 1}: needs a title, and items must be an array`);
    textOk(c.text, `history card ${i + 1}`, 'text');
    refsOf(c, `history card "${c.title}"`, true);
  }
  for (const e of h.events) {
    const where = `history event ${e.id}`;
    if (!e.id || evIds.has(e.id)) err(`${where}: missing or duplicate id`); evIds.add(e.id);
    if (!e.title || typeof e.title !== 'string') err(`${where}: needs a title`);
    else if (e.title.length > 40) warn(`${where}: title is long for the timeline; keep it under 40 characters and put detail in text`);
    textOk(e.text, where, 'text');
    if (!Number.isInteger(e.lane) || e.lane < 0 || e.lane >= lanes.length) err(`${where}: lane must be an index into history.lanes`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '') || isNaN(Date.parse(e.date)) || new Date(e.date).toISOString().slice(0, 10) !== e.date) err(`${where}: date "${e.date}" is not YYYY-MM-DD`);
    if (e.style && !['hl', 'ink', 'hollow'].includes(e.style)) err(`${where}: style must be hl, ink or hollow`);
    refsOf(e, where);
  }
  if (!(h.events || []).length) err('history: needs events');
}

// ---- sheets: blocks stacked on one page, around at most one view and one flow ----
const sheetIds = new Set(), embedded = new Set();
const viewById = Object.fromEntries((map.views || []).map(v => [v.id, v]));
for (const s of map.sheets || []) {
  const where = `sheet ${s.id}`;
  if (!s.id || sheetIds.has(s.id) || viewIds.has(s.id) || flowIds.has(s.id)) err(`${where}: missing id, or one a view, flow or other sheet already uses`); sheetIds.add(s.id);
  if (!s.title) err(`${where}: needs a title`);
  textOk(s.intro, where, 'intro');
  if (!Array.isArray(s.blocks) || !s.blocks.length) { err(`${where}: needs a non-empty blocks array`); s.blocks = []; continue; }
  for (const t of ['view', 'flow', 'sim']) if (s.blocks.filter(b => b && b.type === t).length > 1) err(`${where}: at most one ${t} block per sheet; give the second its own sheet`);
  const vb = s.blocks.find(b => b && b.type === 'view'), vids = vb ? (Array.isArray(vb.views) ? vb.views : [vb.view]) : [];
  if (vids.length > 1 && vids.some(id => { const v = viewById[id]; return v && [...(v.nodes || []), ...(v.edges || [])].some(x => x.change); }))
    err(`${where}: a change is drawn in one picture with change marks, not as a toggle between views; keep one view in this block`);
  const targets = new Set(), nodeIds = new Set(); // what a mark may name: node and edge ids in the sheet's view(s)
  for (const id of vids) { for (const n of viewById[id]?.nodes || []) { targets.add(n.id); nodeIds.add(n.id); } for (const e of viewById[id]?.edges || []) if (e.id) targets.add(e.id); }
  s.blocks.forEach((b, bi) => {
    const w2 = `${where} block ${bi + 1}${b && b.type ? ` (${b.type})` : ''}`;
    if (!b || !BLOCKS.includes(b.type)) return err(`${w2}: type must be one of ${BLOCKS.join(', ')}`);
    if (b.type === 'view') {
      if (!vids.length || vids.some(id => !viewIds.has(id))) err(`${w2}: give "view" (one id) or "views" (ids to toggle between), all known views`);
      vids.forEach(id => embedded.add(id));
    } else if (b.type === 'flow') {
      if (!flowIds.has(b.flow)) err(`${w2}: unknown flow ${b.flow}`); embedded.add(b.flow);
    } else if (b.type === 'table') {
      if (!Array.isArray(b.cols) || !b.cols.length || !Array.isArray(b.rows) || !b.rows.length) return err(`${w2}: needs cols and rows`);
      b.rows.forEach((r, ri) => {
        const w3 = `${w2} row ${ri + 1}`;
        if (!r || !Array.isArray(r.cells) || r.cells.length !== b.cols.length) return err(`${w3}: needs ${b.cols.length} cells, one per column`);
        for (const c of r.cells) if (typeof c !== 'string' && !(c && typeof c.text === 'string' && (c.tone == null || TONES.includes(c.tone)))) err(`${w3}: a cell is a string, or {text, tone} with tone ${TONES.join(', ')}`);
        textOk(r.info, w3, 'info');
        if (r.marks && !vb) err(`${w3}: marks need a view block in the same sheet`);
        for (const [id, m] of Object.entries(r.marks || {})) {
          if (vb && !targets.has(id)) err(`${w3}: mark "${id}" is not a node id or edge id in this sheet's view`);
          if (!MARKS.includes(m)) err(`${w3}: mark "${id}" must be one of ${MARKS.join(', ')}`);
        }
        refsOf(r, w3, b.evidence === false);
      });
    } else if (b.type === 'cards') {
      if (!Array.isArray(b.cards) || !b.cards.length) return err(`${w2}: needs cards`);
      b.cards.forEach((c, ci) => {
        const w3 = `${w2} card ${ci + 1}`;
        if (!c.title || (c.items != null && !Array.isArray(c.items))) err(`${w3}: needs a title, and items must be an array`);
        if (c.tone != null && !TONES.includes(c.tone)) err(`${w3}: tone must be one of ${TONES.join(', ')}`);
        textOk(c.text, w3, 'text'); refsOf(c, w3, true);
      });
    } else if (b.type === 'score') {
      const cr = b.criteria, op = b.options;
      if (!Array.isArray(cr) || !cr.length || !Array.isArray(op) || op.length < 2) return err(`${w2}: needs criteria and at least two options`);
      for (const c of cr) if (!c.label || !(Number.isInteger(c.weight) && c.weight >= 0 && c.weight <= 5)) err(`${w2}: each criterion needs a label and a whole-number weight from 0 to 5`);
      for (const o of op) if (!o.label || !Array.isArray(o.scores) || o.scores.length !== cr.length || o.scores.some(x => typeof x !== 'number')) err(`${w2} option ${o.label}: needs a label and ${cr.length} numeric scores, one per criterion`);
      textOk(b.note, w2, 'note'); refsOf(b, w2, true);
    } else if (b.type === 'code') {
      if (typeof b.text !== 'string' || !b.text) err(`${w2}: needs text`);
    } else if (b.type === 'sim') {
      if (vids.length !== 1) return err(`${w2}: needs exactly one view in the same sheet, whose nodes are the states`);
      if (!nodeIds.has(b.start)) err(`${w2}: start "${b.start}" is not a node in the view`);
      if (!Array.isArray(b.events) || !b.events.length) return err(`${w2}: needs events`);
      b.events.forEach((e, ei) => {
        const w3 = `${w2} event ${ei + 1}`;
        if (!nodeIds.has(e.from) || !nodeIds.has(e.to)) err(`${w3}: from and to must be nodes in the view`);
        if (!e.label) err(`${w3}: needs a label`);
        textOk(e.text, w3, 'text'); refsOf(e, w3, true);
      });
    } else { if (!b.text) err(`${w2}: needs text`); textOk(b.text, w2, 'text'); }
  });
}

// ---- coverage: every type is either drawn in a tab or skipped with a reason ----
const typeKeys = TYPES.map(t => t[0]), cov = map.coverage;
if (!cov || typeof cov !== 'object' || Array.isArray(cov)) err('map: needs "coverage", an object with one entry per drawing type (see references/types.md)');
else {
  for (const k of Object.keys(cov)) if (!typeKeys.includes(k)) err(`coverage: unknown type "${k}"`);
  for (const k of typeKeys) {
    const c = cov[k];
    if (c == null) { err(`coverage: no entry for "${k}"; give {"tab": "<tab id>"} or {"skip": "<why it does not apply here>"}`); continue; }
    if (!((typeof c.tab === 'string') ^ (typeof c.skip === 'string'))) err(`coverage ${k}: give exactly one of tab or skip`);
    else if (c.skip != null && (c.skip.trim().length < 12 || /^todo/i.test(c.skip.trim()))) err(`coverage ${k}: the skip reason must say why this system does not need it, in a few words`);
  }
}

const tabs = Array.isArray(map.tabs) ? map.tabs : [];
if (!tabs.length) err('map: needs tabs');
const tabIds = new Set(), shown = new Set();
for (const t of tabs) {
  if (!t.id || tabIds.has(t.id) || !t.label) err(`tab ${t.id}: needs a unique id and a label`); tabIds.add(t.id);
  const n = [t.views, t.flows, t.history, t.sheets].filter(Boolean).length;
  if (n !== 1) err(`tab ${t.id}: give exactly one of views, flows, sheets or history`);
  for (const id of t.sheets || []) { if (!sheetIds.has(id)) err(`tab ${t.id}: unknown sheet ${id}`); shown.add(id); }
  for (const k of ['views', 'flows', 'sheets']) if (t[k] != null && !(Array.isArray(t[k]) && t[k].length)) err(`tab ${t.id}: ${k} must be a non-empty array`);
  for (const id of t.views || []) { if (!viewIds.has(id)) err(`tab ${t.id}: unknown view ${id}`); shown.add(id); }
  for (const id of t.flows || []) { if (!flowIds.has(id)) err(`tab ${t.id}: unknown flow ${id}`); shown.add(id); }
  if (t.history && !h) err(`tab ${t.id}: history tab but no "history" in map`);
}
for (const id of [...viewIds, ...flowIds, ...sheetIds]) if (!shown.has(id) && !embedded.has(id)) warn(`${id}: not listed in any tab or sheet, so it is never shown`);
if (cov && typeof cov === 'object') {
  for (const [k, c] of Object.entries(cov)) if (c && typeof c.tab === 'string' && !tabIds.has(c.tab)) err(`coverage ${k}: no tab "${c.tab}"`);
  if (tabIds.has('coverage') || sheetIds.has('coverage')) err('the id "coverage" is reserved for the generated coverage tab');
  else if (!errors.length) { // the last tab: which types were drawn, which were not and why
    const label = id => tabs.find(t => t.id === id).label;
    map.sheets = [...(map.sheets || []), {id: 'coverage', title: 'What this map covers', intro: 'Every drawing type was considered. This lists which were drawn and where, and which were left out and why.',
      blocks: [{type: 'table', evidence: false, cols: ['Type', 'The reader asks', 'Status', 'Where, or why not'],
        rows: TYPES.map(([k, name, , ask]) => ({cells: [name, ask, cov[k].tab ? {text: 'drawn', tone: 'good'} : {text: 'left out'}, cov[k].tab ? `Tab: ${label(cov[k].tab)}` : cov[k].skip], tag: cov[k].tab ? 'Drawn' : 'Left out'}))}]}];
    map.tabs = [...tabs, {id: 'coverage', label: 'Coverage', sheets: ['coverage']}];
    tabIds.add('coverage');
  }
}

// ---- report and write --------------------------------------------------------
for (const w of warns) console.log('warn  ' + w);
if (missing.length) {
  console.log(`warn  ${missing.length} item(s) have no refs; add evidence or a "?…" ref saying why there is none:`);
  for (const m of missing.slice(0, 15)) console.log('        ' + m);
  if (missing.length > 15) console.log(`        … and ${missing.length - 15} more`);
}
if (errors.length) {
  for (const e of errors) console.log('ERROR ' + e);
  console.log(`\n${errors.length} error(s); nothing written.`);
  process.exit(1);
}
const template = fs.readFileSync(path.join(here, '..', 'assets', 'engine.html'), 'utf8');
const json = JSON.stringify(map).replace(/[^\x00-\x7e]|</g, c => String.fromCharCode(92) + 'u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const page = c => template.replace('/*__MAP__*/null', () => json).replace('/*__CHECK__*/false', () => JSON.stringify(c));
fs.writeFileSync(out, page(false));
console.log(`wrote ${out}`);
if (check) {
  const co = out.replace(/\.html$/, '') + '.check.html';
  for (const id of checkTabs || []) if (!tabIds.has(id)) { console.log(`ERROR --check: no tab "${id}" (tabs: ${[...tabIds].join(', ')})`); process.exit(1); }
  fs.writeFileSync(co, page(checkTabs || true));
  console.log(`wrote ${co} (${checkTabs ? 'tabs ' + checkTabs.join(', ') : 'every tab'} stacked; preview it once for overlaps)`);
}
console.log(`${warns.length} warning(s), ${missing.length} item(s) without refs.`);
