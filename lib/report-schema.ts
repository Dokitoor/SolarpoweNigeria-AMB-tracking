import type {
  AmbassadorPostClaim,
  SocialHandles,
} from "@/lib/campaign-engagement";

export const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT (Abuja)",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
] as const;

export const REPORTING_WEEKS = [
  { id: "Week 1", label: "Week 1" },
  { id: "Week 2", label: "Week 2" },
  { id: "Week 3", label: "Week 3" },
  { id: "Week 4", label: "Week 4" },
  { id: "Week 5", label: "Week 5" },
  { id: "Week 6", label: "Week 6" },
  { id: "Week 7", label: "Week 7" },
  { id: "Week 8", label: "Week 8" },
] as const;

export function normalizeReportingWeek(
  raw: string | null | undefined,
  fallback = "Week 1",
): string {
  const cleaned = String(raw ?? "").trim();
  if (!cleaned) return fallback;
  const weekMatch =
    /\bweek\s*0*([1-8])\b/i.exec(cleaned) ??
    /^w0*([1-8])$/i.exec(cleaned) ??
    /^0*([1-8])$/.exec(cleaned);
  if (weekMatch) {
    return `Week ${weekMatch[1]}`;
  }
  const exact = REPORTING_WEEKS.find(
    (w) => w.id.toLowerCase() === cleaned.toLowerCase(),
  );
  return exact ? exact.id : fallback;
}

export const CONTENT_TYPES = [
  { id: "Video", label: "Video", description: "Long-form explainer, interview, or field clip" },
  { id: "Graphic/Design", label: "Graphic/Design", description: "Infographic, flyer, or static visual post" },
  { id: "Text Thread/Post", label: "Text Thread/Post", description: "X thread, LinkedIn article, or Facebook post" },
  { id: "Carousel", label: "Carousel", description: "Multi-slide educational deck or breakdown" },
  { id: "Live Session", label: "Live Session", description: "X Space, IG Live, or community webinar" },
  { id: "Story/Reel/Short", label: "Story/Reel/Short", description: "Vertical short-form story, Reel, or TikTok" },
] as const;

export const MAIN_THEMES = [
  { id: "Energy Poverty Experience", label: "Energy Poverty Experience", description: "Community stories & grid gap realities" },
  { id: "Solar Basics", label: "Solar Basics", description: "How solar PV, inverters & batteries work" },
  { id: "Solar Financing", label: "Solar Financing", description: "PAYGo, micro-loans & affordability models" },
  { id: "Solar and Health", label: "Solar and Health", description: "Powering PHCs, vaccine cold chains & clinics" },
  { id: "Solar and Education", label: "Solar and Education", description: "Solar lighting & ICT access for schools" },
  { id: "Solar Innovation", label: "Solar Innovation", description: "Clean-tech startups, mini-grids & youth solutions" },
  { id: "Youth Advocacy Call to Action", label: "Youth Advocacy Call to Action", description: "Policy asks & civic mobilization for SDG 7" },
  { id: "Other", label: "Other", description: "Specify another campaign focus area" },
] as const;

export const STAKEHOLDERS = [
  { id: "Rural Electrification Agency (REA)", label: "Rural Electrification Agency (REA)", handle: "@REANigeria" },
  { id: "Nigerian Electricity Regulatory Commission (NERC)", label: "Nigerian Electricity Regulatory Commission (NERC)", handle: "@NERCNG" },
  { id: "Federal Ministry of Power", label: "Federal Ministry of Power", handle: "@PowerMinNigeria" },
  { id: "State Government", label: "State Government", handle: "State official handle" },
  { id: "State Ministry of Energy", label: "State Ministry of Energy", handle: "State energy handle" },
  { id: "NGYouthSDGs", label: "NGYouthSDGs", handle: "@NGYouthSDGs" },
  { id: "GIFSEP", label: "GIFSEP", handle: "@GIFSEPNigeria" },
  { id: "Other", label: "Other", handle: "Specify below" },
] as const;

export const CAMPAIGN_HASHTAGS = [
  "#SolarPowerNigeria",
  "#PowerNigeria",
  "#YouthForSolar",
  "#SDG7",
  "#CleanEnergyNigeria",
  "#SolarForSchools",
  "#SolarForHealth",
  "#NGYouthSDGs",
] as const;

export interface UploadedScreenshotProof {
  id: string;
  fileName: string;
  fileSize: number;
  previewDataUrl: string;
  platformGuess: string | null;
  extractedViews: number | null;
  extractedLikes: number | null;
  extractedComments: number | null;
  extractedReposts: number | null;
  rawOcrText: string;
  confidence: number;
}

export interface AmbassadorReportFormData {
  // Section 2: Ambassador Identification
  fullName: string;
  email: string;
  whatsappPhone: string;
  stateOfResidence: string;
  reportingWeek: string;
  submissionDate: string; // ISO YYYY-MM-DD
  socialHandles?: SocialHandles;

  // SPN Official Campaign Posts Engagement (paid per post)
  spnPostEngagements?: Record<string, AmbassadorPostClaim>;

  // Section 3: Content Published, Engagement & Interaction Summary
  contentTypes: string[];
  mainTheme: string;
  otherTheme: string;
  totalPosts: number | undefined;
  totalLikes: number | undefined;
  totalComments: number | undefined;
  totalReposts: number | undefined;
  totalViews: number | undefined;
  bestPerformingPostLink: string;
  screenshots: UploadedScreenshotProof[];

  // Section 4: Your Post Links (All Compulsory)
  xLinks: string;
  instagramLinks: string;
  linkedinLinks: string;
  tiktokLinks: string;
  facebookLinks: string;

  // Section 5: Stakeholder Tagging and Hashtags
  stakeholdersTagged: string[];
  stakeholderHandles: string;
  hashtagsUsed: string[];
  stakeholderTagLinks: string;

  // Section 6: Challenges and Support Needed
  challenges: string;
  supportNeeded: string;
  nextWeekPlan: string;

  // Section 7: Declaration
  confirmAccuracy: boolean;
  confirmAccountability: boolean;
}

export interface SubmittedReport extends AmbassadorReportFormData {
  id: string;
  submittedAt: string; // ISO timestamp
  isSample?: boolean;
  source?: "form" | "spreadsheet" | "sample";
}

export function createInitialFormData(todayIso: string): AmbassadorReportFormData {
  return {
    fullName: "",
    email: "",
    whatsappPhone: "",
    stateOfResidence: "",
    reportingWeek: "Week 1",
    submissionDate: todayIso,
    socialHandles: {
      x: "",
      linkedin: "",
      facebook: "",
      instagram: "",
    },
    spnPostEngagements: {},
    contentTypes: [],
    mainTheme: "",
    otherTheme: "",
    totalPosts: undefined,
    totalLikes: undefined,
    totalComments: undefined,
    totalReposts: undefined,
    totalViews: undefined,
    bestPerformingPostLink: "",
    screenshots: [],
    xLinks: "",
    instagramLinks: "",
    linkedinLinks: "",
    tiktokLinks: "",
    facebookLinks: "",
    stakeholdersTagged: [],
    stakeholderHandles: "",
    hashtagsUsed: [],
    stakeholderTagLinks: "",
    challenges: "",
    supportNeeded: "",
    nextWeekPlan: "",
    confirmAccuracy: false,
    confirmAccountability: false,
  };
}

export function isValidUrlValue(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Validates compulsory platform link fields:
 * accepts "N/A" (case-insensitive) OR one/more http(s) URLs separated by whitespace/commas.
 */
export function isValidPlatformLinkOrNA(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/^n\/a$/i.test(trimmed)) return true;
  const tokens = trimmed
    .split(/[\s,;\n]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length === 0) return false;
  return tokens.every((token) => isValidUrlValue(token));
}

export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

export function isValidPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

export type ReportErrors = Partial<Record<keyof AmbassadorReportFormData, string>>;

export function validateReport(data: AmbassadorReportFormData): ReportErrors {
  const errors: ReportErrors = {};

  // Section 2
  if (!data.fullName.trim()) errors.fullName = "Full name is required.";
  if (!data.email.trim()) {
    errors.email = "Email address is required.";
  } else if (!isValidEmail(data.email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!data.whatsappPhone.trim()) {
    errors.whatsappPhone = "WhatsApp phone number is required.";
  } else if (!isValidPhone(data.whatsappPhone)) {
    errors.whatsappPhone = "Enter a valid phone number (e.g. +234 801 234 5678).";
  }
  if (!data.stateOfResidence.trim()) errors.stateOfResidence = "Select your state of residence.";
  if (!data.reportingWeek.trim()) errors.reportingWeek = "Select the reporting week.";
  if (!data.submissionDate.trim()) errors.submissionDate = "Select the date of submission.";

  // Section 3
  if (data.contentTypes.length === 0) {
    errors.contentTypes = "Select at least one content type created this week.";
  }
  if (!data.mainTheme) {
    errors.mainTheme = "Select the main theme covered this week.";
  } else if (data.mainTheme === "Other" && !data.otherTheme.trim()) {
    errors.otherTheme = "Please specify the other theme covered.";
  }
  if (data.totalPosts === undefined || Number.isNaN(data.totalPosts) || data.totalPosts < 0) {
    errors.totalPosts = "Enter total posts published (0 or more).";
  }
  if (data.totalLikes === undefined || Number.isNaN(data.totalLikes) || data.totalLikes < 0) {
    errors.totalLikes = "Enter total likes across all platforms.";
  }
  if (data.totalComments === undefined || Number.isNaN(data.totalComments) || data.totalComments < 0) {
    errors.totalComments = "Enter total comments across all platforms.";
  }
  if (data.totalReposts === undefined || Number.isNaN(data.totalReposts) || data.totalReposts < 0) {
    errors.totalReposts = "Enter total reposts/shares across all platforms.";
  }
  if (data.totalViews === undefined || Number.isNaN(data.totalViews) || data.totalViews < 0) {
    errors.totalViews = "Enter total views/impressions across all platforms.";
  }
  if (!data.bestPerformingPostLink.trim()) {
    errors.bestPerformingPostLink = "Provide the link to your best performing post.";
  } else if (!isValidUrlValue(data.bestPerformingPostLink)) {
    errors.bestPerformingPostLink = "Enter a valid URL starting with https:// or http://.";
  }

  // Section 4
  const platformFields: Array<[keyof AmbassadorReportFormData, string]> = [
    ["xLinks", "X Post Link(s)"],
    ["instagramLinks", "Instagram Post/Reel Link(s)"],
    ["linkedinLinks", "LinkedIn Post Link(s)"],
    ["tiktokLinks", "TikTok Video Link(s)"],
    ["facebookLinks", "Facebook Post Link(s)"],
  ];
  for (const [field, label] of platformFields) {
    const val = String(data[field] ?? "");
    if (!val.trim()) {
      errors[field] = `${label} is compulsory — paste URL(s) or write "N/A".`;
    } else if (!isValidPlatformLinkOrNA(val)) {
      errors[field] = `Enter valid https:// link(s) separated by spaces/lines, or write "N/A".`;
    }
  }

  // Section 5
  if (data.stakeholdersTagged.length === 0) {
    errors.stakeholdersTagged = "Select at least one stakeholder tagged this week.";
  }
  if (!data.stakeholderHandles.trim()) {
    errors.stakeholderHandles = "List the name/handle of stakeholders tagged.";
  }
  if (data.hashtagsUsed.length === 0) {
    errors.hashtagsUsed = "Select at least one campaign hashtag used.";
  }
  if (!data.stakeholderTagLinks.trim()) {
    errors.stakeholderTagLinks = "Provide link(s) where stakeholder tags are visible.";
  } else if (!isValidPlatformLinkOrNA(data.stakeholderTagLinks) || /^n\/a$/i.test(data.stakeholderTagLinks.trim())) {
    errors.stakeholderTagLinks = "Enter valid URL(s) starting with https:// where tags can be verified.";
  }

  // Section 6
  if (!data.challenges.trim()) errors.challenges = "Share challenges encountered (or write 'None').";
  if (!data.supportNeeded.trim()) errors.supportNeeded = "State support needed (or write 'None').";
  if (!data.nextWeekPlan.trim()) errors.nextWeekPlan = "Outline your plan for next week.";

  // Section 7
  if (!data.confirmAccuracy) {
    errors.confirmAccuracy = "You must confirm that all submitted information is true and verifiable.";
  }
  if (!data.confirmAccountability) {
    errors.confirmAccountability = "You must acknowledge the Ambassador accountability policy.";
  }

  return errors;
}

export function computeCompletionStats(data: AmbassadorReportFormData): {
  completed: number;
  total: number;
  percent: number;
  sectionStatus: Record<number, boolean>;
} {
  const checks = {
    s2: Boolean(
      data.fullName.trim() &&
        isValidEmail(data.email) &&
        isValidPhone(data.whatsappPhone) &&
        data.stateOfResidence.trim() &&
        data.reportingWeek.trim() &&
        data.submissionDate.trim(),
    ),
    s3: Boolean(
      data.contentTypes.length > 0 &&
        data.mainTheme &&
        (data.mainTheme !== "Other" || data.otherTheme.trim()) &&
        data.totalPosts !== undefined &&
        data.totalLikes !== undefined &&
        data.totalComments !== undefined &&
        data.totalReposts !== undefined &&
        data.totalViews !== undefined &&
        isValidUrlValue(data.bestPerformingPostLink),
    ),
    s4: Boolean(
      isValidPlatformLinkOrNA(data.xLinks) &&
        isValidPlatformLinkOrNA(data.instagramLinks) &&
        isValidPlatformLinkOrNA(data.linkedinLinks) &&
        isValidPlatformLinkOrNA(data.tiktokLinks) &&
        isValidPlatformLinkOrNA(data.facebookLinks),
    ),
    s5: Boolean(
      data.stakeholdersTagged.length > 0 &&
        data.stakeholderHandles.trim() &&
        data.hashtagsUsed.length > 0 &&
        data.stakeholderTagLinks.trim() &&
        !/^n\/a$/i.test(data.stakeholderTagLinks.trim()) &&
        isValidPlatformLinkOrNA(data.stakeholderTagLinks),
    ),
    s6: Boolean(data.challenges.trim() && data.supportNeeded.trim() && data.nextWeekPlan.trim()),
    s7: Boolean(data.confirmAccuracy && data.confirmAccountability),
  };

  const individualItems = [
    Boolean(data.fullName.trim()),
    isValidEmail(data.email),
    isValidPhone(data.whatsappPhone),
    Boolean(data.stateOfResidence.trim()),
    Boolean(data.reportingWeek.trim()),
    Boolean(data.submissionDate.trim()),
    data.contentTypes.length > 0,
    Boolean(data.mainTheme && (data.mainTheme !== "Other" || data.otherTheme.trim())),
    data.totalPosts !== undefined,
    data.totalLikes !== undefined,
    data.totalComments !== undefined,
    data.totalReposts !== undefined,
    data.totalViews !== undefined,
    isValidUrlValue(data.bestPerformingPostLink),
    isValidPlatformLinkOrNA(data.xLinks),
    isValidPlatformLinkOrNA(data.instagramLinks),
    isValidPlatformLinkOrNA(data.linkedinLinks),
    isValidPlatformLinkOrNA(data.tiktokLinks),
    isValidPlatformLinkOrNA(data.facebookLinks),
    data.stakeholdersTagged.length > 0,
    Boolean(data.stakeholderHandles.trim()),
    data.hashtagsUsed.length > 0,
    Boolean(
      data.stakeholderTagLinks.trim() &&
        !/^n\/a$/i.test(data.stakeholderTagLinks.trim()) &&
        isValidPlatformLinkOrNA(data.stakeholderTagLinks),
    ),
    Boolean(data.challenges.trim()),
    Boolean(data.supportNeeded.trim()),
    Boolean(data.nextWeekPlan.trim()),
    data.confirmAccuracy,
    data.confirmAccountability,
  ];

  const completed = individualItems.filter(Boolean).length;
  const total = individualItems.length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
    sectionStatus: {
      2: checks.s2,
      3: checks.s3,
      4: checks.s4,
      5: checks.s5,
      6: checks.s6,
      7: checks.s7,
    },
  };
}

export const SAMPLE_SUBMITTED_REPORTS: SubmittedReport[] = [
  {
    id: "SPN-W03-014",
    submittedAt: "2026-11-08T19:42:00.000Z",
    isSample: true,
    fullName: "Chidinma Okafor",
    email: "chidinma.okafor@example.ng",
    whatsappPhone: "+234 803 412 8890",
    stateOfResidence: "Enugu",
    reportingWeek: "Week 3",
    submissionDate: "2026-11-08",
    socialHandles: {
      x: "@chidinma_solar",
      linkedin: "Chidinma Okafor",
      facebook: "Chidinma Okafor",
      instagram: "@chidinma_solar",
    },
    spnPostEngagements: {
      "SPN-POST-W03-01": { liked: true, commented: true, reshared: true },
      "SPN-POST-W03-02": { liked: true, commented: true, reshared: true },
      "SPN-POST-W03-03": { liked: true, commented: false, reshared: true },
      "SPN-POST-W03-04": { liked: true, commented: true, reshared: false },
    },
    contentTypes: ["Video", "Carousel", "Story/Reel/Short"],
    mainTheme: "Solar and Health",
    otherTheme: "",
    totalPosts: 6,
    totalLikes: 1240,
    totalComments: 184,
    totalReposts: 215,
    totalViews: 18400,
    bestPerformingPostLink: "https://x.com/chidinma_solar/status/1854920112",
    screenshots: [],
    xLinks: "https://x.com/chidinma_solar/status/1854920112\nhttps://x.com/chidinma_solar/status/1855102930",
    instagramLinks: "https://instagram.com/reel/C9xSolarClinic",
    linkedinLinks: "https://linkedin.com/posts/chidinma-okafor-solar-phc",
    tiktokLinks: "N/A",
    facebookLinks: "https://facebook.com/chidinma.okafor/posts/44210",
    stakeholdersTagged: ["Rural Electrification Agency (REA)", "NGYouthSDGs", "GIFSEP"],
    stakeholderHandles: "@REANigeria, @NGYouthSDGs, @GIFSEPNigeria",
    hashtagsUsed: ["#SolarPowerNigeria", "#SolarForHealth", "#SDG7", "#NGYouthSDGs"],
    stakeholderTagLinks: "https://x.com/chidinma_solar/status/1854920112",
    challenges: "Limited local case-study data on rural clinic solar uptime in Nsukka.",
    supportNeeded: "Share updated fact sheets on REA Energizing Healthcare installations.",
    nextWeekPlan: "Publish a 5-slide carousel on PAYGo solar financing for rural households.",
    confirmAccuracy: true,
    confirmAccountability: true,
  },
  {
    id: "SPN-W02-029",
    submittedAt: "2026-11-08T21:15:00.000Z",
    isSample: true,
    fullName: "Ibrahim Musa Danjuma",
    email: "ibrahim.danjuma@example.ng",
    whatsappPhone: "+234 809 554 1120",
    stateOfResidence: "Kano",
    reportingWeek: "Week 2",
    submissionDate: "2026-11-08",
    socialHandles: {
      x: "@ibrahim_sdg7",
      linkedin: "Ibrahim Musa Danjuma",
      facebook: "Ibrahim Danjuma",
      instagram: "@ibrahim.solar",
    },
    spnPostEngagements: {
      "SPN-POST-W02-01": { liked: true, commented: true, reshared: true },
      "SPN-POST-W02-02": { liked: true, commented: true, reshared: false },
    },
    contentTypes: ["Graphic/Design", "Text Thread/Post", "Live Session"],
    mainTheme: "Solar Financing",
    otherTheme: "",
    totalPosts: 5,
    totalLikes: 890,
    totalComments: 132,
    totalReposts: 168,
    totalViews: 14250,
    bestPerformingPostLink: "https://linkedin.com/posts/ibrahim-danjuma-solar-finance",
    screenshots: [],
    xLinks: "https://x.com/ibrahim_sdg7/status/1854819201",
    instagramLinks: "N/A",
    linkedinLinks: "https://linkedin.com/posts/ibrahim-danjuma-solar-finance",
    tiktokLinks: "https://tiktok.com/@ibrahim.solar/video/743120991",
    facebookLinks: "N/A",
    stakeholdersTagged: ["Nigerian Electricity Regulatory Commission (NERC)", "State Ministry of Energy", "NGYouthSDGs", "GIFSEP"],
    stakeholderHandles: "@NERCNG, @KanoEnergyMin, @NGYouthSDGs, @GIFSEPNigeria",
    hashtagsUsed: ["#SolarPowerNigeria", "#PowerNigeria", "#CleanEnergyNigeria", "#SDG7"],
    stakeholderTagLinks: "https://x.com/ibrahim_sdg7/status/1854819201",
    challenges: "Audience questions around interest rates for SME solar loans.",
    supportNeeded: "Verified list of youth-friendly clean energy microfinance partners.",
    nextWeekPlan: "Host a 45-minute X Space with a Kano mini-grid developer.",
    confirmAccuracy: true,
    confirmAccountability: true,
  },
  {
    id: "SPN-W01-008",
    submittedAt: "2026-11-01T22:05:00.000Z",
    isSample: true,
    fullName: "Toluwani Adeyemi",
    email: "toluwani.adeyemi@example.ng",
    whatsappPhone: "+234 812 309 4418",
    stateOfResidence: "Ogun",
    reportingWeek: "Week 1",
    submissionDate: "2026-11-01",
    socialHandles: {
      x: "@tolu_cleanenergy",
      linkedin: "Toluwani Adeyemi",
      facebook: "Toluwani Adeyemi",
      instagram: "@tolu_cleanenergy",
    },
    spnPostEngagements: {
      "SPN-POST-W01-01": { liked: true, commented: true, reshared: true },
      "SPN-POST-W01-02": { liked: true, commented: false, reshared: true },
    },
    contentTypes: ["Video", "Story/Reel/Short"],
    mainTheme: "Solar and Education",
    otherTheme: "",
    totalPosts: 4,
    totalLikes: 1510,
    totalComments: 205,
    totalReposts: 310,
    totalViews: 24900,
    bestPerformingPostLink: "https://tiktok.com/@tolu_cleanenergy/video/742980112",
    screenshots: [],
    xLinks: "https://x.com/tolu_cleanenergy/status/1852390011",
    instagramLinks: "https://instagram.com/reel/C9tSolarSchools",
    linkedinLinks: "N/A",
    tiktokLinks: "https://tiktok.com/@tolu_cleanenergy/video/742980112",
    facebookLinks: "https://facebook.com/toluwani.adeyemi/posts/10293",
    stakeholdersTagged: ["Federal Ministry of Power", "State Government", "NGYouthSDGs", "GIFSEP"],
    stakeholderHandles: "@PowerMinNigeria, @OGSG_Official, @NGYouthSDGs, @GIFSEPNigeria",
    hashtagsUsed: ["#SolarPowerNigeria", "#SolarForSchools", "#YouthForSolar", "#NGYouthSDGs"],
    stakeholderTagLinks: "https://x.com/tolu_cleanenergy/status/1852390011",
    challenges: "Video editing turnaround took longer due to power outages.",
    supportNeeded: "High-res SPN campaign B-roll folder for Reels.",
    nextWeekPlan: "Interview two secondary school teachers on evening study access.",
    confirmAccuracy: true,
    confirmAccountability: true,
  },
];

