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
  const firstId = req.nextUrl.searchParams.get("firstListId");
  const secondId = req.nextUrl.searchParams.get("secondListId");
  if (!isUuid(org) || !isUuid(firstId) || !isUuid(secondId) || firstId === secondId) return reply({ error: "Select two distinct valid audiences" }, 400);
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  const allowed = (process.env.ORBI_AI_MARKETING_ALLOWED_EMAILS || "").split(",").map(normalize).filter(Boolean);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !allowed.length) return reply({ error: "Unauthorised" }, 401);
  if (!url || !key) return reply({ error: "Not configured" }, 503);
  const auth = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at || !allowed.includes(normalize(user.email))) return reply({ error: "Access denied" }, 403);
  const access = await requireAgencyEmailAccess(`Bearer ${token}`, org, "view");
  if (!access.ok) return reply({ error: access.error }, access.status);
  const db = access.db;
  try {
    const lists = await db.from("subscriber_lists").select("id,name").eq("organisation_id", org).in("id", [firstId, secondId]);
    if (lists.error || !lists.data || lists.data.length !== 2) return reply({ error: "Audiences not found in this organisation" }, 404);
    async function inspect(listId: string) {
      const [manual, members] = await Promise.all([
        db.from("campaign_list_emails").select("email").eq("organisation_id", org).eq("list_id", listId).range(0, LIMIT),
        db.from("profile_subscriber_lists").select("profile_id").eq("organisation_id", org).eq("list_id", listId).range(0, LIMIT),
      ]);
      if (manual.error || members.error) throw new Error("Audience membership could not be read");
      if ((manual.data || []).length > LIMIT || (members.data || []).length > LIMIT) throw new Error("Audience exceeds the 5,000-entry inspection limit");
      const ids = [...new Set((members.data || []).map(row => row.profile_id))];
      const emails = (manual.data || []).map(row => normalize(row.email)).filter(Boolean);
      for (let i = 0; i < ids.length; i += 200) {
        const profiles = await db.from("profiles").select("id,email").eq("organisation_id", org).in("id", ids.slice(i, i + 200));
        if (profiles.error) throw new Error("Linked profiles could not be read");
        const byId = new Map((profiles.data || []).map(row => [row.id, normalize(row.email)]));
        for (const id of ids.slice(i, i + 200)) {
          const email = byId.get(id);
          if (email) emails.push(email);
        }
      }
      const unique = new Set(emails);
      return { entries: (manual.data || []).length + (members.data || []).length, unique, duplicates: emails.length - unique.size };
    }
    const [first, second] = await Promise.all([inspect(firstId), inspect(secondId)]);
    let shared = 0;
    for (const email of first.unique) if (second.unique.has(email)) shared++;
    return reply({
      first: { name: lists.data.find(row => row.id === firstId)?.name || "First audience", entries: first.entries, unique: first.unique.size },
      second: { name: lists.data.find(row => row.id === secondId)?.name || "Second audience", entries: second.entries, unique: second.unique.size },
      shared, firstOnly: first.unique.size - shared, secondOnly: second.unique.size - shared,
      union: first.unique.size + second.unique.size - shared,
      firstDuplicates: first.duplicates, secondDuplicates: second.duplicates,
      note: "Counts are based on normalized email addresses, not verified identities or marketing consent. Missing email addresses are excluded from unique-address counts. No contacts were changed or marked eligible to send.",
    });
  } catch (e) {
    console.error("ORBI audience comparison failed", e);
    return reply({ error: e instanceof Error ? e.message : "Audience comparison unavailable" }, 503);
  }
}
