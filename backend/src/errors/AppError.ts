export class AppError extends Error {
  readonly statusCode: number;
  readonly isOperational = true;

  constructor(input: { message: string; statusCode: number }) {
    super(input.message);
    this.name = 'AppError';
    this.statusCode = input.statusCode;
  }
}
