import { NextResponse } from "next/server";
import type { SpnCampaignPost } from "@/lib/campaign-engagement";
import {
  getVerifiedStaffFromCookies,
  mapPostFromRow,
  mapPostToRow,
  supabaseRest,
  type SpnPostRow,
} from "@/lib/supabase-server";

export async function POST(request: Request) {
  try {
    const staff = await getVerifiedStaffFromCookies();
    if (!staff) {
      return NextResponse.json(
        { error: "Staff authentication required to add SPN posts." },
        { status: 401 },
      );
    }

    const body = (await request.json()) as { posts?: SpnCampaignPost[] };
    const incoming = body.posts ?? [];
    if (!Array.isArray(incoming) || incoming.length === 0) {
      return NextResponse.json(
        { error: "Provide at least one post." },
        { status: 400 },
      );
    }

    const rows = incoming.map((p) =>
      mapPostToRow({
        ...p,
        createdBy: p.createdBy || staff.fullName,
      }),
    );

    const saved = await supabaseRest<SpnPostRow[]>(
      "spn_posts?on_conflict=id",
      {
        method: "POST",
        headers: {
          Prefer: "resolution=merge-duplicates,return=representation",
        },
        body: JSON.stringify(rows),
      },
    );

    return NextResponse.json({
      posts: (saved ?? []).map(mapPostFromRow),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save SPN posts.",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const staff = await getVerifiedStaffFromCookies();
    if (!staff) {
      return NextResponse.json(
        { error: "Staff authentication required to delete SPN posts." },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Missing post id." }, { status: 400 });
    }

    await supabaseRest<void>(`spn_posts?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to delete SPN post.",
      },
      { status: 500 },
    );
  }
}
