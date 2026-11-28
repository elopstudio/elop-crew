// Artifacts: pages an agent made for the person to look at — a mockup, a report, a chart — shown in the page beside
// the work, and shown again as the file is saved. An agent puts one up with show_artifact (hooks/terminal-mcp.mjs);
// the person can open a file by its path too.
//
// Kept in <data>/artifacts.json: where each file is, its title, who put it up and when — never what is in it. The
// file is read from where it is, each time it is shown, with what sits beside it (its styles, scripts, pictures).
// Served at /artifact/<id>/<file>: the id is random and is all that opens it; only web files below the artifact's
// folder are served, never a dot file. A page is served sandboxed (its own, opaque origin), so nothing in it can read
// the monitor's API or its token. Not under /api/, so the phone app's relay never carries it.

import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { writeJson, readJson } from './durable.cjs'

const MAX = 100
const MAX_FILE = 20 * 1024 * 1024
const ENTRY = /\.(html?|svg|png|jpe?g|gif|webp|pdf)$/i
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.pdf': 'application/pdf', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
  '.csv': 'text/plain; charset=utf-8', '.map': 'application/json; charset=utf-8', '.wasm': 'application/wasm',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
}
// its own origin: scripts run, links open in a new window, but it is not the monitor's page
const SANDBOX = "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-downloads"
const clean = (s, n) => String(s || '').replace(/[\x00-\x1f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n)

export function createArtifacts({ dataDir, notifyPages = () => {} }) {
  const file = path.join(dataDir, 'artifacts.json')
  let list = load()   // newest first: { id, path, title, by, session, project, at }

  function load() {
    const a = readJson(file)
    return Array.isArray(a) ? a.filter((x) => x && /^[0-9a-f]{24}$/.test(x.id) && typeof x.path === 'string') : []
  }
  function save() {
    // flushed and renamed in, the last one kept as .bak (durable.cjs)
    try { writeJson(file, list, { indent: 2 }) } catch {}
  }

  // put one up (again): the same file keeps its id and comes first. [code, entry | { error }]
  async function add({ file: f, title, by = '', session = '', project = '' }) {
    const full = path.resolve(String(f || ''))
    if (!f || !ENTRY.test(full)) return [400, { error: 'type', message: 'An .html, .svg, picture or .pdf file.' }]
    let st
    try { st = await fsp.stat(full) } catch { return [404, { error: 'missing', message: 'No such file: ' + full }] }
    if (!st.isFile()) return [404, { error: 'missing', message: 'Not a file: ' + full }]
    if (st.size > MAX_FILE) return [413, { error: 'large', message: 'Larger than 20 MB.' }]
    const was = list.find((x) => path.resolve(x.path).toLowerCase() === full.toLowerCase())
    // untitled: its file's name, or its folder's for an index.html (every mockup is one)
    const named = /^index\.html?$/i.test(path.basename(full)) ? path.basename(path.dirname(full)) : path.basename(full)
    const entry = { id: was?.id || crypto.randomBytes(12).toString('hex'), path: full, title: clean(title, 80) || was?.title || named, by: clean(by, 40) || was?.by || '', session: clean(session, 120) || was?.session || '', project: clean(project, 80) || was?.project || '', at: Date.now() }
    list = [entry, ...list.filter((x) => x.id !== entry.id)].slice(0, MAX)
    save()
    notifyPages()
    return [200, entry]
  }
  function remove(id) {
    const n = list.length
    list = list.filter((x) => x.id !== id)
    if (list.length === n) return 404
    save()
    notifyPages()
    return 200
  }
  // for the page: each with whether its file is there and when it last changed (a change shows it again)
  async function info() {
    return Promise.all(list.map(async (x) => {
      let st = null
      try { st = await fsp.stat(x.path) } catch {}
      return { id: x.id, title: x.title, name: path.basename(x.path), path: x.path, by: x.by, session: x.session || '', project: x.project, at: x.at, exists: !!st, mtime: st?.mtimeMs || 0 }
    }))
  }
  const count = () => list.length
  const latest = () => list[0]?.at || 0

  // the file an artifact's <rel> names: the artifact itself (no rel), or a web file below its folder, never a dot file
  // nor one a link leads out of the folder → { real, type, size, rel } | null
  async function find(id, rel) {
    const a = list.find((x) => x.id === id)
    if (!a) return null
    const dir = path.dirname(a.path)
    if (!rel || rel === path.basename(a.path)) rel = path.basename(a.path)
    if (rel.split('/').some((p) => !p || p.startsWith('.') || /[\\:]/.test(p))) return null
    const target = path.join(dir, ...rel.split('/'))
    const type = TYPES[path.extname(target).toLowerCase()]
    if (!type) return null
    try {
      const [realDir, real] = await Promise.all([fsp.realpath(dir), fsp.realpath(target)])
      const r = path.relative(realDir, real)
      if (!r || r.startsWith('..') || path.isAbsolute(r)) return null
      const st = await fsp.stat(real)
      if (!st.isFile() || st.size > MAX_FILE) return null
      return { real, type, size: st.size, rel }
    } catch { return null }
  }

  // GET /artifact/<id>/<rel>: the artifact itself, or a file below its folder
  async function serve(res, rest) {
    const [id, ...parts] = rest.split('/')
    let rel
    try { rel = parts.map((p) => decodeURIComponent(p)).join('/') } catch { res.writeHead(400).end(); return }
    const f = await find(id, rel)
    if (!f) { res.writeHead(404).end(); return }
    res.writeHead(200, {
      'content-type': f.type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
      'content-security-policy': SANDBOX, 'referrer-policy': 'no-referrer',
    })
    fs.createReadStream(f.real).on('error', () => { try { res.end() } catch {} }).pipe(res)
  }

  /* ── For the phone app: the artifact in one piece ──
     The app has no address on this PC to load a page's styles and pictures from (the relay carries one answer per
     request), so a page comes with what sits beside it written into it: its style sheets and scripts inline, its
     pictures and fonts as data: addresses. What is not below its folder, or would make it too large, is left as it was. */

  const RELATIVE = (u) => !!u && !/^([a-z][a-z0-9+.-]*:|\/\/|#|\/)/i.test(u)
  const BUNDLE_MAX = 14 * 1024 * 1024   // base64 on the way grows it by a third; the relay carries 20 MB
  const decodeSafe = (s) => { try { return decodeURIComponent(s) } catch { return s } }
  // a/b/c.css + ../img/x.png → a/img/x.png (null when it climbs out of the folder)
  function join(from, u) {
    const out = from.split('/').slice(0, -1)
    for (const p of decodeSafe(u.split(/[?#]/)[0]).split('/')) {
      if (!p || p === '.') continue
      if (p === '..') { if (!out.length) return null; out.pop() } else out.push(p)
    }
    return out.join('/')
  }
  // replace each match with what an async function gives, one at a time (what is taken in is counted)
  async function swap(s, re, fn) {
    let out = '', at = 0
    for (const m of s.matchAll(re)) { out += s.slice(at, m.index) + (await fn(m)); at = m.index + m[0].length }
    return out + s.slice(at)
  }

  // → { type, body: Buffer, name } | null
  async function bundle(id) {
    const entry = await find(id, '')
    if (!entry) return null
    const body = await fsp.readFile(entry.real)
    if (!/^text\/html/.test(entry.type)) return { type: entry.type, body, name: entry.rel }
    let used = body.length
    const take = async (from, u) => {
      if (!RELATIVE(u)) return null
      const rel = join(from, u)
      const f = rel && (await find(id, rel))
      if (!f || used + f.size * 1.34 > BUNDLE_MAX) return null
      used += Math.ceil(f.size * 1.34)
      return { ...f, buf: await fsp.readFile(f.real) }
    }
    const dataUrl = (f) => 'data:' + f.type.split(';')[0] + ';base64,' + f.buf.toString('base64')
    const css = (s, from) => swap(s, /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, async (m) => {
      const f = await take(from, m[2].trim())
      return f ? 'url("' + dataUrl(f) + '")' : m[0]
    })
    const at = entry.rel
    let html = body.toString('utf8')
    // <link rel=stylesheet href=…> → <style>
    html = await swap(html, /<link\b[^>]*>/gi, async (m) => {
      if (!/\brel\s*=\s*['"]?stylesheet/i.test(m[0])) return m[0]
      const href = /\bhref\s*=\s*(['"])(.*?)\1/i.exec(m[0])?.[2]
      const f = href && (await take(at, href))
      return f ? '<style>' + (await css(f.buf.toString('utf8'), f.rel)).replace(/<\/style/gi, '<\\/style') + '</style>' : m[0]
    })
    // <script src=…></script> → its code inline (a module's own imports are not followed)
    html = await swap(html, /<script\b([^>]*?)\s+src\s*=\s*(['"])(.*?)\2([^>]*)>\s*<\/script>/gi, async (m) => {
      const f = await take(at, m[3])
      return f ? '<script' + m[1] + m[4] + '>' + f.buf.toString('utf8').replace(/<\/script/gi, '<\\/script') + '</script>' : m[0]
    })
    // <style> blocks: their url()s
    html = await swap(html, /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, async (m) => m[1] + (await css(m[2], at)) + m[3])
    // pictures, media, icons → data:
    html = await swap(html, /(<(?:img|source|video|audio|input|image|use|link)\b[^>]*?\s(?:src|poster|href|xlink:href)\s*=\s*)(['"])(.*?)\2/gi, async (m) => {
      const f = await take(at, m[3])
      return f && !/^text\//.test(f.type) ? m[1] + m[2] + dataUrl(f) + m[2] : m[0]
    })
    return { type: entry.type, body: Buffer.from(html, 'utf8'), name: entry.rel }
  }

  return { add, remove, info, count, latest, serve, bundle }
}
