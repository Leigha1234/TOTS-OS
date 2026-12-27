import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requestMtcWelcomePack } from "@/lib/mtcPurchaseOnboarding";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TABLE = "mtc_welcome_pack_requests";
const MAX_ATTEMPTS = 8;
const MTC_ORG = "2c96d537-2be4-4917-8982-e7491300f15f";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;

  if (
    !secret ||
    req.headers.get("authorization") !== `Bearer ${secret}`
  ) {
    return NextResponse.json(
      { error: "Unauthorised" },
      { status: 401 }
    );
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );

  const now = new Date().toISOString();
  const stale = new Date(
    Date.now() - 15 * 60 * 1000
  ).toISOString();

  const { data: requests, error } = await supabase
    .from(TABLE)
    .select("order_id,email,status,attempts")
    .lt("attempts", MAX_ATTEMPTS)
    .or(
      `and(status.in.(pending,failed),next_attempt_at.lte.${now}),and(status.eq.processing,last_attempt_at.lte.${stale})`
    )
    .order("created_at", { ascending: true })
    .limit(3);

  if (error) {
    console.error("[MTC WELCOME CRON] Queue lookup failed", error);

    return NextResponse.json(
      { error: "Queue lookup failed" },
      { status: 503 }
    );
  }

  let completed = 0;
  let failed = 0;
  let skipped = 0;

  for (const request of requests || []) {
    const attempts = request.attempts + 1;
    const claimedAt = new Date().toISOString();

    const { data: claimed, error: claimError } = await supabase
      .from(TABLE)
      .update({
        status: "processing",
        attempts,
        last_attempt_at: claimedAt,
        updated_at: claimedAt,
        next_attempt_at: null,
        last_error: null,
      })
      .eq("order_id", request.order_id)
      .eq("status", request.status)
      .eq("attempts", request.attempts)
      .select("order_id")
      .maybeSingle();

    if (claimError) {
      failed++;
      console.error("[MTC WELCOME CRON] Claim failed", claimError);
      continue;
    }

    if (!claimed) {
      skipped++;
      continue;
    }

    try {
      const { data: order, error: orderError } = await supabase
        .from("store_orders")
        .select("organisation_id,payment_status,customer_email")
        .eq("id", request.order_id)
        .maybeSingle();

      if (orderError) throw orderError;

      if (
        !order ||
        order.organisation_id !== MTC_ORG ||
        order.payment_status !== "paid" ||
        order.customer_email?.trim().toLowerCase() !== request.email
      ) {
        const { error: stopError } = await supabase
          .from(TABLE)
          .update({
            status: "failed",
            next_attempt_at: null,
            last_error: "Order no longer eligible for welcome pack",
            updated_at: new Date().toISOString(),
          })
          .eq("order_id", request.order_id)
          .eq("attempts", attempts)
          .eq("status", "processing");

        if (stopError) throw stopError;

        skipped++;
        continue;
      }

      await requestMtcWelcomePack(request.email);

      const finished = new Date().toISOString();

      const { error: completeError } = await supabase
        .from(TABLE)
        .update({
          status: "completed",
          completed_at: finished,
          updated_at: finished,
          next_attempt_at: null,
          last_error: null,
        })
        .eq("order_id", request.order_id)
        .eq("attempts", attempts)
        .eq("status", "processing");

      if (completeError) throw completeError;

      completed++;
    } catch (error) {
      failed++;

      const retryMinutes = Math.min(
        5 * Math.pow(2, attempts - 1),
        120
      );

      const nextAttempt =
        attempts < MAX_ATTEMPTS
          ? new Date(
              Date.now() + retryMinutes * 60_000
            ).toISOString()
          : null;

      const { error: markError } = await supabase
        .from(TABLE)
        .update({
          status: "failed",
          last_error: String(error).slice(0, 1000),
          updated_at: new Date().toISOString(),
          next_attempt_at: nextAttempt,
        })
        .eq("order_id", request.order_id)
        .eq("attempts", attempts)
        .eq("status", "processing");

      if (markError) {
        console.error(
          "[MTC WELCOME CRON] Failed to record retry",
          markError
        );
      }

      console.error(
        "[MTC WELCOME CRON] Request failed",
        request.order_id,
        error
      );
    }
  }

  return NextResponse.json({
    ok: true,
    checked: requests?.length || 0,
    completed,
    failed,
    skipped,
  });
}
