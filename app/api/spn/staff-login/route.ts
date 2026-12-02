import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  clearStaffSessionCookie,
  getStaffInviteCode,
  hashStaffPassword,
  setStaffSessionCookie,
  supabaseRest,
  verifyStaffPassword,
  type SpnStaffUserRow,
} from "@/lib/supabase-server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      mode?: "login" | "signup";
      fullName?: string;
      email?: string;
      title?: string;
      password?: string;
      inviteCode?: string;
    };

    const mode = body.mode === "signup" ? "signup" : "login";
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Work email and password are required." },
        { status: 400 },
      );
    }

    if (mode === "signup") {
      const fullName = (body.fullName ?? "").trim();
      const title = (body.title ?? "Campaign Staff").trim() || "Campaign Staff";
      const inviteCode = (body.inviteCode ?? "").trim();

      if (!fullName) {
        return NextResponse.json(
          { error: "Full name is required to create a staff account." },
          { status: 400 },
        );
      }

      if (password.length < 8) {
        return NextResponse.json(
          { error: "Choose a password with at least 8 characters." },
          { status: 400 },
        );
      }

      const expectedInvite = getStaffInviteCode();
      if (!expectedInvite) {
        return NextResponse.json(
          {
            error:
              "STAFF_ACCESS_CODE is not configured on the server yet. Add it in Netlify Environment Variables.",
          },
          { status: 500 },
        );
      }

      if (inviteCode !== expectedInvite) {
        return NextResponse.json(
          { error: "Invalid organization invite code." },
          { status: 401 },
        );
      }

      // Check if email already exists
      const existing = await supabaseRest<SpnStaffUserRow[]>(
        `spn_staff_users?email=eq.${encodeURIComponent(email)}&select=id,email`,
      );
      if (existing && existing.length > 0) {
        return NextResponse.json(
          {
            error:
              "A staff account with this email already exists. Switch to Staff Sign In.",
          },
          { status: 409 },
        );
      }

      const newStaff: SpnStaffUserRow = {
        id: crypto.randomUUID(),
        full_name: fullName,
        email,
        role_title: title,
        password_hash: hashStaffPassword(password),
        created_at: new Date().toISOString(),
      };

      const inserted = await supabaseRest<SpnStaffUserRow[]>(
        "spn_staff_users",
        {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify([newStaff]),
        },
      );

      const created = inserted?.[0] ?? newStaff;

      await setStaffSessionCookie({
        staffId: created.id,
        fullName: created.full_name,
        email: created.email,
        title: created.role_title,
        iat: Date.now(),
      });

      return NextResponse.json({
        ok: true,
        session: {
          role: "staff" as const,
          staffId: created.id,
          fullName: created.full_name,
          email: created.email,
          title: created.role_title,
          loggedInAt: new Date().toISOString(),
        },
      });
    }

    // mode === "login"
    const found = await supabaseRest<SpnStaffUserRow[]>(
      `spn_staff_users?email=eq.${encodeURIComponent(email)}&select=*&limit=1`,
    );
    const staff = found?.[0];

    if (!staff || !verifyStaffPassword(password, staff.password_hash)) {
      return NextResponse.json(
        { error: "Incorrect email or password." },
        { status: 401 },
      );
    }

    await setStaffSessionCookie({
      staffId: staff.id,
      fullName: staff.full_name,
      email: staff.email,
      title: staff.role_title,
      iat: Date.now(),
    });

    return NextResponse.json({
      ok: true,
      session: {
        role: "staff" as const,
        staffId: staff.id,
        fullName: staff.full_name,
        email: staff.email,
        title: staff.role_title,
        loggedInAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Unable to process staff authentication.";
    if (message.includes("PGRST205") || message.includes("spn_staff_users")) {
      return NextResponse.json(
        {
          error:
            "Staff accounts table (spn_staff_users) has not been created in Supabase yet. Run the SQL migration first.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE() {
  await clearStaffSessionCookie();
  return NextResponse.json({ ok: true });
}
