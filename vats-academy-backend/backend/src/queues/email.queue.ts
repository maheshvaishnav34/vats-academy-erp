// ============================================================
//  src/queues/email.queue.ts
//  Bull queue for async email processing.
//  TODO: Implement when Bull/BullMQ is added to dependencies.
// ============================================================

// import Bull from 'bull';
// import { env } from '../config/env';
// import { emailService } from '../services/email.service';
// import { logger } from '../utils/logger';

// export const emailQueue = new Bull('email', {
//   redis: {
//     host: env.REDIS_HOST,
//     port: env.REDIS_PORT,
//     password: env.REDIS_PASSWORD,
//   },
// });

// emailQueue.process(async (job) => {
//   await emailService.send(job.data);
// });

export {}; // Placeholder
