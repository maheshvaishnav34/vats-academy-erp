// ============================================================
//  src/modules/auth/index.ts
//  Public exports for the Authentication module.
// ============================================================

export { authRouter } from './auth.routes';
export { authController } from './auth.controller';
export { authService } from './auth.service';
export { authRepository } from './auth.repository';
export { requireAuth } from './auth.middleware';
export * from './auth.types';
export * from './auth.validation';
