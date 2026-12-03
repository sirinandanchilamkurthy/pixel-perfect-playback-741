export const IST_ZONE = "Asia/Kolkata";
export const DEFAULT_START = "09:30";
export const DEFAULT_END = "18:30";

export interface Candidate {
  opportunity_id: string;
  name: string;
  number: string;
  mailid: string;
  job_role: string;
  summary: string;
  resume?: string;
}

export interface InterviewCall {
  id: string;
  candidateId: string;
  state: "ongoing" | "scheduled" | "unanswered" | "completed";
  since: string;
  scheduledFor?: string;
  duration: number;
  score?: number;
  rating?: number;
  recommendation?: string;
  reason?: string;
  attempts?: number;
  priority?: string;
}

export interface JobRole {
  slug: string;
  title: string;
  department: string;
  level: string;
  jd: string;
  questions: string[];
}

export interface OperationsLog {
  id: number;
  at: string;
  severity: "INFO" | "WARNING" | "ERROR";
  component: string;
  message: string;
}

export interface DashboardState {
  candidates: Candidate[];
  calls: InterviewCall[];
  roles: JobRole[];
  activeDays: string[];
  startTime: string;
  endTime: string;
  maxParallel: number;
  retries: number;
  retryInterval: number;
  backendUrl: string;
  liveMode: boolean;
  prompt: string;
  evalPrompt: string;
  persona: string;
  company: string;
  accent: string;
  voice: string;
  temperature: number;
  logEntries: OperationsLog[];
}

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const SEED_CANDIDATES: Candidate[] = [
  {
    opportunity_id: "cand_001",
    name: "Siri Nandan",
    number: "+918985814641",
    mailid: "siri@example.com",
    job_role: "ai_engineer",
    summary:
      "4+ years in LLMs, PyTorch, RAG pipelines, vector databases, and deploying voice AI agents on GCP.",
    resume:
      "AI engineer with 4+ years of experience building production LLM, retrieval-augmented generation, and voice AI systems.\n\nTechnical skills: Python, PyTorch, RAG pipelines, vector databases, GCP, evaluation, and speech interfaces.",
  },
  {
    opportunity_id: "cand_002",
    name: "Karthik",
    number: "+918827307095",
    mailid: "karthik@example.com",
    job_role: "backend_engineer",
    summary:
      "5+ years in Java, Golang, Spring Boot, Kafka, Redis, distributed microservices, and high-throughput payment systems.",
    resume:
      "Senior backend engineer with 5+ years building reliable distributed systems and high-throughput payment platforms.\n\nTechnical skills: Java, Go, Spring Boot, Kafka, Redis, microservices, and system design.",
  },
];

export const SEED_ROLES: JobRole[] = [
  {
    slug: "ai_engineer",
    title: "AI Engineer",
    department: "Engineering",
    level: "Mid–Senior",
    jd: "Build and evaluate production AI systems.\n\nResponsibilities: Develop LLM applications and retrieval pipelines; ship reliable model-powered features; collaborate on evaluation and monitoring.\n\nQualifications: Python, PyTorch, retrieval-augmented generation, and cloud deployment experience.",
    questions: [
      "How would you evaluate the quality of a retrieval-augmented generation system? | Retrieval metrics, groundedness checks, and a representative evaluation set",
      "How would you reduce latency in a production voice AI pipeline? | Measure stages, stream responses, and manage model and network bottlenecks",
    ],
  },
  {
    slug: "backend_engineer",
    title: "Backend Senior Software Engineer",
    department: "Payments Engineering",
    level: "Senior",
    jd: "Design resilient backend services for high-volume payment systems.\n\nResponsibilities: Own scalable APIs, asynchronous workflows, and service reliability.\n\nQualifications: Java or Go, Spring Boot, Kafka, Redis, and distributed systems.",
    questions: [
      "How would you make a payment API idempotent across retries? | Stable idempotency keys, durable results, and atomic processing",
      "How do you manage consumer lag during a Kafka traffic spike? | Observe lag, scale safely, and address partition and downstream bottlenecks",
    ],
  },
  {
    slug: "program_manager",
    title: "Technical Program Manager",
    department: "Product & Technology",
    level: "Senior",
    jd: "Lead cross-functional programs from discovery to reliable delivery.\n\nResponsibilities: Align engineering teams and stakeholders, surface dependencies, and communicate progress.\n\nQualifications: Technical fluency, program leadership, and clear communication.",
    questions: [
      "How do you handle a critical delivery dependency across multiple teams? | Shared ownership, explicit sequencing, risk escalation, and frequent updates",
      "How do you report a schedule change to senior stakeholders? | Early notice, impact, mitigation options, and a clear decision request",
    ],
  },
];

export const DEFAULT_PROMPT = `You are {agent_name}, an AI interviewer at {company_name}.\n\nWelcome {candidate_name} interviewing for {job_title}. Ask thoughtful questions tailored to the candidate's experience:\n\nResume: {resume_text}\n\nJob description: {jd_text}\n\nQuestion bank: {question_bank}\n\nBe warm, concise, and respectful. Allow the candidate time to think and ask to reschedule if they are unavailable.`;

export const DEFAULT_EVAL_PROMPT = `Evaluate the interview fairly against the job description and evidence in the transcript.\nReturn structured JSON with: overall_score (0–100), overall_rating (1–5), technical_depth, system_design, communication, resume_alignment, strengths, concerns, and hiring_rationale.\nDo not infer facts that were not discussed.`;

export function makeSeedState(): DashboardState {
  return {
    candidates: SEED_CANDIDATES.map((candidate) => ({ ...candidate })),
    calls: [
      {
        id: "interview_cand_001",
        candidateId: "cand_001",
        state: "ongoing",
        since: "2026-10-20T14:38:12+05:30",
        duration: 154,
      },
      {
        id: "interview_cand_002",
        candidateId: "cand_002",
        state: "scheduled",
        since: "2026-10-20T14:00:00+05:30",
        scheduledFor: "2026-10-20T16:30:00+05:30",
        duration: 0,
        priority: "Normal",
      },
      {
        id: "interview_cand_003",
        candidateId: "cand_001",
        state: "unanswered",
        since: "2026-10-20T13:05:00+05:30",
        duration: 24,
        reason: "No Answer",
        attempts: 1,
      },
      {
        id: "interview_cand_004",
        candidateId: "cand_002",
        state: "completed",
        since: "2026-10-20T10:00:00+05:30",
        duration: 1320,
        score: 78,
        rating: 4,
        recommendation: "Hire",
      },
    ],
    roles: SEED_ROLES.map((role) => ({ ...role, questions: [...role.questions] })),
    activeDays: [...WEEKDAYS.slice(0, 5)],
    startTime: DEFAULT_START,
    endTime: DEFAULT_END,
    maxParallel: 4,
    retries: 3,
    retryInterval: 45,
    backendUrl: "http://localhost:8000",
    liveMode: false,
    prompt: DEFAULT_PROMPT,
    evalPrompt: DEFAULT_EVAL_PROMPT,
    persona: "Priya",
    company: "Paytm",
    accent: "Fluent contemporary urban Indian English accent",
    voice: "Aoede",
    temperature: 0.4,
    logEntries: [
      { id: 1, at: "2026-10-20T14:40:01+05:30", severity: "INFO", component: "LiveKit Worker", message: "Interview worker connected · demo session" },
      { id: 2, at: "2026-10-20T14:39:46+05:30", severity: "INFO", component: "Gemini Live Audio", message: "Streaming response completed · interview_cand_001" },
      { id: 3, at: "2026-10-20T14:39:32+05:30", severity: "WARNING", component: "SIP Trunk", message: "Demo trunk status · live provider not connected" },
      { id: 4, at: "2026-10-20T14:38:12+05:30", severity: "INFO", component: "Evaluation Engine", message: "Demo interview started · interview_cand_001" },
      { id: 5, at: "2026-10-20T14:37:50+05:30", severity: "ERROR", component: "Auto-Hangup", message: "No provider connection configured · demo only" },
    ],
  };
}

export function getIstParts(date: Date) {
  const values = new Intl.DateTimeFormat("en-GB", {
    timeZone: IST_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (key: Intl.DateTimeFormatPartTypes) =>
    values.find((part) => part.type === key)?.value ?? "0";
  return {
    year: Number(read("year")),
    month: Number(read("month")),
    day: Number(read("day")),
    hour: Number(read("hour")),
    minute: Number(read("minute")),
    second: Number(read("second")),
    weekday: read("weekday"),
  };
}

export function formatIst(value: Date | string, options?: Intl.DateTimeFormatOptions) {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return "Not scheduled";
  const usesDateOrTimeStyle = options?.dateStyle !== undefined || options?.timeStyle !== undefined;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_ZONE,
    ...(usesDateOrTimeStyle
      ? {}
      : {
          day: "2-digit" as const,
          month: "short" as const,
          hour: "2-digit" as const,
          minute: "2-digit" as const,
          hourCycle: "h12" as const,
        }),
    ...options,
  }).format(date);
}

function minutesFor(time: string) {
  const parts = time.split(":").map(Number);
  const hours = parts[0] ?? Number.NaN;
  const minutes = parts[1] ?? Number.NaN;
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return -1;
  return hours * 60 + minutes;
}

export function isWithinWorkingHours(
  date: Date,
  start = DEFAULT_START,
  end = DEFAULT_END,
  activeDays = WEEKDAYS,
) {
  const parts = getIstParts(date);
  const dayIndex = dateToWeekdayIndex(parts.year, parts.month, parts.day);
  const weekday = WEEKDAYS[dayIndex];
  if (!weekday) return false;
  const now = parts.hour * 60 + parts.minute;
  return (
    activeDays.includes(weekday) &&
    now >= minutesFor(start) &&
    now < minutesFor(end)
  );
}

function dateToWeekdayIndex(year: number, month: number, day: number) {
  const utcWeekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return (utcWeekday + 6) % 7;
}

function fromIstCalendar(year: number, month: number, day: number, time: string) {
  const parts = time.split(":").map(Number);
  const hour = parts[0] ?? Number.NaN;
  const minute = parts[1] ?? Number.NaN;
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return new Date(Number.NaN);
  const date = new Date(Date.UTC(year, month - 1, day, hour - 5, minute - 30));
  return date;
}

export function nextWorkingWindow(
  from: Date,
  start = DEFAULT_START,
  activeDays = WEEKDAYS,
) {
  const parts = getIstParts(from);
  for (let offset = 0; offset <= 7; offset += 1) {
    const day = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + offset));
    const weekday = WEEKDAYS[(day.getUTCDay() + 6) % 7];
    if (!weekday) continue;
    if (!activeDays.includes(weekday)) continue;
    const slot = fromIstCalendar(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), start);
    if (slot.getTime() > from.getTime()) return slot;
  }
  return fromIstCalendar(parts.year, parts.month, parts.day + 1, start);
}

export function isValidIstSchedule(
  value: string,
  start = DEFAULT_START,
  end = DEFAULT_END,
  activeDays = WEEKDAYS,
) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const date = new Date(`${value}:00+05:30`);
  return Number.isFinite(date.getTime()) && isWithinWorkingHours(date, start, end, activeDays);
}

export function istInputValue(date: Date) {
  const parts = getIstParts(date);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}T${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
}

export function parseCandidateImport(text: string, format: "json" | "csv"): Candidate[] {
  if (format === "json") {
    const parsed: unknown = JSON.parse(text);
    const rows = Array.isArray(parsed) ? parsed : [parsed];
    return rows.map((row, index) => normalizeCandidate(row, index));
  }
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0] ?? "").map((header) => header.trim());
  return lines.slice(1).map((line, index) => {
    const values = parseCsvLine(line);
    return normalizeCandidate(
      Object.fromEntries(headers.map((header, column) => [header, values[column] ?? ""])),
      index,
    );
  });
}

export async function parseXlsxArrayBuffer(buffer: ArrayBuffer): Promise<Candidate[]> {
  const entries = await readZipEntries(buffer, ["xl/worksheets/sheet1.xml", "xl/sharedStrings.xml"]);
  const sheet = entries.get("xl/worksheets/sheet1.xml");
  if (!sheet) throw new Error("The spreadsheet's first sheet could not be read.");
  const sharedDocument = entries.has("xl/sharedStrings.xml")
    ? new DOMParser().parseFromString(entries.get("xl/sharedStrings.xml") ?? "", "application/xml")
    : null;
  const sharedStrings = Array.from(sharedDocument?.getElementsByTagName("si") ?? []).map((item) =>
    Array.from(item.getElementsByTagName("t"))
      .map((segment) => segment.textContent ?? "")
      .join(""),
  );
  const document = new DOMParser().parseFromString(sheet, "application/xml");
  const rows = Array.from(document.getElementsByTagName("row"));
  if (rows.length < 2) return [];
  const headers = Array.from(rows[0]?.getElementsByTagName("c") ?? []).map((cell) => {
    const value = cell.getElementsByTagName("v")[0]?.textContent ?? "";
    return cell.getAttribute("t") === "s" ? sharedStrings[Number(value)] ?? "" : value;
  });
  return rows.slice(1).map((row, rowIndex) => {
    const values = Array.from(row.getElementsByTagName("c"));
    const record = Object.fromEntries(
      headers.map((header, cellIndex) => {
        const cell = values.find((entry) => excelColumn(entry.getAttribute("r") ?? "") === cellIndex);
        const value = cell?.getElementsByTagName("v")[0]?.textContent ?? "";
        const text = cell?.getAttribute("t") === "s" ? sharedStrings[Number(value)] ?? "" : value;
        return [header, text];
      }),
    );
    return normalizeCandidate(record, rowIndex);
  });
}

export async function extractResumeText(file: File): Promise<string | null> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "txt") return file.text();
  if (extension === "docx") {
    const entries = await readZipEntries(await file.arrayBuffer(), ["word/document.xml"]);
    const documentXml = entries.get("word/document.xml");
    if (!documentXml) throw new Error("The Word document could not be opened.");
    const document = new DOMParser().parseFromString(documentXml, "application/xml");
    return Array.from(document.getElementsByTagName("p"))
      .map((paragraph) =>
        Array.from(paragraph.getElementsByTagName("t"))
          .map((text) => text.textContent ?? "")
          .join(""),
      )
      .filter(Boolean)
      .join("\n");
  }
  return null;
}

async function readZipEntries(buffer: ArrayBuffer, requested: string[]) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder();
  const result = new Map<string, string>();
  let cursor = 0;
  while (cursor + 30 < view.byteLength && view.getUint32(cursor, true) === 0x04034b50) {
    const method = view.getUint16(cursor + 8, true);
    const compressedSize = view.getUint32(cursor + 18, true);
    const filenameLength = view.getUint16(cursor + 26, true);
    const extraLength = view.getUint16(cursor + 28, true);
    const filenameStart = cursor + 30;
    const filename = decoder.decode(bytes.slice(filenameStart, filenameStart + filenameLength));
    const dataStart = filenameStart + filenameLength + extraLength;
    const dataEnd = dataStart + compressedSize;
    if (requested.includes(filename)) {
      const compressed = bytes.slice(dataStart, dataEnd);
      let content: Uint8Array<ArrayBuffer>;
      if (method === 0) {
        content = new Uint8Array(compressed);
      } else if (method === 8) {
        const stream = new Blob([compressed]).stream().pipeThrough(
          new DecompressionStream("deflate-raw" as CompressionFormat),
        );
        content = new Uint8Array(await new Response(stream).arrayBuffer());
      } else {
        throw new Error("This spreadsheet uses a compression format this browser cannot read.");
      }
      result.set(filename, decoder.decode(content));
      if (result.size === requested.length) break;
    }
    cursor = dataEnd;
  }
  return result;
}

function excelColumn(reference: string) {
  const letters = reference.match(/^[A-Z]+/i)?.[0]?.toUpperCase() ?? "A";
  return [...letters].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;
}

function parseCsvLine(line: string) {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"' && quoted) {
      current += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += character;
    }
  }
  cells.push(current.trim());
  return cells;
}

function normalizeCandidate(value: unknown, index: number): Candidate {
  const row = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const read = (key: string, fallbackKey?: string) =>
    String(row[key] ?? (fallbackKey ? row[fallbackKey] : "") ?? "").trim();
  return {
    opportunity_id: read("opportunity_id") || `cand_import_${index + 1}`,
    name: read("name", "candidate_name"),
    number: read("number", "phone"),
    mailid: read("mailid", "email"),
    job_role: read("job_role") || "ai_engineer",
    summary: read("summary"),
    resume: read("resume", "summary"),
  };
}