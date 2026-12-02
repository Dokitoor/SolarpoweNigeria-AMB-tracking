import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { SpnCampaignPost, StaffPostVerification } from "@/lib/campaign-engagement";
import type { SubmittedReport } from "@/lib/report-schema";

const STAFF_COOKIE_NAME = "spn_staff_session";

function getSupabaseConfig(): { url: string; apiKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const apiKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !apiKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY environment variable.",
    );
  }
  return { url: url.replace(/\/+$/, ""), apiKey };
}

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET?.trim() ||
    process.env.STAFF_ACCESS_CODE?.trim() ||
    "spn-dev-session-secret"
  );
}

export function getStaffInviteCode(): string | null {
  return (
    process.env.STAFF_ACCESS_CODE?.trim() ||
    process.env.STAFF_INVITE_CODE?.trim() ||
    null
  );
}

export function hashStaffPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyStaffPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export interface StaffCookiePayload {
  staffId?: string;
  fullName: string;
  email: string;
  title: string;
  iat: number;
}

export interface SpnStaffUserRow {
  id: string;
  full_name: string;
  email: string;
  role_title: string;
  password_hash: string;
  created_at: string;
}

export function signStaffSession(payload: StaffCookiePayload): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifyStaffToken(token: string | undefined): StaffCookiePayload | null {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as StaffCookiePayload;
  } catch {
    return null;
  }
}

export async function getVerifiedStaffFromCookies(): Promise<StaffCookiePayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_COOKIE_NAME)?.value;
  return verifyStaffToken(token);
}

export async function setStaffSessionCookie(payload: StaffCookiePayload): Promise<void> {
  const cookieStore = await cookies();
  const token = signStaffSession(payload);
  cookieStore.set(STAFF_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14, // 14 days
  });
}

export async function clearStaffSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(STAFF_COOKIE_NAME);
}

export async function supabaseRest<T>(
  pathWithQuery: string,
  init: RequestInit = {},
): Promise<T> {
  const { url, apiKey } = getSupabaseConfig();
  const headers = new Headers(init.headers);
  headers.set("apikey", apiKey);
  if (apiKey.startsWith("eyJ")) {
    headers.set("Authorization", `Bearer ${apiKey}`);
  }
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${url}/rest/v1/${pathWithQuery}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Supabase REST error (${res.status}): ${text}`);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

export interface SpnPostRow {
  id: string;
  reporting_week: string;
  platform: SpnCampaignPost["platform"];
  title: string;
  post_url: string;
  account_handle: string;
  posted_date: string;
  created_by: string;
  created_at: string;
}

export interface SpnReportRow {
  id: string;
  submitted_at: string;
  reporting_week: string;
  full_name: string;
  email: string;
  ambassador_key: string;
  state_of_residence: string;
  is_sample: boolean;
  source: string;
  payload: SubmittedReport;
}

export interface SpnVerificationRow {
  verification_key: string;
  spn_post_id: string;
  ambassador_key: string;
  ambassador_name: string;
  ambassador_email: string;
  reporting_week: string;
  verified_liked: boolean;
  verified_commented: boolean;
  verified_reshared: boolean;
  status: StaffPostVerification["status"];
  note: string | null;
  checked_by: string;
  checked_at: string;
}

export function mapPostFromRow(row: SpnPostRow): SpnCampaignPost {
  return {
    id: row.id,
    reportingWeek: row.reporting_week,
    platform: row.platform,
    title: row.title,
    postUrl: row.post_url,
    accountHandle: row.account_handle,
    postedDate: row.posted_date,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

export function mapPostToRow(post: SpnCampaignPost): SpnPostRow {
  return {
    id: post.id,
    reporting_week: post.reportingWeek,
    platform: post.platform,
    title: post.title,
    post_url: post.postUrl,
    account_handle: post.accountHandle,
    posted_date: post.postedDate,
    created_by: post.createdBy,
    created_at: post.createdAt,
  };
}

export function mapVerificationFromRow(
  row: SpnVerificationRow,
): StaffPostVerification {
  return {
    spnPostId: row.spn_post_id,
    ambassadorKey: row.ambassador_key,
    ambassadorName: row.ambassador_name,
    ambassadorEmail: row.ambassador_email,
    reportingWeek: row.reporting_week,
    verifiedLiked: row.verified_liked,
    verifiedCommented: row.verified_commented,
    verifiedReshared: row.verified_reshared,
    status: row.status,
    note: row.note ?? undefined,
    checkedBy: row.checked_by,
    checkedAt: row.checked_at,
  };
}
