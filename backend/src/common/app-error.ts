export type AppErrorOptions = {
  code: string;
  statusCode?: number;
  details?: unknown;
};

export class AppError extends Error {
  public readonly code: string;

  public readonly statusCode: number;

  public readonly details?: unknown;

  constructor(message: string, options: AppErrorOptions) {
    super(message);
    this.code = options.code;
    this.statusCode = options.statusCode ?? 500;
    this.details = options.details;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace?.(this, this.constructor);
  }
}

