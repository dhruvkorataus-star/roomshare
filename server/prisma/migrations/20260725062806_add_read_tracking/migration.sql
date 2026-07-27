-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN     "ownerLastReadAt" TIMESTAMP(3),
ADD COLUMN     "seekerLastReadAt" TIMESTAMP(3);
