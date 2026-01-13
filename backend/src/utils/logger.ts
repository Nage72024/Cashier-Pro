import winston from 'winston';
import { env } from '@/config/env';

const logger = winston.createLogger({
  level: env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
  ),
  transports: [
    // Console transport
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          return `${timestamp} [${level}]: ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`;
        })
      ),
    }),
    // File transport
    new winston.transports.File({
      dirname: 'logs',
      filename: 'app.log',
      level: env.LOG_LEVEL || 'info',
      maxsize: 20 * 1024 * 1024, // 20MB
      maxFiles: 5,
    }),
    // Error file transport
    new winston.transports.File({
      dirname: 'logs',
      filename: 'error.log',
      level: 'error',
      maxsize: 20 * 1024 * 1024,
      maxFiles: 5,
    }),
  ],
});

export { logger };

