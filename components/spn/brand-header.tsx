"use client";

import {
  RiCheckboxMultipleLine,
  RiFileList3Line,
  RiLogoutBoxRLine,
  RiMegaphoneLine,
  RiShieldUserLine,
  RiTableLine,
  RiUserStarLine,
} from "@remixicon/react";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Badge } from "@/components/base/badges/badge";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import type { PortalSession } from "@/lib/campaign-engagement";
import { cx } from "@/utils/cx";

export type PortalView = "report" | "submissions" | "spn-posts" | "cross-check";

export interface BrandHeaderProps {
  session: PortalSession;
  activeView: PortalView;
  onViewChange: (view: PortalView) => void;
  onSignOut: () => void;
  submissionCount: number;
  spnPostCount: number;
  pendingCrossCheckCount: number;
}

export function BrandHeader({
  session,
  activeView,
  onViewChange,
  onSignOut,
  submissionCount,
  spnPostCount,
  pendingCrossCheckCount,
}: BrandHeaderProps) {
  const isStaff = session.role === "staff";

  return (
    <header className="sticky top-0 z-40 border-b border-separator-border bg-background-primary-default/95 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand lockup: SPN + NGYouthSDGs + GIFSEP */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/logos/spn-logo.png"
              alt="Solar Power Nigeria"
              className="h-8 w-auto shrink-0 object-contain dark:invert"
            />
          </div>

          <span
            aria-hidden
            className="hidden h-6 w-px bg-separator-border sm:block"
          />

          <div className="hidden items-center gap-3 sm:flex">
            <img
              src="/logos/ngyouthsdgs.png"
              alt="NGYouthSDGs — Network of Youth For Sustainable Initiative"
              className="h-6 w-auto shrink-0 object-contain dark:invert dark:hue-rotate-180"
            />
            <img
              src="/logos/gifsef.png"
              alt="GIFSEP — Global Initiative for Food Security and Ecosystem Preservation"
              className="h-7 w-7 shrink-0 object-contain"
            />
          </div>
        </div>

        {/* Navigation & Role Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <SegmentedControl
            aria-label="Portal view"
            selectedKeys={new Set([activeView])}
            onSelectionChange={(keys) => {
              const first = Array.from(keys)[0] as PortalView | undefined;
              if (first) onViewChange(first);
            }}
          >
            {isStaff ? (
              <SegmentedControlItem id="spn-posts" className="gap-1.5">
                <RiMegaphoneLine className="size-4 shrink-0" aria-hidden />
                <span>SPN Posts</span>
                <Badge
                  color={activeView === "spn-posts" ? "primary" : "neutral"}
                  className={cx("ms-0.5")}
                >
                  {spnPostCount}
                </Badge>
              </SegmentedControlItem>
            ) : null}

            {isStaff ? (
              <SegmentedControlItem id="cross-check" className="gap-1.5">
                <RiCheckboxMultipleLine className="size-4 shrink-0" aria-hidden />
                <span>Cross-Check</span>
                <Badge
                  color={activeView === "cross-check" ? "primary" : "neutral"}
                  className={cx("ms-0.5")}
                >
                  {pendingCrossCheckCount}
                </Badge>
              </SegmentedControlItem>
            ) : null}

            <SegmentedControlItem id="report" className="gap-1.5">
              <RiFileList3Line className="size-4 shrink-0" aria-hidden />
              <span>{isStaff ? "Report Form" : "Weekly Report"}</span>
            </SegmentedControlItem>

            <SegmentedControlItem id="submissions" className="gap-1.5">
              <RiTableLine className="size-4 shrink-0" aria-hidden />
              <span>{isStaff ? "Submissions" : "My Submissions"}</span>
              <Badge
                color={activeView === "submissions" ? "primary" : "neutral"}
                className={cx("ms-0.5")}
              >
                {submissionCount}
              </Badge>
            </SegmentedControlItem>
          </SegmentedControl>

          <div className="flex items-center gap-1.5 rounded-full border border-separator-border bg-background-secondary-default py-1 ps-2.5 pe-1">
            {isStaff ? (
              <RiShieldUserLine className="size-3.5 shrink-0 text-accent-600" aria-hidden />
            ) : (
              <RiUserStarLine className="size-3.5 shrink-0 text-accent-600" aria-hidden />
            )}
            <span className="hidden max-w-32 truncate text-caption-1-medium text-text-primary md:inline">
              {session.fullName}
            </span>
            <Chip variant="caption" color={isStaff ? "blue" : "lime"} className="px-1.5 py-0.5">
              {isStaff ? "Staff" : "Ambassador"}
            </Chip>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              aria-label="Sign out"
              leadingIcon={RiLogoutBoxRLine}
              onClick={onSignOut}
              className="rounded-full px-2"
            >
              <span className="hidden sm:inline">Switch</span>
            </Button>
          </div>

          <ThemeToggle appearance="segmented" size="small" />
        </div>
      </div>
    </header>
  );
}
