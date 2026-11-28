-- AlterTable
ALTER TABLE "Brand" ADD COLUMN     "centreLabel" TEXT NOT NULL DEFAULT 'Service Centre';

-- AlterTable
ALTER TABLE "PartType" ADD COLUMN     "hotspot" TEXT,
ADD COLUMN     "illustration" TEXT NOT NULL DEFAULT 'generic',
ADD COLUMN     "imageUrl" TEXT;

-- AlterTable
ALTER TABLE "Pincode" ADD COLUMN     "area" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Shop" ADD COLUMN     "isSample" BOOLEAN NOT NULL DEFAULT true;
