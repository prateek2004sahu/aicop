import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { ApiError } from '../utils/apiError';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND'));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      details: err.details ?? null,
    });
    return;
  }

  const mysqlErr = err as { code?: string; sqlMessage?: string; message?: string };
  if (mysqlErr?.code === 'ER_DUP_ENTRY') {
    res.status(409).json({
      success: false,
      code: 'DUPLICATE_ENTRY',
      message: 'A record with the same unique identifier already exists.',
      details: env.nodeEnv === 'development' ? mysqlErr.sqlMessage : null,
    });
    return;
  }

  if (mysqlErr?.code === 'ER_ROW_IS_REFERENCED_2' || mysqlErr?.code === 'ER_NO_REFERENCED_ROW_2') {
    res.status(400).json({
      success: false,
      code: 'FOREIGN_KEY_CONSTRAINT',
      message: 'Operation violates a relational reference constraint.',
      details: env.nodeEnv === 'development' ? mysqlErr.sqlMessage : null,
    });
    return;
  }

  console.error('[UnhandledError]', err);
  res.status(500).json({
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: env.nodeEnv === 'development' && mysqlErr?.message ? mysqlErr.message : 'Internal server error',
  });
}
