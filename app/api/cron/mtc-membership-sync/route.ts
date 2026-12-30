import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "crypto";
import { syncMtcMemberships } from "@/lib/integrations/mtc/mtc";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MTC_ORG = "2c96d537-2be4-4917-8982-e7491300f15f";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const supplied = Buffer.from(req.headers.get("authorization") || "");
  const expected = Buffer.from(`Bearer ${secret || ""}`);

  if (
    !secret ||
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    return NextResponse.json(
      { success: false, error: "Unauthorised" },
      { status: 401 }
    );
  }

  if (process.env.MTC_DURABLE_MEMBERSHIP_SYNC_ENABLED !== "true") {
    return NextResponse.json({
      success: true,
      disabled: true,
    });
  }

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );

  let completed = 0;
  let failed = 0;
  let superseded = 0;
  let trackingErrors = 0;

  for (let i = 0; i < 2; i++) {
    const { data, error } = await admin.rpc(
      "mtc_claim_membership_sync"
    );

    if (error) {
      return NextResponse.json(
        { success: false, error: "Queue claim failed" },
        { status: 503 }
      );
    }

    if (!Array.isArray(data)) {
      return NextResponse.json(
        { success: false, error: "Invalid queue response" },
        { status: 503 }
      );
    }

    if (data.length === 0) break;

    if (data.length !== 1) {
      return NextResponse.json(
        { success: false, error: "Unexpected claim count" },
        { status: 503 }
      );
    }

    const job = data[0];

    if (
      job.organisation_id !== MTC_ORG ||
      !job.subscription_id ||
      !job.claim_token ||
      !Number.isSafeInteger(job.generation)
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid queue claim" },
        { status: 503 }
      );
    }

    let success = false;

    try {
      const { data: subscription, error: lookupError } =
        await admin
          .from("store_subscriptions")
          .select("id,organisation_id,product_id")
          .eq("id", job.subscription_id)
          .eq("organisation_id", MTC_ORG)
          .maybeSingle();

      if (lookupError || !subscription?.product_id) {
        throw new Error("Subscription identity unavailable");
      }

      const { data: product, error: productError } =
        await admin
          .from("store_products")
          .select("external_system,external_plan_code")
          .eq("id", subscription.product_id)
          .eq("organisation_id", MTC_ORG)
          .maybeSingle();

      if (
        productError ||
        product?.external_system !== "mtc" ||
        !product.external_plan_code
      ) {
        throw new Error("Subscription product is not eligible");
      }

      await syncMtcMemberships({
        trigger: job.trigger_name,
        subscriptionId: job.subscription_id,
      });

      success = true;
    } catch {
      console.warn("[MTC MEMBERSHIP RETRY] Sync unsuccessful", {
        subscriptionId: job.subscription_id,
        generation: job.generation,
      });
    }

    const { data: finished, error: finishError } =
      await admin.rpc("mtc_finish_membership_sync", {
        p_subscription_id: job.subscription_id,
        p_generation: job.generation,
        p_claim_token: job.claim_token,
        p_success: success,
      });

    if (finishError || typeof finished !== "boolean") {
      trackingErrors++;
      continue;
    }

    if (!finished) {
      superseded++;
      continue;
    }

    if (success) completed++;
    else failed++;
  }

  return NextResponse.json(
    {
      success: trackingErrors === 0 && failed === 0,
      completed,
      failed,
      superseded,
      trackingErrors,
    },
    {
      status: trackingErrors > 0 || failed > 0 ? 503 : 200,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
