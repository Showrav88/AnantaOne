import {
  clearSession,
  getAccessToken,
  getActiveBranchId,
  getRefreshToken,
  getStoredUser,
  saveSession,
  type AuthCompany,
  type AuthUser,
} from "./session";

function normalizeApiUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/$/, "");
  if (trimmed === "https://anantaone-api.onrender.com") {
    return "https://anantaoneapi.onrender.com";
  }
  return trimmed;
}

function resolveApiUrl(): string {
  const fromEnv = import.meta.env.VITE_API_URL as string | undefined;
  if (fromEnv && fromEnv.trim()) {
    return normalizeApiUrl(fromEnv);
  }

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "anantaone.onrender.com" || host.endsWith(".onrender.com")) {
      return "https://anantaoneapi.onrender.com";
    }
    // VPS / nginx: API proxied on same host (see deploy/hostinger/nginx-anantaone.conf)
    if (!fromEnv?.trim()) {
      return window.location.origin;
    }
  }

  return "http://localhost:5000";
}

const apiUrl = resolveApiUrl();

export type HealthResponse = {
  ok: boolean;
  app?: string;
  env?: string;
};

export type DbHealthResponse = {
  ok: boolean;
  database?: string;
  message?: string;
};

export type OverviewResponse = {
  ok: boolean;
  message?: string;
  company?: {
    id: string;
    name: string;
    slug: string;
    locale: string;
  branches: Array<{
    id: string;
    name: string;
    address: string | null;
    phone?: string | null;
    isActive?: boolean;
    managerId?: string | null;
  }>;
  counts: { users: number; buyers: number };
};
};

export type BuyerRow = {
  id: string;
  shopName: string;
  contactName: string | null;
  phone: string;
  address: string | null;
  wardId: string | null;
  ward: { id: string; name: string; nameBn: string | null } | null;
  locale: string;
  isActive: boolean;
  orderCount: number;
  totalSpentBdt: number;
};

export type BuyersResponse = {
  ok: boolean;
  message?: string;
  buyers: BuyerRow[];
};

export type ProductProductionStat = {
  productId: string;
  qtyBuilt: number;
  qtySold: number;
  qtyInStock: number;
};

export type Product = {
  id: string;
  name: string;
  nameBn: string | null;
  sku: string;
  category: string;
  packType?: string;
  innerProductId?: string | null;
  unitsPerPack?: number | null;
  innerProduct?: {
    id: string;
    sku: string;
    name: string;
    nameBn: string | null;
  } | null;
  imageUrl?: string | null;
  imagePublicId?: string | null;
  unit: string | null;
  unitId?: string;
  unitLabel?: { en: string; bn: string } | null;
  size: number | null;
  priceBdt: number;
  stockQty: number;
  minStock: number;
  description: string | null;
  materialsNote?: string | null;
  isActive: boolean;
  createdAt?: string;
};

export type ProductBomLine = {
  id: string;
  materialId: string;
  qty: number;
  sortOrder: number;
  source: "direct" | "inner";
  material: {
    id: string;
    name: string;
    nameBn: string | null;
    code: string | null;
    kind: { code: string; nameEn: string; nameBn: string };
    unit: { code: string; nameEn: string; nameBn: string };
  };
};

export type ProductBomPayload = {
  directLines: ProductBomLine[];
  innerLines: ProductBomLine[];
  effectiveLines: Array<ProductBomLine & { sources: string[] }>;
  innerProduct: {
    id: string;
    name: string;
    nameBn: string | null;
    sku: string;
    packType: string;
    size: number | null;
    unit: { code: string; nameEn: string; nameBn: string } | null;
  } | null;
  unitsPerPack: number | null;
};

export type GeoPlace = {
  id: string;
  code?: string;
  name: string;
  nameBn: string | null;
  divisionId?: string;
  districtId?: string;
};

export type CompanyDetails = {
  id: string;
  name: string;
  slug: string;
  locale: string;
  phone: string | null;
  address: string | null;
  divisionId?: string | null;
  districtId?: string | null;
  upazilaId?: string | null;
  division?: GeoPlace | null;
  district?: GeoPlace | null;
  upazila?: GeoPlace | null;
  tagline: string | null;
  description: string | null;
  logoUrl?: string | null;
  heroImageUrl?: string | null;
  heroVideoUrl?: string | null;
  brandPrimary?: string | null;
  brandAccent?: string | null;
  brandBg?: string | null;
  brandFont?: string | null;
  siteHeadline?: string | null;
  siteSubhead?: string | null;
  branches: Array<{
    id: string;
    name: string;
    address: string | null;
    phone?: string | null;
    isActive?: boolean;
    managerId?: string | null;
  }>;
  counts: { users: number; buyers: number; products: number };
};

export type BranchStaffBrief = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  role: { code: string; nameEn: string; nameBn: string };
};

export type BranchRow = {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  isActive: boolean;
  managerId: string | null;
  manager: BranchStaffBrief | null;
  staff: BranchStaffBrief[];
  employees: BranchStaffBrief[];
  managers: BranchStaffBrief[];
  createdAt: string;
  updatedAt: string;
};

export type MediaAsset = {
  id: string;
  kind: "IMAGE" | "VIDEO" | string;
  url: string;
  publicId: string;
  folder: string;
  format: string | null;
  bytes: number | null;
  width: number | null;
  height: number | null;
  durationSec: number | null;
  originalName: string | null;
  label: string | null;
  createdAt: string;
};

export type ShopBranding = {
  id: string;
  name: string;
  slug: string;
  locale: string;
  phone: string | null;
  address: string | null;
  tagline: string | null;
  description: string | null;
  logoUrl: string | null;
  logoPublicId: string | null;
  heroImageUrl: string | null;
  heroImagePublicId: string | null;
  heroVideoUrl: string | null;
  heroVideoPublicId: string | null;
  brandPrimary: string;
  brandAccent: string;
  brandBg: string;
  brandFont: string;
  siteHeadline: string | null;
  siteSubhead: string | null;
  cloudinaryReady: boolean;
  publicShopPath: string;
};

export type ShopWard = {
  id: string;
  name: string;
  nameBn: string | null;
  districtId?: string | null;
  upazilaId?: string | null;
  freeDelivery: boolean;
  baseChargeBdt: number;
};

export type ShopProduct = {
  id: string;
  name: string;
  nameBn: string | null;
  sku: string;
  category: string;
  unit: string;
  priceBdt: number;
  stockQty?: number;
  description: string | null;
  imageUrl: string | null;
};

export type DeliveryQuote = {
  subtotalBdt: number;
  deliveryBdt: number;
  discountBdt: number;
  totalBdt: number;
  freeDelivery: boolean;
  zone?: string;
  zoneLabel?: string;
  ward: ShopWard | null;
  coupon: {
    id: string;
    code: string;
    discountType: string;
    discountValue: number;
  } | null;
  breakdown: Array<{
    category: string;
    qty: number;
    chargePerUnitBdt: number;
    lineDeliveryBdt: number;
  }>;
};

export type PublicShop = {
  name: string;
  slug: string;
  locale: string;
  phone: string | null;
  address: string | null;
  divisionId?: string | null;
  districtId?: string | null;
  upazilaId?: string | null;
  division?: { id: string; name: string; nameBn: string | null } | null;
  district?: { id: string; name: string; nameBn: string | null } | null;
  upazila?: { id: string; name: string; nameBn: string | null } | null;
  deliveryCharges?: {
    outsideAreaBdt: number;
    sameDistrictBdt: number;
    otherDistrictBdt: number;
  };
  tagline: string | null;
  description: string | null;
  logoUrl: string | null;
  heroImageUrl: string | null;
  heroVideoUrl: string | null;
  brandPrimary: string;
  brandAccent: string;
  brandBg: string;
  brandFont: string;
  siteHeadline: string;
  siteSubhead: string | null;
  branches: Array<{ id: string; name: string; address: string | null }>;
  wards: ShopWard[];
  products: ShopProduct[];
};

export type OwnerDashboard = {
  company: CompanyDetails;
  stats: {
    products: number;
    buyers?: number;
    lowStock?: number;
    users: number;
    cashBalanceBdt?: number;
    branchOrders?: number;
  };
  lowStock: Product[];
  recentProducts: Product[];
};

export type StaffMember = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  employeeCode: string | null;
  designation: string | null;
  joiningDate: string | null;
  salaryBdt: number | null;
  imageUrl: string | null;
  imagePublicId: string | null;
  isActive: boolean;
  createdAt: string;
  branchId: string | null;
  branch: { id: string; name: string } | null;
  role: { code: string; nameEn: string; nameBn: string };
};

export type CashTransaction = {
  id: string;
  amountBdt: number;
  balanceAfter: number;
  note: string | null;
  reference: string | null;
  occurredAt: string;
  type: {
    code: string;
    nameEn: string;
    nameBn: string;
    direction: string;
  } | null;
};

export type WalletSummary = {
  id: string;
  balanceBdt: number;
  updatedAt?: string;
};

export type TransportVehicle = {
  id: string;
  brand: string;
  nickname: string;
  plateNumber: string;
  photoUrl: string | null;
  isActive: boolean;
  currentDriver?: { id: string; name: string } | null;
  documents?: Array<{
    docType: string;
    image1Url: string | null;
    image2Url: string | null;
  }>;
};

export type TransportDriver = {
  id: string;
  name: string;
  nidNumber: string | null;
  drivingLicenseNumber: string | null;
  phone: string;
  emergencyContactName: string | null;
  emergencyPhone: string | null;
  settlementCadence: string;
  driverSharePercent: number;
  photoUrl: string | null;
  nidImage1Url: string | null;
  nidImage2Url: string | null;
  licenseImage1Url: string | null;
  licenseImage2Url: string | null;
  isActive: boolean;
};

export type TransportSettlement = {
  id: string;
  vehicleId: string;
  driverId: string;
  vehicleLabel?: string;
  driverName?: string;
  periodStartAt: string;
  periodEndAt: string;
  receivedAt: string | null;
  grossCollectedBdt: number | null;
  driverSharePercent: number | null;
  driverShareBdt: number | null;
  companyShareBdt: number | null;
  cashReceivedBdt: number | null;
  status: string;
  note: string | null;
  collectionMode?: string;
};

export type SupplyPurchase = {
  id: string;
  materialId?: string | null;
  materialName: string;
  catalogMaterial?: {
    id: string;
    name: string;
    code: string | null;
  } | null;
  supplierName: string | null;
  supplierPhone: string | null;
  qty: number;
  goodsAmountBdt: number;
  transportBdt: number;
  driverBdt: number;
  travelBdt: number;
  amountBdt: number;
  landedUnitCostBdt: number | null;
  purchasedAt: string;
  note: string | null;
  isReversed?: boolean;
  reverseReason?: string | null;
  reversedAt?: string | null;
  kind: { code: string; nameEn: string; nameBn: string } | null;
  unit: { code: string; nameEn: string; nameBn: string } | null;
  breakdown: {
    goodsBdt: number;
    transportBdt: number;
    driverBdt: number;
    travelBdt: number;
    totalBdt: number;
  };
};

export type MaterialRow = {
  id: string;
  name: string;
  nameBn: string | null;
  code: string | null;
  minStock: number | null;
  isActive: boolean;
  kind: { code: string; nameEn: string; nameBn: string };
  unit: { code: string; nameEn: string; nameBn: string };
  purchaseCount: number;
};

export type CashExpenseRow = {
  id: string;
  title: string;
  amountBdt: number;
  contactName: string | null;
  contactPhone: string | null;
  note: string | null;
  occurredAt: string;
  category: { code: string; nameEn: string; nameBn: string };
};

export type CashExpenseInput = {
  categoryCode: string;
  title: string;
  amountBdt: number;
  contactName?: string | null;
  contactPhone?: string | null;
  note?: string | null;
  occurredAt?: string;
};

export type WalletAnalytics = {
  ok: boolean;
  days: number;
  since: string;
  wallet: WalletSummary;
  totals: {
    salesCreditBdt: number;
    materialTotalBdt: number;
    materialGoodsBdt: number;
    materialTransportBdt: number;
    materialDriverBdt: number;
    materialTravelBdt: number;
    standaloneTransportBdt: number;
    utilityBdt: number;
    otherExpenseBdt: number;
    salaryBdt: number;
    otherCreditBdt: number;
    otherDebitBdt: number;
    netCashFlowBdt: number;
  };
  bySupplyKind: Array<{
    code: string;
    nameEn: string;
    nameBn: string;
    totalBdt: number;
    qty: number;
  }>;
  byExpenseCategory: Array<{
    code: string;
    nameEn: string;
    nameBn: string;
    totalBdt: number;
    count: number;
  }>;
  purchases: SupplyPurchase[];
  transactions: Array<
    CashTransaction & {
      detailType: string;
      detail: unknown;
    }
  >;
};

export type SalaryPaymentRow = {
  id: string;
  amountBdt: number;
  periodLabel: string | null;
  note: string | null;
  paidAt: string;
  isReversed?: boolean;
  reverseReason?: string | null;
  reversedAt?: string | null;
  staff: {
    id: string;
    name: string;
    email: string;
    role: string;
    salaryBdt: number | null;
  };
};

export type SalaryPaymentInput = {
  userId: string;
  amountBdt?: number;
  periodLabel?: string | null;
  note?: string | null;
  paidAt?: string;
};

export type SalaryPaymentUpdateInput = {
  amountBdt: number;
  periodLabel?: string | null;
  note?: string | null;
  paidAt?: string;
};

export type ProductionBatch = {
  id: string;
  productId: string;
  batchCode: string;
  manufacturedAt: string;
  expiresAt: string | null;
  qtyProduced: number;
  qtyRemaining: number;
  serialStart: number | null;
  serialEnd: number | null;
  unitTagCount?: number | null;
  note: string | null;
  isActive: boolean;
  reversedAt?: string | null;
  reverseReason?: string | null;
  product: {
    id: string;
    name: string;
    nameBn: string | null;
    sku: string;
    size?: number | null;
    priceBdt: number;
    description: string | null;
  } | null;
};

export type ProductUnitTag = {
  id: string;
  serialNo: number;
  serialCode: string;
  status: string;
  soldAt: string | null;
  defectReason?: string | null;
  defectAt?: string | null;
  qrUrl: string;
  product: {
    name: string;
    nameBn: string | null;
    sku: string;
    size: number | null;
    unit: string | null;
    unitLabel: { en: string; bn: string } | null;
    priceBdt: number | null;
  } | null;
  batch: {
    batchCode: string;
    manufacturedAt: string;
    expiresAt: string | null;
    serialStart: number | null;
    serialEnd: number | null;
  } | null;
};

export type SalesOrderLine = {
  id: string;
  productId: string;
  batchId: string;
  qty: number;
  catalogPriceBdt: number;
  unitPriceBdt: number;
  lineTotalBdt: number;
  priceOverridden?: boolean;
  product: {
    name: string;
    nameBn: string | null;
    sku: string;
    description: string | null;
  } | null;
  batch: {
    batchCode: string;
    manufacturedAt: string;
    expiresAt: string | null;
  } | null;
};

export type SalesOrder = {
  id: string;
  invoiceNo?: string;
  invoiceCode?: string;
  buyerId: string | null;
  buyerName: string | null;
  totalBdt: number;
  note: string | null;
  orderedAt: string;
  confirmedAt: string | null;
  reverseReason?: string | null;
  reversedAt?: string | null;
  isReversed?: boolean;
  source: { code: string; nameEn: string; nameBn: string } | null;
  status: { code: string; nameEn: string; nameBn: string } | null;
  lines: SalesOrderLine[];
};

export type SalesInvoice = SalesOrder & {
  company: {
    name: string;
    slug?: string;
    phone: string | null;
    address: string | null;
    tagline: string | null;
  };
  buyer: { id: string; shopName: string; phone: string } | null;
  qrValue?: string | null;
  printedAt?: string;
};

export type TagTemplate = {
  id: string;
  name: string;
  widthMm: number;
  heightMm: number;
  showSku: boolean;
  showPrice: boolean;
  showDescription: boolean;
  showMfgDate: boolean;
  showExpDate: boolean;
  showBatch: boolean;
  showQr: boolean;
  showCompany: boolean;
  tagDescription: string | null;
  isDefault: boolean;
};

export type TagPreview = {
  size: { widthMm: number; heightMm: number };
  fields: {
    company: string | null;
    phone: string | null;
    productName: string;
    sku: string | null;
    priceBdt: number | null;
    description: string | null;
    batchCode: string | null;
    manufacturedAt: string | null;
    expiresAt: string | null;
    qrValue: string | null;
  };
};

type AuthResponse = {
  ok: boolean;
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
  company: AuthCompany;
};

async function rawFetch(path: string, init?: RequestInit) {
  return fetch(`${apiUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    signal: AbortSignal.timeout(45_000),
  });
}

async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  const res = await rawFetch("/api/v1/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });
  if (!res.ok) {
    clearSession();
    return false;
  }
  const data = (await res.json()) as AuthResponse;
  saveSession({
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    user: data.user,
    company: data.company,
  });
  return true;
}

async function getJson<T>(
  path: string,
  attempts = 3,
  init?: RequestInit,
  auth = false,
): Promise<T> {
  let lastError: unknown;

  for (let i = 0; i < attempts; i += 1) {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (auth) {
        const token = getAccessToken();
        if (token) headers.Authorization = `Bearer ${token}`;
        if (path.startsWith("/api/v1/owner")) {
          const branchId = getActiveBranchId();
          if (branchId) headers["X-Branch-Id"] = branchId;
        }
      }

      let res = await rawFetch(path, {
        ...init,
        headers: { ...headers, ...(init?.headers as Record<string, string>) },
      });

      if (auth && res.status === 401) {
        const ok = await refreshAccessToken();
        if (ok) {
          headers.Authorization = `Bearer ${getAccessToken()}`;
          res = await rawFetch(path, {
            ...init,
            headers: {
              ...headers,
              ...(init?.headers as Record<string, string>),
            },
          });
        }
      }

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(body?.message ?? `HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    } catch (error) {
      lastError = error;
      await new Promise((r) => setTimeout(r, 600 * (i + 1)));
    }
  }

  throw lastError instanceof Error ? lastError : new Error("API request failed");
}

/** Multipart upload — do not set Content-Type (browser sets boundary). */
async function postForm<T>(path: string, form: FormData): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (path.startsWith("/api/v1/owner")) {
    const branchId = getActiveBranchId();
    if (branchId) headers["X-Branch-Id"] = branchId;
  }

  let res = await rawFetch(path, { method: "POST", headers, body: form });
  if (res.status === 401) {
    const ok = await refreshAccessToken();
    if (ok) {
      headers.Authorization = `Bearer ${getAccessToken()}`;
      res = await rawFetch(path, { method: "POST", headers, body: form });
    }
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string;
    } | null;
    if (res.status === 413) {
      throw new Error(
        body?.message ??
          "File too large (HTTP 413). Use a smaller photo — the app will compress images automatically.",
      );
    }
    throw new Error(body?.message ?? `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export const api = {
  baseUrl: apiUrl,
  health: () => getJson<HealthResponse>("/health"),
  healthDb: () => getJson<DbHealthResponse>("/health/db"),
  overview: () => getJson<OverviewResponse>("/api/v1/overview"),
  publicShop: (companySlug: string) =>
    getJson<{ ok: boolean; shop: PublicShop }>(
      `/api/v1/shop/${encodeURIComponent(companySlug)}`,
    ),
  publicShopProduct: (companySlug: string, productId: string) =>
    getJson<{ ok: boolean; product: ShopProduct }>(
      `/api/v1/shop/${encodeURIComponent(companySlug)}/products/${encodeURIComponent(productId)}`,
    ),
  geo: {
    divisions: () =>
      getJson<{ ok: boolean; divisions: GeoPlace[] }>("/api/v1/geo/divisions"),
    districts: (divisionId?: string) =>
      getJson<{ ok: boolean; districts: GeoPlace[] }>(
        `/api/v1/geo/districts${divisionId ? `?divisionId=${encodeURIComponent(divisionId)}` : ""}`,
      ),
    upazilas: (districtId: string) =>
      getJson<{ ok: boolean; upazilas: GeoPlace[] }>(
        `/api/v1/geo/upazilas?districtId=${encodeURIComponent(districtId)}`,
      ),
  },
  shopQuote: (
    companySlug: string,
    body: {
      districtId?: string | null;
      upazilaId?: string | null;
      wardId?: string | null;
      branchId?: string | null;
      couponCode?: string | null;
      lines: Array<{ productId: string; qty: number }>;
    },
  ) =>
    getJson<{ ok: boolean; quote: DeliveryQuote }>(
      `/api/v1/shop/${encodeURIComponent(companySlug)}/quote`,
      1,
      { method: "POST", body: JSON.stringify(body) },
    ),
  shopCheckout: (
    companySlug: string,
    body: {
      shopName: string;
      clientName: string;
      phone: string;
      address: string;
      districtId?: string | null;
      upazilaId?: string | null;
      wardId?: string | null;
      branchId?: string | null;
      couponCode?: string | null;
      note?: string | null;
      lines: Array<{ productId: string; qty: number }>;
    },
  ) =>
    getJson<{ ok: boolean; quote: DeliveryQuote; order: { invoiceCode: string; id: string; totalBdt: number } }>(
      `/api/v1/shop/${encodeURIComponent(companySlug)}/checkout`,
      1,
      { method: "POST", body: JSON.stringify(body) },
    ),
  buyers: () => getJson<BuyersResponse>("/api/v1/buyers"),
  products: () =>
    getJson<{ ok: boolean; products: Product[] }>("/api/v1/products"),
  auth: {
    register: async (body: Record<string, unknown>) => {
      const data = await getJson<AuthResponse>("/api/v1/auth/register", 1, {
        method: "POST",
        body: JSON.stringify(body),
      });
      saveSession({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
        company: data.company,
      });
      return data;
    },
    login: async (body: { email: string; password: string }) => {
      const data = await getJson<AuthResponse>("/api/v1/auth/login", 1, {
        method: "POST",
        body: JSON.stringify(body),
      });
      saveSession({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
        company: data.company,
      });
      return data;
    },
    logout: async () => {
      try {
        await getJson(
          "/api/v1/auth/logout",
          1,
          {
            method: "POST",
            body: JSON.stringify({ refreshToken: getRefreshToken() }),
          },
          true,
        );
      } finally {
        clearSession();
      }
    },
    me: () =>
      getJson<{ ok: boolean; user: AuthUser; company: AuthCompany }>(
        "/api/v1/auth/me",
        1,
        undefined,
        true,
      ),
    units: () =>
      getJson<{
        ok: boolean;
        units: Array<{ id: string; code: string; nameEn: string; nameBn: string }>;
      }>("/api/v1/auth/lookups/units"),
  },
  owner: {
    dashboard: () =>
      getJson<{ ok: boolean; role: string; dashboard: OwnerDashboard }>(
        "/api/v1/owner/dashboard",
        2,
        undefined,
        true,
      ),
    company: () =>
      getJson<{ ok: boolean; company: CompanyDetails }>(
        "/api/v1/owner/company",
        2,
        undefined,
        true,
      ),
    updateCompany: (
      body: Partial<CompanyDetails> & {
        setupDeliveryAreas?: boolean;
        wardCount?: number;
        freeWardCount?: number;
      },
    ) =>
      getJson<{ ok: boolean; company: CompanyDetails; wardsSeeded?: number }>(
        "/api/v1/owner/company",
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    branding: () =>
      getJson<{ ok: boolean; branding: ShopBranding }>(
        "/api/v1/owner/branding",
        2,
        undefined,
        true,
      ),
    updateBranding: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; branding: ShopBranding }>(
        "/api/v1/owner/branding",
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    media: () =>
      getJson<{
        ok: boolean;
        cloudinaryReady: boolean;
        assets: MediaAsset[];
      }>("/api/v1/owner/media", 2, undefined, true),
    mediaStatus: () =>
      getJson<{
        ok: boolean;
        cloudinaryReady: boolean;
        cloudName?: string;
        apiKeyHint?: string;
        source?: string;
        message?: string;
      }>("/api/v1/owner/media/status", 1, undefined, true),
    uploadMedia: (file: File, purpose = "assets", label?: string) => {
      const form = new FormData();
      form.append("file", file);
      form.append("purpose", purpose);
      if (label) form.append("label", label);
      return postForm<{ ok: boolean; asset: MediaAsset }>(
        "/api/v1/owner/media",
        form,
      );
    },
    signMedia: (body: {
      purpose: "assets" | "logo" | "hero" | "products" | "staff";
      publicId?: string;
    }) =>
      getJson<{
        ok: boolean;
        sign: {
          cloudName: string;
          apiKey: string;
          timestamp: number;
          signature: string;
          folder: string;
          publicId?: string;
        };
      }>("/api/v1/owner/media/sign", 1, {
        method: "POST",
        body: JSON.stringify(body),
      }, true),
    registerMedia: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; asset: MediaAsset }>(
        "/api/v1/owner/media/register",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    deleteMedia: (id: string) =>
      getJson<{ ok: boolean }>(
        `/api/v1/owner/media/${encodeURIComponent(id)}`,
        1,
        { method: "DELETE" },
        true,
      ),
    uploadProductImage: (productId: string, file: File) => {
      const form = new FormData();
      form.append("file", file);
      return postForm<{
        ok: boolean;
        product: { id: string; imageUrl: string | null; sku: string };
      }>(`/api/v1/owner/products/${encodeURIComponent(productId)}/image`, form);
    },
    products: () =>
      getJson<{ ok: boolean; products: Product[] }>(
        "/api/v1/owner/products",
        2,
        undefined,
        true,
      ),
    productStats: () =>
      getJson<{ ok: boolean; stats: ProductProductionStat[] }>(
        "/api/v1/owner/products/stats",
        2,
        undefined,
        true,
      ),
    createProduct: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; product: Product }>(
        "/api/v1/owner/products",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    nextProductSku: (category?: string) =>
      getJson<{ ok: boolean; sku: string }>(
        `/api/v1/owner/products/next-sku${category ? `?category=${encodeURIComponent(category)}` : ""}`,
        1,
        undefined,
        true,
      ),
    updateProduct: (id: string, body: Record<string, unknown>) =>
      getJson<{ ok: boolean; product: Product }>(
        `/api/v1/owner/products/${id}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    productBom: (id: string) =>
      getJson<{ ok: boolean; bom: ProductBomPayload }>(
        `/api/v1/owner/products/${id}/bom`,
        1,
        undefined,
        true,
      ),
    deactivateProduct: (id: string) =>
      getJson<{ ok: boolean; product: Product }>(
        `/api/v1/owner/products/${id}`,
        1,
        { method: "DELETE" },
        true,
      ),
    materials: (activeOnly?: boolean) =>
      getJson<{ ok: boolean; materials: MaterialRow[] }>(
        `/api/v1/owner/materials${activeOnly ? "?active=1" : ""}`,
        2,
        undefined,
        true,
      ),
    createMaterialCatalog: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; material: MaterialRow }>(
        "/api/v1/owner/materials",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    updateMaterialCatalog: (id: string, body: Record<string, unknown>) =>
      getJson<{ ok: boolean; material: MaterialRow }>(
        `/api/v1/owner/materials/${id}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    buyers: () =>
      getJson<BuyersResponse>("/api/v1/owner/buyers", 2, undefined, true),
    createBuyer: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; buyer: BuyerRow }>(
        "/api/v1/owner/buyers",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    updateBuyer: (id: string, body: Record<string, unknown>) =>
      getJson<{ ok: boolean; buyer: BuyerRow }>(
        `/api/v1/owner/buyers/${id}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    buyerAnalytics: () =>
      getJson<{
        ok: boolean;
        analytics: {
          buyerCount: number;
          totalRevenueBdt: number;
          buyers: Array<{
            id: string;
            shopName: string;
            contactName: string | null;
            phone: string;
            ward: { id: string; name: string; nameBn: string | null } | null;
            orderCount: number;
            totalSpentBdt: number;
            onlineSpentBdt: number;
            lastOrderAt: string | null;
          }>;
        };
      }>("/api/v1/owner/buyers/analytics", 2, undefined, true),
    buyerDetailAnalytics: (id: string) =>
      getJson<{
        ok: boolean;
        buyer: BuyerRow;
        analytics: {
          orderCount: number;
          totalSpentBdt: number;
          onlineSpentBdt: number;
          counterSpentBdt: number;
          lastOrderAt: string | null;
          products: Array<{
            productId: string;
            name: string;
            nameBn: string | null;
            sku: string;
            qty: number;
            lineTotalBdt: number;
            orderCount: number;
          }>;
          recentOrders: Array<{
            id: string;
            invoiceCode: string;
            orderedAt: string;
            totalBdt: number;
            subtotalBdt: number;
            source: { code: string; nameEn: string; nameBn: string } | null;
            status: { code: string; nameEn: string; nameBn: string } | null;
            lines: Array<{
              productId: string;
              qty: number;
              unitPriceBdt: number;
              lineTotalBdt: number;
              product: {
                id: string;
                name: string;
                nameBn: string | null;
                sku: string;
              } | null;
            }>;
          }>;
        };
      }>(
        `/api/v1/owner/buyers/${encodeURIComponent(id)}/analytics`,
        2,
        undefined,
        true,
      ),
    deliveryWards: (branchId?: string) =>
      getJson<{
        ok: boolean;
        wards: Array<{
          id: string;
          branchId: string | null;
          name: string;
          nameBn: string | null;
          sortOrder: number;
          freeDelivery: boolean;
          baseChargeBdt: number;
          isActive: boolean;
        }>;
      }>(
        `/api/v1/owner/delivery/wards${branchId ? `?branchId=${encodeURIComponent(branchId)}` : ""}`,
        2,
        undefined,
        true,
      ),
    createDeliveryWard: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; ward: Record<string, unknown> }>(
        "/api/v1/owner/delivery/wards",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    updateDeliveryWard: (id: string, body: Record<string, unknown>) =>
      getJson<{ ok: boolean; ward: Record<string, unknown> }>(
        `/api/v1/owner/delivery/wards/${id}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    seedDeliveryArea: (body?: {
      branchId?: string | null;
      districtId?: string;
      upazilaId?: string;
      wardCount?: number;
      freeWardCount?: number;
    }) =>
      getJson<{ ok: boolean; wards: unknown[] }>(
        "/api/v1/owner/delivery/wards/seed-area",
        1,
        {
          method: "POST",
          body: JSON.stringify(body ?? {}),
        },
        true,
      ),
    seedLakshmipurWards: (branchId?: string | null) =>
      getJson<{ ok: boolean; wards: unknown[] }>(
        "/api/v1/owner/delivery/wards/seed-lakshmipur",
        1,
        {
          method: "POST",
          body: JSON.stringify({ branchId: branchId ?? null }),
        },
        true,
      ),
    deliverySettings: () =>
      getJson<{
        ok: boolean;
        settings: {
          outsideAreaChargeBdt: number;
          sameDistrictChargeBdt: number;
          otherDistrictChargeBdt: number;
          defaultWardCount: number;
          freeWardCount: number;
        };
      }>("/api/v1/owner/delivery/settings", 2, undefined, true),
    updateDeliverySettings: (body: Record<string, unknown>) =>
      getJson<{
        ok: boolean;
        settings: {
          outsideAreaChargeBdt: number;
          sameDistrictChargeBdt: number;
          otherDistrictChargeBdt: number;
          defaultWardCount: number;
          freeWardCount: number;
        };
      }>(
        "/api/v1/owner/delivery/settings",
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    deliveryRates: () =>
      getJson<{
        ok: boolean;
        rates: Array<{
          id: string;
          category: string;
          chargePerUnitBdt: number;
          note: string | null;
          isActive: boolean;
        }>;
      }>("/api/v1/owner/delivery/rates", 2, undefined, true),
    upsertDeliveryRate: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; rate: Record<string, unknown> }>(
        "/api/v1/owner/delivery/rates",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    coupons: () =>
      getJson<{
        ok: boolean;
        coupons: Array<{
          id: string;
          code: string;
          discountType: string;
          discountValue: number;
          minOrderBdt: number | null;
          maxDiscountBdt: number | null;
          usageLimit: number | null;
          usedCount: number;
          isActive: boolean;
        }>;
      }>("/api/v1/owner/coupons", 2, undefined, true),
    createCoupon: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; coupon: Record<string, unknown> }>(
        "/api/v1/owner/coupons",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    updateCoupon: (id: string, body: Record<string, unknown>) =>
      getJson<{ ok: boolean; coupon: Record<string, unknown> }>(
        `/api/v1/owner/coupons/${id}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    onlineOrders: (status?: string) =>
      getJson<{ ok: boolean; orders: Array<Record<string, unknown>> }>(
        `/api/v1/owner/online-orders${status ? `?status=${encodeURIComponent(status)}` : ""}`,
        2,
        undefined,
        true,
      ),
    onlineOrder: (id: string) =>
      getJson<{ ok: boolean; order: Record<string, unknown> }>(
        `/api/v1/owner/online-orders/${encodeURIComponent(id)}`,
        1,
        undefined,
        true,
      ),
    acceptOnlineOrder: (
      id: string,
      body?: {
        creditWallet?: boolean;
        lines?: Array<{
          productId: string;
          qty: number;
          unitPriceBdt?: number;
          batchId?: string | null;
          produceBatch?: {
            batchCode?: string | null;
            manufacturedAt?: string;
            expiresAt?: string | null;
            generateUnitTags?: boolean;
            note?: string | null;
          } | null;
        }>;
      },
    ) =>
      getJson<{ ok: boolean; order: Record<string, unknown> }>(
        `/api/v1/owner/online-orders/${id}/accept`,
        1,
        { method: "POST", body: JSON.stringify(body ?? {}) },
        true,
      ),
    setOnlineOrderStatus: (id: string, statusCode: string) =>
      getJson<{ ok: boolean; order: Record<string, unknown> }>(
        `/api/v1/owner/online-orders/${id}/status`,
        1,
        {
          method: "POST",
          body: JSON.stringify({ statusCode }),
        },
        true,
      ),
    staff: () =>
      getJson<{ ok: boolean; staff: StaffMember[] }>(
        "/api/v1/owner/staff",
        2,
        undefined,
        true,
      ),
    createStaff: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; staff: StaffMember }>(
        "/api/v1/owner/staff",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    updateStaff: (id: string, body: Record<string, unknown>) =>
      getJson<{ ok: boolean; staff: StaffMember }>(
        `/api/v1/owner/staff/${id}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    deactivateStaff: (id: string) =>
      getJson<{ ok: boolean; staff: StaffMember }>(
        `/api/v1/owner/staff/${id}`,
        1,
        { method: "DELETE" },
        true,
      ),
    branches: () =>
      getJson<{ ok: boolean; branches: BranchRow[] }>(
        "/api/v1/owner/branches",
        2,
        undefined,
        true,
      ),
    createBranch: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; branch: BranchRow }>(
        "/api/v1/owner/branches",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    updateBranch: (id: string, body: Record<string, unknown>) =>
      getJson<{ ok: boolean; branch: BranchRow }>(
        `/api/v1/owner/branches/${id}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    deactivateBranch: (id: string) =>
      getJson<{ ok: boolean; branch: BranchRow }>(
        `/api/v1/owner/branches/${id}`,
        1,
        { method: "DELETE" },
        true,
      ),
    wallet: () =>
      getJson<{
        ok: boolean;
        wallet: WalletSummary;
        types: Array<{
          code: string;
          nameEn: string;
          nameBn: string;
          direction: string;
        }>;
        transactions: CashTransaction[];
      }>("/api/v1/owner/wallet", 2, undefined, true),
    adjustWallet: (body: Record<string, unknown>) =>
      getJson<{
        ok: boolean;
        wallet: WalletSummary;
        transaction: CashTransaction;
      }>("/api/v1/owner/wallet/adjust", 1, {
        method: "POST",
        body: JSON.stringify(body),
      }, true),
    recordSale: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; wallet: WalletSummary }>(
        "/api/v1/owner/wallet/sales",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    recordMaterial: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; wallet: WalletSummary; purchase: SupplyPurchase }>(
        "/api/v1/owner/wallet/materials",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    updateMaterial: (id: string, body: Record<string, unknown>) =>
      getJson<{
        ok: boolean;
        wallet: WalletSummary;
        purchase: SupplyPurchase;
        walletDeltaBdt: number;
      }>(
        `/api/v1/owner/wallet/materials/${encodeURIComponent(id)}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    reverseMaterial: (id: string, reason: string) =>
      getJson<{
        ok: boolean;
        wallet: WalletSummary;
        purchase: SupplyPurchase;
        cashCreditedBdt: number;
      }>(
        `/api/v1/owner/wallet/materials/${encodeURIComponent(id)}/reverse`,
        1,
        { method: "POST", body: JSON.stringify({ reason }) },
        true,
      ),
    supplyMeta: () =>
      getJson<{
        ok: boolean;
        kinds: Array<{
          code: string;
          nameEn: string;
          nameBn: string;
          description: string | null;
        }>;
        units: Array<{ code: string; nameEn: string; nameBn: string }>;
      }>("/api/v1/owner/wallet/supply-meta", 2, undefined, true),
    supplyPurchases: () =>
      getJson<{ ok: boolean; purchases: SupplyPurchase[] }>(
        "/api/v1/owner/wallet/purchases",
        2,
        undefined,
        true,
      ),
    walletAnalytics: (days = 90) =>
      getJson<WalletAnalytics>(
        `/api/v1/owner/wallet/analytics?days=${days}`,
        2,
        undefined,
        true,
      ),
    expenseCategories: () =>
      getJson<{
        ok: boolean;
        categories: Array<{
          code: string;
          nameEn: string;
          nameBn: string;
          description: string | null;
        }>;
      }>("/api/v1/owner/wallet/expense-categories", 2, undefined, true),
    listExpenses: () =>
      getJson<{ ok: boolean; expenses: CashExpenseRow[] }>(
        "/api/v1/owner/wallet/expenses",
        2,
        undefined,
        true,
      ),
    recordExpense: (body: CashExpenseInput) =>
      getJson<{ ok: boolean; wallet: WalletSummary; expense: CashExpenseRow }>(
        "/api/v1/owner/wallet/expenses",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    updateExpense: (id: string, body: CashExpenseInput) =>
      getJson<{
        ok: boolean;
        wallet: WalletSummary;
        expense: CashExpenseRow;
        walletDeltaBdt: number;
      }>(
        `/api/v1/owner/wallet/expenses/${encodeURIComponent(id)}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    payments: () =>
      getJson<{ ok: boolean; payments: SalaryPaymentRow[] }>(
        "/api/v1/owner/payments",
        2,
        undefined,
        true,
      ),
    paySalary: (body: SalaryPaymentInput) =>
      getJson<{ ok: boolean; wallet: WalletSummary }>(
        "/api/v1/owner/payments",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    updateSalary: (id: string, body: SalaryPaymentUpdateInput) =>
      getJson<{
        ok: boolean;
        wallet: WalletSummary;
        payment: SalaryPaymentRow;
        walletDeltaBdt: number;
      }>(
        `/api/v1/owner/payments/${encodeURIComponent(id)}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    reverseSalary: (id: string, reason: string) =>
      getJson<{
        ok: boolean;
        cashCreditedBdt?: number;
        wallet: WalletSummary | null;
        payment: SalaryPaymentRow;
      }>(
        `/api/v1/owner/payments/${id}/reverse`,
        1,
        { method: "POST", body: JSON.stringify({ reason }) },
        true,
      ),
    batches: (productId?: string) =>
      getJson<{ ok: boolean; batches: ProductionBatch[] }>(
        `/api/v1/owner/batches${productId ? `?productId=${productId}` : ""}`,
        2,
        undefined,
        true,
      ),
    createBatch: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; batch: ProductionBatch }>(
        "/api/v1/owner/batches",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    updateBatch: (id: string, body: Record<string, unknown>) =>
      getJson<{ ok: boolean; batch: ProductionBatch }>(
        `/api/v1/owner/batches/${id}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    reverseBatch: (id: string, reason: string) =>
      getJson<{ ok: boolean; batch: ProductionBatch; stockRemoved: number }>(
        `/api/v1/owner/batches/${id}/reverse`,
        1,
        { method: "POST", body: JSON.stringify({ reason }) },
        true,
      ),
    lookupUnitScan: (q: string) =>
      getJson<{
        ok: boolean;
        kind: "unit" | "tag";
        product: {
          id: string;
          name: string;
          nameBn: string | null;
          sku: string;
          priceBdt: number;
          isActive: boolean;
          stockQty?: number;
        };
        batch: ProductionBatch | null;
        unit: ProductUnitTag | null;
        sellableBatchCount?: number;
        canSell?: boolean;
        code?: string;
        message?: string;
      }>(
        `/api/v1/owner/units/lookup?q=${encodeURIComponent(q)}`,
        1,
        undefined,
        true,
      ),
    markUnitDefect: (body: { serialCode: string; reason: string }) =>
      getJson<{ ok: boolean; unit: ProductUnitTag }>(
        "/api/v1/owner/units/mark-defect",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    batchUnits: (
      id: string,
      opts?: {
        status?: string;
        limit?: number;
        offset?: number;
        serialFrom?: number;
        serialTo?: number;
      },
    ) => {
      const q = new URLSearchParams();
      if (opts?.status) q.set("status", opts.status);
      if (opts?.limit) q.set("limit", String(opts.limit));
      if (opts?.offset != null) q.set("offset", String(opts.offset));
      if (opts?.serialFrom != null) q.set("serialFrom", String(opts.serialFrom));
      if (opts?.serialTo != null) q.set("serialTo", String(opts.serialTo));
      const qs = q.toString();
      return getJson<{
        ok: boolean;
        batch: ProductionBatch;
        meta: {
          total: number;
          offset: number;
          limit: number;
          serialStart: number | null;
          serialEnd: number | null;
          manufacturedAt: string;
          expiresAt: string | null;
        };
        units: ProductUnitTag[];
      }>(
        `/api/v1/owner/batches/${id}/units${qs ? `?${qs}` : ""}`,
        1,
        undefined,
        true,
      );
    },
    createUnit: (body: {
      code: string;
      nameEn: string;
      nameBn: string;
    }) =>
      getJson<{
        ok: boolean;
        unit: { id: string; code: string; nameEn: string; nameBn: string };
      }>("/api/v1/owner/units", 1, {
        method: "POST",
        body: JSON.stringify(body),
      }, true),
    orders: () =>
      getJson<{ ok: boolean; orders: SalesOrder[] }>(
        "/api/v1/owner/orders",
        2,
        undefined,
        true,
      ),
    orderInvoice: (id: string) =>
      getJson<{ ok: boolean; invoice: SalesInvoice }>(
        `/api/v1/owner/orders/${id}/invoice`,
        2,
        undefined,
        true,
      ),
    lookupInvoice: (q: string) =>
      getJson<{ ok: boolean; invoice: SalesInvoice }>(
        `/api/v1/owner/invoices/lookup?q=${encodeURIComponent(q)}`,
        1,
        undefined,
        true,
      ),
    reverseOrder: (id: string, reason: string) =>
      getJson<{
        ok: boolean;
        order: SalesOrder;
        cashDebitedBdt?: number;
        restocked?: Array<{ productId: string; batchId: string; qty: number }>;
        wallet: WalletSummary | null;
      }>(
        `/api/v1/owner/orders/${id}/reverse`,
        1,
        { method: "POST", body: JSON.stringify({ reason }) },
        true,
      ),
    confirmSell: (body: Record<string, unknown>) =>
      getJson<{
        ok: boolean;
        order: SalesOrder;
        sale: { id: string; amountBdt: number } | null;
        wallet: WalletSummary | null;
      }>("/api/v1/owner/sell", 1, {
        method: "POST",
        body: JSON.stringify(body),
      }, true),
    tagTemplates: () =>
      getJson<{ ok: boolean; templates: TagTemplate[] }>(
        "/api/v1/owner/tags/templates",
        2,
        undefined,
        true,
      ),
    createTagTemplate: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; template: TagTemplate }>(
        "/api/v1/owner/tags/templates",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    previewTag: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; tag: TagPreview }>(
        "/api/v1/owner/tags/preview",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    transportOverview: () =>
      getJson<{
        ok: boolean;
        vehicleCount: number;
        driverCount: number;
        openPeriod: TransportSettlement | null;
        docTypes: string[];
        settings: {
          defaultCollectionMode: string;
          cashOpenTime: string;
          allowCashVariance: boolean;
        };
      }>("/api/v1/owner/transport/overview", 2, undefined, true),
    transportUpdateSettings: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean }>("/api/v1/owner/transport/settings", 1, {
        method: "PATCH",
        body: JSON.stringify(body),
      }, true),
    transportVehicles: () =>
      getJson<{
        ok: boolean;
        vehicles: TransportVehicle[];
      }>("/api/v1/owner/transport/vehicles", 2, undefined, true),
    createTransportVehicle: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; vehicle: TransportVehicle }>(
        "/api/v1/owner/transport/vehicles",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    updateTransportVehicle: (id: string, body: Record<string, unknown>) =>
      getJson<{ ok: boolean; vehicle: TransportVehicle }>(
        `/api/v1/owner/transport/vehicles/${id}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    updateTransportVehicleDoc: (
      vehicleId: string,
      docType: string,
      body: Record<string, unknown>,
    ) =>
      getJson<{ ok: boolean }>(
        `/api/v1/owner/transport/vehicles/${vehicleId}/docs/${docType}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    transportDrivers: () =>
      getJson<{ ok: boolean; drivers: TransportDriver[] }>(
        "/api/v1/owner/transport/drivers",
        2,
        undefined,
        true,
      ),
    createTransportDriver: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean; driver: TransportDriver }>(
        "/api/v1/owner/transport/drivers",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    updateTransportDriver: (id: string, body: Record<string, unknown>) =>
      getJson<{ ok: boolean; driver: TransportDriver }>(
        `/api/v1/owner/transport/drivers/${id}`,
        1,
        { method: "PATCH", body: JSON.stringify(body) },
        true,
      ),
    transportAssign: (body: { vehicleId: string; driverId: string }) =>
      getJson<{ ok: boolean }>("/api/v1/owner/transport/assign", 1, {
        method: "POST",
        body: JSON.stringify(body),
      }, true),
    transportUnassign: (vehicleId: string) =>
      getJson<{ ok: boolean }>("/api/v1/owner/transport/unassign", 1, {
        method: "POST",
        body: JSON.stringify({ vehicleId }),
      }, true),
    transportOpenPeriod: (body: {
      vehicleId: string;
      periodStartAt?: string;
      collectionMode?: string;
    }) =>
      getJson<{ ok: boolean; settlement: TransportSettlement }>(
        "/api/v1/owner/transport/periods/open",
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    transportPostSettlement: (
      id: string,
      body: Record<string, unknown>,
    ) =>
      getJson<{ ok: boolean; settlement: TransportSettlement }>(
        `/api/v1/owner/transport/settlements/${id}/post`,
        1,
        { method: "POST", body: JSON.stringify(body) },
        true,
      ),
    transportVoidSettlement: (id: string) =>
      getJson<{ ok: boolean }>(
        `/api/v1/owner/transport/settlements/${id}/void`,
        1,
        { method: "POST", body: JSON.stringify({}) },
        true,
      ),
    transportSettlements: () =>
      getJson<{ ok: boolean; settlements: TransportSettlement[] }>(
        "/api/v1/owner/transport/settlements",
        2,
        undefined,
        true,
      ),
    transportMaintenance: () =>
      getJson<{
        ok: boolean;
        maintenance: Array<{
          id: string;
          vehicleLabel: string;
          costName: string;
          amountBdt: number;
          occurredAt: string;
          status: string;
        }>;
      }>("/api/v1/owner/transport/maintenance", 2, undefined, true),
    createTransportMaintenance: (body: Record<string, unknown>) =>
      getJson<{ ok: boolean }>("/api/v1/owner/transport/maintenance", 1, {
        method: "POST",
        body: JSON.stringify(body),
      }, true),
    transportLedger: () =>
      getJson<{
        ok: boolean;
        entries: Array<{
          id: string;
          kind: string;
          settlementId: string | null;
          maintenanceId: string | null;
          transaction: CashTransaction;
          settlement: TransportSettlement | null;
          maintenance: {
            id: string;
            status: string;
            costName: string;
            vehicleLabel: string | null;
          } | null;
        }>;
        settlements: TransportSettlement[];
      }>("/api/v1/owner/transport/ledger", 2, undefined, true),
    transportVoidMaintenance: (id: string) =>
      getJson<{ ok: boolean }>(
        `/api/v1/owner/transport/maintenance/${id}/void`,
        1,
        { method: "POST", body: JSON.stringify({}) },
        true,
      ),
  },
  publicTag: (companySlug: string, sku: string, batchCode: string) =>
    getJson<{
      ok: boolean;
      tag: {
        company: { name: string; phone: string | null; address: string | null };
        product: {
          name: string;
          nameBn: string | null;
          sku: string;
          size?: number | null;
          unit: string;
          unitLabel?: { en: string; bn: string };
          priceBdt: number;
          description: string | null;
        };
        batch: {
          batchCode: string;
          manufacturedAt: string;
          expiresAt: string | null;
          qtyRemaining: number;
          serialStart?: number | null;
          serialEnd?: number | null;
        };
      };
    }>(
      `/api/v1/tag/${encodeURIComponent(companySlug)}/${encodeURIComponent(sku)}/${encodeURIComponent(batchCode)}`,
    ),
  publicUnit: (companySlug: string, serialCode: string) =>
    getJson<{
      ok: boolean;
      unit: {
        serialNo: number;
        serialCode: string;
        status: string;
        soldAt: string | null;
        company: {
          name: string;
          phone: string | null;
          logoUrl?: string | null;
          brandPrimary?: string | null;
        };
        product: {
          name: string;
          nameBn: string | null;
          sku: string;
          size: number | null;
          unit: string;
          unitLabel: { en: string; bn: string };
          priceBdt: number;
          description: string | null;
          imageUrl: string | null;
        };
        batch: {
          batchCode: string;
          manufacturedAt: string;
          expiresAt: string | null;
          serialStart: number | null;
          serialEnd: number | null;
        };
      };
    }>(
      `/api/v1/unit/${encodeURIComponent(companySlug)}/${encodeURIComponent(serialCode)}`,
    ),
  publicInvoice: (companySlug: string, invoiceCode: string) =>
    getJson<{ ok: boolean; invoice: SalesInvoice }>(
      `/api/v1/invoice/${encodeURIComponent(companySlug)}/${encodeURIComponent(invoiceCode)}`,
    ),
  admin: {
    dashboard: () =>
      getJson<{
        ok: boolean;
        dashboard: {
          stats: {
            companies: number;
            users: number;
            buyers: number;
            products: number;
          };
        };
      }>("/api/v1/admin/dashboard", 2, undefined, true),
    companies: () =>
      getJson<{
        ok: boolean;
        companies: Array<{
          id: string;
          name: string;
          slug: string;
          phone: string | null;
          address: string | null;
          isActive: boolean;
          counts: { users: number; buyers: number; products: number };
          owner: { id: string; name: string; email: string } | null;
        }>;
      }>("/api/v1/admin/companies", 2, undefined, true),
    setCompanyActive: (id: string, isActive: boolean) =>
      getJson<{ ok: boolean }>(
        `/api/v1/admin/companies/${id}`,
        1,
        { method: "PATCH", body: JSON.stringify({ isActive }) },
        true,
      ),
  },
  sessionUser: getStoredUser,
};
