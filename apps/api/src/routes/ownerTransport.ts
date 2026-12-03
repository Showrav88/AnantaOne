import { Router, type Response } from "express";
import { z } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import {
  requireOwnerOnly,
  requireOwnerOrManager,
} from "../middleware/companyAccess.js";
import { recordWalletTxn, serializeTxn } from "../lib/wallet.js";
import {
  activeAssignmentForVehicle,
  ensureTransportSettings,
  nextPeriodOpen,
  openSettlementForVehicle,
  serializeDriver,
  serializeSettlement,
  serializeVehicle,
  splitCommission,
  transportDocTypes,
} from "../lib/transport.js";

export const ownerTransportRouter = Router();
ownerTransportRouter.use(requireAuth, requireOwnerOrManager);
ownerTransportRouter.use((req, res, next) => {
  if (!req.auth?.tenantId) {
    res.status(403).json({ ok: false, message: "No company on this account" });
    return;
  }
  next();
});

function tid(req: { auth?: { tenantId: string | null } }) {
  return req.auth!.tenantId!;
}

function sendTransportError(res: Response, error: unknown) {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === "P2021" || error.code === "P2022")
  ) {
    res.status(503).json({
      ok: false,
      message:
        "Transport database schema is missing or outdated. Run: npm run db:migrate:deploy -w @anantaone/api",
      code: error.code,
    });
    return;
  }
  console.error("[transport]", error);
  const message =
    error instanceof Error ? error.message : "Transport request failed";
  res.status(500).json({ ok: false, message });
}

const settingsSchema = z.object({
  defaultCollectionMode: z
    .enum(["DRIVER_KEEPS_COMMISSION", "DRIVER_BRINGS_GROSS"])
    .optional(),
  cashOpenTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  allowCashVariance: z.boolean().optional(),
});

ownerTransportRouter.get("/transport/settings", async (req, res) => {
  const settings = await ensureTransportSettings(tid(req));
  res.json({ ok: true, settings });
});

ownerTransportRouter.patch(
  "/transport/settings",
  requireOwnerOnly,
  async (req, res) => {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.message });
      return;
    }
    const settings = await prisma.transportSettings.update({
      where: { tenantId: tid(req) },
      data: parsed.data,
    });
    res.json({ ok: true, settings });
  },
);

ownerTransportRouter.get("/transport/overview", async (req, res) => {
  try {
    const tenantId = tid(req);
    const settings = await ensureTransportSettings(tenantId);
    const [vehicles, drivers, openPeriod] = await Promise.all([
      prisma.transportVehicle.count({ where: { tenantId, isActive: true } }),
      prisma.transportDriver.count({ where: { tenantId, isActive: true } }),
      prisma.transportDriverSettlement.findFirst({
        where: { tenantId, status: "OPEN" },
        include: { vehicle: true, driver: true },
      }),
    ]);
    res.json({
      ok: true,
      vehicleCount: vehicles,
      driverCount: drivers,
      openPeriod: openPeriod
        ? serializeSettlement({
            ...openPeriod,
            vehicle: openPeriod.vehicle,
            driver: openPeriod.driver,
          })
        : null,
      docTypes: transportDocTypes(),
      settings: {
        defaultCollectionMode: settings.defaultCollectionMode,
        cashOpenTime: settings.cashOpenTime,
        allowCashVariance: settings.allowCashVariance,
      },
    });
  } catch (error) {
    sendTransportError(res, error);
  }
});

/* ── Vehicles ── */

ownerTransportRouter.get("/transport/vehicles", async (req, res) => {
  try {
    const tenantId = tid(req);
    const list = await prisma.transportVehicle.findMany({
      where: { tenantId },
      include: { documents: true },
      orderBy: [{ isActive: "desc" }, { nickname: "asc" }],
    });
    const withDriver = await Promise.all(
      list.map(async (v) => {
        const a = await activeAssignmentForVehicle(tenantId, v.id);
        return {
          ...serializeVehicle(v),
          currentDriver: a
            ? { id: a.driver.id, name: a.driver.name }
            : null,
        };
      }),
    );
    res.json({ ok: true, vehicles: withDriver });
  } catch (error) {
    sendTransportError(res, error);
  }
});

const vehicleSchema = z.object({
  brand: z.string().min(1).max(80),
  nickname: z.string().min(1).max(80),
  plateNumber: z.string().min(2).max(32),
  photoUrl: z.string().max(2000).nullable().optional(),
  isActive: z.boolean().optional(),
});

ownerTransportRouter.post(
  "/transport/vehicles",
  requireOwnerOnly,
  async (req, res) => {
    const parsed = vehicleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.message });
      return;
    }
    try {
      const tenantId = tid(req);
      const v = await prisma.$transaction(async (tx) => {
        const created = await tx.transportVehicle.create({
          data: {
            tenantId,
            ...parsed.data,
            photoUrl: parsed.data.photoUrl ?? null,
            createdBy: req.auth!.id,
          },
        });
        for (const docType of transportDocTypes()) {
          await tx.transportVehicleDocument.create({
            data: { tenantId, vehicleId: created.id, docType },
          });
        }
        return created;
      });
      const full = await prisma.transportVehicle.findUniqueOrThrow({
        where: { id: v.id },
        include: { documents: true },
      });
      res.status(201).json({ ok: true, vehicle: serializeVehicle(full) });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to create vehicle";
      res.status(400).json({ ok: false, message });
    }
  },
);

ownerTransportRouter.patch(
  "/transport/vehicles/:id",
  requireOwnerOnly,
  async (req, res) => {
    const parsed = vehicleSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.message });
      return;
    }
    const id = String(req.params.id);
    const existing = await prisma.transportVehicle.findFirst({
      where: { id, tenantId: tid(req) },
    });
    if (!existing) {
      res.status(404).json({ ok: false, message: "Vehicle not found" });
      return;
    }
    const v = await prisma.transportVehicle.update({
      where: { id },
      data: { ...parsed.data, updatedBy: req.auth!.id },
      include: { documents: true },
    });
    res.json({ ok: true, vehicle: serializeVehicle(v) });
  },
);

const docSchema = z.object({
  image1Url: z.string().max(2000).nullable().optional(),
  image2Url: z.string().max(2000).nullable().optional(),
  expiryDate: z.string().datetime().nullable().optional(),
});

ownerTransportRouter.patch(
  "/transport/vehicles/:id/docs/:docType",
  requireOwnerOnly,
  async (req, res) => {
    const parsed = docSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.message });
      return;
    }
    const vehicleId = String(req.params.id);
    const docType = String(req.params.docType);
    const tenantId = tid(req);
    const vehicle = await prisma.transportVehicle.findFirst({
      where: { id: vehicleId, tenantId },
    });
    if (!vehicle) {
      res.status(404).json({ ok: false, message: "Vehicle not found" });
      return;
    }
    const doc = await prisma.transportVehicleDocument.upsert({
      where: {
        vehicleId_docType: { vehicleId, docType },
      },
      create: {
        tenantId,
        vehicleId,
        docType,
        image1Url: parsed.data.image1Url ?? null,
        image2Url: parsed.data.image2Url ?? null,
        expiryDate: parsed.data.expiryDate
          ? new Date(parsed.data.expiryDate)
          : null,
      },
      update: {
        image1Url: parsed.data.image1Url ?? null,
        image2Url: parsed.data.image2Url ?? null,
        expiryDate: parsed.data.expiryDate
          ? new Date(parsed.data.expiryDate)
          : null,
      },
    });
    res.json({ ok: true, document: doc });
  },
);

/* ── Drivers ── */

ownerTransportRouter.get("/transport/drivers", async (req, res) => {
  try {
    const list = await prisma.transportDriver.findMany({
      where: { tenantId: tid(req) },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });
    res.json({ ok: true, drivers: list.map(serializeDriver) });
  } catch (error) {
    sendTransportError(res, error);
  }
});

const driverSchema = z.object({
  name: z.string().min(2).max(120),
  nidNumber: z.string().max(64).nullable().optional(),
  drivingLicenseNumber: z.string().max(64).nullable().optional(),
  phone: z.string().min(6).max(24),
  emergencyContactName: z.string().max(120).nullable().optional(),
  emergencyPhone: z.string().max(24).nullable().optional(),
  settlementCadence: z.enum(["DAILY", "WEEKLY", "CUSTOM"]).optional(),
  driverSharePercent: z.coerce.number().min(0).max(100).optional(),
  photoUrl: z.string().max(2000).nullable().optional(),
  nidImage1Url: z.string().max(2000).nullable().optional(),
  nidImage2Url: z.string().max(2000).nullable().optional(),
  licenseImage1Url: z.string().max(2000).nullable().optional(),
  licenseImage2Url: z.string().max(2000).nullable().optional(),
  isActive: z.boolean().optional(),
});

ownerTransportRouter.post(
  "/transport/drivers",
  requireOwnerOnly,
  async (req, res) => {
    const parsed = driverSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.message });
      return;
    }
    const d = await prisma.transportDriver.create({
      data: {
        tenantId: tid(req),
        ...parsed.data,
        settlementCadence: parsed.data.settlementCadence ?? "CUSTOM",
        driverSharePercent: parsed.data.driverSharePercent ?? 30,
        createdBy: req.auth!.id,
      },
    });
    res.status(201).json({ ok: true, driver: serializeDriver(d) });
  },
);

ownerTransportRouter.patch(
  "/transport/drivers/:id",
  requireOwnerOnly,
  async (req, res) => {
    const parsed = driverSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.message });
      return;
    }
    const id = String(req.params.id);
    const existing = await prisma.transportDriver.findFirst({
      where: { id, tenantId: tid(req) },
    });
    if (!existing) {
      res.status(404).json({ ok: false, message: "Driver not found" });
      return;
    }
    const d = await prisma.transportDriver.update({
      where: { id },
      data: { ...parsed.data, updatedBy: req.auth!.id },
    });
    res.json({ ok: true, driver: serializeDriver(d) });
  },
);

/* ── Assignments ── */

ownerTransportRouter.post(
  "/transport/assign",
  requireOwnerOnly,
  async (req, res) => {
    const body = z
      .object({
        vehicleId: z.string().cuid(),
        driverId: z.string().cuid(),
        note: z.string().max(300).nullable().optional(),
      })
      .safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ ok: false, message: body.error.message });
      return;
    }
    const tenantId = tid(req);
    const { vehicleId, driverId } = body.data;
    await prisma.$transaction(async (tx) => {
      await tx.vehicleDriverAssignment.updateMany({
        where: { tenantId, vehicleId, unassignedAt: null },
        data: { unassignedAt: new Date() },
      });
      await tx.vehicleDriverAssignment.updateMany({
        where: { tenantId, driverId, unassignedAt: null },
        data: { unassignedAt: new Date() },
      });
      await tx.vehicleDriverAssignment.create({
        data: {
          tenantId,
          vehicleId,
          driverId,
          note: body.data.note ?? null,
          createdBy: req.auth!.id,
        },
      });
    });
    res.json({ ok: true });
  },
);

ownerTransportRouter.post(
  "/transport/unassign",
  requireOwnerOnly,
  async (req, res) => {
    const body = z.object({ vehicleId: z.string().cuid() }).safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ ok: false, message: body.error.message });
      return;
    }
    await prisma.vehicleDriverAssignment.updateMany({
      where: {
        tenantId: tid(req),
        vehicleId: body.data.vehicleId,
        unassignedAt: null,
      },
      data: { unassignedAt: new Date() },
    });
    res.json({ ok: true });
  },
);

/* ── Settlements ── */

ownerTransportRouter.get("/transport/settlements", async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const list = await prisma.transportDriverSettlement.findMany({
    where: { tenantId: tid(req) },
    include: { vehicle: true, driver: true },
    orderBy: { periodStartAt: "desc" },
    take: limit,
  });
  res.json({
    ok: true,
    settlements: list.map((s) =>
      serializeSettlement({
        ...s,
        vehicle: s.vehicle,
        driver: s.driver,
      }),
    ),
  });
});

const openPeriodSchema = z.object({
  vehicleId: z.string().cuid(),
  periodStartAt: z.string().datetime().optional(),
  collectionMode: z
    .enum(["DRIVER_KEEPS_COMMISSION", "DRIVER_BRINGS_GROSS"])
    .optional(),
});

ownerTransportRouter.post(
  "/transport/periods/open",
  requireOwnerOrManager,
  async (req, res) => {
    const parsed = openPeriodSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.message });
      return;
    }
    const tenantId = tid(req);
    const settings = await ensureTransportSettings(tenantId);
    const vehicleId = parsed.data.vehicleId;
    const open = await openSettlementForVehicle(tenantId, vehicleId);
    if (open) {
      res.status(400).json({
        ok: false,
        message: "An open period already exists for this vehicle",
      });
      return;
    }
    const assignment = await activeAssignmentForVehicle(tenantId, vehicleId);
    if (!assignment) {
      res.status(400).json({
        ok: false,
        message: "Assign a driver to this vehicle first",
      });
      return;
    }
    const driver = assignment.driver;
    const lastPosted = await prisma.transportDriverSettlement.findFirst({
      where: { tenantId, vehicleId, status: "POSTED" },
      orderBy: { periodEndAt: "desc" },
    });
    const periodStartAt = parsed.data.periodStartAt
      ? new Date(parsed.data.periodStartAt)
      : lastPosted?.nextPeriodOpensAt
        ? new Date(lastPosted.nextPeriodOpensAt)
        : new Date();
    const periodEndAt = periodStartAt;
    const row = await prisma.transportDriverSettlement.create({
      data: {
        tenantId,
        vehicleId,
        driverId: driver.id,
        cadenceSnapshot: driver.settlementCadence,
        periodStartAt,
        periodEndAt,
        collectionMode:
          parsed.data.collectionMode ?? settings.defaultCollectionMode,
        status: "OPEN",
        createdBy: req.auth!.id,
      },
      include: { vehicle: true, driver: true },
    });
    res.status(201).json({
      ok: true,
      settlement: serializeSettlement({
        ...row,
        vehicle: row.vehicle,
        driver: row.driver,
      }),
    });
  },
);

const postSettlementSchema = z.object({
  grossCollectedBdt: z.coerce.number().positive(),
  cashReceivedBdt: z.coerce.number().positive(),
  periodEndAt: z.string().datetime().optional(),
  receivedAt: z.string().datetime().optional(),
  varianceNote: z.string().max(500).nullable().optional(),
  note: z.string().max(2000).nullable().optional(),
  collectionMode: z
    .enum(["DRIVER_KEEPS_COMMISSION", "DRIVER_BRINGS_GROSS"])
    .optional(),
});

ownerTransportRouter.post(
  "/transport/settlements/:id/post",
  requireOwnerOrManager,
  async (req, res) => {
    const parsed = postSettlementSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.message });
      return;
    }
    const id = String(req.params.id);
    const tenantId = tid(req);
    const settings = await ensureTransportSettings(tenantId);
    const existing = await prisma.transportDriverSettlement.findFirst({
      where: { id, tenantId, status: "OPEN" },
      include: { driver: true, vehicle: true },
    });
    if (!existing) {
      res.status(404).json({ ok: false, message: "Open settlement not found" });
      return;
    }
    const pct = Number(existing.driver.driverSharePercent);
    const { driverShareBdt, companyShareBdt } = splitCommission(
      parsed.data.grossCollectedBdt,
      pct,
    );
    const mode =
      parsed.data.collectionMode ??
      existing.collectionMode ??
      settings.defaultCollectionMode;
    const expectedCash =
      mode === "DRIVER_BRINGS_GROSS"
        ? parsed.data.grossCollectedBdt
        : companyShareBdt;
    const variance =
      Math.round((parsed.data.cashReceivedBdt - expectedCash) * 100) / 100;
    if (Math.abs(variance) > 0.001) {
      if (!settings.allowCashVariance) {
        res.status(400).json({
          ok: false,
          message:
            mode === "DRIVER_BRINGS_GROSS"
              ? "Cash received must match gross collected"
              : "Cash received must match company share",
        });
        return;
      }
      if (!parsed.data.varianceNote?.trim()) {
        res.status(400).json({
          ok: false,
          message: "Variance note required when cash differs from expected amount",
        });
        return;
      }
    }
    const periodEndAt = parsed.data.periodEndAt
      ? new Date(parsed.data.periodEndAt)
      : new Date();
    const receivedAt = parsed.data.receivedAt
      ? new Date(parsed.data.receivedAt)
      : new Date();
    const nextOpens = nextPeriodOpen(periodEndAt, settings.cashOpenTime);

    try {
      const result = await prisma.$transaction(async (tx) => {
        const creditAmount =
          mode === "DRIVER_BRINGS_GROSS"
            ? parsed.data.grossCollectedBdt
            : parsed.data.cashReceivedBdt;
        const wallet = await recordWalletTxn({
          tenantId,
          typeCode: "TRANSPORT_DRIVER_IN",
          amountBdt: creditAmount,
          note:
            parsed.data.note ??
            `Transport ${existing.vehicle.nickname}: gross ৳${parsed.data.grossCollectedBdt}`,
          reference: `transport:settlement:${id}`,
          occurredAt: receivedAt,
          createdBy: req.auth!.id,
          tx,
        });
        await tx.transportWalletLink.create({
          data: {
            tenantId,
            cashTransactionId: wallet.transaction.id,
            kind: "SETTLEMENT_IN",
            settlementId: id,
            vehicleId: existing.vehicleId,
            driverId: existing.driverId,
          },
        });
        let payoutTxnId: string | null = null;
        if (mode === "DRIVER_BRINGS_GROSS" && driverShareBdt > 0) {
          const payout = await recordWalletTxn({
            tenantId,
            typeCode: "TRANSPORT_DRIVER_OUT",
            amountBdt: driverShareBdt,
            note: `Driver share ${pct}% — ${existing.driver.name}`,
            reference: `transport:settlement:payout:${id}`,
            occurredAt: receivedAt,
            createdBy: req.auth!.id,
            tx,
          });
          payoutTxnId = payout.transaction.id;
          await tx.transportWalletLink.create({
            data: {
              tenantId,
              cashTransactionId: payout.transaction.id,
              kind: "SETTLEMENT_PAYOUT",
              settlementId: id,
              vehicleId: existing.vehicleId,
              driverId: existing.driverId,
            },
          });
        }
        const updated = await tx.transportDriverSettlement.update({
          where: { id },
          data: {
            status: "POSTED",
            periodEndAt,
            receivedAt,
            nextPeriodOpensAt: nextOpens,
            grossCollectedBdt: parsed.data.grossCollectedBdt,
            driverSharePercent: pct,
            driverShareBdt,
            companyShareBdt,
            cashReceivedBdt: parsed.data.cashReceivedBdt,
            varianceBdt: Math.abs(variance) > 0.001 ? variance : null,
            varianceNote: parsed.data.varianceNote ?? null,
            note: parsed.data.note ?? null,
            collectionMode: mode,
            cashTransactionId: wallet.transaction.id,
            payoutCashTransactionId: payoutTxnId,
            updatedBy: req.auth!.id,
          },
          include: { vehicle: true, driver: true },
        });
        return { updated, wallet };
      });
      res.json({
        ok: true,
        settlement: serializeSettlement({
          ...result.updated,
          vehicle: result.updated.vehicle,
          driver: result.updated.driver,
        }),
        transaction: serializeTxn(result.wallet.transaction),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Post failed";
      res.status(400).json({ ok: false, message });
    }
  },
);

ownerTransportRouter.post(
  "/transport/settlements/:id/void",
  requireOwnerOnly,
  async (req, res) => {
    const id = String(req.params.id);
    const tenantId = tid(req);
    const existing = await prisma.transportDriverSettlement.findFirst({
      where: { id, tenantId, status: "POSTED" },
    });
    if (!existing?.cashTransactionId) {
      res.status(404).json({ ok: false, message: "Posted settlement not found" });
      return;
    }
    try {
      const result = await prisma.$transaction(async (tx) => {
        const inTxn = await tx.cashTransaction.findUniqueOrThrow({
          where: { id: existing.cashTransactionId! },
        });
        const wallet = await recordWalletTxn({
          tenantId,
          typeCode: "TRANSPORT_SETTLEMENT_VOID",
          amountBdt: Number(inTxn.amountBdt),
          note: `Void transport settlement ${id}`,
          reference: `transport:void:settlement:${id}`,
          createdBy: req.auth!.id,
          tx,
        });
        const cashTxnId = existing.cashTransactionId!;
        const originalLink = await tx.transportWalletLink.findUnique({
          where: { cashTransactionId: cashTxnId },
        });
        if (originalLink) {
          await tx.transportWalletLink.update({
            where: { id: originalLink.id },
            data: { voidedAt: new Date() },
          });
        }
        await tx.transportWalletLink.create({
          data: {
            tenantId,
            cashTransactionId: wallet.transaction.id,
            kind: "REVERSAL",
            settlementId: id,
            vehicleId: existing.vehicleId,
            driverId: existing.driverId,
            reversalOfLinkId: originalLink?.id ?? null,
          },
        });
        if (existing.payoutCashTransactionId) {
          const payoutTxn = await tx.cashTransaction.findUniqueOrThrow({
            where: { id: existing.payoutCashTransactionId },
          });
          const payoutRev = await recordWalletTxn({
            tenantId,
            typeCode: "TRANSPORT_MAINT_VOID",
            amountBdt: Number(payoutTxn.amountBdt),
            note: `Void driver payout — settlement ${id}`,
            reference: `transport:void:payout:${id}`,
            createdBy: req.auth!.id,
            tx,
          });
          const payoutLink = await tx.transportWalletLink.findUnique({
            where: { cashTransactionId: existing.payoutCashTransactionId },
          });
          if (payoutLink) {
            await tx.transportWalletLink.update({
              where: { id: payoutLink.id },
              data: { voidedAt: new Date() },
            });
          }
          await tx.transportWalletLink.create({
            data: {
              tenantId,
              cashTransactionId: payoutRev.transaction.id,
              kind: "REVERSAL",
              settlementId: id,
              vehicleId: existing.vehicleId,
              driverId: existing.driverId,
              reversalOfLinkId: payoutLink?.id ?? null,
            },
          });
        }
        await tx.transportDriverSettlement.update({
          where: { id },
          data: { status: "VOID", voidedAt: new Date(), updatedBy: req.auth!.id },
        });
        return wallet;
      });
      res.json({
        ok: true,
        transaction: serializeTxn(result.transaction),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Void failed";
      res.status(400).json({ ok: false, message });
    }
  },
);

/* ── Maintenance ── */

const maintSchema = z.object({
  vehicleId: z.string().cuid(),
  costName: z.string().min(1).max(160),
  amountBdt: z.coerce.number().positive(),
  occurredAt: z.string().datetime().optional(),
  note: z.string().max(500).nullable().optional(),
});

ownerTransportRouter.get("/transport/maintenance", async (req, res) => {
  const rows = await prisma.transportVehicleMaintenance.findMany({
    where: { tenantId: tid(req) },
    include: { vehicle: true },
    orderBy: { occurredAt: "desc" },
    take: 100,
  });
  res.json({
    ok: true,
    maintenance: rows.map((r) => ({
      id: r.id,
      vehicleId: r.vehicleId,
      vehicleLabel: `${r.vehicle.nickname} (${r.vehicle.plateNumber})`,
      costName: r.costName,
      amountBdt: Number(r.amountBdt),
      occurredAt: r.occurredAt.toISOString(),
      note: r.note,
      status: r.status,
    })),
  });
});

ownerTransportRouter.post(
  "/transport/maintenance",
  requireOwnerOrManager,
  async (req, res) => {
    const parsed = maintSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.message });
      return;
    }
    const tenantId = tid(req);
    const occurredAt = parsed.data.occurredAt
      ? new Date(parsed.data.occurredAt)
      : new Date();
    try {
      const result = await prisma.$transaction(async (tx) => {
        const wallet = await recordWalletTxn({
          tenantId,
          typeCode: "TRANSPORT_MAINTENANCE",
          amountBdt: parsed.data.amountBdt,
          note: parsed.data.note ?? parsed.data.costName,
          reference: `transport:maintenance:pending`,
          occurredAt,
          createdBy: req.auth!.id,
          tx,
        });
        const row = await tx.transportVehicleMaintenance.create({
          data: {
            tenantId,
            vehicleId: parsed.data.vehicleId,
            costName: parsed.data.costName,
            amountBdt: parsed.data.amountBdt,
            occurredAt,
            note: parsed.data.note ?? null,
            cashTransactionId: wallet.transaction.id,
            createdBy: req.auth!.id,
          },
        });
        await tx.cashTransaction.update({
          where: { id: wallet.transaction.id },
          data: { reference: `transport:maintenance:${row.id}` },
        });
        await tx.transportWalletLink.create({
          data: {
            tenantId,
            cashTransactionId: wallet.transaction.id,
            kind: "MAINTENANCE",
            maintenanceId: row.id,
            vehicleId: parsed.data.vehicleId,
          },
        });
        return { row, wallet };
      });
      res.status(201).json({
        ok: true,
        maintenance: {
          id: result.row.id,
          amountBdt: Number(result.row.amountBdt),
        },
        transaction: serializeTxn(result.wallet.transaction),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed";
      res.status(400).json({ ok: false, message });
    }
  },
);

ownerTransportRouter.post(
  "/transport/maintenance/:id/void",
  requireOwnerOnly,
  async (req, res) => {
    const id = String(req.params.id);
    const tenantId = tid(req);
    const existing = await prisma.transportVehicleMaintenance.findFirst({
      where: { id, tenantId, status: "POSTED" },
    });
    if (!existing?.cashTransactionId) {
      res.status(404).json({ ok: false, message: "Maintenance not found" });
      return;
    }
    try {
      const result = await prisma.$transaction(async (tx) => {
        const wallet = await recordWalletTxn({
          tenantId,
          typeCode: "TRANSPORT_MAINT_VOID",
          amountBdt: Number(existing.amountBdt),
          note: `Void maintenance ${existing.costName}`,
          reference: `transport:void:maintenance:${id}`,
          createdBy: req.auth!.id,
          tx,
        });
        const maintCashTxnId = existing.cashTransactionId!;
        const originalLink = await tx.transportWalletLink.findUnique({
          where: { cashTransactionId: maintCashTxnId },
        });
        if (originalLink) {
          await tx.transportWalletLink.update({
            where: { id: originalLink.id },
            data: { voidedAt: new Date() },
          });
        }
        await tx.transportWalletLink.create({
          data: {
            tenantId,
            cashTransactionId: wallet.transaction.id,
            kind: "REVERSAL",
            maintenanceId: id,
            vehicleId: existing.vehicleId,
            reversalOfLinkId: originalLink?.id ?? null,
          },
        });
        await tx.transportVehicleMaintenance.update({
          where: { id },
          data: { status: "VOID", voidedAt: new Date() },
        });
        return wallet;
      });
      res.json({ ok: true, transaction: serializeTxn(result.transaction) });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Void failed";
      res.status(400).json({ ok: false, message });
    }
  },
);

/* ── Ledger ── */

ownerTransportRouter.get("/transport/ledger", async (req, res) => {
  const tenantId = tid(req);
  const limit = Math.min(Number(req.query.limit) || 100, 300);
  const links = await prisma.transportWalletLink.findMany({
    where: { tenantId, voidedAt: null },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      cashTransaction: { include: { type: true } },
      settlement: { include: { vehicle: true, driver: true } },
      maintenance: { include: { vehicle: true } },
    },
  });
  res.json({
    ok: true,
    entries: links.map((l) => ({
      id: l.id,
      kind: l.kind,
      transaction: serializeTxn(l.cashTransaction),
      vehicleId: l.vehicleId,
      driverId: l.driverId,
      settlement: l.settlement
        ? serializeSettlement({
            ...l.settlement,
            vehicle: l.settlement.vehicle,
            driver: l.settlement.driver,
          })
        : null,
      maintenance: l.maintenance
        ? {
            id: l.maintenance.id,
            status: l.maintenance.status,
            costName: l.maintenance.costName,
            vehicleLabel: l.maintenance.vehicle
              ? `${l.maintenance.vehicle.nickname}`
              : null,
          }
        : null,
      settlementId: l.settlementId,
      maintenanceId: l.maintenanceId,
    })),
    settlements: await prisma.transportDriverSettlement.findMany({
      where: { tenantId, status: "POSTED" },
      include: { vehicle: true, driver: true },
      orderBy: { receivedAt: "desc" },
      take: 50,
    }).then((rows) =>
      rows.map((s) =>
        serializeSettlement({
          ...s,
          vehicle: s.vehicle,
          driver: s.driver,
        }),
      ),
    ),
  });
});