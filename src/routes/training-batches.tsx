import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Ban,
  BellRing,
  CalendarDays,
  Check,
  ClipboardList,
  CircleAlert,
  Clock3,
  Eye,
  MapPin,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { AdminPageShell } from "@/components/educert/AdminPageShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  deleteTrainingBatch,
  fetchTrainingBatches,
  fetchTrainingBatchStats,
  transitionTrainingBatch,
  type TrainingBatchListItem,
  type TrainingBatchStats,
} from "@/lib/training-batches";

const STATUS_LABELS: Record<TrainingBatchListItem["status"], string> = {
  DRAFT: "Draft",
  UPCOMING: "Upcoming",
  ACTIVE: "In Progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const STATUS_STYLES: Record<TrainingBatchListItem["status"], string> = {
  DRAFT: "border-border bg-muted text-muted-foreground",
  UPCOMING: "border-amber-200 bg-amber-50 text-amber-800",
  ACTIVE: "border-primary/20 bg-primary/10 text-primary",
  COMPLETED: "border-border bg-muted text-muted-foreground",
  CANCELLED: "border-destructive/20 bg-destructive/5 text-destructive",
};

function formatDate(value: string | null) {
  if (!value) return "Not scheduled";
  return new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short", year: "numeric" })
    .format(new Date(`${value.slice(0, 10)}T00:00:00`));
}

function formatDateRange(batch: Pick<TrainingBatchListItem, "start_date" | "end_date">) {
  if (!batch.start_date && !batch.end_date) return "Not scheduled";
  if (!batch.start_date) return `Through ${formatDate(batch.end_date)}`;
  if (!batch.end_date || batch.start_date === batch.end_date) return formatDate(batch.start_date);
  return `${formatDate(batch.start_date)} – ${formatDate(batch.end_date)}`;
}

function exportSchedule(batches: TrainingBatchListItem[]) {
  const escapeCsv = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const rows = [
    ["Batch Ref", "Training batch", "Course", "Dates", "Enrolled", "Capacity", "Location", "Status"],
    ...batches.map((batch) => [
      batch.batch_code,
      batch.name,
      batch.course_title,
      formatDateRange(batch),
      String(batch.enrolled_count),
      String(batch.capacity ?? ""),
      batch.location ?? "",
      STATUS_LABELS[batch.status],
    ]),
  ];
  const blob = new Blob([rows.map((row) => row.map(escapeCsv).join(",")).join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "training-batch-schedule.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function TrainingBatches() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("");
  const [batches, setBatches] = useState<TrainingBatchListItem[]>([]);
  const [stats, setStats] = useState<TrainingBatchStats | null>(null);
  const [courseOptions, setCourseOptions] = useState<Array<{ id: number; title: string }>>([]);
  const [locationOptions, setLocationOptions] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0, from: 0, to: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyBatchId, setBusyBatchId] = useState<string | null>(null);
  const [batchAction, setBatchAction] = useState<{ batch: TrainingBatchListItem; type: "cancel" | "delete" } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetchTrainingBatches(
          page,
          pagination.limit,
          search.trim(),
          statusFilter === "all" ? "" : statusFilter,
          courseFilter,
          locationFilter,
        );
        if (cancelled) return;
        setBatches(response.batches);
        setPagination(response.pagination);
        setCourseOptions(response.filter_options.courses);
        setLocationOptions(response.filter_options.locations);
      } catch (loadError) {
        if (cancelled) return;
        const message = loadError instanceof Error ? loadError.message : "Unable to load training batches.";
        setError(message);
        toast.error(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [page, pagination.limit, search, statusFilter, courseFilter, locationFilter, refreshKey]);

  useEffect(() => {
    let cancelled = false;
    fetchTrainingBatchStats()
      .then((response) => {
        if (!cancelled) setStats(response.stats);
      })
      .catch((loadError) => {
        if (!cancelled) {
          const message = loadError instanceof Error ? loadError.message : "Unable to load training batch summary.";
          toast.error(message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const resetPage = (setter: (value: string) => void, value: string) => {
    setter(value);
    setPage(1);
  };

  const openBatchDetails = (batchId: string) => {
    navigate(`/training/batches/${batchId}`);
  };

  const refresh = () => setRefreshKey((key) => key + 1);

  const handleCancelBatch = async (batch: TrainingBatchListItem) => {
    setBusyBatchId(batch.id);
    try {
      await transitionTrainingBatch(batch.id, "CANCELLED");
      toast.success(`Batch ${batch.batch_code} cancelled.`);
      refresh();
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : "Failed to cancel batch.");
    } finally {
      setBusyBatchId(null);
    }
  };

  const handleDeleteBatch = async (batch: TrainingBatchListItem) => {
    setBusyBatchId(batch.id);
    try {
      await deleteTrainingBatch(batch.id);
      toast.success(`Batch ${batch.batch_code} deleted.`);
      refresh();
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : "Failed to delete batch.");
    } finally {
      setBusyBatchId(null);
    }
  };

  return (
    <AdminPageShell withSidebar searchPlaceholder="Search certification, rig crew, batch...">
      <div className="page-padding space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              <CalendarDays className="h-4 w-4" />
              Operations Logistics &amp; Scheduling
            </div>
            <h1 className="admin-page-title">Training Batches</h1>
            <p className="admin-page-subtitle max-w-2xl">
              Manage scheduled training batches, venue logistics, trainer assignments, and trainee capacity across yard and offshore simulations.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => navigate("/training/waitlist")}>
              <BellRing className="h-4 w-4" />
              Course Waitlist
              {(stats?.waitlist_count ?? 0) > 0 && (
                <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  {stats?.waitlist_count}
                </span>
              )}
            </Button>
            {/* <Button variant="outline" onClick={() => exportSchedule(batches)} disabled={batches.length === 0}>
              <ArrowDownToLine className="h-4 w-4" />
              Export Current Page
            </Button> */}
            <Button onClick={() => navigate("/training/batches/create")}>
              <Plus className="h-4 w-4" />
              Create Batch
            </Button>
          </div>
        </div>

        <section aria-label="Batch overview" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[
            { label: "Draft", value: stats?.draft_count, caption: "Batches still being prepared", icon: ClipboardList, color: "text-muted-foreground bg-muted" },
            { label: "Upcoming", value: stats?.upcoming_count, caption: "Scheduled training batches", icon: CalendarDays, color: "text-sky-700 bg-sky-50" },
            { label: "In Progress", value: stats?.active_count, caption: "Currently running", icon: Clock3, color: "text-primary bg-primary/10" },
            { label: "Completed", value: stats?.completed_count, caption: "Completed training batches", icon: Check, color: "text-muted-foreground bg-muted" },
            { label: "Cancelled", value: stats?.cancelled_count, caption: "Cancelled or rescheduled", icon: CircleAlert, color: "text-amber-800 bg-amber-50" },
          ].map(({ label, value, caption, icon: Icon, color }) => (
            <div key={label} className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">{label}</p>
                <span className={`grid h-8 w-8 place-items-center rounded-lg ${color}`}><Icon className="h-4 w-4" /></span>
              </div>
              <p className="mt-2 font-heading text-2xl font-bold">{value ?? "—"}</p>
              <p className="mt-1 text-xs text-muted-foreground">{caption}</p>
            </div>
          ))}
        </section>

        <section className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5" aria-label="Batch filters">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-semibold">Scheduled training batches</h2>
              <p className="text-sm text-muted-foreground">Filter scheduled batches by course, status, or training location.</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CalendarDays className="h-4 w-4" />
              {pagination.total} total batches
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="batch-filter-search" className="text-xs font-semibold text-muted-foreground">Search</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="batch-filter-search"
                  aria-label="Search batches"
                  className="pl-9"
                  placeholder="Search batch code, name, course, location..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Course</label>
              <Select value={courseFilter || "all"} onValueChange={(value) => resetPage(setCourseFilter, value === "all" ? "" : value)}>
                <SelectTrigger aria-label="Filter by course"><SelectValue placeholder="All Courses" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Courses</SelectItem>
                  {courseOptions.map((course) => (
                    <SelectItem key={course.id} value={String(course.id)}>{course.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Status</label>
              <Select value={statusFilter} onValueChange={(value) => resetPage(setStatusFilter, value)}>
                <SelectTrigger aria-label="Filter by status"><SelectValue placeholder="All Statuses" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {(Object.keys(STATUS_LABELS) as TrainingBatchListItem["status"][]).map((status) => (
                    <SelectItem key={status} value={status}>{STATUS_LABELS[status]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Location</label>
              <Select value={locationFilter || "all"} onValueChange={(value) => resetPage(setLocationFilter, value === "all" ? "" : value)}>
                <SelectTrigger aria-label="Filter by location"><SelectValue placeholder="All Locations" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {locationOptions.map((location) => (
                    <SelectItem key={location} value={location}>{location}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>

        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="admin-table min-w-[1050px]">
              <thead>
                <tr>
                  <th>Batch Ref / Course Module</th>
                  <th>Dates &amp; Schedule</th>
                  <th>Capacity &amp; Seats</th>
                  <th>Trainees</th>
                  <th>Trainer</th>
                  <th>Location / Bay</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((batch) => {
                  const capacity = Number(batch.capacity ?? 0);
                  const fill = capacity ? Math.min(100, Math.round((batch.enrolled_count / capacity) * 100)) : 0;
                  return (
                    <tr key={batch.id}>
                      <td className="max-w-[270px]">
                        <button
                          type="button"
                          onClick={() => openBatchDetails(batch.id)}
                          className="text-left font-mono text-xs font-semibold text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          aria-label={`View details for batch ${batch.batch_code}`}
                        >
                          {batch.batch_code}
                        </button>
                        <p className="mt-1 font-semibold text-foreground">{batch.course_title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{batch.name} · {batch.session_count} sessions</p>
                      </td>
                      <td className="whitespace-nowrap">
                        <p className="font-medium">{formatDateRange(batch)}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{batch.session_count} scheduled sessions</p>
                      </td>
                      <td className="min-w-32">
                        <p className="font-semibold">{batch.enrolled_count} / {capacity || "—"}</p>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${fill}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{capacity ? `${fill}% ${fill === 100 ? "Full" : "Open"}` : "Capacity not set"}</p>
                      </td>
                      <td>
                        <span className="font-semibold">{batch.enrolled_count}</span>
                        <p className="mt-1 text-xs text-muted-foreground">enrolled</p>
                        {(batch.waitlist_count ?? 0) > 0 && (
                          <p className="mt-1 text-xs font-medium text-amber-700">{batch.waitlist_count} on waitlist</p>
                        )}
                      </td>
                      <td className="min-w-36">
                        <p className="font-medium text-muted-foreground">Not assigned</p>
                        <p className="mt-1 text-xs text-muted-foreground">Trainer</p>
                      </td>
                      <td className="min-w-40">
                        <p className="flex items-center gap-1.5 font-medium"><MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />{batch.location || (batch.delivery_mode === "ONLINE" ? "Online" : "Not assigned")}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{batch.delivery_mode}</p>
                      </td>
                      <td><Badge variant="outline" className={STATUS_STYLES[batch.status]}>{STATUS_LABELS[batch.status]}</Badge></td>
                      <td className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              aria-label={`Actions for ${batch.batch_code}`}
                              disabled={busyBatchId === batch.id}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onSelect={() => navigate(`/training/batches/${batch.id}?edit=1`)}
                              className="cursor-pointer"
                            >
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit batch
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => openBatchDetails(batch.id)}
                              className="cursor-pointer"
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View details
                            </DropdownMenuItem>
                            {["UPCOMING", "ACTIVE"].includes(batch.status) && (
                              <DropdownMenuItem
                                onSelect={() => setBatchAction({ batch, type: "cancel" })}
                                className="cursor-pointer"
                              >
                                <Ban className="mr-2 h-4 w-4" />
                                Cancel batch
                              </DropdownMenuItem>
                            )}
                            {["DRAFT", "CANCELLED"].includes(batch.status) && (
                              <DropdownMenuItem
                                onSelect={() => setBatchAction({ batch, type: "delete" })}
                                className="cursor-pointer text-destructive focus:text-destructive"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                {batch.status === "DRAFT" ? "Delete draft" : "Delete batch"}
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
                {!loading && batches.length === 0 && (
                  <tr><td colSpan={8} className="py-12 text-center text-sm text-muted-foreground">{error || "No training batches match these filters."}</td></tr>
                )}
                {loading && <tr><td colSpan={8} className="py-12 text-center text-sm text-muted-foreground">Loading training batches…</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4 text-sm text-muted-foreground">
            <span>Showing {pagination.from}–{pagination.to} of {pagination.total} training batches</span>
            <div className="flex items-center gap-2">
              <span className="mr-2 hidden sm:inline">Page {pagination.page} of {Math.max(1, pagination.totalPages)}</span>
              <Button size="icon" variant="outline" disabled={loading || page <= 1} aria-label="Previous page" onClick={() => setPage((current) => current - 1)}><ArrowLeft className="h-4 w-4" /></Button>
              <Button size="icon" variant="outline" disabled={loading || page >= pagination.totalPages} aria-label="Next page" onClick={() => setPage((current) => current + 1)}><ArrowRight className="h-4 w-4" /></Button>
            </div>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <AlertDialog
          open={batchAction !== null}
          onOpenChange={(open) => {
            if (!open) setBatchAction(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {batchAction?.type === "delete" ? "Delete batch" : "Cancel batch"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {batchAction?.type === "delete" ? (
                  <>
                    Permanently delete {batchAction.batch.batch_code} — &quot;{batchAction.batch.name}&quot; and
                    its sessions and seat allocations. Only batches with no enrollments or engagement roster
                    rows can be deleted.
                  </>
                ) : (
                  <>
                    Cancel {batchAction?.batch.batch_code} — &quot;{batchAction?.batch.name}&quot;? Enrolled
                    trainees keep their records, but the batch will no longer run.
                  </>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep batch</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  const action = batchAction;
                  setBatchAction(null);
                  if (!action) return;
                  if (action.type === "delete") void handleDeleteBatch(action.batch);
                  else void handleCancelBatch(action.batch);
                }}
                className={
                  batchAction?.type === "delete"
                    ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    : undefined
                }
              >
                {batchAction?.type === "delete" ? "Delete batch" : "Cancel batch"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Batch workflow</p>
                <h2 className="mt-1 font-heading text-lg font-semibold">Draft to scheduled</h2>
              </div>
              <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-800">Connected</Badge>
            </div>
            <div className="mt-5 flex items-center gap-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-4 border-primary/20 text-sm font-bold text-primary">
                {stats?.total_batches ?? "—"}
              </div>
              <div>
                <p className="font-medium">Persisted training batches</p>
                <p className="mt-1 text-sm text-muted-foreground">Batch status, schedule, capacity, and seat allocations are saved to the training system.</p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-sm">
              <span className="text-muted-foreground">Draft batches</span>
              <span className="font-semibold">{stats?.draft_count ?? "—"}</span>
            </div>
          </section> */}
          
        </div>
      </div>
    </AdminPageShell>
  );
}
