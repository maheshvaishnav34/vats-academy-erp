-- DropForeignKey
ALTER TABLE `documents` DROP FOREIGN KEY `documents_studentId_fkey`;

-- DropForeignKey
ALTER TABLE `students` DROP FOREIGN KEY `students_branchId_fkey`;

-- AlterTable
ALTER TABLE `documents` ADD COLUMN `rejectionReason` TEXT NULL,
    ADD COLUMN `verifiedAt` DATETIME(3) NULL,
    ADD COLUMN `verifiedById` VARCHAR(100) NULL,
    MODIFY `studentId` VARCHAR(100) NOT NULL;

-- AlterTable
ALTER TABLE `students` ADD COLUMN `alternatePhone` VARCHAR(20) NULL,
    ADD COLUMN `bloodGroup` VARCHAR(10) NULL,
    ADD COLUMN `category` VARCHAR(50) NULL,
    ADD COLUMN `status` VARCHAR(50) NOT NULL DEFAULT 'registered',
    ADD COLUMN `userId` VARCHAR(100) NULL,
    MODIFY `branchId` VARCHAR(100) NOT NULL;

-- CreateTable
CREATE TABLE `student_code_sequences` (
    `id` VARCHAR(191) NOT NULL,
    `branchId` VARCHAR(100) NOT NULL,
    `year` INTEGER NOT NULL,
    `lastSequence` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `student_code_sequences_branchId_idx`(`branchId`),
    UNIQUE INDEX `student_code_sequences_branchId_year_key`(`branchId`, `year`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `student_addresses` (
    `id` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(100) NOT NULL,
    `type` VARCHAR(50) NOT NULL,
    `addressLine1` VARCHAR(255) NOT NULL,
    `addressLine2` VARCHAR(255) NULL,
    `city` VARCHAR(100) NOT NULL,
    `state` VARCHAR(100) NOT NULL,
    `country` VARCHAR(100) NOT NULL DEFAULT 'India',
    `pincode` VARCHAR(20) NOT NULL,
    `isPrimary` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `student_addresses_studentId_idx`(`studentId`),
    INDEX `student_addresses_studentId_type_isPrimary_idx`(`studentId`, `type`, `isPrimary`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `student_guardians` (
    `id` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(100) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `relationship` VARCHAR(50) NOT NULL,
    `phone` VARCHAR(20) NOT NULL,
    `alternatePhone` VARCHAR(20) NULL,
    `email` VARCHAR(150) NULL,
    `occupation` VARCHAR(100) NULL,
    `annualIncome` VARCHAR(50) NULL,
    `isEmergencyContact` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `student_guardians_studentId_idx`(`studentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `student_academic_histories` (
    `id` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(100) NOT NULL,
    `level` VARCHAR(50) NOT NULL,
    `institution` VARCHAR(200) NOT NULL,
    `boardOrUniversity` VARCHAR(150) NOT NULL,
    `streamOrMajor` VARCHAR(100) NULL,
    `yearOfPassing` INTEGER NOT NULL,
    `percentageOrCgpa` VARCHAR(20) NOT NULL,
    `rollNumber` VARCHAR(50) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `student_academic_histories_studentId_idx`(`studentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `student_notes` (
    `id` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(100) NOT NULL,
    `authorId` VARCHAR(100) NOT NULL,
    `title` VARCHAR(150) NULL,
    `content` TEXT NOT NULL,
    `category` VARCHAR(50) NOT NULL DEFAULT 'general',
    `isPrivate` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `student_notes_studentId_idx`(`studentId`),
    INDEX `student_notes_authorId_idx`(`authorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `documents_status_idx` ON `documents`(`status`);

-- CreateIndex
CREATE UNIQUE INDEX `students_userId_key` ON `students`(`userId`);

-- CreateIndex
CREATE INDEX `students_status_idx` ON `students`(`status`);

-- CreateIndex
CREATE INDEX `students_phone_idx` ON `students`(`phone`);

-- CreateIndex
CREATE INDEX `students_email_idx` ON `students`(`email`);

-- CreateIndex
CREATE INDEX `students_isActive_idx` ON `students`(`isActive`);

-- AddForeignKey
ALTER TABLE `students` ADD CONSTRAINT `students_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `students` ADD CONSTRAINT `students_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_code_sequences` ADD CONSTRAINT `student_code_sequences_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `branches`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_addresses` ADD CONSTRAINT `student_addresses_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_guardians` ADD CONSTRAINT `student_guardians_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_academic_histories` ADD CONSTRAINT `student_academic_histories_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_notes` ADD CONSTRAINT `student_notes_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `student_notes` ADD CONSTRAINT `student_notes_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- RedefineIndex
CREATE INDEX `documents_studentId_idx` ON `documents`(`studentId`);
DROP INDEX `documents_studentId_fkey` ON `documents`;

-- RedefineIndex
CREATE INDEX `students_branchId_idx` ON `students`(`branchId`);
DROP INDEX `students_branchId_fkey` ON `students`;
