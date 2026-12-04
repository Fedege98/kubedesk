// KubeDesk - ponte tra la pagina e il processo principale.
// Espone window.claude.use("desktop" | "sample") con la stessa forma che la pagina usa dentro Claude,
// così app/index.html funziona identica nei due ambienti.
const { ipcRenderer } = require('electron');

const inv = async (ch, ...a) => {
  try { return await ipcRenderer.invoke(ch, ...a); }
  catch (e) { throw new Error(String(e && e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '')); }
};
let seq = 0;

/* ---------- processi ---------- */
const procL = new Map();
ipcRenderer.on('proc', (e, m) => { const h = procL.get(m.id); if (h) h(m); });
function spawnProc(command, args, o) {
  const id = ++seq;
  const L = { out: [], err: [], exit: [], close: [], error: [] };
  let setPid; const pid = new Promise(r => { setPid = r; });
  procL.set(id, m => {
    if (m.type === 'pid') setPid(m.pid);
    else if (m.type === 'data') (m.stream === 'stdout' ? L.out : L.err).forEach(f => f(m.data));
    else if (m.type === 'error') { setPid(null); L.error.forEach(f => f(new Error(m.message))); }
    else if (m.type === 'exit') { setPid(null); L.exit.forEach(f => f(m.code, m.signal)); L.close.forEach(f => f(m.code, m.signal)); procL.delete(id); }
  });
  setTimeout(() => ipcRenderer.send('spawn', id, command, args || [], o || {}), 0);
  return {
    pid,
    stdout: { on: (ev, f) => { if (ev === 'data') L.out.push(f); } },
    stderr: { on: (ev, f) => { if (ev === 'data') L.err.push(f); } },
    stdin: { write: d => inv('proc-stdin', id, d), end: () => inv('proc-stdin-end', id) },
    on: (ev, f) => { if (L[ev]) L[ev].push(f); },
    kill: sig => inv('proc-kill', id, sig),
  };
}

/* ---------- terminale ---------- */
const ptyL = new Map();
ipcRenderer.on('pty', (e, m) => { const h = ptyL.get(m.id); if (h) h(m); });
function spawnPty(file, args, o) {
  const id = ++seq;
  const L = { data: [], exit: [], error: [] };
  let setPid; const pid = new Promise(r => { setPid = r; });
  ptyL.set(id, m => {
    if (m.type === 'pid') setPid(m.pid);
    else if (m.type === 'data') L.data.forEach(f => f(m.data));
    else if (m.type === 'error') { setPid(null); L.error.forEach(f => f(new Error(m.message))); }
    else if (m.type === 'exit') { setPid(null); L.exit.forEach(f => f({ exitCode: m.exitCode })); ptyL.delete(id); }
  });
  setTimeout(() => ipcRenderer.send('pty-spawn', id, file || null, args || [], o || {}), 0);
  return {
    pid,
    onData: f => L.data.push(f), onExit: f => L.exit.push(f), onError: f => L.error.push(f),
    write: d => inv('pty-write', id, d), resize: (c, r) => inv('pty-resize', id, c, r), kill: () => inv('pty-kill', id),
  };
}

/* ---------- menu ---------- */
const menuFns = new Map();
ipcRenderer.on('menu-click', (e, id) => { const f = menuFns.get(id); if (f) f({}); });
function popup(template) {
  menuFns.clear();
  const conv = items => items.map(it => {
    if (it.type === 'separator') return { type: 'separator' };
    const o = { label: it.label, type: it.type, enabled: it.enabled, checked: it.checked };
    if (it.click) { const id = ++seq; menuFns.set(id, it.click); o.id = id; }
    if (it.submenu) o.submenu = conv(it.submenu);
    return o;
  });
  return inv('menu-popup', conv(template));
}

const PERMS = ['notifications', 'shortcuts', 'overlay', 'menu-bar', 'full-access'];
const allGranted = () => Object.fromEntries(PERMS.map(p => [p, 'granted']));
const fsApi = Object.fromEntries(['readFile', 'writeFile', 'appendFile', 'readdir', 'stat', 'lstat', 'exists', 'mkdir', 'rm', 'rmdir', 'rename', 'copyFile', 'realpath']
  .map(m => [m, (...a) => inv('fs', m, ...a)]));

const DESKTOP = {
  install: { state: async () => 'installed', request: async () => 'installed' },
  permissions: { state: async n => (n ? 'granted' : allGranted()), request: async () => allGranted(), manage: async () => {} },
  window: {
    setOptions: o => inv('win-options', o), getOptions: async () => ({ options: {}, applied: {} }),
    place: async () => ({ width: window.innerWidth, height: window.innerHeight }),
    show: () => inv('win', 'show'), hide: () => inv('win', 'hide'),
    getBounds: () => inv('win', 'getBounds'), setBounds: b => inv('win', 'setBounds', b),
    print: async () => { window.print(); return true; },
    setIgnoreMouseEvents: async () => {}, setVisibleOnAllWorkspaces: async () => {},
  },
  Menu: { setApplicationMenu: async () => {}, popup },
  app: { dock: { setIcon: u => inv('dock-icon', u), setBadge: t => inv('dock-badge', t), setProgress: async () => false, setMenu: async () => false } },
  fs: fsApi,
  childProcess: { exec: (c, o) => inv('exec', c, o || {}), spawn: spawnProc },
  pty: { spawn: spawnPty },
  os: Object.assign({ platform: async () => (process.platform === 'win32' ? 'linux' : process.platform), arch: async () => process.arch, info: () => inv('os', 'info') },
    Object.fromEntries(['release', 'hostname', 'homedir', 'tmpdir', 'username', 'cpus', 'totalmem', 'uptime'].map(m => [m, () => inv('os', m)]))),
  shell: { openPath: p => inv('shell', 'openPath', p), showItemInFolder: p => inv('shell', 'showItemInFolder', p), trashItem: p => inv('shell', 'trashItem', p) },
  notification: { show: o => inv('notify', o && o.body) },
  globalShortcut: { register: async () => false, unregister: async () => {}, unregisterAll: async () => {} },
  tray: { set: async () => false, remove: async () => {} },
  screen: { getCursorScreenPoint: async () => ({ x: 0, y: 0 }), getAllDisplays: async () => [] },
};

/* ---------- chat (API Anthropic) ---------- */
function errCode(err) {
  if (err.type === 'cancelled') return 'cancelled';
  if (err.type === 'no_key') return 'not_granted';
  if (err.type === 'no_model') return 'invalid_request';
  if (err.status === 429) return 'rate_limited';
  if (err.status === 400 && /too long|too large|prompt is too long/i.test(err.message)) return 'prompt_too_large';
  if (err.status === 400) return 'invalid_request';
  return 'upstream_error';
}
function mergeTurns(list) {
  const out = [];
  for (const m of list) {
    const last = out[out.length - 1];
    if (last && last.role === m.role && typeof last.content === 'string' && typeof m.content === 'string') last.content += '\n\n' + m.content;
    else out.push({ role: m.role, content: m.content });
  }
  return out;
}
async function sample(input, opts = {}) {
  const cfg = await inv('cfg-get');
  if (!cfg.hasKey) throw { code: 'not_granted', message: 'Chiave API Anthropic non impostata: premi "Modello AI" nella chat.' };
  let messages = mergeTurns(typeof input === 'string' ? [{ role: 'user', content: input }] : input.map(m => ({ role: m.role, content: String(m.content) })));
  const tools = opts.tools || [];
  const toolDefs = tools.map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema || { type: 'object', properties: {} } }));
  const reqId = ++seq;
  const signal = opts.signal;
  if (signal && signal.aborted) throw { code: 'cancelled', message: 'Annullato' };
  if (signal) signal.addEventListener('abort', () => { inv('anthropic-abort', reqId).catch(() => {}); }, { once: true });
  let full = '';
  for (let round = 0; round < 8; round++) {
    const body = { messages };
    if (toolDefs.length) body.tools = toolDefs;
    const r = await inv('anthropic', reqId, body);
    if (signal && signal.aborted) throw { code: 'cancelled', message: 'Annullato', text: full || undefined };
    if (r.error) throw { code: errCode(r.error), message: r.error.message, text: full || undefined };
    const text = (r.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    if (text.trim()) {
      full = full ? full + '\n\n' + text : text;
      if (opts.onText) { try { opts.onText({ text: full, delta: text }); } catch (e) { console.error(e); } }
    }
    if (r.stop_reason === 'tool_use') {
      const uses = (r.content || []).filter(b => b.type === 'tool_use');
      messages.push({ role: 'assistant', content: r.content });
      const results = await Promise.all(uses.map(async u => {
        const t = tools.find(x => x.name === u.name);
        try {
          if (!t) throw new Error('Strumento sconosciuto: ' + u.name);
          const out = await t.execute(u.input || {}, { signal: signal || new AbortController().signal });
          return { type: 'tool_result', tool_use_id: u.id, content: (typeof out === 'string' ? out : JSON.stringify(out)).slice(0, 32000) };
        } catch (e) {
          return { type: 'tool_result', tool_use_id: u.id, content: 'Error: ' + (e && e.message || e), is_error: true };
        }
      }));
      messages.push({ role: 'user', content: results });
      continue;
    }
    if (!full.trim()) throw { code: 'empty_completion', message: 'Nessuna risposta.' };
    return { text: full, truncated: r.stop_reason === 'max_tokens', modelTierApplied: 'default' };
  }
  return { text: full || '(troppi passaggi: chiedi qualcosa di più specifico)', truncated: true, modelTierApplied: 'default' };
}
sample.limits = async () => ({ maxPromptBytes: 262144, tools: { maxCount: 16 }, modelTiers: ['default'] });
sample.json = async (input, opts) => {
  const { text } = await sample(input, opts);
  const m = text.match(/```(?:json)?\s*([\s\S]*?)```/) || text.match(/[[{][\s\S]*[\]}]/);
  try { return JSON.parse(m ? (m[1] || m[0]) : text); } catch { throw { code: 'invalid_json', message: 'Risposta non in JSON', text }; }
};

window.claude = { use: async name => (name === 'desktop' ? DESKTOP : name === 'sample' ? sample : null) };
window.kubedeskElectron = { getConfig: () => inv('cfg-get'), setConfig: c => inv('cfg-set', c), checkUpdate: () => inv('update-check'), ollamaModels: u => inv('ollama-models', u),
  wsl: process.platform === 'win32', wslStatus: () => inv('wsl-status'), setWslDistro: d => inv('wsl-set-distro', d) };
