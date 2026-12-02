"use client";

import type { ReactNode } from "react";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import { Toaster } from "@/components/base/toast/toast";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <DirectionProvider locale="en-US">
      {children}
      <Toaster position="bottom-end" />
    </DirectionProvider>
  );
}

