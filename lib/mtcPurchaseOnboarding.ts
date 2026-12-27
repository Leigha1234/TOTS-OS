import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { welcomePackEmail } from "@/lib/mtcWelcomePackEmail";

const MTC_ORGANISATION_ID = "2c96d537-2be4-4917-8982-e7491300f15f";
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

type Order = { id: string; organisation_id: string; order_number: string; payment_status: string; customer_email: string | null; customer_name: string | null };
type Item = { product_id: string | null; product_name: string; sku: string | null };

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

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
      ? await supabase.from("store_products").select("id,external_system,external_plan_code").in("id", productIds)
      : { data: [], error: null };
    if (productsError) throw productsError;
    const integratedIds = new Set((products || []).filter(p => p.external_system === "mtc").map(p => p.id));
    const isJanuaryReset = lines.some(line =>
      line.product_id === "75c4b1ca-1113-49e8-979d-57896a930f69"
    );

    const eligible = lines.filter(line =>
      line.product_id === "75c4b1ca-1113-49e8-979d-57896a930f69" ||
      (line.product_id && integratedIds.has(line.product_id)) ||
      /\b(hyrox|crossfit|mum.fit|strong|programme|course|class pack|session pack|walk.in|open gym|membership|credits?)\b/i.test(line.product_name)
    );
    if (!eligible.length) return;

    const email = paidOrder.customer_email?.trim().toLowerCase();
    if (!email) { console.warn("[MTC ONBOARDING] Missing customer email", orderId); return; }
    const appUrl = process.env.MTC_APP_URL;
    if (!appUrl || !/^https:\/\//i.test(appUrl)) throw new Error("MTC_APP_URL must be an HTTPS link to the MTC app");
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
      const pack = welcomePackEmail();

      const purchaseIntro = `
        <div style="padding:22px;background:#191919;border:1px solid #c9a84c;border-radius:10px;margin-bottom:24px;color:#fff">
          <h2 style="color:#c9a84c">YOUR PURCHASE IS CONFIRMED</h2>
          <p>Hi ${escapeHtml(name)},</p>
          <p>${escapeHtml(intro)}</p>
          <p><strong>Your purchase:</strong> ${escapeHtml(description)}</p>
          <p>Use the same email address you used at checkout when creating your MTC account.</p>
          <p>If you purchased for someone else, follow the family and account setup instructions.</p>
          <p>Booking access depends on your membership or course.</p>
        </div>
      `;

      const marker = '<div style="padding:28px;">';

      if (!pack.html.includes(marker)) {
        throw new Error("Welcome pack insertion point missing");
      }

      const standardHtml = pack.html.replace(marker, marker + purchaseIntro);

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
          : "Your MTC purchase is confirmed | Your Welcome Pack",
        html,
        text: isJanuaryReset
          ? `Hi ${name}, your January Reset payment is confirmed. Complete your onboarding at ${resetLink} using your checkout email.`
          : `Hi ${name},\n\n${intro}\nYour purchase: ${description}\n\nOpen the MTC app to book your sessions: ${appUrl}\nSign in or create an account with the email used at checkout. If you purchased for someone else, follow the family/account setup instructions.\n\nSee you soon!\nThe MTC Team`,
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
