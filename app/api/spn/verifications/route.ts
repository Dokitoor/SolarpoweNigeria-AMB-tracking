import { NextResponse } from "next/server";
import {
  getVerificationKey,
  type StaffPostVerification,
} from "@/lib/campaign-engagement";
import {
  getVerifiedStaffFromCookies,
  mapVerificationFromRow,
  supabaseRest,
  type SpnVerificationRow,
} from "@/lib/supabase-server";

export async function POST(request: Request) {
  try {
    const staff = await getVerifiedStaffFromCookies();
    if (!staff) {
      return NextResponse.json(
        { error: "Staff authentication required to verify engagements." },
        { status: 401 },
      );
    }

    const body = (await request.json()) as {
      verification?: StaffPostVerification;
    };
    const v = body.verification;
    if (!v || !v.spnPostId || !v.ambassadorKey) {
      return NextResponse.json(
        { error: "Invalid verification payload." },
        { status: 400 },
      );
    }

    const row: SpnVerificationRow = {
      verification_key: getVerificationKey(v.spnPostId, v.ambassadorKey),
      spn_post_id: v.spnPostId,
      ambassador_key: v.ambassadorKey,
      ambassador_name: v.ambassadorName,
      ambassador_email: v.ambassadorEmail,
      reporting_week: v.reportingWeek,
      verified_liked: Boolean(v.verifiedLiked),
      verified_commented: Boolean(v.verifiedCommented),
      verified_reshared: Boolean(v.verifiedReshared),
      status: v.status,
      note: v.note ?? null,
      checked_by: v.checkedBy || staff.fullName,
      checked_at: v.checkedAt || new Date().toISOString(),
    };

    const saved = await supabaseRest<SpnVerificationRow[]>(
      "spn_verifications?on_conflict=verification_key",
      {
        method: "POST",
        headers: {
          Prefer: "resolution=merge-duplicates,return=representation",
        },
        body: JSON.stringify([row]),
      },
    );

    const out = saved?.[0] ? mapVerificationFromRow(saved[0]) : v;
    return NextResponse.json({ verification: out });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to save verification.",
      },
      { status: 500 },
    );
  }
}
