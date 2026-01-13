import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

interface EnvironmentConfig {
  NODE_ENV: string;
  DATABASE_URL: string;
  ENCRYPTION_KEY: string;
  JWT_SECRET: string;
  BCRYPT_SALT_ROUNDS: number;
  LICENSE_API_URL: string;
  LICENSE_API_TIMEOUT: number;
  LICENSE_GRACE_PERIOD_DAYS: number;
  APP_NAME: string;
  APP_VERSION: string;
  DEFAULT_LANGUAGE: string;
  LOG_LEVEL: string;
  LOG_RETENTION_DAYS: number;
  BACKUP_PATH: string;
  AUTO_BACKUP_ENABLED: boolean;
  BACKUP_SCHEDULE: string;
  BACKUP_RETENTION_COUNT: number;
  CACHE_ENABLED: boolean;
  CACHE_TTL: number;
  RATE_LIMIT_MAX: number;
  DEFAULT_PRINTER_NAME?: string;
  CASH_DRAWER_PORT?: string;
  NOTIFICATIONS_ENABLED: boolean;
  LOW_STOCK_ALERT_ENABLED: boolean;
  DEV_MODE: boolean;
  DEBUG: boolean;
}

function getEnv(key: string, defaultValue?: string): string {
  const value = process.env[key];
  if (value === undefined && defaultValue === undefined) {
    throw new Error(`Environment variable ${key} is required but not set`);
  }
  return value || defaultValue || '';
}

function getEnvNumber(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (value === undefined) {
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a number`);
  }
  return parsed;
}

function getEnvBoolean(key: string, defaultValue: boolean): boolean {
  const value = process.env[key];
  if (value === undefined) {
    return defaultValue;
  }
  return value.toLowerCase() === 'true';
}

export const env: EnvironmentConfig = {
  NODE_ENV: getEnv('NODE_ENV', 'development'),
  DATABASE_URL: getEnv('DATABASE_URL', 'file:./prisma/dev.db'),
  ENCRYPTION_KEY: getEnv('ENCRYPTION_KEY', 'default-encryption-key-change-in-production'),
  JWT_SECRET: getEnv('JWT_SECRET', 'default-jwt-secret-change-in-production'),
  BCRYPT_SALT_ROUNDS: getEnvNumber('BCRYPT_SALT_ROUNDS', 10),
  LICENSE_API_URL: getEnv('LICENSE_API_URL', 'https://api.example.com/activate'),
  LICENSE_API_TIMEOUT: getEnvNumber('LICENSE_API_TIMEOUT', 10000),
  LICENSE_GRACE_PERIOD_DAYS: getEnvNumber('LICENSE_GRACE_PERIOD_DAYS', 7),
  APP_NAME: getEnv('APP_NAME', 'Cashier Pro'),
  APP_VERSION: getEnv('APP_VERSION', '1.0.0'),
  DEFAULT_LANGUAGE: getEnv('DEFAULT_LANGUAGE', 'ar'),
  LOG_LEVEL: getEnv('LOG_LEVEL', 'info'),
  LOG_RETENTION_DAYS: getEnvNumber('LOG_RETENTION_DAYS', 30),
  BACKUP_PATH: getEnv('BACKUP_PATH', './backups'),
  AUTO_BACKUP_ENABLED: getEnvBoolean('AUTO_BACKUP_ENABLED', true),
  BACKUP_SCHEDULE: getEnv('BACKUP_SCHEDULE', '0 2 * * *'),
  BACKUP_RETENTION_COUNT: getEnvNumber('BACKUP_RETENTION_COUNT', 7),
  CACHE_ENABLED: getEnvBoolean('CACHE_ENABLED', true),
  CACHE_TTL: getEnvNumber('CACHE_TTL', 300),
  RATE_LIMIT_MAX: getEnvNumber('RATE_LIMIT_MAX', 25),
  DEFAULT_PRINTER_NAME: process.env.DEFAULT_PRINTER_NAME,
  CASH_DRAWER_PORT: process.env.CASH_DRAWER_PORT,
  NOTIFICATIONS_ENABLED: getEnvBoolean('NOTIFICATIONS_ENABLED', true),
  LOW_STOCK_ALERT_ENABLED: getEnvBoolean('LOW_STOCK_ALERT_ENABLED', true),
  DEV_MODE: getEnvBoolean('DEV_MODE', false),
  DEBUG: getEnvBoolean('DEBUG', false),
};

// Validate critical settings in production
if (env.NODE_ENV === 'production') {
  if (env.ENCRYPTION_KEY === 'default-encryption-key-change-in-production') {
    // eslint-disable-next-line no-console
    console.error('⚠️ CRITICAL SECURITY WARNING: Using default encryption key in production!');
    // eslint-disable-next-line no-console
    console.error('⚠️ Please set ENCRYPTION_KEY environment variable to a secure random string');
    // eslint-disable-next-line no-console
    console.error('⚠️ This is a security risk and should be changed immediately!');
  }
  if (env.JWT_SECRET === 'default-jwt-secret-change-in-production') {
    // eslint-disable-next-line no-console
    console.error('⚠️ CRITICAL SECURITY WARNING: Using default JWT secret in production!');
    // eslint-disable-next-line no-console
    console.error('⚠️ Please set JWT_SECRET environment variable to a secure random string');
    // eslint-disable-next-line no-console
    console.error('⚠️ This is a security risk and should be changed immediately!');
  }
}

export default env;


