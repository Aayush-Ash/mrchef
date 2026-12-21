/** An error that maps to an HTTP status and a message that is safe to show the user. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const badRequest = (msg: string, details?: unknown) => new AppError(400, msg, details);
export const unauthorized = (msg = 'Please sign in again.') => new AppError(401, msg);
export const forbidden = (msg = 'You do not have access to this.') => new AppError(403, msg);
export const notFound = (msg = 'Not found.') => new AppError(404, msg);
export const unprocessable = (msg: string, details?: unknown) => new AppError(422, msg, details);
export const tooMany = (msg: string, retryAfterSec: number) => new AppError(429, msg, { retryAfterSec });
export const unavailable = (msg: string) => new AppError(503, msg);

/** A provider call failed. `retryable` errors may go to the configured fallback provider. */
export class ProviderError extends Error {
  constructor(
    public readonly provider: string,
    message: string,
    public readonly status: number | null,
    public readonly retryable: boolean,
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}
