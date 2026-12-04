// KubeDesk - processo principale Electron.
// Implementa le funzioni di sistema che la pagina usa (comandi, terminale, file, menu)
// e la chiamata all'API di Anthropic per la chat.
const { app, BrowserWindow, ipcMain, Menu, nativeImage, shell, Notification, safeStorage } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const cp = require('child_process');

let pty = null;
try { pty = require('node-pty'); } catch (e) { console.error('node-pty non disponibile:', e.message); }

const HOME = os.homedir();
const DEFAULT_MODEL = 'claude-sonnet-5-5';
let win = null;
const procs = new Map();
const ptys = new Map();
const aborts = new Map();

// Le app avviate dal Finder hanno un PATH minimo: aggiungo le cartelle di Homebrew.
process.env.PATH = [...new Set([...(process.env.PATH || '').split(':'), '/opt/homebrew/bin', '/usr/local/bin', '/home/linuxbrew/.linuxbrew/bin', '/snap/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin'])]
  .filter(Boolean).join(':');

const expand = p => {
  if (typeof p !== 'string') return p;
  if (p === '~') return HOME;
  if (p.startsWith('~/')) return path.join(HOME, p.slice(2));
  return path.isAbsolute(p) ? p : path.join(HOME, p);
};
const fail = err => { const e = new Error(`${err.code || 'EIO'}: ${err.message}`); throw e; };
function send(channel, msg) { if (win && !win.isDestroyed()) win.webContents.send(channel, msg); }
function killAll() {
  for (const p of procs.values()) { try { p.kill('SIGTERM'); } catch {} }
  for (const p of ptys.values()) { try { p.kill(); } catch {} }
  procs.clear(); ptys.clear();
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 820, minHeight: 560, title: 'KubeDesk', backgroundColor: '#141517',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: false, nodeIntegration: false, sandbox: false },
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  // I link (es. localhost:8080 dei port-forward) si aprono nel browser predefinito.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.on('closed', () => { killAll(); win = null; });
}

/* ---------- Windows: tutto gira dentro WSL2 ---------- */
// Su Windows ogni comando, processo, terminale e file passa da WSL2: l'app si comporta come la versione Linux.
const IS_WIN = process.platform === 'win32';
const shq = s => "'" + String(s).replace(/'/g, "'\\''") + "'";
const wslDistroArgs = () => { const d = String(readCfg().wslDistro || '').trim(); return d ? ['-d', d] : []; };
// Il comando arriva a WSL in una variabile d'ambiente (condivisa con WSLENV), così non passa dalle regole di quoting di Windows
function launch(command, extraEnv) {
  if (!IS_WIN) return { file: '/bin/sh', args: ['-c', command], env: { ...process.env, ...(extraEnv || {}) } };
  const exports = Object.entries(extraEnv || {}).map(([k, v]) => `export ${k}=${shq(v)}; `).join('');
  return {
    file: 'wsl.exe', args: [...wslDistroArgs(), '--cd', '~', '-e', 'sh', '-c', 'eval "$KD_CMD"'],
    env: { ...process.env, KD_CMD: exports + command, WSLENV: [process.env.WSLENV, 'KD_CMD/u'].filter(Boolean).join(':') },
  };
}
const toInput = d => (d == null ? null : d instanceof Uint8Array ? Buffer.from(d) : String(d));

/* ---------- comandi ---------- */
function runCmd(command, o = {}) {
  return new Promise(resolve => {
    const l = launch(command, o.env);
    const child = cp.spawn(l.file, l.args, { cwd: IS_WIN ? undefined : (o.cwd ? expand(o.cwd) : HOME), env: l.env, windowsHide: true });
    const MAX = 32 * 1024 * 1024;
    let out = '', err = '', truncated = false, done = false;
    child.stdout.on('data', d => { if (out.length < MAX) out += d; else truncated = true; });
    child.stderr.on('data', d => { if (err.length < MAX) err += d; else truncated = true; });
    const timer = o.timeout ? setTimeout(() => { try { child.kill('SIGKILL'); } catch {} }, o.timeout) : null;
    const finish = r => { if (done) return; done = true; if (timer) clearTimeout(timer); resolve(r); };
    child.on('error', x => finish({ stdout: out, stderr: err + (IS_WIN && x.code === 'ENOENT' ? 'WSL non trovato (wsl.exe)' : x.message), code: -1, signal: null, truncated }));
    child.on('close', (code, signal) => finish({ stdout: out, stderr: err, code, signal, truncated }));
    child.stdin.on('error', () => {});
    const input = toInput(o.input);
    if (input != null) child.stdin.end(input); else child.stdin.end();
  });
}
ipcMain.handle('exec', (e, command, o = {}) => runCmd(command, o));

ipcMain.on('spawn', (e, id, command, args, o = {}) => {
  let child;
  try {
    if (IS_WIN) {
      const l = launch(o.shell ? [command, ...(args || []).map(shq)].join(' ') : [command, ...(args || [])].map(shq).join(' '), o.env);
      child = cp.spawn(l.file, l.args, { env: l.env, windowsHide: true });
    } else {
      child = cp.spawn(command, args || [], { shell: o.shell ? '/bin/sh' : false, cwd: o.cwd ? expand(o.cwd) : HOME, env: { ...process.env, ...(o.env || {}) } });
    }
  } catch (x) { send('proc', { id, type: 'error', message: x.message }); return; }
  procs.set(id, child);
  send('proc', { id, type: 'pid', pid: child.pid });
  child.stdout.on('data', d => send('proc', { id, type: 'data', stream: 'stdout', data: d.toString() }));
  child.stderr.on('data', d => send('proc', { id, type: 'data', stream: 'stderr', data: d.toString() }));
  child.stdin.on('error', () => {});
  child.on('error', x => send('proc', { id, type: 'error', message: x.message }));
  child.on('close', (code, signal) => { procs.delete(id); send('proc', { id, type: 'exit', code, signal }); });
});
ipcMain.handle('proc-kill', (e, id, sig) => { const p = procs.get(id); if (!p) throw new Error('ESRCH: processo già terminato'); p.kill(sig || 'SIGTERM'); });
ipcMain.handle('proc-stdin', (e, id, data) => { const p = procs.get(id); if (!p) throw new Error('ESRCH: processo già terminato'); p.stdin.write(toInput(data)); });
ipcMain.handle('proc-stdin-end', (e, id) => { const p = procs.get(id); if (p) p.stdin.end(); });

/* ---------- terminale ---------- */
ipcMain.on('pty-spawn', (e, id, file, args, o = {}) => {
  if (!pty) { send('pty', { id, type: 'error', message: 'ENOSYS: node-pty non disponibile' }); return; }
  try {
    let p;
    const base = { name: 'xterm-256color', cols: o.cols || 100, rows: o.rows || 30 };
    if (IS_WIN) {
      const l = launch(file ? [file, ...(args || [])].map(shq).join(' ') : 'exec "${SHELL:-/bin/bash}" -l', o.env);
      p = pty.spawn(l.file, l.args, { ...base, env: l.env });
    } else {
      p = pty.spawn(file || process.env.SHELL || (process.platform === 'darwin' ? '/bin/zsh' : '/bin/bash'), (args && args.length) ? args : (file ? [] : ['-l']), {
        ...base, cwd: o.cwd ? expand(o.cwd) : HOME, env: { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor', ...(o.env || {}) },
      });
    }
    ptys.set(id, p);
    send('pty', { id, type: 'pid', pid: p.pid });
    p.onData(d => send('pty', { id, type: 'data', data: d }));
    p.onExit(({ exitCode }) => { ptys.delete(id); send('pty', { id, type: 'exit', exitCode }); });
  } catch (x) { send('pty', { id, type: 'error', message: x.message }); }
});
ipcMain.handle('pty-write', (e, id, d) => { const p = ptys.get(id); if (!p) throw new Error('ESRCH: terminale chiuso'); p.write(d); });
ipcMain.handle('pty-resize', (e, id, c, r) => { const p = ptys.get(id); if (p) p.resize(Math.max(2, c | 0), Math.max(1, r | 0)); });
ipcMain.handle('pty-kill', (e, id) => { const p = ptys.get(id); if (p) { p.kill(); ptys.delete(id); } });

/* ---------- file ---------- */
const mapStat = s => ({ size: s.size, mode: s.mode, mtimeMs: s.mtimeMs, ctimeMs: s.ctimeMs, birthtimeMs: s.birthtimeMs, isFile: s.isFile(), isDirectory: s.isDirectory(), isSymbolicLink: s.isSymbolicLink() });
const FS = {
  readFile: (p, enc) => fsp.readFile(expand(p), enc || undefined).then(r => (enc ? r : new Uint8Array(r))),
  writeFile: (p, d, enc) => fsp.writeFile(expand(p), d, enc || undefined),
  appendFile: (p, d, enc) => fsp.appendFile(expand(p), d, enc || undefined),
  readdir: p => fsp.readdir(expand(p), { withFileTypes: true }).then(l => l.map(x => ({ name: x.name, isFile: x.isFile(), isDirectory: x.isDirectory(), isSymbolicLink: x.isSymbolicLink() }))),
  stat: p => fsp.stat(expand(p)).then(mapStat),
  lstat: p => fsp.lstat(expand(p)).then(mapStat),
  exists: p => fsp.access(expand(p)).then(() => true, () => false),
  mkdir: (p, o) => fsp.mkdir(expand(p), o).then(() => {}),
  rm: (p, o) => fsp.rm(expand(p), o),
  rmdir: p => fsp.rmdir(expand(p)),
  rename: (a, b) => fsp.rename(expand(a), expand(b)),
  copyFile: (a, b) => fsp.copyFile(expand(a), expand(b)),
  realpath: p => fsp.realpath(expand(p)),
};
// Su Windows i file stanno nel filesystem di WSL (stessa home dei comandi), letti e scritti con comandi di shell
const wp = p => { p = String(p); return p === '~' ? '"$HOME"' : p.startsWith('~/') ? '"$HOME"/' + shq(p.slice(2)) : p.startsWith('/') ? shq(p) : '"$HOME"/' + shq(p); };
async function wsh(cmd, input) {
  const r = await runCmd(cmd, { input, timeout: 60000 });
  if (r.code !== 0) { const e = new Error(r.stderr.trim() || 'exit ' + r.code); e.code = /No such file/i.test(r.stderr) ? 'ENOENT' : /Permission denied/i.test(r.stderr) ? 'EACCES' : /Is a directory/i.test(r.stderr) ? 'EISDIR' : 'EIO'; throw e; }
  return r.stdout;
}
const WFS = {
  readFile: async (p, enc) => { const out = await wsh('cat -- ' + wp(p)); return enc ? out : new Uint8Array(Buffer.from(out)); },
  writeFile: (p, d) => wsh('cat > ' + wp(p), d ?? '').then(() => {}),
  appendFile: (p, d) => wsh('cat >> ' + wp(p), d ?? '').then(() => {}),
  exists: p => runCmd('test -e ' + wp(p), { timeout: 30000 }).then(r => r.code === 0),
  mkdir: (p, o) => wsh('mkdir ' + (o && o.recursive ? '-p ' : '') + '-- ' + wp(p)).then(() => {}),
  rm: (p, o) => wsh('rm ' + (o && o.recursive ? '-r ' : '') + (o && o.force ? '-f ' : '') + '-- ' + wp(p)).then(() => {}),
  rename: (a, b) => wsh('mv -- ' + wp(a) + ' ' + wp(b)).then(() => {}),
  copyFile: (a, b) => wsh('cp -- ' + wp(a) + ' ' + wp(b)).then(() => {}),
};
ipcMain.handle('fs', async (e, method, ...args) => {
  const impl = IS_WIN ? WFS : FS;
  if (!impl[method]) throw new Error((IS_WIN ? 'ENOSYS: ' : 'EINVAL: ') + method);
  try { return await impl[method](...args); } catch (x) { fail(x); }
});

let wslHome = null;
ipcMain.handle('os', async (e, m) => {
  if (IS_WIN && !wslHome && (m === 'homedir' || m === 'info')) { const r = await runCmd('printf %s "$HOME"', { timeout: 30000 }); wslHome = r.code === 0 ? r.stdout.trim() : '/root'; }
  const info = { platform: IS_WIN ? 'linux' : process.platform, arch: process.arch, release: os.release(), hostname: os.hostname(), homedir: IS_WIN ? wslHome : HOME, tmpdir: IS_WIN ? '/tmp' : os.tmpdir(), username: os.userInfo().username, cpus: os.cpus().length, totalmem: os.totalmem(), uptime: os.uptime() };
  return m === 'info' ? info : info[m];
});
// Stato di WSL2 (solo Windows): presente, versione 2, distribuzione, kubectl installato
ipcMain.handle('wsl-status', async () => {
  if (!IS_WIN) return { ok: true, native: true };
  const r = await runCmd('uname -r; echo "${WSL_DISTRO_NAME:-}"; command -v kubectl || true', { timeout: 30000 });
  if (r.code !== 0) return { ok: false, error: (r.stderr || '').replace(/\0/g, '').trim() || 'WSL non risponde' };
  const [kernel = '', distro = '', kubectl = ''] = r.stdout.split('\n').map(s => s.trim());
  return { ok: true, wsl2: /WSL2/i.test(kernel), kernel, distro, kubectl, distroSetting: readCfg().wslDistro || '' };
});
ipcMain.handle('wsl-set-distro', (e, d) => { const c = readCfg(); c.wslDistro = String(d || '').trim(); writeCfg(c); wslHome = null; return true; });
ipcMain.handle('shell', async (e, m, p) => {
  if (m === 'openPath') { const r = await shell.openPath(expand(p)); if (r) throw new Error('EIO: ' + r); return; }
  if (m === 'showItemInFolder') return shell.showItemInFolder(expand(p));
  if (m === 'trashItem') return shell.trashItem(expand(p));
  throw new Error('EINVAL: ' + m);
});

/* ---------- finestra, Dock, menu, notifiche ---------- */
ipcMain.handle('win-options', (e, o = {}) => {
  if (win && (o.minWidth || o.minHeight)) win.setMinimumSize(o.minWidth || 820, o.minHeight || 560);
  return { applied: 'now', reloading: false, options: o };
});
ipcMain.handle('win', (e, m, a) => {
  if (!win) return;
  if (m === 'show') win.show(); else if (m === 'hide') win.hide();
  else if (m === 'getBounds') return win.getBounds(); else if (m === 'setBounds') win.setBounds(a || {});
});
ipcMain.handle('dock-icon', (e, url) => {
  if (process.platform === 'darwin' && app.dock) app.dock.setIcon(nativeImage.createFromDataURL(url));
  return { written: true };
});
ipcMain.handle('dock-badge', (e, t) => { if (app.dock) app.dock.setBadge(String(t || '')); return true; });
ipcMain.handle('menu-popup', (e, template) => new Promise(resolve => {
  const build = items => items.map(it => it.type === 'separator' ? { type: 'separator' } : {
    label: it.label, type: it.type, enabled: it.enabled !== false, checked: !!it.checked,
    submenu: it.submenu ? build(it.submenu) : undefined,
    click: it.id != null ? () => send('menu-click', it.id) : undefined,
  });
  Menu.buildFromTemplate(build(template)).popup({ window: win, callback: () => resolve() });
}));
ipcMain.handle('notify', (e, body) => { new Notification({ title: 'KubeDesk', body: String(body || '').slice(0, 300) }).show(); });

/* ---------- chiave API e chat ---------- */
const cfgPath = () => path.join(app.getPath('userData'), 'config.json');
function readCfg() { try { return JSON.parse(fs.readFileSync(cfgPath(), 'utf8')); } catch { return {}; } }
function writeCfg(c) { fs.mkdirSync(path.dirname(cfgPath()), { recursive: true }); fs.writeFileSync(cfgPath(), JSON.stringify(c), { mode: 0o600 }); }
function getKey() {
  const c = readCfg();
  if (!c.key) return '';
  try { return c.enc ? safeStorage.decryptString(Buffer.from(c.key, 'base64')) : c.key; } catch { return ''; }
}
const cfgPublic = () => { const c = readCfg(); const provider = c.provider || 'anthropic'; return { provider, hasKey: provider === 'ollama' ? true : !!getKey(), hasAnthropicKey: !!getKey(), model: c.model || DEFAULT_MODEL, ollamaUrl: c.ollamaUrl || 'http://localhost:11434', ollamaModel: c.ollamaModel || '' }; };
ipcMain.handle('cfg-get', () => cfgPublic());
ipcMain.handle('cfg-set', (e, { key, model, provider, ollamaUrl, ollamaModel } = {}) => {
  const c = readCfg();
  if (typeof key === 'string') {
    if (!key) { delete c.key; delete c.enc; }
    else if (safeStorage.isEncryptionAvailable()) { c.key = safeStorage.encryptString(key).toString('base64'); c.enc = true; }
    else { c.key = key; c.enc = false; }
  }
  if (typeof model === 'string') c.model = model.trim() || DEFAULT_MODEL;
  if (provider === 'anthropic' || provider === 'ollama') c.provider = provider;
  if (typeof ollamaUrl === 'string') c.ollamaUrl = ollamaUrl.trim().replace(/\/+$/, '') || 'http://localhost:11434';
  if (typeof ollamaModel === 'string') c.ollamaModel = ollamaModel.trim();
  writeCfg(c);
  return cfgPublic();
});
ipcMain.handle('ollama-models', async (e, url) => {
  try {
    const r = await fetch(String(url || readCfg().ollamaUrl || 'http://localhost:11434').replace(/\/+$/, '') + '/api/tags');
    const j = await r.json(); return (j.models || []).map(m => m.name);
  } catch (x) { return { error: x.message }; }
});

// Converte una richiesta in stile Anthropic Messages nel formato OpenAI (usato da Ollama) e la risposta all'indietro
function toOpenAI(body) {
  const messages = [];
  for (const m of body.messages || []) {
    if (typeof m.content === 'string') { messages.push({ role: m.role, content: m.content }); continue; }
    if (m.role === 'assistant') {
      const text = m.content.filter(b => b.type === 'text').map(b => b.text).join('');
      const calls = m.content.filter(b => b.type === 'tool_use').map(b => ({ id: b.id, type: 'function', function: { name: b.name, arguments: JSON.stringify(b.input || {}) } }));
      messages.push({ role: 'assistant', content: text, ...(calls.length ? { tool_calls: calls } : {}) });
    } else {
      for (const b of m.content) {
        if (b.type === 'tool_result') messages.push({ role: 'tool', tool_call_id: b.tool_use_id, content: typeof b.content === 'string' ? b.content : JSON.stringify(b.content) });
        else if (b.type === 'text') messages.push({ role: 'user', content: b.text });
      }
    }
  }
  const out = { messages, stream: false };
  if (body.tools && body.tools.length) out.tools = body.tools.map(t => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.input_schema } }));
  return out;
}
function fromOpenAI(j) {
  const ch = (j.choices || [])[0] || {}, msg = ch.message || {}, content = [];
  if (msg.content) content.push({ type: 'text', text: msg.content });
  (msg.tool_calls || []).forEach((c, i) => {
    let input = c.function?.arguments; if (typeof input === 'string') { try { input = JSON.parse(input); } catch { input = {}; } }
    content.push({ type: 'tool_use', id: c.id || 'call_' + Date.now() + '_' + i, name: c.function?.name, input: input || {} });
  });
  return { content, stop_reason: (msg.tool_calls || []).length ? 'tool_use' : ch.finish_reason === 'length' ? 'max_tokens' : 'end_turn' };
}
ipcMain.handle('anthropic', async (e, reqId, body) => {
  const c = readCfg(), provider = c.provider || 'anthropic';
  const ctl = new AbortController(); aborts.set(reqId, ctl);
  try {
    if (provider === 'ollama') {
      if (!c.ollamaModel) return { error: { status: 400, type: 'no_model', message: 'Scegli un modello Ollama nelle impostazioni della chat.' } };
      const r = await fetch((c.ollamaUrl || 'http://localhost:11434') + '/v1/chat/completions', {
        method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: c.ollamaModel, ...toOpenAI(body) }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return { error: { status: r.status, type: 'http_error', message: j.error?.message || j.error || 'HTTP ' + r.status } };
      return fromOpenAI(j);
    }
    const key = getKey();
    if (!key) return { error: { status: 401, type: 'no_key', message: 'Chiave API Anthropic non impostata.' } };
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: ctl.signal,
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: c.model || DEFAULT_MODEL, max_tokens: 4096, ...body }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { error: { status: r.status, type: j.error?.type || 'http_error', message: j.error?.message || 'HTTP ' + r.status } };
    return j;
  } catch (x) {
    return { error: { status: 0, type: x.name === 'AbortError' ? 'cancelled' : 'network', message: provider === 'ollama' && x.name !== 'AbortError' ? 'Ollama non raggiungibile (' + x.message + '). È avviato?' : x.message } };
  } finally { aborts.delete(reqId); }
});
ipcMain.handle('anthropic-abort', (e, reqId) => { const c = aborts.get(reqId); if (c) c.abort(); });

/* ---------- nuove versioni ---------- */
const cmpVer = (a, b) => { const x = String(a).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0), y = String(b).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
ipcMain.handle('update-check', async () => {
  const current = app.getVersion();
  try {
    const r = await fetch('https://api.github.com/repos/Fedege98/kubedesk/releases/latest', { headers: { 'User-Agent': 'KubeDesk/' + current, Accept: 'application/vnd.github+json' } });
    if (!r.ok) return { current, error: 'HTTP ' + r.status };
    const j = await r.json();
    return { current, latest: String(j.tag_name || '').replace(/^v/, ''), url: j.html_url, newer: cmpVer(j.tag_name, current) > 0 };
  } catch (e) { return { current, error: e.message }; }
});

/* ---------- avvio ---------- */
app.setName('KubeDesk');
app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { killAll(); app.quit(); });
app.on('before-quit', killAll);
