import { NextResponse } from "next/server";
import { getAmbassadorKey } from "@/lib/campaign-engagement";
import type { SubmittedReport } from "@/lib/report-schema";
import { supabaseRest, type SpnReportRow } from "@/lib/supabase-server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      reports?: SubmittedReport[];
      replaceSamples?: boolean;
    };
    const incoming = body.reports ?? [];
    if (!Array.isArray(incoming) || incoming.length === 0) {
      return NextResponse.json(
        { error: "Provide at least one report." },
        { status: 400 },
      );
    }

    if (body.replaceSamples) {
      await supabaseRest<void>("spn_reports?is_sample=eq.true", {
        method: "DELETE",
      });
    }

    const rows: SpnReportRow[] = incoming.map((r) => ({
      id: r.id,
      submitted_at: r.submittedAt,
      reporting_week: r.reportingWeek,
      full_name: r.fullName,
      email: r.email,
      ambassador_key: getAmbassadorKey(r.email, r.fullName),
      state_of_residence: r.stateOfResidence,
      is_sample: Boolean(r.isSample),
      source: r.source ?? "form",
      payload: r,
    }));

    const saved = await supabaseRest<SpnReportRow[]>(
      "spn_reports?on_conflict=id",
      {
        method: "POST",
        headers: {
          Prefer: "resolution=merge-duplicates,return=representation",
        },
        body: JSON.stringify(rows),
      },
    );

    return NextResponse.json({
      reports: (saved ?? []).map((row) => row.payload),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save reports.",
      },
      { status: 500 },
    );
  }
}
