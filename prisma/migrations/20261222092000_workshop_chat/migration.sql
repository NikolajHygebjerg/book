-- AlterEnum
ALTER TYPE "ChatThread" ADD VALUE 'VAERKSTED';

-- AlterTable
ALTER TABLE "ChatMessage" ADD COLUMN "conversationUserId" TEXT;

-- CreateIndex
CREATE INDEX "ChatMessage_thread_conversationUserId_createdAt_idx" ON "ChatMessage"("thread", "conversationUserId", "createdAt");

-- AddForeignKey
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_conversationUserId_fkey" FOREIGN KEY ("conversationUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
