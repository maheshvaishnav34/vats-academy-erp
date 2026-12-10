-- AlterTable
ALTER TABLE `branches` ADD COLUMN `country` VARCHAR(100) NULL DEFAULT 'India',
    ADD COLUMN `managerId` VARCHAR(100) NULL,
    ADD COLUMN `pincode` VARCHAR(20) NULL;

-- CreateIndex
CREATE INDEX `branches_managerId_idx` ON `branches`(`managerId`);

-- CreateIndex
CREATE INDEX `branches_city_idx` ON `branches`(`city`);

-- CreateIndex
CREATE INDEX `branches_state_idx` ON `branches`(`state`);

-- CreateIndex
CREATE INDEX `branches_isActive_idx` ON `branches`(`isActive`);

-- AddForeignKey
ALTER TABLE `branches` ADD CONSTRAINT `branches_managerId_fkey` FOREIGN KEY (`managerId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
