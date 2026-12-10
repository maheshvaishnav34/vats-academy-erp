-- AlterTable
ALTER TABLE `student_academic_histories` ADD COLUMN `subjects` TEXT NULL;

-- AlterTable
ALTER TABLE `student_guardians` ADD COLUMN `address` TEXT NULL,
    ADD COLUMN `isPrimary` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `students` ADD COLUMN `academicSessionId` VARCHAR(100) NULL,
    ADD COLUMN `admissionBranchId` VARCHAR(100) NULL,
    ADD COLUMN `admissionDate` DATE NULL,
    ADD COLUMN `collegeId` VARCHAR(100) NULL,
    ADD COLUMN `courseId` VARCHAR(100) NULL,
    ADD COLUMN `intakeId` VARCHAR(100) NULL,
    ADD COLUMN `photoUrl` VARCHAR(500) NULL,
    ADD COLUMN `registrationDate` DATE NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `universityId` VARCHAR(100) NULL;

-- CreateTable
CREATE TABLE `student_branch_transfers` (
    `id` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(100) NOT NULL,
    `fromBranchId` VARCHAR(100) NOT NULL,
    `toBranchId` VARCHAR(100) NOT NULL,
    `reason` TEXT NOT NULL,
    `status` VARCHAR(50) NOT NULL DEFAULT 'completed',
    `transferredById` VARCHAR(100) NOT NULL,
    `transferredAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `student_branch_transfers_studentId_idx`(`studentId`),
    INDEX `student_branch_transfers_fromBranchId_idx`(`fromBranchId`),
    INDEX `student_branch_transfers_toBranchId_idx`(`toBranchId`),
    INDEX `student_branch_transfers_transferredAt_idx`(`transferredAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `student_academic_histories_studentId_level_idx` ON `student_academic_histories`(`studentId`, `level`);

-- CreateIndex
CREATE INDEX `student_guardians_studentId_relationship_idx` ON `student_guardians`(`studentId`, `relationship`);

-- CreateIndex
CREATE INDEX `student_guardians_studentId_isPrimary_idx` ON `student_guardians`(`studentId`, `isPrimary`);

-- CreateIndex
CREATE INDEX `students_admissionBranchId_idx` ON `students`(`admissionBranchId`);

-- CreateIndex
CREATE INDEX `students_universityId_idx` ON `students`(`universityId`);

-- CreateIndex
CREATE INDEX `students_courseId_idx` ON `students`(`courseId`);

-- CreateIndex
CREATE INDEX `students_academicSessionId_idx` ON `students`(`academicSessionId`);

-- CreateIndex
CREATE INDEX `students_deletedAt_idx` ON `students`(`deletedAt`);

-- AddForeignKey
ALTER TABLE `students` ADD CONSTRAINT `students_admissionBranchId_fkey` FOREIGN KEY (`admissionBranchId`) REFERENCES `branches`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `students` ADD CONSTRAINT `students_universityId_fkey` FOREIGN KEY (`universityId`) REFERENCES `universities`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `students` ADD CONSTRAINT `students_collegeId_fkey` FOREIGN KEY (`collegeId`) REFERENCES `colleges`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `students` ADD CONSTRAINT `students_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `courses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `students` ADD CONSTRAINT `students_academicSessionId_fkey` FOREIGN KEY (`academicSessionId`) REFERENCES `academic_sessions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `students` ADD CONSTRAINT `students_intakeId_fkey` FOREIGN KEY (`intakeId`) REFERENCES `intakes`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_branch_transfers` ADD CONSTRAINT `student_branch_transfers_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_branch_transfers` ADD CONSTRAINT `student_branch_transfers_fromBranchId_fkey` FOREIGN KEY (`fromBranchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_branch_transfers` ADD CONSTRAINT `student_branch_transfers_toBranchId_fkey` FOREIGN KEY (`toBranchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_branch_transfers` ADD CONSTRAINT `student_branch_transfers_transferredById_fkey` FOREIGN KEY (`transferredById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
