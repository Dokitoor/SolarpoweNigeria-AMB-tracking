"use client";

import { useState } from "react";
import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiBriefcaseLine,
  RiFacebookCircleLine,
  RiInstagramLine,
  RiKeyLine,
  RiLinkedinBoxLine,
  RiLockPasswordLine,
  RiMailLine,
  RiMapPinLine,
  RiPhoneLine,
  RiShieldUserLine,
  RiTwitterXLine,
  RiUser3Line,
  RiUserAddLine,
  RiUserStarLine,
} from "@remixicon/react";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { ComboBox, ComboBoxItem } from "@/components/base/combobox/combobox";
import { Divider } from "@/components/base/divider/divider";
import { HintText } from "@/components/base/input/hint-text";
import { Input } from "@/components/base/input/input";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { toast } from "@/components/base/toast/toast";
import type { PortalSession, SocialHandles } from "@/lib/campaign-engagement";
import { NIGERIAN_STATES, isValidEmail } from "@/lib/report-schema";
import { cx } from "@/utils/cx";

const STATE_ITEMS = NIGERIAN_STATES.map((name) => ({ id: name, name }));

export interface LoginGateProps {
  onSignIn: (session: PortalSession) => void;
  spnPostCount: number;
  submissionCount: number;
}

export function LoginGate({
  onSignIn,
  spnPostCount,
  submissionCount,
}: LoginGateProps) {
  const [selectedRole, setSelectedRole] = useState<
    "ambassador" | "staff" | null
  >(null);

  // Ambassador fields
  const [ambName, setAmbName] = useState("");
  const [ambEmail, setAmbEmail] = useState("");
  const [ambPhone, setAmbPhone] = useState("");
  const [ambState, setAmbState] = useState("");
  const [showHandles, setShowHandles] = useState(false);
  const [handles, setHandles] = useState<SocialHandles>({
    x: "",
    linkedin: "",
    facebook: "",
    instagram: "",
  });
  const [ambError, setAmbError] = useState<string | null>(null);

  // Staff login / signup fields
  const [staffMode, setStaffMode] = useState<"login" | "signup">("login");
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffTitle, setStaffTitle] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffInviteCode, setStaffInviteCode] = useState("");
  const [staffError, setStaffError] = useState<string | null>(null);
  const [staffLoading, setStaffLoading] = useState(false);

  const handleAmbassadorSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!ambName.trim()) {
      setAmbError("Enter your full name to continue.");
      return;
    }
    if (!ambEmail.trim() || !isValidEmail(ambEmail)) {
      setAmbError(
        "Enter a valid email address so your reports and payouts stay linked.",
      );
      return;
    }
    setAmbError(null);
    onSignIn({
      role: "ambassador",
      fullName: ambName.trim(),
      email: ambEmail.trim(),
      whatsappPhone: ambPhone.trim(),
      stateOfResidence: ambState.trim(),
      handles: {
        x: handles.x?.trim() ?? "",
        linkedin: handles.linkedin?.trim() ?? "",
        facebook: handles.facebook?.trim() ?? "",
        instagram: handles.instagram?.trim() ?? "",
      },
      loggedInAt: new Date().toISOString(),
    });
    toast.success(`Signed in as ${ambName.trim()}`);
  };

  const handleStaffSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStaffError(null);

    if (staffMode === "signup" && !staffName.trim()) {
      setStaffError("Enter your full name.");
      return;
    }
    if (!staffEmail.trim() || !isValidEmail(staffEmail)) {
      setStaffError("Enter a valid work email address.");
      return;
    }
    if (!staffPassword) {
      setStaffError("Enter your password.");
      return;
    }
    if (staffMode === "signup" && staffPassword.length < 8) {
      setStaffError("Password must be at least 8 characters.");
      return;
    }
    if (staffMode === "signup" && !staffInviteCode.trim()) {
      setStaffError("Enter your SPN organization invite code.");
      return;
    }

    setStaffLoading(true);
    try {
      const res = await fetch("/api/spn/staff-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          staffMode === "signup"
            ? {
                mode: "signup",
                fullName: staffName.trim(),
                email: staffEmail.trim(),
                title: staffTitle.trim() || "Campaign Staff",
                password: staffPassword,
                inviteCode: staffInviteCode.trim(),
              }
            : {
                mode: "login",
                email: staffEmail.trim(),
                password: staffPassword,
              },
        ),
      });
      const json = (await res.json()) as {
        error?: string;
        session?: PortalSession;
      };
      if (!res.ok || !json.session) {
        setStaffError(json.error ?? "Unable to sign in.");
        return;
      }
      onSignIn(json.session);
      toast.success(
        staffMode === "signup"
          ? "Staff account created & signed in"
          : `Welcome back, ${json.session.fullName}`,
      );
    } catch {
      setStaffError("Network error connecting to the server. Please try again.");
    } finally {
      setStaffLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background-secondary-default">
      {/* Minimal top bar */}
      <header className="px-4 pt-5 sm:px-8">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/logos/spn-logo.png"
              alt="Solar Power Nigeria"
              className="h-8 w-auto object-contain dark:invert"
            />
            <span
              aria-hidden
              className="hidden h-5 w-px bg-separator-border sm:block"
            />
            <img
              src="/logos/ngyouthsdgs.png"
              alt="NGYouthSDGs"
              className="hidden h-5 w-auto object-contain opacity-85 sm:block dark:invert dark:hue-rotate-180"
            />
            <img
              src="/logos/gifsef.png"
              alt="GIFSEP"
              className="hidden h-6 w-6 object-contain opacity-85 sm:block"
            />
          </div>
          <ThemeToggle appearance="segmented" size="small" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6">
        <section className="w-full rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-card sm:p-9">
          {selectedRole === null ? (
            <div className="flex flex-col gap-7">
              <div className="flex flex-col items-center gap-2 text-center">
                <Chip variant="caption" color="lime" className="px-2.5">
                  Solar Power Nigeria · NGYouthSDGs × GIFSEP
                </Chip>
                <h1 className="text-title-1-semibold text-text-primary">
                  Welcome to the SPN Campaign Portal
                </h1>
                <p className="max-w-md text-body-regular text-text-secondary">
                  Select your role below to submit your weekly accountability report or manage campaign verification.
                </p>
              </div>

              {/* Two big role buttons */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setSelectedRole("ambassador")}
                  className={cx(
                    "group flex flex-col items-start justify-between gap-5 rounded-3xl border border-border-button-default bg-background-secondary-default p-6 text-start transition-all duration-150",
                    "hover:border-accent-500 hover:bg-background-primary-hover",
                    "outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-status-lime-background text-status-lime-text">
                      <RiUserStarLine className="size-6" aria-hidden />
                    </span>
                    <RiArrowRightLine
                      className="size-5 text-foreground-icon-tertiary transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-accent-600"
                      aria-hidden
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-title-3-semibold text-text-primary">
                      Ambassador Login
                    </span>
                    <span className="text-body-2-regular text-text-secondary">
                      Submit your weekly report, upload OCR screenshots, and tick SPN posts you liked, commented on, or reshared.
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedRole("staff")}
                  className={cx(
                    "group flex flex-col items-start justify-between gap-5 rounded-3xl border border-border-button-default bg-background-secondary-default p-6 text-start transition-all duration-150",
                    "hover:border-accent-500 hover:bg-background-primary-hover",
                    "outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-status-blue-background text-status-blue-text">
                      <RiShieldUserLine className="size-6" aria-hidden />
                    </span>
                    <RiArrowRightLine
                      className="size-5 text-foreground-icon-tertiary transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-accent-600"
                      aria-hidden
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-title-3-semibold text-text-primary">
                      Staff Team Login
                    </span>
                    <span className="text-body-2-regular text-text-secondary">
                      Sign in or create your staff account to post weekly SPN links, cross-check handles, and verify payouts.
                    </span>
                  </div>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 border-t border-separator-border pt-4 text-caption-1-regular text-text-tertiary tabular-nums">
                <span>{spnPostCount} SPN posts logged</span>
                <span>·</span>
                <span>{submissionCount} reports submitted</span>
                <span>·</span>
                <span>X · LinkedIn · Facebook · Instagram</span>
              </div>
            </div>
          ) : selectedRole === "ambassador" ? (
            <form onSubmit={handleAmbassadorSubmit} className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="small"
                  leadingIcon={RiArrowLeftLine}
                  onClick={() => {
                    setSelectedRole(null);
                    setAmbError(null);
                  }}
                >
                  Change role
                </Button>
                <Chip variant="caption" color="lime" className="gap-1.5 px-2.5">
                  <RiUserStarLine className="size-3.5" aria-hidden />
                  <span>Ambassador</span>
                </Chip>
              </div>

              <div className="flex flex-col gap-1">
                <h1 className="text-title-2-semibold text-text-primary">
                  Ambassador Sign In
                </h1>
                <p className="text-body-regular text-text-secondary">
                  Enter your details to pre-fill your weekly report and track your SPN post engagements.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  placeholder="Enter your full name"
                  leadingIcon={RiUser3Line}
                  isRequired
                  value={ambName}
                  onChange={setAmbName}
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@example.com"
                  leadingIcon={RiMailLine}
                  isRequired
                  value={ambEmail}
                  onChange={setAmbEmail}
                />
                <Input
                  label="WhatsApp Number"
                  type="tel"
                  placeholder="+234 800 000 0000"
                  leadingIcon={RiPhoneLine}
                  value={ambPhone}
                  onChange={setAmbPhone}
                />
                <ComboBox
                  label="State Chapter"
                  placeholder="Select state..."
                  leadingIcon={RiMapPinLine}
                  defaultItems={STATE_ITEMS}
                  selectedKey={ambState || null}
                  onSelectionChange={(k) => setAmbState(k ? String(k) : "")}
                >
                  {(item) => (
                    <ComboBoxItem id={item.id} textValue={item.name}>
                      {item.name}
                    </ComboBoxItem>
                  )}
                </ComboBox>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setShowHandles((s) => !s)}
                  className="flex w-fit items-center gap-1.5 text-caption-1-semibold text-accent-600 hover:underline"
                >
                  <span>
                    {showHandles
                      ? "Hide social media handles"
                      : "+ Add your X, LinkedIn, FB & IG handles (for payout verification)"}
                  </span>
                </button>

                {showHandles ? (
                  <div className="grid grid-cols-1 gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4 sm:grid-cols-2">
                    <Input
                      label="X (Twitter)"
                      placeholder="@yourhandle"
                      leadingIcon={RiTwitterXLine}
                      size="small"
                      value={handles.x ?? ""}
                      onChange={(v) => setHandles((h) => ({ ...h, x: v }))}
                    />
                    <Input
                      label="LinkedIn"
                      placeholder="Profile name or /in/handle"
                      leadingIcon={RiLinkedinBoxLine}
                      size="small"
                      value={handles.linkedin ?? ""}
                      onChange={(v) => setHandles((h) => ({ ...h, linkedin: v }))}
                    />
                    <Input
                      label="Facebook"
                      placeholder="Facebook profile name"
                      leadingIcon={RiFacebookCircleLine}
                      size="small"
                      value={handles.facebook ?? ""}
                      onChange={(v) => setHandles((h) => ({ ...h, facebook: v }))}
                    />
                    <Input
                      label="Instagram"
                      placeholder="@yourhandle"
                      leadingIcon={RiInstagramLine}
                      size="small"
                      value={handles.instagram ?? ""}
                      onChange={(v) => setHandles((h) => ({ ...h, instagram: v }))}
                    />
                  </div>
                ) : null}
              </div>

              {ambError ? <HintText isInvalid>{ambError}</HintText> : null}

              <Divider />

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  trailingIcon={RiArrowRightLine}
                >
                  Enter Ambassador Portal
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleStaffSubmit} className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="small"
                  leadingIcon={RiArrowLeftLine}
                  onClick={() => {
                    setSelectedRole(null);
                    setStaffError(null);
                  }}
                >
                  Change role
                </Button>
                <Chip variant="caption" color="blue" className="gap-1.5 px-2.5">
                  <RiShieldUserLine className="size-3.5" aria-hidden />
                  <span>SPN Staff</span>
                </Chip>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h1 className="text-title-2-semibold text-text-primary">
                    {staffMode === "login"
                      ? "Staff Account Sign In"
                      : "Create Staff Account"}
                  </h1>
                  <p className="text-body-regular text-text-secondary">
                    {staffMode === "login"
                      ? "Sign in with your personal SPN staff email and password."
                      : "Register your own staff login using the organization invite code."}
                  </p>
                </div>

                <SegmentedControl
                  aria-label="Staff authentication mode"
                  selectedKeys={new Set([staffMode])}
                  onSelectionChange={(keys) => {
                    const next = Array.from(keys)[0] as
                      | "login"
                      | "signup"
                      | undefined;
                    if (next) {
                      setStaffMode(next);
                      setStaffError(null);
                    }
                  }}
                >
                  <SegmentedControlItem id="login">
                    Sign In
                  </SegmentedControlItem>
                  <SegmentedControlItem id="signup" className="gap-1.5">
                    <RiUserAddLine className="size-3.5" aria-hidden />
                    <span>Sign Up</span>
                  </SegmentedControlItem>
                </SegmentedControl>
              </div>

              {staffMode === "signup" ? (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <Input
                    label="Full Name"
                    placeholder="Your full name"
                    leadingIcon={RiUser3Line}
                    isRequired
                    value={staffName}
                    onChange={setStaffName}
                  />
                  <Input
                    label="Role / Title"
                    placeholder="e.g. Campaign Coordinator"
                    leadingIcon={RiBriefcaseLine}
                    value={staffTitle}
                    onChange={setStaffTitle}
                  />
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Work Email"
                  type="email"
                  placeholder="you@solarpowernigeria.ng"
                  leadingIcon={RiMailLine}
                  isRequired
                  value={staffEmail}
                  onChange={setStaffEmail}
                />
                <Input
                  label={staffMode === "signup" ? "Create Password" : "Password"}
                  type="password"
                  placeholder={
                    staffMode === "signup"
                      ? "Minimum 8 characters"
                      : "Enter your password"
                  }
                  leadingIcon={RiLockPasswordLine}
                  isRequired
                  value={staffPassword}
                  onChange={setStaffPassword}
                />
              </div>

              {staffMode === "signup" ? (
                <Input
                  label="Organization Invite Code"
                  type="password"
                  placeholder="Enter your SPN team invite code"
                  leadingIcon={RiKeyLine}
                  isRequired
                  value={staffInviteCode}
                  onChange={setStaffInviteCode}
                  hint="Ask your campaign lead for the organization invite code to activate a staff account."
                />
              ) : null}

              {staffError ? <HintText isInvalid>{staffError}</HintText> : null}

              <Divider />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStaffMode(staffMode === "login" ? "signup" : "login");
                    setStaffError(null);
                  }}
                  className="text-body-2-medium text-accent-600 hover:underline"
                >
                  {staffMode === "login"
                    ? "First time here? Create your staff account"
                    : "Already have a staff account? Sign in"}
                </button>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={staffLoading}
                  trailingIcon={RiArrowRightLine}
                >
                  {staffLoading
                    ? "Please wait..."
                    : staffMode === "signup"
                      ? "Create Staff Account"
                      : "Sign In to Staff Workspace"}
                </Button>
              </div>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
