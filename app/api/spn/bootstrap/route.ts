import { NextResponse } from "next/server";
import {
  getVerificationKey,
  type StaffPostVerification,
} from "@/lib/campaign-engagement";
import {
  getVerifiedStaffFromCookies,
  mapPostFromRow,
  mapVerificationFromRow,
  supabaseRest,
  type SpnPostRow,
  type SpnReportRow,
  type SpnVerificationRow,
} from "@/lib/supabase-server";

export async function GET() {
  try {
    const [postRows, reportRows, verificationRows, staffCookie] =
      await Promise.all([
        supabaseRest<SpnPostRow[]>(
          "spn_posts?select=*&order=created_at.desc",
        ),
        supabaseRest<SpnReportRow[]>(
          "spn_reports?select=*&order=submitted_at.desc",
        ),
        supabaseRest<SpnVerificationRow[]>(
          "spn_verifications?select=*&order=checked_at.desc",
        ),
        getVerifiedStaffFromCookies(),
      ]);

    const posts = (postRows ?? []).map(mapPostFromRow);
    const reports = (reportRows ?? []).map((row) => row.payload);
    const verifications: Record<string, StaffPostVerification> = {};
    for (const row of verificationRows ?? []) {
      const ver = mapVerificationFromRow(row);
      verifications[getVerificationKey(ver.spnPostId, ver.ambassadorKey)] = ver;
    }

    return NextResponse.json({
      posts,
      reports,
      verifications,
      staffSession: staffCookie
        ? {
            role: "staff" as const,
            fullName: staffCookie.fullName,
            email: staffCookie.email,
            title: staffCookie.title,
            loggedInAt: new Date(staffCookie.iat).toISOString(),
          }
        : null,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load portal data from Supabase.";
    const needsMigration =
      message.includes("PGRST205") || message.includes("Could not find the table");

    return NextResponse.json(
      {
        needsMigration,
        error: message,
      },
      { status: needsMigration ? 200 : 500 },
    );
  }
}
