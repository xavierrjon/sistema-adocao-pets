-- AlterTable
ALTER TABLE "animals" ADD COLUMN "deletedAt" TIMESTAMP(3),
ADD COLUMN "deletedById" TEXT;

-- CreateIndex
CREATE INDEX "animals_deletedAt_idx" ON "animals"("deletedAt");

-- AddForeignKey
ALTER TABLE "animals" ADD CONSTRAINT "animals_deletedById_fkey" FOREIGN KEY ("deletedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
