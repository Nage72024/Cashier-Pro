import fs from 'node:fs';
import path from 'node:path';
import { env } from '@/config/env';

const logsDir = path.join(process.cwd(), 'logs');

if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Simple logger implementation
type LogLevel = 'info' | 'warn' | 'error' | 'debug';

const log = (level: LogLevel, message: string, meta?: Record<string, unknown>) => {
  const timestamp = new Date().toISOString();
  const metaString = meta ? ` ${JSON.stringify(meta)}` : '';
  console.log(`[${timestamp}] [${level.toUpperCase()}]: ${message}${metaString}`);
  
  // Also write to file
  const logMessage = `[${timestamp}] [${level.toUpperCase()}]: ${message}${metaString}\n`;
  const logFile = path.join(logsDir, `cashier-pro-${new Date().toISOString().split('T')[0]}.log`);
  fs.appendFileSync(logFile, logMessage, 'utf-8');
};

export const logger = {
  info: (message: string, meta?: Record<string, unknown>) => log('info', message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => log('warn', message, meta),
  error: (message: string, meta?: Record<string, unknown>) => log('error', message, meta),
  debug: (message: string, meta?: Record<string, unknown>) => log('debug', message, meta),
};

export const auditLogger = {
  info: (message: string, meta?: Record<string, unknown>) => {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [AUDIT]: ${message} ${JSON.stringify(meta || {})}\n`;
    const auditFile = path.join(logsDir, `audit-${new Date().toISOString().split('T')[0]}.log`);
    fs.appendFileSync(auditFile, logMessage, 'utf-8');
  },
};

