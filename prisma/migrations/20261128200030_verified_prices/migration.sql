-- AlterTable
ALTER TABLE "OfficialPrice" ADD COLUMN     "sourceName" TEXT,
ADD COLUMN     "verified" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "PartPriceRef" ADD COLUMN     "verified" BOOLEAN NOT NULL DEFAULT false;
