import { assertMtcPrivatePurchaseEligibility } from "@/lib/integrations/mtc/mtc";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createPurchaseInvitation } from "@/lib/store/purchase-invitations";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(req: Request) {
  try {
    const token = req.headers.get("authorization")
      ?.match(/^Bearer (.+)$/i)?.[1];

    if (!token) {
      return json({ error: "Please sign in." }, 401);
    }

    const { data: auth, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !auth.user) {
      return json({ error: "Please sign in again." }, 401);
    }

    const body = await req.json();

    const organisationId = String(body.organisationId || "");
    const productId = String(body.productId || "");

    if (!organisationId || !productId) {
      return json({ error: "Missing organisation or product." }, 400);
    }

    const { data: memberships, error: membershipError } = await supabase
      .from("team_members")
      .select("role")
      .eq("user_id", auth.user.id)
      .eq("organisation_id", organisationId);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id,role")
      .eq("id", auth.user.id)
      .eq("organisation_id", organisationId)
      .maybeSingle();

    const isAdmin = (role: unknown) =>
      ["owner", "admin", "administrator"].includes(
        String(role || "").trim().toLowerCase()
      );

    if (membershipError || profileError) {
      return json({ error: "Organisation permissions could not be verified." }, 403);
    }

    if (
      !memberships?.some(row => isAdmin(row.role)) &&
      !isAdmin(profile?.role)
    ) {
      return json({ error: "Administrator permission is required." }, 403);
    }

    const { data: store, error: storeError } = await supabase
      .from("store_settings")
      .select("slug,is_live")
      .eq("organisation_id", organisationId)
      .single();

    if (storeError || !store?.slug || !store.is_live) {
      return json({ error: "An active storefront is required." }, 400);
    }

    const baseUrl = (
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.SITE_URL ||
      "https://www.tots-os.co.uk"
    ).replace(/\/$/, "");

    if (organisationId === "2c96d537-2be4-4917-8982-e7491300f15f") {
      const { data: product, error: productError } = await supabase
        .from("store_products")
        .select("id,sku")
        .eq("organisation_id", organisationId)
        .eq("id", productId)
        .single();

      if (productError || !product) {
        return json({ error: "Product could not be verified." }, 404);
      }

      if (
        product.id === "9e0f2082-d795-45ab-bbc4-339f11e35365" ||
        product.sku === "MTC-FLEXIBLE-WORKERS-10PACK"
      ) {
        await assertMtcPrivatePurchaseEligibility(
          String(body.customerEmail || "")
        );
      }
    }

    const invitation = await createPurchaseInvitation({
      organisationId,
      productId,
      customerEmail: String(body.customerEmail || ""),
      customerName: String(body.customerName || ""),
      approvedBy: auth.user.id,
      eligibilityVerified: body.eligibilityVerified === true,
      eligibilityNotes: String(body.eligibilityNotes || ""),
    });

    return json({
      success: true,
      invitationId: invitation.id,
      expiresAt: invitation.expiresAt,
      url: `${baseUrl}/shop/${encodeURIComponent(store.slug)}/private/${invitation.token}`,
    });
  } catch (error) {
    return json({
      error: error instanceof Error
        ? error.message
        : "Could not create private invitation.",
    }, 400);
  }
}


async function authoriseInvitationManagement(
  req: Request,
  organisationId: string
) {
  const token = req.headers.get("authorization")
    ?.match(/^Bearer (.+)$/i)?.[1];

  if (!token || !organisationId) return false;

  const { data: auth, error } =
    await supabase.auth.getUser(token);

  if (error || !auth.user) return false;

  const [membership, profile] = await Promise.all([
    supabase.from("team_members")
      .select("role")
      .eq("user_id", auth.user.id)
      .eq("organisation_id", organisationId),

    supabase.from("profiles")
      .select("role")
      .eq("id", auth.user.id)
      .eq("organisation_id", organisationId)
      .maybeSingle()
  ]);

  if (membership.error || profile.error) return false;

  const allowed = (role: unknown) =>
    ["owner", "admin", "administrator"].includes(
      String(role || "").trim().toLowerCase()
    );

  return Boolean(
    membership.data?.some(row => allowed(row.role)) ||
    allowed(profile.data?.role)
  );
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const organisationId =
    url.searchParams.get("organisationId") || "";

  if (!await authoriseInvitationManagement(req, organisationId)) {
    return json({ error: "Administrator permission required." }, 403);
  }

  const { data, error } = await supabase
    .from("store_purchase_invitations")
    .select(
      "id,product_id,customer_email,customer_name,status,approved_at,expires_at,redeemed_at,revoked_at"
    )
    .eq("organisation_id", organisationId)
    .order("approved_at", { ascending: false })
    .limit(200);

  if (error) {
    return json({ error: "Unable to load invitations." }, 500);
  }

  return json({
    success: true,
    invitations: (data || []).map(row => ({
      ...row,
      status:
        row.status === "pending" &&
        Date.parse(row.expires_at) <= Date.now()
          ? "expired"
          : row.status
    }))
  });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const organisationId = String(body.organisationId || "");
  const invitationId = String(body.invitationId || "");

  if (!await authoriseInvitationManagement(req, organisationId)) {
    return json({ error: "Administrator permission required." }, 403);
  }

  if (body.action !== "revoke" || !invitationId) {
    return json({ error: "Invalid invitation action." }, 400);
  }

  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("store_purchase_invitations")
    .update({
      status: "revoked",
      revoked_at: now,
      updated_at: now
    })
    .eq("organisation_id", organisationId)
    .eq("id", invitationId)
    .eq("status", "pending")
    .is("order_id", null)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return json({
      error: "Only unused invitations can be revoked here."
    }, 409);
  }

  return json({ success: true });
}
