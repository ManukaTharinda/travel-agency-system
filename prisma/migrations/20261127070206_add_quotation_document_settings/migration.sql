-- AlterTable
ALTER TABLE "AgencyDocumentSettings" ADD COLUMN     "quotationShowFooter" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "quotationShowLogo" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "quotationTemplateId" TEXT;
