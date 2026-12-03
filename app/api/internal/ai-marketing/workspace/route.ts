import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
async function handle(req: NextRequest) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const allowed = (process.env.ORBI_AI_MARKETING_ALLOWED_EMAILS || "").split(",").map(v => v.trim().toLowerCase()).filter(Boolean);
    if (!url || !key || !allowed.length) return reply({ error: "Workspace cloud storage not configured." }, 503);
    const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return reply({ error: "Sign in required." }, 401);
    const db = createClient(url, key, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await db.auth.getUser(token);
    if (authError || !user?.email_confirmed_at || !allowed.includes((user.email || "").trim().toLowerCase())) return reply({ error: "Access denied." }, 403);
    const table = db.from("orbi_ai_marketing_workspace");
    if (req.method === "GET") {
      const { data, error } = await table.select("payload").eq("owner_id", user.id).maybeSingle();
      if (error) throw error;
      return reply({ data: data?.payload ?? null });
    }
    if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);
    const raw = await req.text();
    if (raw.length > 500000) return reply({ error: "Workspace exceeds 500 KB." }, 413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return reply({ error: "Invalid JSON." }, 400); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return reply({ error: "Invalid workspace." }, 400);
    const payload = body as Record<string, unknown>;
    if (!["strategies", "content", "workflow"].every(k => Array.isArray(payload[k]) && (payload[k] as unknown[]).length <= 500)) return reply({ error: "Invalid workspace arrays." }, 400);
    const { error } = await table.upsert({ owner_id: user.id, payload: { strategies: payload.strategies, content: payload.content, workflow: payload.workflow }, updated_at: new Date().toISOString() }, { onConflict: "owner_id" });
    if (error) throw error;
    return reply({ ok: true });
  } catch (error) {
    console.error("ORBI workspace error", error);
    return reply({ error: "Workspace request failed. Check that the database migration has been applied." }, 500);
  }
}
export async function GET(req: NextRequest) { return handle(req); }
export async function POST(req: NextRequest) { return handle(req); }
