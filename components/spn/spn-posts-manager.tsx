"use client";

import { useMemo, useState } from "react";
import {
  RiAddLine,
  RiCheckboxMultipleLine,
  RiDeleteBin6Line,
  RiExternalLinkLine,
  RiFileCopy2Line,
  RiLinkM,
  RiMegaphoneLine,
} from "@remixicon/react";
import { StatCards, type Stat } from "@/components/application/dashboard/stat-cards";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Divider } from "@/components/base/divider/divider";
import { HintText } from "@/components/base/input/hint-text";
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
import { Textarea } from "@/components/base/textarea/textarea";
import { toast } from "@/components/base/toast/toast";
import { PlatformBadge } from "@/components/spn/platform-badge";
import {
  SOCIAL_PLATFORMS,
  detectPlatformFromUrl,
  hasAnyClaim,
  hasAnyVerified,
  type SocialPlatform,
  type SpnCampaignPost,
  type StaffPostVerification,
} from "@/lib/campaign-engagement";
import {
  REPORTING_WEEKS,
  isValidUrlValue,
  type SubmittedReport,
} from "@/lib/report-schema";

export interface SpnPostsManagerProps {
  spnPosts: SpnCampaignPost[];
  reports: SubmittedReport[];
  verifications: Record<string, StaffPostVerification>;
  staffName: string;
  onAddPosts: (posts: SpnCampaignPost[]) => void;
  onDeletePost: (postId: string) => void;
  onJumpToCrossCheck: (postId: string, reportingWeek: string) => void;
}

export function SpnPostsManager({
  spnPosts,
  reports,
  verifications,
  staffName,
  onAddPosts,
  onDeletePost,
  onJumpToCrossCheck,
}: SpnPostsManagerProps) {
  const [weekFilter, setWeekFilter] = useState<string>("all");
  const [platformFilter, setPlatformFilter] = useState<string>("all");

  // Single post form
  const [reportingWeek, setReportingWeek] = useState<string>("Week 3");
  const [platform, setPlatform] = useState<SocialPlatform>("X");
  const [title, setTitle] = useState("");
  const [postUrl, setPostUrl] = useState("");
  const [accountHandle, setAccountHandle] = useState("@SolarPowerNG");
  const [postedDate, setPostedDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [formError, setFormError] = useState<string | null>(null);

  // Batch add modal
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchWeek, setBatchWeek] = useState("Week 3");
  const [batchLines, setBatchLines] = useState("");

  const handlePlatformSelect = (nextPlatform: SocialPlatform) => {
    setPlatform(nextPlatform);
    const meta = SOCIAL_PLATFORMS.find((p) => p.id === nextPlatform);
    if (meta) {
      setAccountHandle(meta.defaultHandle);
    }
  };

  const handleUrlChange = (val: string) => {
    setPostUrl(val);
    const detected = detectPlatformFromUrl(val);
    if (detected && detected !== platform) {
      handlePlatformSelect(detected);
    }
  };

  const handleCreatePost = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setFormError("Enter a short post title or topic so ambassadors can recognize it.");
      return;
    }
    if (!isValidUrlValue(postUrl)) {
      setFormError("Enter a valid post URL starting with https:// or http://.");
      return;
    }
    setFormError(null);

    const weekNum = reportingWeek.replace(/\D/g, "").padStart(2, "0") || "01";
    const id = `SPN-POST-W${weekNum}-${String(Date.now()).slice(-4)}`;
    const newPost: SpnCampaignPost = {
      id,
      reportingWeek,
      platform,
      title: title.trim(),
      postUrl: postUrl.trim(),
      accountHandle:
        accountHandle.trim() ||
        SOCIAL_PLATFORMS.find((p) => p.id === platform)?.defaultHandle ||
        "Solar Power Nigeria",
      postedDate: postedDate || new Date().toISOString().slice(0, 10),
      createdBy: staffName,
      createdAt: new Date().toISOString(),
    };

    onAddPosts([newPost]);
    setTitle("");
    setPostUrl("");
    toast.success("Solar Power Nigeria post added", {
      description: `${newPost.platform} post added to ${newPost.reportingWeek}.`,
    });
  };

  const handleBatchSubmit = (close: () => void) => {
    const rawLines = batchLines
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (rawLines.length === 0) {
      toast.error("Paste at least one post URL");
      return;
    }

    const created: SpnCampaignPost[] = [];
    const invalidLines: string[] = [];
    const weekNum = batchWeek.replace(/\D/g, "").padStart(2, "0") || "01";
    const todayIso = new Date().toISOString().slice(0, 10);

    rawLines.forEach((line, idx) => {
      const parts = line.split("|").map((p) => p.trim());
      let lineTitle = "";
      let lineUrl = "";

      if (parts.length >= 2 && isValidUrlValue(parts[parts.length - 1])) {
        lineUrl = parts[parts.length - 1];
        lineTitle = parts.slice(0, -1).join(" | ");
      } else if (isValidUrlValue(line)) {
        lineUrl = line;
      } else {
        invalidLines.push(line);
        return;
      }

      const detected = detectPlatformFromUrl(lineUrl) ?? "X";
      const meta = SOCIAL_PLATFORMS.find((p) => p.id === detected);

      created.push({
        id: `SPN-POST-W${weekNum}-${String(Date.now()).slice(-4)}-${idx + 1}`,
        reportingWeek: batchWeek,
        platform: detected,
        title:
          lineTitle ||
          `Solar Power Nigeria ${detected} Campaign Post #${idx + 1}`,
        postUrl: lineUrl,
        accountHandle: meta?.defaultHandle ?? "Solar Power Nigeria",
        postedDate: todayIso,
        createdBy: staffName,
        createdAt: new Date().toISOString(),
      });
    });

    if (created.length === 0) {
      toast.error("No valid https:// URLs found", {
        description: 'Format each line as "Title | https://..." or just paste a URL per line.',
      });
      return;
    }

    onAddPosts(created);
    setBatchLines("");
    close();
    toast.success(`Added ${created.length} SPN posts to ${batchWeek}`, {
      description:
        invalidLines.length > 0
          ? `Skipped ${invalidLines.length} invalid line(s).`
          : "Ambassadors selecting this week will see them immediately.",
    });
  };

  const postCounts = useMemo(() => {
    const map = new Map<string, { claimed: number; verified: number }>();
    for (const post of spnPosts) {
      let claimed = 0;
      for (const r of reports) {
        if (hasAnyClaim(r.spnPostEngagements?.[post.id])) {
          claimed += 1;
        }
      }
      let verified = 0;
      for (const ver of Object.values(verifications)) {
        if (ver.spnPostId === post.id && hasAnyVerified(ver)) {
          verified += 1;
        }
      }
      map.set(post.id, { claimed, verified });
    }
    return map;
  }, [spnPosts, reports, verifications]);

  const filteredPosts = useMemo(() => {
    return spnPosts.filter((p) => {
      if (weekFilter !== "all" && p.reportingWeek !== weekFilter) return false;
      if (platformFilter !== "all" && p.platform !== platformFilter) return false;
      return true;
    });
  }, [spnPosts, weekFilter, platformFilter]);

  const stats: Stat[] = useMemo(() => {
    const countsByPlatform = SOCIAL_PLATFORMS.reduce(
      (acc, p) => ({
        ...acc,
        [p.id]: spnPosts.filter((post) => post.platform === p.id).length,
      }),
      {} as Record<SocialPlatform, number>,
    );
    const totalClaimed = Array.from(postCounts.values()).reduce(
      (s, c) => s + c.claimed,
      0,
    );
    const totalVerified = Array.from(postCounts.values()).reduce(
      (s, c) => s + c.verified,
      0,
    );

    return [
      {
        icon: RiMegaphoneLine,
        label: "Total SPN Posts Logged",
        value: spnPosts.length.toLocaleString(),
        delta: `${countsByPlatform.X} X · ${countsByPlatform.LinkedIn} LI`,
        deltaColor: "neutral",
        tone: "emerald",
        caption: `${countsByPlatform.Facebook} FB · ${countsByPlatform.Instagram} IG`,
      },
      {
        icon: RiCheckboxMultipleLine,
        label: "Ambassador Claims",
        value: totalClaimed.toLocaleString(),
        delta: "Across SPN posts",
        deltaColor: "neutral",
        tone: "blue",
        caption: "Self-checked on reports",
      },
      {
        icon: RiCheckboxMultipleLine,
        label: "Staff Verified",
        value: totalVerified.toLocaleString(),
        delta:
          totalClaimed > 0
            ? `${Math.round((totalVerified / totalClaimed) * 100)}% checked`
            : "Ready to verify",
        deltaColor: "lime",
        tone: "orange",
        caption: "Confirmed for payout",
      },
    ];
  }, [spnPosts, postCounts]);

  return (
    <div className="flex flex-col gap-6">
      {/* KPI Header */}
      <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-card sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-title-2-semibold text-text-primary">
              Solar Power Nigeria — Campaign Posts Manager
            </h1>
            <p className="text-body-regular text-text-secondary">
              Log the official posts published by Solar Power Nigeria each week across X, LinkedIn, Facebook, and Instagram. Ambassadors see these inside their Weekly Report form.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            leadingIcon={RiFileCopy2Line}
            onClick={() => setBatchOpen(true)}
          >
            Batch Add Posts (10+ URLs)
          </Button>
        </div>

        <StatCards variant="footer" stats={stats} />
      </section>

      {/* Add Single SPN Post Card */}
      <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-card sm:p-7">
        <div className="mb-4 flex flex-col gap-0.5">
          <h2 className="text-title-3-semibold text-text-primary">
            Log New Solar Power Nigeria Post
          </h2>
          <p className="text-body-regular text-text-secondary">
            Paste the direct social post link and pick the reporting week. Platform auto-detects from the URL.
          </p>
        </div>

        <form onSubmit={handleCreatePost} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              label="Reporting Week"
              isRequired
              selectedKey={reportingWeek}
              onSelectionChange={(k) => k && setReportingWeek(String(k))}
            >
              {REPORTING_WEEKS.map((w) => (
                <SelectItem key={w.id} id={w.id} textValue={w.label}>
                  {w.label}
                </SelectItem>
              ))}
            </Select>

            <Select
              label="Platform"
              isRequired
              selectedKey={platform}
              onSelectionChange={(k) =>
                k && handlePlatformSelect(String(k) as SocialPlatform)
              }
            >
              {SOCIAL_PLATFORMS.map((p) => (
                <SelectItem key={p.id} id={p.id} textValue={p.label}>
                  {p.label}
                </SelectItem>
              ))}
            </Select>

            <Input
              label="SPN Account Handle"
              placeholder="@SolarPowerNG"
              value={accountHandle}
              onChange={setAccountHandle}
            />

            <Input
              label="Date Posted"
              type="date"
              value={postedDate}
              onChange={setPostedDate}
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Input
              label="Post Title / Topic"
              placeholder="e.g. Solar for Rural Health Clinics — Week 3 Thread"
              isRequired
              value={title}
              onChange={setTitle}
            />
            <Input
              label="Direct Post URL"
              type="url"
              placeholder={
                SOCIAL_PLATFORMS.find((p) => p.id === platform)?.placeholderUrl ??
                "https://..."
              }
              leadingIcon={RiLinkM}
              isRequired
              value={postUrl}
              onChange={handleUrlChange}
            />
          </div>

          {formError ? <HintText isInvalid>{formError}</HintText> : null}

          <div className="flex justify-end">
            <Button type="submit" variant="primary" leadingIcon={RiAddLine}>
              Add Post to {reportingWeek}
            </Button>
          </div>
        </form>
      </section>

      {/* Logged SPN Posts Table */}
      <section className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-card">
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <Select
              aria-label="Filter posts by week"
              selectedKey={weekFilter}
              onSelectionChange={(k) => setWeekFilter(k ? String(k) : "all")}
              className="sm:w-44"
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

            <Select
              aria-label="Filter posts by platform"
              selectedKey={platformFilter}
              onSelectionChange={(k) =>
                setPlatformFilter(k ? String(k) : "all")
              }
              className="sm:w-44"
            >
              <SelectItem id="all" textValue="All Platforms">
                All Platforms
              </SelectItem>
              {SOCIAL_PLATFORMS.map((p) => (
                <SelectItem key={p.id} id={p.id} textValue={p.label}>
                  {p.label}
                </SelectItem>
              ))}
            </Select>
          </div>

          <span className="text-body-2-medium text-text-tertiary tabular-nums">
            Showing {filteredPosts.length} of {spnPosts.length} posts
          </span>
        </div>

        <Table aria-label="Solar Power Nigeria campaign posts">
          <TableHeader>
            <TableColumn isRowHeader>Post</TableColumn>
            <TableColumn>Week</TableColumn>
            <TableColumn>Platform</TableColumn>
            <TableColumn>Claimed</TableColumn>
            <TableColumn>Verified</TableColumn>
            <TableColumn>Actions</TableColumn>
          </TableHeader>
          <TableBody
            renderEmptyState={() => (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                <RiMegaphoneLine
                  className="size-8 text-foreground-icon-tertiary"
                  aria-hidden
                />
                <p className="text-body-medium text-text-primary">
                  No SPN posts match this filter
                </p>
                <p className="text-body-regular text-text-secondary">
                  Add a Solar Power Nigeria post above or switch weeks.
                </p>
              </div>
            )}
          >
            {filteredPosts.map((post) => {
              const counts = postCounts.get(post.id) ?? {
                claimed: 0,
                verified: 0,
              };
              return (
                <TableRow key={post.id}>
                  <TableCell>
                    <div className="flex max-w-md flex-col gap-0.5">
                      <span className="text-body-medium text-text-primary">
                        {post.title}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 text-caption-1-regular text-text-tertiary">
                        <span>{post.accountHandle}</span>
                        <span>·</span>
                        <span>{post.postedDate}</span>
                        <a
                          href={post.postUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-accent-600 hover:underline"
                        >
                          <span>Open Link</span>
                          <RiExternalLinkLine className="size-3" aria-hidden />
                        </a>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Chip variant="caption" color="soft">
                      {post.reportingWeek}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <PlatformBadge platform={post.platform} />
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {counts.claimed}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    <Chip
                      variant="caption"
                      color={counts.verified > 0 ? "lime" : "neutral"}
                    >
                      {counts.verified} verified
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="xs"
                        onClick={() =>
                          onJumpToCrossCheck(post.id, post.reportingWeek)
                        }
                      >
                        Cross-Check
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        aria-label={`Delete ${post.title}`}
                        leadingIcon={RiDeleteBin6Line}
                        onClick={() => {
                          onDeletePost(post.id);
                          toast.info("Post removed");
                        }}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>

      {/* Batch Add Modal */}
      <Modal isOpen={batchOpen} onOpenChange={setBatchOpen} size="lg">
        {({ close }) => (
          <>
            <ModalHeader
              icon={RiFileCopy2Line}
              title="Batch Add Solar Power Nigeria Posts"
              description="Paste up to 10+ posts for a week at once. Platform is automatically detected from each URL."
            />
            <ModalBody>
              <div className="flex flex-col gap-4 py-1">
                <Select
                  label="Reporting Week"
                  selectedKey={batchWeek}
                  onSelectionChange={(k) => k && setBatchWeek(String(k))}
                >
                  {REPORTING_WEEKS.map((w) => (
                    <SelectItem key={w.id} id={w.id} textValue={w.label}>
                      {w.label}
                    </SelectItem>
                  ))}
                </Select>

                <Divider />

                <Textarea
                  label="Posts (one per line)"
                  placeholder={
                    "Solar for Health Clinics Thread | https://x.com/SolarPowerNG/status/12345\nClean Energy Jobs Carousel | https://instagram.com/p/ABC123\nhttps://linkedin.com/posts/solarpowernigeria-example"
                  }
                  rows={7}
                  autoResize
                  maxRows={14}
                  value={batchLines}
                  onChange={setBatchLines}
                  hint='Use "Title | https://..." or paste plain URLs (one per line).'
                />
              </div>
            </ModalBody>
            <ModalFooter>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button
                variant="primary"
                leadingIcon={RiAddLine}
                onClick={() => handleBatchSubmit(close)}
              >
                Add Posts to {batchWeek}
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>
    </div>
  );
}
