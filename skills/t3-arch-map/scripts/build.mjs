#!/usr/bin/env node
// Build a minimal inline architecture visual for T3's html_render.
// Usage: node build.mjs arch.json arch.html
//        node build.mjs --example example.html
//        node build.mjs --catalog catalog.html [--check]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
if (args.includes('--catalog')) {
  await import('../catalog/scripts/build.mjs');
  process.exit(0);
}
const example = args.includes('--example');
const pos = args.filter(a => !a.startsWith('--'));
const inp = example ? path.join(here, '..', 'assets', 'example.json') : pos[0];
const out = example ? pos[0] : pos[1];

if (!inp || !out) {
  console.error('usage: node build.mjs arch.json arch.html\n       node build.mjs --example example.html');
  process.exit(2);
}

const errors = [], warns = [], missingRefs = [];
const err = m => errors.push(m);
const warn = m => warns.push(m);

const CANVAS = 680;
const NODE_KINDS = ['own', 'focal', 'data', 'ext', 'missing'];
const EDGE_KINDS = ['sync', 'async', 'blocked'];
const FLOW_KINDS = ['sync', 'async', 'return'];
const PART_KINDS = ['own', 'focal', 'data', 'ext'];
const CHANGES = ['added', 'changed', 'removed'];

const data = JSON.parse(fs.readFileSync(inp, 'utf8'));
const base = path.dirname(path.resolve(inp));

// ---- Ref validation --------------------------------------------------------
const home = process.env.HOME || '';
const roots = Object.fromEntries(
  Object.entries(data.roots || {}).map(([k, v]) => [k, path.resolve(base, String(v).replace(/^~(?=\/|$)/, home))])
);
const defRoot = Object.values(roots)[0];
const lineCount = new Map();

function checkRef(r, where) {
  if (typeof r !== 'string' || !r.trim()) return err(`${where}: ref must be a non-empty string`);
  if (/^https?:\/\//.test(r) || r.startsWith('?')) return;
  if (example) return; // built-in Beacon example uses fictional paths
  let m = r.match(/^commit:([0-9a-f]{6,40})(?:@([\w-]+))?$/i);
  if (m) {
    const root = m[2] ? roots[m[2]] : defRoot;
    if (!root) return err(`${where}: ${r}: unknown root`);
    try { execFileSync('git', ['-C', root, 'cat-file', '-e', m[1] + '^{commit}'], { stdio: 'ignore' }); }
    catch { err(`${where}: ${r}: commit not found in ${root}`); }
    return;
  }
  m = r.match(/^(?:@([\w-]+)\/)?([^:]+?)(?::(\d+)(?:-(\d+))?)?$/);
  if (!m) return err(`${where}: ${r}: invalid ref (use path:line, @root/path:line, commit:sha, URL, or ?reason)`);
  const root = m[1] ? roots[m[1]] : defRoot;
  if (!root) return err(`${where}: ${r}: ${m[1] ? `no root "${m[1]}"` : 'add "roots" to arch.json'}`);
  const p = path.resolve(root, m[2]);
  if (!fs.existsSync(p)) return err(`${where}: ${r}: file not found under ${root}`);
  const rel = path.relative(fs.realpathSync(root), fs.realpathSync(p));
  if (rel.startsWith('..') || path.isAbsolute(rel)) return err(`${where}: ${r}: points outside root ${root}`);
  if (m[3]) {
    if (fs.statSync(p).isDirectory()) return err(`${where}: ${r}: line number on a directory`);
    if (!lineCount.has(p)) {
      const txt = fs.readFileSync(p, 'utf8');
      lineCount.set(p, txt === '' ? 0 : txt.split('\n').length - (txt.endsWith('\n') ? 1 : 0));
    }
    const maxLine = lineCount.get(p), lo = +m[3], hi = +(m[4] || m[3]);
    if (lo < 1 || hi < lo || hi > maxLine) err(`${where}: ${r}: line out of range (file has ${maxLine})`);
  }
}

function normalizeRefs(obj, where, required) {
  const rs = [];
  if (obj.ref != null) rs.push(obj.ref);
  if (obj.refs != null) {
    if (!Array.isArray(obj.refs)) err(`${where}: refs must be an array of strings`);
    else rs.push(...obj.refs);
  }
  rs.forEach(r => checkRef(r, where));
  if (!rs.length && required) missingRefs.push(where);
  obj.refs = rs;
  delete obj.ref;
}

function wrap(text, maxChars) {
  const out = [];
  for (const para of String(text || '').split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      if (line && (line + ' ' + word).length > maxChars) { out.push(line); line = word; }
      else line = line ? line + ' ' + word : word;
    }
    if (line) out.push(line);
  }
  return out;
}

// ---- Geometry helpers ------------------------------------------------------
const rectHit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const ptInRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

function segHitsRect(x1, y1, x2, y2, r) {
  let t0 = 0, t1 = 1;
  const dx = x2 - x1, dy = y2 - y1;
  for (const [p, q] of [[-dx, x1 - r.x], [dx, r.x + r.w - x1], [-dy, y1 - r.y], [dy, r.y + r.h - y1]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}

function edgePt(box, tx, ty) {
  const dx = tx - box.cx, dy = ty - box.cy;
  const t = Math.min(dx ? box.hw / Math.abs(dx) : 1e9, dy ? box.hh / Math.abs(dy) : 1e9);
  return [Math.round((box.cx + dx * t) * 10) / 10, Math.round((box.cy + dy * t) * 10) / 10];
}

// ---- Map layout ------------------------------------------------------------
const COL_PRESETS = {
  1: { pad: 160, gap: 0 },
  2: { pad: 16, gap: 96 },
  3: { pad: 20, gap: 82 },
  4: { pad: 14, gap: 46 },
  5: { pad: 12, gap: 28 },
};

function layoutMap(d, idx) {
  const where = `diagram #${idx + 1} (${d.title || 'map'})`;
  if (!d.title) err(`${where}: needs a title`);
  const cols = d.cols || 3;
  if (!Number.isInteger(cols) || cols < 1 || cols > 5) { err(`${where}: cols must be 1..5`); return; }
  if (!Array.isArray(d.nodes) || !d.nodes.length) { err(`${where}: needs a non-empty nodes array`); return; }
  d.edges = Array.isArray(d.edges) ? d.edges : [];
  d.zones = Array.isArray(d.zones) ? d.zones : [];

  const { pad, gap } = COL_PRESETS[cols];
  const colW = (CANVAS - 2 * pad - (cols - 1) * gap) / cols;
  const colX = c => Math.round((pad + c * (colW + gap)) * 10) / 10;

  const ids = new Set();
  for (const n of d.nodes) {
    const w2 = `${where} node ${n.id}`;
    if (!n.id || ids.has(n.id)) err(`${w2}: missing or duplicate id`);
    ids.add(n.id);
    if (!n.label) err(`${w2}: needs a label`);
    n.kind = n.kind || 'own';
    if (!NODE_KINDS.includes(n.kind)) err(`${w2}: kind must be one of ${NODE_KINDS.join(', ')}`);
    if (n.change != null && !CHANGES.includes(n.change)) err(`${w2}: change must be one of ${CHANGES.join(', ')}`);
    if (n.was != null && n.change !== 'changed') err(`${w2}: "was" needs change: "changed"`);
    if (n.change === 'changed' && !n.was) warn(`${w2}: changed node has no "was" explaining previous state`);
    const span = n.span || 1;
    if (!Number.isInteger(span) || span < 1) { err(`${w2}: span must be >= 1`); n.span = 1; }
    if (!Number.isInteger(n.col) || !Number.isInteger(n.row) || n.row < 0) {
      err(`${w2}: needs integer col and row`); n.col = 0; n.row = 0;
    }
    if (n.col < 0 || n.col + span > cols) err(`${w2}: col ${n.col} + span ${span} exceeds ${cols} cols`);
    n.x = colX(n.col);
    n.w = Math.round((colW * span + gap * (span - 1)) * 10) / 10;
    n.h = n.sub ? 54 : 38;
    if ((n.label || '').length * 7.0 > n.w - 22) warn(`${w2}: label "${n.label}" may overflow box (shorten, span, or fewer cols)`);
    if (n.sub && n.sub.length * 5.3 > n.w - 22) warn(`${w2}: sub "${n.sub}" may overflow box`);
    normalizeRefs(n, w2, true);
  }

  for (let i = 0; i < d.nodes.length; i++) {
    for (let j = i + 1; j < d.nodes.length; j++) {
      const a = d.nodes[i], b = d.nodes[j];
      if (a.row === b.row && a.col < b.col + (b.span || 1) && b.col < a.col + (a.span || 1)) {
        err(`${where}: ${a.id} and ${b.id} overlap in row ${a.row}`);
      }
    }
  }

  const rows = Math.max(...d.nodes.map(n => n.row)) + 1;
  const rowH = Array(rows).fill(38);
  for (const n of d.nodes) rowH[n.row] = Math.max(rowH[n.row], n.h);

  const hasColLabels = d.colLabels && typeof d.colLabels === 'object' && Object.keys(d.colLabels).length > 0;
  const hasTopHeader = d.zones.some(z => (z.row | 0) === 0) || hasColLabels;
  const hasTopBadge = d.nodes.some(n => n.row === 0 && n.change);
  let y = hasTopHeader ? 38 : (hasTopBadge ? 22 : 12);

  const rowY = [];
  for (let r = 0; r < rows; r++) {
    rowY[r] = y;
    const zEnds = d.zones.some(z => ((z.row | 0) + (z.rows || 1) - 1) === r);
    const zStartsNext = d.zones.some(z => (z.row | 0) === r + 1);
    const rGap = (zEnds && zStartsNext) ? 72 : zStartsNext ? 64 : zEnds ? 58 : 48;
    y += rowH[r] + rGap;
  }
  const lastRowEnd = rowY[rows - 1] + rowH[rows - 1];
  const hasBottomZone = d.zones.some(z => ((z.row | 0) + (z.rows || 1) - 1) === rows - 1);

  for (const n of d.nodes) {
    n.y = Math.round(rowY[n.row] + (rowH[n.row] - n.h) / 2);
    n.cx = n.x + n.w / 2;
    n.cy = n.y + n.h / 2;
    n.hw = n.w / 2;
    n.hh = n.h / 2;
  }

  // Occupied cells lookup (for placing optional zone notes in empty cells)
  const occupied = new Set();
  for (const n of d.nodes) {
    for (let c = n.col; c < n.col + (n.span || 1); c++) occupied.add(`${c}:${n.row}`);
  }

  const placedZones = [];
  for (const z of d.zones) {
    const c0 = z.col | 0, r0 = z.row | 0;
    const c1 = c0 + (z.cols || 1) - 1, r1 = Math.min(r0 + (z.rows || 1) - 1, rows - 1);
    if (c0 < 0 || c1 >= cols || r0 < 0 || r0 >= rows) {
      err(`${where} zone "${z.label}": outside grid`);
      continue;
    }
    const ins = (z.inset | 0) * 7;
    const zx = Math.round(colX(c0) - 14 + ins);
    const zw = Math.round((colX(c1) + colW - colX(c0)) + 28 - 2 * ins);
    const zy = Math.round(rowY[r0] - 32 + ins);
    const zh = Math.round((rowY[r1] + rowH[r1] + 14) - zy - ins);
    const pz = { label: z.label, x: zx, y: zy, w: zw, h: zh };

    if (z.note) {
      let nc = z.noteCol, nr = z.noteRow;
      if (nc == null || nr == null) {
        outer: for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            if (!occupied.has(`${c}:${r}`)) { nc = c; nr = r; break outer; }
          }
        }
      }
      if (nc != null && nr != null) {
        const rightClear = nc < c1 && !occupied.has(`${nc + 1}:${nr}`);
        const availW = colW + (rightClear ? gap + colW : Math.min(gap - 24, 52));
        pz.noteX = colX(nc);
        pz.noteY = rowY[nr] + 12;
        pz.noteLines = wrap(z.note, Math.max(22, Math.floor(availW / 5.4)));
        const noteEnd = pz.noteY + (pz.noteLines.length - 1) * 16 + 12;
        if (noteEnd > pz.y + pz.h) pz.h = Math.round(noteEnd - pz.y);
      }
    }
    placedZones.push(pz);
  }
  d.zones = placedZones;

  // Column header labels (e.g. { "2": "EXTERNAL" })
  const colLabelsOut = [];
  if (hasColLabels) {
    for (const [k, label] of Object.entries(d.colLabels)) {
      const c = Number(k);
      if (!Number.isInteger(c) || c < 0 || c >= cols) { err(`${where} colLabels: invalid column "${k}"`); continue; }
      colLabelsOut.push({ x: colX(c), y: Math.max(20, rowY[0] - 14), label: String(label) });
    }
  }
  d.colLabels = colLabelsOut;

  d.W = CANVAS;
  const maxZoneEnd = placedZones.length ? Math.max(...placedZones.map(z => z.y + z.h)) : 0;
  d.H = Math.round(Math.max(lastRowEnd + (hasBottomZone ? 22 : 14), maxZoneEnd + 8));

  // ---- Edge routing & checks ----
  const byId = Object.fromEntries(d.nodes.map(n => [n.id, n]));
  const pairCounts = new Map();
  for (const e of d.edges) {
    const key = [e.from, e.to].sort().join('|');
    pairCounts.set(key, (pairCounts.get(key) || 0) + 1);
  }
  const pairSeen = new Map();
  const placedLabels = [];
  let minY = 0, maxY = d.H;

  for (const e of d.edges) {
    const w2 = `${where} edge ${e.from}->${e.to}`;
    if (!byId[e.from] || !byId[e.to]) { err(`${w2}: unknown endpoint`); continue; }
    if (e.from === e.to) { err(`${w2}: self-edge not supported on map; use a flow step`); continue; }
    e.kind = e.kind || 'sync';
    if (!EDGE_KINDS.includes(e.kind)) err(`${w2}: kind must be one of ${EDGE_KINDS.join(', ')}`);
    if (e.change != null && !CHANGES.includes(e.change)) err(`${w2}: change must be one of ${CHANGES.join(', ')}`);
    if (e.was != null && e.change !== 'changed') err(`${w2}: "was" needs change: "changed"`);
    const a = byId[e.from], b = byId[e.to];
    if (e.change !== 'removed' && (a.change === 'removed' || b.change === 'removed')) {
      warn(`${w2}: touches a removed node without change: "removed"`);
    }
    normalizeRefs(e, w2, false);

    // Auto-bend duplicate pairs if user didn't set explicit bend
    const key = [e.from, e.to].sort().join('|');
    const seen = pairSeen.get(key) || 0;
    pairSeen.set(key, seen + 1);
    let bend = e.bend || 0;
    if (!bend && pairCounts.get(key) > 1) bend = seen === 0 ? 28 : -28;

    const sameRow = a.row === b.row;
    const sameCol = Math.abs(a.cx - b.cx) < 6;
    const blockerSameRow = sameRow && d.nodes.some(n =>
      n !== a && n !== b && n.row === a.row &&
      n.cx > Math.min(a.cx, b.cx) && n.cx < Math.max(a.cx, b.cx)
    );
    const blockerSameCol = sameCol && d.nodes.some(n =>
      n !== a && n !== b && Math.abs(n.cx - a.cx) < n.hw &&
      n.cy > Math.min(a.cy, b.cy) && n.cy < Math.max(a.cy, b.cy)
    );
    if (!bend && blockerSameRow) bend = -48;
    if (!bend && blockerSameCol) bend = 54;

    if (bend) {
      const mx = (a.cx + b.cx) / 2, my = (a.cy + b.cy) / 2;
      const len = Math.hypot(b.cx - a.cx, b.cy - a.cy) || 1;
      const cx = mx - ((b.cy - a.cy) / len) * bend;
      const cy = my + ((b.cx - a.cx) / len) * bend;
      const p1 = edgePt(a, cx, cy), p2 = edgePt(b, cx, cy);
      e.d = `M${p1[0]},${p1[1]} Q${Math.round(cx)},${Math.round(cy)} ${p2[0]},${p2[1]}`;
      const midX = 0.25 * p1[0] + 0.5 * cx + 0.25 * p2[0];
      const midY = 0.25 * p1[1] + 0.5 * cy + 0.25 * p2[1];
      e.lx = Math.round(midX);
      e.ly = Math.round(midY) - 6;
      e.anchor = 'middle';
      minY = Math.min(minY, midY - 22);
      maxY = Math.max(maxY, midY + 14);
    } else if (sameRow) {
      const goRight = b.cx > a.cx;
      const x1 = goRight ? a.x + a.w + (e.both ? 2 : 0) : a.x - (e.both ? 2 : 0);
      const x2 = goRight ? b.x - 2 : b.x + b.w + 2;
      const yy = Math.round((a.cy + b.cy) / 2);
      e.d = `M${x1},${yy} L${x2},${yy}`;
      e.lx = Math.round((x1 + x2) / 2);
      e.ly = yy - 8;
      e.anchor = 'middle';
    } else if (sameCol) {
      const goDown = b.cy > a.cy;
      const xx = Math.round((a.cx + b.cx) / 2);
      const y1 = goDown ? a.y + a.h + (e.both ? 2 : 0) : a.y - (e.both ? 2 : 0);
      const y2 = goDown ? b.y - 2 : b.y + b.h + 2;
      e.d = `M${xx},${y1} L${xx},${y2}`;
      const nearRight = xx > CANVAS - 140;
      e.lx = nearRight ? xx - 10 : xx + 10;
      e.ly = Math.round((y1 + y2) / 2) + 4;
      e.anchor = nearRight ? 'end' : 'start';
    } else if (e.route === 'straight') {
      const p1 = edgePt(a, b.cx, b.cy), p2 = edgePt(b, a.cx, a.cy);
      e.d = `M${p1[0]},${p1[1]} L${p2[0]},${p2[1]}`;
      e.lx = Math.round((p1[0] + p2[0]) / 2);
      e.ly = Math.round((p1[1] + p2[1]) / 2) - 6;
      e.anchor = 'middle';
      for (const n of d.nodes) {
        if (n !== a && n !== b && segHitsRect(p1[0], p1[1], p2[0], p2[1], { x: n.x + 3, y: n.y + 3, w: n.w - 6, h: n.h - 6 })) {
          warn(`${w2}: straight edge passes through ${n.id}; drop route:"straight" or set bend`);
        }
      }
    } else {
      // Default diagonal: crisp rounded orthogonal elbow through the gap between rows
      const goDown = b.row > a.row;
      const goLeft = b.cx < a.cx;
      const startX = Math.round(a.x + a.w * (goLeft ? 0.3 : 0.7));
      const endX = Math.round(b.cx);
      const y1 = goDown ? a.y + a.h : a.y;
      const y2 = goDown ? b.y - 2 : b.y + b.h + 2;
      const rowMid = goDown
        ? Math.round((a.y + a.h + (b.row === a.row + 1 ? b.y : rowY[a.row + 1])) / 2)
        : Math.round((a.y + (b.row === a.row - 1 ? b.y + b.h : rowY[a.row - 1] + rowH[a.row - 1])) / 2);
      const r = Math.min(7, Math.abs(rowMid - y1) / 2, Math.abs(y2 - rowMid) / 2, Math.abs(endX - startX) / 2);
      const sY = goDown ? 1 : -1;
      const sX = endX > startX ? 1 : -1;
      e.d = `M${startX},${y1} L${startX},${rowMid - sY * r} ` +
            `Q${startX},${rowMid} ${startX + sX * r},${rowMid} ` +
            `L${endX - sX * r},${rowMid} ` +
            `Q${endX},${rowMid} ${endX},${rowMid + sY * r} L${endX},${y2}`;
      e.lx = Math.round((startX + endX) / 2);
      e.ly = rowMid - 6;
      e.anchor = 'middle';
    }

    e.inZone = placedZones.some(z => ptInRect(e.lx, e.ly, z));

    if (e.label) {
      const ls = String(e.label).split('\n');
      const lw = Math.max(...ls.map(l => l.length * 6.0));
      const lh = ls.length * 13;
      const rx = e.anchor === 'start' ? e.lx : e.anchor === 'end' ? e.lx - lw : e.lx - lw / 2;
      const lr = { x: rx, y: e.ly - lh + 2, w: lw, h: lh };
      const hitNode = d.nodes.find(n => rectHit(lr, n));
      if (hitNode) warn(`${w2}: label "${e.label}" overlaps node ${hitNode.id}; shorten or move a node`);
      else if (lr.x < 2 || lr.x + lr.w > CANVAS - 2) warn(`${w2}: label "${e.label}" runs past canvas edge`);
      else if (placedLabels.some(p => rectHit(lr, p))) warn(`${w2}: label "${e.label}" overlaps another edge label`);
      placedLabels.push(lr);
      minY = Math.min(minY, lr.y - 6);
      maxY = Math.max(maxY, lr.y + lr.h + 8);
    }
  }
  d.y0 = Math.floor(minY);
  d.H = Math.ceil(maxY - d.y0);
}

// ---- Flow layout -----------------------------------------------------------
function layoutFlow(d, idx) {
  const where = `diagram #${idx + 1} (${d.title || 'flow'})`;
  if (!d.title) err(`${where}: needs a title`);
  if (!Array.isArray(d.parts) || d.parts.length < 2) { err(`${where}: needs at least 2 parts`); return; }
  if (!Array.isArray(d.steps) || !d.steps.length) { err(`${where}: needs at least 1 step`); return; }
  if (d.parts.length > 7) warn(`${where}: ${d.parts.length} participants get tight at 680px; keep to <= 7`);

  const P = d.parts.length;
  const pad = Math.min(64, Math.max(48, Math.round(CANVAS / (P * 2))));
  const sp = (CANVAS - 2 * pad) / (P - 1);
  d.bw = Math.min(112, Math.floor(sp - 12));

  const partIds = new Set();
  d.parts.forEach((p, i) => {
    if (!p.id || partIds.has(p.id) || !p.label) err(`${where} part #${i + 1}: needs unique id and label`);
    partIds.add(p.id);
    p.kind = p.kind || 'own';
    if (!PART_KINDS.includes(p.kind)) err(`${where} part ${p.id}: kind must be one of ${PART_KINDS.join(', ')}`);
    if ((p.label || '').length * 6.8 > d.bw - 8) warn(`${where} part ${p.id}: label "${p.label}" may overflow box`);
    p.x = Math.round(pad + i * sp);
  });

  const xOf = id => d.parts.find(p => p.id === id)?.x ?? 0;

  // Validate phases (optional, 1-indexed step ranges)
  const rawPhases = Array.isArray(d.phases) ? d.phases : [];
  const phaseByStart = new Map();
  rawPhases.forEach((ph, pi) => {
    if (!ph.label) err(`${where} phase #${pi + 1}: needs a label`);
    if (!Number.isInteger(ph.fromStep) || !Number.isInteger(ph.toStep) ||
        ph.fromStep < 1 || ph.toStep > d.steps.length || ph.fromStep > ph.toStep) {
      err(`${where} phase "${ph.label}": fromStep..toStep out of range 1..${d.steps.length}`);
      return;
    }
    phaseByStart.set(ph.fromStep - 1, { ...ph, idx: pi, banded: pi % 2 === 0 });
  });

  let y = 48;
  let activePhase = null;
  const outPhases = [];

  d.steps.forEach((s, i) => {
    const w2 = `${where} step ${i + 1}`;
    if (!partIds.has(s.from) || !partIds.has(s.to)) {
      err(`${w2}: unknown participant "${!partIds.has(s.from) ? s.from : s.to}"`);
      return;
    }
    if (!s.label) err(`${w2}: needs a label`);
    s.kind = s.kind || 'sync';
    if (!FLOW_KINDS.includes(s.kind)) err(`${w2}: kind must be one of ${FLOW_KINDS.join(', ')}`);
    normalizeRefs(s, w2, true);

    if (phaseByStart.has(i)) {
      if (activePhase) {
        activePhase.h = Math.round(y - activePhase.y + 6);
        y += 12;
      }
      const ph = phaseByStart.get(i);
      activePhase = { label: ph.label, meta: ph.meta, y: Math.round(y), h: 0, banded: ph.banded, toIdx: ph.toStep - 1 };
      outPhases.push(activePhase);
      y += 26;
    }

    const x1 = xOf(s.from), x2 = xOf(s.to);
    const self = s.from === s.to;
    const stepH = self ? 32 : 28;
    const sy = Math.round(y + (self ? 16 : 15));
    s.hitY = Math.round(y);
    s.hitH = stepH;
    s.y = sy;
    s.ny = sy;
    s.self = self;
    s.inBand = !!(activePhase && activePhase.banded);

    const lblW = (s.label || '').length * 6.2;
    if (self) {
      const goRight = x1 + 38 + lblW < CANVAS - 8;
      s.d = goRight ? `M${x1},${sy - 6} h30 v14 h-26` : `M${x1},${sy - 6} h-30 v14 h26`;
      s.lx = goRight ? x1 + 38 : x1 - 38;
      s.ly = sy + 4;
      s.anchor = goRight ? 'start' : 'end';
      s.nx = goRight ? Math.max(14, x1 - 20) : Math.min(CANVAS - 14, x1 + 20);
    } else {
      s.x1 = x1;
      s.x2 = x2 + (x2 > x1 ? -4 : 4);
      s.nx = Math.max(14, Math.min(x1, x2) - 20);
      const mid = (x1 + x2) / 2;
      s.lx = Math.round(Math.max(lblW / 2 + 10, Math.min(CANVAS - lblW / 2 - 10, mid)));
      s.ly = sy - 6;
      s.anchor = 'middle';
      if (lblW > Math.abs(x2 - x1) + 40) warn(`${w2}: label "${s.label}" is wide for the span; shorten it`);
    }

    y += stepH;
    if (activePhase && i === activePhase.toIdx) {
      activePhase.h = Math.round(y - activePhase.y + 6);
      y += 12;
      activePhase = null;
    }
  });

  if (activePhase) activePhase.h = Math.round(y - activePhase.y + 6);
  d.phases = outPhases;
  d.W = CANVAS;
  d.H = Math.round(y + 6);
}

// ---- Run validation & layout -----------------------------------------------
if (!Array.isArray(data.diagrams) || !data.diagrams.length) {
  err('arch.json: needs a non-empty "diagrams" array');
} else {
  if (data.diagrams.length > 2) {
    warn(`arch.json has ${data.diagrams.length} diagrams; keep it to 1-2 per answer so the thread stays scannable`);
  }
  data.diagrams.forEach((d, i) => {
    if (!d || (d.type !== 'map' && d.type !== 'flow')) {
      err(`diagram #${i + 1}: type must be "map" or "flow"`);
      return;
    }
    if (d.type === 'map') layoutMap(d, i);
    else layoutFlow(d, i);
  });
}

// ---- Report and emit -------------------------------------------------------
for (const w of warns) console.log('warn  ' + w);
if (missingRefs.length) {
  console.log(`warn  ${missingRefs.length} item(s) have no ref; add a file:line ref or "?reason":`);
  for (const m of missingRefs.slice(0, 12)) console.log('        ' + m);
  if (missingRefs.length > 12) console.log(`        ... and ${missingRefs.length - 12} more`);
}
if (errors.length) {
  for (const e of errors) console.log('ERROR ' + e);
  console.log(`\n${errors.length} error(s); nothing written.`);
  process.exit(1);
}

const template = fs.readFileSync(path.join(here, '..', 'assets', 'engine.html'), 'utf8');
const payload = JSON.stringify({ diagrams: data.diagrams }).replace(
  /[^\x00-\x7e]|</g,
  c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')
);
fs.writeFileSync(out, template.replace('/*__DATA__*/null', () => payload));
console.log(`wrote ${out} (${data.diagrams.length} diagram(s), ${warns.length} warning(s), ${missingRefs.length} missing ref(s))`);
