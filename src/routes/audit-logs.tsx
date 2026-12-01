import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ScrollText, Search } from "lucide-react";
import { AdminPageShell } from "@/components/educert/AdminPageShell";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchAuditFacets, fetchAuditLogs, type AuditLogEntry, type AuditLogPagination } from "@/lib/audit-logs";

const ACTION_STYLES: Record<string, string> = {
  CREATED: "bg-emerald-50 text-emerald-800 border-emerald-200/60",
  UPDATED: "bg-blue-50 text-blue-800 border-blue-200/60",
  DELETED: "bg-red-50 text-red-800 border-red-200/60",
  STATUS_CHANGED: "bg-amber-50 text-amber-800 border-amber-200/60",
  REVOKED: "bg-red-50 text-red-800 border-red-200/60",
  UNREVOKED: "bg-emerald-50 text-emerald-800 border-emerald-200/60",
  RECEIVED: "bg-emerald-50 text-emerald-800 border-emerald-200/60",
  INITIATED: "bg-blue-50 text-blue-800 border-blue-200/60",
  EMAILED: "bg-blue-50 text-blue-800 border-blue-200/60",
};

function actionStyle(action: string) {
  const key = Object.keys(ACTION_STYLES).find((k) => action.endsWith(k));
  return key ? ACTION_STYLES[key] : "bg-slate-100 text-slate-700 border-slate-200";
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}

function summarizeValues(values: Record<string, unknown> | null) {
  if (!values) return "—";
  const parts = Object.entries(values)
    .filter(([, v]) => v !== null && v !== undefined && typeof v !== "object")
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${String(v)}`);
  return parts.length ? parts.join(" · ") : "—";
}

export default function AuditLogs() {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [pagination, setPagination] = useState<AuditLogPagination | null>(null);
  const [facets, setFacets] = useState<{ actions: string[]; entity_types: string[] }>({ actions: [], entity_types: [] });
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAuditFacets().then(setFacets).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchAuditLogs(page, 25, { action: action || undefined, entity_type: entityType || undefined, search: search || undefined })
      .then((data) => {
        if (!active) return;
        setEntries(data.entries || []);
        setPagination(data.pagination);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load the audit trail.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, action, entityType, search]);

  return (
    <AdminPageShell withSidebar searchPlaceholder="Search audit trail...">
      <main className="page-padding min-h-screen">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col">
          <div className="mb-6 flex flex-col gap-1">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Link to="/training/admin" className="transition-colors hover:text-primary">Admin</Link>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-foreground">Audit trail</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Audit Trail</h1>
            <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
              Sensitive actions across the platform — who did what, when, and from where.
            </p>
          </div>

          <div className="mb-4 flex flex-col gap-3 rounded-xl border border-border/60 bg-card p-4 shadow-sm sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search action, entity, or user..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9"
              />
            </div>
            <Select value={action || "all"} onValueChange={(v) => { setAction(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="sm:w-56"><SelectValue placeholder="All actions" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All actions</SelectItem>
                {facets.actions.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={entityType || "all"} onValueChange={(v) => { setEntityType(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="sm:w-52"><SelectValue placeholder="All entities" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All entities</SelectItem>
                {facets.entity_types.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive" role="alert">{error}</div>
          )}

          <section className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="admin-table min-w-[960px]">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Actor</th>
                    <th>Details</th>
                    <th>IP</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-muted-foreground">Loading audit trail…</td></tr>
                  ) : entries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center">
                        <ScrollText className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
                        <p className="text-sm font-semibold">No audit entries yet</p>
                        <p className="mt-1 text-xs text-muted-foreground">Sensitive actions will appear here as they happen.</p>
                      </td>
                    </tr>
                  ) : (
                    entries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(entry.created_at)}</td>
                        <td>
                          <span className={`inline-flex rounded-full border px-2.5 py-1 font-mono text-[11px] font-bold ${actionStyle(entry.action)}`}>
                            {entry.action}
                          </span>
                        </td>
                        <td className="text-xs">
                          <span className="font-semibold">{entry.entity_type || "—"}</span>
                          {entry.entity_id && <span className="ml-1 font-mono text-muted-foreground">#{entry.entity_id.slice(0, 8)}</span>}
                        </td>
                        <td className="text-xs">
                          <span className="font-semibold">{entry.user_name || "System"}</span>
                          {entry.user_email && <span className="block text-muted-foreground">{entry.user_email}</span>}
                        </td>
                        <td className="max-w-[280px] truncate text-xs text-muted-foreground" title={JSON.stringify(entry.new_values)}>
                          {summarizeValues(entry.new_values)}
                        </td>
                        <td className="font-mono text-[11px] text-muted-foreground">{entry.ip_address || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {pagination && pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
              <span>Showing {pagination.from}–{pagination.to} of {pagination.total}</span>
              <div className="flex items-center gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
                  <ChevronLeft className="h-4 w-4" /> Prev
                </button>
                <span className="text-xs font-semibold">Page {pagination.page} of {pagination.totalPages}</span>
                <button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </AdminPageShell>
  );
}
