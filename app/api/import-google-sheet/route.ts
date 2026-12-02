import { NextResponse } from "next/server";

function parseGoogleSheetUrl(rawUrl: string): {
  sheetId: string;
  gid: string | null;
} | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.hostname !== "docs.google.com") return null;
    const match = /^\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/.exec(parsed.pathname);
    if (!match) return null;
    const sheetId = match[1];
    let gid = parsed.searchParams.get("gid");
    if (!gid && parsed.hash) {
      const hashMatch = /gid=(\d+)/.exec(parsed.hash);
      if (hashMatch) gid = hashMatch[1];
    }
    return { sheetId, gid };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: string };
    const rawUrl = body.url ?? "";
    const parsed = parseGoogleSheetUrl(rawUrl);

    if (!parsed) {
      return NextResponse.json(
        {
          error:
            "Enter a valid Google Sheets URL (e.g. https://docs.google.com/spreadsheets/d/...).",
        },
        { status: 400 },
      );
    }

    const exportUrl = new URL(
      `https://docs.google.com/spreadsheets/d/${parsed.sheetId}/export`,
    );
    exportUrl.searchParams.set("format", "csv");
    if (parsed.gid) {
      exportUrl.searchParams.set("gid", parsed.gid);
    }

    const upstream = await fetch(exportUrl.toString(), {
      redirect: "follow",
      headers: {
        "User-Agent": "SPN-Ambassador-Portal/1.0",
      },
    });

    const contentType = upstream.headers.get("content-type") ?? "";
    const text = await upstream.text();

    if (
      !upstream.ok ||
      contentType.includes("text/html") ||
      text.trimStart().startsWith("<!DOCTYPE") ||
      text.trimStart().startsWith("<html")
    ) {
      return NextResponse.json(
        {
          error:
            'Could not access this Google Sheet. Make sure link sharing is set to "Anyone with the link can view", or export the sheet as .xlsx / .csv and upload it here.',
        },
        { status: 403 },
      );
    }

    return NextResponse.json({
      csvText: text,
      sheetId: parsed.sheetId,
      gid: parsed.gid,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to fetch the Google Sheet right now." },
      { status: 500 },
    );
  }
}

