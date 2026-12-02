import type { SubmittedReport } from "@/lib/report-schema";

export type SocialPlatform = "X" | "LinkedIn" | "Facebook" | "Instagram";

export const SOCIAL_PLATFORMS: ReadonlyArray<{
  id: SocialPlatform;
  label: string;
  shortLabel: string;
  defaultHandle: string;
  placeholderUrl: string;
}> = [
  {
    id: "X",
    label: "X (Twitter)",
    shortLabel: "X",
    defaultHandle: "@SolarPowerNG",
    placeholderUrl: "https://x.com/SolarPowerNG/status/...",
  },
  {
    id: "LinkedIn",
    label: "LinkedIn",
    shortLabel: "LinkedIn",
    defaultHandle: "Solar Power Nigeria",
    placeholderUrl: "https://linkedin.com/posts/solarpowernigeria-...",
  },
  {
    id: "Facebook",
    label: "Facebook",
    shortLabel: "Facebook",
    defaultHandle: "Solar Power Nigeria",
    placeholderUrl: "https://facebook.com/SolarPowerNigeria/posts/...",
  },
  {
    id: "Instagram",
    label: "Instagram",
    shortLabel: "IG",
    defaultHandle: "@solarpowernigeria",
    placeholderUrl: "https://instagram.com/p/...",
  },
];

export interface SocialHandles {
  x?: string;
  linkedin?: string;
  facebook?: string;
  instagram?: string;
}

export interface AmbassadorPostClaim {
  liked: boolean;
  commented: boolean;
  reshared: boolean;
  updatedAt?: string;
}

export interface SpnCampaignPost {
  id: string;
  reportingWeek: string; // "Week 1" .. "Week 8"
  platform: SocialPlatform;
  title: string;
  postUrl: string;
  accountHandle: string;
  postedDate: string; // ISO YYYY-MM-DD
  createdBy: string;
  createdAt: string;
}

export type VerificationStatus = "pending" | "verified" | "partial" | "disputed";

export interface StaffPostVerification {
  spnPostId: string;
  ambassadorKey: string;
  ambassadorName: string;
  ambassadorEmail: string;
  reportingWeek: string;
  verifiedLiked: boolean;
  verifiedCommented: boolean;
  verifiedReshared: boolean;
  status: VerificationStatus;
  note?: string;
  checkedBy: string;
  checkedAt: string;
}

export type PortalSession =
  | {
      role: "ambassador";
      fullName: string;
      email: string;
      whatsappPhone: string;
      stateOfResidence: string;
      handles: SocialHandles;
      loggedInAt: string;
    }
  | {
      role: "staff";
      fullName: string;
      email: string;
      title: string;
      loggedInAt: string;
    };

export const DEFAULT_STAFF_PASSCODE = "SPN-STAFF-2026";

export interface DemoAmbassadorPreset {
  fullName: string;
  email: string;
  whatsappPhone: string;
  stateOfResidence: string;
  handles: SocialHandles;
}

export const DEMO_AMBASSADOR_PRESETS: DemoAmbassadorPreset[] = [
  {
    fullName: "Chidinma Okafor",
    email: "chidinma.okafor@example.ng",
    whatsappPhone: "+234 803 412 8890",
    stateOfResidence: "Enugu",
    handles: {
      x: "@chidinma_solar",
      linkedin: "Chidinma Okafor",
      facebook: "Chidinma Okafor",
      instagram: "@chidinma_solar",
    },
  },
  {
    fullName: "Ibrahim Musa Danjuma",
    email: "ibrahim.danjuma@example.ng",
    whatsappPhone: "+234 809 554 1120",
    stateOfResidence: "Kano",
    handles: {
      x: "@ibrahim_sdg7",
      linkedin: "Ibrahim Musa Danjuma",
      facebook: "Ibrahim Danjuma",
      instagram: "@ibrahim.solar",
    },
  },
  {
    fullName: "Toluwani Adeyemi",
    email: "toluwani.adeyemi@example.ng",
    whatsappPhone: "+234 812 309 4418",
    stateOfResidence: "Ogun",
    handles: {
      x: "@tolu_cleanenergy",
      linkedin: "Toluwani Adeyemi",
      facebook: "Toluwani Adeyemi",
      instagram: "@tolu_cleanenergy",
    },
  },
];

export function getAmbassadorKey(email: string, fullName: string): string {
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail) return cleanEmail;
  return `name:${fullName.trim().toLowerCase()}`;
}

export function getVerificationKey(spnPostId: string, ambassadorKey: string): string {
  return `${spnPostId}::${ambassadorKey}`;
}

export function getHandleForPlatform(
  handles: SocialHandles | undefined,
  platform: SocialPlatform,
): string {
  if (!handles) return "";
  switch (platform) {
    case "X":
      return handles.x?.trim() ?? "";
    case "LinkedIn":
      return handles.linkedin?.trim() ?? "";
    case "Facebook":
      return handles.facebook?.trim() ?? "";
    case "Instagram":
      return handles.instagram?.trim() ?? "";
  }
}

export function detectPlatformFromUrl(rawUrl: string): SocialPlatform | null {
  try {
    const host = new URL(rawUrl.trim()).hostname.toLowerCase();
    if (host.includes("x.com") || host.includes("twitter.com")) return "X";
    if (host.includes("linkedin.com")) return "LinkedIn";
    if (host.includes("facebook.com") || host.includes("fb.com") || host.includes("fb.watch")) {
      return "Facebook";
    }
    if (host.includes("instagram.com")) return "Instagram";
    return null;
  } catch {
    return null;
  }
}

export function deriveVerificationStatus(
  claim: AmbassadorPostClaim | undefined,
  verified: { liked: boolean; commented: boolean; reshared: boolean },
): VerificationStatus {
  const vCount =
    (verified.liked ? 1 : 0) +
    (verified.commented ? 1 : 0) +
    (verified.reshared ? 1 : 0);
  if (vCount === 0) {
    return "disputed";
  }
  if (!claim) {
    return "verified";
  }
  const matchesLiked = !claim.liked || verified.liked;
  const matchesCommented = !claim.commented || verified.commented;
  const matchesReshared = !claim.reshared || verified.reshared;
  return matchesLiked && matchesCommented && matchesReshared
    ? "verified"
    : "partial";
}

export function hasAnyClaim(claim: AmbassadorPostClaim | undefined): boolean {
  if (!claim) return false;
  return Boolean(claim.liked || claim.commented || claim.reshared);
}

export function hasAnyVerified(v: StaffPostVerification | undefined): boolean {
  if (!v) return false;
  return Boolean(v.verifiedLiked || v.verifiedCommented || v.verifiedReshared);
}

export const SAMPLE_SPN_POSTS: SpnCampaignPost[] = [
  {
    id: "SPN-POST-W03-01",
    reportingWeek: "Week 3",
    platform: "X",
    title: "Solar for Rural Health Clinics — Week 3 Thread",
    postUrl: "https://x.com/SolarPowerNG/status/1854901001",
    accountHandle: "@SolarPowerNG",
    postedDate: "2026-11-04",
    createdBy: "SPN Campaign Desk",
    createdAt: "2026-11-04T09:00:00.000Z",
  },
  {
    id: "SPN-POST-W03-02",
    reportingWeek: "Week 3",
    platform: "LinkedIn",
    title: "How Clean Energy Powers Primary Healthcare in Nigeria",
    postUrl: "https://linkedin.com/posts/solarpowernigeria-phc-solar-impact",
    accountHandle: "Solar Power Nigeria",
    postedDate: "2026-11-05",
    createdBy: "SPN Campaign Desk",
    createdAt: "2026-11-05T10:30:00.000Z",
  },
  {
    id: "SPN-POST-W03-03",
    reportingWeek: "Week 3",
    platform: "Instagram",
    title: "Reel: Vaccine Cold Chain Uptime with Solar PV",
    postUrl: "https://instagram.com/reel/SPNHealthColdChain",
    accountHandle: "@solarpowernigeria",
    postedDate: "2026-11-06",
    createdBy: "SPN Campaign Desk",
    createdAt: "2026-11-06T12:15:00.000Z",
  },
  {
    id: "SPN-POST-W03-04",
    reportingWeek: "Week 3",
    platform: "Facebook",
    title: "Community Solar Spotlight: Enugu & Kano Health Posts",
    postUrl: "https://facebook.com/SolarPowerNigeria/posts/901234",
    accountHandle: "Solar Power Nigeria",
    postedDate: "2026-11-07",
    createdBy: "SPN Campaign Desk",
    createdAt: "2026-11-07T14:00:00.000Z",
  },
  {
    id: "SPN-POST-W02-01",
    reportingWeek: "Week 2",
    platform: "X",
    title: "PAYGo Solar Financing Myths vs Facts",
    postUrl: "https://x.com/SolarPowerNG/status/1853802100",
    accountHandle: "@SolarPowerNG",
    postedDate: "2026-10-29",
    createdBy: "SPN Campaign Desk",
    createdAt: "2026-10-29T11:00:00.000Z",
  },
  {
    id: "SPN-POST-W02-02",
    reportingWeek: "Week 2",
    platform: "LinkedIn",
    title: "Unlocking Youth Clean Energy Micro-Loans Across States",
    postUrl: "https://linkedin.com/posts/solarpowernigeria-paygo-financing",
    accountHandle: "Solar Power Nigeria",
    postedDate: "2026-10-31",
    createdBy: "SPN Campaign Desk",
    createdAt: "2026-10-31T09:45:00.000Z",
  },
  {
    id: "SPN-POST-W01-01",
    reportingWeek: "Week 1",
    platform: "Instagram",
    title: "Solar for Schools: Evening Study Access Carousel",
    postUrl: "https://instagram.com/p/SPNSolarSchools01",
    accountHandle: "@solarpowernigeria",
    postedDate: "2026-10-24",
    createdBy: "SPN Campaign Desk",
    createdAt: "2026-10-24T13:20:00.000Z",
  },
  {
    id: "SPN-POST-W01-02",
    reportingWeek: "Week 1",
    platform: "Facebook",
    title: "SDG 7 Youth Advocacy Kickoff Announcement",
    postUrl: "https://facebook.com/SolarPowerNigeria/posts/884120",
    accountHandle: "Solar Power Nigeria",
    postedDate: "2026-10-25",
    createdBy: "SPN Campaign Desk",
    createdAt: "2026-10-25T16:00:00.000Z",
  },
];

export const SAMPLE_VERIFICATIONS: Record<string, StaffPostVerification> = {
  "SPN-POST-W03-01::chidinma.okafor@example.ng": {
    spnPostId: "SPN-POST-W03-01",
    ambassadorKey: "chidinma.okafor@example.ng",
    ambassadorName: "Chidinma Okafor",
    ambassadorEmail: "chidinma.okafor@example.ng",
    reportingWeek: "Week 3",
    verifiedLiked: true,
    verifiedCommented: true,
    verifiedReshared: true,
    status: "verified",
    note: "Verified on X thread from @chidinma_solar.",
    checkedBy: "SPN Campaign Desk",
    checkedAt: "2026-11-09T10:15:00.000Z",
  },
  "SPN-POST-W03-02::chidinma.okafor@example.ng": {
    spnPostId: "SPN-POST-W03-02",
    ambassadorKey: "chidinma.okafor@example.ng",
    ambassadorName: "Chidinma Okafor",
    ambassadorEmail: "chidinma.okafor@example.ng",
    reportingWeek: "Week 3",
    verifiedLiked: true,
    verifiedCommented: true,
    verifiedReshared: false,
    status: "partial",
    note: "Like and comment confirmed; repost not visible on feed.",
    checkedBy: "SPN Campaign Desk",
    checkedAt: "2026-11-09T10:18:00.000Z",
  },
  "SPN-POST-W02-01::ibrahim.danjuma@example.ng": {
    spnPostId: "SPN-POST-W02-01",
    ambassadorKey: "ibrahim.danjuma@example.ng",
    ambassadorName: "Ibrahim Musa Danjuma",
    ambassadorEmail: "ibrahim.danjuma@example.ng",
    reportingWeek: "Week 2",
    verifiedLiked: true,
    verifiedCommented: true,
    verifiedReshared: true,
    status: "verified",
    checkedBy: "SPN Campaign Desk",
    checkedAt: "2026-11-09T10:25:00.000Z",
  },
};

export interface AmbassadorPayoutRow {
  ambassadorKey: string;
  fullName: string;
  email: string;
  stateOfResidence: string;
  handles: SocialHandles;
  claimedPosts: number;
  verifiedPosts: number;
  fullThreePosts: number;
  verifiedLikes: number;
  verifiedComments: number;
  verifiedReshares: number;
  pendingPosts: number;
  payoutAmount: number;
}

export function buildAmbassadorPayoutRows(params: {
  reports: SubmittedReport[];
  spnPosts: SpnCampaignPost[];
  verifications: Record<string, StaffPostVerification>;
  weekFilter: string; // "all" or "Week 1" .. "Week 8"
  ratePerPost: number;
}): AmbassadorPayoutRow[] {
  const { reports, spnPosts, verifications, weekFilter, ratePerPost } = params;

  const relevantPosts =
    weekFilter === "all"
      ? spnPosts
      : spnPosts.filter((p) => p.reportingWeek === weekFilter);
  const relevantPostIds = new Set(relevantPosts.map((p) => p.id));

  const map = new Map<
    string,
    {
      ambassadorKey: string;
      fullName: string;
      email: string;
      stateOfResidence: string;
      handles: SocialHandles;
      claimedByPost: Map<string, AmbassadorPostClaim>;
    }
  >();

  // 1. Collect ambassadors & claims from submitted reports
  for (const r of reports) {
    if (weekFilter !== "all" && r.reportingWeek !== weekFilter) continue;
    const key = getAmbassadorKey(r.email, r.fullName);
    let entry = map.get(key);
    if (!entry) {
      entry = {
        ambassadorKey: key,
        fullName: r.fullName,
        email: r.email,
        stateOfResidence: r.stateOfResidence,
        handles: { ...r.socialHandles },
        claimedByPost: new Map(),
      };
      map.set(key, entry);
    } else {
      entry.handles = {
        x: entry.handles.x || r.socialHandles?.x,
        linkedin: entry.handles.linkedin || r.socialHandles?.linkedin,
        facebook: entry.handles.facebook || r.socialHandles?.facebook,
        instagram: entry.handles.instagram || r.socialHandles?.instagram,
      };
    }

    if (r.spnPostEngagements) {
      for (const [postId, claim] of Object.entries(r.spnPostEngagements)) {
        if (!relevantPostIds.has(postId) || !hasAnyClaim(claim)) continue;
        const prev = entry.claimedByPost.get(postId);
        entry.claimedByPost.set(postId, {
          liked: Boolean(prev?.liked || claim.liked),
          commented: Boolean(prev?.commented || claim.commented),
          reshared: Boolean(prev?.reshared || claim.reshared),
        });
      }
    }
  }

  // 2. Include any ambassador who has direct staff verifications (even if no report submitted for that week)
  for (const ver of Object.values(verifications)) {
    if (!relevantPostIds.has(ver.spnPostId)) continue;
    if (!map.has(ver.ambassadorKey)) {
      map.set(ver.ambassadorKey, {
        ambassadorKey: ver.ambassadorKey,
        fullName: ver.ambassadorName,
        email: ver.ambassadorEmail,
        stateOfResidence: "—",
        handles: {},
        claimedByPost: new Map(),
      });
    }
  }

  const rows: AmbassadorPayoutRow[] = [];

  for (const entry of map.values()) {
    let claimedPosts = 0;
    let verifiedPosts = 0;
    let fullThreePosts = 0;
    let verifiedLikes = 0;
    let verifiedComments = 0;
    let verifiedReshares = 0;
    let pendingPosts = 0;

    for (const post of relevantPosts) {
      const claim = entry.claimedByPost.get(post.id);
      const claimed = hasAnyClaim(claim);
      if (claimed) claimedPosts += 1;

      const verKey = getVerificationKey(post.id, entry.ambassadorKey);
      const ver = verifications[verKey];

      if (ver) {
        if (hasAnyVerified(ver)) {
          verifiedPosts += 1;
          if (ver.verifiedLiked && ver.verifiedCommented && ver.verifiedReshared) {
            fullThreePosts += 1;
          }
          if (ver.verifiedLiked) verifiedLikes += 1;
          if (ver.verifiedCommented) verifiedComments += 1;
          if (ver.verifiedReshared) verifiedReshares += 1;
        }
      } else if (claimed) {
        pendingPosts += 1;
      }
    }

    rows.push({
      ambassadorKey: entry.ambassadorKey,
      fullName: entry.fullName,
      email: entry.email,
      stateOfResidence: entry.stateOfResidence,
      handles: entry.handles,
      claimedPosts,
      verifiedPosts,
      fullThreePosts,
      verifiedLikes,
      verifiedComments,
      verifiedReshares,
      pendingPosts,
      payoutAmount: verifiedPosts * Math.max(0, ratePerPost),
    });
  }

  return rows.sort((a, b) => {
    if (b.verifiedPosts !== a.verifiedPosts) return b.verifiedPosts - a.verifiedPosts;
    if (b.claimedPosts !== a.claimedPosts) return b.claimedPosts - a.claimedPosts;
    return a.fullName.localeCompare(b.fullName);
  });
}
