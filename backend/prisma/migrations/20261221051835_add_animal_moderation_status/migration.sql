-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
-- Anúncios existentes já foram publicados e são preenchidos como APPROVED.
ALTER TABLE "animals"
ADD COLUMN "moderationStatus" "ModerationStatus" NOT NULL DEFAULT 'APPROVED';

-- Novos anúncios passam a aguardar moderação por padrão.
ALTER TABLE "animals"
ALTER COLUMN "moderationStatus" SET DEFAULT 'PENDING';
