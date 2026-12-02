"use client";

import { useMemo, useState } from "react";
import { parseDate } from "@internationalized/date";
import type { CalendarDate } from "@internationalized/date";
import {
  RiBarChartBoxLine,
  RiCalendarCheckLine,
  RiCheckDoubleLine,
  RiCheckboxCircleFill,
  RiCheckLine,
  RiDeleteBin6Line,
  RiErrorWarningLine,
  RiExternalLinkLine,
  RiFacebookCircleLine,
  RiFileCopyLine,
  RiHashtag,
  RiImageAddLine,
  RiInstagramLine,
  RiLinkedinBoxLine,
  RiLinkM,
  RiMailLine,
  RiMapPinLine,
  RiMegaphoneLine,
  RiPhoneLine,
  RiSaveLine,
  RiSendPlaneFill,
  RiShieldCheckLine,
  RiSparklingLine,
  RiSunLine,
  RiTiktokLine,
  RiTimeLine,
  RiTwitterXLine,
  RiUser3Line,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { CheckboxCard } from "@/components/base/checkbox/checkbox-card";
import { ComboBox, ComboBoxItem } from "@/components/base/combobox/combobox";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { Divider } from "@/components/base/divider/divider";
import { HintText } from "@/components/base/input/hint-text";
import { Input } from "@/components/base/input/input";
import { Label } from "@/components/base/input/label";
import {
  AlertDialog,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { NumberField } from "@/components/base/number-field/number-field";
import { ProgressBar } from "@/components/base/progress/progress";
import { RadioGroup } from "@/components/base/radio/radio";
import { RadioCard } from "@/components/base/radio/radio-card";
import { Select, SelectItem } from "@/components/base/select/select";
import { Tag, TagGroup } from "@/components/base/tag-group/tag-group";
import { Textarea } from "@/components/base/textarea/textarea";
import { toast } from "@/components/base/toast/toast";
import { ScreenshotOcrUploader } from "@/components/spn/screenshot-ocr-uploader";
import { PlatformBadge } from "@/components/spn/platform-badge";
import {
  SOCIAL_PLATFORMS,
  hasAnyClaim,
  type AmbassadorPostClaim,
  type SocialPlatform,
  type SpnCampaignPost,
} from "@/lib/campaign-engagement";
import { cx } from "@/utils/cx";
import {
  CAMPAIGN_HASHTAGS,
  CONTENT_TYPES,
  MAIN_THEMES,
  NIGERIAN_STATES,
  REPORTING_WEEKS,
  STAKEHOLDERS,
  computeCompletionStats,
  validateReport,
  type AmbassadorReportFormData,
  type ReportErrors,
  type SubmittedReport,
} from "@/lib/report-schema";

export interface WeeklyReportFormProps {
  formData: AmbassadorReportFormData;
  spnPosts: SpnCampaignPost[];
  onChange: (next: AmbassadorReportFormData) => void;
  onSaveDraft: () => void;
  onResetForm: () => void;
  onSubmitReport: (data: AmbassadorReportFormData) => SubmittedReport;
  onNavigateSubmissions: () => void;
  lastSavedAt: string | null;
}

const SECTION_ANCHORS = [
  { num: 1, id: "section-1", short: "Overview" },
  { num: 2, id: "section-2", short: "Identification" },
  { num: 3, id: "section-3", short: "Content & Metrics" },
  { num: 4, id: "section-4", short: "Post Links" },
  { num: 5, id: "section-5", short: "Stakeholders" },
  { num: 6, id: "section-6", short: "Challenges" },
  { num: 7, id: "section-7", short: "Declaration" },
] as const;

const STATE_ITEMS = NIGERIAN_STATES.map((name) => ({ id: name, name }));

function SectionBadge({
  number,
  complete,
}: {
  number: number;
  complete?: boolean;
}) {
  return (
    <span
      className={cx(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-full text-caption-1-semibold transition-colors duration-150",
        complete
          ? "bg-status-lime-background text-status-lime-text"
          : "bg-accent-100 text-accent-600 dark:bg-accent-950 dark:text-accent-300",
      )}
    >
      {complete ? <RiCheckLine className="size-4" aria-hidden /> : number}
    </span>
  );
}

function SectionCard({
  id,
  number,
  title,
  subtitle,
  complete,
  children,
}: {
  id: string;
  number: number;
  title: string;
  subtitle?: string;
  complete?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-card sm:p-7"
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <SectionBadge number={number} complete={complete} />
          <div className="flex flex-col gap-0.5">
            <h2 className="text-title-3-semibold text-text-primary">{title}</h2>
            {subtitle ? (
              <p className="text-body-regular text-text-secondary">{subtitle}</p>
            ) : null}
          </div>
        </div>
        {complete ? (
          <Chip variant="caption" color="lime" className="hidden shrink-0 sm:inline-flex">
            Complete
          </Chip>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function WeeklyReportForm({
  formData,
  spnPosts,
  onChange,
  onSaveDraft,
  onResetForm,
  onSubmitReport,
  onNavigateSubmissions,
  lastSavedAt,
}: WeeklyReportFormProps) {
  const [errors, setErrors] = useState<ReportErrors>({});
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [receiptReport, setReceiptReport] = useState<SubmittedReport | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [spnPlatformFilter, setSpnPlatformFilter] = useState<"all" | SocialPlatform>("all");

  const completion = useMemo(() => computeCompletionStats(formData), [formData]);

  const weekSpnPosts = useMemo(
    () => spnPosts.filter((p) => p.reportingWeek === formData.reportingWeek),
    [spnPosts, formData.reportingWeek],
  );

  const visibleWeekSpnPosts = useMemo(
    () =>
      spnPlatformFilter === "all"
        ? weekSpnPosts
        : weekSpnPosts.filter((p) => p.platform === spnPlatformFilter),
    [weekSpnPosts, spnPlatformFilter],
  );

  const spnClaimSummary = useMemo(() => {
    const claims = formData.spnPostEngagements ?? {};
    let postsEngaged = 0;
    let liked = 0;
    let commented = 0;
    let reshared = 0;
    for (const post of weekSpnPosts) {
      const c = claims[post.id];
      if (hasAnyClaim(c)) postsEngaged += 1;
      if (c?.liked) liked += 1;
      if (c?.commented) commented += 1;
      if (c?.reshared) reshared += 1;
    }
    return { postsEngaged, liked, commented, reshared };
  }, [weekSpnPosts, formData.spnPostEngagements]);

  const updateSocialHandle = (
    platform: "x" | "linkedin" | "facebook" | "instagram",
    value: string,
  ) => {
    updateField("socialHandles", {
      ...formData.socialHandles,
      [platform]: value,
    });
  };

  const updateSpnPostClaim = (
    postId: string,
    patch: Partial<AmbassadorPostClaim>,
  ) => {
    const currentMap = formData.spnPostEngagements ?? {};
    const existing = currentMap[postId] ?? {
      liked: false,
      commented: false,
      reshared: false,
    };
    const nextClaim: AmbassadorPostClaim = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    const nextMap = { ...currentMap };
    if (!nextClaim.liked && !nextClaim.commented && !nextClaim.reshared) {
      delete nextMap[postId];
    } else {
      nextMap[postId] = nextClaim;
    }
    updateField("spnPostEngagements", nextMap);
  };

  const totalInteractions =
    (formData.totalLikes ?? 0) +
    (formData.totalComments ?? 0) +
    (formData.totalReposts ?? 0);

  const engagementRate =
    formData.totalViews && formData.totalViews > 0
      ? ((totalInteractions / formData.totalViews) * 100).toFixed(2)
      : "0.00";

  const updateField = <K extends keyof AmbassadorReportFormData>(
    key: K,
    value: AmbassadorReportFormData[K],
  ) => {
    const next = { ...formData, [key]: value };
    onChange(next);
    if (hasAttemptedSubmit) {
      setErrors(validateReport(next));
    } else if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const toggleArrayItem = (
    key: "contentTypes" | "stakeholdersTagged" | "hashtagsUsed",
    item: string,
    selected: boolean,
  ) => {
    const current = formData[key];
    const next = selected
      ? current.includes(item)
        ? current
        : [...current, item]
      : current.filter((v) => v !== item);
    updateField(key, next);
  };

  const handleFillEmptyWithNA = () => {
    const next = { ...formData };
    const fields: Array<keyof AmbassadorReportFormData> = [
      "xLinks",
      "instagramLinks",
      "linkedinLinks",
      "tiktokLinks",
      "facebookLinks",
    ];
    let updatedCount = 0;
    for (const f of fields) {
      if (!String(next[f] ?? "").trim()) {
        (next[f] as string) = "N/A";
        updatedCount += 1;
      }
    }
    onChange(next);
    if (hasAttemptedSubmit) {
      setErrors(validateReport(next));
    }
    if (updatedCount > 0) {
      toast.info(`Marked ${updatedCount} empty platform field${updatedCount > 1 ? "s" : ""} as "N/A".`);
    } else {
      toast.info("All platform link fields already have entries.");
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setHasAttemptedSubmit(true);
    const nextErrors = validateReport(formData);
    setErrors(nextErrors);

    const errorKeys = Object.keys(nextErrors) as Array<keyof AmbassadorReportFormData>;
    if (errorKeys.length > 0) {
      toast.error("Please complete all required fields", {
        description: `${errorKeys.length} field${errorKeys.length > 1 ? "s need" : " needs"} your attention before submitting.`,
      });

      const firstErrorField = errorKeys[0];
      const sectionMap: Record<string, string> = {
        fullName: "section-2",
        email: "section-2",
        whatsappPhone: "section-2",
        stateOfResidence: "section-2",
        reportingWeek: "section-2",
        submissionDate: "section-2",
        contentTypes: "section-3",
        mainTheme: "section-3",
        otherTheme: "section-3",
        totalPosts: "section-3",
        totalLikes: "section-3",
        totalComments: "section-3",
        totalReposts: "section-3",
        totalViews: "section-3",
        bestPerformingPostLink: "section-3",
        xLinks: "section-4",
        instagramLinks: "section-4",
        linkedinLinks: "section-4",
        tiktokLinks: "section-4",
        facebookLinks: "section-4",
        stakeholdersTagged: "section-5",
        stakeholderHandles: "section-5",
        hashtagsUsed: "section-5",
        stakeholderTagLinks: "section-5",
        challenges: "section-6",
        supportNeeded: "section-6",
        nextWeekPlan: "section-6",
        confirmAccuracy: "section-7",
        confirmAccountability: "section-7",
      };
      const targetId = sectionMap[firstErrorField] ?? "section-2";
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const submitted = onSubmitReport(formData);
    setReceiptReport(submitted);
    setHasAttemptedSubmit(false);
    setErrors({});
    setFormKey((k) => k + 1);
    toast.success("Weekly Ambassador Report submitted", {
      description: `Reference ID: ${submitted.id}`,
    });
  };

  const parsedSubmissionDate: CalendarDate | null = useMemo(() => {
    if (!formData.submissionDate) return null;
    try {
      return parseDate(formData.submissionDate);
    } catch {
      return null;
    }
  }, [formData.submissionDate]);

  const buildSummaryText = (report: SubmittedReport) => {
    const weekLabel =
      REPORTING_WEEKS.find((w) => w.id === report.reportingWeek)?.label ??
      report.reportingWeek;
    const themeLabel =
      report.mainTheme === "Other" && report.otherTheme
        ? `Other: ${report.otherTheme}`
        : report.mainTheme;

    return [
      `SOLAR POWER NIGERIA (SPN) — WEEKLY AMBASSADOR REPORT`,
      `Reference ID: ${report.id}`,
      `Ambassador: ${report.fullName} (${report.stateOfResidence})`,
      `Email: ${report.email} | WhatsApp: ${report.whatsappPhone}`,
      `Reporting Week: ${weekLabel}`,
      `Submission Date: ${report.submissionDate}`,
      ``,
      `CONTENT & ENGAGEMENT`,
      `Content Types: ${report.contentTypes.join(", ")}`,
      `Main Theme: ${themeLabel}`,
      `Posts: ${report.totalPosts} | Likes: ${report.totalLikes} | Comments: ${report.totalComments} | Reposts: ${report.totalReposts} | Views: ${report.totalViews}`,
      `Best Performing Post: ${report.bestPerformingPostLink}`,
      ``,
      `POST LINKS`,
      `X: ${report.xLinks}`,
      `Instagram: ${report.instagramLinks}`,
      `LinkedIn: ${report.linkedinLinks}`,
      `TikTok: ${report.tiktokLinks}`,
      `Facebook: ${report.facebookLinks}`,
      ``,
      `STAKEHOLDERS & HASHTAGS`,
      `Stakeholders: ${report.stakeholdersTagged.join(", ")}`,
      `Handles: ${report.stakeholderHandles}`,
      `Hashtags: ${report.hashtagsUsed.join(" ")}`,
      `Verification Link(s): ${report.stakeholderTagLinks}`,
    ].join("\n");
  };

  const handleCopySummary = async () => {
    if (!receiptReport) return;
    try {
      await navigator.clipboard.writeText(buildSummaryText(receiptReport));
      toast.success("Report summary copied to clipboard");
    } catch {
      toast.error("Unable to copy automatically — please copy from the receipt.");
    }
  };

  const handleDownloadJson = () => {
    if (!receiptReport) return;
    const blob = new Blob([JSON.stringify(receiptReport, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${receiptReport.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <form key={formKey} onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      {/* SECTION 1: FORM OVERVIEW & BRAND HERO */}
      <section
        id="section-1"
        className="scroll-mt-24 overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-card"
      >
        <div className="border-b border-separator-border bg-background-secondary-default/70 px-5 py-4 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <img
                src="/logos/spn-logo.png"
                alt="Solar Power Nigeria"
                className="h-10 w-auto object-contain dark:invert"
              />
              <span aria-hidden className="h-6 w-px bg-separator-border" />
              <img
                src="/logos/ngyouthsdgs.png"
                alt="NGYouthSDGs"
                className="h-7 w-auto object-contain dark:invert dark:hue-rotate-180"
              />
              <img
                src="/logos/gifsef.png"
                alt="GIFSEP"
                className="h-9 w-9 object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Chip variant="subtle" color="orange" className="gap-1.5 px-2.5">
                <RiTimeLine className="size-3.5 shrink-0" aria-hidden />
                <span>Due every Sunday · 11:59 PM WAT</span>
              </Chip>
              {lastSavedAt ? (
                <Chip variant="caption" color="lime" className="gap-1 px-2">
                  <RiCheckLine className="size-3.5 shrink-0" aria-hidden />
                  <span>Draft saved {lastSavedAt}</span>
                </Chip>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-5 sm:p-7">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Chip variant="caption" color="lime" className="px-2">
                Section 1 · Mandatory Weekly Accountability Tool
              </Chip>
              <Chip variant="caption" color="neutral" className="px-2">
                NGYouthSDGs × GIFSEP
              </Chip>
            </div>
            <h1 className="text-title-1-semibold text-text-primary">
              Solar Power Nigeria (SPN) - Weekly Social Media Ambassador Report
            </h1>
            <p className="max-w-3xl text-body-regular text-text-secondary">
              This weekly report is a mandatory accountability and impact tracking tool for all Solar Power Nigeria Social Media Ambassadors under NGYouthSDGs and GIFSEP. All responses must be accurate and verifiable through the links provided. Reports are due every Sunday by 11:59 PM WAT.
            </p>
          </div>

          <Divider />

          {/* Live Completion Progress + Section Jump Strip */}
          <div className="flex flex-col gap-3">
            <ProgressBar
              label={`Report completion (${completion.completed} of ${completion.total} required fields)`}
              value={completion.percent}
              size="md"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {SECTION_ANCHORS.map((sec) => {
                const isDone = sec.num === 1 ? true : Boolean(completion.sectionStatus[sec.num]);
                return (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className={cx(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-caption-1-medium transition-colors duration-150",
                      "outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                      isDone && sec.num !== 1
                        ? "border-separator-border bg-status-lime-background text-status-lime-text"
                        : "border-border-button-default bg-background-secondary-default text-text-secondary hover:bg-background-secondary-hover hover:text-text-primary",
                    )}
                  >
                    {isDone && sec.num !== 1 ? (
                      <RiCheckboxCircleFill className="size-3.5 shrink-0" aria-hidden />
                    ) : (
                      <span className="text-caption-2-semibold">{sec.num}.</span>
                    )}
                    <span>{sec.short}</span>
                  </a>
                );
              })}
              <a
                href="#screenshot-ocr"
                className={cx(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-caption-1-medium transition-colors duration-150",
                  "outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                  formData.screenshots.length > 0
                    ? "border-separator-border bg-status-lime-background text-status-lime-text"
                    : "border-accent-300 bg-accent-50 text-accent-700 hover:bg-accent-100 dark:border-accent-800 dark:bg-accent-950/60 dark:text-accent-300",
                )}
              >
                <RiImageAddLine className="size-3.5 shrink-0" aria-hidden />
                <span>
                  Screenshots (OCR)
                  {formData.screenshots.length > 0
                    ? ` · ${formData.screenshots.length}`
                    : ""}
                </span>
              </a>
              <a
                href="#spn-engagement"
                className={cx(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-caption-1-medium transition-colors duration-150",
                  "outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                  spnClaimSummary.postsEngaged > 0
                    ? "border-separator-border bg-status-lime-background text-status-lime-text"
                    : "border-border-button-default bg-background-secondary-default text-text-secondary hover:bg-background-secondary-hover hover:text-text-primary",
                )}
              >
                <RiMegaphoneLine className="size-3.5 shrink-0" aria-hidden />
                <span>
                  SPN Posts ({formData.reportingWeek})
                  {weekSpnPosts.length > 0
                    ? ` · ${spnClaimSummary.postsEngaged}/${weekSpnPosts.length}`
                    : ""}
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: AMBASSADOR IDENTIFICATION */}
      <SectionCard
        id="section-2"
        number={2}
        title="Ambassador Identification"
        subtitle="Verify your identity, state chapter, and reporting period."
        complete={completion.sectionStatus[2]}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Full Name"
            placeholder="e.g. Amina Bello"
            leadingIcon={RiUser3Line}
            isRequired
            value={formData.fullName}
            onChange={(val) => updateField("fullName", val)}
            isInvalid={Boolean(errors.fullName)}
            errorMessage={errors.fullName}
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="ambassador@example.com"
            leadingIcon={RiMailLine}
            isRequired
            value={formData.email}
            onChange={(val) => updateField("email", val)}
            isInvalid={Boolean(errors.email)}
            errorMessage={errors.email}
          />

          <Input
            label="WhatsApp Phone Number"
            type="tel"
            placeholder="+234 800 000 0000"
            leadingIcon={RiPhoneLine}
            isRequired
            value={formData.whatsappPhone}
            onChange={(val) => updateField("whatsappPhone", val)}
            isInvalid={Boolean(errors.whatsappPhone)}
            errorMessage={errors.whatsappPhone}
            hint="Include country code (e.g. +234) for coordinator follow-up."
          />

          <ComboBox
            label="State of Residence"
            placeholder="Search Nigerian state or FCT..."
            leadingIcon={RiMapPinLine}
            isRequired
            defaultItems={STATE_ITEMS}
            selectedKey={formData.stateOfResidence || null}
            onSelectionChange={(key) =>
              updateField("stateOfResidence", key ? String(key) : "")
            }
            isInvalid={Boolean(errors.stateOfResidence)}
            hint={errors.stateOfResidence}
          >
            {(item) => (
              <ComboBoxItem id={item.id} textValue={item.name}>
                {item.name}
              </ComboBoxItem>
            )}
          </ComboBox>

          <div className="flex flex-col gap-1">
            <Select
              label="Reporting Week"
              placeholder="Select reporting week"
              isRequired
              selectedKey={formData.reportingWeek || null}
              onSelectionChange={(key) =>
                updateField("reportingWeek", key ? String(key) : "")
              }
            >
              {REPORTING_WEEKS.map((week) => (
                <SelectItem key={week.id} id={week.id} textValue={week.label}>
                  {week.label}
                </SelectItem>
              ))}
            </Select>
            {errors.reportingWeek ? (
              <HintText isInvalid>{errors.reportingWeek}</HintText>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <Label isRequired isInvalid={Boolean(errors.submissionDate)}>
              Date of Submission
            </Label>
            <DatePicker
              aria-label="Date of Submission"
              value={parsedSubmissionDate}
              onChange={(date) =>
                updateField("submissionDate", date ? date.toString() : "")
              }
              className="w-full"
            />
            {errors.submissionDate ? (
              <HintText isInvalid>{errors.submissionDate}</HintText>
            ) : (
              <HintText>Reports are due every Sunday by 11:59 PM WAT.</HintText>
            )}
          </div>
        </div>

        <Divider className="my-5" />

        {/* Ambassador Social Handles for Staff Cross-Check */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-body-medium text-text-primary">
              Your Social Media Handles (For SPN Engagement Cross-Check)
            </span>
            <span className="text-body-2-regular text-text-secondary">
              Include the account names/handles you use to like, comment, and reshare Solar Power Nigeria posts.
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              label="X (Twitter) Handle"
              placeholder="@yourhandle"
              leadingIcon={RiTwitterXLine}
              size="small"
              value={formData.socialHandles?.x ?? ""}
              onChange={(val) => updateSocialHandle("x", val)}
            />
            <Input
              label="LinkedIn Name / Handle"
              placeholder="Your Name"
              leadingIcon={RiLinkedinBoxLine}
              size="small"
              value={formData.socialHandles?.linkedin ?? ""}
              onChange={(val) => updateSocialHandle("linkedin", val)}
            />
            <Input
              label="Facebook Profile Name"
              placeholder="Facebook Name"
              leadingIcon={RiFacebookCircleLine}
              size="small"
              value={formData.socialHandles?.facebook ?? ""}
              onChange={(val) => updateSocialHandle("facebook", val)}
            />
            <Input
              label="Instagram Handle"
              placeholder="@yourhandle"
              leadingIcon={RiInstagramLine}
              size="small"
              value={formData.socialHandles?.instagram ?? ""}
              onChange={(val) => updateSocialHandle("instagram", val)}
            />
          </div>
        </div>
      </SectionCard>

      {/* SECTION 3: CONTENT PUBLISHED THIS WEEK, ENGAGEMENT AND INTERACTION SUMMARY */}
      <SectionCard
        id="section-3"
        number={3}
        title="Content Published This Week, Engagement & Interaction Summary"
        subtitle="Upload your analytics dashboard screenshots to auto-extract Views, Likes, Comments & Reposts with OCR, or enter totals manually."
        complete={completion.sectionStatus[3]}
      >
        <div className="flex flex-col gap-6">
          {/* Screenshot Upload & Auto-OCR Extraction */}
          <ScreenshotOcrUploader
            screenshots={formData.screenshots ?? []}
            onScreenshotsChange={(nextShots) =>
              updateField("screenshots", nextShots)
            }
            hasExistingMetrics={
              formData.totalViews !== undefined ||
              formData.totalLikes !== undefined ||
              formData.totalComments !== undefined ||
              formData.totalReposts !== undefined
            }
            onApplyTotals={(totals, mode) => {
              const next: AmbassadorReportFormData = {
                ...formData,
                totalViews:
                  mode === "add"
                    ? (formData.totalViews ?? 0) + totals.views
                    : totals.views,
                totalLikes:
                  mode === "add"
                    ? (formData.totalLikes ?? 0) + totals.likes
                    : totals.likes,
                totalComments:
                  mode === "add"
                    ? (formData.totalComments ?? 0) + totals.comments
                    : totals.comments,
                totalReposts:
                  mode === "add"
                    ? (formData.totalReposts ?? 0) + totals.reposts
                    : totals.reposts,
              };
              onChange(next);
              if (hasAttemptedSubmit) {
                setErrors(validateReport(next));
              }
            }}
          />

          <Divider />

          {/* Engagement Numbers */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <RiBarChartBoxLine
                  className="size-4 text-foreground-icon-secondary"
                  aria-hidden
                />
                <span className="text-body-medium text-text-primary">
                  Weekly Performance Totals (All Platforms)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Chip variant="subtle" color="neutral" className="tabular-nums">
                  Total Interactions: {totalInteractions.toLocaleString()}
                </Chip>
                <Chip variant="subtle" color="lime" className="tabular-nums">
                  Engagement Rate: {engagementRate}%
                </Chip>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <NumberField
                label="Total Posts Published"
                placeholder="0"
                minValue={0}
                isRequired
                value={formData.totalPosts ?? NaN}
                onChange={(val) =>
                  updateField("totalPosts", Number.isNaN(val) ? undefined : val)
                }
                isInvalid={Boolean(errors.totalPosts)}
                hint={errors.totalPosts}
              />
              <NumberField
                label="Total Likes (All Platforms)"
                placeholder="0"
                minValue={0}
                isRequired
                value={formData.totalLikes ?? NaN}
                onChange={(val) =>
                  updateField("totalLikes", Number.isNaN(val) ? undefined : val)
                }
                isInvalid={Boolean(errors.totalLikes)}
                hint={errors.totalLikes}
              />
              <NumberField
                label="Total Comments (All Platforms)"
                placeholder="0"
                minValue={0}
                isRequired
                value={formData.totalComments ?? NaN}
                onChange={(val) =>
                  updateField("totalComments", Number.isNaN(val) ? undefined : val)
                }
                isInvalid={Boolean(errors.totalComments)}
                hint={errors.totalComments}
              />
              <NumberField
                label="Total Reposts / Shares (All Platforms)"
                placeholder="0"
                minValue={0}
                isRequired
                value={formData.totalReposts ?? NaN}
                onChange={(val) =>
                  updateField("totalReposts", Number.isNaN(val) ? undefined : val)
                }
                isInvalid={Boolean(errors.totalReposts)}
                hint={errors.totalReposts}
              />
              <NumberField
                label="Total Views / Impressions (All Platforms)"
                placeholder="0"
                minValue={0}
                isRequired
                value={formData.totalViews ?? NaN}
                onChange={(val) =>
                  updateField("totalViews", Number.isNaN(val) ? undefined : val)
                }
                isInvalid={Boolean(errors.totalViews)}
                hint={errors.totalViews}
              />
            </div>
          </div>

          <Divider />

          {/* Types of content created */}
          <div className="flex flex-col gap-2">
            <Label isRequired isInvalid={Boolean(errors.contentTypes)}>
              Types of content created
            </Label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {CONTENT_TYPES.map((ct) => (
                <CheckboxCard
                  key={ct.id}
                  title={ct.label}
                  description={ct.description}
                  isSelected={formData.contentTypes.includes(ct.id)}
                  onChange={(checked) =>
                    toggleArrayItem("contentTypes", ct.id, checked)
                  }
                />
              ))}
            </div>
            {errors.contentTypes ? (
              <HintText isInvalid>{errors.contentTypes}</HintText>
            ) : (
              <HintText>Select all formats you produced and published this week.</HintText>
            )}
          </div>

          <Divider />

          {/* Main theme covered this week */}
          <div className="flex flex-col gap-2">
            <Label isRequired isInvalid={Boolean(errors.mainTheme)}>
              Main theme covered this week
            </Label>
            <RadioGroup
              aria-label="Main theme covered this week"
              value={formData.mainTheme}
              onChange={(val) => updateField("mainTheme", val)}
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
            >
              {MAIN_THEMES.map((theme) => (
                <RadioCard
                  key={theme.id}
                  value={theme.id}
                  title={theme.label}
                  description={theme.description}
                />
              ))}
            </RadioGroup>
            {errors.mainTheme ? (
              <HintText isInvalid>{errors.mainTheme}</HintText>
            ) : null}

            {formData.mainTheme === "Other" ? (
              <div className="mt-2">
                <Input
                  label="Specify Other Theme"
                  placeholder="Describe the main theme you covered this week"
                  leadingIcon={RiSunLine}
                  isRequired
                  value={formData.otherTheme}
                  onChange={(val) => updateField("otherTheme", val)}
                  isInvalid={Boolean(errors.otherTheme)}
                  errorMessage={errors.otherTheme}
                />
              </div>
            ) : null}
          </div>

          <Divider />

          {/* Best Performing Post Link */}
          <Input
            label="Your Best Performing Post (Link)"
            type="url"
            placeholder="https://x.com/yourhandle/status/..."
            leadingIcon={RiLinkM}
            isRequired
            value={formData.bestPerformingPostLink}
            onChange={(val) => updateField("bestPerformingPostLink", val)}
            isInvalid={Boolean(errors.bestPerformingPostLink)}
            errorMessage={errors.bestPerformingPostLink}
            hint="Paste the direct URL to your highest-impact post this week."
          />
        </div>
      </SectionCard>

      {/* SECTION 4: YOUR POST LINKS (ALL COMPULSORY) */}
      <SectionCard
        id="section-4"
        number={4}
        title="Your Post Links (All Compulsory)"
        subtitle='Paste your links. If you did not post on a platform, write "N/A"'
        complete={completion.sectionStatus[4]}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2lg bg-background-secondary-default px-3.5 py-2.5">
          <span className="text-body-2-medium text-text-secondary">
            Every platform field is required for verification. Separate multiple URLs on new lines or with commas.
          </span>
          <Button
            type="button"
            variant="secondary"
            size="small"
            leadingIcon={RiCheckDoubleLine}
            onClick={handleFillEmptyWithNA}
          >
            Fill empty with N/A
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 text-foreground-icon-secondary">
              <RiTwitterXLine className="size-4 shrink-0" aria-hidden />
              <span className="text-caption-1-semibold text-text-secondary">X (Twitter)</span>
            </div>
            <Textarea
              label="X Post Link(s)"
              placeholder={'https://x.com/... or write "N/A"'}
              rows={2}
              autoResize
              maxRows={5}
              isRequired
              value={formData.xLinks}
              onChange={(val) => updateField("xLinks", val)}
              isInvalid={Boolean(errors.xLinks)}
              hint={errors.xLinks}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 text-foreground-icon-secondary">
              <RiInstagramLine className="size-4 shrink-0" aria-hidden />
              <span className="text-caption-1-semibold text-text-secondary">Instagram</span>
            </div>
            <Textarea
              label="Instagram Post/Reel Link(s)"
              placeholder={'https://instagram.com/... or write "N/A"'}
              rows={2}
              autoResize
              maxRows={5}
              isRequired
              value={formData.instagramLinks}
              onChange={(val) => updateField("instagramLinks", val)}
              isInvalid={Boolean(errors.instagramLinks)}
              hint={errors.instagramLinks}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 text-foreground-icon-secondary">
              <RiLinkedinBoxLine className="size-4 shrink-0" aria-hidden />
              <span className="text-caption-1-semibold text-text-secondary">LinkedIn</span>
            </div>
            <Textarea
              label="LinkedIn Post Link(s)"
              placeholder={'https://linkedin.com/posts/... or write "N/A"'}
              rows={2}
              autoResize
              maxRows={5}
              isRequired
              value={formData.linkedinLinks}
              onChange={(val) => updateField("linkedinLinks", val)}
              isInvalid={Boolean(errors.linkedinLinks)}
              hint={errors.linkedinLinks}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 text-foreground-icon-secondary">
              <RiTiktokLine className="size-4 shrink-0" aria-hidden />
              <span className="text-caption-1-semibold text-text-secondary">TikTok</span>
            </div>
            <Textarea
              label="TikTok Video Link(s)"
              placeholder={'https://tiktok.com/@.../video/... or write "N/A"'}
              rows={2}
              autoResize
              maxRows={5}
              isRequired
              value={formData.tiktokLinks}
              onChange={(val) => updateField("tiktokLinks", val)}
              isInvalid={Boolean(errors.tiktokLinks)}
              hint={errors.tiktokLinks}
            />
          </div>

          <div className="flex flex-col gap-1.5 md:col-span-2">
            <div className="flex items-center gap-1.5 text-foreground-icon-secondary">
              <RiFacebookCircleLine className="size-4 shrink-0" aria-hidden />
              <span className="text-caption-1-semibold text-text-secondary">Facebook</span>
            </div>
            <Textarea
              label="Facebook Post Link(s)"
              placeholder={'https://facebook.com/... or write "N/A"'}
              rows={2}
              autoResize
              maxRows={5}
              isRequired
              value={formData.facebookLinks}
              onChange={(val) => updateField("facebookLinks", val)}
              isInvalid={Boolean(errors.facebookLinks)}
              hint={errors.facebookLinks}
            />
          </div>
        </div>
      </SectionCard>

      {/* SPN OFFICIAL CAMPAIGN POSTS ENGAGEMENT (PAID PER POST) */}
      <section
        id="spn-engagement"
        className="scroll-mt-24 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-card sm:p-7"
      >
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-100 text-caption-1-semibold text-accent-600 dark:bg-accent-950 dark:text-accent-300">
              <RiMegaphoneLine className="size-4" aria-hidden />
            </span>
            <div className="flex flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-title-3-semibold text-text-primary">
                  Solar Power Nigeria Posts — {formData.reportingWeek}
                </h2>
                <Chip variant="caption" color="orange">
                  Paid Per Verified Post
                </Chip>
              </div>
              <p className="text-body-regular text-text-secondary">
                Tick every Solar Power Nigeria post you reacted to this week (Liked, Commented, Reshared). Staff will cross-check your handles against each post.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Chip variant="subtle" color="lime" className="tabular-nums">
              {spnClaimSummary.postsEngaged} / {weekSpnPosts.length} posts engaged
            </Chip>
          </div>
        </div>

        {weekSpnPosts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-separator-border bg-background-secondary-default p-5 text-center">
            <p className="text-body-medium text-text-primary">
              No Solar Power Nigeria posts logged for {formData.reportingWeek} yet
            </p>
            <p className="mt-1 text-body-2-regular text-text-secondary">
              Once SPN staff publish posts for {formData.reportingWeek} in the Staff Portal, they will appear here automatically for you to check off.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Platform filter & quick stats */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2lg bg-background-secondary-default px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="xs"
                  variant={spnPlatformFilter === "all" ? "primary" : "secondary"}
                  onClick={() => setSpnPlatformFilter("all")}
                >
                  All ({weekSpnPosts.length})
                </Button>
                {SOCIAL_PLATFORMS.map((p) => {
                  const count = weekSpnPosts.filter((post) => post.platform === p.id).length;
                  return (
                    <Button
                      key={p.id}
                      type="button"
                      size="xs"
                      variant={spnPlatformFilter === p.id ? "primary" : "secondary"}
                      onClick={() => setSpnPlatformFilter(p.id)}
                    >
                      {p.shortLabel} ({count})
                    </Button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-caption-1-medium text-text-secondary tabular-nums">
                <span>Likes: {spnClaimSummary.liked}</span>
                <span>·</span>
                <span>Comments: {spnClaimSummary.commented}</span>
                <span>·</span>
                <span>Reshares: {spnClaimSummary.reshared}</span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {visibleWeekSpnPosts.map((post) => {
                const claim = formData.spnPostEngagements?.[post.id] ?? {
                  liked: false,
                  commented: false,
                  reshared: false,
                };
                const allThree = claim.liked && claim.commented && claim.reshared;
                const engaged = claim.liked || claim.commented || claim.reshared;

                return (
                  <div
                    key={post.id}
                    className={cx(
                      "flex flex-col gap-3 rounded-2xl border p-4 transition-colors duration-150",
                      engaged
                        ? "border-accent-300 bg-background-primary-default dark:border-accent-800"
                        : "border-separator-border bg-background-secondary-default",
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <PlatformBadge platform={post.platform} />
                          <span className="text-caption-1-medium text-text-tertiary">
                            {post.accountHandle} · {post.postedDate}
                          </span>
                          {engaged ? (
                            <Chip variant="caption" color="lime">
                              Claimed
                            </Chip>
                          ) : null}
                        </div>
                        <p className="text-body-medium text-text-primary">
                          {post.title}
                        </p>
                      </div>

                      <a
                        href={post.postUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border-button-default bg-background-primary-default px-2.5 py-1.5 text-caption-1-semibold text-accent-600 hover:bg-background-primary-hover"
                      >
                        <span>Open Post</span>
                        <RiExternalLinkLine className="size-3.5" aria-hidden />
                      </a>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-separator-border pt-3">
                      <div className="flex flex-wrap items-center gap-4">
                        <Checkbox
                          size="sm"
                          isSelected={claim.liked}
                          onChange={(checked) =>
                            updateSpnPostClaim(post.id, { liked: checked })
                          }
                        >
                          Liked
                        </Checkbox>
                        <Checkbox
                          size="sm"
                          isSelected={claim.commented}
                          onChange={(checked) =>
                            updateSpnPostClaim(post.id, { commented: checked })
                          }
                        >
                          Commented
                        </Checkbox>
                        <Checkbox
                          size="sm"
                          isSelected={claim.reshared}
                          onChange={(checked) =>
                            updateSpnPostClaim(post.id, { reshared: checked })
                          }
                        >
                          Reshared / Reposted
                        </Checkbox>
                      </div>

                      <Button
                        type="button"
                        variant={allThree ? "secondary" : "ghost"}
                        size="xs"
                        leadingIcon={RiCheckDoubleLine}
                        onClick={() =>
                          updateSpnPostClaim(post.id, {
                            liked: !allThree,
                            commented: !allThree,
                            reshared: !allThree,
                          })
                        }
                      >
                        {allThree ? "Clear" : "Mark All 3"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 5: STAKEHOLDER TAGGING AND HASHTAGS */}
      <SectionCard
        id="section-5"
        number={5}
        title="Stakeholder Tagging and Hashtags"
        subtitle="Track institutional tagging and official Solar Power Nigeria campaign hashtags."
        complete={completion.sectionStatus[5]}
      >
        <div className="flex flex-col gap-6">
          {/* Stakeholders tagged */}
          <div className="flex flex-col gap-2">
            <Label isRequired isInvalid={Boolean(errors.stakeholdersTagged)}>
              Stakeholders tagged this week
            </Label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {STAKEHOLDERS.map((st) => (
                <CheckboxCard
                  key={st.id}
                  title={st.label}
                  description={st.handle}
                  isSelected={formData.stakeholdersTagged.includes(st.id)}
                  onChange={(checked) =>
                    toggleArrayItem("stakeholdersTagged", st.id, checked)
                  }
                />
              ))}
            </div>
            {errors.stakeholdersTagged ? (
              <HintText isInvalid>{errors.stakeholdersTagged}</HintText>
            ) : null}
          </div>

          <Textarea
            label="Name/handle of stakeholders tagged"
            placeholder="e.g. @REANigeria, @NERCNG, @PowerMinNigeria, @NGYouthSDGs, @GIFSEPNigeria"
            rows={2}
            autoResize
            isRequired
            value={formData.stakeholderHandles}
            onChange={(val) => updateField("stakeholderHandles", val)}
            isInvalid={Boolean(errors.stakeholderHandles)}
            hint={
              errors.stakeholderHandles ??
              "Include exact social media handles or official agency names tagged."
            }
          />

          <Divider />

          {/* Hashtags used */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <RiHashtag
                  className="size-4 text-foreground-icon-secondary"
                  aria-hidden
                />
                <Label isRequired isInvalid={Boolean(errors.hashtagsUsed)}>
                  Hashtags used
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => updateField("hashtagsUsed", [...CAMPAIGN_HASHTAGS])}
                >
                  Select all
                </Button>
                {formData.hashtagsUsed.length > 0 ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => updateField("hashtagsUsed", [])}
                  >
                    Clear
                  </Button>
                ) : null}
              </div>
            </div>

            <TagGroup
              aria-label="Hashtags used"
              selectionMode="multiple"
              selectedKeys={new Set(formData.hashtagsUsed)}
              onSelectionChange={(keys) => {
                if (keys === "all") {
                  updateField("hashtagsUsed", [...CAMPAIGN_HASHTAGS]);
                } else {
                  updateField(
                    "hashtagsUsed",
                    Array.from(keys).map((k) => String(k)),
                  );
                }
              }}
              hint={
                errors.hashtagsUsed ? (
                  <span className="text-text-error-primary">{errors.hashtagsUsed}</span>
                ) : (
                  "Click to toggle all campaign hashtags included in your posts this week."
                )
              }
            >
              {CAMPAIGN_HASHTAGS.map((tag) => (
                <Tag key={tag} id={tag} textValue={tag}>
                  {tag}
                </Tag>
              ))}
            </TagGroup>
          </div>

          <Textarea
            label="Link(s) where stakeholder tags are visible"
            placeholder="https://x.com/yourhandle/status/..."
            rows={2}
            autoResize
            isRequired
            value={formData.stakeholderTagLinks}
            onChange={(val) => updateField("stakeholderTagLinks", val)}
            isInvalid={Boolean(errors.stakeholderTagLinks)}
            hint={
              errors.stakeholderTagLinks ??
              "Paste direct post URL(s) where tags and mentions can be verified."
            }
          />
        </div>
      </SectionCard>

      {/* SECTION 6: CHALLENGES AND SUPPORT NEEDED */}
      <SectionCard
        id="section-6"
        number={6}
        title="Challenges and Support Needed"
        subtitle="Share blockers from this week, support requests for the SPN team, and your focus for next week."
        complete={completion.sectionStatus[6]}
      >
        <div className="flex flex-col gap-4">
          <Textarea
            label="Challenges encountered this week"
            placeholder="Describe any content creation, data access, connectivity, or audience engagement challenges (or write None)..."
            rows={3}
            autoResize
            maxLength={1000}
            showCount
            isRequired
            value={formData.challenges}
            onChange={(val) => updateField("challenges", val)}
            isInvalid={Boolean(errors.challenges)}
            hint={errors.challenges}
          />

          <Textarea
            label="Support needed from Solar Power Nigeria Team"
            placeholder="Request graphics templates, data briefs, speaker connections, or amplification support (or write None)..."
            rows={3}
            autoResize
            maxLength={1000}
            showCount
            isRequired
            value={formData.supportNeeded}
            onChange={(val) => updateField("supportNeeded", val)}
            isInvalid={Boolean(errors.supportNeeded)}
            hint={errors.supportNeeded}
          />

          <Textarea
            label="Plan for next week"
            placeholder="Outline your upcoming content themes, target platforms, and stakeholder outreach plan..."
            rows={3}
            autoResize
            maxLength={1000}
            showCount
            isRequired
            value={formData.nextWeekPlan}
            onChange={(val) => updateField("nextWeekPlan", val)}
            isInvalid={Boolean(errors.nextWeekPlan)}
            hint={errors.nextWeekPlan}
          />
        </div>
      </SectionCard>

      {/* SECTION 7: DECLARATION & SUBMIT */}
      <SectionCard
        id="section-7"
        number={7}
        title="Declaration"
        subtitle="Review and confirm your accountability pledge before submitting."
        complete={completion.sectionStatus[7]}
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-text-primary">
                <RiShieldCheckLine className="size-5 text-accent-500" aria-hidden />
                <span className="text-body-medium">Ambassador Accountability Pledge</span>
              </div>
              <a
                href="#screenshot-ocr"
                className="inline-flex items-center gap-1.5 text-caption-1-medium text-accent-600 hover:underline"
              >
                <RiImageAddLine className="size-3.5 shrink-0" aria-hidden />
                <span>
                  {formData.screenshots.length > 0
                    ? `${formData.screenshots.length} analytics screenshot${formData.screenshots.length > 1 ? "s" : ""} attached`
                    : "No screenshots attached yet — Upload in Section 3 (OCR)"}
                </span>
              </a>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <Checkbox
                  isSelected={formData.confirmAccuracy}
                  onChange={(checked) => updateField("confirmAccuracy", checked)}
                >
                  I confirm that all information provided above is true, accurate, and verifiable through the links and screenshots submitted.
                </Checkbox>
                {errors.confirmAccuracy ? (
                  <HintText isInvalid className="ps-6">
                    {errors.confirmAccuracy}
                  </HintText>
                ) : null}
              </div>

              <div className="flex flex-col gap-1">
                <Checkbox
                  isSelected={formData.confirmAccountability}
                  onChange={(checked) => updateField("confirmAccountability", checked)}
                >
                  I understand that false reporting may lead to removal from the Ambassador programme.
                </Checkbox>
                {errors.confirmAccountability ? (
                  <HintText isInvalid className="ps-6">
                    {errors.confirmAccountability}
                  </HintText>
                ) : null}
              </div>
            </div>
          </div>

          {hasAttemptedSubmit && Object.keys(errors).length > 0 ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-border-error-default bg-background-tertiary-error p-3.5 text-text-error-primary">
              <RiErrorWarningLine className="mt-0.5 size-4 shrink-0" aria-hidden />
              <div className="text-body-2-medium">
                {Object.keys(errors).length} required field
                {Object.keys(errors).length > 1 ? "s require" : " requires"} attention. Review the highlighted fields above and try submitting again.
              </div>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                leadingIcon={RiDeleteBin6Line}
                onClick={() => setResetDialogOpen(true)}
              >
                Reset Form
              </Button>
              <Button
                type="button"
                variant="secondary"
                leadingIcon={RiSaveLine}
                onClick={onSaveDraft}
              >
                Save Draft
              </Button>
            </div>

            <Button
              type="submit"
              variant="primary"
              leadingIcon={RiSendPlaneFill}
            >
              Submit Weekly Report
            </Button>
          </div>
        </div>
      </SectionCard>

      {/* RESET CONFIRMATION DIALOG */}
      <AlertDialog
        isOpen={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        title="Reset weekly report form?"
        description="This clears all unsaved entries in your current draft. Previously submitted reports in the Submissions tab are not affected."
        confirmLabel="Clear Form"
        cancelLabel="Keep Editing"
        variant="danger"
        onConfirm={() => {
          onResetForm();
          setErrors({});
          setHasAttemptedSubmit(false);
          setFormKey((k) => k + 1);
          toast.info("Form cleared");
        }}
      />

      {/* SUBMISSION RECEIPT MODAL */}
      <Modal
        isOpen={receiptReport !== null}
        onOpenChange={(open) => {
          if (!open) setReceiptReport(null);
        }}
        size="lg"
      >
        {({ close }) =>
          receiptReport ? (
            <>
              <ModalHeader
                icon={RiSparklingLine}
                title="Weekly Report Submitted"
                description={`Thank you, ${receiptReport.fullName}. Your accountability report has been logged for NGYouthSDGs & GIFSEP verification.`}
              />
              <ModalBody>
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-caption-1-medium text-text-tertiary">
                        Reference ID
                      </span>
                      <span className="font-mono text-body-medium text-text-primary">
                        {receiptReport.id}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-caption-1-medium text-text-tertiary">
                        Ambassador & State
                      </span>
                      <span className="text-body-medium text-text-primary">
                        {receiptReport.fullName} · {receiptReport.stateOfResidence}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-caption-1-medium text-text-tertiary">
                        Reporting Week
                      </span>
                      <span className="text-body-medium text-text-primary">
                        {REPORTING_WEEKS.find((w) => w.id === receiptReport.reportingWeek)
                          ?.label ?? receiptReport.reportingWeek}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-caption-1-medium text-text-tertiary">
                        Reach & Interactions
                      </span>
                      <span className="text-body-medium text-text-primary tabular-nums">
                        {(receiptReport.totalViews ?? 0).toLocaleString()} views ·{" "}
                        {(
                          (receiptReport.totalLikes ?? 0) +
                          (receiptReport.totalComments ?? 0) +
                          (receiptReport.totalReposts ?? 0)
                        ).toLocaleString()}{" "}
                        engagements
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="small"
                      leadingIcon={RiFileCopyLine}
                      onClick={handleCopySummary}
                    >
                      Copy Summary
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="small"
                      leadingIcon={RiCalendarCheckLine}
                      onClick={handleDownloadJson}
                    >
                      Download Receipt (.json)
                    </Button>
                    <a
                      href={receiptReport.bestPerformingPostLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-body-2-medium text-accent-600 hover:bg-background-secondary-hover"
                    >
                      <span>Open Best Post</span>
                      <RiExternalLinkLine className="size-3.5" aria-hidden />
                    </a>
                  </div>
                </div>
              </ModalBody>
              <ModalFooter>
                <Button variant="secondary" onClick={close}>
                  Close
                </Button>
                <Button
                  variant="primary"
                  leadingIcon={RiMegaphoneLine}
                  onClick={() => {
                    close();
                    onNavigateSubmissions();
                  }}
                >
                  View in Submissions
                </Button>
              </ModalFooter>
            </>
          ) : null
        }
      </Modal>
    </form>
  );
}

