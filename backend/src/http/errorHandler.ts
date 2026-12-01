import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';
import { logger } from '../utils/logger.js';
import { sendError } from '../utils/response.js';

export const notFoundHandler: RequestHandler = (_req, res) => {
  sendError({ res, status: 404, message: 'Not found' });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof AppError) {
    sendError({ res, status: err.statusCode, message: err.message });
    return;
  }
  // Malformed JSON from the body parser is a client error, not a bug.
  if (err instanceof SyntaxError) {
    sendError({ res, status: 400, message: 'Malformed JSON body' });
    return;
  }
  const detail = err instanceof Error ? (err.stack ?? err.message) : 'unknown error';
  logger.error({ message: 'Unhandled error', context: { detail } });
  sendError({ res, status: 500, message: 'Internal server error' });
};
