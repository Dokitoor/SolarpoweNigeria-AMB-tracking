"use client";

import type { ComponentType } from "react";
import {
  RiFacebookCircleLine,
  RiInstagramLine,
  RiLinkedinBoxLine,
  RiTwitterXLine,
} from "@remixicon/react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import type { SocialPlatform } from "@/lib/campaign-engagement";

type IconComponent = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

const PLATFORM_META: Record<
  SocialPlatform,
  {
    icon: IconComponent;
    color: ChipColor;
    label: string;
  }
> = {
  X: {
    icon: RiTwitterXLine,
    color: "gray",
    label: "X",
  },
  LinkedIn: {
    icon: RiLinkedinBoxLine,
    color: "blue",
    label: "LinkedIn",
  },
  Facebook: {
    icon: RiFacebookCircleLine,
    color: "cyan",
    label: "Facebook",
  },
  Instagram: {
    icon: RiInstagramLine,
    color: "purple",
    label: "Instagram",
  },
};

export function PlatformBadge({
  platform,
  compact = false,
}: {
  platform: SocialPlatform;
  compact?: boolean;
}) {
  const meta = PLATFORM_META[platform];
  const Icon = meta.icon;

  return (
    <Chip variant="caption" color={meta.color} className="gap-1 px-2">
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span>{compact && platform === "Instagram" ? "IG" : meta.label}</span>
    </Chip>
  );
}

export function getPlatformIcon(platform: SocialPlatform): IconComponent {
  return PLATFORM_META[platform].icon;
}
