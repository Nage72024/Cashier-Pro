import 'module-alias/register';
import { app, BrowserWindow } from 'electron';
import path from 'path';
import { setupIpc } from '@/infrastructure/ipc';
import { logger } from '@/utils/logger';
import { getPrismaClient } from '@/config/prisma';

let mainWindow: BrowserWindow | null = null;

async function createWindow() {
  // Determine the correct preload path based on environment
  const isDev = !app.isPackaged;
  const preloadPath = isDev
    ? path.join(app.getAppPath(), 'dist', 'src', 'main', 'preload.js')
    : path.join(__dirname, 'preload.js');

  logger.info('Preload path:', { preloadPath, isDev, __dirname, appPath: app.getAppPath() });

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: false,
      contextIsolation: true,
    },
    show: false,
    title: 'Cashier Pro',
  });

  // Load the app
  if (app.isPackaged) {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  } else {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    logger.info('Application window shown');
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  try {
    logger.info('Application starting...');

    // Initialize database
    const prisma = getPrismaClient();
    try {
      await prisma.$connect();
      logger.info('Database connected');
    } catch (dbError: any) {
      logger.error('Database connection failed', { 
        error: dbError.message,
        code: dbError.code,
        meta: dbError.meta 
      });
      // Try to create database if it doesn't exist
      if (dbError.code === 'P1001' || dbError.message?.includes('Can\'t reach database')) {
        logger.info('Attempting to create database...');
        // Database will be created automatically by Prisma on first connection
        await prisma.$connect();
        logger.info('Database created and connected');
      } else {
        throw dbError;
      }
    }

    // Setup IPC handlers
    setupIpc();
    logger.info('IPC handlers registered');

    // Create window
    await createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  } catch (error) {
    logger.error('Failed to start application', { error });
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', async () => {
  logger.info('Application shutting down...');
  const prisma = getPrismaClient();
  await prisma.$disconnect();
});

// Handle errors
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error });
});

process.on('unhandledRejection', (error) => {
  logger.error('Unhandled rejection', { error });
});

