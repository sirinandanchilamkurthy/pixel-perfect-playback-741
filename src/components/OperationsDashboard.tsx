import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowLeftRight,
  AudioLines,
  BriefcaseBusiness,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  Code2,
  FileAudio2,
  FileJson2,
  FileSpreadsheet,
  FileText,
  Filter,
  Headphones,
  LayoutDashboard,
  ListPlus,
  LoaderCircle,
  Menu,
  MessageSquareText,
  Mic2,
  MoreHorizontal,
  Pause,
  Phone,
  PhoneCall,
  PhoneOff,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  TerminalSquare,
  Trash2,
  Upload,
  UserRound,
  Users,
  Volume2,
  WandSparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Toaster } from "@/components/ui/sonner";
import {
  DEFAULT_END,
  DEFAULT_PROMPT,
  DEFAULT_START,
  IST_ZONE,
  WEEKDAYS,
  extractResumeText,
  formatIst,
  getIstParts,
  isValidIstSchedule,
  isWithinWorkingHours,
  istInputValue,
  makeSeedState,
  nextWorkingWindow,
  parseCandidateImport,
  parseXlsxArrayBuffer,
  type Candidate,
  type DashboardState,
  type InterviewCall,
  type JobRole,
  type OperationsLog,
} from "@/lib/operations";

type Section = "operations" | "scheduler" | "candidates" | "roles" | "studio" | "transcripts" | "logs";
type CallBoard = InterviewCall["state"];

const STORAGE_KEY = "paytm-voice-interview-control-center-v1";
const ICON_BUTTON = "h-9 w-9";
const iconSize = "size-4";

const modules: { id: Section; title: string; icon: LucideIcon }[] = [
  { id: "operations", title: "Live operations", icon: LayoutDashboard },
  { id: "scheduler", title: "Scheduler", icon: CalendarClock },
  { id: "candidates", title: "Candidates", icon: Users },
  { id: "roles", title: "Roles & questions", icon: BriefcaseBusiness },
  { id: "studio", title: "Agent studio", icon: SlidersHorizontal },
  { id: "transcripts", title: "Transcripts & scores", icon: MessageSquareText },
  { id: "logs", title: "Live logs", icon: TerminalSquare },
];

const callBoards: { id: CallBoard; label: string; icon: LucideIcon }[] = [
  { id: "ongoing", label: "Ongoing", icon: AudioLines },
  { id: "scheduled", label: "Scheduled", icon: CalendarClock },
  { id: "unanswered", label: "Not lifted", icon: PhoneOff },
  { id: "completed", label: "Completed", icon: CheckCircle2 },
];

const chartData = [
  { day: "Mon", calls: 18 }, { day: "Tue", calls: 26 }, { day: "Wed", calls: 20 },
  { day: "Thu", calls: 34 }, { day: "Fri", calls: 28 }, { day: "Sat", calls: 12 },
  { day: "Sun", calls: 16 },
];

function isCandidate(value: unknown): value is Candidate {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<Candidate>;
  return typeof row.opportunity_id === "string" && typeof row.name === "string";
}

function isDashboardState(value: unknown): value is DashboardState {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<DashboardState>;
  return Array.isArray(row.candidates) && Array.isArray(row.calls) && Array.isArray(row.roles);
}

function getSavedState(): DashboardState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : null;
    if (isDashboardState(parsed)) {
      return {
        ...makeSeedState(),
        ...parsed,
        candidates: parsed.candidates.filter(isCandidate),
        roles: parsed.roles.length ? parsed.roles : makeSeedState().roles,
        activeDays: Array.isArray(parsed.activeDays) ? parsed.activeDays : WEEKDAYS.slice(0, 5),
        logEntries: Array.isArray(parsed.logEntries) ? parsed.logEntries : makeSeedState().logEntries,
      };
    }
  } catch {
    // Start fresh if browser storage is unavailable or contains invalid data.
  }
  return makeSeedState();
}

function formatClock(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function initials(name: string) {
  return name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
}

function prettyRole(slug: string) {
  return slug.split("_").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" ");
}

function displayDuration(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function downloadText(filename: string, contents: string, mime = "text/plain") {
  const url = URL.createObjectURL(new Blob([contents], { type: mime }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function SectionHeading({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary">{eyebrow}</p>
        <h1 className="text-[26px] font-semibold leading-tight text-foreground">{title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}

function StatusBadge({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "good" | "warn" | "bad" | "info" }) {
  return <Badge variant="outline" className={`status-badge status-${tone}`}>{children}</Badge>;
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-2">
      <Label className="text-xs font-medium text-foreground/85">{label}</Label>
      {children}
      {hint ? <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function ScoreBadge({ score, rating }: { score: number; rating: number }) {
  const tone = score >= 80 ? "good" : score >= 65 ? "warn" : "bad";
  return <StatusBadge tone={tone}>{score}<span className="score-divider">/</span>100 <span className="score-star">· ★ {rating}/5</span></StatusBadge>;
}

function FileAction({ accept, children, onChange, multiple = false }: {
  accept: string;
  children: React.ReactNode;
  onChange: (file: FileList | null) => void;
  multiple?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={inputRef} type="file" className="sr-only" accept={accept} multiple={multiple} onChange={(event) => { onChange(event.target.files); event.target.value = ""; }} />
      <Button variant="outline" onClick={() => inputRef.current?.click()}>{children}</Button>
    </>
  );
}

export default function OperationsDashboard() {
  const [state, setState] = useState<DashboardState>(() => makeSeedState());
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [section, setSection] = useState<Section>("operations");
  const [board, setBoard] = useState<CallBoard>("ongoing");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedCall, setSelectedCall] = useState<InterviewCall | null>(null);
  const [rescheduleCall, setRescheduleCall] = useState<InterviewCall | null>(null);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [logSeverity, setLogSeverity] = useState("ALL");
  const [logFilter, setLogFilter] = useState("");
  const [candidateFormOpen, setCandidateFormOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [staged, setStaged] = useState<Candidate[]>([]);
  const [roleId, setRoleId] = useState("ai_engineer");
  const [compiledCandidate, setCompiledCandidate] = useState("cand_001");
  const [transcriptSearch, setTranscriptSearch] = useState("");
  const [onlyCandidate, setOnlyCandidate] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [logsPaused, setLogsPaused] = useState(false);
  const [overrideHours, setOverrideHours] = useState(false);

  useEffect(() => {
    setState(getSavedState());
    setHydrated(true);
    const updateClock = () => setNow(new Date());
    updateClock();
    const clock = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      setNotice("This browser could not save demo changes. Your changes may not persist after refresh.");
    }
  }, [state, hydrated]);

  useEffect(() => {
    if (!rescheduleCall) return;
    const target = state.calls.find((call) => call.id === rescheduleCall.id);
    const fallback = target?.scheduledFor ? new Date(target.scheduledFor) : nextWorkingWindow(new Date());
    setScheduleDate(istInputValue(fallback));
  }, [rescheduleCall, state.calls]);

  const addLog = (severity: OperationsLog["severity"], component: string, message: string) => {
    const at = new Date().toISOString();
    setState((current) => ({
      ...current,
      logEntries: [{ id: Date.now(), at, severity, component, message }, ...current.logEntries].slice(0, 100),
    }));
  };

  const announce = (message: string) => {
    setNotice(message);
    toast(message);
  };

  const candidateById = (id: string) => state.candidates.find((candidate) => candidate.opportunity_id === id);
  const activeCalls = state.calls.filter((call) => call.state === "ongoing").length;
  const scheduledCalls = state.calls.filter((call) => call.state === "scheduled").length;
  const pendingCalls = state.calls.filter((call) => call.state === "unanswered").length;
  const completedCalls = state.calls.filter((call) => call.state === "completed").length;
  const operatingNow = now ? isWithinWorkingHours(now, state.startTime, state.endTime, state.activeDays) : false;
  const shownCalls = state.calls.filter((call) => call.state === board);
  const visibleCandidates = state.candidates.filter((candidate) => `${candidate.name} ${candidate.mailid} ${candidate.job_role} ${candidate.opportunity_id}`.toLowerCase().includes(search.toLowerCase()));
  const activeRole = state.roles.find((role) => role.slug === roleId) ?? state.roles[0];
  const selectedTranscriptCandidate = state.candidates.find((candidate) => candidate.opportunity_id === compiledCandidate) ?? state.candidates[0];
  const logs = state.logEntries.filter((entry) => (logSeverity === "ALL" || entry.severity === logSeverity) && `${entry.message} ${entry.component} ${entry.at}`.toLowerCase().includes(logFilter.toLowerCase()));

  const apiRequest = async (path: string, method: "POST" | "PUT", body?: unknown) => {
    const root = state.backendUrl.replace(/\/$/, "");
    if (!root) throw new Error("Add your backend address in connection settings first.");
    const response = await fetch(`${root}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!response.ok) throw new Error(`Backend returned ${response.status} ${response.statusText}.`);
    return response;
  };

  const performCallAction = async (call: InterviewCall, action: "hangup" | "dial" | "retry" | "reschedule" | "cancel") => {
    const candidate = candidateById(call.candidateId);
    if (!candidate) return;
    if (action === "reschedule") {
      setRescheduleCall(call);
      return;
    }
    if (action === "cancel") {
      if (state.liveMode && call.state === "ongoing") {
        try {
          await apiRequest(`/api/calls/${encodeURIComponent(candidate.opportunity_id)}/hangup`, "POST");
        } catch (error) {
          announce(error instanceof Error ? error.message : "The backend did not accept the call change.");
          addLog("ERROR", "Live backend", "Hangup request failed");
          return;
        }
      }
      setState((current) => ({ ...current, calls: current.calls.filter((entry) => entry.id !== call.id) }));
      announce("Scheduled call canceled.");
      return;
    }
    if (action === "hangup") {
      if (state.liveMode) {
        try {
          await apiRequest(`/api/calls/${encodeURIComponent(candidate.opportunity_id)}/hangup`, "POST");
          addLog("WARNING", "Auto-Hangup", `Hang-up requested · ${call.id}`);
        } catch (error) {
          announce(error instanceof Error ? error.message : "Could not reach the call backend.");
          addLog("ERROR", "Auto-Hangup", `Hang-up failed · ${call.id}`);
          return;
        }
      } else {
        addLog("WARNING", "Auto-Hangup", `Demo call ended · ${call.id}`);
      }
      setState((current) => ({ ...current, calls: current.calls.filter((entry) => entry.id !== call.id) }));
      announce(state.liveMode ? "The backend accepted the hang-up request." : "Demo call ended.");
      return;
    }
    if (state.liveMode) {
      announce("This action needs a dial endpoint that was not included in the backend specification. No call was placed.");
      addLog("WARNING", "Live backend", "Dial action not sent · endpoint not specified");
      return;
    }
    const allowed = now ? isWithinWorkingHours(now, state.startTime, state.endTime, state.activeDays) : false;
    const queueOnly = !allowed && !overrideHours;
    const queuedFor = queueOnly && now ? nextWorkingWindow(now, state.startTime, state.activeDays) : undefined;
    const newCall: InterviewCall = {
      ...call,
      id: `interview_${candidate.opportunity_id}_${Date.now()}`,
      state: queueOnly ? "scheduled" : "ongoing",
      since: now?.toISOString() ?? new Date().toISOString(),
      duration: 0,
      scheduledFor: queuedFor?.toISOString(),
      attempts: (call.attempts ?? 0) + (action === "retry" ? 1 : 0),
    };
    setState((current) => ({
      ...current,
      calls: action === "retry"
        ? [...current.calls.filter((entry) => entry.id !== call.id), newCall]
        : [...current.calls, newCall],
    }));
    addLog("INFO", "Demo dialer", queueOnly ? `Call queued for ${formatIst(queuedFor as Date)}` : `Demo call started · ${candidate.name}`);
    announce(queueOnly ? `Queued for the next working window at ${formatIst(queuedFor as Date)} IST.` : `Demo call started for ${candidate.name}.`);
  };

  const saveReschedule = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rescheduleCall || !isValidIstSchedule(scheduleDate, state.startTime, state.endTime, state.activeDays)) {
      announce("Choose an active day and a time within the working window.");
      return;
    }
    const instant = new Date(`${scheduleDate}:00+05:30`);
    setState((current) => ({
      ...current,
      calls: current.calls.map((call) => call.id === rescheduleCall.id ? { ...call, state: "scheduled", scheduledFor: instant.toISOString() } : call),
    }));
    addLog("INFO", "Scheduler", `Interview rescheduled · ${formatIst(instant)}`);
    announce(`Call rescheduled for ${formatIst(instant)} IST.`);
    setRescheduleCall(null);
  };

  const addCallForCandidate = (candidateId: string, mode: "schedule" | "dial") => {
    const candidate = candidateById(candidateId);
    if (!candidate) return;
    const instant = now ? nextWorkingWindow(now, state.startTime, state.activeDays) : nextWorkingWindow(new Date(), state.startTime, state.activeDays);
    const insideWindow = now ? isWithinWorkingHours(now, state.startTime, state.endTime, state.activeDays) : false;
    const queue = mode === "schedule" || (!insideWindow && !overrideHours);
    const call: InterviewCall = {
      id: `interview_${candidate.opportunity_id}_${Date.now()}`,
      candidateId,
      state: queue ? "scheduled" : "ongoing",
      since: (now ?? new Date()).toISOString(),
      scheduledFor: queue ? (mode === "schedule" && insideWindow ? instant.toISOString() : instant.toISOString()) : undefined,
      duration: 0,
      priority: "Normal",
    };
    if (state.liveMode && mode === "dial") {
      announce("This backend specification does not include a dial endpoint. No call was placed.");
      return;
    }
    setState((current) => ({ ...current, calls: [...current.calls, call] }));
    addLog("INFO", "Scheduler", queue ? `Candidate queued · ${candidate.name}` : `Demo interview started · ${candidate.name}`);
    announce(queue ? `Interview queued for ${formatIst(instant)} IST.` : `Demo call started for ${candidate.name}.`);
  };

  const saveCandidate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const candidate: Candidate = {
      opportunity_id: String(form.get("candidate_id") ?? "").trim(),
      name: String(form.get("name") ?? "").trim(),
      number: String(form.get("number") ?? "").trim(),
      mailid: String(form.get("mailid") ?? "").trim(),
      job_role: String(form.get("job_role") ?? "ai_engineer").trim(),
      summary: String(form.get("summary") ?? "").trim(),
      resume: String(form.get("summary") ?? "").trim(),
    };
    if (!candidate.opportunity_id || !candidate.name || !/^\+91\d{10}$/.test(candidate.number) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate.mailid)) {
      announce("Enter a name, a +91 phone number with 10 digits, and a valid email.");
      return;
    }
    if (state.candidates.some((existing) => existing.opportunity_id === candidate.opportunity_id || existing.mailid === candidate.mailid)) {
      announce("That candidate ID or email is already in the directory.");
      return;
    }
    const intent = String(form.get("intent") ?? "save");
    setState((current) => ({ ...current, candidates: [...current.candidates, candidate] }));
    setCandidateFormOpen(false);
    if (intent === "schedule") addCallForCandidate(candidate.opportunity_id, "schedule");
    if (intent === "dial") addCallForCandidate(candidate.opportunity_id, "dial");
    if (intent === "save") announce(`${candidate.name} added to the candidate directory.`);
  };

  const importCandidates = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const extension = file.name.split(".").pop()?.toLowerCase();
      let parsed: Candidate[];
      if (extension === "json" || extension === "csv") parsed = parseCandidateImport(await file.text(), extension);
      else if (extension === "xlsx") parsed = await parseXlsxArrayBuffer(await file.arrayBuffer());
      else if (["pdf", "doc", "docx"].includes(extension ?? "")) {
        const resume = await extractResumeText(file);
        if (resume === null) {
          announce(extension === "pdf" ? "PDF text extraction is unavailable in this browser preview. Import a CSV or JSON, or enter the candidate directly." : "Legacy .doc files cannot be read here. Import a .docx, CSV, or JSON file instead.");
          return;
        }
        const email = resume.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0] ?? "";
        const phoneDigits = resume.replace(/\D/g, "").match(/(?:91)?[6-9]\d{9}/)?.[0];
        const phone = phoneDigits ? `+91${phoneDigits.slice(-10)}` : "";
        const name = resume.split(/\r?\n/).map((line) => line.trim()).find((line) => line.length > 2 && line.length < 60 && !line.includes("@")) ?? file.name.replace(/\.docx$/i, "");
        parsed = [{ opportunity_id: `cand_import_${Date.now()}`, name, number: phone, mailid: email, job_role: "ai_engineer", summary: resume.slice(0, 420), resume }];
      } else {
        announce("Choose a CSV, JSON, XLSX, or DOCX file.");
        return;
      }
      if (parsed.length === 0) {
        announce("No candidate rows found. Check the file headers and try again.");
        return;
      }
      setStaged(parsed);
      announce(`${parsed.length} candidate${parsed.length === 1 ? "" : "s"} ready to review.`);
    } catch (error) {
      announce(error instanceof Error ? `The file could not be read: ${error.message}` : "The file could not be read.");
    }
  };

  const importStaged = () => {
    const currentIds = new Set(state.candidates.map((candidate) => candidate.opportunity_id));
    const unique = staged.filter((candidate, index) => candidate.name.trim() && !currentIds.has(candidate.opportunity_id) && staged.findIndex((row) => row.opportunity_id === candidate.opportunity_id) === index);
    if (!unique.length) {
      announce("The staging list has no new candidates to import.");
      return;
    }
    setState((current) => ({ ...current, candidates: [...current.candidates, ...unique] }));
    setStaged([]);
    announce(`${unique.length} candidate${unique.length === 1 ? "" : "s"} imported.`);
  };

  const uploadResume = async (files: FileList | null) => {
    if (!files?.[0]) return;
    try {
      const text = await extractResumeText(files[0]);
      if (text === null) {
        announce("PDF and legacy DOC resume extraction need a connected document service. DOCX and plain-text resumes can be read locally.");
        return;
      }
      const mailid = text.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0];
      const name = text.split(/\r?\n/).map((line) => line.trim()).find((line) => line.length > 2 && line.length < 60 && !line.includes("@"));
      setStaged((current) => [...current, {
        opportunity_id: `cand_import_${Date.now()}`,
        name: name ?? "Candidate name needed",
        number: "",
        mailid: mailid ?? "",
        job_role: "ai_engineer",
        summary: text.slice(0, 420),
        resume: text,
      }]);
      announce("Resume text extracted. Check the name, email, and phone in the staging list.");
    } catch {
      announce("This resume could not be read. Try a .docx file or paste its text into a candidate profile.");
    }
  };

  const syncCandidates = async () => {
    if (!state.liveMode) {
      announce("Demo mode is on. Candidate data was not sent to the backend.");
      return;
    }
    try {
      await apiRequest("/api/candidates/sync", "POST", state.candidates);
      addLog("INFO", "Live backend", `${state.candidates.length} candidates synchronized`);
      announce("Candidates synchronized with the backend.");
    } catch (error) {
      addLog("ERROR", "Live backend", "Candidate synchronization failed");
      announce(error instanceof Error ? error.message : "Candidate synchronization failed.");
    }
  };

  const saveRole = async () => {
    if (!activeRole) return;
    if (!/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(activeRole.slug)) {
      announce("Use lowercase letters, numbers, and underscores for the role ID.");
      return;
    }
    if (state.liveMode) {
      try {
        await apiRequest(`/api/roles/${encodeURIComponent(activeRole.slug)}`, "PUT", activeRole);
      } catch (error) {
        addLog("ERROR", "Live backend", `Role update failed · ${activeRole.slug}`);
        announce(error instanceof Error ? error.message : "Role changes could not be saved to the backend.");
        return;
      }
    }
    addLog("INFO", state.liveMode ? "Live backend" : "Role studio", `Role saved · ${activeRole.slug}`);
    announce(state.liveMode ? "Role saved to the backend." : "Role saved in demo state.");
  };

  const saveAgent = async () => {
    const payload = {
      prompt: state.prompt,
      eval_prompt: state.evalPrompt,
      persona: state.persona,
      company: state.company,
      accent: state.accent,
      voice: state.voice,
      temperature: state.temperature,
    };
    if (state.liveMode) {
      try {
        await apiRequest("/api/config/agent", "POST", payload);
      } catch (error) {
        addLog("ERROR", "Live backend", "Agent configuration was not applied");
        announce(error instanceof Error ? error.message : "The backend did not apply the agent configuration.");
        return;
      }
    }
    addLog("INFO", state.liveMode ? "Live backend" : "Agent studio", `Voice settings saved · ${state.voice}`);
    announce(state.liveMode ? "Agent configuration applied." : "Agent settings saved in demo state.");
  };

  const runEvaluation = async (call: InterviewCall) => {
    const candidate = candidateById(call.candidateId);
    if (!candidate) return;
    if (state.liveMode) {
      try {
        await apiRequest(`/api/evaluations/${encodeURIComponent(candidate.opportunity_id)}/rerun`, "POST", { prompt: state.evalPrompt });
      } catch (error) {
        announce(error instanceof Error ? error.message : "The evaluation could not be rerun.");
        addLog("ERROR", "Live backend", `Evaluation rerun failed · ${call.id}`);
        return;
      }
    }
    const score = call.score ?? 78;
    setState((current) => ({ ...current, calls: current.calls.map((item) => item.id === call.id ? { ...item, score, rating: call.rating ?? 4, recommendation: call.recommendation ?? "Hire" } : item) }));
    addLog("INFO", state.liveMode ? "Evaluation Engine" : "Demo evaluation", `Evaluation refreshed · ${candidate.name}`);
    announce(state.liveMode ? "Evaluation request accepted." : "Demo evaluation card refreshed.");
  };

  const updateCandidate = (candidate: Candidate) => {
    setState((current) => ({ ...current, candidates: current.candidates.map((item) => item.opportunity_id === candidate.opportunity_id ? candidate : item) }));
    setStaged((current) => current.map((item) => item.opportunity_id === candidate.opportunity_id ? candidate : item));
  };

  const updateRole = (field: keyof JobRole, value: string | string[]) => {
    if (!activeRole) return;
    setState((current) => ({ ...current, roles: current.roles.map((role) => role.slug === roleId ? { ...role, [field]: value } : role) }));
  };

  const addRole = () => {
    const base = "new_role";
    let slug = base;
    let suffix = 2;
    while (state.roles.some((role) => role.slug === slug)) {
      slug = `${base}_${suffix}`;
      suffix += 1;
    }
    const created: JobRole = { slug, title: "New Job Role", department: "Engineering", level: "Mid-level", jd: "Add role responsibilities, required skills, and qualifications.", questions: ["Add an interview question | Add ideal answer points"] };
    setState((current) => ({ ...current, roles: [...current.roles, created] }));
    setRoleId(slug);
  };

  const toggleCandidateSelection = (id: string) => {
    setSelectedIds((current) => current.includes(id) ? current.filter((selected) => selected !== id) : [...current, id]);
  };

  const scheduleBatch = () => {
    const sourceDate = now ?? new Date();
    const queuedDefault = !isWithinWorkingHours(sourceDate, state.startTime, state.endTime, state.activeDays) && !overrideHours;
    let chosen: Date;
    if (queuedDefault) chosen = nextWorkingWindow(sourceDate, state.startTime, state.activeDays);
    else if (scheduleDate && isValidIstSchedule(scheduleDate, state.startTime, state.endTime, state.activeDays)) chosen = new Date(`${scheduleDate}:00+05:30`);
    else {
      announce("Pick a scheduled time inside the configured IST working window on an active day.");
      return;
    }
    const calls = selectedIds.map((candidateId): InterviewCall => ({
      id: `interview_${candidateId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      candidateId,
      state: "scheduled",
      since: (now ?? new Date()).toISOString(),
      scheduledFor: chosen.toISOString(),
      duration: 0,
      priority: "Normal",
    }));
    setState((current) => ({ ...current, calls: [...current.calls, ...calls] }));
    addLog("INFO", "Scheduler", `${calls.length} interviews queued · ${formatIst(chosen)}`);
    announce(`${calls.length} call${calls.length === 1 ? "" : "s"} scheduled for ${formatIst(chosen)} IST.`);
    setSelectedIds([]);
    setSection("operations");
    setBoard("scheduled");
  };

  const retryAll = () => {
    if (!selectedIds.length) {
      announce("Select one or more candidates to schedule a batch.");
      return;
    }
    if (state.liveMode) {
      announce("Batch dialing needs a dial endpoint that is not specified. Use batch scheduling instead.");
      return;
    }
    const inside = now ? isWithinWorkingHours(now, state.startTime, state.endTime, state.activeDays) : false;
    if (!inside && !overrideHours) {
      scheduleBatch();
      return;
    }
    const candidates = selectedIds.filter((id) => candidateById(id));
    const calls = candidates.map((candidateId): InterviewCall => ({
      id: `interview_${candidateId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      candidateId,
      state: "ongoing",
      since: (now ?? new Date()).toISOString(),
      duration: 0,
    }));
    setState((current) => ({ ...current, calls: [...current.calls, ...calls] }));
    addLog("INFO", "Demo dialer", `Parallel demo calls started · ${calls.length}`);
    announce(`${calls.length} demo call${calls.length === 1 ? "" : "s"} started.`);
    setSelectedIds([]);
    setSection("operations");
    setBoard("ongoing");
  };

  const transcriptTurns = [
    { time: "10:00:12 AM", speaker: "Priya", line: `Hello ${selectedCall ? candidateById(selectedCall.candidateId)?.name : "Karthik"}, thank you for making time. To begin, could you briefly walk me through your recent experience?` },
    { time: "10:00:41 AM", speaker: "Candidate", line: "I have worked on backend systems for about five years, mainly building payment services and asynchronous workflows." },
    { time: "10:01:18 AM", speaker: "Priya", line: "You mentioned payments. How would you ensure that a payment request stays idempotent if the client retries?" },
    { time: "10:01:52 AM", speaker: "Candidate", line: "I would accept a stable idempotency key and persist the result alongside the request, so repeated requests return the original result." },
    { time: "10:02:34 AM", speaker: "Priya", line: "That makes sense. How have you used Kafka, and what signals would you look at when the consumer starts to lag?" },
    { time: "10:03:11 AM", speaker: "Candidate", line: "I check partition balance, consumer throughput, and downstream latency before increasing concurrency or scaling the consumer group." },
  ].filter((turn) => !transcriptSearch || turn.line.toLowerCase().includes(transcriptSearch.toLowerCase()) || turn.speaker.toLowerCase().includes(transcriptSearch.toLowerCase()));

  const compiledPrompt = useMemo(() => {
    if (!selectedTranscriptCandidate) return state.prompt;
    const role = state.roles.find((item) => item.slug === selectedTranscriptCandidate.job_role);
    return state.prompt
      .replaceAll("{candidate_name}", selectedTranscriptCandidate.name)
      .replaceAll("{agent_name}", state.persona)
      .replaceAll("{company_name}", state.company)
      .replaceAll("{job_title}", role?.title ?? prettyRole(selectedTranscriptCandidate.job_role))
      .replaceAll("{resume_text}", selectedTranscriptCandidate.resume ?? selectedTranscriptCandidate.summary)
      .replaceAll("{jd_text}", role?.jd ?? "Role description has not been added.")
      .replaceAll("{question_bank}", role?.questions.map((question) => `• ${question.split("|")[0]?.trim()}`).join("\n") ?? "No questions added.");
  }, [state.prompt, state.roles, state.persona, state.company, selectedTranscriptCandidate]);

  const exportTranscript = (format: "json" | "txt") => {
    const contents = format === "json" ? JSON.stringify(transcriptTurns, null, 2) : transcriptTurns.map((turn) => `${turn.time} · ${turn.speaker}\n${turn.line}`).join("\n\n");
    downloadText(`interview-transcript.${format}`, contents, format === "json" ? "application/json" : "text/plain");
  };

  const exportCallsLog = () => downloadText("paytm-interview-operations.log", state.logEntries.map((entry) => `[${formatIst(entry.at, { dateStyle: "short", timeStyle: "medium", hourCycle: "h23" })} IST] ${entry.severity.padEnd(7)} ${entry.component} · ${entry.message}`).join("\n"));

  return (
    <div className="operations-app min-h-dvh bg-background text-foreground">
      <Toaster position="bottom-right" richColors />

      <aside className="operations-sidebar">
        <a href="#main-content" className="brand-lockup" aria-label="Paytm AI interviewer home">
          <span className="brand-mark"><AudioLines className="size-5" strokeWidth={2.2} /></span>
          <span className="brand-text"><span className="brand-name">paytm <span>ai</span></span><span className="brand-subtitle">INTERVIEW OPERATIONS</span></span>
        </a>

        <div className="sidebar-project">
          <span className="project-indicator" />
          <div className="min-w-0"><p className="project-name">Interview operations</p><p className="project-caption">WORKSPACE · INDIA</p></div>
          <ChevronDown className="ml-auto size-4 shrink-0 text-muted-foreground" />
        </div>

        <p className="nav-group-label">WORKSPACE</p>
        <nav aria-label="Workspace navigation" className="sidebar-navigation">
          {modules.map(({ id, title, icon: Icon }) => (
            <Button key={id} variant="ghost" className={`nav-item justify-start ${section === id ? "nav-item-active" : ""}`} onClick={() => setSection(id)}>
              <Icon className="size-[17px]" strokeWidth={1.8} /><span>{title}</span>
              {id === "operations" && activeCalls > 0 ? <span className="nav-badge">{activeCalls}</span> : null}
            </Button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="workspace-health"><span className={`health-dot ${state.liveMode ? "health-live" : ""}`} /><span>{state.liveMode ? "Backend connected" : "Demo environment"}</span></div>
          <Button variant="outline" className="sidebar-settings-button" onClick={() => setSettingsOpen(true)}><Settings2 className="size-4" />Backend settings</Button>
          <div className="sidebar-user"><span className="user-avatar"><UserRound className="size-4" /></span><div className="min-w-0"><p className="user-name">Operations admin</p><p className="user-role">ADMINISTRATOR</p></div><MoreHorizontal className="ml-auto size-4 text-muted-foreground" /></div>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-header">
          <div className="header-context"><span className="header-workspace">Paytm Talent</span><ChevronRight className="size-3.5 text-muted-foreground" /><span className="header-module">{modules.find((module) => module.id === section)?.title}</span></div>
          <div className="header-statuses">
            <span className={`header-mode ${state.liveMode ? "mode-live" : ""}`}><span className="header-status-dot" />{state.liveMode ? "LIVE BACKEND" : "DEMO STATE"}</span>
            <span className="header-divider" />
            <span className="header-clock"><Clock3 className="size-3.5 text-muted-foreground" /><span>{now ? formatClock(now) : "--:--:--"}</span><span className="clock-zone">IST</span></span>
            <Button variant="outline" size="icon" className="header-settings" aria-label="Backend connection settings" title="Backend connection settings" onClick={() => setSettingsOpen(true)}><Settings2 className={iconSize} /></Button>
          </div>
        </header>

        <main id="main-content" className="dashboard-content">
          {notice ? <div role="status" className="notice-line"><span>{notice}</span><Button variant="ghost" size="icon" aria-label="Dismiss notification" className="notice-dismiss" onClick={() => setNotice("")}><X className="size-3.5" /></Button></div> : null}

          {section === "operations" ? (
            <>
              <SectionHeading
                eyebrow="INTERVIEW COMMAND CENTER"
                title="Live call operations"
                subtitle="Monitor interview activity, manage the call queue, and review outcomes."
                action={<><StatusBadge tone={operatingNow ? "good" : "warn"}><span className="live-indicator" />{operatingNow ? "Agent active" : "Agent paused"}</StatusBadge><Button variant="default" onClick={() => { setSelectedIds(state.candidates.map((candidate) => candidate.opportunity_id)); setSection("scheduler"); }}><Plus className="size-4" />Schedule interview</Button></>}
              />

              <div className={`work-status ${operatingNow ? "working-active" : "working-paused"}`}>
                <span className="work-status-icon">{operatingNow ? <Radio className="size-4" /> : <Clock3 className="size-4" />}</span>
                <div className="min-w-0 flex-1"><p className="work-status-title">AGENT {operatingNow ? "ACTIVE" : "PAUSED"} <span>— {operatingNow ? "Within" : "Outside"} working hours</span></p><p className="work-status-description">{operatingNow ? `Auto-dialer ready · ${state.startTime}–${state.endTime} IST` : `Calls queued for the next active window · ${state.startTime}–${state.endTime} IST`}</p></div>
                <Button variant="ghost" size="sm" className="work-status-link" onClick={() => setSection("scheduler")}>Working hours <ChevronRight className="size-4" /></Button>
              </div>

              <div className="kpi-grid" aria-label="Call overview">
                <KpiCard icon={PhoneCall} label="Live calls" value={activeCalls} detail={`${state.maxParallel} max parallel`} accent="cyan" chart={null} />
                <KpiCard icon={CalendarClock} label="Upcoming" value={scheduledCalls} detail="In the call queue" accent="blue" chart={null} />
                <KpiCard icon={CircleAlert} label="Not lifted" value={pendingCalls} detail="Requires follow-up" accent="amber" chart={null} />
                <KpiCard icon={CheckCircle2} label="Evaluated" value={completedCalls} detail="Completed interviews" accent="green" chart={null} />
              </div>

              <div className="content-section-gap">
                <div className="section-row-heading"><div><h2 className="section-title">Call boards</h2><p className="section-subtitle">Every interview, organized by its current state.</p></div><Button variant="outline" onClick={() => setSection("scheduler")}><SlidersHorizontal className="size-4" />Queue controls</Button></div>
                <Tabs value={board} onValueChange={(value) => setBoard(value as CallBoard)}>
                  <TabsList className="call-tabs" aria-label="Call board status">
                    {callBoards.map(({ id, label, icon: Icon }) => (
                      <TabsTrigger className="call-tab" key={id} value={id}><Icon className="size-4" /><span>{label}</span><span className="tab-count">{state.calls.filter((call) => call.state === id).length}</span></TabsTrigger>
                    ))}
                  </TabsList>
                  {callBoards.map(({ id }) => <TabsContent className="call-board-content" key={id} value={id}>{shownCalls.length === 0 ? <EmptyCalls board={id} onSchedule={() => { setSection("scheduler"); setSelectedIds([]); }} /> : <CallBoardTable board={id} calls={shownCalls} candidateById={candidateById} onAction={performCallAction} onInspect={setSelectedCall} />}</TabsContent>)}
                </Tabs>
              </div>

              <div className="bottom-grid content-section-gap">
                <div className="dashboard-panel"><div className="panel-heading"><div><h2 className="section-title">Interview activity</h2><p className="section-subtitle">Call volume over the past 7 days</p></div><StatusBadge tone="info">IST · 7 DAYS</StatusBadge></div><div className="activity-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 10, left: 2, right: 6, bottom: 0 }}><defs><linearGradient id="callGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.24} /><stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.01} /></linearGradient></defs><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--border)" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} dy={8} /><ChartTooltip contentStyle={{ borderRadius: 6, borderColor: "var(--border)", background: "var(--popover)", color: "var(--foreground)" }} /><Area type="monotone" dataKey="calls" name="Interviews" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#callGradient)" /></AreaChart></ResponsiveContainer></div></div>
                <div className="dashboard-panel"><div className="panel-heading"><div><h2 className="section-title">Recent activity</h2><p className="section-subtitle">Latest updates · IST</p></div><Button variant="ghost" size="icon" className="h-8 w-8" title="View live logs" aria-label="View live logs" onClick={() => setSection("logs")}><ChevronRight className="size-4" /></Button></div><div className="recent-activity-list">{state.logEntries.slice(0, 4).map((entry) => <div className="recent-event" key={entry.id}><span className={`event-dot event-${entry.severity.toLowerCase()}`} /><div className="min-w-0 flex-1"><p className="event-message">{entry.message}</p><p className="event-meta">{entry.component} · {formatIst(entry.at, { hour: "2-digit", minute: "2-digit" })} IST</p></div></div>)}</div></div>
              </div>
            </>
          ) : null}

          {section === "scheduler" ? (
            <>
              <SectionHeading eyebrow="AGENT AVAILABILITY & QUEUE" title="Working hours & scheduler" subtitle="Set the India Standard Time dial window, retries, and parallel call capacity." action={<StatusBadge tone={operatingNow ? "good" : "warn"}>{operatingNow ? "Within working hours" : "Outside working hours"}</StatusBadge>} />
              <div className={`work-status ${operatingNow ? "working-active" : "working-paused"} scheduler-banner`}><span className="work-status-icon">{operatingNow ? <Radio className="size-4" /> : <Clock3 className="size-4" />}</span><div className="min-w-0 flex-1"><p className="work-status-title">AGENT {operatingNow ? "ACTIVE" : "PAUSED"} <span>— {operatingNow ? "Within Working Hours" : "Outside Working Hours"} ({state.startTime} AM – {state.endTime} IST)</span></p><p className="work-status-description">{operatingNow ? "Auto-dialer running · Calls will be made within your active window." : "Calls queued for next active window · No outbound calls will be started."}</p></div></div>
              <div className="settings-grid content-section-gap"><div className="dashboard-panel setting-panel"><div className="panel-heading"><div><h2 className="section-title">Active working hours</h2><p className="section-subtitle">The agent only places calls during this local-time window.</p></div><Clock3 className="size-4 text-primary" /></div><div className="two-fields"><Field label="Start time"><Input type="time" value={state.startTime} onChange={(event) => setState((current) => ({ ...current, startTime: event.target.value }))} /></Field><Field label="End time"><Input type="time" value={state.endTime} onChange={(event) => setState((current) => ({ ...current, endTime: event.target.value }))} /></Field></div><div className="field-rule" /><Field label="Active days"><div className="week-selector">{WEEKDAYS.map((day) => { const checked = state.activeDays.includes(day); return <Button key={day} type="button" variant={checked ? "default" : "outline"} size="sm" className="day-button" aria-pressed={checked} onClick={() => setState((current) => ({ ...current, activeDays: checked ? current.activeDays.filter((item) => item !== day) : WEEKDAYS.filter((item) => item === day || current.activeDays.includes(item)) }))}>{day}</Button>; })}</div></Field><div className="timezone-note"><ShieldCheck className="size-4" /><span>All schedule times use <strong>India Standard Time (IST, UTC+05:30)</strong>.</span></div></div>
                <div className="dashboard-panel setting-panel"><div className="panel-heading"><div><h2 className="section-title">Dialer & retry policy</h2><p className="section-subtitle">Keep concurrency and retries within a safe working window.</p></div><PhoneCall className="size-4 text-primary" /></div><Field label={`Maximum parallel calls · ${state.maxParallel}`}><Slider value={[state.maxParallel]} min={1} max={10} step={1} onValueChange={(value) => setState((current) => ({ ...current, maxParallel: value[0] ?? 1 }))} /><div className="range-labels"><span>1 call</span><span>10 calls</span></div></Field><div className="two-fields"><Field label="Retry attempts"><select className="dashboard-select" value={state.retries} onChange={(event) => setState((current) => ({ ...current, retries: Number(event.target.value) }))}>{[1, 2, 3, 4, 5].map((count) => <option key={count} value={count}>{count} attempts</option>)}</select></Field><Field label="Time between retries"><select className="dashboard-select" value={state.retryInterval} onChange={(event) => setState((current) => ({ ...current, retryInterval: Number(event.target.value) }))}>{[15, 30, 45, 60, 90].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}</select></Field></div><div className="override-row"><div><p className="toggle-title">Force immediate call outside working hours</p><p className="toggle-caption">Administrator override. Use only when explicitly needed.</p></div><Switch checked={overrideHours} onCheckedChange={setOverrideHours} aria-label="Force immediate call outside working hours" /></div><div className="retry-policy"><RefreshCw className="size-4" /><span>Unanswered calls: up to <strong>{state.retries} attempts</strong>, every <strong>{state.retryInterval} min</strong>. Outside active days, retries wait for the next window.</span></div></div></div>
              <div className="dashboard-panel scheduler-table-panel content-section-gap"><div className="panel-heading"><div><h2 className="section-title">Plan interviews</h2><p className="section-subtitle">Choose candidates, then schedule or start a demo call.</p></div><span className="selection-count">{selectedIds.length} selected</span></div><Field label="Scheduled time · IST"><Input type="datetime-local" value={scheduleDate} onChange={(event) => setScheduleDate(event.target.value)} min={istInputValue(now ?? new Date())} /></Field><div className="scheduler-candidate-list">{state.candidates.map((candidate) => <label className="scheduler-candidate" key={candidate.opportunity_id}><input type="checkbox" checked={selectedIds.includes(candidate.opportunity_id)} onChange={() => toggleCandidateSelection(candidate.opportunity_id)} /><span className="mini-avatar">{initials(candidate.name)}</span><span className="candidate-summary"><strong>{candidate.name}</strong><span>{candidate.opportunity_id} · {prettyRole(candidate.job_role)}</span></span><span className="candidate-phone">{candidate.number}</span></label>)}</div><div className="batch-actions"><Button variant="outline" onClick={scheduleBatch} disabled={selectedIds.length === 0}><CalendarClock className="size-4" />Schedule batch calls</Button><Button variant="default" onClick={retryAll} disabled={selectedIds.length === 0}><PhoneCall className="size-4" />Dial selected in parallel</Button></div><p className="form-footnote">{!operatingNow && !overrideHours ? `Outside the active window — calls are queued for the next workday at ${state.startTime} IST.` : "Calls are checked against your selected days and IST working hours before they start."}</p></div>
            </>
          ) : null}

          {section === "candidates" ? (
            <>
              <SectionHeading eyebrow="CANDIDATE DIRECTORY" title="Candidates & resumes" subtitle="Review interview profiles, import candidate lists, and prepare your next call." action={<><Button variant="outline" onClick={syncCandidates}><ArrowLeftRight className="size-4" />Sync to backend</Button><Button onClick={() => setCandidateFormOpen((value) => !value)}><Plus className="size-4" />Create candidate</Button></>} />
              {candidateFormOpen ? <CandidateForm roles={state.roles} onSubmit={saveCandidate} onClose={() => setCandidateFormOpen(false)} onUploadResume={uploadResume} /> : null}
              <div className="candidate-toolbar dashboard-panel"><div className="search-box"><Search className="size-4" /><Input aria-label="Search candidates" placeholder="Search name, email, role…" value={search} onChange={(event) => setSearch(event.target.value)} /></div><FileAction accept=".csv,.json,.xlsx" onChange={(files) => { void importCandidates(files); }}><Upload className="size-4" />Import list</FileAction><FileAction accept=".pdf,.doc,.docx,.txt" multiple onChange={(files) => { if (files?.length) void Promise.all(Array.from(files).map(async (file) => { const transfer = new DataTransfer(); transfer.items.add(file); await uploadResume(transfer.files); })); }}><FileText className="size-4" />Upload resumes</FileAction><Button variant="outline" onClick={() => downloadText("test.json", JSON.stringify(state.candidates, null, 2), "application/json")}><ArrowDownToLine className="size-4" />Export JSON</Button></div>
              {staged.length ? <div className="dashboard-panel staging-panel"><div className="panel-heading"><div><h2 className="section-title">Import preview <StatusBadge tone="info">{staged.length} ROWS</StatusBadge></h2><p className="section-subtitle">Review and correct the staged list before adding candidates.</p></div><div className="flex flex-wrap gap-2"><Button variant="ghost" onClick={() => setStaged([])}>Discard</Button><Button onClick={importStaged}><Check className="size-4" />Import candidates</Button></div></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Candidate</th><th>Opportunity ID</th><th>Phone</th><th>Email</th><th>Role</th></tr></thead><tbody>{staged.map((candidate) => <tr key={candidate.opportunity_id}><td><Input aria-label={`Candidate name for ${candidate.opportunity_id}`} value={candidate.name} onChange={(event) => updateCandidate({ ...candidate, name: event.target.value })} /></td><td><Input aria-label={`Opportunity ID for ${candidate.name}`} value={candidate.opportunity_id} onChange={(event) => updateCandidate({ ...candidate, opportunity_id: event.target.value })} /></td><td><Input aria-label={`Phone for ${candidate.name}`} value={candidate.number} onChange={(event) => updateCandidate({ ...candidate, number: event.target.value })} /></td><td><Input aria-label={`Email for ${candidate.name}`} value={candidate.mailid} onChange={(event) => updateCandidate({ ...candidate, mailid: event.target.value })} /></td><td><select className="dashboard-select table-select" value={candidate.job_role} onChange={(event) => updateCandidate({ ...candidate, job_role: event.target.value })}>{state.roles.map((role) => <option value={role.slug} key={role.slug}>{role.title}</option>)}</select></td></tr>)}</tbody></table></div></div> : null}
              <div className="dashboard-panel directory-panel"><div className="panel-heading"><div><h2 className="section-title">Candidate directory</h2><p className="section-subtitle">{visibleCandidates.length} candidate{visibleCandidates.length === 1 ? "" : "s"} · Candidate profiles and experience summaries</p></div><div className="search-summary"><Users className="size-4" />{state.candidates.length} total</div></div>{visibleCandidates.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Candidate</th><th>Opportunity ID</th><th>Phone</th><th>Role</th><th>Resume summary</th><th>Schedule</th></tr></thead><tbody>{visibleCandidates.map((candidate) => <tr key={candidate.opportunity_id}><td><div className="person-cell"><span className="mini-avatar">{initials(candidate.name)}</span><span className="candidate-summary"><strong>{candidate.name}</strong><span>{candidate.mailid}</span></span></div></td><td><code className="id-code">{candidate.opportunity_id}</code></td><td className="table-subtle">{candidate.number}</td><td><StatusBadge tone="info">{prettyRole(candidate.job_role)}</StatusBadge></td><td className="summary-cell">{candidate.summary}</td><td><Button variant="ghost" size="icon" className="h-8 w-8" title={`Schedule ${candidate.name}`} aria-label={`Schedule ${candidate.name}`} onClick={() => { setSelectedIds([candidate.opportunity_id]); setSection("scheduler"); }}><CalendarClock className="size-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8" title={`Call ${candidate.name}`} aria-label={`Call ${candidate.name}`} onClick={() => addCallForCandidate(candidate.opportunity_id, "dial")}><PhoneCall className="size-4" /></Button></td></tr>)}</tbody></table></div> : <p className="empty-directory">No candidates match your search.</p>}</div>
              <div className="upload-note"><FileSpreadsheet className="size-4" /><span>Candidate lists: CSV, JSON and XLSX. Resume text: DOCX and TXT. PDF and legacy DOC require a connected document service.</span></div>
            </>
          ) : null}

          {section === "roles" ? (
            <>
              <SectionHeading eyebrow="INTERVIEW QUESTION DESIGN" title="Roles & question banks" subtitle="Write role descriptions and role-specific questions for your interviewer." action={<Button onClick={addRole}><Plus className="size-4" />Create job role</Button>} />
              <div className="role-workspace content-section-gap"><aside className="role-list dashboard-panel"><div className="role-list-heading"><h2 className="section-title">Job roles</h2><span className="role-count">{state.roles.length}</span></div>{state.roles.map((role) => <Button key={role.slug} variant="ghost" className={`role-option justify-start ${role.slug === roleId ? "role-option-active" : ""}`} onClick={() => setRoleId(role.slug)}><span className="role-icon"><BriefcaseBusiness className="size-4" /></span><span className="role-option-copy"><strong>{role.title}</strong><span>{role.slug}</span></span>{role.slug === roleId ? <ChevronRight className="ml-auto size-4 text-primary" /> : null}</Button>)}</aside><div className="dashboard-panel role-editor"><div className="panel-heading"><div><h2 className="section-title">Role definition</h2><p className="section-subtitle">Each role has its own job description and interviewer questions.</p></div><StatusBadge tone="info">{activeRole?.slug ?? "ROLE"}</StatusBadge></div>{activeRole ? <div className="role-edit-fields"><div className="three-fields"><Field label="Role ID"><Input value={activeRole.slug} onChange={(event) => updateRole("slug", event.target.value)} /></Field><Field label="Department"><Input value={activeRole.department} onChange={(event) => updateRole("department", event.target.value)} /></Field><Field label="Experience"><Input value={activeRole.level} onChange={(event) => updateRole("level", event.target.value)} /></Field></div><Field label="Display title"><Input value={activeRole.title} onChange={(event) => updateRole("title", event.target.value)} /></Field><div className="field-rule" /><div className="panel-heading editor-subhead"><div><h3 className="section-title">Job description</h3><p className="section-subtitle">Responsibilities, technical requirements and qualifications.</p></div><Button variant="outline" size="sm" onClick={() => updateRole("jd", `Build and operate dependable ${activeRole.title.toLowerCase()} solutions.\n\nResponsibilities:\n• Deliver reliable, well-tested work aligned to the team roadmap.\n• Collaborate across engineering and product on technical decisions.\n\nQualifications:\n• Experience with ${activeRole.department.toLowerCase()} systems and production delivery.\n• Strong communication and practical problem solving.`)}><WandSparkles className="size-4" />Draft from title</Button></div><Textarea className="editor-textarea jd-textarea" value={activeRole.jd} onChange={(event) => updateRole("jd", event.target.value)} /><div className="field-rule" /><div className="panel-heading editor-subhead"><div><h3 className="section-title">Question bank</h3><p className="section-subtitle">One interview question and ideal-answer notes per line, separated by |.</p></div><Button variant="outline" size="sm" onClick={() => updateRole("questions", [...activeRole.questions, "New question | Key points to listen for"])}><ListPlus className="size-4" />Add question</Button></div><div className="question-list">{activeRole.questions.map((question, index) => <div className="question-row" key={`${activeRole.slug}-${index}`}><span className="question-index">{String(index + 1).padStart(2, "0")}</span><Textarea aria-label={`Question ${index + 1}`} className="editor-textarea question-textarea" value={question} onChange={(event) => updateRole("questions", activeRole.questions.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} /><Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive" aria-label={`Delete question ${index + 1}`} title="Delete question" disabled={activeRole.questions.length <= 1} onClick={() => updateRole("questions", activeRole.questions.filter((_, itemIndex) => itemIndex !== index))}><Trash2 className="size-4" /></Button></div>)}</div><Button className="mt-5" onClick={() => { void saveRole(); }}><Check className="size-4" />Save role & question bank</Button><p className="form-footnote">Saved in your browser in demo mode. Live mode sends the role to the configured backend.</p></div> : null}</div></div>
            </>
          ) : null}

          {section === "studio" ? (
            <>
              <SectionHeading eyebrow="AGENT PERSONALITY & SCORING" title="Agent configuration studio" subtitle="Edit the interview prompt, evaluation criteria, and speaking voice." action={<Button onClick={() => { void saveAgent(); }}><Check className="size-4" />Save & apply</Button>} />
              <div className="studio-top-grid"><div className="dashboard-panel setting-panel"><div className="panel-heading"><div><h2 className="section-title">Agent persona</h2><p className="section-subtitle">Choose how the voice interviewer introduces herself.</p></div><Mic2 className="size-4 text-primary" /></div><div className="two-fields"><Field label="Interviewer name"><Input value={state.persona} onChange={(event) => setState((current) => ({ ...current, persona: event.target.value }))} /></Field><Field label="Company"><Input value={state.company} onChange={(event) => setState((current) => ({ ...current, company: event.target.value }))} /></Field></div><Field label="Accent & speaking style"><Input value={state.accent} onChange={(event) => setState((current) => ({ ...current, accent: event.target.value }))} /></Field><Field label={`Voice temperature · ${state.temperature.toFixed(1)}`}><Slider min={0.1} max={1} step={0.1} value={[state.temperature]} onValueChange={(value) => setState((current) => ({ ...current, temperature: value[0] ?? 0.4 }))} /><div className="range-labels"><span>Measured</span><span>Expressive</span></div></Field></div><div className="dashboard-panel setting-panel voice-panel"><div className="panel-heading"><div><h2 className="section-title">Gemini Live voice</h2><p className="section-subtitle">Choose a voice for the configured agent.</p></div><Volume2 className="size-4 text-primary" /></div><div className="voice-options">{[{ name: "Aoede", desc: "Warm · Natural", type: "FEMALE" }, { name: "Kore", desc: "Clear · Articulate", type: "FEMALE" }, { name: "Leda", desc: "Empathetic · Calm", type: "FEMALE" }, { name: "Puck", desc: "Friendly · Easygoing", type: "MALE" }, { name: "Fenrir", desc: "Deep · Authoritative", type: "MALE" }, { name: "Charon", desc: "Measured · Executive", type: "MALE" }].map((voice) => <Button key={voice.name} type="button" variant="outline" aria-pressed={state.voice === voice.name} className={`voice-option ${state.voice === voice.name ? "voice-option-active" : ""}`} onClick={() => setState((current) => ({ ...current, voice: voice.name }))}><span className="voice-icon"><AudioLines className="size-4" /></span><span className="voice-copy"><strong>{voice.name}{voice.name === "Aoede" ? " · PRIYA" : ""}</strong><span>{voice.desc}</span></span><span className="voice-gender">{voice.type}</span>{state.voice === voice.name ? <CheckCircle2 className="voice-selected" /> : null}</Button>)}</div></div></div>
              <div className="studio-editors content-section-gap"><div className="dashboard-panel editor-panel"><div className="panel-heading"><div><h2 className="section-title">Interviewer system prompt</h2><p className="section-subtitle">Adjust candidate greeting, interview pacing, and context.</p></div><Code2 className="size-4 text-primary" /></div><Textarea className="editor-textarea prompt-area" aria-label="Interviewer system prompt" value={state.prompt} onChange={(event) => setState((current) => ({ ...current, prompt: event.target.value }))} /><div className="placeholder-chips">{["{candidate_name}", "{job_title}", "{resume_text}", "{jd_text}", "{question_bank}"].map((token) => <code className="placeholder-token" key={token}>{token}</code>)}</div><div className="behavior-list"><div className="override-row"><div><p className="toggle-title">Auto-cut call after closing phrase</p><p className="toggle-caption">End the call after a short, natural pause.</p></div><Switch defaultChecked aria-label="Auto cut call after closing phrase" /></div><div className="override-row"><div><p className="toggle-title">Ask 2 resume + 5 role questions</p><p className="toggle-caption">Balance candidate-specific and role-specific questions.</p></div><Switch defaultChecked aria-label="Ask resume and role questions" /></div><div className="override-row"><div><p className="toggle-title">Offer rescheduling when unavailable</p><p className="toggle-caption">Respond politely if the candidate needs another time.</p></div><Switch defaultChecked aria-label="Offer rescheduling when unavailable" /></div></div></div><div className="dashboard-panel editor-panel"><div className="panel-heading"><div><h2 className="section-title">Compiled prompt preview</h2><p className="section-subtitle">Preview the selected candidate's interview context.</p></div><Badge variant="outline"><Sparkles className="size-3" /> LIVE PREVIEW</Badge></div><Field label="Candidate"><select className="dashboard-select" value={compiledCandidate} onChange={(event) => setCompiledCandidate(event.target.value)}>{state.candidates.map((candidate) => <option value={candidate.opportunity_id} key={candidate.opportunity_id}>{candidate.opportunity_id} · {candidate.name}</option>)}</select></Field><pre className="compiled-preview">{compiledPrompt}</pre></div></div>
              <div className="dashboard-panel setting-panel evaluation-editor content-section-gap"><div className="panel-heading"><div><h2 className="section-title">Evaluation rubric & prompt</h2><p className="section-subtitle">Describe the evidence required for a fair, consistent interview score.</p></div><Star className="size-4 text-primary" /></div><div className="rubric-grid">{[{ label: "Technical depth", weight: 35 }, { label: "System design", weight: 25 }, { label: "Communication", weight: 20 }, { label: "Resume alignment", weight: 20 }].map((metric) => <div className="rubric-item" key={metric.label}><span>{metric.label}</span><strong>{metric.weight}%</strong><div className="rubric-track"><span style={{ width: `${metric.weight}%` }} /></div></div>)}</div><Field label="Evaluation prompt · JSON scores 0–100 and 1–5"><Textarea className="editor-textarea prompt-area evaluation-prompt-area" value={state.evalPrompt} onChange={(event) => setState((current) => ({ ...current, evalPrompt: event.target.value }))} /></Field></div>
            </>
          ) : null}

          {section === "transcripts" ? (
            <>
              <SectionHeading eyebrow="INTERVIEW REVIEW" title="Transcripts & evaluations" subtitle="Review call notes, sample transcript turns, and interview scorecards." action={<StatusBadge tone="info">DEMO TRANSCRIPTS</StatusBadge>} />
              <div className="transcript-workspace"><aside className="transcript-list dashboard-panel"><div className="transcript-list-header"><h2 className="section-title">Interviews</h2><span>{completedCalls} completed</span></div>{state.calls.filter((call) => call.state === "completed" || call.state === "ongoing").map((call) => { const candidate = candidateById(call.candidateId); if (!candidate) return null; return <Button key={call.id} type="button" variant="ghost" className={`transcript-candidate ${selectedCall?.id === call.id ? "transcript-candidate-active" : ""}`} onClick={() => setSelectedCall(call)}><span className="mini-avatar">{initials(candidate.name)}</span><span className="candidate-summary"><strong>{candidate.name}</strong><span>{prettyRole(candidate.job_role)}</span><span className="candidate-list-time">{call.state === "completed" ? formatIst(call.since) : "IN PROGRESS"}</span></span>{typeof call.score === "number" ? <span className="score-mini">{call.score}</span> : null}</Button>; })}{state.calls.filter((call) => call.state === "completed" || call.state === "ongoing").length === 0 ? <p className="muted-note">Completed interviews will appear here.</p> : null}</aside><div className="transcript-detail"><div className="dashboard-panel transcript-audio-panel"><div className="panel-heading"><div><h2 className="section-title">Recording</h2><p className="section-subtitle">Choose an audio channel for this interview.</p></div><FileAudio2 className="size-4 text-primary" /></div><div className="audio-mode-tabs"><Button variant={!onlyCandidate ? "default" : "outline"} size="sm" aria-pressed={!onlyCandidate} onClick={() => setOnlyCandidate(false)}><Headphones className="size-4" />Full stereo</Button><Button variant={onlyCandidate ? "default" : "outline"} size="sm" aria-pressed={onlyCandidate} onClick={() => setOnlyCandidate(true)}><UserRound className="size-4" />Candidate only</Button></div><div className="audio-unavailable"><span className="audio-unavailable-icon"><Volume2 className="size-5" /></span><div><p>No recording available</p><span>This demo interview does not include an audio file.</span></div></div><div className="waveform-preview" aria-hidden="true">{Array.from({ length: 66 }, (_, index) => <span key={index} style={{ height: `${12 + ((index * 23 + 17) % 35)}%` }} />)}</div><div className="audio-controls"><Button variant="ghost" size="icon" className="h-8 w-8" title="Audio unavailable" aria-label="Audio unavailable" disabled><Play className="size-4" /></Button><span className="audio-timestamp">00:00 <span>/</span> —:—</span><input className="audio-progress" type="range" min="0" max="100" defaultValue="0" aria-label="Recording scrubber" disabled /><select className="speed-select" aria-label="Playback speed" defaultValue="1" disabled><option value="1">1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select><Button variant="ghost" size="icon" className="h-8 w-8" title="Recording unavailable" aria-label="Download recording" disabled><ArrowDownToLine className="size-4" /></Button></div><p className="form-footnote"><Volume2 className="mr-1 inline size-3" /> Real audio and waveform playback are not connected in demo mode.</p></div><div className="dashboard-panel transcript-turn-panel"><div className="panel-heading"><div><h2 className="section-title">Conversation transcript</h2><p className="section-subtitle">Sample dialogue turns · IST</p></div><div className="flex gap-2"><Button variant="outline" size="icon" className="h-8 w-8" aria-label="Export transcript as text" title="Export as text" onClick={() => exportTranscript("txt")}><FileText className="size-4" /></Button><Button variant="outline" size="icon" className="h-8 w-8" aria-label="Export transcript as JSON" title="Export as JSON" onClick={() => exportTranscript("json")}><FileJson2 className="size-4" /></Button></div></div><div className="search-box transcript-search"><Search className="size-4" /><Input aria-label="Search transcript" placeholder="Search this transcript…" value={transcriptSearch} onChange={(event) => setTranscriptSearch(event.target.value)} /></div><div className="transcript-turn-list">{transcriptTurns.map((turn, index) => <article className={`transcript-turn ${turn.speaker === "Candidate" ? "turn-candidate" : "turn-interviewer"}`} key={`${turn.speaker}-${index}`}><span className="speaker-avatar">{turn.speaker === "Priya" ? <Mic2 className="size-3.5" /> : <UserRound className="size-3.5" />}</span><div className="turn-body"><div className="turn-heading"><span>{turn.speaker === "Priya" ? `${state.persona} · INTERVIEWER` : "CANDIDATE"}</span><time>{turn.time} IST</time></div><p>{turn.line}</p></div></article>)}{transcriptTurns.length === 0 ? <p className="muted-note">No turns match the current search.</p> : null}</div><p className="form-footnote">Transcript text is a sample for demonstrating the review layout, not a live recording.</p></div>
                  {selectedCall ? <EvaluationCard call={selectedCall} onRunEvaluation={runEvaluation} candidateName={candidateById(selectedCall.candidateId)?.name ?? "Candidate"} /> : <div className="dashboard-panel empty-evaluation"><Star className="size-5 text-muted-foreground" /><p>Select an interview to open its scorecard.</p></div>}</div></div>
            </>
          ) : null}

          {section === "logs" ? (
            <>
              <SectionHeading eyebrow="SERVICE OBSERVABILITY" title="Live logs & telephony monitor" subtitle="Inspect the sample activity stream and review the configured service connections." action={<Button variant="outline" onClick={exportCallsLog}><ArrowDownToLine className="size-4" />Export log</Button>} />
              <div className="log-status-grid"><ConnectionStatus icon={Radio} title="LiveKit worker" detail="Connection status" status={state.liveMode ? "Awaiting service" : "Demo only"} live={state.liveMode} /><ConnectionStatus icon={Phone} title="SIP trunk" detail="Exotel connection" status={state.liveMode ? "Awaiting service" : "Demo only"} live={state.liveMode} /><ConnectionStatus icon={Activity} title="Active interviews" detail="Concurrent calls" status={`${activeCalls} active`} live={activeCalls > 0} /></div>
              <div className="log-console-panel"><div className="log-toolbar"><div className="log-title-group"><span className={`log-online-dot ${state.liveMode ? "log-live" : ""}`} /><div><strong>Operations event stream</strong><span>All times shown in IST · {logs.length} events</span></div></div><div className="log-toolbar-actions"><Button variant="ghost" size="icon" className="h-8 w-8" aria-label={logsPaused ? "Resume log stream" : "Pause log stream"} title={logsPaused ? "Resume" : "Pause"} onClick={() => setLogsPaused((value) => !value)}>{logsPaused ? <Play className="size-4" /> : <Pause className="size-4" />}</Button><Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Clear visible logs" title="Clear logs" onClick={() => setState((current) => ({ ...current, logEntries: [] }))}><Trash2 className="size-4" /></Button></div></div><div className="log-filters"><div className="search-box log-search"><Search className="size-4" /><Input aria-label="Filter logs" placeholder="Filter messages, services…" value={logFilter} onChange={(event) => setLogFilter(event.target.value)} /></div><Filter className="size-4 text-muted-foreground" /><div className="log-severity-filter">{["ALL", "INFO", "WARNING", "ERROR"].map((severity) => <Button key={severity} variant={logSeverity === severity ? "secondary" : "ghost"} size="sm" className="severity-option" onClick={() => setLogSeverity(severity)}>{severity}</Button>)}</div></div><div className="log-console" role="log" aria-label="Operations event stream" aria-live={autoScroll && !logsPaused ? "polite" : "off"}>{logs.map((entry) => <div className="log-line" key={entry.id}><time>{formatIst(entry.at, { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })}</time><span className={`log-severity severity-${entry.severity.toLowerCase()}`}>{entry.severity}</span><span className="log-component">{entry.component}</span><span className="log-message">{entry.message}</span></div>)}{logs.length === 0 ? <p className="log-empty">{logsPaused ? "Stream paused." : "No log events match the current filters."}</p> : null}</div><div className="log-console-footer"><span><span className={`health-dot ${state.liveMode ? "health-live" : ""}`} />{state.liveMode ? "Live backend mode enabled · no stream connection configured" : "Interactive demo stream · no telephony service is connected"}</span><label className="auto-scroll-label">Auto-scroll <Switch checked={autoScroll} onCheckedChange={setAutoScroll} aria-label="Auto-scroll logs" /></label></div></div><div className="log-disclosure"><CircleAlert className="size-4" /><p>The uploaded brief does not provide authenticated service credentials or a log-stream endpoint. This view displays clearly labeled sample activity only.</p></div>
            </>
          ) : null}
        </main>
      </div>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}><DialogContent className="settings-dialog"><DialogHeader><DialogTitle>Backend connection settings</DialogTitle><DialogDescription>Choose an optional Python service address. Demo mode remains fully interactive without a connection.</DialogDescription></DialogHeader><Field label="Python backend address" hint="Your browser must be able to access this address. The backend must allow cross-origin requests from the dashboard."><Input aria-label="Backend URL" value={state.backendUrl} onChange={(event) => setState((current) => ({ ...current, backendUrl: event.target.value }))} placeholder="http://localhost:8000" /></Field><div className="backend-mode-card"><div className={`mode-card-icon ${state.liveMode ? "live-mode-icon" : ""}`}>{state.liveMode ? <Radio className="size-5" /> : <LayoutDashboard className="size-5" />}</div><div className="min-w-0 flex-1"><p className="toggle-title">Live backend API mode</p><p className="toggle-caption">{state.liveMode ? "Call actions use only the REST endpoints specified in your brief." : "Off — keep changes in this browser, with no calls to your service."}</p></div><Switch checked={state.liveMode} onCheckedChange={(liveMode) => { setState((current) => ({ ...current, liveMode })); announce(liveMode ? "Live backend mode enabled." : "Interactive demo mode enabled."); }} aria-label="Live backend API mode" /></div><div className="backend-notice"><ShieldCheck className="size-4" /><span>Live mode stays off until you enable it. Dial, scheduler, audio, and real-time streaming endpoints are not specified and are not called.</span></div><DialogFooter><Button onClick={() => setSettingsOpen(false)}>Done</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={Boolean(rescheduleCall)} onOpenChange={(open) => !open && setRescheduleCall(null)}><DialogContent className="settings-dialog"><form onSubmit={saveReschedule}><DialogHeader><DialogTitle>Reschedule interview</DialogTitle><DialogDescription>Choose an active day and a time within {state.startTime}–{state.endTime} IST.</DialogDescription></DialogHeader><Field label="New interview time · IST"><Input type="datetime-local" value={scheduleDate} onChange={(event) => setScheduleDate(event.target.value)} /></Field><p className="form-footnote">{rescheduleCall && candidateById(rescheduleCall.candidateId) ? `Candidate: ${candidateById(rescheduleCall.candidateId)?.name} · IST (UTC+05:30)` : `India Standard Time · UTC+05:30`}</p><DialogFooter><Button type="button" variant="outline" onClick={() => setRescheduleCall(null)}>Cancel</Button><Button type="submit"><CalendarClock className="size-4" />Save new time</Button></DialogFooter></form></DialogContent></Dialog>
    </div>
  );
}

function KpiCard({ icon: Icon, label, value, detail, accent }: { icon: LucideIcon; label: string; value: number; detail: string; accent: string; chart: null }) {
  return <Card className={`kpi-card kpi-${accent}`}><CardContent className="kpi-card-content"><div className="kpi-card-top"><span className="kpi-icon"><Icon className="size-[18px]" /></span><span className="kpi-dots">•••</span></div><div className="kpi-numbers"><span className="kpi-value">{value}</span><span className="kpi-label">{label}</span></div><div className="kpi-foot"><span className="kpi-foot-icon"><Activity className="size-3.5" /></span><span>{detail}</span></div></CardContent></Card>;
}

function EmptyCalls({ board, onSchedule }: { board: CallBoard; onSchedule: () => void }) {
  const messages: Record<CallBoard, string> = { ongoing: "No interviews are currently in progress.", scheduled: "No calls are waiting in the queue.", unanswered: "No unanswered calls need follow-up.", completed: "Completed, evaluated interviews will appear here." };
  return <div className="empty-board"><span className="empty-board-icon"><PhoneCall className="size-5" /></span><h3>Nothing to review here</h3><p>{messages[board]}</p>{board !== "completed" ? <Button variant="outline" size="sm" onClick={onSchedule}><CalendarClock className="size-4" />Schedule an interview</Button> : null}</div>;
}

function CallBoardTable({ board, calls, candidateById, onAction, onInspect }: { board: CallBoard; calls: InterviewCall[]; candidateById: (id: string) => Candidate | undefined; onAction: (call: InterviewCall, action: "hangup" | "dial" | "retry" | "reschedule" | "cancel") => void; onInspect: (call: InterviewCall) => void }) {
  if (board === "ongoing") return <div className="ongoing-list">{calls.map((call) => { const candidate = candidateById(call.candidateId); if (!candidate) return null; return <article className="ongoing-call" key={call.id}><div className="ongoing-call-heading"><div className="person-cell"><span className="mini-avatar mini-avatar-live">{initials(candidate.name)}</span><span className="candidate-summary"><strong>{candidate.name}</strong><span>{call.id} · {prettyRole(candidate.job_role)}</span></span></div><StatusBadge tone="good"><span className="live-indicator" />LIVE</StatusBadge></div><div className="call-info-grid"><div><span>PHONE</span><strong>{candidate.number}</strong></div><div><span>OPPORTUNITY</span><strong>{candidate.opportunity_id}</strong></div><div><span>CALL DURATION</span><strong className="call-duration"><Activity className="size-3.5" />{displayDuration(call.duration + Math.max(0, Math.floor((Date.now() - new Date(call.since).getTime()) / 1000)))}</strong></div></div><div className="speaking-status"><span className="wave-bars" aria-hidden="true">{[8, 14, 10, 17, 12].map((height, index) => <span key={index} style={{ height }} />)}</span><span>Demo interview in progress</span><span className="speaking-separator">·</span><span>Priya <strong>Speaking</strong></span></div><p className="transcript-preview"><MessageSquareText className="size-3.5 shrink-0" /><span>“Could you tell me more about a technical challenge you solved recently?”</span></p><div className="ongoing-call-footer"><span className="streaming-placeholder"><span className="stream-dot" />Sample transcript · audio not connected</span><Button variant="destructive" size="sm" onClick={() => onAction(call, "hangup")}><PhoneOff className="size-4" />End call now</Button></div></article>; })}</div>;
  const headers = board === "scheduled" ? ["Candidate", "Phone & email", "Role", "Scheduled · IST", "Queue", "Actions"] : board === "unanswered" ? ["Candidate", "Phone", "Role", "Last dialed · IST", "Attempts", "Reason", "Actions"] : ["Candidate", "Role", "Call ended · IST", "Duration", "Evaluation", "Recommendation", "Review"];
  return <div className="dashboard-panel table-panel"><div className="table-scroll"><table className="data-table call-data-table"><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{calls.map((call) => { const candidate = candidateById(call.candidateId); if (!candidate) return null; return <tr key={call.id}><td><div className="person-cell"><span className="mini-avatar">{initials(candidate.name)}</span><span className="candidate-summary"><strong>{candidate.name}</strong><span>{candidate.opportunity_id}</span></span></div></td>{board === "scheduled" ? <><td className="contact-cell"><strong>{candidate.number}</strong><span>{candidate.mailid}</span></td><td><StatusBadge tone="info">{prettyRole(candidate.job_role)}</StatusBadge></td><td className="schedule-time">{call.scheduledFor ? formatIst(call.scheduledFor, { dateStyle: "medium", timeStyle: "short" }) : "Not scheduled"}<span>India Standard Time</span></td><td><StatusBadge tone={call.priority === "High" ? "warn" : "muted"}>{call.priority ?? "Normal"}</StatusBadge></td><td><div className="table-actions"><Button variant="outline" size="sm" onClick={() => onAction(call, "dial")}><PhoneCall className="size-3.5" />Call now</Button><Button variant="ghost" size="icon" className="h-8 w-8" title="Reschedule" aria-label={`Reschedule ${candidate.name}`} onClick={() => onAction(call, "reschedule")}><CalendarClock className="size-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" title="Cancel" aria-label={`Cancel call for ${candidate.name}`} onClick={() => onAction(call, "cancel")}><X className="size-4" /></Button></div></td></> : board === "unanswered" ? <><td className="table-subtle">{candidate.number}</td><td><StatusBadge tone="info">{prettyRole(candidate.job_role)}</StatusBadge></td><td>{formatIst(call.since, { dateStyle: "medium", timeStyle: "short" })}<span className="table-stack-note">{call.duration}s ring time</span></td><td><StatusBadge tone="warn">{call.attempts ?? 1} / 3 attempts</StatusBadge></td><td><StatusBadge tone="bad">{call.reason ?? "No Answer"}</StatusBadge></td><td><div className="table-actions"><Button variant="outline" size="sm" onClick={() => onAction(call, "retry")}><RefreshCw className="size-3.5" />Retry call</Button><Button variant="ghost" size="sm" onClick={() => onAction(call, "reschedule")}>Reschedule</Button></div></td></> : <><td><StatusBadge tone="info">{prettyRole(candidate.job_role)}</StatusBadge></td><td>{formatIst(call.since, { dateStyle: "medium", timeStyle: "short" })}<span className="table-stack-note">India Standard Time</span></td><td className="table-subtle">{displayDuration(call.duration)}</td><td>{typeof call.score === "number" ? <ScoreBadge score={call.score} rating={call.rating ?? 4} /> : <StatusBadge>Not scored</StatusBadge>}</td><td><StatusBadge tone="good">{call.recommendation ?? "Hold"}</StatusBadge></td><td><div className="table-actions"><Button variant="outline" size="sm" onClick={() => onInspect(call)}><FileText className="size-3.5" />Review</Button><Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Open evaluation" title="Open evaluation" onClick={() => onInspect(call)}><ChevronRight className="size-4" /></Button></div><span className="sample-audio-note">Audio unavailable</span></td></>}</tr>; })}</tbody></table></div>{board === "completed" ? <p className="table-disclosure"><Volume2 className="size-3.5" /> Sample interview data · no real recordings attached</p> : null}</div>;
}

function CandidateForm({ roles, onSubmit, onClose, onUploadResume }: { roles: JobRole[]; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onClose: () => void; onUploadResume: (files: FileList | null) => void }) {
  const [id, setId] = useState(`cand_${Date.now().toString().slice(-3)}`);
  const [summary, setSummary] = useState("");
  const generateStructured = () => setSummary((current) => `${current.trim()}${current.trim() ? "\n\n" : ""}## Professional summary\n${current.trim() || "Add the candidate's technical experience and key achievements here."}\n\n## Relevant skills\n• Languages and platforms\n• Systems and project experience\n\n## Interview focus\n• Impact and ownership\n• Problem-solving approach`);
  return <div className="dashboard-panel candidate-builder content-section-gap"><div className="panel-heading"><div><h2 className="section-title">Create candidate on the spot</h2><p className="section-subtitle">Add interview details and save, schedule, or place a demo call.</p></div><Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Close candidate form" onClick={onClose}><X className="size-4" /></Button></div><form onSubmit={onSubmit}><input type="hidden" name="intent" value="save" /><div className="builder-grid"><Field label="Opportunity ID"><Input name="candidate_id" value={id} onChange={(event) => setId(event.target.value)} required pattern="[a-zA-Z0-9_-]+" /></Field><Field label="Candidate name"><Input name="name" placeholder="Candidate name" required /></Field><Field label="Phone number · +91"><Input name="number" type="tel" placeholder="+919876543210" pattern="\+91[6-9][0-9]{9}" required /></Field><Field label="Email ID"><Input name="mailid" type="email" placeholder="name@example.com" required /></Field><Field label="Job role"><select className="dashboard-select" name="job_role" defaultValue={roles[0]?.slug}>{roles.map((role) => <option key={role.slug} value={role.slug}>{role.title}</option>)}</select></Field></div><div className="resume-builder-field"><Field label="Resume / technical summary"><Textarea name="summary" className="editor-textarea summary-editor" placeholder="Describe relevant experience, skills, and achievements…" value={summary} onChange={(event) => setSummary(event.target.value)} /><p className="form-footnote">Summary text is stored with the candidate in this browser. No resume document is uploaded to a server in demo mode.</p></Field></div><div className="builder-actions"><FileAction accept=".pdf,.doc,.docx,.txt" onChange={onUploadResume}><Upload className="size-4" />Attach resume</FileAction><Button type="button" variant="outline" onClick={generateStructured}><Sparkles className="size-4" />Structure summary</Button><div className="builder-action-spacer" /><Button name="intent" value="save" variant="outline" type="submit"><Check className="size-4" />Save candidate</Button><Button name="intent" value="schedule" variant="outline" type="submit"><CalendarClock className="size-4" />Save & schedule</Button><Button name="intent" value="dial" type="submit"><PhoneCall className="size-4" />Save & call</Button></div></form></div>;
}

function EvaluationCard({ call, candidateName, onRunEvaluation }: { call: InterviewCall; candidateName: string; onRunEvaluation: (call: InterviewCall) => void }) {
  const score = call.score ?? 78;
  return <div className="dashboard-panel evaluation-card"><div className="panel-heading"><div><h2 className="section-title">Interview evaluation</h2><p className="section-subtitle">{candidateName} · demonstration scorecard</p></div><Button variant="outline" size="sm" onClick={() => onRunEvaluation(call)}><RefreshCw className="size-3.5" />Re-run</Button></div><div className="score-summary"><div className="score-donut" style={{ "--score-progress": `${score}%` } as React.CSSProperties}><div><strong>{score}</strong><span>OUT OF 100</span></div></div><div className="rating-summary"><p>Overall recommendation</p><StatusBadge tone="good">{call.recommendation ?? "Hire"}</StatusBadge><div className="rating-stars">{Array.from({ length: 5 }, (_, index) => <Star key={index} className="size-4" fill={index < (call.rating ?? 4) ? "currentColor" : "none"} />)}<span>{call.rating ?? 4}/5</span></div></div></div><div className="category-scores">{[{ label: "Technical competency", score: 82 }, { label: "Architecture & depth", score: 76 }, { label: "Problem solving", score: 80 }, { label: "Communication clarity", score: 74 }, { label: "Role fit", score: 78 }].map((row) => <div className="category-score" key={row.label}><span>{row.label}</span><div className="rubric-track"><span style={{ width: `${row.score}%` }} /></div><strong>{row.score}</strong></div>)}</div><div className="evaluation-notes"><div><h3>Strengths</h3><p>Clear examples of production work, thoughtful trade-offs, and experience relevant to the role.</p></div><div><h3>Areas to explore</h3><p>Ask for more detail on failure recovery, monitoring, and the measurable outcome of the project.</p></div></div><p className="evaluation-disclosure">Illustrative scorecard · A real evaluation service is not connected.</p></div>;
}

function ConnectionStatus({ icon: Icon, title, detail, status, live }: { icon: LucideIcon; title: string; detail: string; status: string; live: boolean }) {
  return <div className="dashboard-panel connection-card"><div className="connection-icon"><Icon className="size-4" /></div><div className="connection-copy"><strong>{title}</strong><span>{detail}</span></div><div className="connection-status"><span className={`health-dot ${live ? "health-live" : ""}`} /><span>{status}</span></div></div>;
}
