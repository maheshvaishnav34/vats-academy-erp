// ============================================================
//  src/utils/logger.ts
//  Winston logger with daily log rotation.
//  Levels: error > warn > info > http > debug
// ============================================================

import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';
import { env } from '../config/env';

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

/* ─── Custom log format for console ─────────────────── */
const consoleFormat = printf(({ level, message, timestamp: ts, stack }) => {
  return `${ts} [${level}]: ${stack || message}`;
});

/* ─── File transport (JSON) ──────────────────────────── */
const fileTransport = (filename: string, level: string): DailyRotateFile =>
  new DailyRotateFile({
    filename: path.join(env.LOG_DIR, `${filename}-%DATE%.log`),
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxSize: '20m',
    maxFiles: '14d',
    level,
    format: combine(timestamp(), errors({ stack: true }), json()),
  });

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  defaultMeta: { service: env.APP_NAME },
  transports: [
    /* Console — pretty in development */
    new winston.transports.Console({
      format: combine(
        colorize({ all: true }),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        errors({ stack: true }),
        consoleFormat,
      ),
      silent: env.NODE_ENV === 'test',
    }),
    ...(!isServerless
      ? [
          /* Rotating file — all levels */
          fileTransport('combined', 'http'),
          /* Rotating file — errors only */
          fileTransport('error', 'error'),
        ]
      : []),
  ],
});

/* ─── Morgan stream ──────────────────────────────────── */
export const morganStream = {
  write: (message: string): void => {
    logger.http(message.trim());
  },
};
