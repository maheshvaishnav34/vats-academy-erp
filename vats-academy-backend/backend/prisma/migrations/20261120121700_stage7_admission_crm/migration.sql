-- Drop existing foreign keys
ALTER TABLE `admissions` DROP FOREIGN KEY `admissions_courseId_fkey`;
ALTER TABLE `admissions` DROP FOREIGN KEY `admissions_studentId_fkey`;
ALTER TABLE `leads` DROP FOREIGN KEY `leads_branchId_fkey`;

-- AlterTable admissions
ALTER TABLE `admissions` 
    DROP COLUMN `appliedAt`,
    DROP COLUMN `enrolledAt`,
    ADD COLUMN `applicationNo` VARCHAR(50) NOT NULL,
    ADD COLUMN `leadId` VARCHAR(100) NULL,
    ADD COLUMN `branchId` VARCHAR(100) NOT NULL,
    ADD COLUMN `universityId` VARCHAR(100) NULL,
    ADD COLUMN `collegeId` VARCHAR(100) NULL,
    ADD COLUMN `academicSessionId` VARCHAR(100) NULL,
    ADD COLUMN `intakeId` VARCHAR(100) NULL,
    ADD COLUMN `firstName` VARCHAR(100) NOT NULL,
    ADD COLUMN `lastName` VARCHAR(100) NOT NULL,
    ADD COLUMN `email` VARCHAR(150) NULL,
    ADD COLUMN `phone` VARCHAR(20) NOT NULL,
    ADD COLUMN `dateOfBirth` DATE NULL,
    ADD COLUMN `gender` VARCHAR(20) NULL,
    ADD COLUMN `rejectionReason` TEXT NULL,
    ADD COLUMN `approvedById` VARCHAR(100) NULL,
    ADD COLUMN `approvedAt` DATETIME(3) NULL,
    ADD COLUMN `confirmedAt` DATETIME(3) NULL,
    ADD COLUMN `convertedAt` DATETIME(3) NULL,
    ADD COLUMN `deletedAt` DATETIME(3) NULL,
    MODIFY `admissionNo` VARCHAR(50) NULL,
    MODIFY `studentId` VARCHAR(100) NULL,
    MODIFY `courseId` VARCHAR(100) NOT NULL,
    MODIFY `status` VARCHAR(50) NOT NULL DEFAULT 'draft';

-- AlterTable leads
ALTER TABLE `leads` 
    DROP COLUMN `assignedTo`,
    ADD COLUMN `leadNo` VARCHAR(50) NOT NULL,
    ADD COLUMN `alternatePhone` VARCHAR(20) NULL,
    ADD COLUMN `dateOfBirth` DATE NULL,
    ADD COLUMN `gender` VARCHAR(20) NULL,
    ADD COLUMN `address` TEXT NULL,
    ADD COLUMN `city` VARCHAR(100) NULL,
    ADD COLUMN `state` VARCHAR(100) NULL,
    ADD COLUMN `pincode` VARCHAR(20) NULL,
    ADD COLUMN `priority` VARCHAR(20) NOT NULL DEFAULT 'medium',
    ADD COLUMN `assignedToId` VARCHAR(100) NULL,
    ADD COLUMN `assignedAt` DATETIME(3) NULL,
    ADD COLUMN `universityId` VARCHAR(100) NULL,
    ADD COLUMN `collegeId` VARCHAR(100) NULL,
    ADD COLUMN `courseId` VARCHAR(100) NULL,
    ADD COLUMN `academicSessionId` VARCHAR(100) NULL,
    ADD COLUMN `intakeId` VARCHAR(100) NULL,
    ADD COLUMN `nextFollowUpDate` DATETIME(3) NULL,
    ADD COLUMN `lastContactedAt` DATETIME(3) NULL,
    ADD COLUMN `lostReason` VARCHAR(255) NULL,
    MODIFY `source` VARCHAR(50) NOT NULL DEFAULT 'other',
    MODIFY `branchId` VARCHAR(100) NOT NULL;

-- Unique constraint on leadNo & applicationNo
ALTER TABLE `leads` ADD UNIQUE INDEX `leads_leadNo_key`(`leadNo`);
ALTER TABLE `admissions` ADD UNIQUE INDEX `admissions_applicationNo_key`(`applicationNo`);

-- Indexes on leads
CREATE INDEX `leads_assignedToId_idx` ON `leads`(`assignedToId`);
CREATE INDEX `leads_status_idx` ON `leads`(`status`);
CREATE INDEX `leads_phone_idx` ON `leads`(`phone`);
CREATE INDEX `leads_email_idx` ON `leads`(`email`);
CREATE INDEX `leads_nextFollowUpDate_idx` ON `leads`(`nextFollowUpDate`);
CREATE INDEX `leads_deletedAt_idx` ON `leads`(`deletedAt`);

-- Indexes on admissions
CREATE INDEX `admissions_branchId_idx` ON `admissions`(`branchId`);
CREATE INDEX `admissions_leadId_idx` ON `admissions`(`leadId`);
CREATE INDEX `admissions_status_idx` ON `admissions`(`status`);
CREATE INDEX `admissions_phone_idx` ON `admissions`(`phone`);
CREATE INDEX `admissions_email_idx` ON `admissions`(`email`);
CREATE INDEX `admissions_deletedAt_idx` ON `admissions`(`deletedAt`);

-- CreateTable lead_code_sequences
CREATE TABLE `lead_code_sequences` (
    `id` VARCHAR(191) NOT NULL,
    `branchId` VARCHAR(100) NOT NULL,
    `year` INTEGER NOT NULL,
    `lastSequence` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `lead_code_sequences_branchId_idx`(`branchId`),
    UNIQUE INDEX `lead_code_sequences_branchId_year_key`(`branchId`, `year`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable lead_assignments
CREATE TABLE `lead_assignments` (
    `id` VARCHAR(191) NOT NULL,
    `leadId` VARCHAR(100) NOT NULL,
    `assignedFromId` VARCHAR(100) NULL,
    `assignedToId` VARCHAR(100) NOT NULL,
    `assignedById` VARCHAR(100) NOT NULL,
    `reason` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `lead_assignments_leadId_idx`(`leadId`),
    INDEX `lead_assignments_assignedToId_idx`(`assignedToId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable lead_followups
CREATE TABLE `lead_followups` (
    `id` VARCHAR(191) NOT NULL,
    `leadId` VARCHAR(100) NOT NULL,
    `counsellorId` VARCHAR(100) NOT NULL,
    `type` VARCHAR(50) NOT NULL DEFAULT 'phone_call',
    `scheduledAt` DATETIME(3) NOT NULL,
    `completedAt` DATETIME(3) NULL,
    `status` VARCHAR(50) NOT NULL DEFAULT 'scheduled',
    `outcome` VARCHAR(100) NULL,
    `remarks` TEXT NOT NULL,
    `nextFollowUpDate` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `lead_followups_leadId_idx`(`leadId`),
    INDEX `lead_followups_counsellorId_idx`(`counsellorId`),
    INDEX `lead_followups_scheduledAt_status_idx`(`scheduledAt`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable counselling_sessions
CREATE TABLE `counselling_sessions` (
    `id` VARCHAR(191) NOT NULL,
    `leadId` VARCHAR(100) NOT NULL,
    `counsellorId` VARCHAR(100) NOT NULL,
    `sessionDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `mode` VARCHAR(50) NOT NULL DEFAULT 'in_person',
    `studentBackground` TEXT NULL,
    `careerAspirations` TEXT NULL,
    `recommendedCourses` TEXT NULL,
    `outcome` VARCHAR(100) NOT NULL DEFAULT 'neutral',
    `nextAction` VARCHAR(255) NOT NULL,
    `remarks` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `counselling_sessions_leadId_idx`(`leadId`),
    INDEX `counselling_sessions_counsellorId_idx`(`counsellorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable application_code_sequences
CREATE TABLE `application_code_sequences` (
    `id` VARCHAR(191) NOT NULL,
    `branchId` VARCHAR(100) NOT NULL,
    `year` INTEGER NOT NULL,
    `lastSequence` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `application_code_sequences_branchId_idx`(`branchId`),
    UNIQUE INDEX `application_code_sequences_branchId_year_key`(`branchId`, `year`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable application_documents
CREATE TABLE `application_documents` (
    `id` VARCHAR(191) NOT NULL,
    `admissionId` VARCHAR(100) NOT NULL,
    `name` VARCHAR(200) NOT NULL,
    `type` VARCHAR(100) NOT NULL,
    `filePath` VARCHAR(500) NOT NULL,
    `mimeType` VARCHAR(100) NOT NULL,
    `size` INTEGER NOT NULL,
    `status` VARCHAR(50) NOT NULL DEFAULT 'pending',
    `verifiedById` VARCHAR(100) NULL,
    `verifiedAt` DATETIME(3) NULL,
    `rejectionReason` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `application_documents_admissionId_idx`(`admissionId`),
    INDEX `application_documents_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKeys on leads
ALTER TABLE `leads` ADD CONSTRAINT `leads_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `leads` ADD CONSTRAINT `leads_assignedToId_fkey` FOREIGN KEY (`assignedToId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `leads` ADD CONSTRAINT `leads_universityId_fkey` FOREIGN KEY (`universityId`) REFERENCES `universities`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `leads` ADD CONSTRAINT `leads_collegeId_fkey` FOREIGN KEY (`collegeId`) REFERENCES `colleges`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `leads` ADD CONSTRAINT `leads_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `courses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `leads` ADD CONSTRAINT `leads_academicSessionId_fkey` FOREIGN KEY (`academicSessionId`) REFERENCES `academic_sessions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `leads` ADD CONSTRAINT `leads_intakeId_fkey` FOREIGN KEY (`intakeId`) REFERENCES `intakes`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKeys on lead child tables
ALTER TABLE `lead_code_sequences` ADD CONSTRAINT `lead_code_sequences_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `lead_assignments` ADD CONSTRAINT `lead_assignments_leadId_fkey` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `lead_assignments` ADD CONSTRAINT `lead_assignments_assignedFromId_fkey` FOREIGN KEY (`assignedFromId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `lead_assignments` ADD CONSTRAINT `lead_assignments_assignedToId_fkey` FOREIGN KEY (`assignedToId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `lead_assignments` ADD CONSTRAINT `lead_assignments_assignedById_fkey` FOREIGN KEY (`assignedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `lead_followups` ADD CONSTRAINT `lead_followups_leadId_fkey` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `lead_followups` ADD CONSTRAINT `lead_followups_counsellorId_fkey` FOREIGN KEY (`counsellorId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `counselling_sessions` ADD CONSTRAINT `counselling_sessions_leadId_fkey` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `counselling_sessions` ADD CONSTRAINT `counselling_sessions_counsellorId_fkey` FOREIGN KEY (`counsellorId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKeys on admissions
ALTER TABLE `admissions` ADD CONSTRAINT `admissions_leadId_fkey` FOREIGN KEY (`leadId`) REFERENCES `leads`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `admissions` ADD CONSTRAINT `admissions_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `admissions` ADD CONSTRAINT `admissions_universityId_fkey` FOREIGN KEY (`universityId`) REFERENCES `universities`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `admissions` ADD CONSTRAINT `admissions_collegeId_fkey` FOREIGN KEY (`collegeId`) REFERENCES `colleges`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `admissions` ADD CONSTRAINT `admissions_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `courses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `admissions` ADD CONSTRAINT `admissions_academicSessionId_fkey` FOREIGN KEY (`academicSessionId`) REFERENCES `academic_sessions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `admissions` ADD CONSTRAINT `admissions_intakeId_fkey` FOREIGN KEY (`intakeId`) REFERENCES `intakes`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `admissions` ADD CONSTRAINT `admissions_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `admissions` ADD CONSTRAINT `admissions_approvedById_fkey` FOREIGN KEY (`approvedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKeys on application child tables
ALTER TABLE `application_code_sequences` ADD CONSTRAINT `application_code_sequences_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `application_documents` ADD CONSTRAINT `application_documents_admissionId_fkey` FOREIGN KEY (`admissionId`) REFERENCES `admissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `application_documents` ADD CONSTRAINT `application_documents_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
