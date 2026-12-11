// The terminal panel's shells: the ones installed on this PC, each run in a pseudo-terminal (node-pty) in the app's
// main process. The panel (terminal.html) draws them; a shell outlives the panel being hidden and the view reloading,
// with the end of its output kept to show again. A shell cannot outlive the app, so the tabs are kept in a file
// (their split panes, each one's shell, folder, name and the end of its output) and started again, fresh, in the
// folder each was last in, the next time the app opens the panel. A pane that was running Claude Code carries that
// conversation on (claude --resume <its session>) once its shell is back.
// Desktop app only — the page in a browser never reaches a shell.
const path = require('node:path')
const fs = require('node:fs')
const os = require('node:os')
const { execFileSync, execFile } = require('node:child_process')
const crypto = require('node:crypto')

const WIN = process.platform === 'win32'
// The environment the app was started with, taken before the server sets its PORT and MONITOR_HOME: a dev server
// started in the terminal must not take the monitor's port, nor a monitor started there its data folder
const ENV = { ...process.env }
for (const k of Object.keys(ENV)) if (k === 'PORT' || /^(MONITOR_|ELECTRON_)/i.test(k)) delete ENV[k]

// node-pty is unpacked beside app.asar (its helper programs and its worker must be real files), so it is loaded from there
let pty = null
const ptyModule = () => pty || (pty = require(path.join(__dirname.replace(/app\.asar(?=[\\/]|$)/, 'app.asar.unpacked'), 'node_modules', 'node-pty')))

const exists = (f) => { try { return !!f && fs.statSync(f).isFile() } catch { return false } }
function which(name) {
  for (const d of (process.env.PATH || '').split(path.delimiter)) if (d && exists(path.join(d, name))) return path.join(d, name)
  return null
}

/* ── the folder a shell is in: each says it at every prompt, as in Windows Terminal and VS Code ── */
// PowerShell: the prompt it has (the profile's, oh-my-posh…) wrapped to first write OSC 9;9 with the folder; sent
// encoded, so no quoting can break it
// and, before the first prompt reads it, the pane's own history file instead of the one every PowerShell shares
const PS_HOOK = Buffer.from(
  "if ($env:CREW_HISTFILE -and (Get-Module PSReadLine)) { Set-PSReadLineOption -HistorySavePath $env:CREW_HISTFILE }; " +
  "$global:__crewPrompt = $function:prompt; function global:prompt { $l = $executionContext.SessionState.Path.CurrentLocation; " +
  "if ($l.Provider.Name -eq 'FileSystem') { [Console]::Write([char]27 + ']9;9;\"' + $l.ProviderPath + '\"' + [char]7) }; & $global:__crewPrompt }",
  'utf16le').toString('base64')
// Command Prompt: the same in its PROMPT ($e is Esc, $P the folder); Git Bash: OSC 7 with its /c/... folder
const CMD_PROMPT = '$e]9;9;$P$e\\' + (process.env.PROMPT || '$P$G')
// (history -a: each command written down at once, so a shell ended with the app keeps what was typed in it)
const BASH_HOOK = 'history -a; printf "\\033]7;file://localhost%s\\007" "$PWD"'

// the shells found here, the first one the default; looked for once
let found = null
function shells() {
  if (found) return found
  const list = []
  const add = (id, name, file, args = [], env = {}) => { if (exists(file) && !list.some((s) => s.file.toLowerCase() === file.toLowerCase())) list.push({ id, name, file, args, env }) }
  if (WIN) {
    const sys = process.env.SystemRoot || 'C:\\Windows'
    const progs = [process.env.ProgramFiles, process.env.ProgramW6432, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs')].filter(Boolean)
    const ps = ['-NoLogo', '-NoExit', '-EncodedCommand', PS_HOOK]
    add('pwsh', 'PowerShell 7', which('pwsh.exe') || progs.map((p) => path.join(p, 'PowerShell', '7', 'pwsh.exe')).find(exists), ps)
    add('powershell', 'Windows PowerShell', path.join(sys, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ps)
    add('cmd', 'Command Prompt', process.env.ComSpec || path.join(sys, 'System32', 'cmd.exe'), [], { PROMPT: CMD_PROMPT })
    // Git for Windows' bash, not System32\bash.exe (that one is WSL's)
    const git = which('git.exe')
    const bash = [...progs.map((p) => path.join(p, 'Git', 'bin', 'bash.exe')), git && path.join(path.dirname(path.dirname(git)), 'bin', 'bash.exe')].find(exists)
    add('gitbash', 'Git Bash', bash, ['--login', '-i'], { PROMPT_COMMAND: BASH_HOOK + (process.env.PROMPT_COMMAND ? '; ' + process.env.PROMPT_COMMAND : '') })
    // wsl.exe is there even with no Linux installed: offered only when it lists one
    const wsl = path.join(sys, 'System32', 'wsl.exe')
    if (exists(wsl)) {
      try { if (execFileSync(wsl, ['-l', '-q'], { timeout: 4000, windowsHide: true }).toString('utf16le').replace(/\0/g, '').trim()) add('wsl', 'WSL', wsl) } catch {}
    }
  } else {
    // the login shell first, then the others in /etc/shells; started as login shells, as a terminal app does
    let lines = []
    try { lines = fs.readFileSync('/etc/shells', 'utf8').split('\n').map((x) => x.trim()).filter((x) => x.startsWith('/')) } catch {}
    for (const f of [process.env.SHELL, ...lines]) {
      const base = f && path.basename(f)
      if (base && !list.some((s) => s.id === base)) add(base, base, f, ['-l'])
    }
    if (!list.length) add('sh', 'sh', '/bin/sh')
  }
  return (found = list)
}

// the folder in what a shell printed: OSC 9;9 "C:\..." or OSC 7 file://host/path (Git Bash's /c/... made C:\...)
const SAYS_DIR = /\x1b\]9;9;"?([^"\x07\x1b]+)"?(?:\x07|\x1b\\)|\x1b\]7;file:\/\/[^/\x07\x1b]*(\/[^\x07\x1b]*)(?:\x07|\x1b\\)/g
function dirIn(d) {
  let found = null
  for (const m of d.matchAll(SAYS_DIR)) {
    if (m[1]) found = m[1]
    else { let p = m[2]; try { p = decodeURIComponent(p) } catch {} found = WIN ? (/^\/([a-z])(\/|$)/i.test(p) ? p.replace(/^\/([a-z])/i, (_, l) => l.toUpperCase() + ':').replace(/\//g, '\\') : null) : p }
  }
  return found
}
// on a Mac or Linux the shell's own folder can be asked of the system (zsh says nothing by itself)
function probeDirs() {
  if (WIN) return Promise.resolve()
  return Promise.all([...terms.values()].map((t) => new Promise((done) => {
    const pid = t.p.pid
    if (process.platform === 'linux') { try { t.dir = fs.readlinkSync('/proc/' + pid + '/cwd') } catch {} done(); return }
    execFile('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn'], { timeout: 2000 }, (err, out) => {
      const line = !err && String(out).split('\n').find((l) => l.startsWith('n/'))
      if (line) t.dir = line.slice(1)
      done()
    })
  })))
}

const terms = new Map()   // id → { p, id, hid, shell, name, title, cwd (started in), dir (in now), buf, claude }

/* ── Claude Code run in a pane: which conversation, so a restart can carry it on ── */
// Claude Code writes ~/.claude/sessions/<pid>.json for each one running (its session id, folder, how it was started).
// One started from a terminal (entrypoint cli) is matched to the pane whose shell it runs under, by its parent
// processes (one system query, only when a claude appears that has not been placed yet). Only its session id, folder
// and a few of its flags are kept — nothing it said.
const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude')
const SESSIONS_DIR = path.join(CLAUDE_DIR, 'sessions')
const isSession = (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ''))
const alive = (pid) => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
function liveClaudes(all) {
  let files = []
  try { files = fs.readdirSync(SESSIONS_DIR).filter((f) => /^\d+\.json$/.test(f)) } catch { return [] }
  const out = []
  for (const f of files) {
    try {
      const o = JSON.parse(fs.readFileSync(path.join(SESSIONS_DIR, f), 'utf8'))
      if (o && o.pid && isSession(o.sessionId) && (all || o.entrypoint === 'cli') && alive(o.pid)) out.push(o)
    } catch {}
  }
  return out
}
// every process with its parent (and, for those asked about, its command line)
function processTable(want) {
  return new Promise((resolve) => {
    if (WIN) {
      const ids = [...want].map(Number).filter((n) => n > 0).join(',')
      const ps = "$w = @(" + ids + "); Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,CommandLine | ForEach-Object { '' + $_.ProcessId + [char]9 + $_.ParentProcessId + [char]9 + $(if ($w -contains $_.ProcessId) { $_.CommandLine } else { '' }) }"
      execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { windowsHide: true, timeout: 20000, maxBuffer: 32 * 1024 * 1024 }, (err, out) => resolve(err ? null : parseTable(out)))
    } else {
      execFile('ps', ['-A', '-o', 'pid=,ppid=,args='], { timeout: 20000, maxBuffer: 32 * 1024 * 1024 }, (err, out) => resolve(err ? null : parseTable(String(out).split('\n').map((l) => l.trim().replace(/^(\d+)\s+(\d+)\s*/, '$1\t$2\t')).join('\n'))))
    }
  })
}
function parseTable(out) {
  const m = new Map()
  for (const l of String(out).split(/\r?\n/)) { const [pid, ppid, ...cmd] = l.split('\t'); if (+pid) m.set(+pid, { ppid: +ppid, cmd: cmd.join('\t') }) }
  return m
}
// the flags worth starting it with again; only plain values, since they are typed into a shell
const SAFE = /^[\w.:\[\]-]{1,60}$/
function flagsOf(cmd) {
  const out = []
  const words = String(cmd || '').match(/"[^"]*"|\S+/g) || []
  for (let i = 0; i < words.length; i++) {
    const w = words[i].replace(/^"|"$/g, '')
    if (/^--(dangerously-skip-permissions|allow-dangerously-skip-permissions|verbose)$/.test(w)) out.push(w)
    const kv = w.match(/^--(model|permission-mode|effort|agent)(?:=(.*))?$/)
    if (kv) { const v = kv[2] ?? (words[i + 1] || '').replace(/^"|"$/g, ''); if (kv[2] === undefined) i++; if (SAFE.test(v)) out.push('--' + kv[1], v) }
  }
  return out
}
const placed = new Map()   // claude pid → the terminal id it runs under (0: none of ours), its flags
async function probeClaude() {
  if (!terms.size) return
  const live = liveClaudes()
  const fresh = live.filter((s) => !placed.has(s.pid))
  if (fresh.length) {
    const table = await processTable(fresh.map((s) => s.pid))
    if (table) {
      const shellOf = new Map([...terms.values()].map((t) => [t.p.pid, t.id]))
      for (const s of fresh) {
        let pid = s.pid, hit = 0
        for (let i = 0; i < 16 && pid; i++) { const r = table.get(pid); if (!r) break; if (shellOf.has(r.ppid)) { hit = shellOf.get(r.ppid); break } pid = r.ppid }
        placed.set(s.pid, { id: hit, args: flagsOf(table.get(s.pid)?.cmd) })
      }
    }
  }
  const now = new Map()
  for (const s of live) { const p = placed.get(s.pid); if (p && p.id && terms.has(p.id)) now.set(p.id, { id: s.sessionId, cwd: String(s.cwd || ''), args: p.args }) }
  // a pane with a claude not placed yet (the query failed) keeps what it had
  const unplaced = live.some((s) => !placed.has(s.pid))
  for (const t of terms.values()) t.claude = now.get(t.id) || (unplaced ? t.claude : null)
  for (const pid of placed.keys()) if (!live.some((s) => s.pid === pid)) placed.delete(pid)
}
// a saved pane's conversation, carried on in its shell as soon as the shell shows its prompt
const toResume = new Map()   // hid → { id, cwd, args }
function resumeIn(t, c) {
  let sent = false
  const go = () => {
    t.onPrompt = null
    if (sent || t.ended) return
    sent = true
    // open somewhere else already (VS Code, another pane, the monitor): not a second claude on one transcript
    if (liveClaudes(true).some((s) => s.sessionId === c.id)) return
    // its transcript left with NULs by a reset: mended first, as the monitor does for its agents
    try { if (durable && c.cwd) durable.mendTranscript(path.join(CLAUDE_DIR, 'projects', c.cwd.replace(/[^a-zA-Z0-9]/g, '-'), c.id + '.jsonl')) } catch {}
    t.p.write(['claude', '--resume', c.id, ...(c.args || []).filter((a) => SAFE.test(a))].join(' ') + '\r')
  }
  t.onPrompt = go
  setTimeout(go, 6000)   // a shell that never says its folder (a prompt of its own): typed anyway
}

/* ── each pane's own command history (↑), kept across restarts: PowerShell and Git Bash; cmd keeps none ── */
let histDir = null
// A pane's history starts as the last of the history every shell of its kind shares (PowerShell's PSReadLine file,
// ~/.bash_history), so ↑ in a new pane brings back recent commands as before; from then on it is the pane's own
const SHARED_HISTORY = {
  ps: path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Microsoft', 'Windows', 'PowerShell', 'PSReadLine', 'ConsoleHost_history.txt'),
  bash: path.join(os.homedir(), '.bash_history'),
}
function seedHistory(file, shell) {
  if (fs.existsSync(file)) return
  try {
    const all = fs.readFileSync(shell === 'gitbash' ? SHARED_HISTORY.bash : SHARED_HISTORY.ps, 'utf8').split(/\r?\n/)
    // the last thousand lines, not starting in the middle of a command PowerShell wrote over several (each line but
    // its last ends with a backtick)
    let start = Math.max(0, all.length - 1000)
    while (start > 0 && start < all.length && all[start - 1].endsWith('`')) start++
    fs.writeFileSync(file, all.slice(start).join('\n').replace(/\n*$/, '\n'))
  } catch {}
}
const histFile = (hid, shell) => histDir && /^[a-f0-9]{8,32}$/.test(hid) && (shell === 'gitbash' ? path.join(histDir, hid + '.bash') : /^(pwsh|powershell)$/.test(shell) ? path.join(histDir, hid + '.txt') : null)
const KEEP = 200 * 1024   // the end of each one's output, for a panel drawn again
let nextId = 1
let send = () => {}       // set by the app: (event, ...args) to the panel
// output goes to the panel in small batches, not chunk by chunk
const pending = new Map()
function flush() {
  for (const [id, d] of pending) send('data', id, d)
  pending.clear()
}

/* ── the tabs as the panel shows them: each a group of split panes ── */
let layout = []           // [{ ids, dir: 'row' | 'column', sizes, cuts, inner, pinned }]
// A tab's panes stand in lanes along its direction, each lane one pane or a few the other way: cuts says how many are in
// each lane (none: one each), sizes each lane's share, inner each pane's share of its lane
const nums = (a) => (Array.isArray(a) ? a.map(Number).filter((n) => n > 0) : [])
const cutsOf = (g) => (Array.isArray(g.cuts) && g.cuts.length && g.cuts.every((c) => Number.isInteger(c) && c > 0) && g.cuts.reduce((a, b) => a + b, 0) === g.ids.length ? g.cuts.slice() : g.ids.map(() => 1))
function setLayout(groups) {
  if (!Array.isArray(groups)) return
  layout = groups.filter((g) => g && Array.isArray(g.ids)).map((g) => ({
    ids: g.ids.filter((id) => terms.has(id)), dir: g.dir === 'column' ? 'column' : 'row',
    sizes: nums(g.sizes), cuts: Array.isArray(g.cuts) ? g.cuts.map(Number) : [], inner: nums(g.inner), pinned: !!g.pinned,
  })).filter((g) => g.ids.length)
  save()
}
// a new shell put beside another, in the same tab (dir: 'row' beside it, 'column' under it), for a panel that has not
// drawn it yet to find it there — the way its tab goes, a lane of its own after that one's; the other way, in that one's
// lane; false when that tab cannot take it (four panes)
function placeBeside(id, beside, dir) {
  const all = groupsNow()
  const g = all.find((x) => x.ids.includes(beside))
  if (!g || !terms.has(id) || g.ids.includes(id) || g.ids.length >= 4) return false
  const n = g.ids.length, cuts = cutsOf(g), i = g.ids.indexOf(beside)
  const sizes = g.sizes.length === cuts.length ? g.sizes.slice() : cuts.map(() => 1)
  const inner = Array.isArray(g.inner) && g.inner.length === n ? g.inner.slice() : g.ids.map(() => 1)
  let lane = 0, start = 0
  while (start + cuts[lane] <= i) start += cuts[lane++]
  if (n === 1) g.dir = dir
  if (dir === g.dir) {
    const at = start + cuts[lane], half = sizes[lane] / 2
    g.ids.splice(at, 0, id); inner.splice(at, 0, 1)
    cuts.splice(lane + 1, 0, 1); sizes[lane] = half; sizes.splice(lane + 1, 0, half)
  } else {
    const half = inner[i] / 2
    g.ids.splice(i + 1, 0, id); inner[i] = half; inner.splice(i + 1, 0, half)
    cuts[lane]++
  }
  Object.assign(g, { sizes, cuts, inner })
  layout = all.filter((x) => x === g || !x.ids.includes(id))
  save()
  return true
}
// the layout with every shell in it (one the panel has not placed yet, on a tab of its own)
function groupsNow() {
  const placed = new Set(layout.flatMap((g) => g.ids))
  return [...layout.map((g) => ({ ...g, ids: g.ids.filter((id) => terms.has(id)) })).filter((g) => g.ids.length),
    ...[...terms.keys()].filter((id) => !placed.has(id)).map((id) => ({ ids: [id], dir: 'row', sizes: [], cuts: [], inner: [], pinned: false }))]
}

/* ── kept across restarts ── */
// On 13 Nov a PC that reset by itself (a power cut) lost every tab: terminals.json is written every 15 s while a shell
// prints, and the reset left it unreadable (most likely NULs, as agents.json was); the next start read it as no tabs
// and wrote the new ones over it. Now it is flushed to the disk before it replaces the file, the one before kept as
// .bak; a broken file is set aside and the .bak read instead (durable.cjs, the monitor's own); and the last run's tabs
// are read at once and written back with every save until the panel has taken them, so nothing started before
// that (a shell an agent opened) can write them away.
let keepFile = null       // set by the app, in its settings folder
let durable = null        // durable.cjs, from the monitor's code (set with the file)
let stopping = false      // the app quitting: its shells' ends are not tabs closed
let pendingTabs = null    // the last run's tabs, until the panel takes them (null: taken, or not read yet)
const SAVED = 64 * 1024   // the end of each one's output kept in the file
let saveTimer = null
function save() {
  clearTimeout(saveTimer); saveTimer = null
  if (!keepFile) return
  const tabs = groupsNow().map((g) => ({
    dir: g.dir, sizes: g.sizes, pinned: g.pinned,
    // the lanes (a shell gone since, so they no longer add up: a lane each)
    cuts: cutsOf(g), inner: Array.isArray(g.inner) && g.inner.length === g.ids.length ? g.inner : [],
    panes: g.ids.map((id) => terms.get(id)).map(({ hid, shell, title, cwd, dir, buf, claude }) => ({ hid, shell, title, cwd: dir || cwd, buf: buf.slice(-SAVED), ...(claude ? { claude } : {}) })),
  }))
  // the last run's tabs the panel has not taken yet go with them
  if (pendingTabs) tabs.push(...pendingTabs)
  const text = JSON.stringify({ v: 2, tabs })
  try {
    if (durable) durable.writeDurable(keepFile, text)
    else { fs.mkdirSync(path.dirname(keepFile), { recursive: true }); fs.writeFileSync(keepFile + '.tmp', text); fs.renameSync(keepFile + '.tmp', keepFile) }
  } catch {}
}
// output only says the file is due: written every 15 s (the app quitting writes it too), so an app killed loses little and a busy shell does not have
// hundreds of KB written out every few seconds; which claude runs in which pane is looked at then too
const saveSoon = () => { if (!saveTimer) saveTimer = setTimeout(() => probeDirs().then(probeClaude).catch(() => {}).then(save), 15000) }
// the file's tabs (a file from before the split panes held one shell per tab), checked; a broken file is set aside and
// its last good copy read (durable.cjs)
function readTabs() {
  let kept
  if (durable) kept = durable.readDurable(keepFile, { log: (m) => console.warn('[terminals] ' + m) })
  else { try { kept = JSON.parse(fs.readFileSync(keepFile, 'utf8')) } catch {} }
  const tabs = Array.isArray(kept) ? kept.map((x) => ({ pinned: !!x?.pinned, dir: 'row', panes: [x] })) : Array.isArray(kept?.tabs) ? kept.tabs : []
  const out = tabs.filter((g) => g && Array.isArray(g.panes) && g.panes.length).slice(0, 12)
    .map((g) => ({ dir: g.dir === 'column' ? 'column' : 'row', sizes: Array.isArray(g.sizes) ? g.sizes : [], cuts: Array.isArray(g.cuts) ? g.cuts : [], inner: Array.isArray(g.inner) ? g.inner : [], pinned: !!g.pinned, panes: g.panes.filter((p) => p && typeof p === 'object').slice(0, 4) }))
    .filter((g) => g.panes.length)
  // A pane's history file goes when its pane is closed, so one left with no pane in the file is a tab that was lost
  // (the file broken by a reset): brought back as a tab of its own, its ↑ history with it — its output is gone
  const have = new Set(out.flatMap((g) => g.panes.map((p) => p.hid)))
  let left = []
  try { left = fs.readdirSync(histDir).map((f) => f.match(/^([a-f0-9]{8,32})\.(txt|bash)$/)).filter((m) => m && !have.has(m[1])) } catch {}
  for (const m of left) {
    if (out.length >= 12) break
    const shell = m[2] === 'bash' ? 'gitbash' : shells().some((s) => s.id === 'pwsh') ? 'pwsh' : 'powershell'
    out.push({ dir: 'row', sizes: [], pinned: false, panes: [{ hid: m[1], shell, title: '', cwd: os.homedir(), buf: '' }] })
  }
  return out
}
// The tabs of the last run, handed out once, the first time the panel asks (shells started before that, an agent's,
// do not stop it): the panel draws each pane's old output and starts its shell again under it (open with inherit).
// A pane that ran claude gets it carried on (open looks its hid up).
function saved() {
  const tabs = pendingTabs || []
  pendingTabs = null
  for (const g of tabs) for (const p of g.panes) if (p.claude && isSession(p.claude.id) && typeof p.hid === 'string') toResume.set(p.hid, { id: p.claude.id, cwd: String(p.claude.cwd || p.cwd || ''), args: Array.isArray(p.claude.args) ? p.claude.args.map(String) : [] })
  return tabs
}

// inherit: the shell starts where the panel's cursor is, under the old output drawn there, instead of on a cleared
// screen (Windows' console asks the panel where its cursor is; elsewhere a shell never clears it)
// prior: a restarted pane's output from before, kept above a line with the time it came back (no words: printed once,
// it would stay in the language of that moment), so it lasts through the next restart and a panel drawn again too
function open({ shell, cwd, cols, rows, title, inherit, hid, prior } = {}) {
  const all = shells()
  const sh = all.find((s) => s.id === shell) || all[0]
  if (!sh) throw new Error('No shell found')
  const again = typeof hid === 'string' && toResume.get(hid)
  if (again) toResume.delete(hid)
  let dir = os.homedir()
  for (const c of [again && again.cwd, cwd]) { try { if (c && fs.statSync(c).isDirectory()) { dir = c; break } } catch {} }
  // a pane started again keeps its history; a new one starts its own
  if (typeof hid !== 'string' || !/^[a-f0-9]{8,32}$/.test(hid)) hid = crypto.randomBytes(8).toString('hex')
  const hist = histFile(hid, sh.id)
  if (hist) { try { fs.mkdirSync(histDir, { recursive: true }) } catch {} seedHistory(hist, sh.id) }
  const histEnv = !hist ? {} : sh.id === 'gitbash' ? { HISTFILE: hist.replace(/\\/g, '/') } : { CREW_HISTFILE: hist }
  const p = ptyModule().spawn(sh.file, sh.args, {
    name: 'xterm-256color', cols: Math.max(2, cols | 0 || 80), rows: Math.max(1, rows | 0 || 24), cwd: dir,
    env: { ...ENV, ...sh.env, ...histEnv, TERM_PROGRAM: 'ELOP-Crew', COLORTERM: 'truecolor' },
    ...(WIN && inherit ? { conptyInheritCursor: true } : {}),
  })
  const id = nextId++
  const t = { p, id, hid, lastAt: Date.now(), shell: sh.id, name: sh.name, title: String(title || '').trim().slice(0, 40), cwd: dir, dir: '', buf: '' }
  if (typeof prior === 'string' && prior) {
    const now = new Date(), hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0')
    t.buf = prior.slice(-SAVED) + '\x1b[0m\r\n\x1b[2m── ↻ ' + hm + ' ──\x1b[0m\r\n'
  }
  terms.set(id, t)
  if (again) { t.claude = again; resumeIn(t, again) }
  p.onData((d) => {
    t.buf += d.replace(/\x1b\[6n/g, '')
    t.lastAt = Date.now()
    if (t.buf.length > KEEP) { const cut = t.buf.indexOf('\n', t.buf.length - KEEP); t.buf = t.buf.slice(cut < 0 ? t.buf.length - KEEP : cut + 1) }
    if (!pending.size) setTimeout(flush, 8)
    pending.set(id, (pending.get(id) || '') + d)
    const now = d.includes('\x1b]') && dirIn(d)
    if (now && now !== t.dir) { t.dir = now; send('cwd', id, now) }
    if (now && t.onPrompt) setTimeout(() => t.onPrompt?.(), 300)
    saveSoon()
  })
  // Closed in the panel, or ended by itself (exit): its tab goes now, and its history with it. Killed from outside (an
  // installer or Windows ending the app ends the shells first, while the app still runs): it waits a few seconds, so an
  // app on its way out leaves its tabs as they were for the next start
  p.onExit(({ exitCode }) => {
    t.ended = true
    const gone = () => {
      if (stopping || terms.get(id) !== t) return
      flush(); terms.delete(id); send('exit', id, exitCode)
      save()
      if (hist) setTimeout(() => fs.rm(hist, { force: true }, () => {}), 1500)
    }
    if (t.closing || exitCode === 0) gone(); else setTimeout(gone, 4000)
  })
  return { id, shell: t.shell, name: t.name, title: t.title, cwd: t.cwd, buf: t.buf }
}
const list = () => [...terms.values()].map(({ id, shell, name, title, cwd, dir, buf }) => ({ id, shell, name, title, cwd: dir || cwd, buf }))
// For the monitor's assistant: the tabs and their panes, each shell with its name, folder and when it last printed
function info() {
  return groupsNow().map((g, i) => ({
    tab: i + 1, pinned: g.pinned, panes: g.ids.map((id) => terms.get(id)).map((t) => ({ id: t.id, shell: t.name, title: t.title, folder: t.dir || t.cwd, lastAt: t.lastAt })),
  }))
}
// the last lines a shell printed, from what was kept (the panel's own screen is better: the app asks it first);
// escape sequences dropped, a line redrawn in place kept as last drawn
function tail(id, n = 60) {
  const t = terms.get(id)
  if (!t) return null
  const text = t.buf.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '').replace(/\x1b\[[0-9;?]*[ -\/]*[@-~]/g, '').replace(/\x1b[()][0-9A-Za-z]|\x1b[=>]/g, '')
  const lines = text.split('\n').map((l) => l.split('\r').filter(Boolean).pop() || '').map((l) => l.trimEnd())
  while (lines.length && !lines[lines.length - 1]) lines.pop()
  return lines.slice(-n)
}
// the panel's output cleared: not drawn again from what was kept either
function clearBuf(id) { const t = terms.get(id); if (t) { t.buf = ''; save() } }
function rename(id, title) { const t = terms.get(id); if (t) { t.title = String(title || '').trim().slice(0, 40); save() } }
function write(id, data) { const t = terms.get(id); if (t && !t.ended && typeof data === 'string') { try { t.p.write(data) } catch {} } }
function resize(id, cols, rows) { const t = terms.get(id); if (t && !t.ended && cols > 1 && rows > 0) { try { t.p.resize(cols | 0, rows | 0) } catch {} } }
// once per shell, and not after it ended: node-pty's kill on Windows closes the pseudo console with nothing to stop a
// second close, and a second close frees it twice — the heap is corrupted and the whole app dies (0xc0000374). A pane
// stays until its exit comes, so a close asked again before that (×, Ctrl+Shift+W, closeAll on quit) must not kill again
function kill(t) { if (t.killed || t.ended) return; t.killed = true; try { t.p.kill() } catch {} }
function close(id) { const t = terms.get(id); if (t) { t.closing = true; kill(t) } }
// the app quitting: the tabs are written down as they are, then the shells end
function closeAll() { if (stopping) return; save(); stopping = true; for (const t of terms.values()) kill(t); terms.clear() }

module.exports = {
  shells, open, list, write, resize, rename, clearBuf, close, closeAll, saved, setLayout, placeBeside, layout: groupsNow, info, tail, has: (id) => terms.has(id), count: () => terms.size,
  onSend: (fn) => { send = fn },
  // the file, and durable.cjs to write and read it with; the last run's tabs are read now
  keepIn: (file, d) => { keepFile = file; durable = d || null; histDir = path.join(path.dirname(file), 'terminal-history'); try { pendingTabs = readTabs() } catch { pendingTabs = [] } },
}
