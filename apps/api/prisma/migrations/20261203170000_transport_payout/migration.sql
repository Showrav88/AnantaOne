ALTER TABLE "TransportDriverSettlement"
ADD COLUMN IF NOT EXISTS "payoutCashTransactionId" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "TransportDriverSettlement_payoutCashTransactionId_key"
ON "TransportDriverSettlement"("payoutCashTransactionId");

ALTER TABLE "TransportDriverSettlement"
ADD CONSTRAINT "TransportDriverSettlement_payoutCashTransactionId_fkey"
FOREIGN KEY ("payoutCashTransactionId") REFERENCES "CashTransaction"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "WalletTxnTypeLookup" ("id","code","nameEn","nameBn","direction","description","sortOrder","isActive","createdAt","updatedAt") VALUES
('wtxn_transport_out','TRANSPORT_DRIVER_OUT','Transport — pay driver share','ট্রান্সপোর্ট — ড্রাইভার পেমেন্ট','debit','Driver commission payout (gross mode)',49,true,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;