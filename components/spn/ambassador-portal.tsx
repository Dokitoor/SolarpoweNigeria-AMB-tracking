"use client";

import { useEffect, useMemo, useState } from "react";
import { getLocalTimeZone, today } from "@internationalized/date";
import { toast } from "@/components/base/toast/toast";
import { type PortalView } from "@/components/spn/brand-header";
import { LoginGate } from "@/components/spn/login-gate";
import { PortalSidebar } from "@/components/spn/portal-sidebar";
import { SpnPostsManager } from "@/components/spn/spn-posts-manager";
import { StaffCrosscheckDashboard } from "@/components/spn/staff-crosscheck-dashboard";
import { SubmissionsDashboard } from "@/components/spn/submissions-dashboard";
import { WeeklyReportForm } from "@/components/spn/weekly-report-form";
import {
  SAMPLE_SPN_POSTS,
  SAMPLE_VERIFICATIONS,
  getAmbassadorKey,
  getVerificationKey,
  hasAnyClaim,
  type PortalSession,
  type SpnCampaignPost,
  type StaffPostVerification,
} from "@/lib/campaign-engagement";
import {
  SAMPLE_SUBMITTED_REPORTS,
  createInitialFormData,
  normalizeReportingWeek,
  type AmbassadorReportFormData,
  type SubmittedReport,
} from "@/lib/report-schema";

const DRAFT_STORAGE_KEY = "spn:ambassador-report-draft:v1";
const SUBMISSIONS_STORAGE_KEY = "spn:ambassador-submissions:v1";
const SESSION_STORAGE_KEY = "spn:portal-session:v1";
const SPN_POSTS_STORAGE_KEY = "spn:campaign-posts:v1";
const VERIFICATIONS_STORAGE_KEY = "spn:post-verifications:v1";

function getTodayIso(): string {
  try {
    return today(getLocalTimeZone()).toString();
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function AmbassadorPortal() {
  const [session, setSession] = useState<PortalSession | null>(null);
  const [activeView, setActiveView] = useState<PortalView>("report");
  const [formData, setFormData] = useState<AmbassadorReportFormData>(() =>
    createInitialFormData(getTodayIso()),
  );
  const [reports, setReports] = useState<SubmittedReport[]>(
    SAMPLE_SUBMITTED_REPORTS,
  );
  const [spnPosts, setSpnPosts] = useState<SpnCampaignPost[]>(SAMPLE_SPN_POSTS);
  const [verifications, setVerifications] = useState<
    Record<string, StaffPostVerification>
  >(SAMPLE_VERIFICATIONS);
  const [crossCheckFocus, setCrossCheckFocus] = useState<{
    postId: string | null;
    week: string | null;
  }>({ postId: null, week: null });
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [needsMigration, setNeedsMigration] = useState(false);

  // Hydrate draft & session from localStorage, then sync live data from Supabase via /api/spn/bootstrap
  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        const savedSession = window.localStorage.getItem(SESSION_STORAGE_KEY);
        if (savedSession) {
          const parsedSession = JSON.parse(savedSession) as PortalSession;
          if (
            parsedSession &&
            (parsedSession.role === "ambassador" ||
              parsedSession.role === "staff")
          ) {
            setSession(parsedSession);
            setActiveView(
              parsedSession.role === "staff" ? "cross-check" : "report",
            );
          }
        }

        const savedDraft = window.localStorage.getItem(DRAFT_STORAGE_KEY);
        if (savedDraft) {
          const parsed = JSON.parse(
            savedDraft,
          ) as Partial<AmbassadorReportFormData>;
          setFormData((prev) => ({
            ...prev,
            ...parsed,
            reportingWeek: normalizeReportingWeek(parsed.reportingWeek, "Week 1"),
          }));
        }
      } catch {
        // Ignore localStorage read errors
      }

      try {
        const res = await fetch("/api/spn/bootstrap", { cache: "no-store" });
        if (res.ok && active) {
          const data = (await res.json()) as {
            needsMigration?: boolean;
            posts?: SpnCampaignPost[];
            reports?: SubmittedReport[];
            verifications?: Record<string, StaffPostVerification>;
            staffSession?: PortalSession | null;
          };
          setNeedsMigration(Boolean(data.needsMigration));
          if (Array.isArray(data.posts)) setSpnPosts(data.posts);
          if (Array.isArray(data.reports)) setReports(data.reports);
          if (data.verifications) setVerifications(data.verifications);
          if (data.staffSession) {
            setSession(data.staffSession);
            setActiveView("cross-check");
            try {
              window.localStorage.setItem(
                SESSION_STORAGE_KEY,
                JSON.stringify(data.staffSession),
              );
            } catch {
              // Ignore
            }
          }
        }
      } catch {
        // Fallback to localStorage / seeded defaults if network is unavailable
      } finally {
        if (active) setHydrated(true);
      }
    };

    void init();
    return () => {
      active = false;
    };
  }, []);

  // Auto-save draft silently after hydration
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(formData));
        setLastSavedAt(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        );
      } catch {
        // Ignore storage write errors
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [formData, hydrated]);

  const handleSignIn = (nextSession: PortalSession) => {
    setSession(nextSession);
    try {
      window.localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify(nextSession),
      );
    } catch {
      // Ignore storage errors
    }

    if (nextSession.role === "staff") {
      setActiveView("cross-check");
      return;
    }

    setActiveView("report");
    setFormData((prev) => ({
      ...prev,
      fullName: nextSession.fullName,
      email: nextSession.email,
      whatsappPhone: nextSession.whatsappPhone || prev.whatsappPhone,
      stateOfResidence: nextSession.stateOfResidence || prev.stateOfResidence,
      socialHandles: {
        x: nextSession.handles.x || prev.socialHandles?.x || "",
        linkedin: nextSession.handles.linkedin || prev.socialHandles?.linkedin || "",
        facebook: nextSession.handles.facebook || prev.socialHandles?.facebook || "",
        instagram: nextSession.handles.instagram || prev.socialHandles?.instagram || "",
      },
    }));
  };

  const handleSignOut = () => {
    const wasStaff = session?.role === "staff";
    setSession(null);
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore
    }
    if (wasStaff) {
      void fetch("/api/spn/staff-login", { method: "DELETE" });
    }
  };

  const handleSaveDraft = () => {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(formData));
      setLastSavedAt(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
      toast.success("Draft saved locally", {
        description: "You can return anytime on this browser to finish submitting.",
      });
    } catch {
      toast.error("Could not save draft to browser storage.");
    }
  };

  const handleResetForm = () => {
    const fresh = createInitialFormData(getTodayIso());
    if (session?.role === "ambassador") {
      fresh.fullName = session.fullName;
      fresh.email = session.email;
      fresh.whatsappPhone = session.whatsappPhone;
      fresh.stateOfResidence = session.stateOfResidence;
      fresh.socialHandles = { ...session.handles };
    }
    setFormData(fresh);
    setLastSavedAt(null);
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleSubmitReport = (
    data: AmbassadorReportFormData,
  ): SubmittedReport => {
    const normalizedWeek = normalizeReportingWeek(data.reportingWeek, "Week 1");
    const weekNum = normalizedWeek.replace(/\D/g, "").padStart(2, "0") || "01";
    const weekToken = `W${weekNum}`;
    const suffix = String(Math.floor(100 + Math.random() * 900));
    const submitted: SubmittedReport = {
      ...data,
      reportingWeek: normalizedWeek,
      id: `SPN-${weekToken}-${suffix}`,
      submittedAt: new Date().toISOString(),
      isSample: false,
      source: "form",
    };

    const nextReports = [submitted, ...reports];
    setReports(nextReports);
    try {
      window.localStorage.setItem(
        SUBMISSIONS_STORAGE_KEY,
        JSON.stringify(nextReports),
      );
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }

    void fetch("/api/spn/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reports: [submitted] }),
    }).then(async (res) => {
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error("Saved locally, but cloud sync failed", {
          description: err.error ?? "Check your Supabase connection.",
        });
      }
    });

    const fresh = createInitialFormData(getTodayIso());
    if (session?.role === "ambassador") {
      fresh.fullName = session.fullName;
      fresh.email = session.email;
      fresh.whatsappPhone = data.whatsappPhone || session.whatsappPhone;
      fresh.stateOfResidence = data.stateOfResidence || session.stateOfResidence;
      fresh.socialHandles = { ...data.socialHandles };
    }
    setFormData(fresh);
    setLastSavedAt(null);
    return submitted;
  };

  const handleImportReports = (
    imported: SubmittedReport[],
    mode: "append" | "replace-samples",
  ) => {
    const base =
      mode === "replace-samples"
        ? reports.filter((r) => !r.isSample)
        : reports;
    const nextReports = [...imported, ...base];
    setReports(nextReports);
    try {
      window.localStorage.setItem(
        SUBMISSIONS_STORAGE_KEY,
        JSON.stringify(nextReports),
      );
    } catch {
      // Ignore storage errors
    }
    toast.success(
      `Imported ${imported.length} report${imported.length === 1 ? "" : "s"} from spreadsheet`,
    );
    void fetch("/api/spn/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reports: imported,
        replaceSamples: mode === "replace-samples",
      }),
    }).then(async (res) => {
      if (!res.ok) {
        toast.error("Imported locally, but cloud sync failed");
      }
    });
  };

  const handleAddSpnPosts = (newPosts: SpnCampaignPost[]) => {
    const next = [...newPosts, ...spnPosts];
    setSpnPosts(next);
    try {
      window.localStorage.setItem(SPN_POSTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    void fetch("/api/spn/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ posts: newPosts }),
    }).then(async (res) => {
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error("Could not sync SPN posts to database", {
          description: err.error ?? "Please sign in as Staff again.",
        });
      }
    });
  };

  const handleDeleteSpnPost = (postId: string) => {
    const next = spnPosts.filter((p) => p.id !== postId);
    setSpnPosts(next);
    try {
      window.localStorage.setItem(SPN_POSTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    void fetch(`/api/spn/posts?id=${encodeURIComponent(postId)}`, {
      method: "DELETE",
    }).then(async (res) => {
      if (!res.ok) {
        toast.error("Could not delete post from database");
      }
    });
  };

  const handleUpsertVerification = (verification: StaffPostVerification) => {
    const key = getVerificationKey(
      verification.spnPostId,
      verification.ambassadorKey,
    );
    const next = { ...verifications, [key]: verification };
    setVerifications(next);
    try {
      window.localStorage.setItem(
        VERIFICATIONS_STORAGE_KEY,
        JSON.stringify(next),
      );
    } catch {
      // Ignore
    }
    void fetch("/api/spn/verifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verification }),
    }).then(async (res) => {
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error("Could not save verification to database", {
          description: err.error ?? "Please sign in as Staff again.",
        });
      }
    });
  };

  const visibleSubmissions = useMemo(() => {
    if (!session || session.role === "staff") return reports;
    const sessionKey = getAmbassadorKey(session.email, session.fullName);
    return reports.filter(
      (r) => getAmbassadorKey(r.email, r.fullName) === sessionKey,
    );
  }, [reports, session]);

  const pendingCrossCheckCount = useMemo(() => {
    const validPostIds = new Set(spnPosts.map((p) => p.id));
    let pending = 0;
    const seen = new Set<string>();
    for (const r of reports) {
      if (!r.spnPostEngagements) continue;
      const ambKey = getAmbassadorKey(r.email, r.fullName);
      for (const [postId, claim] of Object.entries(r.spnPostEngagements)) {
        if (!validPostIds.has(postId) || !hasAnyClaim(claim)) continue;
        const verKey = getVerificationKey(postId, ambKey);
        if (seen.has(verKey)) continue;
        seen.add(verKey);
        if (!verifications[verKey]) pending += 1;
      }
    }
    return pending;
  }, [reports, spnPosts, verifications]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background-secondary-default">
        <p className="text-body-medium text-text-secondary">
          Loading Solar Power Nigeria Portal...
        </p>
      </div>
    );
  }

  if (!session) {
    return (
      <LoginGate
        onSignIn={handleSignIn}
        spnPostCount={spnPosts.length}
        submissionCount={reports.length}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background-secondary-default lg:flex-row">
      <PortalSidebar
        session={session}
        activeView={activeView}
        onViewChange={setActiveView}
        onSignOut={handleSignOut}
        submissionCount={visibleSubmissions.length}
        spnPostCount={spnPosts.length}
        pendingCrossCheckCount={pendingCrossCheckCount}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {needsMigration && session.role === "staff" ? (
            <div className="mb-5 rounded-2xl border border-border-button-default bg-status-yellow-background px-4 py-3 text-body-2-medium text-status-yellow-text">
              Supabase project <strong>ngyouthsdgs-reporting</strong> is active, but the{" "}
              <code className="font-mono">spn_posts</code> /{" "}
              <code className="font-mono">spn_reports</code> /{" "}
              <code className="font-mono">spn_verifications</code> tables haven&apos;t been created yet. Run{" "}
              <code className="font-mono">supabase/migrations/20261202_spn_portal.sql</code> in the Supabase SQL Editor to enable multi-device sync.
            </div>
          ) : null}
          {activeView === "spn-posts" && session.role === "staff" ? (
            <SpnPostsManager
              spnPosts={spnPosts}
              reports={reports}
              verifications={verifications}
              staffName={session.fullName}
              onAddPosts={handleAddSpnPosts}
              onDeletePost={handleDeleteSpnPost}
              onJumpToCrossCheck={(postId, week) => {
                setCrossCheckFocus({ postId, week });
                setActiveView("cross-check");
              }}
            />
          ) : activeView === "cross-check" && session.role === "staff" ? (
            <StaffCrosscheckDashboard
              spnPosts={spnPosts}
              reports={reports}
              verifications={verifications}
              staffName={session.fullName}
              initialPostId={crossCheckFocus.postId}
              initialWeek={crossCheckFocus.week}
              onUpsertVerification={handleUpsertVerification}
              onGoToPostsManager={() => setActiveView("spn-posts")}
            />
          ) : activeView === "submissions" ? (
            <SubmissionsDashboard
              reports={visibleSubmissions}
              spnPosts={spnPosts}
              verifications={verifications}
              viewerRole={session.role}
              onCreateNew={() => setActiveView("report")}
              onImportReports={handleImportReports}
            />
          ) : (
            <WeeklyReportForm
              formData={formData}
              spnPosts={spnPosts}
              onChange={setFormData}
              onSaveDraft={handleSaveDraft}
              onResetForm={handleResetForm}
              onSubmitReport={handleSubmitReport}
              onNavigateSubmissions={() => setActiveView("submissions")}
              lastSavedAt={lastSavedAt}
            />
          )}
        </main>

        <footer className="border-t border-separator-border bg-background-primary-default py-5">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 text-center sm:flex-row sm:px-6 sm:text-start">
            <p className="text-caption-1-regular text-text-secondary">
              Solar Power Nigeria (SPN) Social Media Ambassador Accountability Portal · NGYouthSDGs &amp; GIFSEP
            </p>
            <div className="flex items-center gap-3">
              <img
                src="/logos/spn-logo.png"
                alt="Solar Power Nigeria"
                className="h-5 w-auto object-contain opacity-80 dark:invert"
              />
              <img
                src="/logos/ngyouthsdgs.png"
                alt="NGYouthSDGs"
                className="h-4 w-auto object-contain opacity-80 dark:invert dark:hue-rotate-180"
              />
              <img
                src="/logos/gifsef.png"
                alt="GIFSEP"
                className="h-5 w-5 object-contain opacity-80"
              />
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
