-- AlterTable
ALTER TABLE `Announcement`
    ADD COLUMN `isArchived` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `archivedAt` DATETIME(3) NULL,
    ADD COLUMN `archivedById` VARCHAR(191) NULL,
    ADD INDEX `Announcement_isArchived_idx`(`isArchived`);

-- AddForeignKey
ALTER TABLE `Announcement` ADD CONSTRAINT `Announcement_archivedById_fkey`
    FOREIGN KEY (`archivedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
