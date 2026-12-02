"use client";

import { useState } from "react";
import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiFacebookCircleLine,
  RiInstagramLine,
  RiKeyLine,
  RiLinkedinBoxLine,
  RiMailLine,
  RiMapPinLine,
  RiPhoneLine,
  RiShieldUserLine,
  RiTwitterXLine,
  RiUser3Line,
  RiUserStarLine,
} from "@remixicon/react";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { ComboBox, ComboBoxItem } from "@/components/base/combobox/combobox";
import { Divider } from "@/components/base/divider/divider";
import { HintText } from "@/components/base/input/hint-text";
import { Input } from "@/components/base/input/input";
import { toast } from "@/components/base/toast/toast";
import {
  DEMO_AMBASSADOR_PRESETS,
  type DemoAmbassadorPreset,
  type PortalSession,
  type SocialHandles,
} from "@/lib/campaign-engagement";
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

  // Staff fields
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffCode, setStaffCode] = useState("");
  const [staffError, setStaffError] = useState<string | null>(null);
  const [staffLoading, setStaffLoading] = useState(false);

  const applyPresetAmbassador = (preset: DemoAmbassadorPreset) => {
    setAmbName(preset.fullName);
    setAmbEmail(preset.email);
    setAmbPhone(preset.whatsappPhone);
    setAmbState(preset.stateOfResidence);
    setHandles({ ...preset.handles });
    setShowHandles(true);
    setAmbError(null);
  };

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

  const submitStaffLogin = async (payload: {
    fullName: string;
    email: string;
    passcode: string;
  }) => {
    setStaffLoading(true);
    setStaffError(null);
    try {
      const res = await fetch("/api/spn/staff-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: payload.fullName,
          email: payload.email,
          title: "Campaign Verification Lead",
          passcode: payload.passcode,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        session?: PortalSession;
      };
      if (!res.ok || !json.session) {
        setStaffError(json.error ?? "Unable to verify staff passcode.");
        return;
      }
      onSignIn(json.session);
      toast.success("Signed in to Staff Workspace");
    } catch {
      setStaffError("Network error verifying staff login. Please try again.");
    } finally {
      setStaffLoading(false);
    }
  };

  const handleStaffSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!staffName.trim()) {
      setStaffError("Enter your staff name.");
      return;
    }
    if (!staffEmail.trim() || !isValidEmail(staffEmail)) {
      setStaffError("Enter a valid staff email address.");
      return;
    }
    if (!staffCode.trim()) {
      setStaffError("Enter the staff access passcode.");
      return;
    }
    await submitStaffLogin({
      fullName: staffName.trim(),
      email: staffEmail.trim(),
      passcode: staffCode.trim(),
    });
  };

  const handleDemoStaffSignIn = async () => {
    await submitStaffLogin({
      fullName: "SPN Campaign Desk",
      email: "campaigns@solarpowernigeria.ng",
      passcode: "SPN-STAFF-2026",
    });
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
                  Select your role below to log weekly reports, track campaign posts, or verify ambassador engagements.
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
                      Submit your weekly report, upload OCR screenshots, and check off SPN posts you liked, commented on, or reshared.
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
                      Drop weekly Solar Power Nigeria posts across X, LinkedIn, FB &amp; IG, cross-check accounts, and verify payouts.
                    </span>
                  </div>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 border-t border-separator-border pt-4 text-caption-1-regular text-text-tertiary tabular-nums">
                <span>{spnPostCount} SPN posts logged</span>
                <span>·</span>
                <span>{submissionCount} reports on record</span>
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
                  Sign in as an Ambassador
                </h1>
                <p className="text-body-regular text-text-secondary">
                  Enter your details or pick a sample ambassador below to pre-fill your weekly report.
                </p>
              </div>

              {/* Sample presets */}
              <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-background-secondary-default p-3">
                <span className="text-caption-1-semibold text-text-secondary">
                  Sample accounts:
                </span>
                {DEMO_AMBASSADOR_PRESETS.map((preset) => (
                  <Button
                    key={preset.email}
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => applyPresetAmbassador(preset)}
                  >
                    {preset.fullName}
                  </Button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  placeholder="e.g. Chidinma Okafor"
                  leadingIcon={RiUser3Line}
                  isRequired
                  value={ambName}
                  onChange={setAmbName}
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="ambassador@example.ng"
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

              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h1 className="text-title-2-semibold text-text-primary">
                    Sign in to Staff Workspace
                  </h1>
                  <p className="text-body-regular text-text-secondary">
                    Log SPN campaign posts and cross-check ambassador engagements.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="small"
                  disabled={staffLoading}
                  onClick={handleDemoStaffSignIn}
                >
                  1-Click Demo Staff
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Staff Name"
                  placeholder="e.g. Sadiq Abdullahi"
                  leadingIcon={RiUser3Line}
                  isRequired
                  value={staffName}
                  onChange={setStaffName}
                />
                <Input
                  label="Staff Email"
                  type="email"
                  placeholder="name@solarpowernigeria.ng"
                  leadingIcon={RiMailLine}
                  isRequired
                  value={staffEmail}
                  onChange={setStaffEmail}
                />
              </div>

              <Input
                label="Staff Access Passcode"
                type="password"
                placeholder="Enter staff code"
                leadingIcon={RiKeyLine}
                isRequired
                value={staffCode}
                onChange={setStaffCode}
                hint="Verified securely on the server against STAFF_ACCESS_CODE."
              />

              {staffError ? <HintText isInvalid>{staffError}</HintText> : null}

              <Divider />

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={staffLoading}
                  trailingIcon={RiArrowRightLine}
                >
                  {staffLoading ? "Verifying..." : "Enter Staff Workspace"}
                </Button>
              </div>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
