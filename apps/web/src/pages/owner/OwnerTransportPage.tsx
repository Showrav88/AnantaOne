import { useEffect, useMemo, useState, type FormEvent } from "react";
import { getMessages, type LocaleCode } from "@anantaone/i18n";
import {
  confirmDetails,
  useConfirmAction,
} from "../../components/ConfirmActionDialog";
import {
  api,
  type TransportDriver,
  type TransportSettlement,
  type TransportVehicle,
} from "../../lib/api";
import { getStoredUser } from "../../lib/session";
import { uploadTenantMedia } from "../../lib/tenantUpload";

type Props = { locale: LocaleCode };

type Tab = "cash" | "vehicles" | "drivers" | "maintenance" | "ledger";

function formatDhakaNow() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(new Date());
}

const DOC_LABEL_KEYS: Record<string, keyof ReturnType<typeof getMessages>["owner"]> = {
  BLUE_BOOK: "transportDocBlueBook",
  TAX_TOKEN: "transportDocTax",
  FITNESS: "transportDocFitness",
  ROAD_PERMIT: "transportDocPermit",
};

export function OwnerTransportPage({ locale }: Props) {
  const t = getMessages(locale);
  const { confirm } = useConfirmAction();
  const user = getStoredUser();
  const isOwner = user?.role.code === "OWNER";
  const [tab, setTab] = useState<Tab>("cash");
  const [nowLabel, setNowLabel] = useState(formatDhakaNow());
  const [vehicles, setVehicles] = useState<TransportVehicle[]>([]);
  const [drivers, setDrivers] = useState<TransportDriver[]>([]);
  const [openPeriod, setOpenPeriod] = useState<TransportSettlement | null>(null);
  const [ledger, setLedger] = useState<
    Awaited<ReturnType<typeof api.owner.transportLedger>>["entries"]
  >([]);
  const [postedSettlements, setPostedSettlements] = useState<
    TransportSettlement[]
  >([]);
  const [maintenance, setMaintenance] = useState<
    Array<{
      id: string;
      vehicleLabel: string;
      costName: string;
      amountBdt: number;
      status: string;
    }>
  >([]);
  const [collectionMode, setCollectionMode] = useState<
    "DRIVER_KEEPS_COMMISSION" | "DRIVER_BRINGS_GROSS"
  >("DRIVER_KEEPS_COMMISSION");
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const [vehicleForm, setVehicleForm] = useState({
    brand: "",
    nickname: "",
    plateNumber: "",
  });
  const [driverForm, setDriverForm] = useState({
    name: "",
    phone: "",
    nidNumber: "",
    drivingLicenseNumber: "",
    emergencyContactName: "",
    emergencyPhone: "",
    driverSharePercent: "30",
    settlementCadence: "CUSTOM" as "DAILY" | "WEEKLY" | "CUSTOM",
  });
  const [cashForm, setCashForm] = useState({
    vehicleId: "",
    grossCollectedBdt: "",
    cashReceivedBdt: "",
    varianceNote: "",
    note: "",
  });
  const [maintForm, setMaintForm] = useState({
    vehicleId: "",
    costName: "",
    amountBdt: "",
    note: "",
  });
  const [assign, setAssign] = useState({ vehicleId: "", driverId: "" });
  const [periodStartLocal, setPeriodStartLocal] = useState("");
  const [editDriverId, setEditDriverId] = useState<string | null>(null);
  const [editDriverForm, setEditDriverForm] = useState({
    driverSharePercent: "30",
    phone: "",
    settlementCadence: "CUSTOM" as "DAILY" | "WEEKLY" | "CUSTOM",
  });

  const activeVehicles = useMemo(
    () => vehicles.filter((v) => v.isActive),
    [vehicles],
  );

  const splitPreview = useMemo(() => {
    const gross = Number(cashForm.grossCollectedBdt);
    const driver = drivers.find(
      (d) =>
        d.id ===
        vehicles.find((v) => v.id === cashForm.vehicleId)?.currentDriver?.id,
    );
    const pct = driver?.driverSharePercent ?? 30;
    if (!Number.isFinite(gross) || gross <= 0) {
      return null;
    }
    const driverShare = Math.round(((gross * pct) / 100) * 100) / 100;
    const companyShare = Math.round((gross - driverShare) * 100) / 100;
    return { driverShare, companyShare, pct };
  }, [cashForm.grossCollectedBdt, cashForm.vehicleId, drivers, vehicles]);

  async function load() {
    const [ov, v, d] = await Promise.all([
      api.owner.transportOverview(),
      api.owner.transportVehicles(),
      api.owner.transportDrivers(),
    ]);
    setOpenPeriod(ov.openPeriod);
    setCollectionMode(
      (ov.settings.defaultCollectionMode as typeof collectionMode) ??
        "DRIVER_KEEPS_COMMISSION",
    );
    setVehicles(v.vehicles);
    setDrivers(d.drivers);
    if (!cashForm.vehicleId && v.vehicles.length === 1) {
      setCashForm((f) => ({ ...f, vehicleId: v.vehicles[0]!.id }));
      setMaintForm((f) => ({ ...f, vehicleId: v.vehicles[0]!.id }));
    }
    if (tab === "ledger" || tab === "cash") {
      const l = await api.owner.transportLedger();
      setLedger(l.entries);
      setPostedSettlements(l.settlements);
    }
    if (tab === "maintenance") {
      const m = await api.owner.transportMaintenance();
      setMaintenance(m.maintenance);
    }
  }

  useEffect(() => {
    void load().catch((e) =>
      setError(e instanceof Error ? e.message : "Load failed"),
    );
  }, [tab]);

  useEffect(() => {
    const id = window.setInterval(() => setNowLabel(formatDhakaNow()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!splitPreview) return;
    const expected =
      collectionMode === "DRIVER_BRINGS_GROSS"
        ? cashForm.grossCollectedBdt
        : String(splitPreview.companyShare);
    if (expected) {
      setCashForm((f) => ({ ...f, cashReceivedBdt: expected }));
    }
  }, [
    splitPreview?.companyShare,
    splitPreview?.pct,
    collectionMode,
    cashForm.grossCollectedBdt,
  ]);

  async function createVehicle(e: FormEvent) {
    e.preventDefault();
    const decision = await confirm({
      title: t.common.confirmCreateTitle,
      message: t.common.confirmCreateMessage,
      tone: "create",
      confirmLabel: t.common.confirmCreate,
      cancelLabel: t.common.cancel,
      details: confirmDetails(
        [
          { label: t.owner.transportFieldBrand, value: vehicleForm.brand },
          { label: t.owner.transportFieldNickname, value: vehicleForm.nickname },
          { label: t.owner.transportFieldPlate, value: vehicleForm.plateNumber },
        ],
        { skipEmpty: true },
      ),
    });
    if (!decision.ok) return;
    try {
      await api.owner.createTransportVehicle(vehicleForm);
      setVehicleForm({ brand: "", nickname: "", plateNumber: "" });
      await load();
      setOkMsg(t.common.save);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  }

  async function createDriver(e: FormEvent) {
    e.preventDefault();
    const decision = await confirm({
      title: t.common.confirmCreateTitle,
      message: t.common.confirmCreateMessage,
      tone: "create",
      confirmLabel: t.common.confirmCreate,
      cancelLabel: t.common.cancel,
      details: confirmDetails(
        [
          { label: t.owner.fieldStaffName, value: driverForm.name },
          { label: t.owner.fieldPhone, value: driverForm.phone },
          {
            label: t.owner.transportSharePercent,
            value: `${driverForm.driverSharePercent}%`,
          },
        ],
        { skipEmpty: true },
      ),
    });
    if (!decision.ok) return;
    try {
      await api.owner.createTransportDriver({
        ...driverForm,
        driverSharePercent: Number(driverForm.driverSharePercent),
      });
      setDriverForm({
        name: "",
        phone: "",
        nidNumber: "",
        drivingLicenseNumber: "",
        emergencyContactName: "",
        emergencyPhone: "",
        driverSharePercent: "30",
        settlementCadence: "CUSTOM",
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  }

  async function doAssign() {
    const v = vehicles.find((x) => x.id === assign.vehicleId);
    const d = drivers.find((x) => x.id === assign.driverId);
    const decision = await confirm({
      title: t.owner.transportAssignDriver,
      message: t.common.confirmUpdateMessage,
      tone: "update",
      confirmLabel: t.common.confirmUpdate,
      cancelLabel: t.common.cancel,
      details: confirmDetails(
        [
          { label: t.owner.transportSelectVehicle, value: v?.nickname },
          { label: t.owner.fieldStaffName, value: d?.name },
        ],
        { skipEmpty: true },
      ),
    });
    if (!decision.ok) return;
    await api.owner.transportAssign(assign);
    await load();
  }

  async function openPeriodForVehicle() {
    const vehicleId = cashForm.vehicleId;
    if (!vehicleId) return;
    const v = vehicles.find((x) => x.id === vehicleId);
    const decision = await confirm({
      title: t.owner.transportOpenPeriod,
      message: t.common.confirmCreateMessage,
      tone: "create",
      confirmLabel: t.common.confirmCreate,
      cancelLabel: t.common.cancel,
      details: confirmDetails(
        [{ label: t.owner.transportSelectVehicle, value: v?.nickname }],
        { skipEmpty: true },
      ),
    });
    if (!decision.ok) return;
    const periodStartAt = periodStartLocal
      ? new Date(periodStartLocal).toISOString()
      : undefined;
    await api.owner.transportOpenPeriod({
      vehicleId,
      periodStartAt,
      collectionMode,
    });
    setPeriodStartLocal("");
    await load();
  }

  async function postCash(e: FormEvent) {
    e.preventDefault();
    if (!openPeriod?.id || !splitPreview) return;
    const decision = await confirm({
      title: t.owner.transportClosePeriod,
      message: t.common.confirmCreateMessage,
      tone: "create",
      confirmLabel: t.common.confirmCreate,
      cancelLabel: t.common.cancel,
      details: confirmDetails(
        [
          { label: t.owner.transportGross, value: `৳${cashForm.grossCollectedBdt}` },
          {
            label: t.owner.transportDriverShare,
            value: `৳${splitPreview.driverShare} (${splitPreview.pct}%)`,
          },
          { label: t.owner.transportCompanyShare, value: `৳${splitPreview.companyShare}` },
          { label: t.owner.transportCashReceived, value: `৳${cashForm.cashReceivedBdt}` },
          { label: t.owner.transportLiveNow, value: nowLabel },
        ],
        { skipEmpty: true },
      ),
    });
    if (!decision.ok) return;
    const receivedAt = new Date().toISOString();
    await api.owner.transportPostSettlement(openPeriod.id, {
      grossCollectedBdt: Number(cashForm.grossCollectedBdt),
      cashReceivedBdt: Number(cashForm.cashReceivedBdt),
      periodEndAt: receivedAt,
      receivedAt,
      varianceNote: cashForm.varianceNote || null,
      note: cashForm.note || null,
      collectionMode,
    });
    setCashForm({
      vehicleId: cashForm.vehicleId,
      grossCollectedBdt: "",
      cashReceivedBdt: "",
      varianceNote: "",
      note: "",
    });
    setOkMsg(t.owner.transportPostedOk);
    await load();
  }

  async function postMaintenance(e: FormEvent) {
    e.preventDefault();
    const v = vehicles.find((x) => x.id === maintForm.vehicleId);
    const decision = await confirm({
      title: t.owner.transportTabMaintenance,
      message: t.common.confirmCreateMessage,
      tone: "create",
      confirmLabel: t.common.confirmCreate,
      cancelLabel: t.common.cancel,
      details: confirmDetails(
        [
          { label: t.owner.transportSelectVehicle, value: v?.nickname },
          { label: t.owner.transportCostName, value: maintForm.costName },
          { label: t.owner.fieldAmount, value: `৳${maintForm.amountBdt}` },
        ],
        { skipEmpty: true },
      ),
    });
    if (!decision.ok) return;
    await api.owner.createTransportMaintenance({
      ...maintForm,
      amountBdt: Number(maintForm.amountBdt),
    });
    setMaintForm({ ...maintForm, costName: "", amountBdt: "", note: "" });
    await load();
  }

  async function uploadDriverField(
    driverId: string,
    field:
      | "photoUrl"
      | "nidImage1Url"
      | "nidImage2Url"
      | "licenseImage1Url"
      | "licenseImage2Url",
    file: File,
  ) {
    const decision = await confirm({
      title: t.common.confirmUpdateTitle,
      message: t.common.confirmUpdateMessage,
      tone: "update",
      confirmLabel: t.common.confirmUpdate,
      cancelLabel: t.common.cancel,
      details: confirmDetails(
        [
          { label: t.owner.fieldStaffName, value: drivers.find((d) => d.id === driverId)?.name },
          { label: field, value: file.name },
        ],
        { skipEmpty: true },
      ),
    });
    if (!decision.ok) return;
    const { uploaded } = await uploadTenantMedia({
      file,
      purpose: "assets",
      publicId: `transport_driver_${driverId}_${field}`,
    });
    await api.owner.updateTransportDriver(driverId, { [field]: uploaded.url });
    await load();
  }

  async function saveDriverEdits(driver: TransportDriver) {
    const decision = await confirm({
      title: t.owner.transportEditDriver,
      message: t.common.confirmUpdateMessage,
      tone: "update",
      confirmLabel: t.common.confirmUpdate,
      cancelLabel: t.common.cancel,
      details: confirmDetails(
        [
          { label: t.owner.fieldStaffName, value: driver.name },
          {
            label: t.owner.transportSharePercent,
            value: `${editDriverForm.driverSharePercent}%`,
          },
          { label: t.owner.fieldPhone, value: editDriverForm.phone },
        ],
        { skipEmpty: true },
      ),
    });
    if (!decision.ok) return;
    await api.owner.updateTransportDriver(driver.id, {
      driverSharePercent: Number(editDriverForm.driverSharePercent),
      phone: editDriverForm.phone,
      settlementCadence: editDriverForm.settlementCadence,
    });
    setEditDriverId(null);
    await load();
  }

  async function voidSettlement(id: string) {
    const s = postedSettlements.find((x) => x.id === id);
    const decision = await confirm({
      title: t.owner.transportVoidSettlement,
      message: t.common.confirmDeleteMessage,
      tone: "danger",
      confirmLabel: t.common.confirmDelete,
      cancelLabel: t.common.cancel,
      details: confirmDetails(
        [
          { label: t.owner.transportGross, value: s?.grossCollectedBdt != null ? `৳${s.grossCollectedBdt}` : undefined },
          { label: t.owner.fieldStaffName, value: s?.driverName },
        ],
        { skipEmpty: true },
      ),
    });
    if (!decision.ok) return;
    await api.owner.transportVoidSettlement(id);
    await load();
  }

  async function voidMaintenance(id: string) {
    const row = maintenance.find((m) => m.id === id);
    const decision = await confirm({
      title: t.owner.transportVoidMaintenance,
      message: t.common.confirmDeleteMessage,
      tone: "danger",
      confirmLabel: t.common.confirmDelete,
      cancelLabel: t.common.cancel,
      details: confirmDetails(
        [
          { label: t.owner.transportCostName, value: row?.costName },
          { label: t.owner.fieldAmount, value: row ? `৳${row.amountBdt}` : undefined },
        ],
        { skipEmpty: true },
      ),
    });
    if (!decision.ok) return;
    await api.owner.transportVoidMaintenance(id);
    await load();
  }

  async function uploadVehicleDoc(
    vehicleId: string,
    docType: string,
    slot: 1 | 2,
    file: File,
  ) {
    const { uploaded } = await uploadTenantMedia({
      file,
      purpose: "assets",
      publicId: `transport_${vehicleId}_${docType}_${slot}`,
    });
    const url = uploaded.url;
  const body =
      slot === 1
        ? { image1Url: url }
        : { image2Url: url };
    await api.owner.updateTransportVehicleDoc(vehicleId, docType, body);
    await load();
  }

  return (
    <div className="owner-page">
      <header className="owner-header">
        <div>
          <p className="eyebrow">{t.owner.navTransport}</p>
          <h1>{t.owner.transportTitle}</h1>
          <p className="muted">{t.owner.transportHint}</p>
        </div>
        <p className="wallet-amount transport-live-clock" aria-live="polite">
          {t.owner.transportLiveNow}: {nowLabel}
        </p>
      </header>

      {okMsg ? <p className="ok">{okMsg}</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <div className="tab-row">
        {(
          [
            ["cash", t.owner.transportTabCash],
            ["vehicles", t.owner.transportTabVehicles],
            ["drivers", t.owner.transportTabDrivers],
            ["maintenance", t.owner.transportTabMaintenance],
            ["ledger", t.owner.transportTabLedger],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`btn ${tab === key ? "primary" : "ghost"}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "cash" ? (
        <section className="panel-card">
          <label>
            {t.owner.transportSelectVehicle}
            <select
              value={cashForm.vehicleId}
              onChange={(e) =>
                setCashForm({ ...cashForm, vehicleId: e.target.value })
              }
            >
              <option value="">—</option>
              {activeVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nickname} ({v.plateNumber})
                </option>
              ))}
            </select>
          </label>
          {openPeriod ? (
            <p className="muted">
              {openPeriod.vehicleLabel} — {openPeriod.driverName} (
              {new Date(openPeriod.periodStartAt).toLocaleString()})
            </p>
          ) : (
            <p className="muted">{t.owner.transportNoOpenPeriod}</p>
          )}
          {isOwner && !openPeriod && cashForm.vehicleId ? (
            <>
              <label>
                {t.owner.transportCollectionMode}
                <select
                  value={collectionMode}
                  onChange={(e) =>
                    setCollectionMode(
                      e.target.value as typeof collectionMode,
                    )
                  }
                >
                  <option value="DRIVER_KEEPS_COMMISSION">
                    {t.owner.transportModeKeepsCommission}
                  </option>
                  <option value="DRIVER_BRINGS_GROSS">
                    {t.owner.transportModeBringsGross}
                  </option>
                </select>
              </label>
              <label>
                {t.owner.transportPeriodStart}
                <input
                  type="datetime-local"
                  value={periodStartLocal}
                  onChange={(e) => setPeriodStartLocal(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="btn primary"
                onClick={() => void openPeriodForVehicle()}
              >
                {t.owner.transportOpenPeriod}
              </button>
            </>
          ) : null}
          {openPeriod ? (
            <p className="muted tiny">
              {t.owner.transportCollectionMode}:{" "}
              {openPeriod.collectionMode === "DRIVER_BRINGS_GROSS"
                ? t.owner.transportModeBringsGross
                : t.owner.transportModeKeepsCommission}
            </p>
          ) : null}
          {openPeriod ? (
            <form className="owner-form compact" onSubmit={(e) => void postCash(e)}>
              <label>
                {t.owner.transportGross}
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={cashForm.grossCollectedBdt}
                  onChange={(e) =>
                    setCashForm({ ...cashForm, grossCollectedBdt: e.target.value })
                  }
                />
              </label>
              {splitPreview ? (
                <div className="commission-preview">
                  <p>
                    {t.owner.transportDriverShare}: ৳
                    {splitPreview.driverShare.toLocaleString()} (
                    {splitPreview.pct}%)
                  </p>
                  <p>
                    {t.owner.transportCompanyShare}: ৳
                    {splitPreview.companyShare.toLocaleString()}
                  </p>
                </div>
              ) : null}
              <label>
                {t.owner.transportCashReceived}
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={cashForm.cashReceivedBdt}
                  onChange={(e) =>
                    setCashForm({ ...cashForm, cashReceivedBdt: e.target.value })
                  }
                />
              </label>
              <label>
                {t.owner.transportVarianceNote}
                <input
                  value={cashForm.varianceNote}
                  onChange={(e) =>
                    setCashForm({ ...cashForm, varianceNote: e.target.value })
                  }
                />
              </label>
              <label className="full">
                {t.owner.fieldNote}
                <textarea
                  value={cashForm.note}
                  onChange={(e) =>
                    setCashForm({ ...cashForm, note: e.target.value })
                  }
                />
              </label>
              <button type="submit" className="btn primary">
                {t.owner.transportClosePeriod}
              </button>
            </form>
          ) : null}
        </section>
      ) : null}

      {tab === "vehicles" && isOwner ? (
        <>
          <form className="owner-form compact" onSubmit={(e) => void createVehicle(e)}>
            <label>
              {t.owner.transportFieldBrand}
              <input
                required
                value={vehicleForm.brand}
                onChange={(e) =>
                  setVehicleForm({ ...vehicleForm, brand: e.target.value })
                }
              />
            </label>
            <label>
              {t.owner.transportFieldNickname}
              <input
                required
                value={vehicleForm.nickname}
                onChange={(e) =>
                  setVehicleForm({ ...vehicleForm, nickname: e.target.value })
                }
              />
            </label>
            <label>
              {t.owner.transportFieldPlate}
              <input
                required
                value={vehicleForm.plateNumber}
                onChange={(e) =>
                  setVehicleForm({ ...vehicleForm, plateNumber: e.target.value })
                }
              />
            </label>
            <button type="submit" className="btn primary">
              {t.common.save}
            </button>
          </form>
          {vehicles.map((v) => (
            <div key={v.id} className="panel-card">
              <h3>
                {v.nickname} — {v.plateNumber}
              </h3>
              <p className="muted">
                {v.currentDriver?.name ?? "—"} · {v.brand}
              </p>
              <label>
                {t.owner.transportAssignDriver}
                <select
                  value={assign.vehicleId === v.id ? assign.driverId : ""}
                  onChange={(e) =>
                    setAssign({ vehicleId: v.id, driverId: e.target.value })
                  }
                >
                  <option value="">—</option>
                  {drivers
                    .filter((d) => d.isActive)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                </select>
              </label>
              <button
                type="button"
                className="btn ghost compact"
                onClick={() => void doAssign()}
                disabled={assign.vehicleId !== v.id || !assign.driverId}
              >
                {t.owner.transportAssignDriver}
              </button>
              {(v.documents ?? []).map((doc) => {
                const key = DOC_LABEL_KEYS[doc.docType];
                const label = key ? t.owner[key] : doc.docType;
                return (
                  <div key={doc.docType} className="transport-doc-block">
                    <h4>{label}</h4>
                    {[1, 2].map((slot) => (
                      <label key={slot}>
                        {slot === 1
                          ? t.owner.transportImage1
                          : t.owner.transportImage2}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              void uploadVehicleDoc(
                                v.id,
                                doc.docType,
                                slot as 1 | 2,
                                f,
                              ).catch((err) =>
                                setError(
                                  err instanceof Error ? err.message : "Upload failed",
                                ),
                              );
                            }
                          }}
                        />
                        {slot === 1 && doc.image1Url ? (
                          <img src={doc.image1Url} alt="" className="thumb" />
                        ) : null}
                        {slot === 2 && doc.image2Url ? (
                          <img src={doc.image2Url} alt="" className="thumb" />
                        ) : null}
                      </label>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </>
      ) : null}

      {tab === "drivers" && isOwner ? (
        <form className="owner-form compact" onSubmit={(e) => void createDriver(e)}>
          <label>
            {t.owner.fieldStaffName}
            <input
              required
              value={driverForm.name}
              onChange={(e) =>
                setDriverForm({ ...driverForm, name: e.target.value })
              }
            />
          </label>
          <label>
            {t.owner.fieldPhone}
            <input
              required
              value={driverForm.phone}
              onChange={(e) =>
                setDriverForm({ ...driverForm, phone: e.target.value })
              }
            />
          </label>
          <label>
            {t.owner.transportFieldNid}
            <input
              value={driverForm.nidNumber}
              onChange={(e) =>
                setDriverForm({ ...driverForm, nidNumber: e.target.value })
              }
            />
          </label>
          <label>
            {t.owner.transportFieldLicense}
            <input
              value={driverForm.drivingLicenseNumber}
              onChange={(e) =>
                setDriverForm({
                  ...driverForm,
                  drivingLicenseNumber: e.target.value,
                })
              }
            />
          </label>
          <label>
            {t.owner.transportSharePercent}
            <input
              type="number"
              min={0}
              max={100}
              value={driverForm.driverSharePercent}
              onChange={(e) =>
                setDriverForm({
                  ...driverForm,
                  driverSharePercent: e.target.value,
                })
              }
            />
          </label>
          <label>
            {t.owner.transportCadence}
            <select
              value={driverForm.settlementCadence}
              onChange={(e) =>
                setDriverForm({
                  ...driverForm,
                  settlementCadence: e.target
                    .value as typeof driverForm.settlementCadence,
                })
              }
            >
              <option value="DAILY">DAILY</option>
              <option value="WEEKLY">WEEKLY</option>
              <option value="CUSTOM">CUSTOM</option>
            </select>
          </label>
          <button type="submit" className="btn primary">
            {t.common.save}
          </button>
        </form>
      ) : null}

      {tab === "drivers"
        ? drivers.map((d) => (
            <div key={d.id} className="panel-card">
              <h3>
                {d.name} — {d.driverSharePercent}%
              </h3>
              <p className="muted">
                {d.phone} · {d.settlementCadence}
              </p>
              <button
                type="button"
                className="btn ghost compact"
                onClick={() => {
                  setEditDriverId(d.id);
                  setEditDriverForm({
                    driverSharePercent: String(d.driverSharePercent),
                    phone: d.phone,
                    settlementCadence: d.settlementCadence as
                      | "DAILY"
                      | "WEEKLY"
                      | "CUSTOM",
                  });
                }}
              >
                {t.common.edit}
              </button>
              {editDriverId === d.id ? (
                <div className="owner-form compact">
                  <label>
                    {t.owner.transportSharePercent}
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={editDriverForm.driverSharePercent}
                      onChange={(e) =>
                        setEditDriverForm({
                          ...editDriverForm,
                          driverSharePercent: e.target.value,
                        })
                      }
                    />
                  </label>
                  <label>
                    {t.owner.fieldPhone}
                    <input
                      value={editDriverForm.phone}
                      onChange={(e) =>
                        setEditDriverForm({
                          ...editDriverForm,
                          phone: e.target.value,
                        })
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => void saveDriverEdits(d)}
                  >
                    {t.owner.transportEditDriver}
                  </button>
                </div>
              ) : null}
              <div className="transport-doc-block">
                <h4>{t.owner.transportDriverPhoto}</h4>
                <label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadDriverField(d.id, "photoUrl", f);
                    }}
                  />
                  {d.photoUrl ? <img src={d.photoUrl} alt="" className="thumb" /> : null}
                </label>
              </div>
              <div className="transport-doc-block">
                <h4>{t.owner.transportNidImages}</h4>
                {(["nidImage1Url", "nidImage2Url"] as const).map((field, idx) => (
                  <label key={field}>
                    {idx === 0 ? t.owner.transportImage1 : t.owner.transportImage2}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadDriverField(d.id, field, f);
                      }}
                    />
                    {d[field] ? <img src={d[field]!} alt="" className="thumb" /> : null}
                  </label>
                ))}
              </div>
              <div className="transport-doc-block">
                <h4>{t.owner.transportLicenseImages}</h4>
                {(["licenseImage1Url", "licenseImage2Url"] as const).map((field, idx) => (
                  <label key={field}>
                    {idx === 0 ? t.owner.transportImage1 : t.owner.transportImage2}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadDriverField(d.id, field, f);
                      }}
                    />
                    {d[field] ? <img src={d[field]!} alt="" className="thumb" /> : null}
                  </label>
                ))}
              </div>
            </div>
          ))
        : null}

      {tab === "maintenance" && maintenance.length > 0 ? (
        <div className="table-wrap panel-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t.owner.transportSelectVehicle}</th>
                <th>{t.owner.transportCostName}</th>
                <th>{t.owner.fieldAmount}</th>
                <th>Status</th>
                {isOwner ? <th /> : null}
              </tr>
            </thead>
            <tbody>
              {maintenance.map((m) => (
                <tr key={m.id}>
                  <td>{m.vehicleLabel}</td>
                  <td>{m.costName}</td>
                  <td>৳{m.amountBdt.toLocaleString()}</td>
                  <td>{m.status}</td>
                  {isOwner ? (
                    <td>
                      {m.status === "POSTED" ? (
                        <button
                          type="button"
                          className="btn ghost compact danger"
                          onClick={() => void voidMaintenance(m.id)}
                        >
                          {t.owner.transportVoidMaintenance}
                        </button>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === "maintenance" ? (
        <form className="owner-form compact" onSubmit={(e) => void postMaintenance(e)}>
          <label>
            {t.owner.transportSelectVehicle}
            <select
              value={maintForm.vehicleId}
              onChange={(e) =>
                setMaintForm({ ...maintForm, vehicleId: e.target.value })
              }
            >
              <option value="">—</option>
              {activeVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nickname}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.owner.transportCostName}
            <input
              required
              value={maintForm.costName}
              onChange={(e) =>
                setMaintForm({ ...maintForm, costName: e.target.value })
              }
            />
          </label>
          <label>
            {t.owner.fieldAmount}
            <input
              type="number"
              min="0"
              required
              value={maintForm.amountBdt}
              onChange={(e) =>
                setMaintForm({ ...maintForm, amountBdt: e.target.value })
              }
            />
          </label>
          <button type="submit" className="btn primary">
            {t.common.save}
          </button>
        </form>
      ) : null}

      {tab === "ledger" ? (
        <>
          <div className="table-wrap panel-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>{t.owner.fieldAmount}</th>
                  <th>Type</th>
                  {isOwner ? <th /> : null}
                </tr>
              </thead>
              <tbody>
                {ledger.map((row) => {
                  const e = row;
                  const canVoidSettlement =
                    isOwner &&
                    e.kind === "SETTLEMENT_IN" &&
                    e.settlementId &&
                    e.settlement?.status === "POSTED";
                  const canVoidMaint =
                    isOwner &&
                    e.kind === "MAINTENANCE" &&
                    e.maintenanceId &&
                    e.maintenance?.status === "POSTED";
                  return (
                    <tr key={e.id}>
                      <td>
                        {new Date(e.transaction.occurredAt).toLocaleString()}
                      </td>
                      <td>৳{e.transaction.amountBdt.toLocaleString()}</td>
                      <td>{e.kind}</td>
                      {isOwner ? (
                        <td>
                          {canVoidSettlement ? (
                            <button
                              type="button"
                              className="btn ghost compact danger"
                              onClick={() =>
                                void voidSettlement(e.settlementId!)
                              }
                            >
                              {t.owner.transportVoidSettlement}
                            </button>
                          ) : null}
                          {canVoidMaint ? (
                            <button
                              type="button"
                              className="btn ghost compact danger"
                              onClick={() =>
                                void voidMaintenance(e.maintenanceId!)
                              }
                            >
                              {t.owner.transportVoidMaintenance}
                            </button>
                          ) : null}
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}