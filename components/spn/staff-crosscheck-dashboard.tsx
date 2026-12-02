"use client";

import { useEffect, useMemo, useState } from "react";
import {
  RiAddLine,
  RiCheckDoubleLine,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiCoinsLine,
  RiDownload2Line,
  RiExternalLinkLine,
  RiMegaphoneLine,
  RiSearchLine,
  RiUserSearchLine,
} from "@remixicon/react";
import { StatCards, type Stat } from "@/components/application/dashboard/stat-cards";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Divider } from "@/components/base/divider/divider";
import { Input } from "@/components/base/input/input";
import { NumberField } from "@/components/base/number-field/number-field";
import { Select, SelectItem } from "@/components/base/select/select";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import {
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from "@/components/base/tabs/tabs";
import { toast } from "@/components/base/toast/toast";
import { PlatformBadge } from "@/components/spn/platform-badge";
import {
  DEMO_AMBASSADOR_PRESETS,
  SOCIAL_PLATFORMS,
  buildAmbassadorPayoutRows,
  deriveVerificationStatus,
  getAmbassadorKey,
  getHandleForPlatform,
  getVerificationKey,
  hasAnyClaim,
  hasAnyVerified,
  type AmbassadorPostClaim,
  type SocialHandles,
  type SocialPlatform,
  type SpnCampaignPost,
  type StaffPostVerification,
} from "@/lib/campaign-engagement";
import { REPORTING_WEEKS, type SubmittedReport } from "@/lib/report-schema";
import { cx } from "@/utils/cx";

export interface StaffCrosscheckDashboardProps {
  spnPosts: SpnCampaignPost[];
  reports: SubmittedReport[];
  verifications: Record<string, StaffPostVerification>;
  staffName: string;
  initialPostId?: string | null;
  initialWeek?: string | null;
  onUpsertVerification: (verification: StaffPostVerification) => void;
  onGoToPostsManager: () => void;
}

interface CrossCheckCandidate {
  ambassadorKey: string;
  fullName: string;
  email: string;
  stateOfResidence: string;
  handles: SocialHandles;
  claim?: AmbassadorPostClaim;
  verification?: StaffPostVerification;
}

export function StaffCrosscheckDashboard({
  spnPosts,
  reports,
  verifications,
  staffName,
  initialPostId,
  initialWeek,
  onUpsertVerification,
  onGoToPostsManager,
}: StaffCrosscheckDashboardProps) {
  const defaultWeek = useMemo(() => {
    if (initialWeek) return initialWeek;
    if (spnPosts.some((p) => p.reportingWeek === "Week 3")) return "Week 3";
    return spnPosts[0]?.reportingWeek ?? "Week 3";
  }, [initialWeek, spnPosts]);

  const [activeTab, setActiveTab] = useState<"by-post" | "payouts">("by-post");
  const [weekFilter, setWeekFilter] = useState<string>(defaultWeek);
  const [platformFilter, setPlatformFilter] = useState<"all" | SocialPlatform>("all");
  const [selectedPostId, setSelectedPostId] = useState<string>(
    initialPostId ?? "",
  );
  const [ambSearch, setAmbSearch] = useState("");
  const [ratePerPost, setRatePerPost] = useState<number>(500);

  // Quick manual ambassador logging on selected post
  const [manualName, setManualName] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [manualLiked, setManualLiked] = useState(true);
  const [manualCommented, setManualCommented] = useState(false);
  const [manualReshared, setManualReshared] = useState(false);

  useEffect(() => {
    if (initialWeek) setWeekFilter(initialWeek);
    if (initialPostId) {
      setSelectedPostId(initialPostId);
      setActiveTab("by-post");
    }
  }, [initialPostId, initialWeek]);

  const weekPosts = useMemo(() => {
    return spnPosts.filter((p) => {
      if (weekFilter !== "all" && p.reportingWeek !== weekFilter) return false;
      if (platformFilter !== "all" && p.platform !== platformFilter) return false;
      return true;
    });
  }, [spnPosts, weekFilter, platformFilter]);

  const activePost = useMemo(() => {
    return (
      weekPosts.find((p) => p.id === selectedPostId) ?? weekPosts[0] ?? null
    );
  }, [weekPosts, selectedPostId]);

  const postStatsMap = useMemo(() => {
    const map = new Map<string, { claimed: number; verified: number }>();
    for (const post of weekPosts) {
      let claimed = 0;
      for (const r of reports) {
        if (hasAnyClaim(r.spnPostEngagements?.[post.id])) claimed += 1;
      }
      let verified = 0;
      for (const ver of Object.values(verifications)) {
        if (ver.spnPostId === post.id && hasAnyVerified(ver)) verified += 1;
      }
      map.set(post.id, { claimed, verified });
    }
    return map;
  }, [weekPosts, reports, verifications]);

  // Build ambassador candidates for the currently selected SPN post
  const candidatesForPost = useMemo<CrossCheckCandidate[]>(() => {
    if (!activePost) return [];
    const map = new Map<string, CrossCheckCandidate>();

    // 1. Ambassadors from reports matching the post's reporting week (or who claimed this post)
    for (const r of reports) {
      const claim = r.spnPostEngagements?.[activePost.id];
      if (r.reportingWeek !== activePost.reportingWeek && !hasAnyClaim(claim)) {
        continue;
      }
      const key = getAmbassadorKey(r.email, r.fullName);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          ambassadorKey: key,
          fullName: r.fullName,
          email: r.email,
          stateOfResidence: r.stateOfResidence,
          handles: { ...r.socialHandles },
          claim,
        });
      } else if (hasAnyClaim(claim)) {
        existing.claim = {
          liked: Boolean(existing.claim?.liked || claim?.liked),
          commented: Boolean(existing.claim?.commented || claim?.commented),
          reshared: Boolean(existing.claim?.reshared || claim?.reshared),
        };
      }
    }

    // 2. Any direct staff verifications already recorded on this post
    for (const ver of Object.values(verifications)) {
      if (ver.spnPostId !== activePost.id) continue;
      const existing = map.get(ver.ambassadorKey);
      if (existing) {
        existing.verification = ver;
      } else {
        map.set(ver.ambassadorKey, {
          ambassadorKey: ver.ambassadorKey,
          fullName: ver.ambassadorName,
          email: ver.ambassadorEmail,
          stateOfResidence: "—",
          handles: {},
          verification: ver,
        });
      }
    }

    // Attach verification objects for existing candidates
    for (const cand of map.values()) {
      if (!cand.verification) {
        const verKey = getVerificationKey(activePost.id, cand.ambassadorKey);
        cand.verification = verifications[verKey];
      }
    }

    const q = ambSearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter((c) => {
        if (!q) return true;
        const platformHandle = getHandleForPlatform(c.handles, activePost.platform);
        return (
          c.fullName.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.stateOfResidence.toLowerCase().includes(q) ||
          platformHandle.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aClaimed = hasAnyClaim(a.claim) ? 1 : 0;
        const bClaimed = hasAnyClaim(b.claim) ? 1 : 0;
        if (bClaimed !== aClaimed) return bClaimed - aClaimed;
        return a.fullName.localeCompare(b.fullName);
      });
  }, [activePost, reports, verifications, ambSearch]);

  const payoutRows = useMemo(
    () =>
      buildAmbassadorPayoutRows({
        reports,
        spnPosts,
        verifications,
        weekFilter,
        ratePerPost,
      }),
    [reports, spnPosts, verifications, weekFilter, ratePerPost],
  );

  const kpiStats: Stat[] = useMemo(() => {
    const totalClaimed = payoutRows.reduce((s, r) => s + r.claimedPosts, 0);
    const totalVerified = payoutRows.reduce((s, r) => s + r.verifiedPosts, 0);
    const totalPayout = payoutRows.reduce((s, r) => s + r.payoutAmount, 0);
    const pendingTotal = payoutRows.reduce((s, r) => s + r.pendingPosts, 0);

    return [
      {
        icon: RiMegaphoneLine,
        label: weekFilter === "all" ? "All SPN Posts" : `${weekFilter} SPN Posts`,
        value: weekPosts.length.toLocaleString(),
        delta: "X, LinkedIn, FB, IG",
        deltaColor: "neutral",
        tone: "blue",
        caption: "Available to cross-check",
      },
      {
        icon: RiUserSearchLine,
        label: "Claimed Engagements",
        value: totalClaimed.toLocaleString(),
        delta: `${pendingTotal} pending`,
        deltaColor: pendingTotal > 0 ? "neutral" : "lime",
        tone: "purple",
        caption: "Post claims from ambassadors",
      },
      {
        icon: RiCheckboxCircleLine,
        label: "Verified Posts",
        value: totalVerified.toLocaleString(),
        delta:
          totalClaimed > 0
            ? `${Math.round((totalVerified / totalClaimed) * 100)}% verified`
            : "0% verified",
        deltaColor: "lime",
        tone: "emerald",
        caption: "Confirmed by SPN staff",
      },
      {
        icon: RiCoinsLine,
        label: "Estimated Payout",
        value: `₦${totalPayout.toLocaleString()}`,
        delta: `₦${ratePerPost.toLocaleString()} / post`,
        deltaColor: "lime",
        tone: "orange",
        caption: "Based on verified posts",
      },
    ];
  }, [payoutRows, weekFilter, weekPosts.length, ratePerPost]);

  const saveVerification = (
    post: SpnCampaignPost,
    cand: CrossCheckCandidate,
    patch: Partial<{
      verifiedLiked: boolean;
      verifiedCommented: boolean;
      verifiedReshared: boolean;
      note: string;
      forceDisputed: boolean;
    }>,
  ) => {
    const prev = cand.verification;
    const nextLiked = patch.verifiedLiked ?? prev?.verifiedLiked ?? false;
    const nextCommented =
      patch.verifiedCommented ?? prev?.verifiedCommented ?? false;
    const nextReshared =
      patch.verifiedReshared ?? prev?.verifiedReshared ?? false;

    const status = patch.forceDisputed
      ? "disputed"
      : deriveVerificationStatus(cand.claim, {
          liked: nextLiked,
          commented: nextCommented,
          reshared: nextReshared,
        });

    onUpsertVerification({
      spnPostId: post.id,
      ambassadorKey: cand.ambassadorKey,
      ambassadorName: cand.fullName,
      ambassadorEmail: cand.email,
      reportingWeek: post.reportingWeek,
      verifiedLiked: nextLiked,
      verifiedCommented: nextCommented,
      verifiedReshared: nextReshared,
      status,
      note: patch.note !== undefined ? patch.note : prev?.note,
      checkedBy: staffName,
      checkedAt: new Date().toISOString(),
    });
  };

  const handleManualLog = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activePost) return;
    if (!manualName.trim()) {
      toast.error("Enter the ambassador's name to log engagement");
      return;
    }
    const key = getAmbassadorKey(manualEmail, manualName);
    const status = deriveVerificationStatus(undefined, {
      liked: manualLiked,
      commented: manualCommented,
      reshared: manualReshared,
    });

    onUpsertVerification({
      spnPostId: activePost.id,
      ambassadorKey: key,
      ambassadorName: manualName.trim(),
      ambassadorEmail: manualEmail.trim(),
      reportingWeek: activePost.reportingWeek,
      verifiedLiked: manualLiked,
      verifiedCommented: manualCommented,
      verifiedReshared: manualReshared,
      status,
      note: "Logged directly by staff",
      checkedBy: staffName,
      checkedAt: new Date().toISOString(),
    });
    setManualName("");
    setManualEmail("");
    toast.success("Engagement logged and verified", {
      description: `Recorded for ${manualName.trim()} on ${activePost.platform}.`,
    });
  };

  const handleExportPayoutCsv = () => {
    const headers = [
      "Ambassador",
      "Email",
      "State",
      "X Handle",
      "LinkedIn",
      "Facebook",
      "Instagram",
      "Week Filter",
      "Claimed Posts",
      "Verified Posts (Paid)",
      "Full 3/3 Posts",
      "Verified Likes",
      "Verified Comments",
      "Verified Reshares",
      "Pending Review",
      "Rate Per Post (NGN)",
      "Payout Due (NGN)",
    ];
    const escapeCell = (v: unknown) =>
      `"${String(v ?? "").replace(/"/g, '""')}"`;

    const rows = payoutRows.map((row) => [
      row.fullName,
      row.email,
      row.stateOfResidence,
      row.handles.x ?? "",
      row.handles.linkedin ?? "",
      row.handles.facebook ?? "",
      row.handles.instagram ?? "",
      weekFilter === "all" ? "All Weeks" : weekFilter,
      row.claimedPosts,
      row.verifiedPosts,
      row.fullThreePosts,
      row.verifiedLikes,
      row.verifiedComments,
      row.verifiedReshares,
      row.pendingPosts,
      ratePerPost,
      row.payoutAmount,
    ]);

    const csv = [
      headers.map(escapeCell).join(","),
      ...rows.map((r) => r.map(escapeCell).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `spn-payout-crosscheck-${weekFilter.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported payout & cross-check CSV");
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Stats */}
      <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-card sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-title-2-semibold text-text-primary">
              Staff Cross-Check &amp; Payout Verification
            </h1>
            <p className="text-body-regular text-text-secondary">
              Inspect each Solar Power Nigeria post on X, LinkedIn, Facebook, or Instagram, cross-check ambassador handles, and confirm verified engagements for payout.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter by reporting week"
              selectedKey={weekFilter}
              onSelectionChange={(k) => k && setWeekFilter(String(k))}
              className="w-40"
            >
              <SelectItem id="all" textValue="All Weeks">
                All Weeks
              </SelectItem>
              {REPORTING_WEEKS.map((w) => (
                <SelectItem key={w.id} id={w.id} textValue={w.label}>
                  {w.label}
                </SelectItem>
              ))}
            </Select>

            <Button
              type="button"
              variant="secondary"
              leadingIcon={RiDownload2Line}
              onClick={handleExportPayoutCsv}
              disabled={payoutRows.length === 0}
            >
              Export Payout CSV
            </Button>
          </div>
        </div>

        <StatCards variant="footer" stats={kpiStats} />
      </section>

      {/* Main Cross-Check Tabs */}
      <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-card sm:p-7">
        <Tabs
          selectedKey={activeTab}
          onSelectionChange={(k) => setActiveTab(String(k) as "by-post" | "payouts")}
        >
          <TabList aria-label="Cross-check views">
            <Tab id="by-post" icon={RiMegaphoneLine}>
              Cross-Check by SPN Post
            </Tab>
            <Tab id="payouts" icon={RiCoinsLine}>
              Ambassador Payout Summary ({payoutRows.length})
            </Tab>
          </TabList>

          {/* TAB 1: POST-BY-POST CROSS CHECK */}
          <TabPanel id="by-post">
            <div className="flex flex-col gap-5 pt-2">
              {/* Platform filter */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    size="xs"
                    variant={platformFilter === "all" ? "primary" : "secondary"}
                    onClick={() => setPlatformFilter("all")}
                  >
                    All Platforms ({weekPosts.length})
                  </Button>
                  {SOCIAL_PLATFORMS.map((p) => (
                    <Button
                      key={p.id}
                      type="button"
                      size="xs"
                      variant={platformFilter === p.id ? "primary" : "secondary"}
                      onClick={() => setPlatformFilter(p.id)}
                    >
                      {p.shortLabel}
                    </Button>
                  ))}
                </div>

                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  leadingIcon={RiAddLine}
                  onClick={onGoToPostsManager}
                >
                  Add More SPN Posts
                </Button>
              </div>

              {weekPosts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-separator-border bg-background-secondary-default p-8 text-center">
                  <p className="text-body-medium text-text-primary">
                    No Solar Power Nigeria posts found for {weekFilter === "all" ? "any week" : weekFilter}
                  </p>
                  <p className="mt-1 text-body-regular text-text-secondary">
                    Add SPN posts in the SPN Posts tab first so ambassadors can check them off and staff can verify them here.
                  </p>
                  <div className="mt-4 flex justify-center">
                    <Button
                      type="button"
                      variant="primary"
                      leadingIcon={RiAddLine}
                      onClick={onGoToPostsManager}
                    >
                      Go to SPN Posts Manager
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Left: SPN Posts List */}
                  <div className="flex flex-col gap-2.5 lg:col-span-4">
                    <span className="text-caption-1-semibold text-text-secondary">
                      Select SPN Post to Cross-Check ({weekPosts.length})
                    </span>
                    <div className="flex flex-col gap-2">
                      {weekPosts.map((post) => {
                        const isSelected = activePost?.id === post.id;
                        const counts = postStatsMap.get(post.id) ?? {
                          claimed: 0,
                          verified: 0,
                        };
                        return (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() => setSelectedPostId(post.id)}
                            className={cx(
                              "flex flex-col gap-1.5 rounded-2xl border p-3.5 text-start transition-colors duration-150",
                              "outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                              isSelected
                                ? "border-accent-500 bg-accent-50/60 dark:border-accent-500 dark:bg-accent-950/40"
                                : "border-separator-border bg-background-secondary-default hover:bg-background-secondary-hover",
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <PlatformBadge platform={post.platform} compact />
                              <span className="text-caption-1-medium text-text-tertiary">
                                {post.reportingWeek}
                              </span>
                            </div>
                            <span className="line-clamp-2 text-body-medium text-text-primary">
                              {post.title}
                            </span>
                            <div className="flex items-center justify-between text-caption-1-regular text-text-secondary tabular-nums">
                              <span>{counts.claimed} claimed</span>
                              <span className="text-status-lime-text">
                                {counts.verified} verified
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: Selected Post Cross-Check Workspace */}
                  {activePost ? (
                    <div className="flex flex-col gap-4 lg:col-span-8">
                      {/* Active Post Banner */}
                      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <PlatformBadge platform={activePost.platform} />
                            <Chip variant="caption" color="soft">
                              {activePost.reportingWeek}
                            </Chip>
                            <span className="text-caption-1-medium text-text-tertiary">
                              {activePost.accountHandle} · {activePost.postedDate}
                            </span>
                          </div>
                          <h3 className="text-headline-semibold text-text-primary">
                            {activePost.title}
                          </h3>
                        </div>

                        <a
                          href={activePost.postUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent-500 px-3 py-2 text-body-2-semibold text-text-white hover:bg-accent-600"
                        >
                          <span>Open Live Post</span>
                          <RiExternalLinkLine className="size-4" aria-hidden />
                        </a>
                      </div>

                      {/* Search & Manual Ambassador Log */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <Input
                          aria-label="Filter ambassadors"
                          placeholder="Search ambassador name or handle..."
                          leadingIcon={RiSearchLine}
                          size="small"
                          value={ambSearch}
                          onChange={setAmbSearch}
                          className="sm:max-w-xs"
                        />
                        <span className="text-caption-1-medium text-text-tertiary tabular-nums">
                          {candidatesForPost.length} ambassador
                          {candidatesForPost.length === 1 ? "" : "s"} in view
                        </span>
                      </div>

                      {/* Ambassador Rows for Selected Post */}
                      {candidatesForPost.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-separator-border bg-background-secondary-default p-6 text-center">
                          <p className="text-body-medium text-text-primary">
                            No ambassador submissions or logs for {activePost.reportingWeek} yet
                          </p>
                          <p className="mt-1 text-body-2-regular text-text-secondary">
                            Use the manual logger below to record an ambassador&apos;s engagement directly on this post.
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3">
                          {candidatesForPost.map((cand) => {
                            const handleOnPlatform = getHandleForPlatform(
                              cand.handles,
                              activePost.platform,
                            );
                            const v = cand.verification;
                            const status = v?.status ?? (hasAnyClaim(cand.claim) ? "pending" : "pending");
                            const statusColor =
                              status === "verified"
                                ? "lime"
                                : status === "partial"
                                  ? "yellow"
                                  : status === "disputed"
                                    ? "rose"
                                    : "neutral";

                            return (
                              <div
                                key={cand.ambassadorKey}
                                className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="flex flex-col gap-0.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-body-medium text-text-primary">
                                        {cand.fullName}
                                      </span>
                                      <span className="text-caption-1-regular text-text-tertiary">
                                        {cand.stateOfResidence}
                                      </span>
                                      <Chip variant="caption" color={statusColor}>
                                        {status === "verified"
                                          ? "Verified"
                                          : status === "partial"
                                            ? "Partial"
                                            : status === "disputed"
                                              ? "Not Found"
                                              : "Pending Review"}
                                      </Chip>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-caption-1-regular text-text-secondary">
                                      <span>{cand.email}</span>
                                      <span>·</span>
                                      <span>
                                        {activePost.platform} handle:{" "}
                                        <strong className="text-text-primary">
                                          {handleOnPlatform || "Not provided"}
                                        </strong>
                                      </span>
                                    </div>
                                  </div>

                                  {/* Quick Verification Buttons */}
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {hasAnyClaim(cand.claim) ? (
                                      <Button
                                        type="button"
                                        size="xs"
                                        variant="secondary"
                                        leadingIcon={RiCheckboxCircleLine}
                                        onClick={() =>
                                          saveVerification(activePost, cand, {
                                            verifiedLiked: Boolean(cand.claim?.liked),
                                            verifiedCommented: Boolean(
                                              cand.claim?.commented,
                                            ),
                                            verifiedReshared: Boolean(
                                              cand.claim?.reshared,
                                            ),
                                          })
                                        }
                                      >
                                        Verify Claimed
                                      </Button>
                                    ) : null}
                                    <Button
                                      type="button"
                                      size="xs"
                                      variant="primary"
                                      leadingIcon={RiCheckDoubleLine}
                                      onClick={() =>
                                        saveVerification(activePost, cand, {
                                          verifiedLiked: true,
                                          verifiedCommented: true,
                                          verifiedReshared: true,
                                        })
                                      }
                                    >
                                      Verify All 3
                                    </Button>
                                    <Button
                                      type="button"
                                      size="xs"
                                      variant="ghost"
                                      leadingIcon={RiCloseCircleLine}
                                      onClick={() =>
                                        saveVerification(activePost, cand, {
                                          verifiedLiked: false,
                                          verifiedCommented: false,
                                          verifiedReshared: false,
                                          forceDisputed: true,
                                        })
                                      }
                                    >
                                      Not Found
                                    </Button>
                                  </div>
                                </div>

                                {/* Claimed vs Staff Verified Grid */}
                                <div className="grid grid-cols-1 gap-3 rounded-xl bg-background-secondary-default p-3 sm:grid-cols-2">
                                  <div className="flex flex-col gap-1.5">
                                    <span className="text-caption-2-semibold text-text-tertiary">
                                      AMBASSADOR CLAIMED
                                    </span>
                                    {hasAnyClaim(cand.claim) ? (
                                      <div className="flex flex-wrap gap-1.5">
                                        <Chip
                                          variant="caption"
                                          color={cand.claim?.liked ? "blue" : "neutral"}
                                        >
                                          Liked: {cand.claim?.liked ? "Yes" : "No"}
                                        </Chip>
                                        <Chip
                                          variant="caption"
                                          color={cand.claim?.commented ? "blue" : "neutral"}
                                        >
                                          Commented: {cand.claim?.commented ? "Yes" : "No"}
                                        </Chip>
                                        <Chip
                                          variant="caption"
                                          color={cand.claim?.reshared ? "blue" : "neutral"}
                                        >
                                          Reshared: {cand.claim?.reshared ? "Yes" : "No"}
                                        </Chip>
                                      </div>
                                    ) : (
                                      <span className="text-caption-1-regular text-text-tertiary">
                                        Not checked by ambassador on report
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex flex-col gap-1.5">
                                    <span className="text-caption-2-semibold text-text-tertiary">
                                      STAFF VERIFIED (COUNTS FOR PAYOUT)
                                    </span>
                                    <div className="flex flex-wrap items-center gap-4">
                                      <Checkbox
                                        size="sm"
                                        isSelected={v?.verifiedLiked ?? false}
                                        onChange={(checked) =>
                                          saveVerification(activePost, cand, {
                                            verifiedLiked: checked,
                                          })
                                        }
                                      >
                                        Liked
                                      </Checkbox>
                                      <Checkbox
                                        size="sm"
                                        isSelected={v?.verifiedCommented ?? false}
                                        onChange={(checked) =>
                                          saveVerification(activePost, cand, {
                                            verifiedCommented: checked,
                                          })
                                        }
                                      >
                                        Commented
                                      </Checkbox>
                                      <Checkbox
                                        size="sm"
                                        isSelected={v?.verifiedReshared ?? false}
                                        onChange={(checked) =>
                                          saveVerification(activePost, cand, {
                                            verifiedReshared: checked,
                                          })
                                        }
                                      >
                                        Reshared
                                      </Checkbox>
                                    </div>
                                  </div>
                                </div>

                                <Input
                                  aria-label={`Verification note for ${cand.fullName}`}
                                  placeholder="Optional staff note (e.g. 'Comment verified, reshare missing')..."
                                  size="small"
                                  value={v?.note ?? ""}
                                  onChange={(noteVal) =>
                                    saveVerification(activePost, cand, {
                                      note: noteVal,
                                    })
                                  }
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <Divider />

                      {/* Manual Staff Log Form for Selected Post */}
                      <form
                        onSubmit={handleManualLog}
                        className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-body-medium text-text-primary">
                              Log Ambassador Engagement Manually on This Post
                            </span>
                            <span className="text-caption-1-regular text-text-secondary">
                              Found an ambassador who engaged on {activePost.platform} before submitting their weekly report? Record it here.
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {DEMO_AMBASSADOR_PRESETS.map((p) => (
                              <Button
                                key={p.email}
                                type="button"
                                variant="ghost"
                                size="xs"
                                onClick={() => {
                                  setManualName(p.fullName);
                                  setManualEmail(p.email);
                                }}
                              >
                                {p.fullName.split(" ")[0]}
                              </Button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Input
                            label="Ambassador Name"
                            placeholder="Full name"
                            size="small"
                            value={manualName}
                            onChange={setManualName}
                          />
                          <Input
                            label="Ambassador Email"
                            type="email"
                            placeholder="ambassador@example.ng"
                            size="small"
                            value={manualEmail}
                            onChange={setManualEmail}
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-4">
                            <Checkbox
                              size="sm"
                              isSelected={manualLiked}
                              onChange={setManualLiked}
                            >
                              Liked
                            </Checkbox>
                            <Checkbox
                              size="sm"
                              isSelected={manualCommented}
                              onChange={setManualCommented}
                            >
                              Commented
                            </Checkbox>
                            <Checkbox
                              size="sm"
                              isSelected={manualReshared}
                              onChange={setManualReshared}
                            >
                              Reshared
                            </Checkbox>
                          </div>

                          <Button
                            type="submit"
                            size="small"
                            variant="primary"
                            leadingIcon={RiAddLine}
                          >
                            Save Verified Record
                          </Button>
                        </div>
                      </form>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </TabPanel>

          {/* TAB 2: AMBASSADOR PAYOUT SUMMARY */}
          <TabPanel id="payouts">
            <div className="flex flex-col gap-4 pt-2">
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-body-medium text-text-primary">
                    Payout Calculator (Paid Per Verified SPN Post)
                  </span>
                  <span className="text-body-2-regular text-text-secondary">
                    Counts every SPN post where staff verified at least one engagement action (Like, Comment, or Reshare).
                  </span>
                </div>
                <div className="w-48">
                  <NumberField
                    label="Rate per Verified Post (₦)"
                    minValue={0}
                    value={ratePerPost}
                    onChange={(v) => setRatePerPost(Number.isNaN(v) ? 0 : v)}
                  />
                </div>
              </div>

              <Table aria-label="Ambassador payout summary">
                <TableHeader>
                  <TableColumn isRowHeader>Ambassador</TableColumn>
                  <TableColumn>Handles</TableColumn>
                  <TableColumn>Claimed</TableColumn>
                  <TableColumn>Verified Posts</TableColumn>
                  <TableColumn>L / C / R Verified</TableColumn>
                  <TableColumn>Pending</TableColumn>
                  <TableColumn>Payout Due</TableColumn>
                </TableHeader>
                <TableBody
                  renderEmptyState={() => (
                    <div className="py-10 text-center text-body-regular text-text-secondary">
                      No ambassador engagement records for {weekFilter === "all" ? "this campaign" : weekFilter} yet.
                    </div>
                  )}
                >
                  {payoutRows.map((row) => (
                    <TableRow key={row.ambassadorKey}>
                      <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-body-medium text-text-primary">
                            {row.fullName}
                          </span>
                          <span className="text-caption-1-regular text-text-tertiary">
                            {row.stateOfResidence} · {row.email || "No email"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-0.5 text-caption-1-regular text-text-secondary">
                          <span>X: {row.handles.x || "—"}</span>
                          <span>IG: {row.handles.instagram || "—"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {row.claimedPosts}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        <div className="flex items-center gap-1.5">
                          <Chip
                            variant="caption"
                            color={row.verifiedPosts > 0 ? "lime" : "neutral"}
                          >
                            {row.verifiedPosts} paid
                          </Chip>
                          {row.fullThreePosts > 0 ? (
                            <span className="text-caption-1-regular text-text-tertiary">
                              ({row.fullThreePosts} full 3/3)
                            </span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {row.verifiedLikes} / {row.verifiedComments} /{" "}
                        {row.verifiedReshares}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {row.pendingPosts > 0 ? (
                          <Chip variant="caption" color="yellow">
                            {row.pendingPosts}
                          </Chip>
                        ) : (
                          "0"
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-body-medium text-text-primary tabular-nums">
                        ₦{row.payoutAmount.toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabPanel>
        </Tabs>
      </section>
    </div>
  );
}
