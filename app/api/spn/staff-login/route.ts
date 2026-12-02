import { NextResponse } from "next/server";
import {
  clearStaffSessionCookie,
  getStaffAccessCode,
  setStaffSessionCookie,
} from "@/lib/supabase-server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      title?: string;
      passcode?: string;
    };

    const fullName = (body.fullName ?? "").trim();
    const email = (body.email ?? "").trim();
    const title = (body.title ?? "Campaign Verification Lead").trim();
    const passcode = (body.passcode ?? "").trim();

    if (!fullName || !email) {
      return NextResponse.json(
        { error: "Staff name and email are required." },
        { status: 400 },
      );
    }

    if (passcode !== getStaffAccessCode()) {
      return NextResponse.json(
        { error: "Invalid staff access passcode." },
        { status: 401 },
      );
    }

    await setStaffSessionCookie({
      fullName,
      email,
      title,
      iat: Date.now(),
    });

    return NextResponse.json({
      ok: true,
      session: {
        role: "staff" as const,
        fullName,
        email,
        title,
        loggedInAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to verify staff login right now.",
      },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  await clearStaffSessionCookie();
  return NextResponse.json({ ok: true });
}
