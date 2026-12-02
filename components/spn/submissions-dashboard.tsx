"use client";

import { useMemo, useState } from "react";
import {
  RiAddLine,
  RiBarChart2Line,
  RiDownload2Line,
  RiExternalLinkLine,
  RiEyeLine,
  RiFileExcel2Line,
  RiFileList3Line,
  RiHeart3Line,
  RiMegaphoneLine,
  RiSearchLine,
  RiShareForwardLine,
} from "@remixicon/react";
import { StatCards, type Stat } from "@/components/application/dashboard/stat-cards";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Divider } from "@/components/base/divider/divider";
import { Input } from "@/components/base/input/input";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { Select, SelectItem } from "@/components/base/select/select";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import { toast } from "@/components/base/toast/toast";
import { SpreadsheetImportModal } from "@/components/spn/spreadsheet-import-modal";
import { PlatformBadge } from "@/components/spn/platform-badge";
import {
  getAmbassadorKey,
  getVerificationKey,
  hasAnyClaim,
  type SpnCampaignPost,
  type StaffPostVerification,
} from "@/lib/campaign-engagement";
import {
  MAIN_THEMES,
  REPORTING_WEEKS,
  type SubmittedReport,
} from "@/lib/report-schema";

export interface SubmissionsDashboardProps {
  reports: SubmittedReport[];
  spnPosts?: SpnCampaignPost[];
  verifications?: Record<string, StaffPostVerification>;
  viewerRole?: "ambassador" | "staff";
  onCreateNew: () => void;
  onImportReports: (
    imported: SubmittedReport[],
    mode: "append" | "replace-samples",
  ) => void;
}

function splitLinks(raw: string): string[] {
  return raw
    .split(/[\s,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function PlatformLinksDisplay({ label, value }: { label: string; value: string }) {
  const isNA = /^n\/a$/i.test(value.trim());
  const tokens = splitLinks(value);

  return (
    <div className="flex flex-col gap-1 rounded-2lg border border-separator-border bg-background-secondary-default p-3">
      <span className="text-caption-1-semibold text-text-secondary">{label}</span>
      {isNA || tokens.length === 0 ? (
        <span className="text-body-regular text-text-tertiary">N/A</span>
      ) : (
        <div className="flex flex-col gap-1">
          {tokens.map((url, idx) => (
            <a
              key={`${label}-${idx}`}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 break-all text-body-2-medium text-accent-600 hover:underline"
            >
              <span>{url}</span>
              <RiExternalLinkLine className="size-3.5 shrink-0" aria-hidden />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function SubmissionsDashboard({
  reports,
  spnPosts = [],
  verifications = {},
  viewerRole = "staff",
  onCreateNew,
  onImportReports,
}: SubmissionsDashboardProps) {
  const [search, setSearch] = useState("");
  const [themeFilter, setThemeFilter] = useState<string>("all");
  const [weekFilter, setWeekFilter] = useState<string>("all");
  const [selectedReport, setSelectedReport] = useState<SubmittedReport | null>(
    null,
  );
  const [importOpen, setImportOpen] = useState(false);

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (weekFilter !== "all" && r.reportingWeek !== weekFilter) return false;
      if (themeFilter !== "all" && r.mainTheme !== themeFilter) return false;
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.stateOfResidence.toLowerCase().includes(q) ||
        r.reportingWeek.toLowerCase().includes(q) ||
        r.mainTheme.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.stakeholderHandles.toLowerCase().includes(q)
      );
    });
  }, [reports, search, themeFilter, weekFilter]);

  const stats: Stat[] = useMemo(() => {
    const totalPosts = reports.reduce((sum, r) => sum + (r.totalPosts ?? 0), 0);
    const totalViews = reports.reduce((sum, r) => sum + (r.totalViews ?? 0), 0);
    const totalEngagements = reports.reduce(
      (sum, r) =>
        sum +
        (r.totalLikes ?? 0) +
        (r.totalComments ?? 0) +
        (r.totalReposts ?? 0),
      0,
    );
    const userSubmittedCount = reports.filter((r) => !r.isSample).length;

    return [
      {
        icon: RiFileList3Line,
        label: "Reports Logged",
        value: reports.length.toLocaleString(),
        delta: `${userSubmittedCount} submitted`,
        deltaColor: userSubmittedCount > 0 ? "lime" : "neutral",
        tone: "emerald",
        caption: "Across reporting weeks",
        hint: "Weekly accountability reports submitted by ambassadors or imported from spreadsheets.",
      },
      {
        icon: RiMegaphoneLine,
        label: "Total Posts Published",
        value: totalPosts.toLocaleString(),
        delta: "All platforms",
        deltaColor: "neutral",
        tone: "blue",
        caption: "X, IG, LinkedIn, TikTok, FB",
      },
      {
        icon: RiEyeLine,
        label: "Views & Impressions",
        value: totalViews.toLocaleString(),
        delta: "Verified reach",
        deltaColor: "lime",
        tone: "purple",
        caption: "Aggregate campaign reach",
      },
      {
        icon: RiHeart3Line,
        label: "Total Engagements",
        value: totalEngagements.toLocaleString(),
        delta:
          totalViews > 0
            ? `${((totalEngagements / totalViews) * 100).toFixed(1)}% ER`
            : "0.0% ER",
        deltaColor: "lime",
        tone: "orange",
        caption: "Likes + comments + reposts",
      },
    ];
  }, [reports]);

  const handleExportCsv = () => {
    const headers = [
      "Reference ID",
      "Full Name",
      "Email",
      "WhatsApp",
      "State",
      "Reporting Week",
      "Submission Date",
      "Content Types",
      "Main Theme",
      "Total Posts",
      "Likes",
      "Comments",
      "Reposts",
      "Views",
      "Best Post Link",
      "X Links",
      "Instagram Links",
      "LinkedIn Links",
      "TikTok Links",
      "Facebook Links",
      "Stakeholders",
      "Handles",
      "Hashtags",
      "Tag Verification Links",
      "Challenges",
      "Support Needed",
      "Next Week Plan",
    ];
    const escapeCell = (v: unknown) =>
      `"${String(v ?? "").replace(/"/g, '""').replace(/\n/g, " | ")}"`;

    const rows = filteredReports.map((r) => [
      r.id,
      r.fullName,
      r.email,
      r.whatsappPhone,
      r.stateOfResidence,
      r.reportingWeek,
      r.submissionDate,
      r.contentTypes.join("; "),
      r.mainTheme === "Other" && r.otherTheme ? `Other: ${r.otherTheme}` : r.mainTheme,
      r.totalPosts ?? 0,
      r.totalLikes ?? 0,
      r.totalComments ?? 0,
      r.totalReposts ?? 0,
      r.totalViews ?? 0,
      r.bestPerformingPostLink,
      r.xLinks,
      r.instagramLinks,
      r.linkedinLinks,
      r.tiktokLinks,
      r.facebookLinks,
      r.stakeholdersTagged.join("; "),
      r.stakeholderHandles,
      r.hashtagsUsed.join(" "),
      r.stakeholderTagLinks,
      r.challenges,
      r.supportNeeded,
      r.nextWeekPlan,
    ]);

    const csv = [
      headers.map(escapeCell).join(","),
      ...rows.map((row) => row.map(escapeCell).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `spn-ambassador-reports-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported reports to CSV");
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Stats */}
      <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-card sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-title-2-semibold text-text-primary">
              {viewerRole === "ambassador"
                ? "My Weekly Submissions & Engagement Status"
                : "Ambassador Impact & Submissions Log"}
            </h1>
            <p className="text-body-regular text-text-secondary">
              {viewerRole === "ambassador"
                ? "Track your submitted weekly reports and see staff verification status on Solar Power Nigeria campaign posts."
                : "Review submitted weekly accountability reports, verify social post links, and export impact summaries."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {viewerRole === "staff" ? (
              <Button
                type="button"
                variant="secondary"
                leadingIcon={RiFileExcel2Line}
                onClick={() => setImportOpen(true)}
              >
                Import Google Sheet / Excel
              </Button>
            ) : null}
            <Button
              type="button"
              variant="secondary"
              leadingIcon={RiDownload2Line}
              onClick={handleExportCsv}
              disabled={filteredReports.length === 0}
            >
              Export CSV
            </Button>
            <Button
              type="button"
              variant="primary"
              leadingIcon={RiAddLine}
              onClick={onCreateNew}
            >
              New Weekly Report
            </Button>
          </div>
        </div>

        <StatCards variant="footer" stats={stats} />
      </section>

      {/* Filter + Table */}
      <section className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-card">
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <Input
              aria-label="Search reports"
              placeholder="Search by ambassador, state, or reference ID..."
              leadingIcon={RiSearchLine}
              value={search}
              onChange={setSearch}
              className="sm:max-w-xs"
            />
            <Select
              aria-label="Filter by theme"
              selectedKey={themeFilter}
              onSelectionChange={(key) =>
                setThemeFilter(key ? String(key) : "all")
              }
              className="sm:w-64"
            >
              <SelectItem id="all" textValue="All Themes">
                All Themes
              </SelectItem>
              {MAIN_THEMES.map((t) => (
                <SelectItem key={t.id} id={t.id} textValue={t.label}>
                  {t.label}
                </SelectItem>
              ))}
            </Select>
            <Select
              aria-label="Filter by reporting week"
              selectedKey={weekFilter}
              onSelectionChange={(key) =>
                setWeekFilter(key ? String(key) : "all")
              }
              className="sm:w-44"
            >
              <SelectItem id="all" textValue="All Weeks (1–8)">
                All Weeks (1–8)
              </SelectItem>
              {REPORTING_WEEKS.map((w) => (
                <SelectItem key={w.id} id={w.id} textValue={w.label}>
                  {w.label}
                </SelectItem>
              ))}
            </Select>
          </div>
          <span className="text-body-2-medium text-text-tertiary tabular-nums">
            Showing {filteredReports.length} of {reports.length}
          </span>
        </div>

        <Table aria-label="Submitted ambassador reports">
          <TableHeader>
            <TableColumn isRowHeader>Ambassador</TableColumn>
            <TableColumn>State</TableColumn>
            <TableColumn>Week</TableColumn>
            <TableColumn>Main Theme</TableColumn>
            <TableColumn>Posts</TableColumn>
            <TableColumn>Views</TableColumn>
            <TableColumn>Engagements</TableColumn>
            <TableColumn>Action</TableColumn>
          </TableHeader>
          <TableBody
            renderEmptyState={() => (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                <RiBarChart2Line
                  className="size-8 text-foreground-icon-tertiary"
                  aria-hidden
                />
                <p className="text-body-medium text-text-primary">
                  No matching reports found
                </p>
                <p className="text-body-regular text-text-secondary">
                  Adjust your search filter or submit a new weekly report.
                </p>
              </div>
            )}
          >
            {filteredReports.map((report) => {
              const engagements =
                (report.totalLikes ?? 0) +
                (report.totalComments ?? 0) +
                (report.totalReposts ?? 0);
              const weekShort = report.reportingWeek.replace("2026-", "");
              return (
                <TableRow
                  key={report.id}
                  onAction={() => setSelectedReport(report)}
                  className="cursor-pointer hover:bg-background-primary-hover"
                >
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-body-medium text-text-primary">
                          {report.fullName}
                        </span>
                        <Chip
                          variant="caption"
                          color={
                            report.isSample
                              ? "neutral"
                              : report.source === "spreadsheet"
                                ? "blue"
                                : "lime"
                          }
                        >
                          {report.isSample
                            ? "Sample"
                            : report.source === "spreadsheet"
                              ? "Google Form"
                              : "Submitted"}
                        </Chip>
                      </div>
                      <span className="font-mono text-caption-1-regular text-text-tertiary">
                        {report.id}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>{report.stateOfResidence}</TableCell>
                  <TableCell>
                    <Chip variant="caption" color="soft">
                      {weekShort}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <span className="text-body-regular text-text-secondary">
                      {report.mainTheme === "Other" && report.otherTheme
                        ? report.otherTheme
                        : report.mainTheme}
                    </span>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {(report.totalPosts ?? 0).toLocaleString()}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {(report.totalViews ?? 0).toLocaleString()}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {engagements.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      variant="secondary"
                      size="xs"
                      onClick={() => setSelectedReport(report)}
                    >
                      Inspect
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>

      {/* SPREADSHEET / GOOGLE SHEETS IMPORT MODAL */}
      <SpreadsheetImportModal
        isOpen={importOpen}
        onOpenChange={setImportOpen}
        onImportReports={onImportReports}
      />

      {/* DETAIL MODAL */}
      <Modal
        isOpen={selectedReport !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedReport(null);
        }}
        size="xl"
      >
        {({ close }) =>
          selectedReport ? (
            <>
              <ModalHeader
                title={`${selectedReport.fullName} — ${selectedReport.id}`}
                description={`${selectedReport.stateOfResidence} · ${
                  REPORTING_WEEKS.find((w) => w.id === selectedReport.reportingWeek)
                    ?.label ?? selectedReport.reportingWeek
                } · Submitted ${selectedReport.submissionDate}`}
              />
              <ModalBody>
                <div className="flex flex-col gap-5 py-1">
                  {/* Contact & Metrics */}
                  <div className="grid grid-cols-2 gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4 sm:grid-cols-5">
                    <div>
                      <p className="text-caption-1-medium text-text-tertiary">Posts</p>
                      <p className="text-headline-semibold text-text-primary tabular-nums">
                        {(selectedReport.totalPosts ?? 0).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-caption-1-medium text-text-tertiary">Likes</p>
                      <p className="text-headline-semibold text-text-primary tabular-nums">
                        {(selectedReport.totalLikes ?? 0).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-caption-1-medium text-text-tertiary">Comments</p>
                      <p className="text-headline-semibold text-text-primary tabular-nums">
                        {(selectedReport.totalComments ?? 0).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-caption-1-medium text-text-tertiary">Reposts</p>
                      <p className="text-headline-semibold text-text-primary tabular-nums">
                        {(selectedReport.totalReposts ?? 0).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-caption-1-medium text-text-tertiary">Views</p>
                      <p className="text-headline-semibold text-text-primary tabular-nums">
                        {(selectedReport.totalViews ?? 0).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Content & Theme */}
                  <div className="flex flex-col gap-2">
                    <span className="text-body-medium text-text-primary">
                      Content Formats & Theme
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <Chip variant="bold" color="lime">
                        {selectedReport.mainTheme === "Other" &&
                        selectedReport.otherTheme
                          ? `Other: ${selectedReport.otherTheme}`
                          : selectedReport.mainTheme}
                      </Chip>
                      {selectedReport.contentTypes.map((ct) => (
                        <Chip key={ct} variant="subtle" color="neutral">
                          {ct}
                        </Chip>
                      ))}
                    </div>
                    <a
                      href={selectedReport.bestPerformingPostLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex w-fit items-center gap-1.5 text-body-2-medium text-accent-600 hover:underline"
                    >
                      <RiShareForwardLine className="size-4" aria-hidden />
                      <span>Best Performing Post: {selectedReport.bestPerformingPostLink}</span>
                      <RiExternalLinkLine className="size-3.5" aria-hidden />
                    </a>
                  </div>

                  <Divider />

                  {/* Uploaded Analytics Screenshots (if any) */}
                  {selectedReport.screenshots &&
                  selectedReport.screenshots.length > 0 ? (
                    <>
                      <div className="flex flex-col gap-2">
                        <span className="text-body-medium text-text-primary">
                          Analytics Proof Screenshots ({selectedReport.screenshots.length})
                        </span>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {selectedReport.screenshots.map((shot) => (
                            <div
                              key={shot.id}
                              className="flex flex-col gap-2 rounded-2xl border border-separator-border bg-background-secondary-default p-3"
                            >
                              <img
                                src={shot.previewDataUrl}
                                alt={shot.fileName}
                                className="h-36 w-full rounded-xl object-cover"
                              />
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="truncate text-caption-1-semibold text-text-primary">
                                  {shot.fileName}
                                </span>
                                {shot.platformGuess ? (
                                  <Chip variant="caption" color="purple">
                                    {shot.platformGuess}
                                  </Chip>
                                ) : null}
                              </div>
                              <div className="flex flex-wrap gap-1.5 text-caption-1-regular text-text-secondary tabular-nums">
                                <span>Views: {(shot.extractedViews ?? 0).toLocaleString()}</span>
                                <span>·</span>
                                <span>Likes: {(shot.extractedLikes ?? 0).toLocaleString()}</span>
                                <span>·</span>
                                <span>Comments: {(shot.extractedComments ?? 0).toLocaleString()}</span>
                                <span>·</span>
                                <span>Reposts: {(shot.extractedReposts ?? 0).toLocaleString()}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      <Divider />
                    </>
                  ) : null}

                  {/* SPN Official Posts Engagement Claims & Verification */}
                  {selectedReport.spnPostEngagements &&
                  Object.values(selectedReport.spnPostEngagements).some((c) =>
                    hasAnyClaim(c),
                  ) ? (
                    <>
                      <div className="flex flex-col gap-2.5">
                        <span className="text-body-medium text-text-primary">
                          Solar Power Nigeria Posts Engaged (Claimed vs Staff Verified)
                        </span>
                        <div className="flex flex-col gap-2">
                          {Object.entries(selectedReport.spnPostEngagements)
                            .filter(([, claim]) => hasAnyClaim(claim))
                            .map(([postId, claim]) => {
                              const post = spnPosts.find((p) => p.id === postId);
                              const ambKey = getAmbassadorKey(
                                selectedReport.email,
                                selectedReport.fullName,
                              );
                              const ver =
                                verifications[getVerificationKey(postId, ambKey)];
                              const statusColor =
                                ver?.status === "verified"
                                  ? "lime"
                                  : ver?.status === "partial"
                                    ? "yellow"
                                    : ver?.status === "disputed"
                                      ? "rose"
                                      : "neutral";

                              return (
                                <div
                                  key={postId}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-2lg border border-separator-border bg-background-secondary-default p-3"
                                >
                                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      {post ? (
                                        <PlatformBadge platform={post.platform} compact />
                                      ) : null}
                                      <span className="text-body-2-medium text-text-primary">
                                        {post?.title ?? postId}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5 text-caption-1-regular text-text-secondary">
                                      <span>
                                        Claimed:{" "}
                                        {[
                                          claim.liked ? "Liked" : null,
                                          claim.commented ? "Commented" : null,
                                          claim.reshared ? "Reshared" : null,
                                        ]
                                          .filter(Boolean)
                                          .join(", ")}
                                      </span>
                                      {ver?.note ? <span>· Note: {ver.note}</span> : null}
                                    </div>
                                  </div>

                                  <Chip variant="caption" color={statusColor}>
                                    {ver?.status === "verified"
                                      ? "Verified"
                                      : ver?.status === "partial"
                                        ? "Partial"
                                        : ver?.status === "disputed"
                                          ? "Not Found"
                                          : "Pending Review"}
                                  </Chip>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                      <Divider />
                    </>
                  ) : null}

                  {/* Compulsory Post Links */}
                  <div className="flex flex-col gap-2">
                    <span className="text-body-medium text-text-primary">
                      Verified Post Links
                    </span>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <PlatformLinksDisplay label="X (Twitter)" value={selectedReport.xLinks} />
                      <PlatformLinksDisplay label="Instagram" value={selectedReport.instagramLinks} />
                      <PlatformLinksDisplay label="LinkedIn" value={selectedReport.linkedinLinks} />
                      <PlatformLinksDisplay label="TikTok" value={selectedReport.tiktokLinks} />
                      <PlatformLinksDisplay label="Facebook" value={selectedReport.facebookLinks} />
                    </div>
                  </div>

                  <Divider />

                  {/* Stakeholders & Hashtags */}
                  <div className="flex flex-col gap-2.5">
                    <span className="text-body-medium text-text-primary">
                      Stakeholders & Hashtags
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedReport.stakeholdersTagged.map((s) => (
                        <Chip key={s} variant="caption" color="blue">
                          {s}
                        </Chip>
                      ))}
                    </div>
                    <p className="text-body-2-regular text-text-secondary">
                      <strong className="text-text-primary">Handles:</strong>{" "}
                      {selectedReport.stakeholderHandles}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedReport.hashtagsUsed.map((tag) => (
                        <Chip key={tag} variant="caption" color="soft">
                          {tag}
                        </Chip>
                      ))}
                    </div>
                    <PlatformLinksDisplay
                      label="Stakeholder Tag Verification Link(s)"
                      value={selectedReport.stakeholderTagLinks}
                    />
                  </div>

                  <Divider />

                  {/* Challenges, Support, Plan */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2lg border border-separator-border bg-background-secondary-default p-3">
                      <p className="mb-1 text-caption-1-semibold text-text-primary">
                        Challenges Encountered
                      </p>
                      <p className="text-body-2-regular text-text-secondary">
                        {selectedReport.challenges}
                      </p>
                    </div>
                    <div className="rounded-2lg border border-separator-border bg-background-secondary-default p-3">
                      <p className="mb-1 text-caption-1-semibold text-text-primary">
                        Support Needed
                      </p>
                      <p className="text-body-2-regular text-text-secondary">
                        {selectedReport.supportNeeded}
                      </p>
                    </div>
                    <div className="rounded-2lg border border-separator-border bg-background-secondary-default p-3">
                      <p className="mb-1 text-caption-1-semibold text-text-primary">
                        Plan for Next Week
                      </p>
                      <p className="text-body-2-regular text-text-secondary">
                        {selectedReport.nextWeekPlan}
                      </p>
                    </div>
                  </div>
                </div>
              </ModalBody>
              <ModalFooter>
                <Button variant="primary" onClick={close}>
                  Done
                </Button>
              </ModalFooter>
            </>
          ) : null
        }
      </Modal>
    </div>
  );
}

