import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import "server-only";

const MTC_ORGANISATION_ID = "2c96d537-2be4-4917-8982-e7491300f15f";
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

type Order = { id: string; organisation_id: string; order_number: string; payment_status: string; customer_email: string | null; customer_name: string | null };
type Item = { product_id: string | null; product_name: string; sku: string | null };

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);


export async function requestMtcWelcomePack(email: string): Promise<void> {
  const appUrl = process.env.MTC_APP_URL;
  const secret = process.env.TOTS_MTC_INTEGRATION_SECRET;

  if (!appUrl || !secret) {
    throw new Error("Missing MTC welcome pack integration configuration");
  }

  const url = new URL("/api/integrations/welcome-pack", appUrl);

  if (
    url.protocol !== "https:" ||
    !["app.morayperformanceandwellbeing.com", "moray-training-app.vercel.app"].includes(url.hostname)
  ) {
    throw new Error("Invalid MTC integration URL");
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`MTC welcome pack integration returned ${response.status}`);
  }
}

/** Transactional onboarding, once per paid MTC order. Never blocks Stripe fulfilment. */
export async function sendMtcPurchaseOnboardingSafely(orderId: string): Promise<void> {
  try {
    const { data: order, error: orderError } = await supabase.from("store_orders")
      .select("id,organisation_id,order_number,payment_status,customer_email,customer_name")
      .eq("id", orderId).maybeSingle();
    if (orderError) throw orderError;
    const paidOrder = order as Order | null;
    if (!paidOrder || paidOrder.organisation_id !== MTC_ORGANISATION_ID || paidOrder.payment_status !== "paid") return;

    const { data: items, error: itemsError } = await supabase.from("store_order_items")
      .select("product_id,product_name,sku").eq("order_id", orderId);
    if (itemsError) throw itemsError;
    const lines = (items || []) as Item[];
    if (!lines.length) return;

    const productIds = [...new Set(lines.map(line => line.product_id).filter((id): id is string => Boolean(id)))];
    const { data: products, error: productsError } = productIds.length
      ? await supabase.from("store_products").select("id,external_system,external_plan_code")
        .eq("organisation_id", MTC_ORGANISATION_ID)
        .in("id", productIds)
      : { data: [], error: null };
    if (productsError) throw productsError;
    // Only verified training products and integrated memberships.
    const integratedIds = new Set(
      (products || [])
        .filter(p => p.external_system === "mtc" && p.external_plan_code)
        .map(p => p.id)
    );

    const trainingProductIds = new Set([
      "12bf7bde-b8a8-4c21-bddd-66569ca5b203", // Beginner CrossFit
      "b130b411-5cd6-421b-9a8d-6a61ed122e03", // Beginner HYROX
      "7dcea4e2-c6bf-4424-a163-e10645486c41", // Beginner Strong
      "fa999c66-76b2-47db-b258-4a0d6832572f", // Mum-FIT
      "2773f5ed-4171-429d-9e9a-9833b55b2fb0", // Walk-in
      "75c4b1ca-1113-49e8-979d-57896a930f69", // January Reset
    ]);

    const isJanuaryReset = lines.some(line =>
      line.product_id === "75c4b1ca-1113-49e8-979d-57896a930f69"
    );

    const eligible = lines.filter(line =>
      line.product_id &&
      (
        integratedIds.has(line.product_id) ||
        trainingProductIds.has(line.product_id) ||
        line.sku === "MTC-FLEXIBLE-WORKERS-10PACK"
      )
    );

    if (!eligible.length) return;

    const email = paidOrder.customer_email?.trim().toLowerCase();
    if (!email) { console.warn("[MTC ONBOARDING] Missing customer email", orderId); return; }
    // Request the centrally deduplicated MTC welcome pack.
    // A welcome pack failure must not prevent purchase confirmation.
    try {
      const { error: queueError } = await supabase
        .from("mtc_welcome_pack_requests")
        .upsert(
          {
            order_id: orderId,
            email,
            status: "pending",
          },
          {
            onConflict: "order_id",
            ignoreDuplicates: true,
          }
        );

      if (queueError) throw queueError;
    } catch (error) {
      console.error(
        "[MTC ONBOARDING] Welcome pack request failed:",
        orderId,
        error
      );
    }

    const appUrl = process.env.MTC_APP_URL;
    if (!appUrl) throw new Error("Missing MTC app URL");

    const parsedAppUrl = new URL(appUrl);

    if (
      parsedAppUrl.protocol !== "https:" ||
      parsedAppUrl.username ||
      parsedAppUrl.password ||
      parsedAppUrl.port ||
      ![
        "app.morayperformanceandwellbeing.com",
        "moray-training-app.vercel.app",
      ].includes(parsedAppUrl.hostname)
    ) {
      throw new Error("Invalid MTC app URL");
    }
    const from = process.env.MTC_RESEND_FROM_EMAIL || process.env.RESEND_FROM_EMAIL;
    if (!from || !process.env.RESEND_API_KEY) throw new Error("Missing Resend configuration for MTC onboarding");

    const { data: claimed, error: claimError } = await supabase.rpc("claim_mtc_purchase_onboarding", { p_order_id: orderId });
    if (claimError) throw claimError;
    if (!claimed) return;

    try {
      const name = paidOrder.customer_name?.trim().split(/\s+/)[0] || "there";
      const names = eligible.map(line => line.product_name);
      const description = names.join(", ");
      const isCourse = names.some(value => /\bcourse\b/i.test(value));
      const isMembership = names.some(value => /\bmembership\b|\bunlimited\b|\b3pw\b/i.test(value));
      const intro = isCourse ? "Your course purchase is confirmed!" : isMembership ? "Your membership purchase is confirmed!" : "Your MTC purchase is confirmed!";
      const isFlexiblePack = eligible.some(
        line => line.sku === "MTC-FLEXIBLE-WORKERS-10PACK"
      );

      const isOffshore = eligible.some(
        line => line.product_id === "9e0f2082-d795-45ab-bbc4-339f11e35365"
      );

      const purchaseDetails = isFlexiblePack
        ? "Your 10 class credits are valid for three months from purchase. Use them for CrossFit, HYROX and other eligible coached adult classes. You can view your remaining credits and expiry date in the MTC app."
        : isOffshore
          ? "Your Offshore Membership includes unlimited classes while you are home for £49 per month, with no joining fee. A three-month minimum term and 30 days' cancellation notice apply."
          : "Booking access depends on your membership or course.";

      const standardHtml = `
        <div style="background:#111;color:#fff;padding:32px;font-family:Arial;border-radius:12px">
          <p style="color:#c9a84c;font-weight:bold">MORAY TRAINING CLUB</p>
          <h1>${escapeHtml(intro)}</h1>
          <p>Hi ${escapeHtml(name)},</p>
          <p><strong>Your purchase:</strong> ${escapeHtml(description)}</p>
          <p>Use the same email address you used at checkout when signing into or creating your MTC account.</p>
          <p>${escapeHtml(purchaseDetails)}</p>
          <p><a href="${escapeHtml(appUrl)}" style="display:inline-block;background:#c9a84c;color:#111;padding:16px 24px;border-radius:8px;font-weight:bold;text-decoration:none">OPEN THE MTC APP</a></p>
          <p>Need help? Contact moraytrainingclub@gmail.com.</p>
          <p>See you soon!<br>The MTC Team</p>
        </div>
      `;

      const resetLink = "https://app.morayperformanceandwellbeing.com/january-reset/onboarding";

      const html = isJanuaryReset
        ? `<div style="background:#111;color:#fff;padding:32px;font-family:Arial;border-radius:12px">
          <p style="color:#c9a84c;font-weight:bold">MORAY TRAINING CLUB</p>
          <h1>You're in. Your January Reset starts here.</h1>
          <p>Hi ${escapeHtml(name)},</p>
          <p>Your £99 January Reset payment is confirmed.</p>
          <p>Your six-week programme starts Monday 4 January 2027.</p>
          <p>You'll receive three coached sessions per week, personalised targets following coach review, nutrition guidance and weekly check-ins.</p>
          <p>Complete your confidential onboarding questionnaire so we can prepare for your first session.</p>
          <p><a href="${resetLink}" style="display:inline-block;background:#c9a84c;color:#111;padding:16px 24px;border-radius:8px;font-weight:bold;text-decoration:none">COMPLETE MY ONBOARDING</a></p>
          <p>Use the same email address you used at checkout.</p>
          <p>See you soon!<br>The MTC Team</p>
        </div>`
        : standardHtml;

      const resend = new Resend(process.env.RESEND_API_KEY);
      const { data, error } = await resend.emails.send({
        from, to: email, subject: isJanuaryReset
          ? "You're in! Complete your January Reset onboarding"
          : "Your MTC purchase is confirmed",
        html,
        text: isJanuaryReset
          ? `Hi ${name}, your January Reset payment is confirmed. Complete your onboarding at ${resetLink} using your checkout email.`
          : `Hi ${name},\n\n${intro}\nYour purchase: ${description}\n\n${purchaseDetails}\n\nOpen the MTC app to book your sessions: ${appUrl}\nSign in or create an account with the email used at checkout. If you purchased for someone else, follow the family/account setup instructions.\n\nSee you soon!\nThe MTC Team`,
      });
      if (error) throw error;
      const { error: markError } = await supabase.from("mtc_purchase_onboarding_emails")
        .update({ status: "sent", sent_at: new Date().toISOString(), resend_id: data?.id || null, last_error: null })
        .eq("order_id", orderId).eq("status", "sending");
      if (markError) throw markError;
    } catch (error) {
      await supabase.from("mtc_purchase_onboarding_emails")
        .update({ status: "failed", last_error: String(error).slice(0, 1000) })
        .eq("order_id", orderId).eq("status", "sending");
      throw error;
    }
  } catch (error) {
    console.error("[MTC ONBOARDING] Email failed; order fulfilment unaffected:", orderId, error);
  }
}
