const { app, BrowserWindow, WebContentsView, ipcMain, shell, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('js-flags', '--experimental-sqlite');
app.setName('PSX-Hub');
app.setAppUserModelId('com.psxhub.desktop');
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) app.quit();
// Keep the persistent PSN browser partition from the earlier PlayStation Hub build.
if (process.platform === 'win32') app.setPath('userData', path.join(app.getPath('appData'), 'PlayStation Hub'));

const ROOT = __dirname;
const DATA_ROOT = app.isPackaged ? app.getPath('userData') : ROOT;
const configPath = path.join(DATA_ROOT, 'config.json');
const sites = {
  store: 'https://store.playstation.com',
  library: 'https://library.playstation.com/recently-purchased',
  profile: 'https://my.playstation.com',
  profiles: 'https://psnprofiles.com'
};

let win;
let siteView;
let remoteView;
let remoteServer;
let remoteServiceUrl = '';
let remoteFullscreen = false;
let activeSite = '';
let shuttingDown = false;
let profileProbeTimer;

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch { return fallback; }
}
function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(temp, file);
}
function getConfig() { return readJson(configPath, {}); }
function updateProfile(profile) {
  if (!profile || (!profile.onlineId && !profile.avatarUrl)) return;
  const next = { ...getConfig(), psnProfile: { ...getConfig().psnProfile, ...profile, updatedAt: Date.now() } };
  writeJson(configPath, next);
  if (win && !win.isDestroyed()) win.webContents.send('profile:update', next.psnProfile);
}

function closeView(view) {
  if (!view) return;
  try { win?.contentView.removeChildView(view); } catch {}
  try { if (!view.webContents.isDestroyed()) view.webContents.close(); } catch {}
}

function disposeSiteView() {
  clearTimeout(profileProbeTimer);
  closeView(siteView);
  siteView = null;
  activeSite = '';
}

function disposeRemoteView() {
  closeView(remoteView);
  remoteView = null;
  remoteFullscreen = false;
}

async function startRemoteService() {
  const runtimeRoot = app.isPackaged
    ? path.join(process.resourcesPath, 'remote-play')
    : path.join(ROOT, 'remote', 'psx-remote-runtime');
  const serverFile = path.join(runtimeRoot, 'server.mjs');
  if (!fs.existsSync(serverFile) || !fs.existsSync(path.join(runtimeRoot, 'chiaki.wasm'))) {
    throw new Error('The in-app Remote Play engine is missing. Rebuild PSX-Hub with its bundled stream runtime.');
  }
  process.env.CHIAKI_WASM_ROOT = runtimeRoot;
  process.env.CHIAKI_WASM_WWW = runtimeRoot;
  process.env.CHIAKI_WASM_BIND = '127.0.0.1';
  process.env.CHIAKI_WASM_LAN_HTTPS = '0';
  process.env.CHIAKI_WASM_PORT = '18780';
  process.env.CHIAKI_AUTH_ENABLED = 'false';
  process.env.CHIAKI_DISCOVERY_ENABLED = 'true';
  process.env.CHIAKI_DB_DIR = DATA_ROOT;
  process.env.CHIAKI_ENV_FILE = path.join(DATA_ROOT, 'remote-play.env');
  const mod = await import(pathToFileURL(serverFile).href);
  remoteServer = await mod.startServers();
  remoteServiceUrl = remoteServer.url;
}

function createRemoteView() {
  if (remoteView || !win || !remoteServiceUrl) return remoteView;
  remoteView = new WebContentsView({
    webPreferences: { partition: 'persist:psx-remote', contextIsolation: true, sandbox: true }
  });
  win.contentView.addChildView(remoteView);
  remoteView.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(remoteServiceUrl)) return { action: 'allow' };
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  remoteView.webContents.on('enter-html-full-screen', () => {
    remoteFullscreen = true;
    if (win && !win.isDestroyed()) win.setFullScreen(true);
    layoutViews();
  });
  remoteView.webContents.on('leave-html-full-screen', () => {
    remoteFullscreen = false;
    if (win && !win.isDestroyed() && win.isFullScreen()) win.setFullScreen(false);
    layoutViews();
  });
  remoteView.webContents.loadURL(remoteServiceUrl).catch(error => {
    if (win && !win.isDestroyed()) win.webContents.send('remote:error', error.message);
  });
  remoteView.webContents.focus();
  layoutViews();
  return remoteView;
}

function createWindow() {
  win = new BrowserWindow({
    width: 1420, height: 900, minWidth: 1024, minHeight: 680,
    backgroundColor: '#080b12', title: 'PSX-Hub', icon: path.join(ROOT, 'assets', 'psx-hub.ico'),
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(ROOT, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.removeMenu();
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(ROOT, 'index.html'));
  win.on('resize', layoutViews);
  win.webContents.on('did-finish-load', layoutViews);
  win.on('closed', () => {
    disposeRemoteView();
    siteView = null;
    win = null;
  });
}

function layoutViews() {
  if (!win) return;
  const { width, height } = win.getContentBounds();
  if (siteView) siteView.setBounds({ x: 248, y: 56, width: Math.max(0, width - 248), height: Math.max(0, height - 56) });
  if (remoteView) remoteView.setBounds(remoteFullscreen
    ? { x: 0, y: 0, width, height }
    : { x: 248, y: 56, width: Math.max(0, width - 248), height: Math.max(0, height - 56) });
}

async function probePsnProfile() {
  if (!siteView || siteView.webContents.isDestroyed()) return;
  const result = await siteView.webContents.executeJavaScript(`(() => {
    const clean = value => typeof value === 'string' ? value.replace(/^@/, '').trim() : '';
    const idSelectors = [
      '[data-qa*="online-id" i]', '[data-testid*="online-id" i]', '[data-qa*="onlineid" i]',
      '[class*="onlineId" i]', '[class*="online-id" i]', '[aria-label*="online id" i]'
    ];
    let onlineId = '';
    for (const selector of idSelectors) {
      const node = document.querySelector(selector);
      const text = clean(node?.getAttribute('aria-label') || node?.textContent);
      if (text && text.length < 40 && !/online id/i.test(text)) { onlineId = text; break; }
    }
    let avatarUrl = '';
    const image = [...document.images].find(img => /avatar|profile|user/i.test(img.alt + ' ' + img.getAttribute('aria-label')) || /image\\.api\\.playstation\\.com|avatar/i.test(img.currentSrc || img.src));
    if (image) avatarUrl = image.currentSrc || image.src;
    const roots = [window.__NEXT_DATA__, window.__INITIAL_STATE__, window.__APOLLO_STATE__];
    const seen = new Set(); let visits = 0;
    function scan(value, depth) {
      if (!value || typeof value !== 'object' || depth > 8 || seen.has(value) || visits > 12000) return;
      seen.add(value); visits++;
      for (const [key, child] of Object.entries(value)) {
        const k = key.toLowerCase().replace(/[^a-z]/g, '');
        if (!onlineId && typeof child === 'string' && ['onlineid','accountname','psnname','displayname'].includes(k) && child.length < 40) onlineId = clean(child);
        if (!avatarUrl && typeof child === 'string' && typeof key === 'string' && /avatar|profileimage/i.test(key) && /^https:\\//i.test(child)) avatarUrl = child;
        if (child && typeof child === 'object') scan(child, depth + 1);
      }
    }
    roots.forEach(root => scan(root, 0));
    if (!avatarUrl.startsWith('https://')) avatarUrl = '';
    return { onlineId, avatarUrl };
  })()`, true).catch(() => null);
  if (!result) return;
  const safeAvatar = typeof result.avatarUrl === 'string' && /^https:\/\/(image\.api\.playstation\.com|.*\.playstation\.com)\//i.test(result.avatarUrl)
    ? result.avatarUrl : '';
  updateProfile({ onlineId: typeof result.onlineId === 'string' ? result.onlineId.slice(0, 40) : '', avatarUrl: safeAvatar });
}

function scheduleProfileProbe() {
  clearTimeout(profileProbeTimer);
  profileProbeTimer = setTimeout(probePsnProfile, 1300);
}

function showSite(site) {
  if (!sites[site] || !win) return false;
  disposeRemoteView();
  if (win.isFullScreen()) win.setFullScreen(false);
  if (siteView && activeSite !== site) disposeSiteView();
  if (!siteView) {
    siteView = new WebContentsView({ webPreferences: { partition: 'persist:psn', contextIsolation: true, sandbox: true } });
    activeSite = site;
    win.contentView.addChildView(siteView);
    siteView.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('https://')) siteView.webContents.loadURL(url);
      return { action: 'deny' };
    });
    siteView.webContents.on('did-finish-load', scheduleProfileProbe);
    siteView.webContents.on('did-navigate', scheduleProfileProbe);
    siteView.webContents.on('did-navigate-in-page', scheduleProfileProbe);
    siteView.webContents.loadURL(sites[site]);
  }
  siteView.setVisible(true);
  layoutViews();
  return true;
}

function showRemotePlay() {
  if (!remoteServiceUrl || !win) return { ok: false, message: 'The in-app Remote Play engine did not start.' };
  disposeSiteView();
  createRemoteView();
  remoteView?.setVisible(true);
  layoutViews();
  return { ok: true };
}

function hideRemotePlay() {
  disposeRemoteView();
  if (win?.isFullScreen()) win.setFullScreen(false);
  return true;
}

ipcMain.handle('remote:show', () => showRemotePlay());
ipcMain.handle('remote:hide', () => hideRemotePlay());
ipcMain.handle('web:show', (_event, site) => showSite(site));
ipcMain.handle('web:nav', (_event, site, action) => {
  const wc = siteView?.webContents;
  if (!wc || activeSite !== site) return;
  if (action === 'back' && wc.canGoBack()) wc.goBack();
  if (action === 'forward' && wc.canGoForward()) wc.goForward();
  if (action === 'reload') wc.reload();
});
ipcMain.handle('profile:get', () => getConfig().psnProfile || null);

app.whenReady().then(async () => {
  if (!gotSingleInstanceLock) return;
  fs.mkdirSync(DATA_ROOT, { recursive: true });
  if (!fs.existsSync(configPath)) writeJson(configPath, { psnProfile: null });
  await startRemoteService();
  createWindow();
}).catch(error => {
  console.error('PSX-Hub startup failed:', error);
  if (app.isReady()) dialog.showErrorBox('PSX-Hub Remote Play failed to start', error.message || String(error));
  app.quit();
});

app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
app.on('second-instance', () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', (event) => {
  if (shuttingDown) return;
  shuttingDown = true;
  event.preventDefault();
  disposeRemoteView();
  disposeSiteView();
  const server = remoteServer;
  remoteServer = null;
  Promise.resolve(server?.close?.()).finally(() => app.exit(0));
});
