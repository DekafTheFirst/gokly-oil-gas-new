import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Building2,
  ClipboardCheck,
  Factory,
  GraduationCap,
  History,
  MapPin,
  Plus,
  Receipt,
  Search,
  ScrollText,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { AdminPageShell } from "@/components/educert/AdminPageShell";
import {
  fetchTrainingBatches,
  fetchTrainingBatchStats,
  type TrainingBatchListItem,
  type TrainingBatchStats,
} from "@/lib/training-batches";
import {
  fetchEngagements,
  fetchEngagementStats,
  type EngagementRecord,
  type EngagementStats,
} from "@/lib/engagements";
import { fetchAllUsers } from "@/lib/users";
import { fetchAllCertificates, type Certificate } from "@/lib/certificates";
import { fetchAnalyticsSeries, type AnalyticsGranularity, type AnalyticsPoint } from "@/lib/analytics";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

function formatMoney(amount: number | string | null | undefined, currency = "NGN") {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: currency || "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short" }).format(date);
}

function formatDateRange(start: string | null, end: string | null) {
  const s = formatDate(start);
  const e = formatDate(end);
  if (s && e) return s === e ? s : `${s}–${e}`;
  return s || e || "TBC";
}

function timeAgo(value: string) {
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.max(1, Math.floor((Date.now() - then) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value) || "";
}

const BATCH_STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-800 border-emerald-200/60",
  UPCOMING: "bg-blue-50 text-blue-800 border-blue-200/60",
  DRAFT: "bg-slate-100 text-slate-700 border-slate-200",
  COMPLETED: "bg-slate-100 text-slate-600 border-slate-200",
  CANCELLED: "bg-red-50 text-red-700 border-red-200/60",
};

const BATCH_DOT: Record<string, string> = {
  ACTIVE: "bg-emerald-500",
  UPCOMING: "bg-blue-500",
  DRAFT: "bg-slate-400",
  COMPLETED: "bg-slate-300",
  CANCELLED: "bg-red-400",
};

const PAYMENT_STYLES: Record<string, { label: string; cls: string }> = {
  PAID: { label: "Settled", cls: "bg-emerald-50 text-emerald-700 border-emerald-200/50" },
  PENDING: { label: "Pending", cls: "bg-amber-50 text-amber-700 border-amber-200/50" },
  UNPAID: { label: "Unpaid", cls: "bg-slate-100 text-slate-700 border-slate-200" },
};

function PanelHeader({ icon: Icon, title, aside }: { icon: typeof GraduationCap; title: string; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-3.5 py-2.5">
      <div className="flex items-center gap-1.5">
        <Icon className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">{title}</h2>
      </div>
      {aside}
    </div>
  );
}

const cardCls = "rounded-lg border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden";
const kpiCls = "flex flex-col justify-between gap-2 rounded-lg border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all hover:border-slate-300";

export default function Admin() {
  const [batches, setBatches] = useState<TrainingBatchListItem[]>([]);
  const [batchStats, setBatchStats] = useState<TrainingBatchStats | null>(null);
  const [engagements, setEngagements] = useState<EngagementRecord[]>([]);
  const [engagementStats, setEngagementStats] = useState<EngagementStats | null>(null);
  const [traineeCount, setTraineeCount] = useState<number | null>(null);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [revenueAnalytics, setRevenueAnalytics] = useState<AnalyticsPoint[]>([]);
  const [revenueGranularity, setRevenueGranularity] = useState<AnalyticsGranularity>("month");
  const [growthAnalytics, setGrowthAnalytics] = useState<AnalyticsPoint[]>([]);
  const [growthGranularity, setGrowthGranularity] = useState<AnalyticsGranularity>("month");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      fetchTrainingBatches(1, 8),
      fetchTrainingBatchStats(),
      fetchEngagements(1, 50),
      fetchEngagementStats(),
      fetchAllUsers(1, 1, "", "TRAINEE"),
      fetchAllCertificates(1, 5),
    ]).then(([batchesRes, batchStatsRes, engRes, engStatsRes, usersRes, certsRes]) => {
      if (!active) return;
      if (batchesRes.status === "fulfilled") setBatches(batchesRes.value.batches || []);
      if (batchStatsRes.status === "fulfilled") setBatchStats(batchStatsRes.value.stats);
      if (engRes.status === "fulfilled") setEngagements(engRes.value.engagements || []);
      if (engStatsRes.status === "fulfilled") setEngagementStats(engStatsRes.value.stats);
      if (usersRes.status === "fulfilled") {
        setTraineeCount(usersRes.value.counts?.TRAINEE ?? usersRes.value.trainee_stats?.total ?? null);
      }
      if (certsRes.status === "fulfilled") setCertificates(certsRes.value.certificates || []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchAnalyticsSeries(revenueGranularity)
      .then((data) => {
        if (active) setRevenueAnalytics(data.series || []);
      })
      .catch(() => {
        if (active) setRevenueAnalytics([]);
      });
    return () => {
      active = false;
    };
  }, [revenueGranularity]);

  useEffect(() => {
    let active = true;
    fetchAnalyticsSeries(growthGranularity)
      .then((data) => {
        if (active) setGrowthAnalytics(data.series || []);
      })
      .catch(() => {
        if (active) setGrowthAnalytics([]);
      });
    return () => {
      active = false;
    };
  }, [growthGranularity]);

  const paidTotal = useMemo(
    () => engagements.filter((e) => e.payment_status === "PAID").reduce((sum, e) => sum + Number(e.total_amount || 0), 0),
    [engagements],
  );

  const featuredBatches = useMemo(
    () =>
      batches
        .filter((b) => b.status !== "COMPLETED" && b.status !== "CANCELLED")
        .sort((a, b) => (a.start_date || "9999").localeCompare(b.start_date || "9999"))
        .slice(0, 6),
    [batches],
  );

  const featuredEngagements = engagements.slice(0, 3);

  const locations = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of batches) {
      if (!b.location) continue;
      map.set(b.location, (map.get(b.location) || 0) + 1);
    }
    return [...map.entries()].slice(0, 4);
  }, [batches]);

  const paymentBreakdown = useMemo(() => {
    const counts = { PAID: 0, PENDING: 0, UNPAID: 0 };
    for (const e of engagements) {
      const key = (e.payment_status || "UNPAID") as keyof typeof counts;
      if (key in counts) counts[key] += 1;
    }
    return counts;
  }, [engagements]);

  const kpis = [
    {
      label: "Total Committed",
      value: formatMoney(engagementStats?.total_committed, "NGN"),
      sub: [
        engagementStats ? `${engagementStats.active_count} active` : null,
        engagementStats && engagementStats.outstanding_count > 0 ? `${engagementStats.outstanding_count} outstanding` : null,
      ].filter(Boolean).join(" • ") || "—",
      icon: Wallet,
      iconCls: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Active Batches",
      value: batchStats ? String(batchStats.active_count + batchStats.upcoming_count) : "—",
      sub: batchStats
        ? `${batchStats.active_count} in-session • ${batchStats.upcoming_count + batchStats.draft_count} staged`
        : "—",
      icon: GraduationCap,
      iconCls: "bg-slate-100 text-slate-700",
    },
    {
      label: "Total Trainees",
      value: traineeCount !== null ? traineeCount.toLocaleString() : "—",
      sub: batchStats && batchStats.waitlist_count > 0 ? `${batchStats.waitlist_count} on batch waitlists` : "—",
      icon: Users,
      iconCls: "bg-blue-50 text-blue-700",
    },
    {
      label: "Revenue Received",
      value: formatMoney(paidTotal, "NGN"),
      sub: `${paymentBreakdown.PAID} engagements settled`,
      icon: BadgeCheck,
      iconCls: "bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <AdminPageShell withSidebar searchPlaceholder="Search certification, batch, trainee...">
      <main className="min-h-screen bg-[#f8fafc]">
        <div className="mx-auto flex w-full max-w-[1460px] flex-col gap-4 px-4 lg:px-7 py-5">
          {/* Header */}
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200/60 pb-1 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Operations Dashboard</h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/60 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-700">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-600" />
                  Live Operations
                </span>
              </div>
              <p className="text-[13px] text-slate-500">
                Monitor active training batches, client engagements, and trainee progress.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                to="/training/trainees/create"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] font-medium text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <UserPlus className="h-[15px] w-[15px] text-slate-500" /> Quick Enroll
              </Link>
              <Link
                to="/training/certificate-management"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] font-medium text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <ClipboardCheck className="h-[15px] w-[15px] text-slate-500" /> Certificates
              </Link>
              <Link
                to="/training/organization-management/create"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] font-medium text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <Building2 className="h-[15px] w-[15px] text-slate-500" /> New Organization
              </Link>
              <Link
                to="/training/batches/create"
                className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800"
              >
                <Plus className="h-[15px] w-[15px]" /> Create Batch
              </Link>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi) => (
              <div key={kpi.label} className={kpiCls}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{kpi.label}</span>
                  <div className={`flex h-6 w-6 items-center justify-center rounded-md ${kpi.iconCls}`}>
                    <kpi.icon className="h-[15px] w-[15px]" />
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold tracking-tight text-slate-900">
                    {loading ? <span className="inline-block h-6 w-16 animate-pulse rounded bg-slate-100" /> : kpi.value}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">{kpi.sub}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Analytics */}
          <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-2">
            <section className={cardCls}>
              <PanelHeader
                icon={TrendingUp}
                title="Revenue Collected"
                aside={
                  <div className="flex items-center gap-1">
                    {(["day", "month", "quarter", "year"] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setRevenueGranularity(g)}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold capitalize transition-colors ${
                          revenueGranularity === g ? "bg-emerald-700 text-white" : "text-slate-500 hover:bg-slate-100"
                        }`}
                      >
                        {g === "day" ? "Day" : g === "month" ? "Month" : g === "quarter" ? "Quarter" : "Year"}
                      </button>
                    ))}
                  </div>
                }
              />
              <div className="h-80 p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueAnalytics} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={(v: number) => `₦${v >= 1000000 ? `${(v / 1000000).toFixed(1)}m` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                    <Tooltip
                      formatter={(value) => [`₦${Number(value).toLocaleString()}`, "Revenue"]}
                      contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}
                    />
                    <Bar dataKey="revenue" fill="#1b7a43" radius={[3, 3, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className={cardCls}>
              <PanelHeader
                icon={Users}
                title="New Trainees & Courses"
                aside={
                  <div className="flex items-center gap-1">
                    {(["day", "month", "quarter", "year"] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGrowthGranularity(g)}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold capitalize transition-colors ${
                          growthGranularity === g ? "bg-emerald-700 text-white" : "text-slate-500 hover:bg-slate-100"
                        }`}
                      >
                        {g === "day" ? "Day" : g === "month" ? "Month" : g === "quarter" ? "Quarter" : "Year"}
                      </button>
                    ))}
                  </div>
                }
              />
              <div className="h-80 p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={growthAnalytics} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                    <Line type="monotone" dataKey="trainees" name="Trainees" stroke="#2563eb" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="courses" name="Courses" stroke="#d97706" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Main grid */}
          <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-12">
            {/* Left column */}
            <div className="flex flex-col gap-3.5 lg:col-span-8">
              {/* Training Batches */}
              <section className={cardCls}>
                <PanelHeader
                  icon={GraduationCap}
                  title="Training Batches"
                  aside={
                    <Link to="/training/batches" className="flex items-center gap-0.5 text-xs font-semibold text-primary transition-colors hover:text-emerald-800">
                      View All <ArrowRight className="h-[13px] w-[13px]" />
                    </Link>
                  }
                />
                <div className="flex flex-col divide-y divide-slate-100">
                  {featuredBatches.length === 0 && !loading ? (
                    <p className="px-3.5 py-6 text-center text-xs text-slate-400">No upcoming or active batches.</p>
                  ) : (
                    featuredBatches.map((batch) => {
                      const capacity = batch.capacity && batch.capacity > 0 ? batch.capacity : null;
                      const pct = capacity ? Math.min(100, Math.round((batch.enrolled_count / capacity) * 100)) : 0;
                      const full = capacity !== null && batch.enrolled_count >= capacity;
                      return (
                        <div key={batch.id} className="flex flex-col justify-between gap-2 px-3.5 py-2.5 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 flex-col">
                            
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-semibold text-slate-900">{batch.course_title || batch.name}</span>
                              
                              <span className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${BATCH_STATUS_STYLES[batch.status] || BATCH_STATUS_STYLES.DRAFT}`}>
                                {batch.status}
                              </span>

                              <span className="w-fit rounded border border-slate-200 bg-slate-100 px-1 py-px font-mono text-[8px] font-[900] leading-4 text-slate-700">
                              {batch.batch_code || `#${batch.id.slice(0, 6)}`}
                            </span>
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-slate-500">
                              <span>{formatDateRange(batch.start_date, batch.end_date)}</span>
                              {batch.location && (
                                <>
                                  <span className="text-slate-300">•</span>
                                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{batch.location}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                            <div className="flex flex-col sm:text-right">
                              <span className="text-[13px] font-semibold text-slate-800">
                                {batch.enrolled_count}{capacity ? `/${capacity}` : ""} Seats
                              </span>
                              {capacity && (
                                <div className="mt-0.5 h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className={`h-full rounded-full ${full ? "bg-amber-500" : "bg-primary"}`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              )}
                            </div>
                            <Link
                              to={`/training/batches/${batch.id}`}
                              className="rounded bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/80"
                            >
                              Roster
                            </Link>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Client Engagements */}
              <section className={cardCls}>
                <PanelHeader
                  icon={Building2}
                  title="Client Engagements"
                  aside={
                    <Link to="/training/engagement-management" className="flex items-center gap-1 text-xs font-semibold text-primary transition-colors hover:text-emerald-800">
                      <Receipt className="h-3.5 w-3.5" /> View All Engagements
                    </Link>
                  }
                />
                <div className="grid grid-cols-1 gap-2.5 p-3 md:grid-cols-3">
                  {featuredEngagements.length === 0 && !loading ? (
                    <p className="col-span-3 py-4 text-center text-xs text-slate-400">No client engagements yet.</p>
                  ) : (
                    featuredEngagements.map((eng) => {
                      const pay = PAYMENT_STYLES[eng.payment_status || "UNPAID"] || PAYMENT_STYLES.UNPAID;
                      return (
                        <Link
                          key={eng.id}
                          to={`/training/engagement-management/${eng.id}`}
                          className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/40 p-3 transition-all hover:border-slate-300 hover:bg-white"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="truncate text-[13px] font-bold text-slate-900">{eng.organization_name || eng.name}</span>
                              <span className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${pay.cls}`}>{pay.label}</span>
                            </div>
                            <div className="mt-0.5 font-mono text-[11px] text-slate-400">{eng.reference_id}</div>
                            <div className="mt-1 text-base font-bold text-slate-900">{formatMoney(eng.total_amount, eng.currency)}</div>
                          </div>
                          <div className="flex flex-col gap-1 border-t border-slate-200/50 pt-1">
                            <div className="flex justify-between text-[11px] text-slate-500">
                              <span>Trainees</span>
                              <span className="font-medium text-slate-800">{eng.total_trainees ?? eng.trainee_count ?? 0}</span>
                            </div>
                            <span className="mt-1 w-full rounded bg-slate-100 py-1.5 text-center text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/80">
                              View engagement
                            </span>
                          </div>
                        </Link>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Locations */}
              <section className={cardCls}>
                <PanelHeader
                  icon={Factory}
                  title="Training Locations"
                  aside={
                    <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {locations.length} active site{locations.length === 1 ? "" : "s"}
                    </span>
                  }
                />
                <div className="grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-2">
                  {locations.length === 0 && !loading ? (
                    <p className="col-span-2 py-4 text-center text-xs text-slate-400">No batch locations recorded yet.</p>
                  ) : (
                    locations.map(([location, count]) => (
                      <div key={location} className="relative h-28 overflow-hidden rounded-md border border-slate-200/80 bg-gradient-to-br from-emerald-900 via-emerald-800 to-slate-900">
                        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-slate-950/85 via-slate-900/30 to-transparent p-2.5">
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-white">
                            <MapPin className="h-3.5 w-3.5" /> {location}
                          </span>
                          <span className="text-[11px] text-slate-300">{count} active batch{count === 1 ? "" : "es"}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>

            {/* Right column */}
            <div className="flex flex-col gap-3.5 lg:col-span-4">
              {/* Batch status */}
              <section className={cardCls}>
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-3.5 py-2.5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">Batch Status</h3>
                  <span className="rounded border border-emerald-200/50 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">Live</span>
                </div>
                <div className="flex flex-col divide-y divide-slate-100 px-3 text-xs">
                  {(["ACTIVE", "UPCOMING", "DRAFT", "COMPLETED"] as const).map((status) => {
                    const count =
                      status === "ACTIVE" ? batchStats?.active_count
                      : status === "UPCOMING" ? batchStats?.upcoming_count
                      : status === "DRAFT" ? batchStats?.draft_count
                      : batchStats?.completed_count;
                    return (
                      <div key={status} className="flex items-center justify-between py-2">
                        <div className="flex items-center gap-2">
                          <span className={`h-1.5 w-1.5 rounded-full ${BATCH_DOT[status]}`} />
                          <span className="text-[13px] font-medium text-slate-800">{status.charAt(0) + status.slice(1).toLowerCase()}</span>
                        </div>
                        <span className="text-xs font-medium text-slate-500">{count ?? "—"} batch{count === 1 ? "" : "es"}</span>
                      </div>
                    );
                  })}
                  <div className="flex items-center justify-between py-2">
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      <span className="text-[13px] font-medium text-slate-800">Waitlisted</span>
                    </div>
                    <span className="text-xs font-medium text-slate-500">{batchStats?.waitlist_count ?? "—"} entries</span>
                  </div>
                </div>
              </section>

              {/* Engagement pipeline */}
              <section className={cardCls}>
                <PanelHeader icon={Receipt} title="Engagement Pipeline" />
                <div className="flex flex-col gap-2 p-3">
                  {(["PAID", "PENDING", "UNPAID"] as const).map((key) => {
                    const count = paymentBreakdown[key];
                    return (
                      <div key={key} className="flex items-center justify-between rounded-md border border-slate-100 bg-slate-50/60 px-2.5 py-2">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {PAYMENT_STYLES[key].label}
                        </span>
                        <span className="text-xs font-bold text-slate-800">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Recent certificates */}
              <section className={cardCls}>
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-3.5 py-2.5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">Recent Certificates</h3>
                  <History className="h-[15px] w-[15px] text-slate-400" />
                </div>
                <div className="flex flex-col gap-2.5 p-3">
                  {certificates.length === 0 && !loading ? (
                    <p className="py-3 text-center text-xs text-slate-400">No certificates issued yet.</p>
                  ) : (
                    certificates.slice(0, 5).map((cert) => (
                      <div key={cert.id} className="flex items-start gap-2">
                        <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
                          <BadgeCheck className="h-[13px] w-[13px]" />
                        </div>
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate text-[13px] leading-snug text-slate-700">
                            <strong className="font-semibold text-slate-900">{cert.student_name}</strong> — {cert.course_title}
                          </span>
                          <span className="mt-0.5 font-mono text-[11px] text-slate-400">
                            {cert.certificate_number} · {timeAgo(cert.issued_at)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                  <Link
                    to="/training/certificate-management"
                    className="mt-1 flex items-center justify-center gap-1 rounded-md border border-slate-200 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" /> Certificate Management
                  </Link>
                </div>
              </section>

              {/* Quick links strip */}
              <section className="grid grid-cols-2 gap-2.5">
                {[
                  { to: "/training/waitlist", label: "Waitlist", icon: Bell },
                  { to: "/training/trainees", label: "Trainees", icon: Users },
                  { to: "/training/course-management", label: "Courses", icon: GraduationCap },
                  { to: "/training/verify", label: "Verify Cert", icon: Search },
                  { to: "/training/audit-logs", label: "Audit Log", icon: ScrollText },
                ].map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-2.5 text-[13px] font-semibold text-slate-700 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-slate-300 hover:bg-slate-50"
                  >
                    <Icon className="h-4 w-4 text-primary" /> {label}
                  </Link>
                ))}
              </section>
            </div>
          </div>
        </div>
      </main>
    </AdminPageShell>
  );
}
