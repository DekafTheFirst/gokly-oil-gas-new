import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useFieldArray, useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  Bookmark,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Calendar as CalendarIcon,
  ClipboardList,
  Clock3,
  FileText,
  Gavel,
  GraduationCap,
  Handshake,
  Loader2,
  MailCheck,
  MapPin,
  Minus,
  Pencil,
  Play,
  Plus,
  Rocket,
  RefreshCw,
  Save,
  Tag,
  Trash2,
  UserRound,
  Users,
  X,
  Eye,
} from "lucide-react";
import { AdminPageShell } from "@/components/educert/AdminPageShell";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TimePicker } from "@/components/ui/time-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { toast } from "sonner";
import { format, isValid, parseISO } from "date-fns";
import {
  fetchTrainingBatch,
  fetchTrainingBatchEnrollments,
  fetchTrainingBatchOptions,
  fetchTrainingBatchWaitlist,
  transitionTrainingBatch,
  updateTrainingBatch,
  type TrainingBatchAllocationOption,
  type TrainingBatchCourseOption,
  type TrainingBatchDetail,
  type TrainingBatchEnrollment,
  type TrainingBatchPayload,
  type TrainingBatchSession,
  type TrainingBatchTrainerOption,
  type TrainingBatchWaitlistEntry,
} from "@/lib/training-batches";
import { ApiError } from "@/lib/api";
import {
  getAllocationQuorumError,
  isGoogleMeetUrl,
  trainingBatchDraftSchema,
  trainingBatchFormSchema,
  type TrainingBatchFormValues,
} from "@/lib/training-batch-validation";
import yardImage from "@/assets/drilling-engineers.jpg";

const LOCATIONS = [
  { id: "ph-yard", label: "Port Harcourt Terminal / Yard (Trans-Amadi Industrial Complex)" },
  { id: "warri-base", label: "Warri Shorebase & Marine Operations Annex" },
  { id: "onne-freezone", label: "Onne Oil and Gas Free Zone (OGFTZ Platform)" },
  { id: "lagos-hub", label: "Lagos Island Marine Training Center" },
];

const DEFAULT_LOCATION = LOCATIONS[0].label;
const ALLOCATION_COLORS = [
  "#2563eb",
  "#7c3aed",
  "#db2777",
  "#ea580c",
  "#16a34a",
  "#0891b2",
  "#4f46e5",
  "#ca8a04",
  "#0f766e",
  "#9333ea",
];

function normalizeDate(value?: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

function moduleToSession(
  module: TrainingBatchCourseOption["modules"][number],
  location: string,
  onlineUrl: string,
  trainerUserId: number | null,
) {
  return {
    course_module_id: module.id,
    title: module.name,
    description: module.description ?? "",
    session_date: normalizeDate(module.scheduled_date),
    start_time: "08:30",
    end_time: "12:30",
    location,
    online_url: onlineUrl,
    trainer_user_id: trainerUserId,
  };
}

function SectionHeading({
  number,
  title,
  description,
  badge,
}: {
  number: string;
  title: string;
  description: string;
  badge?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
      <div className="flex items-center gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#006030]/10 text-sm font-bold text-[#006030]">
          {number}
        </span>
        <div>
          <h2 className="text-base font-semibold leading-tight text-[#121c2a]">{title}</h2>
          <p className="mt-1 text-xs text-[#3f4940]">{description}</p>
        </div>
      </div>
      {badge && (
        <span className="rounded-full bg-[#afeec2] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#336e4b]">
          {badge}
        </span>
      )}
    </div>
  );
}

function FieldLabel({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="flex items-center justify-between gap-2 text-xs font-semibold text-[#121c2a]">
      {children}
    </label>
  );
}

function FieldError({ children }: { children?: string }) {
  return children ? <p role="alert" className="text-xs font-medium text-red-700">{children}</p> : null;
}

function DatePickerField({
  id,
  label,
  value,
  onChange,
  large = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  large?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const parsedDate = value ? parseISO(value) : undefined;
  const selectedDate = parsedDate && isValid(parsedDate) ? parsedDate : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          aria-label={label}
          aria-haspopup="dialog"
          className={large
            ? "h-auto w-full justify-start rounded-lg border-0 bg-[#eff4ff] px-3 py-3 text-left text-sm font-normal text-[#121c2a] shadow-none hover:bg-[#eff4ff] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#1b7a43]"
            : "h-auto w-full justify-start rounded-lg border-0 bg-white px-3 py-2 text-left text-xs font-normal text-[#121c2a] shadow-none hover:bg-white focus-visible:ring-2 focus-visible:ring-[#1b7a43]"}
        >
          <CalendarIcon className="mr-2 h-4 w-4 text-[#3f4940]" />
          {selectedDate ? format(selectedDate, "PPP") : <span className="text-muted-foreground/70">Select a date</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(date) => {
            if (!date) return;
            onChange(format(date, "yyyy-MM-dd"));
            setOpen(false);
          }}
          initialFocus
        />
        {value && (
          <div className="border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              Clear date
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function ActionButton({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export default function TrainingBatchDetails() {
  const { batchId } = useParams<{ batchId: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const editing = searchParams.get("edit") === "1";
  const [batch, setBatch] = useState<TrainingBatchDetail | null>(null);
  const [batchLoading, setBatchLoading] = useState(true);
  const [batchError, setBatchError] = useState("");
  const [detailVersion, setDetailVersion] = useState(0);
  const [courses, setCourses] = useState<TrainingBatchCourseOption[]>([]);
  const [trainers, setTrainers] = useState<TrainingBatchTrainerOption[]>([]);
  const [allocationOptions, setAllocationOptions] = useState<TrainingBatchAllocationOption[]>([]);
  const [waitlistCount, setWaitlistCount] = useState(0);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [locationId, setLocationId] = useState(LOCATIONS[0].id);
  const [selectedQuotaIds, setSelectedQuotaIds] = useState<string[]>([]);
  const [quotaDialogOpen, setQuotaDialogOpen] = useState(false);
  const [pendingCourseId, setPendingCourseId] = useState<number | null>(null);
  const [pendingTransition, setPendingTransition] = useState<"ACTIVE" | "COMPLETED" | null>(null);
  const [transitioning, setTransitioning] = useState(false);
  const [contextVisible, setContextVisible] = useState(true);
  const allocationOptionsRequest = useRef(0);
  const loadedBatchRef = useRef<string | null>(null);

  const {
    register,
    control,
    watch,
    setValue,
    setError,
    clearErrors,
    getValues,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TrainingBatchFormValues>({
    resolver: zodResolver(trainingBatchFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      course_id: 0,
      delivery_mode: "PHYSICAL",
      name: "",
      batch_code: "",
      location: DEFAULT_LOCATION,
      online_url: "",
      capacity: 25,
      min_quorum: 10,
      notes: "",
      trainer_in_charge: null,
      registration_start_date: "",
      registration_end_date: "",
      sessions: [],
      allocations: [],
    },
  });
  const sessions = useFieldArray({ control, name: "sessions" });
  const allocations = useFieldArray({ control, name: "allocations" });

  const courseId = watch("course_id");
  const deliveryMode = watch("delivery_mode");
  const onlineUrl = watch("online_url") ?? "";
  const capacity = watch("capacity");
  const minQuorum = watch("min_quorum");
  const watchedAllocations = useWatch({ control, name: "allocations" });
  const trainerInCharge = watch("trainer_in_charge");
  const selectedCourse = courses.find((course) => course.id === Number(courseId));
  const selectedLocation = LOCATIONS.find((location) => location.id === locationId) ?? LOCATIONS[0];

  const allocationRows = useMemo(
    () => watchedAllocations.map((allocation, index) => ({
      ...allocation,
      seats_assigned: Number.isFinite(allocation.seats_assigned) ? allocation.seats_assigned : 0,
      index,
      id: allocations.fields[index]?.id ?? `allocation-${index}`,
      option: allocation.allocation_type === "CONTRACT"
        ? allocationOptions.find((item) => item.engagement_item_id === allocation.engagement_item_id)
        : undefined,
    })),
    [watchedAllocations, allocationOptions, allocations.fields],
  );
  const hasOpenEnrollment = useMemo(
    () => watchedAllocations.some((allocation) => allocation.allocation_type === "OPEN_ENROLLMENT"),
    [watchedAllocations],
  );
  const assignedSeats = useMemo(
    () => watchedAllocations.reduce((total, allocation) => total + (Number(allocation.seats_assigned) || 0), 0),
    [watchedAllocations],
  );
  const unallocatedSeats = Number(capacity || 0) - assignedSeats;
  const totalCommitment = allocationOptions.reduce((total, option) => total + option.agreed_quantity, 0);
  const committedPercent = capacity ? Math.min(100, Math.round((assignedSeats / Number(capacity)) * 100)) : 0;
  const activeEngagement = allocationRows.find((allocation) => allocation.option)?.option;
  const restrictedEdit = editing && batch !== null && batch.status !== "DRAFT";

  useEffect(() => {
    if (
      errors.allocations?.message === "Allocated seats cannot exceed training batch capacity." &&
      assignedSeats <= Number(capacity)
    ) {
      clearErrors("allocations");
    }
  }, [assignedSeats, capacity, clearErrors, errors.allocations?.message]);

  useEffect(() => {
    const errorMessage = errors.allocations?.message;
    if (
      errorMessage?.startsWith("Assigned seats (") &&
      assignedSeats >= Number(minQuorum)
    ) {
      clearErrors("allocations");
    }
  }, [assignedSeats, minQuorum, clearErrors, errors.allocations?.message]);

  useEffect(() => {
    let mounted = true;
    const loadOptions = async () => {
      setOptionsLoading(true);
      setOptionsError("");
      try {
        const response = await fetchTrainingBatchOptions();
        if (!mounted) return;
        setCourses(response.courses);
        setTrainers(response.trainers ?? []);
        if (response.courses.length === 0) {
          setOptionsError("No published courses are available for scheduling.");
          return;
        }
      } catch (error) {
        if (!mounted) return;
        const message = error instanceof Error ? error.message : "Unable to load training batch options.";
        setOptionsError(message);
        toast.error(message);
      } finally {
        if (mounted) setOptionsLoading(false);
      }
    };
    void loadOptions();
    return () => {
      mounted = false;
    };
  }, []);

  const loadBatchDetail = async () => {
    if (!batchId) return;
    setBatchLoading(true);
    setBatchError("");
    try {
      const { batch: detail } = await fetchTrainingBatch(batchId);
      setBatch(detail);
      setDetailVersion((version) => version + 1);
      setLocationId(LOCATIONS.find((item) => item.label === detail.location)?.id ?? LOCATIONS[0].id);
      setValue("course_id", detail.course_id, { shouldValidate: true });
      setValue("delivery_mode", detail.delivery_mode);
      setValue("name", detail.name, { shouldValidate: true });
      setValue("batch_code", detail.batch_code);
      setValue("location", detail.location ?? "");
      setValue("online_url", detail.online_url ?? "");
      setValue("capacity", detail.capacity ?? 25);
      setValue("min_quorum", detail.min_quorum ?? 10);
      setValue("notes", detail.notes ?? "");
      setValue("trainer_in_charge", detail.trainer_in_charge ?? null);
      setValue("registration_start_date", normalizeDate(detail.registration_start_date));
      setValue("registration_end_date", normalizeDate(detail.registration_end_date));
      sessions.replace(detail.sessions.map((session) => ({
        course_module_id: session.course_module_id ?? null,
        title: session.title,
        description: session.description ?? "",
        session_date: normalizeDate(session.session_date),
        start_time: session.start_time,
        end_time: session.end_time,
        location: session.location ?? "",
        online_url: session.online_url ?? "",
        trainer_user_id: session.trainer_user_id ?? null,
      })));
      allocations.replace(detail.allocations.map((allocation) => (
        allocation.allocation_type === "CONTRACT"
          ? {
              allocation_type: "CONTRACT" as const,
              engagement_item_id: allocation.engagement_item_id ?? "",
              seats_assigned: allocation.seats_assigned,
            }
          : {
              allocation_type: "OPEN_ENROLLMENT" as const,
              seats_assigned: allocation.seats_assigned,
            }
      )));
      const optionsResponse = await fetchTrainingBatchOptions(detail.course_id);
      setAllocationOptions(optionsResponse.allocation_options);
      setWaitlistCount(optionsResponse.waitlist_count ?? 0);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load this training batch.";
      setBatchError(message);
      toast.error(message);
    } finally {
      setBatchLoading(false);
    }
  };

  const runStatusTransition = async () => {
    if (!batch || !pendingTransition) return;
    setTransitioning(true);
    try {
      const { batch: updated } = await transitionTrainingBatch(batch.id, pendingTransition);
      setBatch(updated);
      setDetailVersion((version) => version + 1);
      toast.success(
        pendingTransition === "ACTIVE"
          ? "Batch started — registration and training can now proceed."
          : "Batch marked complete.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the batch status.");
    } finally {
      setTransitioning(false);
      setPendingTransition(null);
    }
  };

  useEffect(() => {
    if (!batchId) {
      navigate("/training/batches", { replace: true });
      return;
    }
    if (loadedBatchRef.current === batchId) return;
    loadedBatchRef.current = batchId;
    void loadBatchDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchId, navigate]);

  const changeCourse = async (nextCourseId: number) => {
    const course = courses.find((item) => item.id === nextCourseId);
    if (!course) return;
    const requestId = ++allocationOptionsRequest.current;
    const courseLocation = course.delivery_mode === "ONLINE" ? "" : getValues("location") || DEFAULT_LOCATION;
    const courseOnlineUrl = course.delivery_mode === "PHYSICAL" ? "" : getValues("online_url") || "";
    setLocationId(LOCATIONS.find((item) => item.label === courseLocation)?.id ?? LOCATIONS[0].id);
    setValue("course_id", course.id, { shouldValidate: true });
    setValue("delivery_mode", course.delivery_mode);
    setValue("name", `Q1 ${course.title.split(" (")[0]} Training Batch A`, { shouldValidate: true });
    setValue("batch_code", `BTCH-${new Date().getFullYear()}-${course.code || course.id}-001`);
    setValue("location", courseLocation);
    setValue("online_url", courseOnlineUrl);
    sessions.replace(course.modules.map((module) => moduleToSession(
      module,
      courseLocation,
      courseOnlineUrl,
      getValues("trainer_in_charge") ?? null,
    )));
    setSelectedQuotaIds([]);
    setQuotaDialogOpen(false);
    allocations.replace([]);
    setValue("allocations", [], { shouldDirty: true, shouldValidate: true });
    setAllocationOptions([]);
    setWaitlistCount(0);
    clearErrors();
    try {
      const response = await fetchTrainingBatchOptions(course.id);
      if (requestId === allocationOptionsRequest.current) {
        setAllocationOptions(response.allocation_options);
        setWaitlistCount(response.waitlist_count ?? 0);
      }
    } catch (error) {
      if (requestId !== allocationOptionsRequest.current) return;
      const message = error instanceof Error ? error.message : "Unable to load contract quotas for this course.";
      toast.error(message);
    }
  };

  const updateLocation = (nextLocationId: string) => {
    setLocationId(nextLocationId);
    const nextLocation = LOCATIONS.find((item) => item.id === nextLocationId)?.label ?? DEFAULT_LOCATION;
    setValue("location", nextLocation, { shouldDirty: true });
    clearErrors("location");
    getValues("sessions").forEach((_session, index) => {
      setValue(`sessions.${index}.location`, nextLocation, { shouldDirty: true });
      clearErrors(`sessions.${index}.location`);
    });
  };

  const updateTrainerInCharge = (nextValue: string) => {
    const nextTrainerId = nextValue === "unassigned" ? null : Number(nextValue);
    setValue("trainer_in_charge", nextTrainerId, { shouldDirty: true });
    clearErrors("trainer_in_charge");
    getValues("sessions").forEach((_session, index) => {
      setValue(`sessions.${index}.trainer_user_id`, nextTrainerId, { shouldDirty: true });
      clearErrors(`sessions.${index}.trainer_user_id`);
    });
  };

  const updateDefaultMeetUrl = (nextUrl: string) => {
    setValue("online_url", nextUrl, { shouldDirty: true });
    getValues("sessions").forEach((_session, index) => {
      setValue(`sessions.${index}.online_url`, nextUrl, { shouldDirty: true });
    });
    if (isGoogleMeetUrl(nextUrl)) {
      clearErrors("online_url");
      getValues("sessions").forEach((_session, index) => clearErrors(`sessions.${index}.online_url`));
    }
  };

  const regenerateCode = () => {
    const year = new Date().getFullYear();
    const code = selectedCourse?.code || String(selectedCourse?.id ?? "BATCH");
    setValue("batch_code", `BTCH-${year}-${code}-${Math.floor(100 + Math.random() * 900)}`, { shouldValidate: true });
  };

  const attachServerErrors = (error: ApiError) => {
    error.errors.forEach((issue) => {
      if (issue.field && issue.message) {
        setError(issue.field as FieldPath<TrainingBatchFormValues>, { type: "server", message: issue.message });
      }
    });
  };

  const submitBatch = async (payload: TrainingBatchPayload) => {
    if (!batchId) return;
    try {
      const response = await updateTrainingBatch(batchId, payload);
      toast.success(`Training batch ${response.batch.batch_code} updated.`);
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete("edit");
        return next;
      }, { replace: true });
      await loadBatchDetail();
    } catch (error) {
      if (error instanceof ApiError) {
        attachServerErrors(error);
        toast.error(error.message);
        return;
      }
      toast.error(error instanceof Error ? error.message : "Unable to update training batch.");
    }
  };

  const clearAllocationErrorsIfResolved = () => {
    const isQuorumError = errors.allocations?.message?.startsWith("Assigned seats (");
    const quorumResolved = getAllocationQuorumError(
      getValues("allocations"),
      Number(getValues("min_quorum")),
    ) === null;
    if (!isQuorumError || quorumResolved) clearErrors("allocations");
  };

  const getCapacityError = (batchCapacity: number, currentAllocations: TrainingBatchFormValues["allocations"]) => {
    const currentAssignedSeats = currentAllocations.reduce(
      (total, allocation) => total + (Number(allocation.seats_assigned) || 0),
      0,
    );
    return currentAssignedSeats > batchCapacity
      ? `Allocated seats exceed this batch's maximum capacity of ${batchCapacity}. Fix this before saving.`
      : null;
  };

  const handleReady = async () => {
    const capacityError = getCapacityError(Number(getValues("capacity")), getValues("allocations"));
    if (capacityError) {
      toast.error(capacityError);
      return;
    }
    const quorumError = getAllocationQuorumError(getValues("allocations"), Number(getValues("min_quorum")));
    if (quorumError) {
      setError("allocations", { type: "manual", message: quorumError });
      toast.error(quorumError);
      return;
    }
    await handleSubmit(async (values) => {
      await submitBatch({
        course_id: values.course_id,
        name: values.name,
        batch_code: values.batch_code,
        location: values.delivery_mode === "ONLINE" ? null : values.location,
        online_url: values.delivery_mode === "PHYSICAL" ? null : values.online_url ?? null,
        capacity: values.capacity,
        min_quorum: values.min_quorum,
        notes: values.notes,
        trainer_in_charge: values.trainer_in_charge ?? null,
        registration_start_date: values.registration_start_date || null,
        registration_end_date: values.registration_end_date || null,
        status: "UPCOMING",
        sessions: values.sessions.map((session) => ({
          ...session,
          location: values.delivery_mode === "ONLINE" ? null : session.location ?? values.location ?? null,
          online_url: values.delivery_mode === "PHYSICAL" ? null : session.online_url ?? values.online_url ?? null,
        })),
        allocations: values.allocations,
      });
    })();
  };

  const saveDraft = async () => {
    clearErrors();
    const current = getValues();
    const capacityError = getCapacityError(Number(current.capacity), current.allocations);
    if (capacityError) {
      toast.error(capacityError);
      return;
    }
    const quorumError = getAllocationQuorumError(current.allocations, current.min_quorum);
    if (quorumError) {
      setError("allocations", { type: "manual", message: quorumError });
      toast.error(quorumError);
      return;
    }
    const parsed = trainingBatchDraftSchema.safeParse(current);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        const path = issue.path.join(".");
        if (path) setError(path as FieldPath<TrainingBatchFormValues>, { type: "manual", message: issue.message });
      });
      toast.error("Review the highlighted fields before saving this draft.");
      return;
    }
    await submitBatch({
      course_id: current.course_id,
      name: current.name,
      batch_code: current.batch_code,
      status: "DRAFT",
      location: current.delivery_mode === "ONLINE" ? null : current.location,
      online_url: current.delivery_mode === "PHYSICAL" ? null : current.online_url ?? null,
      capacity: current.capacity,
      min_quorum: current.min_quorum,
      notes: current.notes,
      trainer_in_charge: current.trainer_in_charge ?? null,
      registration_start_date: current.registration_start_date || null,
      registration_end_date: current.registration_end_date || null,
      sessions: (current.sessions ?? []).map((session) => ({
        ...session,
        location: current.delivery_mode === "ONLINE" ? null : session.location ?? current.location ?? null,
        online_url: current.delivery_mode === "PHYSICAL" ? null : session.online_url ?? current.online_url ?? null,
      })),
      allocations: current.allocations ?? [],
    });
  };

  const addSession = () => {
    sessions.append({
      course_module_id: null,
      title: "",
      description: "",
      session_date: "",
      start_time: "08:30",
      end_time: "12:30",
      location: getValues("location") ?? "",
      online_url: getValues("online_url") ?? "",
      trainer_user_id: getValues("trainer_in_charge") ?? null,
    });
  };

  const addContractAllocations = () => {
    const currentAllocations = getValues("allocations");
    const existingItemIds = new Set(currentAllocations
      .filter((allocation) => allocation.allocation_type === "CONTRACT")
      .map((allocation) => allocation.engagement_item_id));
    const optionsToAdd = allocationOptions.filter(
      (option) => selectedQuotaIds.includes(option.engagement_item_id)
        && option.available_seats > 0
        && !existingItemIds.has(option.engagement_item_id),
    );
    if (optionsToAdd.length === 0) {
      toast.error("Select at least one available contract quota.");
      return false;
    }

    optionsToAdd.forEach((option) => {
      const quotaSeats = Math.min(option.agreed_quantity, option.available_seats);
      allocations.append({
        allocation_type: "CONTRACT",
        engagement_item_id: option.engagement_item_id,
        seats_assigned: quotaSeats,
      });
    });
    clearAllocationErrorsIfResolved();
    return true;
  };

  const addOpenEnrollment = () => {
    if (getValues("allocations").some((item) => item.allocation_type === "OPEN_ENROLLMENT")) {
      toast.error("Open enrollment can only be added once.");
      return;
    }
    allocations.append({ allocation_type: "OPEN_ENROLLMENT", seats_assigned: 0 });
    clearAllocationErrorsIfResolved();
  };

  const adjustAllocationSeats = (index: number, change: number) => {
    const currentSeats = Number(getValues(`allocations.${index}.seats_assigned`)) || 0;
    const allocation = getValues("allocations")[index];
    const option = allocation?.allocation_type === "CONTRACT"
      ? allocationOptions.find((item) => item.engagement_item_id === allocation.engagement_item_id)
      : undefined;
    const nextSeats = Math.max(0, currentSeats + change);
    const limitedSeats = option ? Math.min(nextSeats, option.available_seats) : nextSeats;
    setValue(`allocations.${index}.seats_assigned`, limitedSeats, {
      shouldDirty: true,
      shouldTouch: true,
    });
  };

  const getAllocationSeatLimit = (index: number) => {
    const allocation = getValues("allocations")[index];
    const option = allocation?.allocation_type === "CONTRACT"
      ? allocationOptions.find((item) => item.engagement_item_id === allocation.engagement_item_id)
      : undefined;
    return option?.available_seats ?? Number.POSITIVE_INFINITY;
  };

  const getSessionError = (
    index: number,
    field: "title" | "session_date" | "start_time" | "end_time" | "location" | "online_url" | "trainer_user_id",
  ) =>
    errors.sessions?.[index]?.[field]?.message;

  return (
    <AdminPageShell withSidebar searchPlaceholder="Search certification, rig crew, batch...">
      <div className="min-h-full bg-[#f8f9ff] font-[Inter,sans-serif] text-[#121c2a]">
        <div className="sticky top-16 z-30 flex flex-col justify-between gap-3 bg-white/95 px-6 py-3 shadow-sm backdrop-blur-md md:flex-row md:items-center">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex items-center gap-1 text-xs font-semibold text-[#3f4940]">
              <button type="button" onClick={() => navigate("/training/batches")} className="transition-colors hover:text-[#006030]">Batches</button>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-mono font-semibold text-[#006030]">{batch?.batch_code ?? "…"}</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-semibold text-[#006030]">{editing ? "Edit" : "Details"}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-4xl font-bold leading-tight tracking-tight text-[#121c2a]" style={{ fontFamily: "'Work Sans', sans-serif" }}>
                {batch?.name ?? (batchLoading ? "Loading batch…" : "Training Batch")}
              </h1>
              {batch && (
                <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                  batch.status === "DRAFT" ? "bg-[#e6eeff] text-[#3f4940]"
                    : batch.status === "UPCOMING" ? "bg-[#fff4d6] text-[#6c4d00]"
                    : batch.status === "ACTIVE" ? "bg-[#afeec2] text-[#336e4b]"
                    : batch.status === "CANCELLED" ? "bg-red-50 text-red-700"
                    : "bg-[#dee9fc] text-[#3f4940]"
                }`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {batch.status === "DRAFT" ? "Draft" : batch.status === "UPCOMING" ? "Upcoming" : batch.status === "ACTIVE" ? "In Progress" : batch.status === "COMPLETED" ? "Completed" : "Cancelled"}
                </span>
              )}
            </div>
            <p className="max-w-3xl text-sm leading-relaxed text-[#3f4940]">
              {editing
                ? restrictedEdit
                  ? "Update batch logistics — schedule, course, and seat allocations are locked once the batch is scheduled."
                  : "Edit this draft batch — configure yard venue logistics, assign certified instructors, and allocate corporate engagement quotas."
                : "Training batch overview — schedule, logistics, seat allocations, and enrolled trainees."}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {editing ? (
              <>
                <ActionButton
                  type="button"
                  onClick={() => setSearchParams((prev) => { const next = new URLSearchParams(prev); next.delete("edit"); return next; }, { replace: true })}
                  className="bg-[#eff4ff] text-[#121c2a] hover:bg-[#e6eeff]"
                >
                  <X className="h-[18px] w-[18px]" />Cancel
                </ActionButton>
                <ActionButton type="button" onClick={() => void saveDraft()} disabled={isSubmitting || optionsLoading || Boolean(optionsError)} className="bg-[#dee9fc] text-[#006030] hover:bg-[#d9e3f6]">
                  <Bookmark className="h-[18px] w-[18px]" />Save Changes
                </ActionButton>
                {!restrictedEdit && (
                  <ActionButton type="button" onClick={() => void handleReady()} disabled={isSubmitting || optionsLoading || Boolean(optionsError)} className="bg-[#1b7a43] text-white shadow-sm hover:bg-[#006030] hover:shadow">
                    <BadgeCheck className="h-[18px] w-[18px]" />Save &amp; Ready
                  </ActionButton>
                )}
              </>
            ) : (
              <>
                <ActionButton type="button" onClick={() => navigate("/training/batches")} className="bg-[#eff4ff] text-[#121c2a] hover:bg-[#e6eeff]">
                  <ArrowLeft className="h-[18px] w-[18px]" />Back to Batches
                </ActionButton>
                {batch && batch.status === "UPCOMING" && (
                  <ActionButton
                    type="button"
                    onClick={() => setPendingTransition("ACTIVE")}
                    disabled={transitioning}
                    className="bg-[#1b7a43] text-white shadow-sm hover:bg-[#006030] hover:shadow"
                  >
                    <Play className="h-[18px] w-[18px]" />Start Batch
                  </ActionButton>
                )}
                {batch && batch.status === "ACTIVE" && (
                  <ActionButton
                    type="button"
                    onClick={() => setPendingTransition("COMPLETED")}
                    disabled={transitioning}
                    className="bg-[#dee9fc] text-[#006030] hover:bg-[#d9e3f6]"
                  >
                    <CircleCheck className="h-[18px] w-[18px]" />Mark Complete
                  </ActionButton>
                )}
                {batch && (
                  <ActionButton
                    type="button"
                    onClick={() => setSearchParams((prev) => { const next = new URLSearchParams(prev); next.set("edit", "1"); return next; })}
                    className="bg-[#eff4ff] text-[#121c2a] hover:bg-[#e6eeff]"
                  >
                    <Pencil className="h-[18px] w-[18px]" />Edit Batch
                  </ActionButton>
                )}
              </>
            )}
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-12 p-6">
          {batchLoading ? (
            <div className="flex flex-col items-center gap-3 rounded-xl bg-white p-16 text-center shadow-sm">
              <Loader2 className="h-8 w-8 animate-spin text-[#006030]" />
              <p className="text-sm text-[#3f4940]">Loading training batch…</p>
            </div>
          ) : batchError || !batch ? (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-red-200 bg-red-50 p-10 text-center">
              <p className="text-sm font-semibold text-red-800">{batchError || "Training batch not found."}</p>
              <ActionButton type="button" onClick={() => navigate("/training/batches")} className="bg-white text-[#121c2a] hover:bg-[#eff4ff]">
                <ArrowLeft className="h-4 w-4" />Back to Batches
              </ActionButton>
            </div>
          ) : editing ? (
          <>
          {optionsError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {optionsError}
            </div>
          )}
          {contextVisible && activeEngagement && (
            <section className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-xl bg-[#eff4ff] p-6 shadow-sm sm:flex-row sm:items-center">
              <span className="absolute bottom-0 left-0 top-0 w-1.5 bg-[#1b7a43]" />
              <div className="flex items-center gap-6 pl-1">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#1b7a43]/10 text-[#006030]">
                  <FileText className="h-6 w-6" />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#006030]">Engagement Context Attached</span>
                  <p className="text-sm font-semibold text-[#121c2a]">
                    {activeEngagement.organization_name || activeEngagement.engagement_name} —{" "}
                    <span className="rounded bg-[#dee9fc] px-1.5 py-0.5 font-mono text-xs font-medium text-[#3f4940]">{activeEngagement.reference_id}</span>
                    {" "}({activeEngagement.course_name})
                  </p>
                  <p className="text-xs text-[#3f4940]">Contract seat availability is checked again when the batch is saved.</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                <ActionButton
                  type="button"
                  onClick={() => {
                    if (activeEngagement.engagement_id) {
                      navigate(`/training/engagement-management/${activeEngagement.engagement_id}`);
                    } else {
                      toast.info("Engagement details are not connected in this UI.");
                    }
                  }}
                  className="bg-[#e6eeff] px-3 py-2 text-xs text-[#121c2a] hover:bg-[#dee9fc]"
                >
                  <Eye className="h-4 w-4" />View SOW
                </ActionButton>
                <button type="button" aria-label="Dismiss engagement context" onClick={() => setContextVisible(false)} className="p-2 text-[#3f4940] transition-colors hover:text-red-700">
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>
            </section>
          )}

          <form
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              void handleReady();
            }}
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
          >
            <div className="flex flex-col gap-12 lg:col-span-8">
              <section className="flex flex-col gap-6 rounded-xl bg-white p-6 shadow-sm">
                <SectionHeading number="01" title="Course & Training Batch Foundation" description="Standardized petroleum syllabus and identifier taxonomy." badge="Accredited Rig Syllabus" />
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <FieldLabel htmlFor="batch-course">
                      <span>Select Course  <span className="text-[#ba1a1a]">*</span></span>
                      <span className="text-[11px] font-normal text-[#3f4940]">IWCF / OPITO Verified</span>
                    </FieldLabel>
                    <Select
                      value={courseId ? String(courseId) : undefined}
                      disabled={optionsLoading || courses.length === 0 || restrictedEdit}
                      onValueChange={(value) => {
                        const nextCourseId = Number(value);
                        if (getValues("allocations").length > 0) {
                          setPendingCourseId(nextCourseId);
                          return;
                        }
                        void changeCourse(nextCourseId);
                      }}
                    >
                      <SelectTrigger id="batch-course" className="h-auto rounded-lg border-0 bg-[#eff4ff] px-3 py-3 text-sm text-[#121c2a] shadow-none focus:ring-2 focus:ring-[#1b7a43]">
                        <SelectValue placeholder={optionsLoading ? "Loading courses…" : "Select Course Module"} />
                      </SelectTrigger>
                      <SelectContent>
                        {courses.map((course) => (
                          <SelectItem key={course.id} value={String(course.id)}>{course.title}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError>{errors.course_id?.message}</FieldError>
                  </div>

                  <div className="flex flex-col gap-2 md:col-span-2">
                    <FieldLabel htmlFor="batch-name">Training Batch Designation Name <span className="text-[#ba1a1a]">*</span></FieldLabel>
                    <Input id="batch-name" placeholder="Enter Batch Name" {...register("name")} className="h-auto rounded-lg border-0 bg-[#eff4ff] px-3 py-3 text-sm text-[#121c2a] shadow-none  focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#1b7a43]" />
                    <FieldError>{errors.name?.message}</FieldError>
                    <span className="text-[11px] text-[#3f4940]">Public designation visible to corporate sponsors and candidate certificates.</span>
                  </div>

                  <div className="flex flex-col gap-2">
                    <FieldLabel htmlFor="batch-code"><span>Batch Reference ID</span><span className="font-mono text-[10px] text-[#006030]">AUTO-SYSTEM</span></FieldLabel>
                    <div className="flex items-center gap-2 rounded-lg bg-[#eff4ff] px-3 py-3 focus-within:ring-2 focus-within:ring-[#1b7a43]">
                      <Tag className="h-[18px] w-[18px] text-[#006030]" />
                      <input id="batch-code" type="text" placeholder="Enter Batch Reference ID" disabled={restrictedEdit} {...register("batch_code")} className="w-full bg-transparent font-mono text-xs font-semibold text-[#121c2a] outline-none placeholder:font-sans placeholder:font-normal disabled:opacity-60" />
                      <button type="button" onClick={regenerateCode} disabled={restrictedEdit} aria-label="Refresh batch reference ID" title="Generate a new batch reference ID" className="text-[#3f4940] hover:text-[#006030] disabled:opacity-40 disabled:hover:text-[#3f4940]">
                        <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <FieldError>{errors.batch_code?.message}</FieldError>
                  </div>

                  <div className="flex flex-col gap-2">
                    <FieldLabel htmlFor="registration-start">
                      <span>Registration Opens</span>
                      <span className="text-[11px] font-normal text-[#3f4940]">Optional window for enrollment</span>
                    </FieldLabel>
                    <DatePickerField
                      id="registration-start"
                      label="Registration opens date"
                      large
                      value={watch("registration_start_date") ?? ""}
                      onChange={(value) => setValue("registration_start_date", value, {
                        shouldDirty: true,
                        shouldTouch: true,
                        shouldValidate: true,
                      })}
                    />
                    <FieldError>{errors.registration_start_date?.message}</FieldError>
                  </div>

                  <div className="flex flex-col gap-2">
                    <FieldLabel htmlFor="registration-end">
                      <span>Registration Closes</span>
                      <span className="text-[11px] font-normal text-[#3f4940]">Leave empty for open enrollment</span>
                    </FieldLabel>
                    <DatePickerField
                      id="registration-end"
                      label="Registration closes date"
                      large
                      value={watch("registration_end_date") ?? ""}
                      onChange={(value) => setValue("registration_end_date", value, {
                        shouldDirty: true,
                        shouldTouch: true,
                        shouldValidate: true,
                      })}
                    />
                    <FieldError>{errors.registration_end_date?.message}</FieldError>
                  </div>
                </div>
              </section>

              <section className="flex flex-col gap-6 rounded-xl bg-white p-6 shadow-sm">
                <SectionHeading number="02" title="Module Scheduling & Venue Logistics" description="Configure dates, times, and venue locations for each module in this training batch." />
                <div className="flex items-center gap-3 rounded-xl border border-[#becabd]/30 bg-[#eff4ff] p-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#1b7a43] text-white shadow-sm"><ClipboardList className="h-5 w-5" /></span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="text-xs font-bold text-[#121c2a]">{selectedCourse?.delivery_mode || "Course delivery mode"}</span>
                    <span className="text-[11px] text-[#3f4940]">Modality defined at course specification level and locked for standardized certification compliance.</span>
                  </div>
                </div>
                {deliveryMode !== "ONLINE" && (
                  <div className="flex flex-col gap-2">
                    <FieldLabel htmlFor="batch-location">
                      <span>Batch Primary Base / Shore Terminal <span className="text-[#ba1a1a]">*</span></span>
                      <span className="text-[11px] font-normal text-[#3f4940]">Applies as the default venue for all modules</span>
                    </FieldLabel>
                    <Select value={locationId} onValueChange={updateLocation}>
                      <SelectTrigger id="batch-location" className="h-auto rounded-lg border-0 text-[#3f4940] bg-[#eff4ff] px-3 py-3 text-sm text-[#121c2a] shadow-none focus:ring-2 focus:ring-[#1b7a43]">
                        <SelectValue placeholder="Select a training base" />
                      </SelectTrigger>
                      <SelectContent>
                        {LOCATIONS.map((location) => (
                          <SelectItem key={location.id} value={location.id}>{location.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError>{errors.location?.message}</FieldError>
                  </div>
                )}
                {deliveryMode !== "PHYSICAL" && (
                  <div className="flex flex-col gap-2">
                    <FieldLabel htmlFor="batch-meet-url">
                      <span>Default Google Meet Link <span className="text-[#ba1a1a]">*</span></span>
                      <span className="text-[11px] font-normal text-[#3f4940]">Applies to all modules; edit a module link below if it differs</span>
                    </FieldLabel>
                    <Input
                      id="batch-meet-url"
                      type="url"
                      value={onlineUrl}
                      disabled={restrictedEdit}
                      onChange={(event) => updateDefaultMeetUrl(event.target.value)}
                      placeholder="Eg. https://meet.google.com/abc-defg-hij"
                      className="h-auto rounded-lg border-0 bg-[#eff4ff] px-3 py-3 text-sm text-[#121c2a] shadow-none  focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#1b7a43]"
                    />
                    <FieldError>{errors.online_url?.message}</FieldError>
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <FieldLabel htmlFor="batch-trainer">
                    <span>Trainer In Charge</span>
                    <span className="text-[11px] font-normal text-[#3f4940]">Applies to all modules by default — override per module below</span>
                  </FieldLabel>
                  <Select
                    value={trainerInCharge ? String(trainerInCharge) : "unassigned"}
                    onValueChange={updateTrainerInCharge}
                    disabled={trainers.length === 0}
                  >
                    <SelectTrigger id="batch-trainer" className="h-auto rounded-lg border-0 bg-[#eff4ff] px-3 py-3 text-sm text-[#121c2a] shadow-none focus:ring-2 focus:ring-[#1b7a43]">
                      <SelectValue placeholder={trainers.length === 0 ? "No trainer accounts yet" : "Select trainer in charge"} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">No trainer assigned</SelectItem>
                      {trainers.map((trainer) => (
                        <SelectItem key={trainer.id} value={String(trainer.id)}>
                          {trainer.name || trainer.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError>{errors.trainer_in_charge?.message}</FieldError>
                  {trainers.length === 0 && (
                    <p className="text-[11px] text-[#3f4940]">
                      No trainer accounts found. Create a user with the TRAINER role to assign one.
                    </p>
                  )}
                </div>
                <fieldset disabled={restrictedEdit} className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#3f4940]">Course Modules Timeline &amp; Cell Assignment ({sessions.fields.length} Modules){restrictedEdit ? " — locked" : ""}</span>
                    <span className="font-mono text-[11px] font-semibold text-[#006030]">{selectedCourse?.modules.reduce((hours, module) => hours + (Number(module.duration) || 0), 0) || 0} Total Contact Hours</span>
                  </div>
                  {sessions.fields.map((field, index) => {
                    const module = selectedCourse?.modules.find((item) => item.id === field.course_module_id);
                    return (
                      <article key={field.id} className="flex flex-col gap-3 rounded-xl border border-[#becabd]/20 bg-[#eff4ff] p-3 shadow-sm">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#006030]/10 text-xs font-bold text-[#006030]">{index + 1}</span>
                            <div className="min-w-0">
                              {module ? (
                                <>
                                  <span className="block text-sm font-bold text-[#121c2a]">{module.name}</span>
                                  <span className="mt-0.5 block text-[11px] text-[#3f4940]">{module.description || "Course module"}</span>
                                  <input type="hidden" {...register(`sessions.${index}.title`)} />
                                  <input type="hidden" {...register(`sessions.${index}.description`)} />
                                </>
                              ) : (
                                <Input aria-label={`Session ${index + 1} title`} {...register(`sessions.${index}.title`)} placeholder="Session title" className="h-8 bg-white text-sm" />
                              )}
                              <input type="hidden" value={field.course_module_id ?? ""} {...register(`sessions.${index}.course_module_id`, { setValueAs: (value) => value === "" ? null : Number(value) })} />
                              <FieldError>{getSessionError(index, "title")}</FieldError>
                            </div>
                          </div>
                          <span className="shrink-0 rounded bg-[#dee9fc] px-2 py-1 font-mono text-[10px] font-semibold uppercase text-[#3f4940]">Module</span>
                        </div>
                        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                          <div className="flex flex-col gap-1.5">
                            <label htmlFor={`session-date-${index}`} className="text-[11px] font-semibold text-[#121c2a]">Session Date</label>
                            <DatePickerField
                              id={`session-date-${index}`}
                              label={`Session ${index + 1} date`}
                              value={watch(`sessions.${index}.session_date`)}
                              onChange={(value) => setValue(`sessions.${index}.session_date`, value, {
                                shouldDirty: true,
                                shouldTouch: true,
                                shouldValidate: true,
                              })}
                            />
                            <FieldError>{getSessionError(index, "session_date")}</FieldError>
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <div className="grid grid-cols-2 gap-2">
                              <div className="flex min-w-0 flex-col gap-1">
                                <span className="text-[11px] font-semibold text-[#121c2a]">Start time</span>
                                <TimePicker
                                  id={`Session ${index + 1} start time`}
                                  value={watch(`sessions.${index}.start_time`)}
                                  onChange={(value) => setValue(`sessions.${index}.start_time`, value, {
                                    shouldDirty: true,
                                    shouldTouch: true,
                                    shouldValidate: true,
                                  })}
                                />
                              </div>
                              <div className="flex min-w-0 flex-col gap-1">
                                <span className="text-[11px] font-semibold text-[#121c2a]">End time</span>
                                <TimePicker
                                  id={`Session ${index + 1} end time`}
                                  value={watch(`sessions.${index}.end_time`)}
                                  onChange={(value) => setValue(`sessions.${index}.end_time`, value, {
                                    shouldDirty: true,
                                    shouldTouch: true,
                                    shouldValidate: true,
                                  })}
                                />
                              </div>
                            </div>
                            <FieldError>{getSessionError(index, "start_time") || getSessionError(index, "end_time")}</FieldError>
                          </div>
                          {deliveryMode !== "ONLINE" && (
                            <div className="flex flex-col gap-1.5">
                              <label htmlFor={`session-location-${index}`} className="text-[11px] font-semibold text-[#121c2a]">
                                Module Venue <span className="text-[#ba1a1a]">*</span>
                              </label>
                              <Select
                                value={watch(`sessions.${index}.location`) || undefined}
                                onValueChange={(value) => setValue(`sessions.${index}.location`, value, {
                                  shouldDirty: true,
                                  shouldTouch: true,
                                  shouldValidate: true,
                                })}
                              >
                                <SelectTrigger id={`session-location-${index}`} className="h-auto rounded-lg border-0 bg-white px-3 py-2 text-xs text-[#121c2a] shadow-none focus:ring-2 focus:ring-[#1b7a43]">
                                  <SelectValue placeholder="Select module venue" />
                                </SelectTrigger>
                                <SelectContent>
                                  {LOCATIONS.map((location) => (
                                    <SelectItem key={location.id} value={location.label}>{location.label}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FieldError>{getSessionError(index, "location")}</FieldError>
                            </div>
                          )}
                          {deliveryMode !== "PHYSICAL" && (
                            <div className="flex flex-col gap-1.5">
                              <label htmlFor={`session-meet-url-${index}`} className="text-[11px] font-semibold text-[#121c2a]">
                                Module Google Meet Link <span className="text-[#ba1a1a]">*</span>
                              </label>
                              <Input
                                id={`session-meet-url-${index}`}
                                type="url"
                                {...register(`sessions.${index}.online_url`)}
                                placeholder="https://meet.google.com/abc-defg-hij"
                                className="h-auto rounded-lg border-0 bg-white px-3 py-2 text-xs text-[#121c2a] shadow-none focus-visible:ring-2 focus-visible:ring-[#1b7a43]"
                              />
                              <FieldError>{getSessionError(index, "online_url")}</FieldError>
                            </div>
                          )}
                          <div className="flex flex-col gap-1.5 sm:col-span-2">
                            <label htmlFor={`session-trainer-${index}`} className="text-[11px] font-semibold text-[#121c2a]">
                              Module Trainer
                            </label>
                            <Select
                              value={watch(`sessions.${index}.trainer_user_id`)
                                ? String(watch(`sessions.${index}.trainer_user_id`))
                                : "unassigned"}
                              onValueChange={(value) => setValue(
                                `sessions.${index}.trainer_user_id`,
                                value === "unassigned" ? null : Number(value),
                                { shouldDirty: true, shouldTouch: true, shouldValidate: true },
                              )}
                              disabled={trainers.length === 0}
                            >
                              <SelectTrigger id={`session-trainer-${index}`} className="h-auto rounded-lg border-0 bg-white px-3 py-2 text-xs text-[#121c2a] shadow-none focus:ring-2 focus:ring-[#1b7a43]">
                                <SelectValue placeholder="Select module trainer" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="unassigned">No trainer assigned</SelectItem>
                                {trainers.map((trainer) => (
                                  <SelectItem key={trainer.id} value={String(trainer.id)}>
                                    {trainer.name || trainer.email}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FieldError>{getSessionError(index, "trainer_user_id")}</FieldError>
                          </div>
                        </div>
                        {/* <button type="button" onClick={() => sessions.remove(index)} className="self-end text-[11px] font-semibold text-[#3f4940] hover:text-red-700">Remove session</button> */}
                      </article>
                    );
                  })}
                  <FieldError>{errors.sessions?.message}</FieldError>
                  {/* <button type="button" onClick={addSession} className="inline-flex items-center gap-2 self-start rounded-lg px-2 py-1 text-xs font-semibold text-[#006030] hover:bg-[#eff4ff]">
                    <Plus className="h-4 w-4" />Add Module Session
                  </button> */}
                </fieldset>
              </section>

              <section className="flex flex-col gap-6 rounded-xl bg-white p-6 shadow-sm">
                <SectionHeading number="04" title="Capacity" description="Configure automated gating thresholds to govern simulator seat allocations." />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="flex flex-col gap-2 rounded-xl bg-[#eff4ff] p-3">
                    <FieldLabel htmlFor="capacity"><span>Maximum Capacity <span className="text-[#ba1a1a]">*</span></span><span className="font-bold text-[#006030]">{capacity} Seats Total</span></FieldLabel>
                    <div className="flex items-center gap-3">
                      <Input id="capacity" type="number" min={1} max={1000} {...register("capacity", { valueAsNumber: true })} className="h-auto w-28 rounded-lg border-0 bg-white px-3 py-2 text-center text-xl font-bold text-[#121c2a] shadow-none focus-visible:ring-2 focus-visible:ring-[#1b7a43]" />
                      <span className="text-xs leading-tight text-[#3f4940]">Hard registration limit. Portal will prevent over-subscription once {capacity} candidate slots are confirmed.</span>
                    </div>
                    <FieldError>{errors.capacity?.message}</FieldError>
                  </div>
                  <div className="flex flex-col gap-2 rounded-xl bg-[#eff4ff] p-3">
                    <FieldLabel htmlFor="quorum"><span>Minimum Quorum Threshold</span><span className="font-bold text-[#6c4d00]">{watch("min_quorum")} Trainees Req.</span></FieldLabel>
                    <div className="flex items-center gap-3">
                      <Input id="quorum" type="number" min={1} max={Number(capacity) || 1} {...register("min_quorum", { valueAsNumber: true })} className="h-auto w-28 rounded-lg border-0 bg-white px-3 py-2 text-center text-xl font-bold text-[#121c2a] shadow-none focus-visible:ring-2 focus-visible:ring-[#1b7a43]" />
                      <span className="text-xs leading-tight text-[#3f4940]">Threshold for operational mobilization. Batch triggers auto-alert to Lead Assessor 48 hrs prior if unfulfilled.</span>
                    </div>
                    <FieldError>{errors.min_quorum?.message}</FieldError>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4">
                  <div className="flex flex-col gap-2">
                    <FieldLabel htmlFor="batch-notes">Operational Notes</FieldLabel>
                    <textarea id="batch-notes" {...register("notes")} maxLength={2000} placeholder="Add HSE, yard, or mobilization notes..." className="min-h-24 w-full rounded-lg border-0 bg-[#eff4ff] px-3 py-3 text-sm text-[#121c2a] outline-none focus:bg-white focus:ring-2 focus:ring-[#1b7a43]" />
                    <FieldError>{errors.notes?.message}</FieldError>
                  </div>
                </div>
              </section>

              <fieldset disabled={restrictedEdit} className="m-0 min-w-0 border-0 p-0">
              <section className="flex flex-col gap-5 rounded-xl bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-4 border-b border-[#becabd]/20 pb-4">
                  <div className="flex items-center gap-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#006030]/10 text-base font-bold text-[#006030]">05</span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold leading-tight text-[#121c2a]">Multi-Organization Seat Allocation</h2>
                        <span className="rounded bg-[#1b7a43]/10 px-2 py-1 text-[11px] font-bold text-[#006030]">Quotas &amp; SOWs</span>
                      </div>
                      <p className="mt-1 text-xs text-[#3f4940]">Associate this training batch's seats with contract quotas or open enrollment streams.</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ActionButton
                      type="button"
                      onClick={() => {
                        setSelectedQuotaIds([]);
                        setQuotaDialogOpen(true);
                      }}
                      className="h-10 w-full bg-[#1b7a43] text-xs text-white shadow-sm hover:bg-[#006030] sm:w-auto"
                    >
                      <Plus className="h-[18px] w-[18px]" />Add Corporate Allocation
                    </ActionButton>
                    <button type="button" onClick={addOpenEnrollment} disabled={hasOpenEnrollment} title={hasOpenEnrollment ? "Public enrollment seats already added" : undefined} className="h-10 w-full rounded-lg bg-[#eff4ff] px-3 py-2 text-xs font-semibold text-[#006030] hover:bg-[#dee9fc] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">Add Public Seats</button>
                  </div>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-[#becabd]/30 bg-[#eff4ff] p-3 shadow-sm">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-2">
                        <Users className="h-5 w-5 text-[#006030]" />
                        <span className="text-xs font-bold uppercase tracking-wide text-[#121c2a]">Capacity Distribution:</span>
                        <span className="font-mono text-sm font-bold text-[#121c2a]">{assignedSeats} / {capacity} Seats Allocated</span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded border border-[#1b7a43]/20 bg-[#1b7a43]/10 px-2 py-1 font-mono text-[11px] font-semibold text-[#006030]">
                        <Handshake className="h-3.5 w-3.5" />Total SOW Trainees Agreed Across Contracts: {totalCommitment} Trainees
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#afeec2] px-3 py-1 text-[11px] font-bold text-[#336e4b]"><span className="h-1.5 w-1.5 rounded-full bg-[#006030]" />{committedPercent}% Fully Committed</span>
                      <span className="rounded-full bg-[#dee9fc] px-3 py-1 text-[11px] font-semibold text-[#3f4940]">{Math.max(0, unallocatedSeats)} Unallocated</span>
                    </div>
                  </div>
                  {assignedSeats > Number(capacity) && (
                    <p role="alert" aria-live="assertive" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                      Allocated seats exceed this batch&apos;s maximum capacity of {capacity}. Fix this before saving.
                    </p>
                  )}
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white shadow-sm">
                    {allocationRows.map((allocation, index) => {
                      const color = allocation.allocation_type === "OPEN_ENROLLMENT"
                        ? "#fcbc22"
                        : ALLOCATION_COLORS[index % ALLOCATION_COLORS.length];
                      return (
                        <div
                          key={allocation.id}
                          title={`${allocation.option?.organization_name || "Open Public Enrollment"}: ${allocation.seats_assigned} seats`}
                          className="h-full transition-all"
                          style={{
                            width: `${capacity ? (Number(allocation.seats_assigned) / Number(capacity)) * 100 : 0}%`,
                            backgroundColor: color,
                          }}
                        />
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#becabd]/20 pt-2 text-[11px] text-[#3f4940]">
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                      {allocationRows.map((allocation, index) => {
                        const color = allocation.allocation_type === "OPEN_ENROLLMENT"
                          ? "#fcbc22"
                          : ALLOCATION_COLORS[index % ALLOCATION_COLORS.length];
                        return (
                          <span key={allocation.id} className="inline-flex items-center gap-1.5 font-medium text-[#121c2a]">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                            {allocation.option?.organization_name || "Open Public Enrollment"} ({allocation.seats_assigned} seats · {capacity ? Math.round((Number(allocation.seats_assigned) / Number(capacity)) * 100) : 0}% batch)
                          </span>
                        );
                      })}
                      {allocationRows.length === 0 && <span>No seat allocations added.</span>}
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#006030]"><CircleCheck className="h-3.5 w-3.5" />Ready for Roster Mapping</span>
                  </div>
                </div>

                {errors.allocations?.message &&
                  errors.allocations.message !== "Allocated seats cannot exceed training batch capacity." && (
                    <FieldError>{errors.allocations.message}</FieldError>
                  )}
                <div className="overflow-hidden rounded-xl border border-[#becabd]/30 bg-white shadow-sm">
                  <div className="hidden grid-cols-12 gap-3 border-b border-[#becabd]/20 bg-[#dee9fc]/60 px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#3f4940] md:grid">
                    <div className="col-span-4">Organization &amp; Contract SOW</div>
                    <div className="col-span-2">Agreed Trainees / Contract Quota</div>
                    <div className="col-span-3">Batch Fulfillment</div>
                    <div className="col-span-2 text-center">Assigned This Batch</div>
                    <div className="col-span-1 text-right">Action</div>
                  </div>
                  {allocationRows.map((allocation, index) => {
                    const option = allocation.option;
                    const quota = allocation.allocation_type === "OPEN_ENROLLMENT" ? null : option;
                    const seatsRegistration = register(`allocations.${index}.seats_assigned`, { valueAsNumber: true });
                    const isPublicSeats = allocation.allocation_type === "OPEN_ENROLLMENT";
                    const fulfillmentTarget = quota?.agreed_quantity ?? (isPublicSeats ? waitlistCount : 0);
                    const fulfillment = fulfillmentTarget
                      ? Math.min(100, Math.round((allocation.seats_assigned / fulfillmentTarget) * 100))
                      : 0;
                    return (
                      <div key={allocation.id} className="grid grid-cols-1 items-center gap-3 border-b border-[#becabd]/20 px-4 py-4 transition-colors last:border-0 hover:bg-[#eff4ff] md:grid-cols-12">
                        <div className="flex min-w-0 items-center gap-3 md:col-span-4">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#8a6400]/20 text-xs font-bold text-[#6c4d00] shadow-sm">
                            {quota?.organization_name?.slice(0, 2).toUpperCase() || "OP"}
                          </span>
                          <div className="flex min-w-0 flex-col">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-[#121c2a]">{quota?.organization_name || "Open Public Enrollment"}</span>
                              {quota && <span className="rounded bg-[#e6eeff] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#3f4940]">{quota.reference_id}</span>}
                            </div>
                            <span className="truncate text-[11px] text-[#3f4940]">{quota?.course_name || "Self-funded public enrollment"}</span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 md:col-span-2">
                          <span className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#121c2a]"><FileText className="h-3.5 w-3.5 text-[#006030]" />{quota ? `${quota.agreed_quantity} Agreed Trainees` : "Public Seats"}</span>
                          <span className="text-[10px] leading-tight text-[#3f4940]">{quota ? quota.engagement_name : `${waitlistCount} on waitlist`}</span>
                        </div>
                        <div className="flex flex-col gap-1.5 md:col-span-3">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-[#3f4940] md:hidden">Batch fulfillment</span>
                            <span className="text-[#3f4940]">
                              {quota
                                ? `${allocation.seats_assigned} of ${quota.agreed_quantity} agreed trainees assigned`
                                : isPublicSeats
                                  ? `${allocation.seats_assigned} of ${waitlistCount} waitlisted assigned`
                                  : "Not applicable"}
                            </span>
                            {fulfillmentTarget > 0 && <span className="shrink-0 font-mono text-[10px] font-semibold text-[#121c2a]">{fulfillment}%</span>}
                          </div>
                          {fulfillmentTarget > 0 && (
                            <div
                              role="progressbar"
                              aria-label={`${quota?.organization_name || quota?.engagement_name || "Public seats"} batch fulfillment`}
                              aria-valuemin={0}
                              aria-valuemax={fulfillmentTarget}
                              aria-valuenow={allocation.seats_assigned}
                              className="h-1.5 w-full overflow-hidden rounded-full bg-[#dee9fc]"
                            >
                              <div className="h-full bg-[#006030] transition-all" style={{ width: `${fulfillment}%` }} />
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between md:col-span-2 md:justify-center">
                          <span className="text-xs font-medium text-[#3f4940] md:hidden">Assigned this batch</span>
                          <div className="flex items-center overflow-hidden rounded-lg border border-[#becabd]/30 bg-white shadow-sm">
                            <button type="button" title="Decrease seats" aria-label={`Decrease seats for ${quota?.organization_name || "Open Public Enrollment"}`} onClick={() => adjustAllocationSeats(index, -1)} className="flex h-7 w-7 items-center justify-center text-xs font-bold text-[#3f4940] transition-colors hover:bg-[#dee9fc] hover:text-[#121c2a]"><Minus className="h-3 w-3" /></button>
                            <input
                              aria-label={`Seats assigned to ${quota?.organization_name || "Open Public Enrollment"}`}
                              type="number"
                              min={0}
                              max={quota?.available_seats}
                              {...seatsRegistration}
                              onChange={(event) => {
                                const enteredSeats = event.currentTarget.valueAsNumber;
                                const normalizedSeats = Number.isFinite(enteredSeats)
                                  ? Math.max(0, Math.min(enteredSeats, getAllocationSeatLimit(index)))
                                  : 0;
                                event.currentTarget.value = String(normalizedSeats);
                                setValue(`allocations.${index}.seats_assigned`, normalizedSeats, {
                                  shouldDirty: true,
                                });
                              }}
                              className="h-7 w-10 bg-transparent text-center text-xs font-bold text-[#006030] outline-none"
                            />
                            <button type="button" title="Increase seats" aria-label={`Increase seats for ${quota?.organization_name || "Open Public Enrollment"}`} onClick={() => adjustAllocationSeats(index, 1)} className="flex h-7 w-7 items-center justify-center text-xs font-bold text-[#3f4940] transition-colors hover:bg-[#dee9fc] hover:text-[#121c2a]"><Plus className="h-3 w-3" /></button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between md:col-span-1 md:justify-end">
                          <span className="text-xs font-medium text-[#3f4940] md:hidden">Action</span>
                          <button type="button" aria-label={`Remove ${quota?.organization_name || "Open Public Enrollment"}`} onClick={() => allocations.remove(index)} className="p-2 text-[#3f4940] transition-colors hover:text-red-700">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {allocationRows.length === 0 && <div className="px-4 py-8 text-center text-sm text-[#3f4940]">Add a contract quota or public enrollment seats.</div>}
                </div>
              </section>
              </fieldset>
            </div>

            <aside className="flex flex-col gap-6 lg:col-span-4">
              {deliveryMode !== "ONLINE" && (
                <section className="flex flex-col overflow-hidden rounded-xl bg-white shadow-sm">
                  <div className="relative h-44 w-full">
                    <img src={yardImage} alt="Oil and gas engineers working at an industrial drilling rig" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#27313f]/80 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <span className="rounded bg-[#006030] px-2 py-1 text-[10px] font-bold uppercase tracking-wider">Yard Inspection Verified</span>
                      <h3 className="mt-2 text-sm font-bold text-white" style={{ fontFamily: "'Work Sans', sans-serif" }}>{selectedLocation.id === "ph-yard" ? "Port Harcourt High-Pressure Bay 4" : selectedLocation.label.split(" / ")[0]}</h3>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 p-6">
                    <div className="flex items-center justify-between gap-2 text-xs"><span className="text-[#3f4940]">Facility Rating</span><span className="flex items-center gap-1.5 font-semibold text-[#121c2a]"><BadgeCheck className="h-4 w-4 text-[#6c4d00]" />IWCF Class A Certified</span></div>
                    <div className="flex items-center justify-between gap-2 text-xs"><span className="text-[#3f4940]">Simulator Type</span><span className="text-right font-semibold text-[#121c2a]">DrillSIM 5000 Cyber Chair</span></div>
                    <div className="flex items-center justify-between gap-2 text-xs"><span className="text-[#3f4940]">Assessor Ratio</span><span className="text-right font-semibold text-[#121c2a]">1 : 8 (Safety Mandate Compliant)</span></div>
                  </div>
                </section>
              )}
              <section className="flex flex-col gap-2 rounded-xl bg-[#dee9fc]/60 p-6">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#006030]"><Gavel className="h-4 w-4" />NUPRC &amp; IWCF Audit Standard</div>
                <p className="text-xs leading-relaxed text-[#3f4940]">All candidates must have verifiable NOGIC JQS candidate registration numbers submitted at least 48 hours prior to start date for certification filing.</p>
              </section>
            </aside>

            <div className="flex flex-col justify-between gap-4 rounded-xl bg-white p-6 shadow-md sm:flex-row sm:items-center lg:col-span-12">
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3f4940]">Lifecycle State</span>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${batch?.status === "DRAFT" ? "bg-[#8a6400]" : batch?.status === "ACTIVE" ? "bg-[#006030]" : "bg-[#3f4940]"}`} />
                  <span className="text-sm font-bold text-[#121c2a]">{batch?.status === "DRAFT" ? "Draft Training Batch" : `${batch?.status === "UPCOMING" ? "Upcoming" : batch?.status === "ACTIVE" ? "In Progress" : batch?.status === "COMPLETED" ? "Completed" : "Cancelled"} Training Batch`}</span>
                  <span className="text-xs text-[#3f4940]">{restrictedEdit ? "(Schedule locked — logistics editable)" : batch?.status === "DRAFT" ? "(Not yet visible in Candidate Self-Service)" : ""}</span>
                </div>
              </div>
              <div className="flex w-full flex-wrap justify-end gap-2 sm:w-auto">
                <ActionButton type="button" onClick={() => navigate("/training/batches")} className="bg-[#eff4ff] text-[#121c2a] hover:bg-[#e6eeff]"><X className="h-[18px] w-[18px]" />Cancel</ActionButton>
                <ActionButton type="button" disabled={isSubmitting || optionsLoading || Boolean(optionsError)} onClick={() => void saveDraft()} className="bg-[#dee9fc] text-[#006030] hover:bg-[#d9e3f6]"><Save className="h-[18px] w-[18px]" />Save Changes</ActionButton>
                {!restrictedEdit && (
                  <ActionButton type="button" disabled={isSubmitting || optionsLoading || Boolean(optionsError)} onClick={() => void handleReady()} className="bg-[#1b7a43] px-6 text-white shadow-md hover:bg-[#006030] hover:shadow-lg"><Rocket className="h-[18px] w-[18px]" />Save &amp; Ready</ActionButton>
                )}
              </div>
            </div>
          </form>
          </>
          ) : (
            <BatchDetailsView batch={batch} detailVersion={detailVersion} />
          )}
          <Dialog
            open={quotaDialogOpen}
            onOpenChange={(open) => {
              setQuotaDialogOpen(open);
              if (!open) setSelectedQuotaIds([]);
            }}
          >
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Choose contract quotas</DialogTitle>
                <DialogDescription>Select one or more available quotas to add to this training batch.</DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-2">
                {allocationOptions.map((option) => {
                  const alreadyAdded = watchedAllocations.some(
                    (allocation) => allocation.allocation_type === "CONTRACT"
                      && allocation.engagement_item_id === option.engagement_item_id,
                  );
                  const allocatedElsewhere = Boolean(option.allocated_batch_id) && option.allocated_batch_id !== batch.id;
                  const disabled = alreadyAdded || option.available_seats <= 0 || allocatedElsewhere;
                  const selected = selectedQuotaIds.includes(option.engagement_item_id);
                  return (
                    <button
                      key={option.engagement_item_id}
                      type="button"
                      onClick={() => setSelectedQuotaIds((current) => (
                        selected
                          ? current.filter((id) => id !== option.engagement_item_id)
                          : [...current, option.engagement_item_id]
                      ))}
                      disabled={disabled}
                      aria-pressed={selected}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        selected
                          ? "border-[#1b7a43] bg-[#1b7a43]/10 ring-1 ring-[#1b7a43]"
                          : "border-[#becabd]/50 bg-white hover:border-[#1b7a43]/60 hover:bg-[#eff4ff]"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-[#121c2a]">
                          {option.organization_name || option.engagement_name}
                        </span>
                        <span className="mt-1 block text-xs text-[#3f4940]">
                          {option.reference_id} · {option.course_name}
                          {allocatedElsewhere && (
                            <span className="ml-1 font-semibold text-rose-700">· allocated to another batch</span>
                          )}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-[#006030]">
                        {alreadyAdded
                          ? "Already added"
                          : allocatedElsewhere
                            ? "Allocated elsewhere"
                            : ` ${option.agreed_quantity} Agreed · ${option.available_seats} Unallocated`}
                      </span>
                    </button>
                  );
                })}
                {allocationOptions.length === 0 && (
                  <p className="rounded-lg bg-[#eff4ff] p-4 text-sm text-[#3f4940]">
                    No active contract quotas are available for this course. You can still add public enrollment seats.
                  </p>
                )}
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setQuotaDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={selectedQuotaIds.length === 0}
                  onClick={() => {
                    if (addContractAllocations()) setQuotaDialogOpen(false);
                  }}
                  className="bg-[#1b7a43] text-white hover:bg-[#006030]"
                >
                  Add selected quotas ({selectedQuotaIds.length})
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <AlertDialog
            open={pendingCourseId !== null}
            onOpenChange={(open) => {
              if (!open) setPendingCourseId(null);
            }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Change course and clear allocations?</AlertDialogTitle>
                <AlertDialogDescription>
                  This batch has contract or public enrollment allocations. Changing the course will remove all of them. Do you want to continue?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setPendingCourseId(null)}>Keep current course</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    if (pendingCourseId !== null) void changeCourse(pendingCourseId);
                    setPendingCourseId(null);
                  }}
                  className="bg-red-700 text-white hover:bg-red-800"
                >
                  Change course and clear allocations
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <ConfirmDialog
            open={pendingTransition !== null}
            onOpenChange={(open) => { if (!open && !transitioning) setPendingTransition(null); }}
            title={pendingTransition === "ACTIVE" ? "Start this batch?" : "Mark this batch complete?"}
            description={
              pendingTransition === "ACTIVE"
                ? "The batch will move to In Progress. Enrolled trainees will see their training as active and attendance/progress can begin."
                : "The batch will be marked Completed. This does not issue certificates — that stays a separate step."
            }
            confirmLabel={pendingTransition === "ACTIVE" ? "Start Batch" : "Mark Complete"}
            onConfirm={() => void runStatusTransition()}
          />
        </div>
      </div>
    </AdminPageShell>
  );
}

const BATCH_STATUS_META: Record<string, { label: string; badge: string; dot: string }> = {
  DRAFT: { label: "Draft", badge: "bg-[#e6eeff] text-[#3f4940]", dot: "bg-[#8a6400]" },
  UPCOMING: { label: "Upcoming", badge: "bg-[#fff4d6] text-[#6c4d00]", dot: "bg-[#8a6400]" },
  ACTIVE: { label: "In Progress", badge: "bg-[#afeec2] text-[#336e4b]", dot: "bg-[#006030]" },
  COMPLETED: { label: "Completed", badge: "bg-[#dee9fc] text-[#3f4940]", dot: "bg-[#3f4940]" },
  CANCELLED: { label: "Cancelled", badge: "bg-red-50 text-red-700", dot: "bg-red-600" },
};

function formatBatchDate(value?: string | null) {
  if (!value) return "—";
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatBatchDateTime(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTimeRange(start?: string | null, end?: string | null) {
  if (!start) return "—";
  const fmt = (value: string) => {
    const [hours, minutes] = value.split(":").map(Number);
    const date = new Date(2000, 0, 1, hours, minutes);
    return format(date, "p");
  };
  return end ? `${fmt(start)} – ${fmt(end)}` : fmt(start);
}

function registrationWindowText(batch: TrainingBatchDetail) {
  const opens = batch.registration_start_date;
  const closes = batch.registration_end_date;
  if (opens && closes) {
    return opens === closes
      ? `Closes ${formatBatchDate(closes)}`
      : `${formatBatchDate(opens)} – ${formatBatchDate(closes)}`;
  }
  if (opens) return `From ${formatBatchDate(opens)}`;
  if (closes) return `Until ${formatBatchDate(closes)}`;
  return "Open enrollment";
}

function BatchStatusBadge({ status }: { status: string }) {
  const meta = BATCH_STATUS_META[status] ?? BATCH_STATUS_META.DRAFT;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${meta.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

function FactCard({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof CalendarDays;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-[#becabd]/30 bg-white p-4 shadow-sm">
      <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3f4940]">
        <Icon className="h-3.5 w-3.5 text-[#006030]" />{label}
      </span>
      <div className="text-sm font-semibold leading-snug text-[#121c2a]">{children}</div>
    </div>
  );
}

function BatchDetailsView({ batch, detailVersion }: { batch: TrainingBatchDetail; detailVersion: number }) {
  const [tab, setTab] = useState<"overview" | "schedule" | "trainees" | "waitlist">("overview");
  const [enrollments, setEnrollments] = useState<TrainingBatchEnrollment[] | null>(null);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
  const [enrollmentsError, setEnrollmentsError] = useState("");
  const [waitlist, setWaitlist] = useState<TrainingBatchWaitlistEntry[] | null>(null);
  const [waitlistLoading, setWaitlistLoading] = useState(false);
  const [waitlistError, setWaitlistError] = useState("");

  useEffect(() => {
    if (tab !== "trainees") return;
    let cancelled = false;
    setEnrollmentsLoading(true);
    setEnrollmentsError("");
    fetchTrainingBatchEnrollments(batch.id)
      .then((response) => {
        if (!cancelled) setEnrollments(response.enrollments);
      })
      .catch((error: unknown) => {
        if (!cancelled) setEnrollmentsError(error instanceof Error ? error.message : "Unable to load enrolled trainees.");
      })
      .finally(() => {
        if (!cancelled) setEnrollmentsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, batch.id, detailVersion]);

  useEffect(() => {
    if (tab !== "waitlist") return;
    let cancelled = false;
    setWaitlistLoading(true);
    setWaitlistError("");
    fetchTrainingBatchWaitlist(batch.id)
      .then((response) => {
        if (!cancelled) setWaitlist(response.waitlist);
      })
      .catch((error: unknown) => {
        if (!cancelled) setWaitlistError(error instanceof Error ? error.message : "Unable to load the waitlist.");
      })
      .finally(() => {
        if (!cancelled) setWaitlistLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, batch.id]);

  const tabs = [
    { id: "overview" as const, label: "Overview", icon: ClipboardList },
    { id: "schedule" as const, label: "Schedule", icon: CalendarDays, count: batch.sessions.length },
    { id: "trainees" as const, label: "Enrolled Trainees", icon: Users, count: enrollments?.length ?? batch.enrolled_count },
    { id: "waitlist" as const, label: "Waitlist", icon: Bell, count: waitlist?.length ?? batch.waitlist_count },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#becabd]/30 pb-1">
        {tabs.map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              tab === id
                ? "bg-[#1b7a43]/10 text-[#006030]"
                : "text-[#3f4940] hover:bg-[#eff4ff] hover:text-[#121c2a]"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
            {typeof count === "number" && count > 0 && (
              <span className="rounded-full bg-[#dee9fc] px-2 py-0.5 text-[11px] font-bold text-[#3f4940]">{count}</span>
            )}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="flex flex-col gap-6">
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <FactCard icon={GraduationCap} label="Course">
              <span className="block">{batch.course_title}</span>
              {batch.course_code && <span className="mt-0.5 block font-mono text-[11px] font-medium text-[#3f4940]">{batch.course_code}</span>}
            </FactCard>
            <FactCard icon={Tag} label="Batch Reference">
              <span className="font-mono text-xs">{batch.batch_code}</span>
            </FactCard>
            <FactCard icon={ClipboardList} label="Status">
              <BatchStatusBadge status={batch.status} />
            </FactCard>
            <FactCard icon={MapPin} label="Delivery Mode">
              {batch.delivery_mode}
            </FactCard>
            <FactCard icon={MapPin} label={batch.delivery_mode === "ONLINE" ? "Online Venue" : "Location"}>
              {batch.delivery_mode === "ONLINE" ? (
                batch.online_url ? (
                  <a href={batch.online_url} target="_blank" rel="noreferrer" className="break-all text-[#006030] underline decoration-[#006030]/40 underline-offset-2 hover:decoration-[#006030]">
                    {batch.online_url}
                  </a>
                ) : "Online"
              ) : (
                batch.location || "Not assigned"
              )}
            </FactCard>
            <FactCard icon={UserRound} label="Trainer In Charge">
              {batch.trainer_in_charge_name || "Not assigned"}
            </FactCard>
            <FactCard icon={CalendarDays} label="Training Dates">
              {batch.start_date || batch.end_date
                ? `${formatBatchDate(batch.start_date)} – ${formatBatchDate(batch.end_date)}`
                : "Not scheduled"}
            </FactCard>
            <FactCard icon={Users} label="Capacity">
              {batch.capacity != null ? `${batch.capacity} seats` : "Not set"}
              {batch.min_quorum != null && <span className="mt-0.5 block text-[11px] font-medium text-[#3f4940]">Min. quorum: {batch.min_quorum} trainees</span>}
            </FactCard>
            <FactCard icon={Clock3} label="Registration Window">
              {registrationWindowText(batch)}
            </FactCard>
          </section>

          {batch.notes && (
            <section className="rounded-xl border border-[#becabd]/30 bg-white p-5 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#3f4940]">Operational Notes</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#121c2a]">{batch.notes}</p>
            </section>
          )}

          <section className="overflow-hidden rounded-xl border border-[#becabd]/30 bg-white shadow-sm">
            <div className="border-b border-[#becabd]/20 px-5 py-4">
              <h3 className="text-sm font-bold text-[#121c2a]">Seat Allocations</h3>
              <p className="mt-0.5 text-xs text-[#3f4940]">Contract quotas and public enrollment seats assigned to this batch.</p>
            </div>
            {batch.allocations.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-[#3f4940]">No seat allocations on this batch.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="border-b border-[#becabd]/20 bg-[#eff4ff]/60 text-left text-[11px] font-bold uppercase tracking-wider text-[#3f4940]">
                      <th className="px-5 py-3">Organization / Quota</th>
                      <th className="px-5 py-3">Type</th>
                      <th className="px-5 py-3 text-right">Agreed</th>
                      <th className="px-5 py-3 text-right">Assigned</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batch.allocations.map((allocation) => (
                      <tr key={allocation.id} className="border-b border-[#becabd]/10 last:border-0">
                        <td className="px-5 py-3">
                          <span className="block font-semibold text-[#121c2a]">
                            {allocation.organization_name || "Open Public Enrollment"}
                          </span>
                          <span className="mt-0.5 block text-xs text-[#3f4940]">
                            {allocation.engagement_id ? (
                              <Link
                                to={`/training/engagement-management/${allocation.engagement_id}`}
                                className="font-medium text-[#1b7a43] underline-offset-2 hover:underline"
                              >
                                {allocation.engagement_name || allocation.course_name || "View engagement"}
                                {allocation.reference_id && <span className="ml-1 font-mono">· {allocation.reference_id}</span>}
                              </Link>
                            ) : (
                              <>
                                {allocation.engagement_name || allocation.course_name || "Self-funded public enrollment"}
                                {allocation.reference_id && <span className="ml-1 font-mono">· {allocation.reference_id}</span>}
                              </>
                            )}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs font-medium text-[#3f4940]">
                          {allocation.allocation_type === "CONTRACT" ? "Contract" : "Open enrollment"}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-xs font-semibold">{allocation.agreed_quantity ?? "—"}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs font-bold text-[#006030]">{allocation.seats_assigned}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "schedule" && (
        <section className="flex flex-col gap-3">
          {batch.sessions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#becabd]/50 bg-white p-10 text-center text-sm text-[#3f4940]">
              No sessions scheduled for this batch yet.
            </div>
          ) : (
            batch.sessions.map((session, index) => (
              <article key={session.id ?? index} className="flex flex-col gap-3 rounded-xl border border-[#becabd]/30 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-[#eff4ff] text-[#006030]">
                  <span className="text-[10px] font-bold uppercase">{session.session_date ? new Date(`${session.session_date.slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB", { month: "short" }) : "—"}</span>
                  <span className="text-base font-extrabold leading-none">{session.session_date ? new Date(`${session.session_date.slice(0, 10)}T00:00:00`).getDate() : "—"}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-[#121c2a]">{session.title}</h4>
                    <span className="rounded bg-[#dee9fc] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#3f4940]">Module {index + 1}</span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#3f4940]">
                    <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{formatTimeRange(session.start_time, session.end_time)}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {batch.delivery_mode === "ONLINE" || !session.location
                        ? (session.online_url ? (
                            <a href={session.online_url} target="_blank" rel="noreferrer" className="text-[#006030] underline decoration-[#006030]/40 underline-offset-2">Join link</a>
                          ) : "Online")
                        : session.location}
                    </span>
                    {session.trainer_name && <span className="inline-flex items-center gap-1"><UserRound className="h-3.5 w-3.5" />{session.trainer_name}</span>}
                  </p>
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {tab === "trainees" && (
        <section className="overflow-hidden rounded-xl border border-[#becabd]/30 bg-white shadow-sm">
          {enrollmentsLoading ? (
            <div className="flex items-center justify-center gap-2 p-10 text-sm text-[#3f4940]">
              <Loader2 className="h-4 w-4 animate-spin text-[#006030]" />Loading enrolled trainees…
            </div>
          ) : enrollmentsError ? (
            <p className="p-6 text-sm font-medium text-red-700">{enrollmentsError}</p>
          ) : !enrollments || enrollments.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-10 text-center">
              <Users className="h-8 w-8 text-[#becabd]" />
              <p className="text-sm font-semibold text-[#121c2a]">No trainees enrolled yet</p>
              <p className="text-xs text-[#3f4940]">Trainees who enroll into this batch will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-[#becabd]/20 bg-[#eff4ff]/60 text-left text-[11px] font-bold uppercase tracking-wider text-[#3f4940]">
                    <th className="px-5 py-3">Trainee</th>
                    <th className="px-5 py-3">Email</th>
                    <th className="px-5 py-3">Organization</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Source</th>
                    <th className="px-5 py-3">Enrolled</th>
                    <th className="px-5 py-3 text-right">Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {enrollments.map((enrollment) => (
                    <tr key={enrollment.id} className="border-b border-[#becabd]/10 last:border-0">
                      <td className="px-5 py-3 font-semibold text-[#121c2a]">{enrollment.trainee_name || "—"}</td>
                      <td className="px-5 py-3 text-xs text-[#3f4940]">{enrollment.email || "—"}</td>
                      <td className="px-5 py-3 text-xs text-[#3f4940]">{enrollment.organization_name || "—"}</td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          enrollment.status === "COMPLETED" ? "bg-[#afeec2] text-[#336e4b]"
                            : enrollment.status === "ACTIVE" ? "bg-[#e6eeff] text-[#3f4940]"
                            : enrollment.status === "CANCELLED" ? "bg-red-50 text-red-700"
                            : "bg-[#dee9fc] text-[#3f4940]"
                        }`}>
                          {enrollment.status || "ACTIVE"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-[#3f4940]">{enrollment.source_type || "—"}</td>
                      <td className="px-5 py-3 text-xs text-[#3f4940]">{formatBatchDateTime(enrollment.enrolled_at)}</td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-semibold text-[#006030]">
                        {enrollment.completion_percentage != null ? `${Number(enrollment.completion_percentage)}%` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "waitlist" && (
        <section className="overflow-hidden rounded-xl border border-[#becabd]/30 bg-white shadow-sm">
          {waitlistLoading ? (
            <div className="flex items-center justify-center gap-2 p-10 text-sm text-[#3f4940]">
              <Loader2 className="h-4 w-4 animate-spin text-[#006030]" />Loading waitlist…
            </div>
          ) : waitlistError ? (
            <p className="p-6 text-sm font-medium text-red-700">{waitlistError}</p>
          ) : !waitlist || waitlist.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-10 text-center">
              <Bell className="h-8 w-8 text-[#becabd]" />
              <p className="text-sm font-semibold text-[#121c2a]">No one on the waitlist</p>
              <p className="text-xs text-[#3f4940]">Learners who join the waitlist for this course will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead>
                  <tr className="border-b border-[#becabd]/20 bg-[#eff4ff]/60 text-left text-[11px] font-bold uppercase tracking-wider text-[#3f4940]">
                    <th className="px-5 py-3">Ticket</th>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Email</th>
                    <th className="px-5 py-3">Phone</th>
                    <th className="px-5 py-3">Target Date</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Notified</th>
                  </tr>
                </thead>
                <tbody>
                  {waitlist.map((entry) => (
                    <tr key={entry.id} className="border-b border-[#becabd]/10 last:border-0">
                      <td className="px-5 py-3 font-mono text-xs font-bold text-[#006030]">{entry.ticket_number}</td>
                      <td className="px-5 py-3 font-semibold text-[#121c2a]">{entry.full_name}</td>
                      <td className="px-5 py-3 text-xs text-[#3f4940]">{entry.email}</td>
                      <td className="px-5 py-3 text-xs text-[#3f4940]">{entry.phone || "—"}</td>
                      <td className="px-5 py-3 text-xs text-[#3f4940]">{entry.timeframe || "—"}</td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          entry.status === "WAITLISTED" ? "bg-[#dee9fc] text-[#3f4940]"
                            : entry.status === "NOTIFIED" ? "bg-[#afeec2] text-[#336e4b]"
                            : entry.status === "AWAITING_BATCH" ? "bg-amber-100 text-amber-800"
                            : "bg-[#eff4ff] text-[#3f4940]"
                        }`}>
                          {entry.status === "AWAITING_BATCH" ? "Awaiting batch" : entry.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {entry.notified_at ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#afeec2] px-2 py-0.5 text-[11px] font-bold text-[#336e4b]">
                            <MailCheck className="h-3 w-3" />{formatBatchDateTime(entry.notified_at)}
                          </span>
                        ) : (
                          <span className="text-xs text-[#3f4940]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
