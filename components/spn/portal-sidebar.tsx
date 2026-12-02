"use client";

import { useState, type ComponentType } from "react";
import {
  RiCheckboxMultipleLine,
  RiCloseLine,
  RiFileList3Line,
  RiLogoutBoxRLine,
  RiMegaphoneLine,
  RiMenuLine,
  RiShieldUserLine,
  RiTableLine,
  RiTimeLine,
  RiUserStarLine,
} from "@remixicon/react";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Badge } from "@/components/base/badges/badge";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Divider } from "@/components/base/divider/divider";
import type { PortalView } from "@/components/spn/brand-header";
import type { PortalSession } from "@/lib/campaign-engagement";
import { cx } from "@/utils/cx";

type IconComponent = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

interface NavItem {
  id: PortalView;
  label: string;
  icon: IconComponent;
  badge?: number;
}

export interface PortalSidebarProps {
  session: PortalSession;
  activeView: PortalView;
  onViewChange: (view: PortalView) => void;
  onSignOut: () => void;
  submissionCount: number;
  spnPostCount: number;
  pendingCrossCheckCount: number;
}

export function PortalSidebar({
  session,
  activeView,
  onViewChange,
  onSignOut,
  submissionCount,
  spnPostCount,
  pendingCrossCheckCount,
}: PortalSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isStaff = session.role === "staff";

  const navItems: NavItem[] = isStaff
    ? [
        {
          id: "cross-check",
          label: "Cross-Check & Payouts",
          icon: RiCheckboxMultipleLine,
          badge: pendingCrossCheckCount,
        },
        {
          id: "spn-posts",
          label: "SPN Campaign Posts",
          icon: RiMegaphoneLine,
          badge: spnPostCount,
        },
        {
          id: "submissions",
          label: "All Submissions",
          icon: RiTableLine,
          badge: submissionCount,
        },
        {
          id: "report",
          label: "Weekly Report Form",
          icon: RiFileList3Line,
        },
      ]
    : [
        {
          id: "report",
          label: "Weekly Report",
          icon: RiFileList3Line,
        },
        {
          id: "submissions",
          label: "My Submissions",
          icon: RiTableLine,
          badge: submissionCount,
        },
      ];

  const handleSelect = (view: PortalView) => {
    onViewChange(view);
    setMobileOpen(false);
  };

  const renderSidebarBody = () => (
    <div className="flex h-full flex-col justify-between gap-6 p-4">
      <div className="flex flex-col gap-5">
        {/* Brand Lockup */}
        <div className="flex items-center justify-between gap-2 px-2 pt-1">
          <div className="flex items-center gap-2.5">
            <img
              src="/logos/spn-logo.png"
              alt="Solar Power Nigeria"
              className="h-8 w-auto object-contain dark:invert"
            />
          </div>
          {mobileOpen ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              aria-label="Close navigation"
              leadingIcon={RiCloseLine}
              onClick={() => setMobileOpen(false)}
              className="lg:hidden"
            />
          ) : null}
        </div>

        {/* Partner strip */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-separator-border bg-background-secondary-default px-3 py-2">
          <img
            src="/logos/ngyouthsdgs.png"
            alt="NGYouthSDGs"
            className="h-4 w-auto object-contain opacity-85 dark:invert dark:hue-rotate-180"
          />
          <span aria-hidden className="h-3.5 w-px bg-separator-border" />
          <img
            src="/logos/gifsef.png"
            alt="GIFSEP"
            className="h-5 w-5 object-contain opacity-85"
          />
          <span className="ms-auto text-caption-2-medium text-text-tertiary">
            SPN Portal
          </span>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Portal navigation" className="flex flex-col gap-1">
          <span className="px-2.5 pb-1 text-caption-2-semibold uppercase tracking-wider text-text-tertiary">
            {isStaff ? "Staff Workspace" : "Ambassador"}
          </span>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={cx(
                  "flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-start text-body-2-medium transition-colors duration-150",
                  "outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                  active
                    ? "bg-accent-50 text-accent-700 dark:bg-accent-950/60 dark:text-accent-300"
                    : "text-text-secondary hover:bg-background-secondary-hover hover:text-text-primary",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    className={cx(
                      "size-4 shrink-0",
                      active
                        ? "text-accent-600 dark:text-accent-300"
                        : "text-foreground-icon-secondary",
                    )}
                    aria-hidden
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined ? (
                  <Badge color={active ? "primary" : "neutral"}>
                    {item.badge}
                  </Badge>
                ) : null}
              </button>
            );
          })}
        </nav>

        {!isStaff ? (
          <div className="flex items-center gap-2 rounded-2xl bg-status-orange-background px-3 py-2 text-caption-1-medium text-status-orange-text">
            <RiTimeLine className="size-3.5 shrink-0" aria-hidden />
            <span>Reports due Sundays · 11:59 PM WAT</span>
          </div>
        ) : null}
      </div>

      {/* Bottom Profile + Theme + Sign Out */}
      <div className="flex flex-col gap-3">
        <Divider />

        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-caption-1-medium text-text-tertiary">Theme</span>
          <ThemeToggle appearance="segmented" size="small" />
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-background-primary-default text-accent-600">
                {isStaff ? (
                  <RiShieldUserLine className="size-4" aria-hidden />
                ) : (
                  <RiUserStarLine className="size-4" aria-hidden />
                )}
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-body-2-semibold text-text-primary">
                  {session.fullName}
                </span>
                <span className="truncate text-caption-1-regular text-text-tertiary">
                  {session.email}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Chip variant="caption" color={isStaff ? "blue" : "lime"}>
              {isStaff ? "Staff" : "Ambassador"}
            </Chip>
            <Button
              type="button"
              variant="secondary"
              size="xs"
              leadingIcon={RiLogoutBoxRLine}
              onClick={onSignOut}
            >
              Switch Account
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  const activeLabel =
    navItems.find((item) => item.id === activeView)?.label ?? "SPN Portal";

  return (
    <>
      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-separator-border bg-background-primary-default/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button
            type="button"
            variant="secondary"
            size="small"
            aria-label="Open navigation menu"
            leadingIcon={RiMenuLine}
            onClick={() => setMobileOpen(true)}
          />
          <img
            src="/logos/spn-logo.png"
            alt="Solar Power Nigeria"
            className="h-6 w-auto shrink-0 object-contain dark:invert"
          />
          <span className="truncate text-body-2-semibold text-text-primary">
            {activeLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Chip variant="caption" color={isStaff ? "blue" : "lime"}>
            {isStaff ? "Staff" : "Ambassador"}
          </Chip>
          <ThemeToggle appearance="segmented" size="small" />
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-background-overlay/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-e border-separator-border bg-background-primary-default shadow-card">
            {renderSidebarBody()}
          </aside>
        </div>
      ) : null}

      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 border-e border-separator-border bg-background-primary-default lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderSidebarBody()}
        </div>
      </aside>
    </>
  );
}
