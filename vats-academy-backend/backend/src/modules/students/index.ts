// ============================================================
//  src/modules/students/index.ts
//  Public barrel export for Student Management module.
// ============================================================

export { studentsRouter } from './students.routes';
export { studentsController } from './students.controller';
export { studentsService, StudentsService } from './students.service';
export { studentsRepository, StudentsRepository } from './students.repository';
export * from './students.types';
export * from './students.validation';
