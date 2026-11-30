import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BellRing, CalendarClock, GraduationCap } from "lucide-react";
import { AdminPageShell } from "@/components/educert/AdminPageShell";
import { Badge } from "@/components/ui/badge";
import { fetchMyWaitlistEntries, type CourseWaitlistSummary } from "@/lib/courses";

function formatDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

export default function MyWaitlist() {
  const [entries, setEntries] = useState<CourseWaitlistSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchMyWaitlistEntries()
      .then((rows) => {
        if (active) setEntries(rows);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load your waitlist.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AdminPageShell withSidebar searchPlaceholder="Search your waitlist...">
      <main className="page-padding min-h-screen">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col">
          <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Link to="/training/trainee-dashboard" className="transition-colors hover:text-primary">Trainee portal</Link>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-foreground">My waitlist</span>
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">My Waitlist</h1>
              <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
                Courses you've expressed interest in. We'll notify you as soon as a cohort opens.
              </p>
            </div>
            <Link
              to="/training/courses"
              className="inline-flex items-center gap-2 self-start rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
            >
              <GraduationCap className="h-4 w-4" /> Browse courses
            </Link>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid gap-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <section className="rounded-xl border border-border/60 bg-card p-10 text-center shadow-sm">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
                <BellRing className="h-6 w-6" />
              </span>
              <h2 className="mt-4 text-lg font-bold">Nothing on your waitlist yet</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                When a course has no open cohort, you can join its waitlist from the course page — you'll get priority alerts here.
              </p>
              <Link
                to="/training/courses"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              >
                Browse courses
              </Link>
            </section>
          ) : (
            <div className="grid gap-4">
              {entries.map((entry) => (
                <article
                  key={entry.course_id}
                  className="flex flex-col gap-4 rounded-xl border border-border/60 bg-card p-5 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-4">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {entry.course?.thumbnail_url ? (
                        <img src={entry.course.thumbnail_url} alt="" className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center bg-primary/10 text-primary">
                          <GraduationCap className="h-6 w-6" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="warning">{entry.status || "WAITLISTED"}</Badge>
                        {entry.course?.code && (
                          <span className="rounded-full bg-muted px-2.5 py-1 font-mono text-[11px] font-semibold text-muted-foreground">
                            {entry.course.code}
                          </span>
                        )}
                      </div>
                      <h2 className="truncate text-base font-bold text-foreground">
                        {entry.course?.title || `Course #${entry.course_id}`}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <BellRing className="h-3.5 w-3.5" /> {entry.ticket_number}
                        </span>
                        {entry.timeframe && (
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarClock className="h-3.5 w-3.5" /> Target: {entry.timeframe}
                          </span>
                        )}
                        <span>Joined {formatDate(entry.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  <Link
                    to={`/training/courses/${entry.course_id}`}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-xs font-bold text-foreground transition hover:bg-muted"
                  >
                    View course
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
    </AdminPageShell>
  );
}
