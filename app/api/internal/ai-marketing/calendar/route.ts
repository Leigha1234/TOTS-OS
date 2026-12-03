import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" }
  });

const channels = ["Social Media", "Meta Ads", "Email Marketing"];

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

function validKey(value: unknown): value is string {
  return typeof value === "string" &&
    value.length >= 1 &&
    value.length <= 100;
}

async function authenticate(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const allowed = (
    process.env.ORBI_AI_MARKETING_ALLOWED_EMAILS || ""
  )
    .split(",")
    .map(email => email.trim().toLowerCase())
    .filter(Boolean);

  if (!url || !anon || !allowed.length) {
    throw new Error("CONFIG");
  }

  const token = req.headers
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token) {
    throw new Error("AUTH");
  }

  const db = createClient(url, anon, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`
      }
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

  const {
    data: { user },
    error
  } = await db.auth.getUser(token);

  if (
    error ||
    !user?.email_confirmed_at ||
    !allowed.includes((user.email || "").trim().toLowerCase())
  ) {
    throw new Error("AUTH");
  }

  return { db, user };
}

async function handle(
  req: NextRequest,
  method: "GET" | "POST" | "PATCH" | "DELETE"
) {
  try {
    const { db, user } = await authenticate(req);

    const table = db.from("orbi_ai_marketing_calendar");

    if (method === "GET") {
      const { data, error } = await table
        .select("entry_key,activity_date,channel,activity,status")
        .eq("owner_id", user.id)
        .order("activity_date", { ascending: true })
        .limit(500);

      if (error) throw error;

      return json({ entries: data || [] });
    }

    let body: Record<string, unknown>;

    try {
      body = await req.json();

      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return json({ error: "Invalid request body." }, 400);
      }
    } catch {
      return json({ error: "Invalid JSON." }, 400);
    }

    if (!validKey(body.entry_key)) {
      return json({ error: "Invalid calendar entry key." }, 400);
    }

    if (method === "DELETE") {
      const { error } = await table
        .delete()
        .eq("owner_id", user.id)
        .eq("entry_key", body.entry_key);

      if (error) throw error;

      return json({ success: true });
    }

    const payload: Record<string, unknown> = {};

    if (method === "POST" || "activity_date" in body) {
      if (!validDate(body.activity_date)) {
        return json({ error: "Invalid activity date." }, 400);
      }

      payload.activity_date = body.activity_date;
    }

    if (method === "POST" || "channel" in body) {
      if (
        typeof body.channel !== "string" ||
        !channels.includes(body.channel)
      ) {
        return json({ error: "Invalid marketing channel." }, 400);
      }

      payload.channel = body.channel;
    }

    if (method === "POST" || "activity" in body) {
      if (
        typeof body.activity !== "string" ||
        !body.activity.trim() ||
        body.activity.length > 20000
      ) {
        return json({ error: "Invalid marketing activity." }, 400);
      }

      payload.activity = body.activity.trim();
    }

    if ("status" in body && body.status !== "Draft") {
      return json({ error: "Only draft activities are supported." }, 400);
    }

    if (method === "POST") {
      const { error } = await table.upsert(
        {
          ...payload,
          owner_id: user.id,
          entry_key: body.entry_key,
          status: "Draft"
        },
        {
          onConflict: "owner_id,entry_key"
        }
      );

      if (error) throw error;

      return json({ success: true });
    }

    if (!Object.keys(payload).length) {
      return json({ error: "No changes supplied." }, 400);
    }

    const { data, error } = await table
      .update(payload)
      .eq("owner_id", user.id)
      .eq("entry_key", body.entry_key)
      .select("entry_key")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return json({ error: "Calendar entry not found." }, 404);
    }

    return json({ success: true });

  } catch (error) {
    if (error instanceof Error && error.message === "AUTH") {
      return json({ error: "Unauthorised." }, 401);
    }

    if (error instanceof Error && error.message === "CONFIG") {
      return json({ error: "Marketing engine not configured." }, 503);
    }

    console.error("ORBI calendar API error:", error);

    return json({
      error: "Calendar database unavailable."
    }, 503);
  }
}

export const GET = (req: NextRequest) => handle(req, "GET");

export const POST = (req: NextRequest) => handle(req, "POST");

export const PATCH = (req: NextRequest) => handle(req, "PATCH");

export const DELETE = (req: NextRequest) => handle(req, "DELETE");
