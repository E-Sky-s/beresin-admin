/**
 * ============================================================================
 * BERESIN — WEB ADMIN DASHBOARD (REACT + TYPESCRIPT + TAILWIND + RECHARTS)
 * ============================================================================
 * Panel kendali operasional untuk pengelola aplikasi Beresin:
 * 1. Ringkasan KPI & Grafik Tren Pesanan Mingguan
 * 2. Verifikasi KYC Mitra Baru (Periksa KTP, SKCK/Sertifikat, Setujui/Tolak)
 * 3. Pemantauan Pesanan Live & Intervensi Sengketa
 * 4. Manajemen Voucher Promo (Tambah, Aktifkan/Nonaktifkan, Hapus)
 * 5. Pengaturan Platform & Status Koneksi Supabase
 * ============================================================================
 */

import React, {
  useState,
  useCallback,
  useRef,
  Component,
  type ErrorInfo,
  type ReactNode,
} from "react";
import {
  LayoutDashboard,
  ShieldCheck,
  ClipboardList,
  TicketPercent,
  Settings,
  Search,
  Bell,
  Menu,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  TrendingUp,
  Users,
  Wallet,
  Star,
  AlertTriangle,
  Eye,
  Plus,
  Trash2,
  MapPin,
  FileText,
  Bike,
  Radio,
  Power,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

/* ============================================================================
 * 1. KONFIGURASI SUPABASE REST API (SIAP LIVE & FALLBACK DEMO)
 * ============================================================================ */
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
const IS_SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

async function supabaseAdminRequest<T = any>(
  path: string,
  options: { method?: string; body?: any } = {},
): Promise<{ data: T | null; error: string | null }> {
  if (!IS_SUPABASE_CONFIGURED) {
    return { data: null, error: "Mode Demo Lokal aktif" };
  }
  try {
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Prefer: "return=representation",
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return { data: null, error: json?.message || `HTTP ${res.status}` };
    }
    return { data: json as T, error: null };
  } catch (err: any) {
    return { data: null, error: err?.message || "Gagal menghubungi server" };
  }
}

/* ============================================================================
 * 2. TIPE DATA TYPESCRIPT (SELARAS DENGAN SKEMA SQL POSTGRESQL)
 * ============================================================================ */
type AdminTab = "overview" | "partners" | "orders" | "vouchers" | "settings";
type VerificationStatus = "pending" | "verified" | "rejected";
type OrderStatus =
  | "pending"
  | "accepted"
  | "working"
  | "completed"
  | "cancelled";

interface PartnerRecord {
  id: string;
  business_name: string;
  owner_name: string;
  phone: string;
  category_name: string;
  area: string;
  vehicle_info: string;
  ktp_number: string;
  skck_number: string;
  experience_years: number;
  verification_status: VerificationStatus;
  is_online: boolean;
  rating_avg: number;
  completed_jobs: number;
  registered_at: string;
  rejection_reason?: string;
}

interface OrderRecord {
  id: string;
  order_code: string;
  customer_name: string;
  partner_name: string;
  service_summary: string;
  address: string;
  total_amount: number;
  payment_method: "BeresPay" | "Tunai";
  is_emergency: boolean;
  status: OrderStatus;
  created_at: string;
  eta_minutes?: number;
}

interface VoucherRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_amount: number;
  min_order_amount: number;
  max_uses: number;
  current_uses: number;
  is_active: boolean;
}

/* ============================================================================
 * 3. DATA AWAL (SIMULASI OPERASIONAL BANJARMASIN)
 * ============================================================================ */
const WEEKLY_CHART_DATA = [
  { day: "Sen", orders: 42, revenue: 4850000 },
  { day: "Sel", orders: 51, revenue: 5920000 },
  { day: "Rab", orders: 48, revenue: 5410000 },
  { day: "Kam", orders: 64, revenue: 7350000 },
  { day: "Jum", orders: 59, revenue: 6890000 },
  { day: "Sab", orders: 86, revenue: 9840000 },
  { day: "Min", orders: 79, revenue: 9120000 },
];

const INITIAL_PARTNERS: PartnerRecord[] = [
  {
    id: "p-new-1",
    business_name: "Borneo Cool AC Service",
    owner_name: "M. Ridwan",
    phone: "0813-4890-1122",
    category_name: "Servis AC",
    area: "Banjarmasin Timur",
    vehicle_info: "Honda Vario 125 • DA 5512 XY",
    ktp_number: "6371021405910004",
    skck_number: "SKCK/YANMAS/482/XII/2026",
    experience_years: 6,
    verification_status: "pending",
    is_online: false,
    rating_avg: 0,
    completed_jobs: 0,
    registered_at: "10 menit lalu",
  },
  {
    id: "p-new-2",
    business_name: "Berkah Ledeng & Pompa",
    owner_name: "Syaiful Anwar",
    phone: "0852-4911-7788",
    category_name: "Ledeng & Pipa",
    area: "Banjarmasin Utara (Kayu Tangi)",
    vehicle_info: "Yamaha Gear • DA 3901 KL",
    ktp_number: "6371042208880002",
    skck_number: "SKCK/YANMAS/519/XII/2026",
    experience_years: 9,
    verification_status: "pending",
    is_online: false,
    rating_avg: 0,
    completed_jobs: 0,
    registered_at: "45 menit lalu",
  },
  {
    id: "p-1",
    business_name: "Ahmad Fauzi Teknik",
    owner_name: "Ahmad Fauzi",
    phone: "0812-5500-9911",
    category_name: "Servis AC",
    area: "Banjarmasin Tengah",
    vehicle_info: "Honda Vario • DA 4821 AB",
    ktp_number: "6371011002890001",
    skck_number: "SKCK/YANMAS/102/I/2026",
    experience_years: 8,
    verification_status: "verified",
    is_online: true,
    rating_avg: 4.9,
    completed_jobs: 420,
    registered_at: "12 Jan 2026",
  },
  {
    id: "p-2",
    business_name: "Cahaya Listrik Banjarmasin",
    owner_name: "Dedi Kurniawan",
    phone: "0811-5122-3344",
    category_name: "Listrik",
    area: "Banjarmasin Selatan",
    vehicle_info: "Yamaha NMAX • DA 6610 CD",
    ktp_number: "6371030509900003",
    skck_number: "SKCK/YANMAS/145/II/2026",
    experience_years: 7,
    verification_status: "verified",
    is_online: true,
    rating_avg: 4.8,
    completed_jobs: 295,
    registered_at: "03 Feb 2026",
  },
  {
    id: "p-3",
    business_name: "Tirtajaya Pipa & Ledeng",
    owner_name: "Hendra Saputra",
    phone: "0821-5333-8899",
    category_name: "Ledeng & Pipa",
    area: "Banjarbaru Utara",
    vehicle_info: "Honda Beat • DA 3190 EF",
    ktp_number: "6372051911930005",
    skck_number: "SKCK/YANMAS/211/III/2026",
    experience_years: 5,
    verification_status: "verified",
    is_online: true,
    rating_avg: 4.9,
    completed_jobs: 210,
    registered_at: "19 Mar 2026",
  },
];

const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: "ord-1",
    order_code: "BRS-2041",
    customer_name: "Andi Pratama",
    partner_name: "Ahmad Fauzi Teknik",
    service_summary: "Cuci AC Split (0.5 - 1 PK)",
    address: "Jl. Lambung Mangkurat No. 18, Banjarmasin Tengah",
    total_amount: 75000,
    payment_method: "BeresPay",
    is_emergency: false,
    status: "accepted",
    created_at: "14:05 WITA",
    eta_minutes: 9,
  },
  {
    id: "ord-2",
    order_code: "BRS-2042",
    customer_name: "Siti Rahmawati",
    partner_name: "Cahaya Listrik Banjarmasin",
    service_summary: "Atasi Korsleting & Ganti MCB",
    address: "Jl. A. Yani Km 4,5 Komp. Bunyamin",
    total_amount: 165000,
    payment_method: "BeresPay",
    is_emergency: true,
    status: "working",
    created_at: "13:42 WITA",
  },
  {
    id: "ord-3",
    order_code: "BRS-2043",
    customer_name: "Budi Santoso",
    partner_name: "Tirtajaya Pipa & Ledeng",
    service_summary: "Atasi Saluran Wastafel Mampet",
    address: "Jl. Hasan Basri, Kayu Tangi",
    total_amount: 110000,
    payment_method: "Tunai",
    is_emergency: false,
    status: "pending",
    created_at: "14:12 WITA",
  },
  {
    id: "ord-4",
    order_code: "BRS-2039",
    customer_name: "Dewi Lestari",
    partner_name: "Ahmad Fauzi Teknik",
    service_summary: "Tambah Freon R32 + Cuci AC",
    address: "Jl. Gatot Subroto No. 42",
    total_amount: 225000,
    payment_method: "BeresPay",
    is_emergency: false,
    status: "completed",
    created_at: "11:20 WITA",
  },
];

const INITIAL_VOUCHERS: VoucherRecord[] = [
  {
    id: "v1",
    code: "BERES15",
    title: "Diskon Jasa Pertama Rp 15.000",
    description: "Berlaku untuk semua layanan tanpa minimum transaksi.",
    discount_amount: 15000,
    min_order_amount: 0,
    max_uses: 500,
    current_uses: 214,
    is_active: true,
  },
  {
    id: "v2",
    code: "DINGIN20",
    title: "Hemat Servis AC Rp 20.000",
    description: "Khusus cuci AC, isi freon, dan perbaikan pendingin.",
    discount_amount: 20000,
    min_order_amount: 75000,
    max_uses: 300,
    current_uses: 148,
    is_active: true,
  },
  {
    id: "v3",
    code: "BERESPAY10",
    title: "Cashback BeresPay Rp 10.000",
    description: "Potongan langsung khusus pembayaran saldo BeresPay.",
    discount_amount: 10000,
    min_order_amount: 50000,
    max_uses: 1000,
    current_uses: 409,
    is_active: true,
  },
];

/* ============================================================================
 * 4. FUNGSI UTILITAS
 * ============================================================================ */
function formatRupiah(amount: number): string {
  return (
    "Rp " +
    Math.max(0, Math.round(amount))
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  );
}

function getVerificationBadge(status: VerificationStatus) {
  switch (status) {
    case "verified":
      return {
        label: "Terverifikasi",
        cls: "bg-sky-100 text-sky-700 border-sky-200",
      };
    case "rejected":
      return {
        label: "Ditolak",
        cls: "bg-rose-100 text-rose-700 border-rose-200",
      };
    default:
      return {
        label: "Menunggu KYC",
        cls: "bg-amber-100 text-amber-700 border-amber-200",
      };
  }
}

function getOrderStatusBadge(status: OrderStatus) {
  switch (status) {
    case "pending":
      return { label: "Menunggu Mitra", cls: "bg-amber-100 text-amber-700" };
    case "accepted":
      return { label: "Menuju Lokasi", cls: "bg-sky-100 text-sky-700" };
    case "working":
      return { label: "Dikerjakan", cls: "bg-indigo-100 text-indigo-700" };
    case "completed":
      return { label: "Selesai", cls: "bg-emerald-100 text-emerald-700" };
    default:
      return { label: "Dibatalkan", cls: "bg-rose-100 text-rose-700" };
  }
}

/* ============================================================================
 * 5. ERROR BOUNDARY
 * ============================================================================ */
class AdminErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error.message || "Kesalahan internal dashboard.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("AdminDashboard Error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
          <AlertTriangle className="w-12 h-12 text-sky-600 mb-3" />
          <h2 className="text-lg font-extrabold text-slate-900">
            Terjadi Kendala di Dashboard
          </h2>
          <p className="text-sm text-slate-500 mt-1 max-w-md">
            {this.state.message}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, message: "" })}
            className="mt-4 bg-sky-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl"
          >
            Muat Ulang Panel
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ============================================================================
 * 6. KOMPONEN UTAMA WEB ADMIN DASHBOARD
 * ============================================================================ */
function BeresinAdminPanel() {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // --- Data State ---
  const [partners, setPartners] = useState<PartnerRecord[]>(INITIAL_PARTNERS);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);
  const [vouchers, setVouchers] = useState<VoucherRecord[]>(INITIAL_VOUCHERS);

  // --- Filter & Search State ---
  const [partnerFilter, setPartnerFilter] = useState<
    "all" | VerificationStatus
  >("all");
  const [partnerSearch, setPartnerSearch] = useState<string>("");
  const [orderFilter, setOrderFilter] = useState<"all" | OrderStatus>("all");

  // --- Modal State ---
  const [inspectPartner, setInspectPartner] = useState<PartnerRecord | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState<string>("");
  const [showVoucherModal, setShowVoucherModal] = useState<boolean>(false);
  const [confirmDeleteVoucherId, setConfirmDeleteVoucherId] = useState<
    string | null
  >(null);

  // --- Form Voucher Baru ---
  const [newVoucher, setNewVoucher] = useState({
    code: "",
    title: "",
    description: "",
    discount_amount: "15000",
    min_order_amount: "50000",
    max_uses: "200",
  });

  // --- Pengaturan Platform ---
  const [platformSettings, setPlatformSettings] = useState({
    commissionPercent: 10,
    expressFee: 15000,
    defaultRadiusKm: 15,
    autoApproveVerifiedSkck: false,
  });

  // --- Toast Notification ---
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "info" | "warn";
  }>({
    visible: false,
    message: "",
    type: "success",
  });
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "info" | "warn" = "success") => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      setToast({ visible: true, message, type });
      toastTimer.current = setTimeout(() => {
        setToast((prev) => ({ ...prev, visible: false }));
      }, 3200);
    },
    [],
  );

  /* ==========================================================================
   * 7. AKSI ADMIN: VERIFIKASI MITRA, STATUS ORDER, VOUCHER
   * ========================================================================== */
  const handleVerifyPartner = async (
    partnerId: string,
    decision: "verified" | "rejected",
  ) => {
    if (decision === "rejected" && !rejectReason.trim()) {
      showToast("Masukkan alasan penolakan terlebih dahulu.", "warn");
      return;
    }

    if (IS_SUPABASE_CONFIGURED) {
      await supabaseAdminRequest(`/rest/v1/partners?id=eq.${partnerId}`, {
        method: "PATCH",
        body: { verification_status: decision },
      });
    }

    setPartners((prev) =>
      prev.map((p) =>
        p.id === partnerId
          ? {
              ...p,
              verification_status: decision,
              is_online: decision === "verified",
              rejection_reason:
                decision === "rejected" ? rejectReason.trim() : undefined,
            }
          : p,
      ),
    );

    const target = partners.find((p) => p.id === partnerId);
    setInspectPartner(null);
    setRejectReason("");
    showToast(
      decision === "verified"
        ? `Mitra "${target?.business_name}" resmi TERVERIFIKASI & aktif di aplikasi!`
        : `Pendaftaran "${target?.business_name}" ditolak.`,
      decision === "verified" ? "success" : "info",
    );
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    nextStatus: OrderStatus,
  ) => {
    if (IS_SUPABASE_CONFIGURED) {
      await supabaseAdminRequest(`/rest/v1/orders?id=eq.${orderId}`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)),
    );
    showToast(
      `Status pesanan diperbarui menjadi: ${getOrderStatusBadge(nextStatus).label}`,
      "success",
    );
  };

  const handleToggleVoucher = async (voucherId: string) => {
    const target = vouchers.find((v) => v.id === voucherId);
    if (!target) return;
    const nextActive = !target.is_active;

    if (IS_SUPABASE_CONFIGURED) {
      await supabaseAdminRequest(`/rest/v1/vouchers?id=eq.${voucherId}`, {
        method: "PATCH",
        body: { is_active: nextActive },
      });
    }
    setVouchers((prev) =>
      prev.map((v) =>
        v.id === voucherId ? { ...v, is_active: nextActive } : v,
      ),
    );
    showToast(
      `Voucher ${target.code} ${nextActive ? "diaktifkan" : "dinonaktifkan"}.`,
      "info",
    );
  };

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newVoucher.code.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanCode || !newVoucher.title.trim()) {
      showToast("Kode voucher dan judul promo wajib diisi.", "warn");
      return;
    }
    if (vouchers.some((v) => v.code === cleanCode)) {
      showToast("Kode voucher sudah digunakan.", "warn");
      return;
    }

    const created: VoucherRecord = {
      id: "v-" + Date.now(),
      code: cleanCode,
      title: newVoucher.title.trim(),
      description:
        newVoucher.description.trim() ||
        "Promo spesial untuk pengguna Beresin.",
      discount_amount: Number(newVoucher.discount_amount) || 10000,
      min_order_amount: Number(newVoucher.min_order_amount) || 0,
      max_uses: Number(newVoucher.max_uses) || 100,
      current_uses: 0,
      is_active: true,
    };

    if (IS_SUPABASE_CONFIGURED) {
      await supabaseAdminRequest("/rest/v1/vouchers", {
        method: "POST",
        body: {
          code: created.code,
          title: created.title,
          description: created.description,
          discount_amount: created.discount_amount,
          min_order_amount: created.min_order_amount,
          max_uses: created.max_uses,
          is_active: true,
        },
      });
    }

    setVouchers((prev) => [created, ...prev]);
    setShowVoucherModal(false);
    setNewVoucher({
      code: "",
      title: "",
      description: "",
      discount_amount: "15000",
      min_order_amount: "50000",
      max_uses: "200",
    });
    showToast(`Voucher ${created.code} berhasil diterbitkan!`, "success");
  };

  const handleDeleteVoucher = (voucherId: string) => {
    const target = vouchers.find((v) => v.id === voucherId);
    setVouchers((prev) => prev.filter((v) => v.id !== voucherId));
    setConfirmDeleteVoucherId(null);
    showToast(`Voucher ${target?.code || ""} telah dihapus.`, "info");
  };

  /* ==========================================================================
   * 8. KOMPUTASI KPI & FILTER DATA
   * ========================================================================== */
  const pendingPartnersCount = partners.filter(
    (p) => p.verification_status === "pending",
  ).length;
  const verifiedPartnersCount = partners.filter(
    (p) => p.verification_status === "verified",
  ).length;
  const activeOrdersCount = orders.filter((o) =>
    ["pending", "accepted", "working"].includes(o.status),
  ).length;
  const totalWeeklyRevenue = WEEKLY_CHART_DATA.reduce(
    (sum, d) => sum + d.revenue,
    0,
  );

  const filteredPartners = partners.filter((p) => {
    const matchStatus =
      partnerFilter === "all" || p.verification_status === partnerFilter;
    const q = partnerSearch.trim().toLowerCase();
    const matchQuery =
      !q ||
      p.business_name.toLowerCase().includes(q) ||
      p.owner_name.toLowerCase().includes(q) ||
      p.category_name.toLowerCase().includes(q) ||
      p.area.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const filteredOrders = orders.filter(
    (o) => orderFilter === "all" || o.status === orderFilter,
  );

  const navItems: { id: AdminTab; label: string; icon: any; badge?: number }[] =
    [
      { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
      {
        id: "partners",
        label: "Verifikasi Mitra",
        icon: ShieldCheck,
        badge: pendingPartnersCount,
      },
      {
        id: "orders",
        label: "Pesanan Live",
        icon: ClipboardList,
        badge: activeOrdersCount,
      },
      { id: "vouchers", label: "Voucher Promo", icon: TicketPercent },
      { id: "settings", label: "Pengaturan", icon: Settings },
    ];

  /* ==========================================================================
   * 9. RENDER HALAMAN BERDASARKAN TAB (SWITCH/CASE)
   * ========================================================================== */
  const renderMainContent = () => {
    switch (activeTab) {
      /* -------------------------------------------------------------------- */
      /* TAB 1: RINGKASAN (OVERVIEW)                                          */
      /* -------------------------------------------------------------------- */
      case "overview":
        return (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">
                    Omzet 7 Hari Terakhir
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
                    <Wallet className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-2">
                  {formatRupiah(totalWeeklyRevenue)}
                </p>
                <p className="text-xs font-semibold text-emerald-600 mt-1 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" /> +18,4% dari pekan lalu
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">
                    Mitra Terverifikasi
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-2">
                  {verifiedPartnersCount}
                </p>
                <button
                  onClick={() => {
                    setPartnerFilter("pending");
                    setActiveTab("partners");
                  }}
                  className="text-xs font-bold text-amber-600 hover:underline mt-1 flex items-center gap-1"
                >
                  <Clock className="w-3.5 h-3.5" /> {pendingPartnersCount}{" "}
                  menunggu verifikasi KYC
                </button>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">
                    Pesanan Aktif Live
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                    <Radio className="w-4 h-4 animate-pulse" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-2">
                  {activeOrdersCount}
                </p>
                <p className="text-xs font-medium text-slate-500 mt-1">
                  Termasuk{" "}
                  {
                    orders.filter(
                      (o) => o.is_emergency && o.status !== "completed",
                    ).length
                  }{" "}
                  order darurat 24J
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">
                    Rating Kepuasan
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                    <Star className="w-4 h-4 fill-amber-500" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-2">
                  4.88 / 5.0
                </p>
                <p className="text-xs font-medium text-slate-500 mt-1">
                  Dari 925 ulasan terverifikasi
                </p>
              </div>
            </div>

            {/* Grafik & Antrean KYC */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Grafik Recharts */}
              <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Tren Nilai Transaksi Mingguan
                    </h2>
                    <p className="text-xs text-slate-500">
                      Area Banjarmasin & Banjarbaru
                    </p>
                  </div>
                  <span className="text-xs font-bold text-sky-700 bg-sky-50 px-3 py-1 rounded-full">
                    429 Total Order
                  </span>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={WEEKLY_CHART_DATA}
                      margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="skyGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#0ea5e9"
                            stopOpacity={0.35}
                          />
                          <stop
                            offset="95%"
                            stopColor="#0ea5e9"
                            stopOpacity={0.02}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e2e8f0"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="day"
                        tick={{ fontSize: 12, fill: "#64748b" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(v) => `${(v / 1000000).toFixed(0)}jt`}
                        tick={{ fontSize: 12, fill: "#64748b" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(value: any) => [
                          formatRupiah(Number(value)),
                          "Omzet",
                        ]}
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          fontSize: "12px",
                          fontWeight: 700,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#0284c7"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#skyGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Antrean Verifikasi KYC Cepat */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Antrean Verifikasi KYC
                  </h2>
                  <button
                    onClick={() => setActiveTab("partners")}
                    className="text-xs font-bold text-sky-600 hover:underline"
                  >
                    Lihat Semua
                  </button>
                </div>

                {pendingPartnersCount === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
                    <CheckCircle2 className="w-10 h-10 text-sky-500 mb-2" />
                    <p className="text-sm font-bold text-slate-800">
                      Semua Antrean Beres!
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tidak ada pendaftaran mitra yang menunggu verifikasi.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 flex-1">
                    {partners
                      .filter((p) => p.verification_status === "pending")
                      .map((p) => (
                        <div
                          key={p.id}
                          className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 flex flex-col gap-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-extrabold text-slate-900">
                                {p.business_name}
                              </p>
                              <p className="text-[11px] text-slate-600">
                                {p.owner_name} • {p.category_name}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full shrink-0">
                              {p.registered_at}
                            </span>
                          </div>
                          <button
                            onClick={() => setInspectPartner(p)}
                            className="w-full bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" /> Periksa KTP & SKCK
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      /* -------------------------------------------------------------------- */
      /* TAB 2: VERIFIKASI MITRA (KYC)                                        */
      /* -------------------------------------------------------------------- */
      case "partners":
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "all", label: `Semua (${partners.length})` },
                    {
                      id: "pending",
                      label: `Menunggu KYC (${pendingPartnersCount})`,
                    },
                    {
                      id: "verified",
                      label: `Terverifikasi (${verifiedPartnersCount})`,
                    },
                    { id: "rejected", label: "Ditolak" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setPartnerFilter(tab.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                      partnerFilter === tab.id
                        ? "bg-sky-500 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={partnerSearch}
                  onChange={(e) => setPartnerSearch(e.target.value)}
                  placeholder="Cari nama usaha, pemilik, area..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      <th className="py-3.5 px-4">Mitra & Pemilik</th>
                      <th className="py-3.5 px-4">Kategori & Area</th>
                      <th className="py-3.5 px-4">Dokumen KYC</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredPartners.map((p) => {
                      const badge = getVerificationBadge(p.verification_status);
                      return (
                        <tr
                          key={p.id}
                          className="hover:bg-sky-50/30 transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <p className="font-extrabold text-slate-900">
                              {p.business_name}
                            </p>
                            <p className="text-slate-500">
                              {p.owner_name} • {p.phone}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-800">
                              {p.category_name}
                            </p>
                            <p className="text-slate-500 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3 text-sky-500" />{" "}
                              {p.area}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-mono text-[11px] text-slate-700">
                              KTP: {p.ktp_number}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {p.experience_years} thn pengalaman
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => setInspectPartner(p)}
                              className="bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              {p.verification_status === "pending"
                                ? "Verifikasi"
                                : "Detail"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredPartners.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-10 text-center text-slate-400 font-medium"
                        >
                          Tidak ada data mitra yang cocok dengan filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      /* -------------------------------------------------------------------- */
      /* TAB 3: PEMANTAUAN PESANAN LIVE                                       */
      /* -------------------------------------------------------------------- */
      case "orders":
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "all", label: "Semua Order" },
                    { id: "pending", label: "Menunggu" },
                    { id: "accepted", label: "Menuju Lokasi" },
                    { id: "working", label: "Dikerjakan" },
                    { id: "completed", label: "Selesai" },
                    { id: "cancelled", label: "Dibatalkan" },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    onClick={() => setOrderFilter(st.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                      orderFilter === st.id
                        ? "bg-sky-500 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <span className="text-xs font-bold text-sky-600 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 animate-pulse" /> Sinkronisasi
                Realtime Aktif
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredOrders.map((order) => {
                const badge = getOrderStatusBadge(order.status);
                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-slate-900">
                            {order.order_code}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            • {order.created_at}
                          </span>
                          {order.is_emergency && (
                            <span className="bg-rose-100 text-rose-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                              DARURAT 24J
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">
                            Pelanggan
                          </p>
                          <p className="font-extrabold text-slate-900 mt-0.5">
                            {order.customer_name}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">
                            Mitra Jasa
                          </p>
                          <p className="font-extrabold text-sky-700 mt-0.5">
                            {order.partner_name}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 bg-slate-50 rounded-xl p-3 text-xs space-y-1">
                        <p className="font-bold text-slate-800">
                          {order.service_summary}
                        </p>
                        <p className="text-slate-500 flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
                          <span>{order.address}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 block">
                          Total ({order.payment_method})
                        </span>
                        <span className="text-sm font-extrabold text-slate-900">
                          {formatRupiah(order.total_amount)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {order.status === "pending" && (
                          <button
                            onClick={() =>
                              handleUpdateOrderStatus(order.id, "accepted")
                            }
                            className="bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold px-3 py-2 rounded-xl"
                          >
                            Tugaskan Mitra
                          </button>
                        )}
                        {order.status === "accepted" && (
                          <button
                            onClick={() =>
                              handleUpdateOrderStatus(order.id, "working")
                            }
                            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 py-2 rounded-xl"
                          >
                            Tandai Bekerja
                          </button>
                        )}
                        {order.status === "working" && (
                          <button
                            onClick={() =>
                              handleUpdateOrderStatus(order.id, "completed")
                            }
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2 rounded-xl"
                          >
                            Selesaikan
                          </button>
                        )}
                        {["pending", "accepted", "working"].includes(
                          order.status,
                        ) && (
                          <button
                            onClick={() =>
                              handleUpdateOrderStatus(order.id, "cancelled")
                            }
                            className="bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold px-3 py-2 rounded-xl"
                          >
                            Batalkan
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      /* -------------------------------------------------------------------- */
      /* TAB 4: MANAJEMEN VOUCHER PROMO                                       */
      /* -------------------------------------------------------------------- */
      case "vouchers":
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Daftar Voucher Promo Aktif
                </h2>
                <p className="text-xs text-slate-500">
                  Voucher yang aktif otomatis tampil di halaman Promo aplikasi
                  pelanggan
                </p>
              </div>
              <button
                onClick={() => setShowVoucherModal(true)}
                className="bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-sm shrink-0"
              >
                <Plus className="w-4 h-4" /> Buat Voucher
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {vouchers.map((v) => {
                const progress = Math.min(
                  100,
                  Math.round((v.current_uses / v.max_uses) * 100),
                );
                return (
                  <div
                    key={v.id}
                    className={`bg-white rounded-2xl p-5 border shadow-2xs transition-all ${
                      v.is_active
                        ? "border-sky-200"
                        : "border-slate-200 opacity-75"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="bg-sky-100 text-sky-700 font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg">
                        {v.code}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleToggleVoucher(v.id)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                            v.is_active
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          {v.is_active ? "Aktif" : "Nonaktif"}
                        </button>
                        <button
                          onClick={() => setConfirmDeleteVoucherId(v.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Hapus Voucher"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-sm font-extrabold text-slate-900 mt-3">
                      {v.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {v.description}
                    </p>

                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Potongan</span>
                        <span className="font-extrabold text-sky-600">
                          {formatRupiah(v.discount_amount)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Min. Transaksi</span>
                        <span className="font-bold text-slate-800">
                          {v.min_order_amount === 0
                            ? "Tanpa Minimum"
                            : formatRupiah(v.min_order_amount)}
                        </span>
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-500">Kuota Terpakai</span>
                          <span className="font-bold text-slate-700">
                            {v.current_uses} / {v.max_uses} ({progress}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-sky-500 rounded-full"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );

      /* -------------------------------------------------------------------- */
      /* TAB 5: PENGATURAN PLATFORM                                           */
      /* -------------------------------------------------------------------- */
      case "settings":
        return (
          <div className="max-w-2xl space-y-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Pengaturan Bisnis Beresin
                </h2>
                <p className="text-xs text-slate-500">
                  Atur komisi platform, biaya prioritas darurat, dan radius
                  pencarian GPS
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Komisi Platform (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={platformSettings.commissionPercent}
                    onChange={(e) =>
                      setPlatformSettings({
                        ...platformSettings,
                        commissionPercent: Number(e.target.value),
                      })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Biaya Express (Rp)
                  </label>
                  <input
                    type="number"
                    step={5000}
                    value={platformSettings.expressFee}
                    onChange={(e) =>
                      setPlatformSettings({
                        ...platformSettings,
                        expressFee: Number(e.target.value),
                      })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Radius GPS (km)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={platformSettings.defaultRadiusKm}
                    onChange={(e) =>
                      setPlatformSettings({
                        ...platformSettings,
                        defaultRadiusKm: Number(e.target.value),
                      })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() =>
                    showToast(
                      "Pengaturan platform berhasil disimpan!",
                      "success",
                    )
                  }
                  className="bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl"
                >
                  Simpan Perubahan
                </button>
              </div>
            </div>

            <div className="bg-slate-900 text-white rounded-2xl p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold text-sky-400 uppercase tracking-wider">
                  Status Database PostgreSQL / Supabase
                </p>
                <p className="text-sm font-bold mt-1">
                  {IS_SUPABASE_CONFIGURED
                    ? "Terhubung ke Supabase Live"
                    : "Mode Demo Lokal (Siap Dihubungkan)"}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Isi konstanta SUPABASE_URL & SUPABASE_ANON_KEY untuk
                  menyinkronkan data asli.
                </p>
              </div>
              <RefreshCw className="w-6 h-6 text-sky-400 shrink-0" />
            </div>
          </div>
        );
    }
  };

  /* ==========================================================================
   * 10. LAYOUT SHELL DASHBOARD (SIDEBAR + TOPBAR + MODALS)
   * ========================================================================== */
  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-800 flex font-sans">
      {/* Toast Notification */}
      {toast.visible && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl text-white text-xs font-bold flex items-center gap-2 max-w-sm ${
            toast.type === "warn"
              ? "bg-amber-600"
              : toast.type === "info"
                ? "bg-slate-800"
                : "bg-sky-600"
          }`}
        >
          <Bell className="w-4 h-4 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex w-64 bg-slate-900 text-white flex-col shrink-0">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center font-extrabold text-lg shadow-lg">
            B
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight">
              Beresin Admin
            </h1>
            <p className="text-[11px] text-sky-400 font-semibold">
              Pusat Kendali Operasional
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const IconComp = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? "bg-sky-500 text-white shadow-md shadow-sky-500/20"
                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                <span className="flex items-center gap-3">
                  <IconComp className="w-4 h-4" />
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      active
                        ? "bg-white text-sky-600"
                        : "bg-rose-500 text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800/80 rounded-xl p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-400 font-extrabold flex items-center justify-center text-xs">
              SA
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                Super Admin
              </p>
              <p className="text-[10px] text-slate-400 truncate">
                Banjarmasin HQ
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 bg-slate-900 text-white flex flex-col z-50 h-full">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <span className="text-base font-extrabold text-sky-400">
                Beresin Admin
              </span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const IconComp = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold ${
                      active
                        ? "bg-sky-500 text-white"
                        : "text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <IconComp className="w-4 h-4" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="bg-rose-500 text-white px-2 py-0.5 rounded-full text-[10px]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Area Konten Kanan */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="bg-white border-b border-slate-200/80 px-4 lg:px-8 py-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-base lg:text-lg font-extrabold text-slate-900">
                {navItems.find((i) => i.id === activeTab)?.label}
              </h2>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Kelola mitra terverifikasi, pesanan realtime, dan promo Beresin
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
              {IS_SUPABASE_CONFIGURED ? "Supabase Live" : "Demo Interaktif"}
            </span>
          </div>
        </header>

        {/* Konten Utama */}
        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          {renderMainContent()}
        </main>
      </div>

      {/* ==================================================================== */}
      {/* MODAL 1: INSPEKSI DOKUMEN KYC MITRA                                  */}
      {/* ==================================================================== */}
      {inspectPartner && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-sky-500 to-blue-600 text-white">
              <div>
                <h3 className="text-base font-extrabold">
                  Pemeriksaan Dokumen KYC Mitra
                </h3>
                <p className="text-xs text-sky-100">
                  {inspectPartner.business_name}
                </p>
              </div>
              <button
                onClick={() => {
                  setInspectPartner(null);
                  setRejectReason("");
                }}
                className="p-1.5 bg-white/20 hover:bg-white/30 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 p-3 rounded-xl">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    Pemilik
                  </p>
                  <p className="font-extrabold text-slate-900 mt-0.5">
                    {inspectPartner.owner_name}
                  </p>
                  <p className="text-slate-500">{inspectPartner.phone}</p>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    Kategori & Area
                  </p>
                  <p className="font-extrabold text-slate-900 mt-0.5">
                    {inspectPartner.category_name}
                  </p>
                  <p className="text-slate-500">{inspectPartner.area}</p>
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl flex items-center gap-3 text-xs">
                <Bike className="w-5 h-5 text-sky-600 shrink-0" />
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    Kendaraan Operasional
                  </p>
                  <p className="font-bold text-slate-800">
                    {inspectPartner.vehicle_info}
                  </p>
                </div>
              </div>

              {/* Simulasi Kartu Dokumen KTP & SKCK */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="border-2 border-dashed border-sky-200 bg-sky-50/50 rounded-2xl p-4">
                  <div className="flex items-center gap-2 text-sky-700 font-extrabold text-xs mb-2">
                    <FileText className="w-4 h-4" /> Foto e-KTP Asli
                  </div>
                  <p className="font-mono text-xs font-bold text-slate-800">
                    NIK: {inspectPartner.ktp_number}
                  </p>
                  <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                    ✓ Foto jelas & sesuai wajah selfie
                  </p>
                </div>
                <div className="border-2 border-dashed border-sky-200 bg-sky-50/50 rounded-2xl p-4">
                  <div className="flex items-center gap-2 text-sky-700 font-extrabold text-xs mb-2">
                    <ShieldCheck className="w-4 h-4" /> SKCK / Sertifikat
                  </div>
                  <p className="font-mono text-[11px] font-bold text-slate-800 break-all">
                    {inspectPartner.skck_number}
                  </p>
                  <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                    ✓ Masa berlaku aktif
                  </p>
                </div>
              </div>

              {inspectPartner.verification_status === "pending" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Catatan Penolakan (isi hanya jika menolak)
                  </label>
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Contoh: Foto KTP buram, mohon unggah ulang..."
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-rose-400"
                  />
                </div>
              )}
            </div>

            {inspectPartner.verification_status === "pending" && (
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex gap-3">
                <button
                  onClick={() =>
                    handleVerifyPartner(inspectPartner.id, "rejected")
                  }
                  className="flex-1 bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-extrabold py-3 rounded-xl flex items-center justify-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" /> Tolak
                </button>
                <button
                  onClick={() =>
                    handleVerifyPartner(inspectPartner.id, "verified")
                  }
                  className="flex-1 bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold py-3 rounded-xl flex items-center justify-center gap-1.5 shadow-md"
                >
                  <CheckCircle2 className="w-4 h-4" /> Setujui & Verifikasi
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 2: BUAT VOUCHER PROMO BARU                                     */}
      {/* ==================================================================== */}
      {showVoucherModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                Buat Voucher Promo Baru
              </h3>
              <button
                onClick={() => setShowVoucherModal(false)}
                className="p-1.5 bg-slate-100 rounded-full text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateVoucher} className="p-6 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kode Voucher
                </label>
                <input
                  type="text"
                  required
                  value={newVoucher.code}
                  onChange={(e) =>
                    setNewVoucher({ ...newVoucher, code: e.target.value })
                  }
                  placeholder="Contoh: HEMAT25"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-mono uppercase focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Judul Promo
                </label>
                <input
                  type="text"
                  required
                  value={newVoucher.title}
                  onChange={(e) =>
                    setNewVoucher({ ...newVoucher, title: e.target.value })
                  }
                  placeholder="Contoh: Diskon Akhir Pekan Rp 25.000"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Deskripsi Singkat
                </label>
                <input
                  type="text"
                  value={newVoucher.description}
                  onChange={(e) =>
                    setNewVoucher({
                      ...newVoucher,
                      description: e.target.value,
                    })
                  }
                  placeholder="Berlaku untuk semua layanan rumah tangga."
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Diskon (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    value={newVoucher.discount_amount}
                    onChange={(e) =>
                      setNewVoucher({
                        ...newVoucher,
                        discount_amount: e.target.value,
                      })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Min. Order
                  </label>
                  <input
                    type="number"
                    value={newVoucher.min_order_amount}
                    onChange={(e) =>
                      setNewVoucher({
                        ...newVoucher,
                        min_order_amount: e.target.value,
                      })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Kuota
                  </label>
                  <input
                    type="number"
                    value={newVoucher.max_uses}
                    onChange={(e) =>
                      setNewVoucher({ ...newVoucher, max_uses: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-2 bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold py-3 rounded-xl shadow-md"
              >
                Terbitkan Voucher Sekarang
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 3: KONFIRMASI HAPUS VOUCHER                                    */}
      {/* ==================================================================== */}
      {confirmDeleteVoucherId && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-slate-900">
              Hapus Voucher Ini?
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Voucher yang dihapus tidak lagi bisa digunakan pelanggan saat
              checkout.
            </p>
            <div className="flex gap-2.5 mt-5">
              <button
                onClick={() => setConfirmDeleteVoucherId(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl"
              >
                Batal
              </button>
              <button
                onClick={() => handleDeleteVoucher(confirmDeleteVoucherId)}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold py-2.5 rounded-xl"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AdminErrorBoundary>
      <BeresinAdminPanel />
    </AdminErrorBoundary>
  );
}
