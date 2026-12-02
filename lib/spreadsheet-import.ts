import * as XLSX from "xlsx";
import {
  normalizeReportingWeek,
  type SubmittedReport,
} from "@/lib/report-schema";
import { parseCompactNumber } from "@/lib/screenshot-ocr";

export type MappableFieldKey =
  | "fullName"
  | "email"
  | "whatsappPhone"
  | "stateOfResidence"
  | "reportingWeek"
  | "submissionDate"
  | "contentTypes"
  | "mainTheme"
  | "totalPosts"
  | "totalLikes"
  | "totalComments"
  | "totalReposts"
  | "totalViews"
  | "bestPerformingPostLink"
  | "xLinks"
  | "instagramLinks"
  | "linkedinLinks"
  | "tiktokLinks"
  | "facebookLinks"
  | "stakeholdersTagged"
  | "stakeholderHandles"
  | "hashtagsUsed"
  | "stakeholderTagLinks"
  | "challenges"
  | "supportNeeded"
  | "nextWeekPlan";

export interface FieldTargetSpec {
  key: MappableFieldKey;
  label: string;
  required?: boolean;
  aliases: string[];
}

export const FIELD_TARGETS: FieldTargetSpec[] = [
  {
    key: "fullName",
    label: "Full Name",
    required: true,
    aliases: ["full name", "ambassador name", "name", "your name"],
  },
  {
    key: "email",
    label: "Email Address",
    aliases: ["email address", "email", "e-mail"],
  },
  {
    key: "whatsappPhone",
    label: "WhatsApp Phone Number",
    aliases: ["whatsapp phone number", "whatsapp", "phone number", "phone"],
  },
  {
    key: "stateOfResidence",
    label: "State of Residence",
    aliases: ["state of residence", "state", "residence"],
  },
  {
    key: "reportingWeek",
    label: "Reporting Week",
    aliases: ["reporting week", "week"],
  },
  {
    key: "submissionDate",
    label: "Date of Submission / Timestamp",
    aliases: ["date of submission", "submission date", "timestamp", "date"],
  },
  {
    key: "contentTypes",
    label: "Types of content created",
    aliases: ["types of content created", "content types", "content created", "format"],
  },
  {
    key: "mainTheme",
    label: "Main theme covered this week",
    aliases: ["main theme covered this week", "main theme", "theme covered", "theme"],
  },
  {
    key: "totalPosts",
    label: "Total Posts Published",
    aliases: ["total posts published", "posts published", "total posts", "posts"],
  },
  {
    key: "totalLikes",
    label: "Total Likes (All Platforms)",
    aliases: ["total likes (all platforms)", "total likes", "likes"],
  },
  {
    key: "totalComments",
    label: "Total Comments (All Platforms)",
    aliases: ["total comments (all platforms)", "total comments", "comments"],
  },
  {
    key: "totalReposts",
    label: "Total Reposts / Shares (All Platforms)",
    aliases: [
      "total reposts / shares (all platforms)",
      "total reposts",
      "reposts / shares",
      "reposts",
      "shares",
      "retweets",
    ],
  },
  {
    key: "totalViews",
    label: "Total Views / Impressions (All Platforms)",
    aliases: [
      "total views / impressions (all platforms)",
      "total views",
      "views / impressions",
      "impressions",
      "views",
      "reach",
    ],
  },
  {
    key: "bestPerformingPostLink",
    label: "Your Best Performing Post (Link)",
    aliases: ["your best performing post (link)", "best performing post", "best post"],
  },
  {
    key: "xLinks",
    label: "X Post Link(s)",
    aliases: ["x post link(s)", "x post links", "twitter link", "x link", "x (twitter)"],
  },
  {
    key: "instagramLinks",
    label: "Instagram Post/Reel Link(s)",
    aliases: ["instagram post/reel link(s)", "instagram links", "instagram"],
  },
  {
    key: "linkedinLinks",
    label: "LinkedIn Post Link(s)",
    aliases: ["linkedin post link(s)", "linkedin links", "linkedin"],
  },
  {
    key: "tiktokLinks",
    label: "TikTok Video Link(s)",
    aliases: ["tiktok video link(s)", "tiktok links", "tiktok"],
  },
  {
    key: "facebookLinks",
    label: "Facebook Post Link(s)",
    aliases: ["facebook post link(s)", "facebook links", "facebook"],
  },
  {
    key: "stakeholdersTagged",
    label: "Stakeholders tagged this week",
    aliases: ["stakeholders tagged this week", "stakeholders tagged", "stakeholders"],
  },
  {
    key: "stakeholderHandles",
    label: "Name/handle of stakeholders tagged",
    aliases: ["name/handle of stakeholders tagged", "stakeholder handles", "handles"],
  },
  {
    key: "hashtagsUsed",
    label: "Hashtags used",
    aliases: ["hashtags used", "hashtags"],
  },
  {
    key: "stakeholderTagLinks",
    label: "Link(s) where stakeholder tags are visible",
    aliases: [
      "link(s) where stakeholder tags are visible",
      "stakeholder tag links",
      "tags visible",
    ],
  },
  {
    key: "challenges",
    label: "Challenges encountered this week",
    aliases: ["challenges encountered this week", "challenges encountered", "challenges"],
  },
  {
    key: "supportNeeded",
    label: "Support needed from Solar Power Nigeria Team",
    aliases: [
      "support needed from solar power nigeria team",
      "support needed",
      "support",
    ],
  },
  {
    key: "nextWeekPlan",
    label: "Plan for next week",
    aliases: ["plan for next week", "next week plan", "next week"],
  },
];

export type ColumnMapping = Record<MappableFieldKey, string>;

export interface ParsedSpreadsheet {
  sheetNames: string[];
  activeSheet: string;
  headers: string[];
  rows: Record<string, unknown>[];
}

function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .replace(/^\d+[\.\)]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractSheetData(
  workbook: XLSX.WorkBook,
  sheetName?: string,
): ParsedSpreadsheet {
  const targetSheet =
    sheetName && workbook.SheetNames.includes(sheetName)
      ? sheetName
      : workbook.SheetNames[0];

  if (!targetSheet) {
    return { sheetNames: [], activeSheet: "", headers: [], rows: [] };
  }

  const sheet = workbook.Sheets[targetSheet];
  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    raw: true,
  });

  if (rawMatrix.length === 0) {
    return {
      sheetNames: workbook.SheetNames,
      activeSheet: targetSheet,
      headers: [],
      rows: [],
    };
  }

  const headerRow = (rawMatrix[0] ?? []).map((cell, idx) => {
    const str = String(cell ?? "").trim();
    return str || `Column ${idx + 1}`;
  });

  // Ensure unique header names if a Google Form has duplicate column titles
  const seen = new Map<string, number>();
  const headers = headerRow.map((h) => {
    const count = seen.get(h) ?? 0;
    seen.set(h, count + 1);
    return count === 0 ? h : `${h} (${count + 1})`;
  });

  const rows: Record<string, unknown>[] = [];
  for (let r = 1; r < rawMatrix.length; r++) {
    const rowArr = rawMatrix[r] ?? [];
    const hasValue = rowArr.some((cell) => String(cell ?? "").trim() !== "");
    if (!hasValue) continue;
    const obj: Record<string, unknown> = {};
    headers.forEach((h, cIdx) => {
      obj[h] = rowArr[cIdx] ?? "";
    });
    rows.push(obj);
  }

  return {
    sheetNames: workbook.SheetNames,
    activeSheet: targetSheet,
    headers,
    rows,
  };
}

export function parseSpreadsheetBuffer(
  buffer: ArrayBuffer,
  sheetName?: string,
): ParsedSpreadsheet {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  return extractSheetData(workbook, sheetName);
}

export function parseCsvString(csvText: string): ParsedSpreadsheet {
  const workbook = XLSX.read(csvText, { type: "string", cellDates: true });
  return extractSheetData(workbook);
}

export function autoDetectColumnMapping(headers: string[]): ColumnMapping {
  const mapping = {} as ColumnMapping;
  const usedHeaders = new Set<string>();
  const normalizedHeaders = headers.map((h) => ({
    raw: h,
    norm: normalizeHeader(h),
  }));

  // Pass 1: exact alias matches
  for (const spec of FIELD_TARGETS) {
    mapping[spec.key] = "";
    for (const alias of spec.aliases) {
      const hit = normalizedHeaders.find(
        (h) => !usedHeaders.has(h.raw) && h.norm === alias,
      );
      if (hit) {
        mapping[spec.key] = hit.raw;
        usedHeaders.add(hit.raw);
        break;
      }
    }
  }

  // Pass 2: substring / containment match for remaining unmapped fields
  for (const spec of FIELD_TARGETS) {
    if (mapping[spec.key]) continue;
    for (const alias of spec.aliases) {
      const hit = normalizedHeaders.find(
        (h) =>
          !usedHeaders.has(h.raw) &&
          (h.norm.includes(alias) || alias.includes(h.norm)),
      );
      if (hit) {
        mapping[spec.key] = hit.raw;
        usedHeaders.add(hit.raw);
        break;
      }
    }
  }

  return mapping;
}

function cellToString(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  return String(val).trim();
}

function cellToIsoDate(val: unknown): { dateOnly: string; isoTimestamp: string } {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return {
      dateOnly: val.toISOString().slice(0, 10),
      isoTimestamp: val.toISOString(),
    };
  }
  const str = cellToString(val);
  if (!str) {
    const now = new Date();
    return { dateOnly: now.toISOString().slice(0, 10), isoTimestamp: now.toISOString() };
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      dateOnly: parsed.toISOString().slice(0, 10),
      isoTimestamp: parsed.toISOString(),
    };
  }
  // Handle DD/MM/YYYY
  const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(str);
  if (dmy) {
    const iso = `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
    return { dateOnly: iso, isoTimestamp: `${iso}T12:00:00.000Z` };
  }
  const now = new Date();
  return { dateOnly: now.toISOString().slice(0, 10), isoTimestamp: now.toISOString() };
}

function cellToNumber(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) {
    return Math.max(0, Math.round(val));
  }
  const str = cellToString(val);
  if (!str) return 0;
  // Use parseCompactNumber, plus allow years-like numbers explicitly if typed
  const compact = parseCompactNumber(str);
  if (compact !== null) return compact;
  const numeric = Number.parseFloat(str.replace(/,/g, ""));
  return Number.isFinite(numeric) && numeric >= 0 ? Math.round(numeric) : 0;
}

function splitMultiSelect(val: unknown, ensureHash = false): string[] {
  const str = cellToString(val);
  if (!str || /^n\/a$/i.test(str)) return [];
  return str
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => (ensureHash && !item.startsWith("#") ? `#${item}` : item));
}

function normalizeLinkOrNA(val: unknown): string {
  const str = cellToString(val);
  if (!str) return "N/A";
  return str;
}

export function mapRowsToReports(
  rows: Record<string, unknown>[],
  mapping: ColumnMapping,
): SubmittedReport[] {
  const reports: SubmittedReport[] = [];

  rows.forEach((row, index) => {
    const get = (key: MappableFieldKey) => {
      const col = mapping[key];
      return col ? row[col] : "";
    };

    const fullName = cellToString(get("fullName"));
    const email = cellToString(get("email"));
    const bestLink = cellToString(get("bestPerformingPostLink"));
    // Skip completely unidentifiable blank rows
    if (!fullName && !email && !bestLink) return;

    const { dateOnly, isoTimestamp } = cellToIsoDate(get("submissionDate"));
    const rawWeek = normalizeReportingWeek(cellToString(get("reportingWeek")), "Week 1");
    const rowNum = String(index + 1).padStart(3, "0");

    reports.push({
      id: `SPN-GF-${dateOnly.replace(/-/g, "").slice(2)}-${rowNum}`,
      submittedAt: isoTimestamp,
      isSample: false,
      source: "spreadsheet",
      fullName: fullName || "Unnamed Ambassador",
      email,
      whatsappPhone: cellToString(get("whatsappPhone")),
      stateOfResidence: cellToString(get("stateOfResidence")) || "Unspecified",
      reportingWeek: rawWeek,
      submissionDate: dateOnly,
      contentTypes: splitMultiSelect(get("contentTypes")),
      mainTheme: cellToString(get("mainTheme")) || "Other",
      otherTheme: "",
      totalPosts: cellToNumber(get("totalPosts")),
      totalLikes: cellToNumber(get("totalLikes")),
      totalComments: cellToNumber(get("totalComments")),
      totalReposts: cellToNumber(get("totalReposts")),
      totalViews: cellToNumber(get("totalViews")),
      bestPerformingPostLink: bestLink || "N/A",
      xLinks: normalizeLinkOrNA(get("xLinks")),
      instagramLinks: normalizeLinkOrNA(get("instagramLinks")),
      linkedinLinks: normalizeLinkOrNA(get("linkedinLinks")),
      tiktokLinks: normalizeLinkOrNA(get("tiktokLinks")),
      facebookLinks: normalizeLinkOrNA(get("facebookLinks")),
      stakeholdersTagged: splitMultiSelect(get("stakeholdersTagged")),
      stakeholderHandles: cellToString(get("stakeholderHandles")) || "N/A",
      hashtagsUsed: splitMultiSelect(get("hashtagsUsed"), true),
      stakeholderTagLinks: normalizeLinkOrNA(get("stakeholderTagLinks")),
      challenges: cellToString(get("challenges")) || "None reported",
      supportNeeded: cellToString(get("supportNeeded")) || "None reported",
      nextWeekPlan: cellToString(get("nextWeekPlan")) || "Not specified",
      screenshots: [],
      confirmAccuracy: true,
      confirmAccountability: true,
    });
  });

  return reports;
}

export function buildGoogleFormsTemplateCsv(): string {
  const headers = FIELD_TARGETS.map((f) => f.label);
  const sampleRow = [
    "Amina Bello",
    "amina.bello@example.ng",
    "+234 803 111 2233",
    "Lagos",
    "Week 4",
    "2026-11-12",
    "Video, Carousel, Story/Reel/Short",
    "Solar Basics",
    "5",
    "940",
    "128",
    "165",
    "15800",
    "https://x.com/amina_solar/status/1856001234",
    "https://x.com/amina_solar/status/1856001234",
    "https://instagram.com/reel/C9zSolarBasics",
    "https://linkedin.com/posts/amina-bello-solar",
    "N/A",
    "N/A",
    "Rural Electrification Agency (REA), NGYouthSDGs, GIFSEP",
    "@REANigeria, @NGYouthSDGs, @GIFSEPNigeria",
    "#SolarPowerNigeria, #PowerNigeria, #YouthForSolar, #SDG7",
    "https://x.com/amina_solar/status/1856001234",
    "Need clearer infographics on inverter sizing for households.",
    "Amplification of our Lagos community solar thread.",
    "Publish a TikTok explainer on solar financing options.",
  ];
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  return [headers.map(esc).join(","), sampleRow.map(esc).join(",")].join("\n");
}

