-- DropForeignKey
ALTER TABLE `colleges` DROP FOREIGN KEY `colleges_universityId_fkey`;

-- DropForeignKey
ALTER TABLE `courses` DROP FOREIGN KEY `courses_collegeId_fkey`;

-- DropForeignKey
ALTER TABLE `intakes` DROP FOREIGN KEY `intakes_academicSessionId_fkey`;

-- AlterTable
ALTER TABLE `academic_sessions` ADD COLUMN `code` VARCHAR(50) NOT NULL,
    ADD COLUMN `deletedAt` DATETIME(3) NULL,
    ADD COLUMN `year` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `colleges` ADD COLUMN `address` TEXT NULL,
    ADD COLUMN `code` VARCHAR(50) NOT NULL,
    ADD COLUMN `collegeType` VARCHAR(50) NOT NULL DEFAULT 'affiliated',
    ADD COLUMN `country` VARCHAR(100) NOT NULL DEFAULT 'India',
    ADD COLUMN `deletedAt` DATETIME(3) NULL,
    ADD COLUMN `email` VARCHAR(150) NULL,
    ADD COLUMN `phone` VARCHAR(20) NULL,
    ADD COLUMN `pincode` VARCHAR(20) NULL,
    ADD COLUMN `website` VARCHAR(255) NULL,
    MODIFY `universityId` VARCHAR(100) NOT NULL;

-- AlterTable
ALTER TABLE `courses` ADD COLUMN `category` VARCHAR(100) NULL,
    ADD COLUMN `deletedAt` DATETIME(3) NULL,
    ADD COLUMN `description` TEXT NULL,
    ADD COLUMN `eligibilityCriteria` TEXT NULL,
    ADD COLUMN `level` VARCHAR(50) NOT NULL DEFAULT 'undergraduate',
    ADD COLUMN `totalSemesters` INTEGER NULL,
    MODIFY `code` VARCHAR(50) NOT NULL,
    MODIFY `collegeId` VARCHAR(100) NULL,
    MODIFY `duration` INTEGER NULL DEFAULT 3,
    MODIFY `durationUnit` VARCHAR(20) NULL DEFAULT 'years';

-- AlterTable
ALTER TABLE `intakes` ADD COLUMN `admissionEndDate` DATE NULL,
    ADD COLUMN `admissionStartDate` DATE NULL,
    ADD COLUMN `code` VARCHAR(50) NULL,
    ADD COLUMN `collegeCourseId` VARCHAR(100) NULL,
    ADD COLUMN `courseId` VARCHAR(100) NULL,
    ADD COLUMN `deletedAt` DATETIME(3) NULL,
    ADD COLUMN `status` VARCHAR(50) NOT NULL DEFAULT 'upcoming',
    ADD COLUMN `universityCourseId` VARCHAR(100) NULL,
    MODIFY `academicSessionId` VARCHAR(100) NOT NULL;

-- AlterTable
ALTER TABLE `universities` ADD COLUMN `accreditation` JSON NULL,
    ADD COLUMN `address` TEXT NULL,
    ADD COLUMN `affiliationDetails` TEXT NULL,
    ADD COLUMN `city` VARCHAR(100) NULL,
    ADD COLUMN `deletedAt` DATETIME(3) NULL,
    ADD COLUMN `email` VARCHAR(150) NULL,
    ADD COLUMN `phone` VARCHAR(20) NULL,
    ADD COLUMN `pincode` VARCHAR(20) NULL,
    ADD COLUMN `state` VARCHAR(100) NULL,
    ADD COLUMN `type` VARCHAR(50) NOT NULL DEFAULT 'private',
    MODIFY `code` VARCHAR(50) NOT NULL,
    MODIFY `country` VARCHAR(100) NOT NULL DEFAULT 'India';

-- CreateTable
CREATE TABLE `university_courses` (
    `id` VARCHAR(191) NOT NULL,
    `universityId` VARCHAR(100) NOT NULL,
    `courseId` VARCHAR(100) NOT NULL,
    `fees` DECIMAL(10, 2) NOT NULL,
    `duration` INTEGER NULL,
    `durationUnit` VARCHAR(20) NULL,
    `eligibilityCriteria` TEXT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `university_courses_universityId_idx`(`universityId`),
    INDEX `university_courses_courseId_idx`(`courseId`),
    INDEX `university_courses_isActive_idx`(`isActive`),
    UNIQUE INDEX `university_courses_universityId_courseId_key`(`universityId`, `courseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `college_courses` (
    `id` VARCHAR(191) NOT NULL,
    `collegeId` VARCHAR(100) NOT NULL,
    `courseId` VARCHAR(100) NOT NULL,
    `fees` DECIMAL(10, 2) NOT NULL,
    `duration` INTEGER NULL,
    `durationUnit` VARCHAR(20) NULL,
    `eligibilityCriteria` TEXT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `college_courses_collegeId_idx`(`collegeId`),
    INDEX `college_courses_courseId_idx`(`courseId`),
    INDEX `college_courses_isActive_idx`(`isActive`),
    UNIQUE INDEX `college_courses_collegeId_courseId_key`(`collegeId`, `courseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `academic_sessions_code_key` ON `academic_sessions`(`code`);

-- CreateIndex
CREATE INDEX `academic_sessions_code_idx` ON `academic_sessions`(`code`);

-- CreateIndex
CREATE INDEX `academic_sessions_year_idx` ON `academic_sessions`(`year`);

-- CreateIndex
CREATE INDEX `academic_sessions_isActive_idx` ON `academic_sessions`(`isActive`);

-- CreateIndex
CREATE INDEX `academic_sessions_deletedAt_idx` ON `academic_sessions`(`deletedAt`);

-- CreateIndex
CREATE UNIQUE INDEX `colleges_code_key` ON `colleges`(`code`);

-- CreateIndex
CREATE INDEX `colleges_code_idx` ON `colleges`(`code`);

-- CreateIndex
CREATE INDEX `colleges_isActive_idx` ON `colleges`(`isActive`);

-- CreateIndex
CREATE INDEX `colleges_deletedAt_idx` ON `colleges`(`deletedAt`);

-- CreateIndex
CREATE UNIQUE INDEX `courses_code_key` ON `courses`(`code`);

-- CreateIndex
CREATE INDEX `courses_code_idx` ON `courses`(`code`);

-- CreateIndex
CREATE INDEX `courses_level_idx` ON `courses`(`level`);

-- CreateIndex
CREATE INDEX `courses_category_idx` ON `courses`(`category`);

-- CreateIndex
CREATE INDEX `courses_isActive_idx` ON `courses`(`isActive`);

-- CreateIndex
CREATE INDEX `courses_deletedAt_idx` ON `courses`(`deletedAt`);

-- CreateIndex
CREATE INDEX `intakes_courseId_idx` ON `intakes`(`courseId`);

-- CreateIndex
CREATE INDEX `intakes_status_idx` ON `intakes`(`status`);

-- CreateIndex
CREATE INDEX `intakes_isActive_idx` ON `intakes`(`isActive`);

-- CreateIndex
CREATE INDEX `intakes_deletedAt_idx` ON `intakes`(`deletedAt`);

-- CreateIndex
CREATE INDEX `universities_code_idx` ON `universities`(`code`);

-- CreateIndex
CREATE INDEX `universities_type_idx` ON `universities`(`type`);

-- CreateIndex
CREATE INDEX `universities_isActive_idx` ON `universities`(`isActive`);

-- CreateIndex
CREATE INDEX `universities_deletedAt_idx` ON `universities`(`deletedAt`);

-- AddForeignKey
ALTER TABLE `colleges` ADD CONSTRAINT `colleges_universityId_fkey` FOREIGN KEY (`universityId`) REFERENCES `universities`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `courses` ADD CONSTRAINT `courses_collegeId_fkey` FOREIGN KEY (`collegeId`) REFERENCES `colleges`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `university_courses` ADD CONSTRAINT `university_courses_universityId_fkey` FOREIGN KEY (`universityId`) REFERENCES `universities`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `university_courses` ADD CONSTRAINT `university_courses_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `courses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `college_courses` ADD CONSTRAINT `college_courses_collegeId_fkey` FOREIGN KEY (`collegeId`) REFERENCES `colleges`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `college_courses` ADD CONSTRAINT `college_courses_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `courses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `intakes` ADD CONSTRAINT `intakes_academicSessionId_fkey` FOREIGN KEY (`academicSessionId`) REFERENCES `academic_sessions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `intakes` ADD CONSTRAINT `intakes_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `courses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `intakes` ADD CONSTRAINT `intakes_universityCourseId_fkey` FOREIGN KEY (`universityCourseId`) REFERENCES `university_courses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `intakes` ADD CONSTRAINT `intakes_collegeCourseId_fkey` FOREIGN KEY (`collegeCourseId`) REFERENCES `college_courses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- RedefineIndex
CREATE INDEX `colleges_universityId_idx` ON `colleges`(`universityId`);
DROP INDEX `colleges_universityId_fkey` ON `colleges`;

-- RedefineIndex
CREATE INDEX `intakes_academicSessionId_idx` ON `intakes`(`academicSessionId`);
DROP INDEX `intakes_academicSessionId_fkey` ON `intakes`;
