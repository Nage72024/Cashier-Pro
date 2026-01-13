import { ipcMain, IpcMainInvokeEvent } from 'electron';
import { logger } from '../../utils/logger';

type IpcHandler = (event: IpcMainInvokeEvent, ...args: any[]) => Promise<any>;

export interface IpcChannel {
  channel: string;
  handler: IpcHandler;
}

// Rate limiter
const rateLimiter = new Map<string, number[]>();
const RATE_LIMIT_MAX = 25; // requests per second
const RATE_LIMIT_WINDOW = 1000; // 1 second

function checkRateLimit(channel: string): boolean {
  const now = Date.now();
  const requests = rateLimiter.get(channel) || [];
  
  // Remove old requests
  const recentRequests = requests.filter(time => now - time < RATE_LIMIT_WINDOW);
  
  if (recentRequests.length >= RATE_LIMIT_MAX) {
    return false;
  }
  
  recentRequests.push(now);
  rateLimiter.set(channel, recentRequests);
  return true;
}

export function registerIpcHandler(channel: string, handler: IpcHandler) {
  ipcMain.handle(channel, async (event, ...args) => {
    try {
      // Rate limiting
      if (!checkRateLimit(channel)) {
        throw new Error('Rate limit exceeded');
      }

      logger.debug(`IPC: ${channel}`, { args });
      
      const result = await handler(event, ...args);
      
      return {
        success: true,
        data: result,
      };
    } catch (error: any) {
      logger.error(`IPC Error: ${channel}`, { error: error.message, stack: error.stack });
      
      return {
        success: false,
        error: {
          code: error.code || 'UNKNOWN_ERROR',
          message: error.message || 'An error occurred',
          details: error.details || undefined,
        },
      };
    }
  });
}

export function registerIpcChannels(channels: IpcChannel[]) {
  for (const { channel, handler } of channels) {
    registerIpcHandler(channel, handler);
  }
  
  logger.info(`Registered ${channels.length} IPC channels`);
}

