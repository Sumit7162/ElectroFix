-- CreateEnum
CREATE TYPE "DeviceCategory" AS ENUM ('PHONE', 'LAPTOP', 'TABLET', 'WATCH', 'EARBUDS', 'OTHER');

-- CreateEnum
CREATE TYPE "RepairRisk" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "PartGrade" AS ENUM ('ORIGINAL', 'OEM', 'COMPATIBLE', 'REFURBISHED', 'USED');

-- CreateEnum
CREATE TYPE "Urgency" AS ENUM ('SAME_DAY', 'FEW_DAYS', 'FLEXIBLE');

-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('OPEN', 'QUOTED', 'ACCEPTED', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "QuoteStatus" AS ENUM ('SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED');

-- CreateTable
CREATE TABLE "Brand" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Device" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "modelNumber" TEXT,
    "slug" TEXT NOT NULL,
    "category" "DeviceCategory" NOT NULL,
    "releaseYear" INTEGER NOT NULL,
    "resaleValue" INTEGER,

    CONSTRAINT "Device_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "DeviceCategory" NOT NULL,
    "diyFriendly" BOOLEAN NOT NULL DEFAULT false,
    "boardPaired" BOOLEAN NOT NULL DEFAULT false,
    "risk" "RepairRisk" NOT NULL DEFAULT 'LOW',
    "sortOrder" INTEGER NOT NULL DEFAULT 100,

    CONSTRAINT "PartType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartPriceRef" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "partTypeId" TEXT NOT NULL,
    "grade" "PartGrade" NOT NULL,
    "minPrice" INTEGER NOT NULL,
    "maxPrice" INTEGER NOT NULL,
    "sourceName" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "asOf" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PartPriceRef_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LabourRate" (
    "id" TEXT NOT NULL,
    "partTypeId" TEXT NOT NULL,
    "category" "DeviceCategory" NOT NULL,
    "minPrice" INTEGER NOT NULL,
    "maxPrice" INTEGER NOT NULL,

    CONSTRAINT "LabourRate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OfficialPrice" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "partTypeId" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "turnaroundDays" INTEGER NOT NULL DEFAULT 3,
    "sourceUrl" TEXT,
    "asOf" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OfficialPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pincode" (
    "code" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "Pincode_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "Shop" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ownerName" TEXT,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ratingCount" INTEGER NOT NULL DEFAULT 0,
    "specialties" TEXT[],
    "serviceRadiusKm" INTEGER NOT NULL DEFAULT 10,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Shop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceCenter" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "phone" TEXT,
    "authorized" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "ServiceCenter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RepairRequest" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "partTypeId" TEXT NOT NULL,
    "description" TEXT,
    "photoUrl" TEXT,
    "customerName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "inWarranty" BOOLEAN NOT NULL DEFAULT false,
    "urgency" "Urgency" NOT NULL DEFAULT 'FEW_DAYS',
    "status" "RequestStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RepairRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Quote" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "partPrice" INTEGER NOT NULL,
    "labourPrice" INTEGER NOT NULL,
    "totalPrice" INTEGER NOT NULL,
    "partGrade" "PartGrade" NOT NULL DEFAULT 'COMPATIBLE',
    "warrantyMonths" INTEGER NOT NULL DEFAULT 3,
    "turnaroundHours" INTEGER NOT NULL DEFAULT 24,
    "note" TEXT,
    "status" "QuoteStatus" NOT NULL DEFAULT 'SENT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Quote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Rating" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "stars" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Rating_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Brand_name_key" ON "Brand"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_slug_key" ON "Brand"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Device_slug_key" ON "Device"("slug");

-- CreateIndex
CREATE INDEX "Device_category_idx" ON "Device"("category");

-- CreateIndex
CREATE UNIQUE INDEX "Device_brandId_name_key" ON "Device"("brandId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "PartType_name_key" ON "PartType"("name");

-- CreateIndex
CREATE UNIQUE INDEX "PartType_slug_key" ON "PartType"("slug");

-- CreateIndex
CREATE INDEX "PartType_category_idx" ON "PartType"("category");

-- CreateIndex
CREATE INDEX "PartPriceRef_deviceId_idx" ON "PartPriceRef"("deviceId");

-- CreateIndex
CREATE UNIQUE INDEX "PartPriceRef_deviceId_partTypeId_grade_key" ON "PartPriceRef"("deviceId", "partTypeId", "grade");

-- CreateIndex
CREATE UNIQUE INDEX "LabourRate_partTypeId_category_key" ON "LabourRate"("partTypeId", "category");

-- CreateIndex
CREATE UNIQUE INDEX "OfficialPrice_deviceId_partTypeId_key" ON "OfficialPrice"("deviceId", "partTypeId");

-- CreateIndex
CREATE INDEX "Pincode_city_idx" ON "Pincode"("city");

-- CreateIndex
CREATE INDEX "Shop_city_idx" ON "Shop"("city");

-- CreateIndex
CREATE INDEX "Shop_pincode_idx" ON "Shop"("pincode");

-- CreateIndex
CREATE INDEX "ServiceCenter_city_idx" ON "ServiceCenter"("city");

-- CreateIndex
CREATE INDEX "ServiceCenter_brandId_idx" ON "ServiceCenter"("brandId");

-- CreateIndex
CREATE UNIQUE INDEX "RepairRequest_publicId_key" ON "RepairRequest"("publicId");

-- CreateIndex
CREATE INDEX "RepairRequest_city_status_idx" ON "RepairRequest"("city", "status");

-- CreateIndex
CREATE INDEX "Quote_requestId_idx" ON "Quote"("requestId");

-- CreateIndex
CREATE UNIQUE INDEX "Quote_requestId_shopId_key" ON "Quote"("requestId", "shopId");

-- CreateIndex
CREATE UNIQUE INDEX "Rating_requestId_shopId_key" ON "Rating"("requestId", "shopId");

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartPriceRef" ADD CONSTRAINT "PartPriceRef_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartPriceRef" ADD CONSTRAINT "PartPriceRef_partTypeId_fkey" FOREIGN KEY ("partTypeId") REFERENCES "PartType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabourRate" ADD CONSTRAINT "LabourRate_partTypeId_fkey" FOREIGN KEY ("partTypeId") REFERENCES "PartType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OfficialPrice" ADD CONSTRAINT "OfficialPrice_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OfficialPrice" ADD CONSTRAINT "OfficialPrice_partTypeId_fkey" FOREIGN KEY ("partTypeId") REFERENCES "PartType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceCenter" ADD CONSTRAINT "ServiceCenter_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RepairRequest" ADD CONSTRAINT "RepairRequest_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RepairRequest" ADD CONSTRAINT "RepairRequest_partTypeId_fkey" FOREIGN KEY ("partTypeId") REFERENCES "PartType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "RepairRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Rating" ADD CONSTRAINT "Rating_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Rating" ADD CONSTRAINT "Rating_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "RepairRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
