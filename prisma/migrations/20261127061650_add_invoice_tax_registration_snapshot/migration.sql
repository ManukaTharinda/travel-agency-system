-- AlterTable
ALTER TABLE "AgencyDocumentSettings" ADD COLUMN     "letterheadFooterHeight" INTEGER NOT NULL DEFAULT 70,
ADD COLUMN     "letterheadHeaderHeight" INTEGER NOT NULL DEFAULT 120,
ADD COLUMN     "letterheadLogoPosition" TEXT NOT NULL DEFAULT 'left',
ADD COLUMN     "letterheadLogoSize" TEXT NOT NULL DEFAULT 'medium',
ADD COLUMN     "letterheadMarginBottom" INTEGER NOT NULL DEFAULT 24,
ADD COLUMN     "letterheadMarginLeft" INTEGER NOT NULL DEFAULT 24,
ADD COLUMN     "letterheadMarginRight" INTEGER NOT NULL DEFAULT 24,
ADD COLUMN     "letterheadMarginTop" INTEGER NOT NULL DEFAULT 24,
ADD COLUMN     "letterheadShowAgencyDetails" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "agencyTaxRegistrationNumber" TEXT;

-- CreateIndex
CREATE INDEX "AgencyDocumentSettings_agencyId_idx" ON "AgencyDocumentSettings"("agencyId");
