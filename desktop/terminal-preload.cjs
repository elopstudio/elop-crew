// The terminal panel's bridge: its shells and the clipboard, nothing else of Electron or the system.
const { contextBridge, ipcRenderer } = require('electron')

const call = (action, ...a) => ipcRenderer.invoke('monitor-term', action, ...a)
contextBridge.exposeInMainWorld('monitorTerm', {
  // the shells running, and the first time the tabs of the app's last run, to start again
  list: () => call('list'),
  open: (o) => call('open', o),
  write: (id, data) => ipcRenderer.send('monitor-term-write', id, data),
  resize: (id, cols, rows) => call('resize', id, cols, rows),
  close: (id) => call('close', id),
  // a name the person gave the tab, kept while the shell runs
  rename: (id, title) => call('rename', id, title),
  // the tabs as shown: their order, each one's split panes, sizes and pin; and a pane's output cleared
  layout: (groups) => call('layout', groups),
  clear: (id) => call('clear', id),
  // a tab's own menu at x, y; what is picked comes back by onCommand
  tabMenu: (id, state, x, y) => call('tabMenu', id, state, x, y),
  onCommand: (fn) => ipcRenderer.on('monitor-term-cmd', (_e, cmd, id) => fn(cmd, id)),
  // the shells to start, as a menu under the button at x, y
  menu: (x, y) => call('menu', x, y),
  hide: () => call('hide'),
  // dragging the panel's inner edge (top at the bottom, the side next to the page beside it): the pointer on the screen
  drag: (screenY, screenX) => ipcRenderer.send('monitor-term-drag', screenY, screenX),
  // where the panel sits (bottom, left, right): a menu under the button at x, y; the side it was put on
  dockMenu: (x, y) => call('dockMenu', x, y),
  dock: (side) => call('dock', side),
  onDock: (fn) => ipcRenderer.on('monitor-term-dock', (_e, d) => fn(d)),
  // beside the page: its tabs on top or down the side
  onTabs: (fn) => ipcRenderer.on('monitor-term-tabs', (_e, v) => fn(v)),
  copy: (text) => call('copy', text),
  paste: () => call('paste'),
  onData: (fn) => ipcRenderer.on('monitor-term-data', (_e, id, d) => fn(id, d)),
  // the folder a shell has gone to (it says so at each prompt)
  onCwd: (fn) => ipcRenderer.on('monitor-term-cwd', (_e, id, dir) => fn(id, dir)),
  onExit: (fn) => ipcRenderer.on('monitor-term-exit', (_e, id, code) => fn(id, code)),
  // a shell started from the app (its menu, or Ctrl+Shift+`), the panel shown, the language switched
  onOpened: (fn) => ipcRenderer.on('monitor-term-opened', (_e, t) => fn(t)),
  onShown: (fn) => ipcRenderer.on('monitor-term-shown', () => fn()),
  onLang: (fn) => ipcRenderer.on('monitor-app-lang', (_e, l) => fn(l)),
})
