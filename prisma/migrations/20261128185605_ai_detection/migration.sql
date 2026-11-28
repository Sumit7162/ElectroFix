-- CreateEnum
CREATE TYPE "DetectionStatus" AS ENUM ('CONFIRMED', 'AUTO', 'LOW_CONFIDENCE', 'FAILED');

-- CreateTable
CREATE TABLE "AiDetection" (
    "id" TEXT NOT NULL,
    "imageHash" TEXT NOT NULL,
    "photoUrl" TEXT,
    "userText" TEXT,
    "deviceSlug" TEXT,
    "deviceLabel" TEXT,
    "partSlug" TEXT,
    "deviceConfidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "partConfidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "confirmedDevice" TEXT,
    "confirmedPart" TEXT,
    "status" "DetectionStatus" NOT NULL DEFAULT 'LOW_CONFIDENCE',
    "model" TEXT,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "rawJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiDetection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AiDetection_imageHash_idx" ON "AiDetection"("imageHash");

-- CreateIndex
CREATE INDEX "AiDetection_createdAt_idx" ON "AiDetection"("createdAt");
