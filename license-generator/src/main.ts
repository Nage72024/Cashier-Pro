import { app, BrowserWindow, ipcMain, session } from 'electron';
import path from 'path';
import fs from 'fs';

// Simple encryption
const encryptPayload = (payload: string): string => {
  return Buffer.from(payload).toString('base64');
};

// Calculate expiry date based on plan type
const calculateExpiryDate = (planType: string, startDate?: Date): Date => {
  const start = startDate || new Date();
  const expiry = new Date(start);

  switch (planType) {
    case 'DAILY':
      expiry.setDate(expiry.getDate() + 1);
      break;
    case 'YEARLY':
      expiry.setFullYear(expiry.getFullYear() + 1);
      break;
    case 'THREE_YEARS':
      expiry.setFullYear(expiry.getFullYear() + 3);
      break;
    case 'LIFETIME':
      expiry.setFullYear(expiry.getFullYear() + 100);
      break;
    case 'TRIAL':
    default:
      expiry.setDate(expiry.getDate() + 10);
      break;
  }

  return expiry;
};

// Activation keys store
// Use app.getPath('userData') for reliable path in both dev and production
const getStorageDir = () => {
  // In development, use process.cwd()
  // In production, use app.getPath('userData')
  if (app.isPackaged) {
    try {
      // app.getPath is available after app is ready
      return path.join(app.getPath('userData'), 'storage');
    } catch (error) {
      // Fallback if app is not ready yet
      console.warn('app.getPath not available, using fallback path');
      return path.join(process.env.APPDATA || process.env.HOME || process.cwd(), 'Cashier-Pro-License-Generator', 'storage');
    }
  }
  return path.join(process.cwd(), 'storage');
};

const getActivationKeysFile = () => {
  return path.join(getStorageDir(), 'activation-keys.json');
};

const getActivationKeys = () => {
  const activationKeysFile = getActivationKeysFile();
  if (fs.existsSync(activationKeysFile)) {
    try {
      return JSON.parse(fs.readFileSync(activationKeysFile, 'utf-8'));
    } catch (error) {
      console.error('Error reading activation keys file:', error);
      return [];
    }
  }
  return [];
};

const saveActivationKeys = (keys: any[]) => {
  const storageDir = getStorageDir();
  const activationKeysFile = getActivationKeysFile();
  if (!fs.existsSync(storageDir)) {
    fs.mkdirSync(storageDir, { recursive: true });
  }
  fs.writeFileSync(activationKeysFile, JSON.stringify(keys, null, 2));
};

const addActivationKey = (key: any) => {
  const keys = getActivationKeys();
  const newKey = {
    id: `key-${Date.now()}-${Math.random().toString(36).substring(7)}`,
    ...key,
    createdAt: new Date().toISOString(),
  };
  keys.push(newKey);
  saveActivationKeys(keys);
  return newKey;
};

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    title: 'Cashier Pro - License Generator',
  });

  // In packaged app, HTML is in app.asar/renderer/index.html (same as __dirname/renderer/index.html)
  // In dev, HTML is in dist/renderer/index.html
  const htmlPath = path.join(__dirname, 'renderer', 'index.html');
  
  mainWindow.loadFile(htmlPath);
  
  // Debug: Log errors
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('Failed to load:', errorCode, errorDescription, validatedURL);
    console.error('HTML Path:', htmlPath);
    console.error('__dirname:', __dirname);
  });
  
  mainWindow.webContents.on('did-finish-load', () => {
    console.log('Page loaded successfully');
  });
  
  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools();
  } else {
    // In production, also open dev tools for debugging
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // Set Content Security Policy
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self';"
        ],
      },
    });
  });

  // IPC Handlers - must be registered after app is ready
  ipcMain.handle('generate-key', async (_event, payload: any) => {
    const { machineId, planType, expiryDate, notes } = payload;

    // Calculate expiry date automatically if not provided
    let expiry: Date;
    if (expiryDate) {
      expiry = new Date(expiryDate);
      if (isNaN(expiry.getTime())) {
        throw new Error('تاريخ الانتهاء غير صالح');
      }
    } else {
      expiry = calculateExpiryDate(planType);
    }

    const activationPayload = JSON.stringify({
      machineId,
      planType,
      expiryDate: expiry.toISOString(),
    });

    const activationKey = encryptPayload(activationPayload);
    const record = addActivationKey({
      machineId,
      planType,
      expiryDate: expiry.toISOString(),
      activationKey,
      notes,
    });

    return { activationKey, record };
  });

  ipcMain.handle('get-all-keys', async () => {
    return getActivationKeys();
  });

  ipcMain.handle('search-keys', async (_event, { query }: { query: string }) => {
    const keys = getActivationKeys();
    const lowerQuery = query.toLowerCase();
    return keys.filter(
      (key: any) =>
        key.machineId.toLowerCase().includes(lowerQuery) ||
        key.planType.toLowerCase().includes(lowerQuery) ||
        (key.notes && key.notes.toLowerCase().includes(lowerQuery)),
    );
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

