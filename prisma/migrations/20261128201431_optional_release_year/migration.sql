-- AlterTable
ALTER TABLE "Device" ALTER COLUMN "releaseYear" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Device_name_idx" ON "Device"("name");
