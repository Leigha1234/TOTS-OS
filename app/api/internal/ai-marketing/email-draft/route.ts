import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const key = process.env.OPENAI_API_KEY;
  const allowed = (process.env.ORBI_AI_MARKETING_ALLOWED_EMAILS || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!url || !anon || !key || !allowed.length) return reply({ error: "Marketing AI is not configured" }, 503);
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return reply({ error: "Unauthorised" }, 401);
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at || !allowed.includes((user.email || "").toLowerCase())) return reply({ error: "Access denied" }, 403);
  let input: Record<string, unknown>;
  try { input = await req.json(); if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error(); }
  catch { return reply({ error: "Invalid JSON" }, 400); }
  const get = (key: string, max: number) => typeof input[key] === "string" ? (input[key] as string).trim().slice(0, max) : "";
  const business = get("business", 100), goal = get("goal", 1200), tone = get("tone", 50), audience = get("audience", 200);
  if (!business || !goal) return reply({ error: "Business and campaign goal are required" }, 400);
  try {
    const ai = new OpenAI({ apiKey: key });
    const response = await ai.chat.completions.create({
      model: "gpt-4o-mini", temperature: 0.7,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "You write email MARKETING DRAFTS for ORBI. Respond ONLY as a JSON object with string fields subject, preheader, body, cta and an array subjects of exactly 3 short alternative subject lines. Use plain text in body, no HTML. Do not invent prices, dates, offers, testimonials, outcomes, or URLs. Avoid spammy claims. Do not claim sending or compliance. Include no real customer data. Keep body under 3000 characters." },
        { role: "user", content: JSON.stringify({ business, goal, tone, audience }) },
      ],
    });
    const raw = JSON.parse(response.choices[0]?.message?.content || "{}");
    if (!["subject", "preheader", "body", "cta"].every(k => typeof raw[k] === "string")) throw new Error("Unexpected AI format");
    return reply({ subject: raw.subject.slice(0, 180), preheader: raw.preheader.slice(0, 250), body: raw.body.slice(0, 15000), cta: raw.cta.slice(0, 100), subjects: Array.isArray(raw.subjects) ? raw.subjects.filter((s: unknown) => typeof s === "string").slice(0, 3).map((s: string) => s.slice(0, 180)) : [] });
  } catch (e) { console.error("ORBI email draft generation failed", e); return reply({ error: "AI email generation failed. Please retry." }, 502); }
}
