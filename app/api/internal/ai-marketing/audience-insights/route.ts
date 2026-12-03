import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requireAgencyEmailAccess, isUuid } from "@/lib/agency-email-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const respond = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
const normalize = (value: unknown) => typeof value === "string" ? value.trim().toLowerCase() : "";
const mask = (value: string) => {
  const [local, domain] = value.split("@");
  return domain ? `${local.slice(0, 2)}***@${domain}` : "Unknown email";
};

export async function GET(req: NextRequest) {
  const org = req.nextUrl.searchParams.get("organisationId") || "";
  const list = req.nextUrl.searchParams.get("listId") || "";
  if (!isUuid(org) || !isUuid(list)) return respond({ error: "Invalid organisation or audience" }, 400);
  const allowed = (process.env.ORBI_AI_MARKETING_ALLOWED_EMAILS || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token || !allowed.length) return respond({ error: "Unauthorised" }, 401);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return respond({ error: "Not configured" }, 503);
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: authError } = await auth.auth.getUser(token);
  if (authError || !user?.email_confirmed_at || !allowed.includes(normalize(user.email))) return respond({ error: "Access denied" }, 403);
  const access = await requireAgencyEmailAccess(`Bearer ${token}`, org, "view");
  if (!access.ok) return respond({ error: access.error }, access.status);
  const db = access.db;
  try {
    const found = await db.from("subscriber_lists").select("id,name").eq("organisation_id", org).eq("id", list).maybeSingle();
    if (found.error || !found.data) return respond({ error: "Audience not found" }, 404);
    // Hard cap: do not silently describe a truncated audience as complete.
    const [manual, memberships] = await Promise.all([
      db.from("campaign_list_emails").select("id,email").eq("organisation_id", org).eq("list_id", list).range(0, 5000),
      db.from("profile_subscriber_lists").select("profile_id").eq("organisation_id", org).eq("list_id", list).range(0, 5000),
    ]);
    if (manual.error || memberships.error) return respond({ error: "Could not read audience membership" }, 503);
    if ((manual.data || []).length > 5000 || (memberships.data || []).length > 5000) return respond({ error: "Audience exceeds the 5,000-contact inspection limit" }, 413);
    const ids = [...new Set((memberships.data || []).map(x => x.profile_id))];
    const profiles: { id: string; email: string | null; is_subscribed: boolean | null }[] = [];
    for (let i = 0; i < ids.length; i += 200) {
      const result = await db.from("profiles").select("id,email,is_subscribed").eq("organisation_id", org).in("id", ids.slice(i, i + 200));
      if (result.error) return respond({ error: "Could not verify linked profiles" }, 503);
      profiles.push(...(result.data || []));
    }
    const records = [
      ...(manual.data || []).map(x => ({ email: normalize(x.email), source: "Manual entry", subscribed: null as boolean | null })),
      ...profiles.map(x => ({ email: normalize(x.email), source: "Linked profile", subscribed: x.is_subscribed })),
    ];
    const addresses = [...new Set(records.map(r => r.email).filter(Boolean))];
    const suppressed = new Set<string>();
    for (let i = 0; i < addresses.length; i += 200) {
      const result = await db.from("campaign_unsubscribes").select("email").eq("organisation_id", org).in("email", addresses.slice(i, i + 200));
      if (result.error) return respond({ error: "Suppression verification unavailable; no eligibility assessment can be shown" }, 503);
      for (const row of result.data || []) suppressed.add(normalize(row.email));
    }
    const counts = new Map<string, number>();
    for (const r of records) if (r.email) counts.set(r.email, (counts.get(r.email) || 0) + 1);
    const rows = records.map(r => ({
      maskedEmail: mask(r.email), source: r.source,
      status: !r.email ? "Missing address" : suppressed.has(r.email) ? "Unsubscribed / suppressed" : r.subscribed === false ? "Profile unsubscribed" : "Consent unverified",
      duplicate: !!r.email && (counts.get(r.email) || 0) > 1,
    }));
    return respond({ audience: found.data.name, total: rows.length, uniqueAddresses: addresses.length,
      duplicateEntries: rows.filter(r => r.duplicate).length,
      suppressedEntries: rows.filter(r => r.status === "Unsubscribed / suppressed" || r.status === "Profile unsubscribed").length,
      verifiedEligible: 0, eligibilityNote: "Consent evidence is not available in the inspected schema. No contacts are marked eligible to send.",
      rows });
  } catch (error) {
    console.error("Audience inspection failed", error);
    return respond({ error: "Audience inspection unavailable" }, 503);
  }
}
