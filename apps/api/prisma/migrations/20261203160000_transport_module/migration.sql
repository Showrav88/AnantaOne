-- Transport module tables
CREATE TABLE "TransportSettings" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "cashOpenTime" TEXT NOT NULL DEFAULT '08:00',
    "defaultCollectionMode" TEXT NOT NULL DEFAULT 'DRIVER_KEEPS_COMMISSION',
    "allowCashVariance" BOOLEAN NOT NULL DEFAULT true,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Dhaka',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TransportSettings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransportSettings_tenantId_key" ON "TransportSettings"("tenantId");
ALTER TABLE "TransportSettings" ADD CONSTRAINT "TransportSettings_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "TransportVehicle" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "nickname" TEXT NOT NULL,
    "plateNumber" TEXT NOT NULL,
    "photoUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    CONSTRAINT "TransportVehicle_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransportVehicle_tenantId_plateNumber_key" ON "TransportVehicle"("tenantId", "plateNumber");
CREATE INDEX "TransportVehicle_tenantId_idx" ON "TransportVehicle"("tenantId");
ALTER TABLE "TransportVehicle" ADD CONSTRAINT "TransportVehicle_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "TransportVehicleDocument" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "docType" TEXT NOT NULL,
    "image1Url" TEXT,
    "image2Url" TEXT,
    "expiryDate" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TransportVehicleDocument_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransportVehicleDocument_vehicleId_docType_key" ON "TransportVehicleDocument"("vehicleId", "docType");
CREATE INDEX "TransportVehicleDocument_tenantId_idx" ON "TransportVehicleDocument"("tenantId");
ALTER TABLE "TransportVehicleDocument" ADD CONSTRAINT "TransportVehicleDocument_vehicleId_fkey"
  FOREIGN KEY ("vehicleId") REFERENCES "TransportVehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "TransportDriver" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nidNumber" TEXT,
    "drivingLicenseNumber" TEXT,
    "phone" TEXT NOT NULL,
    "emergencyContactName" TEXT,
    "emergencyPhone" TEXT,
    "settlementCadence" TEXT NOT NULL DEFAULT 'CUSTOM',
    "driverSharePercent" DECIMAL(5,2) NOT NULL DEFAULT 30,
    "photoUrl" TEXT,
    "nidImage1Url" TEXT,
    "nidImage2Url" TEXT,
    "licenseImage1Url" TEXT,
    "licenseImage2Url" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    CONSTRAINT "TransportDriver_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TransportDriver_tenantId_idx" ON "TransportDriver"("tenantId");
ALTER TABLE "TransportDriver" ADD CONSTRAINT "TransportDriver_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "VehicleDriverAssignment" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unassignedAt" TIMESTAMP(3),
    "note" TEXT,
    "createdBy" TEXT,
    CONSTRAINT "VehicleDriverAssignment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "VehicleDriverAssignment_tenantId_idx" ON "VehicleDriverAssignment"("tenantId");
CREATE INDEX "VehicleDriverAssignment_vehicleId_idx" ON "VehicleDriverAssignment"("vehicleId");
CREATE INDEX "VehicleDriverAssignment_driverId_idx" ON "VehicleDriverAssignment"("driverId");
ALTER TABLE "VehicleDriverAssignment" ADD CONSTRAINT "VehicleDriverAssignment_vehicleId_fkey"
  FOREIGN KEY ("vehicleId") REFERENCES "TransportVehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VehicleDriverAssignment" ADD CONSTRAINT "VehicleDriverAssignment_driverId_fkey"
  FOREIGN KEY ("driverId") REFERENCES "TransportDriver"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "TransportDriverSettlement" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "cadenceSnapshot" TEXT NOT NULL,
    "periodStartAt" TIMESTAMP(3) NOT NULL,
    "periodEndAt" TIMESTAMP(3) NOT NULL,
    "receivedAt" TIMESTAMP(3),
    "nextPeriodOpensAt" TIMESTAMP(3),
    "grossCollectedBdt" DECIMAL(14,2),
    "driverSharePercent" DECIMAL(5,2),
    "driverShareBdt" DECIMAL(14,2),
    "companyShareBdt" DECIMAL(14,2),
    "cashReceivedBdt" DECIMAL(14,2),
    "varianceBdt" DECIMAL(14,2),
    "varianceNote" TEXT,
    "collectionMode" TEXT NOT NULL DEFAULT 'DRIVER_KEEPS_COMMISSION',
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "cashTransactionId" TEXT,
    "voidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    CONSTRAINT "TransportDriverSettlement_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransportDriverSettlement_cashTransactionId_key" ON "TransportDriverSettlement"("cashTransactionId");
CREATE INDEX "TransportDriverSettlement_tenantId_status_idx" ON "TransportDriverSettlement"("tenantId", "status");
CREATE INDEX "TransportDriverSettlement_vehicleId_idx" ON "TransportDriverSettlement"("vehicleId");
CREATE INDEX "TransportDriverSettlement_driverId_idx" ON "TransportDriverSettlement"("driverId");
ALTER TABLE "TransportDriverSettlement" ADD CONSTRAINT "TransportDriverSettlement_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TransportDriverSettlement" ADD CONSTRAINT "TransportDriverSettlement_vehicleId_fkey"
  FOREIGN KEY ("vehicleId") REFERENCES "TransportVehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TransportDriverSettlement" ADD CONSTRAINT "TransportDriverSettlement_driverId_fkey"
  FOREIGN KEY ("driverId") REFERENCES "TransportDriver"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TransportDriverSettlement" ADD CONSTRAINT "TransportDriverSettlement_cashTransactionId_fkey"
  FOREIGN KEY ("cashTransactionId") REFERENCES "CashTransaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "TransportVehicleMaintenance" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "costName" TEXT NOT NULL,
    "amountBdt" DECIMAL(14,2) NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'POSTED',
    "cashTransactionId" TEXT,
    "voidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    CONSTRAINT "TransportVehicleMaintenance_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransportVehicleMaintenance_cashTransactionId_key" ON "TransportVehicleMaintenance"("cashTransactionId");
CREATE INDEX "TransportVehicleMaintenance_tenantId_occurredAt_idx" ON "TransportVehicleMaintenance"("tenantId", "occurredAt");
CREATE INDEX "TransportVehicleMaintenance_vehicleId_idx" ON "TransportVehicleMaintenance"("vehicleId");
ALTER TABLE "TransportVehicleMaintenance" ADD CONSTRAINT "TransportVehicleMaintenance_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TransportVehicleMaintenance" ADD CONSTRAINT "TransportVehicleMaintenance_vehicleId_fkey"
  FOREIGN KEY ("vehicleId") REFERENCES "TransportVehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TransportVehicleMaintenance" ADD CONSTRAINT "TransportVehicleMaintenance_cashTransactionId_fkey"
  FOREIGN KEY ("cashTransactionId") REFERENCES "CashTransaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "TransportWalletLink" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "cashTransactionId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "settlementId" TEXT,
    "maintenanceId" TEXT,
    "vehicleId" TEXT,
    "driverId" TEXT,
    "voidedAt" TIMESTAMP(3),
    "reversalOfLinkId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TransportWalletLink_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransportWalletLink_cashTransactionId_key" ON "TransportWalletLink"("cashTransactionId");
CREATE INDEX "TransportWalletLink_tenantId_idx" ON "TransportWalletLink"("tenantId");
ALTER TABLE "TransportWalletLink" ADD CONSTRAINT "TransportWalletLink_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TransportWalletLink" ADD CONSTRAINT "TransportWalletLink_cashTransactionId_fkey"
  FOREIGN KEY ("cashTransactionId") REFERENCES "CashTransaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TransportWalletLink" ADD CONSTRAINT "TransportWalletLink_settlementId_fkey"
  FOREIGN KEY ("settlementId") REFERENCES "TransportDriverSettlement"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TransportWalletLink" ADD CONSTRAINT "TransportWalletLink_maintenanceId_fkey"
  FOREIGN KEY ("maintenanceId") REFERENCES "TransportVehicleMaintenance"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "WalletTxnTypeLookup" ("id","code","nameEn","nameBn","direction","description","sortOrder","isActive","createdAt","updatedAt") VALUES
('wtxn_transport_in','TRANSPORT_DRIVER_IN','Transport — cash from driver','ট্রান্সপোর্ট — ড্রাইভারের ক্যাশ','credit','Driver settlement credit',45,true,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('wtxn_transport_maint','TRANSPORT_MAINTENANCE','Transport — vehicle cost','ট্রান্সপোর্ট — গাড়ি খরচ','debit','Vehicle maintenance',46,true,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('wtxn_transport_void','TRANSPORT_SETTLEMENT_VOID','Transport — void settlement','ট্রান্সপোর্ট — সেটেলমেন্ট বাতিল','debit','Void posted settlement',47,true,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('wtxn_transport_mvoid','TRANSPORT_MAINT_VOID','Transport — void maintenance','ট্রান্সপোর্ট — মেইনটেন্যান্স বাতিল','credit','Void maintenance debit',48,true,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;