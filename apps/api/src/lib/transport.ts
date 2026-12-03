import { prisma } from "../db.js";

const DOC_TYPES = [
  "BLUE_BOOK",
  "TAX_TOKEN",
  "FITNESS",
  "ROAD_PERMIT",
] as const;

export function transportDocTypes() {
  return DOC_TYPES;
}

export async function ensureTransportSettings(tenantId: string) {
  const existing = await prisma.transportSettings.findUnique({
    where: { tenantId },
  });
  if (existing) return existing;
  return prisma.transportSettings.create({
    data: { tenantId },
  });
}

export function splitCommission(gross: number, driverSharePercent: number) {
  const pct = Math.min(100, Math.max(0, driverSharePercent));
  const driverShareBdt =
    Math.round(((gross * pct) / 100) * 100) / 100;
  const companyShareBdt =
    Math.round((gross - driverShareBdt) * 100) / 100;
  return { driverShareBdt, companyShareBdt, driverSharePercent: pct };
}

/** Next calendar day at HH:mm (settings.cashOpenTime). */
export function nextPeriodOpen(after: Date, cashOpenTime: string): Date {
  const next = new Date(after);
  next.setDate(next.getDate() + 1);
  const [hStr, mStr] = cashOpenTime.split(":");
  const h = Number(hStr) || 8;
  const m = Number(mStr) || 0;
  next.setHours(h, m, 0, 0);
  return next;
}

export async function activeAssignmentForVehicle(
  tenantId: string,
  vehicleId: string,
) {
  return prisma.vehicleDriverAssignment.findFirst({
    where: {
      tenantId,
      vehicleId,
      unassignedAt: null,
    },
    include: { driver: true },
    orderBy: { assignedAt: "desc" },
  });
}

export async function openSettlementForVehicle(
  tenantId: string,
  vehicleId: string,
) {
  return prisma.transportDriverSettlement.findFirst({
    where: { tenantId, vehicleId, status: "OPEN" },
    orderBy: { periodStartAt: "desc" },
  });
}

export function serializeVehicle(v: {
  id: string;
  brand: string;
  nickname: string;
  plateNumber: string;
  photoUrl: string | null;
  isActive: boolean;
  documents?: Array<{
    docType: string;
    image1Url: string | null;
    image2Url: string | null;
    expiryDate: Date | null;
  }>;
}) {
  return {
    id: v.id,
    brand: v.brand,
    nickname: v.nickname,
    plateNumber: v.plateNumber,
    photoUrl: v.photoUrl,
    isActive: v.isActive,
    documents: v.documents?.map((d) => ({
      docType: d.docType,
      image1Url: d.image1Url,
      image2Url: d.image2Url,
      expiryDate: d.expiryDate?.toISOString() ?? null,
    })),
  };
}

export function serializeDriver(d: {
  id: string;
  name: string;
  nidNumber: string | null;
  drivingLicenseNumber: string | null;
  phone: string;
  emergencyContactName: string | null;
  emergencyPhone: string | null;
  settlementCadence: string;
  driverSharePercent: { toString(): string } | number;
  photoUrl: string | null;
  nidImage1Url: string | null;
  nidImage2Url: string | null;
  licenseImage1Url: string | null;
  licenseImage2Url: string | null;
  isActive: boolean;
}) {
  return {
    id: d.id,
    name: d.name,
    nidNumber: d.nidNumber,
    drivingLicenseNumber: d.drivingLicenseNumber,
    phone: d.phone,
    emergencyContactName: d.emergencyContactName,
    emergencyPhone: d.emergencyPhone,
    settlementCadence: d.settlementCadence,
    driverSharePercent: Number(d.driverSharePercent),
    photoUrl: d.photoUrl,
    nidImage1Url: d.nidImage1Url,
    nidImage2Url: d.nidImage2Url,
    licenseImage1Url: d.licenseImage1Url,
    licenseImage2Url: d.licenseImage2Url,
    isActive: d.isActive,
  };
}

export function serializeSettlement(s: {
  id: string;
  vehicleId: string;
  driverId: string;
  cadenceSnapshot: string;
  periodStartAt: Date;
  periodEndAt: Date;
  receivedAt: Date | null;
  nextPeriodOpensAt: Date | null;
  grossCollectedBdt: { toString(): string } | number | null;
  driverSharePercent: { toString(): string } | number | null;
  driverShareBdt: { toString(): string } | number | null;
  companyShareBdt: { toString(): string } | number | null;
  cashReceivedBdt: { toString(): string } | number | null;
  varianceBdt: { toString(): string } | number | null;
  varianceNote: string | null;
  collectionMode: string;
  note: string | null;
  status: string;
  voidedAt: Date | null;
  vehicle?: { nickname: string; plateNumber: string };
  driver?: { name: string };
}) {
  const num = (v: typeof s.grossCollectedBdt) =>
    v == null ? null : Number(v);
  return {
    id: s.id,
    vehicleId: s.vehicleId,
    driverId: s.driverId,
    vehicleLabel: s.vehicle
      ? `${s.vehicle.nickname} (${s.vehicle.plateNumber})`
      : undefined,
    driverName: s.driver?.name,
    cadenceSnapshot: s.cadenceSnapshot,
    periodStartAt: s.periodStartAt.toISOString(),
    periodEndAt: s.periodEndAt.toISOString(),
    receivedAt: s.receivedAt?.toISOString() ?? null,
    nextPeriodOpensAt: s.nextPeriodOpensAt?.toISOString() ?? null,
    grossCollectedBdt: num(s.grossCollectedBdt),
    driverSharePercent: num(s.driverSharePercent),
    driverShareBdt: num(s.driverShareBdt),
    companyShareBdt: num(s.companyShareBdt),
    cashReceivedBdt: num(s.cashReceivedBdt),
    varianceBdt: num(s.varianceBdt),
    varianceNote: s.varianceNote,
    collectionMode: s.collectionMode,
    note: s.note,
    status: s.status,
    voidedAt: s.voidedAt?.toISOString() ?? null,
  };
}