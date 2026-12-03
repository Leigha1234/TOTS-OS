import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isUuid, requireAgencyEmailAccess } from "@/lib/agency-email-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const normalize = (value: unknown) => typeof value === "string" ? value.trim().toLowerCase() : "";
const LIMIT = 5000;

export async function GET(req: NextRequest) {
  const org = req.nextUrl.searchParams.get("organisationId");
  if (!isUuid(org)) return reply({ error: "Invalid organisation" }, 400);
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  const allowed = (process.env.ORBI_AI_MARKETING_ALLOWED_EMAILS || "").split(",").map(normalize).filter(Boolean);
  if (!token || !allowed.length) return reply({ error: "Unauthorised" }, 401);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return reply({ error: "Not configured" }, 503);
  const auth = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at || !allowed.includes(normalize(user.email))) return reply({ error: "Access denied" }, 403);
  const access = await requireAgencyEmailAccess(`Bearer ${token}`, org, "view");
  if (!access.ok) return reply({ error: access.error }, access.status);
  const db = access.db;
  try {
    const listsResult = await db.from("subscriber_lists").select("id,name").eq("organisation_id", org).order("id").range(0, 20);
    if (listsResult.error) return reply({ error: "Could not load audiences" }, 503);
    const lists = listsResult.data || [];
    if (lists.length > 20) return reply({ error: "More than 20 lists: review must be scoped before running. No partial totals shown." }, 413);
    const all = new Set<string>();
    const occurrences = new Map<string, number>();
    const profileOptOut = new Set<string>();
    const perList: { id: string; name: string; entries: number; unique: number; missing: number; duplicateEntries: number }[] = [];
    let entries = 0, missingEmailEntries = 0, duplicateWithinListEntries = 0;
    for (const list of lists) {
      const [manual, members] = await Promise.all([
        db.from("campaign_list_emails").select("email").eq("organisation_id", org).eq("list_id", list.id).range(0, LIMIT),
        db.from("profile_subscriber_lists").select("profile_id").eq("organisation_id", org).eq("list_id", list.id).range(0, LIMIT),
      ]);
      if (manual.error || members.error) return reply({ error: "Audience membership could not be read" }, 503);
      if ((manual.data || []).length > LIMIT || (members.data || []).length > LIMIT) return reply({ error: "At least one list exceeds the 5,000-entry inspection limit; no partial totals shown." }, 413);
      const emails = (manual.data || []).map(x => normalize(x.email));
      const ids = [...new Set((members.data || []).map(x => x.profile_id))];
      const byId = new Map<string, { email: string; subscribed: boolean | null }>();
      for (let i = 0; i < ids.length; i += 200) {
        const result = await db.from("profiles").select("id,email,is_subscribed").eq("organisation_id", org).in("id", ids.slice(i, i + 200));
        if (result.error) return reply({ error: "Linked profile lookup failed" }, 503);
        for (const p of result.data || []) byId.set(p.id, { email: normalize(p.email), subscribed: p.is_subscribed });
      }
      for (const id of (members.data || []).map(x => x.profile_id)) {
        const profile = byId.get(id);
        emails.push(profile?.email || "");
        if (profile?.subscribed === false && profile.email) profileOptOut.add(profile.email);
      }
      const valid = emails.filter(Boolean);
      const unique = new Set(valid);
      const missing = emails.length - valid.length;
      const duplicates = valid.length - unique.size;
      entries += emails.length; missingEmailEntries += missing; duplicateWithinListEntries += duplicates;
      for (const email of unique) { all.add(email); occurrences.set(email, (occurrences.get(email) || 0) + 1); }
      perList.push({ id: list.id, name: list.name, entries: emails.length, unique: unique.size, missing, duplicateEntries: duplicates });
    }
    const suppressed = new Set<string>();
    const addresses = [...all];
    for (let i = 0; i < addresses.length; i += 200) {
      const result = await db.from("campaign_unsubscribes").select("email").eq("organisation_id", org).in("email", addresses.slice(i, i + 200));
      if (result.error) return reply({ error: "Suppression check failed; no partial totals shown" }, 503);
      for (const row of result.data || []) suppressed.add(normalize(row.email));
    }
    return reply({ listsInspected: lists.length, entries, uniqueAddresses: all.size,
      crossListOverlapEntries: [...occurrences.values()].reduce((n, count) => n + Math.max(0, count - 1), 0),
      missingEmailEntries, duplicateWithinListEntries,
      suppressedUniqueAddresses: suppressed.size, profileOptOutUniqueAddresses: profileOptOut.size,
      consentEvidenceVerified: 0, consentEvidenceUnverified: all.size,
      note: "This schema exposes subscription flags and unsubscribe records but not sufficient consent provenance (such as capture method, purpose and timestamp). Verified consent is therefore not established for any address. Suppression and opt-out categories can overlap. Unique counts are email addresses, not people. No sending eligibility is inferred.",
      perList });
  } catch (e) {
    console.error("ORBI consent audit failed", e);
    return reply({ error: "Consent audit unavailable" }, 503);
  }
}
