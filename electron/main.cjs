const { app, BrowserWindow, Menu, Tray, shell } = require('electron');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

// Linux & GPU Safeguards
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-dev-shm-usage');
app.commandLine.appendSwitch('disable-gpu-sandbox');

let mainWindow = null;
let tray = null;
let backendProcess = null;
const BACKEND_PORT = 7890;
const BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}`;

function isBackendRunning() {
  return new Promise((resolve) => {
    const req = http.get(`${BACKEND_URL}/api/status`, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function startBackend() {
  const rootDir = path.resolve(__dirname, '..');
  console.log(`[AndersonSentinel] Starting backend daemon on port ${BACKEND_PORT}...`);
  backendProcess = spawn('/opt/zothos-ai-env/bin/python3', [path.join(rootDir, 'run.py'), '--port', String(BACKEND_PORT)], {
    cwd: rootDir,
    stdio: 'inherit',
    env: { ...process.env, PYTHONUNBUFFERED: '1' }
  });

  backendProcess.on('error', (err) => {
    console.error('[AndersonSentinel] Failed to spawn backend:', err);
  });
}

async function waitForBackend(maxAttempts = 40, interval = 250) {
  for (let i = 0; i < maxAttempts; i++) {
    if (await isBackendRunning()) {
      return true;
    }
    await new Promise((r) => setTimeout(r, interval));
  }
  return false;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#05080a',
    title: 'Anderson Sentinel // Biometric Laptop Perimeter & Defense',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadURL(BACKEND_URL);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
    return false;
  });
}

function createTray() {
  // Setup tray context menu
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Open Anderson Sentinel', click: () => { mainWindow.show(); mainWindow.focus(); } },
    { type: 'separator' },
    {
      label: 'Arm Perimeter',
      click: () => {
        const req = http.request(`${BACKEND_URL}/api/arm`, { method: 'POST' });
        req.end();
      }
    },
    {
      label: 'Disarm Perimeter',
      click: () => {
        const req = http.request(`${BACKEND_URL}/api/disarm`, { method: 'POST' });
        req.end();
      }
    },
    {
      label: 'Test Hostile Warning',
      click: () => {
        const req = http.request(`${BACKEND_URL}/api/test_voice/intruder`, { method: 'POST' });
        req.end();
      }
    },
    { type: 'separator' },
    {
      label: 'Quit Sentinel',
      click: () => {
        app.isQuitting = true;
        app.quit();
      }
    }
  ]);

  try {
    tray = new Tray(path.join(__dirname, '..', 'web', 'static', 'favicon.ico'));
    tray.setToolTip('Anderson Sentinel // Active Laptop Defense');
    tray.setContextMenu(contextMenu);
    tray.on('click', () => {
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch (e) {
    // If tray icon fails on headless X11, continue without crashing
  }
}

app.whenReady().then(async () => {
  const alreadyRunning = await isBackendRunning();
  if (!alreadyRunning) {
    startBackend();
    const ready = await waitForBackend();
    if (!ready) {
      console.error('[AndersonSentinel] Timed out waiting for backend daemon.');
    }
  }

  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  app.isQuitting = true;
  if (backendProcess) {
    backendProcess.kill();
  }
});
