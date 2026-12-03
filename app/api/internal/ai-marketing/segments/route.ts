import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isUuid, requireAgencyEmailAccess } from "@/lib/agency-email-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
async function handle(req: NextRequest, method: "GET" | "POST" | "DELETE") {
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const allowed = (process.env.ORBI_AI_MARKETING_ALLOWED_EMAILS || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  if (!token || !url || !key || !allowed.length) return reply({ error: "Unauthorised" }, 401);
  const auth = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at || !allowed.includes((user.email || "").toLowerCase())) return reply({ error: "Access denied" }, 403);
  let body: Record<string, unknown> = {};
  if (method !== "GET") { try { body = await req.json(); if (!body || Array.isArray(body) || typeof body !== "object") return reply({ error: "Invalid request" }, 400); } catch { return reply({ error: "Invalid JSON" }, 400); } }
  const org = method === "GET" ? req.nextUrl.searchParams.get("organisationId") : body.organisationId;
  if (!isUuid(org)) return reply({ error: "Invalid organisation" }, 400);
  const access = await requireAgencyEmailAccess(`Bearer ${token}`, org, "view");
  if (!access.ok) return reply({ error: access.error }, access.status);
  const db = access.db;
  const table = db.from("orbi_ai_marketing_segments");
  try {
    if (method === "GET") {
      const { data, error: e } = await table.select("id,organisation_id,list_id,name,filter_status,created_at").eq("organisation_id", org).eq("owner_id", user.id).order("created_at", { ascending: false }).limit(100);
      if (e) throw e;
      return reply({ segments: data || [] });
    }
    if (method === "DELETE") {
      if (!isUuid(body.id)) return reply({ error: "Invalid segment" }, 400);
      const { error: e } = await table.delete().eq("id", body.id).eq("owner_id", user.id).eq("organisation_id", org);
      if (e) throw e;
      return reply({ success: true });
    }
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const listId = body.listId;
    const status = body.filterStatus;
    if (!name || name.length > 100 || !isUuid(listId) || !["all", "unverified", "suppressed", "duplicates"].includes(String(status))) return reply({ error: "Invalid segment definition" }, 400);
    const list = await db.from("subscriber_lists").select("id").eq("id", listId).eq("organisation_id", org).maybeSingle();
    if (list.error || !list.data) return reply({ error: "Source audience not found in this organisation" }, 404);
    const { data, error: e } = await table.insert({ owner_id: user.id, organisation_id: org, list_id: listId, name, filter_status: status }).select("id").single();
    if (e) throw e;
    return reply({ success: true, id: data.id }, 201);
  } catch (e) {
    console.error("ORBI segment storage failed", e);
    return reply({ error: "Segment database unavailable. Apply the V9 migration first." }, 503);
  }
}
export const GET = (req: NextRequest) => handle(req, "GET");
export const POST = (req: NextRequest) => handle(req, "POST");
export const DELETE = (req: NextRequest) => handle(req, "DELETE");
