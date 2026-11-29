// Tokens a session used today, from its transcript (and its subagents' transcripts).
// Only the usage numbers of assistant replies are read; nothing else from the lines is kept.
// A file is read in full once, then only what was appended; at midnight the count starts over.

import fsp from 'node:fs/promises'

const midnight = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() }
const counts = new Map()   // file → { day, offset, size, mtimeMs, byMsg: Map(message id → usage), at }
// A file quiet for an hour (a subagent done long ago) is looked at again only every 5 minutes, and one not touched today
// likewise: a long session has hundreds of subagent files, each stat'd on every build of the state.
const QUIET_MS = 3600e3, RECHECK_MS = 5 * 60e3
const notToday = new Map()   // file → when it was found not touched today
const CHUNK = 8 * 1024 * 1024      // read this much at a time
const MAX_LINE = 64 * 1024 * 1024  // a line longer than this is skipped (an image or a huge tool result, not usage)
const USAGE = Buffer.from('"usage"')

// a reply is written as one line per content block, each carrying the reply's usage so far: keep the last
function addLine(c, l, day) {
  if (!l.includes('"usage"')) return
  let o
  try { o = JSON.parse(l) } catch { return }
  const u = o.message?.usage
  if (o.type !== 'assistant' || !u) return
  const ts = o.timestamp ? Date.parse(o.timestamp) : 0
  if (ts < day) return
  c.byMsg.set(o.message.id || o.uuid || String(c.byMsg.size), {
    in: u.input_tokens || 0, out: u.output_tokens || 0,
    cacheRead: u.cache_read_input_tokens || 0, cacheWrite: u.cache_creation_input_tokens || 0,
  })
}

// one read of a file at a time: two builds of the state reading the same file would both move its offset on
const reading = new Map()   // file → promise
function fileToday(file) {
  let p = reading.get(file)
  if (!p) { p = readToday(file).finally(() => reading.delete(file)); reading.set(file, p) }
  return p
}

async function readToday(file) {
  const day = midnight(), now = Date.now()
  const kept = counts.get(file)
  if (kept && kept.day === day && now - kept.mtimeMs > QUIET_MS && now - kept.at < RECHECK_MS) return kept
  const off = notToday.get(file)
  if (off && off.day === day && now - off.at < RECHECK_MS) return null
  let st
  try { st = await fsp.stat(file) } catch { return null }
  if (st.mtimeMs < day) { counts.delete(file); notToday.set(file, { day, at: now }); if (notToday.size > 5000) notToday.clear(); return null }   // not touched today
  notToday.delete(file)
  let c = counts.get(file)
  if (c && c.day === day && c.size === st.size && c.mtimeMs === st.mtimeMs) { c.at = now; return c }
  if (!c || st.size < c.offset) c = { day, offset: 0, size: 0, mtimeMs: 0, byMsg: new Map() }
  // a new day: what was read already is all from before midnight, so it is not read again (tens of MB a file)
  else if (c.day !== day) c = { ...c, day, byMsg: new Map() }
  // kept at once: a read cut short carries on from its offset next time (size and mtime are set only once it is done)
  counts.set(file, c)
  // read in chunks: a long session's transcript can pass V8's longest string (~512 MB) — read whole, toString threw,
  // nothing was kept, and every build of the state read the whole file again (the server stalled, the page lost it)
  const fh = await fsp.open(file, 'r')
  try {
    const buf = Buffer.alloc(CHUNK)
    let carry = null
    while (c.offset < st.size) {
      const start = c.offset + (carry ? carry.length : 0)
      const want = Math.min(CHUNK, st.size - start)
      if (want <= 0) break
      const { bytesRead } = await fh.read(buf, 0, want, start)
      if (!bytesRead) break
      const part = carry ? Buffer.concat([carry, buf.subarray(0, bytesRead)]) : buf.subarray(0, bytesRead)
      // the part after the last newline is still being written (or continues in the next chunk)
      const end = part.lastIndexOf(0x0a)
      if (end < 0) {
        carry = Buffer.from(part)
        if (carry.length > MAX_LINE) { c.offset += carry.length; carry = null }   // a line too long to be a usage line
        continue
      }
      // only the lines with a usage in them are made strings: the rest (file contents, tool results, pictures) is most
      // of a transcript, and turning all of it into text took the server's time from everything else
      const body = part.subarray(0, end)
      for (let at = body.indexOf(USAGE); at >= 0;) {
        const from = body.lastIndexOf(0x0a, at) + 1
        let to = body.indexOf(0x0a, at)
        if (to < 0) to = body.length
        addLine(c, body.toString('utf8', from, to), day)
        at = body.indexOf(USAGE, to)
      }
      c.offset += end + 1
      carry = end + 1 < part.length ? Buffer.from(part.subarray(end + 1)) : null
      // let other requests through between chunks of a large first read
      if (st.size - c.offset > CHUNK) await new Promise((r) => setImmediate(r))
    }
  } finally { await fh.close() }
  c.size = st.size
  c.mtimeMs = st.mtimeMs
  c.at = now
  counts.set(file, c)
  return c
}

// { in, out, cacheRead, cacheWrite, total } for the given transcript files, or null when none was used today
export async function tokensToday(files) {
  const sum = { in: 0, out: 0, cacheRead: 0, cacheWrite: 0 }
  let any = false
  for (const f of files) {
    const c = await fileToday(f).catch(() => null)
    if (!c) continue
    for (const u of c.byMsg.values()) { any = true; sum.in += u.in; sum.out += u.out; sum.cacheRead += u.cacheRead; sum.cacheWrite += u.cacheWrite }
  }
  if (!any) return null
  sum.total = sum.in + sum.out + sum.cacheRead + sum.cacheWrite
  return sum
}
