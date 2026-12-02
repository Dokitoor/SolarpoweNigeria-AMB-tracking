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
      staffId?: string;
      fullName: string;
      email: string;
      title: string;
      loggedInAt: string;
    };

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
