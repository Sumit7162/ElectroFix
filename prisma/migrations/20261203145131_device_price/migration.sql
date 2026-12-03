-- AlterTable
ALTER TABLE "Device" ADD COLUMN     "priceMax" INTEGER,
ADD COLUMN     "priceMin" INTEGER,
ADD COLUMN     "priceVerified" BOOLEAN NOT NULL DEFAULT false;
