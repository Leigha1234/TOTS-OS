import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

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

export function normaliseInvitationEmail(value: unknown) {
  return typeof value === "string"
    ? value.trim().toLowerCase()
    : "";
}

export function hashPurchaseToken(token: string) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export async function createPurchaseInvitation(input: {
  organisationId: string;
  productId: string;
  customerEmail: string;
  customerName?: string;
  approvedBy: string;
  eligibilityVerified: boolean;
  eligibilityNotes?: string;
}) {
  const email = normaliseInvitationEmail(input.customerEmail);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid customer email address.");
  }

  if (!input.eligibilityVerified) {
    throw new Error("Confirm the customer's eligibility first.");
  }

  const { data: product, error: productError } = await supabase
    .from("store_products")
    .select("id,organisation_id,name,purchase_access,status,is_active")
    .eq("id", input.productId)
    .eq("organisation_id", input.organisationId)
    .single();

  if (productError || !product) {
    throw new Error("Product not found.");
  }

  if (
    product.status !== "active" ||
    product.is_active !== true ||
    !["private", "contact_only"].includes(product.purchase_access)
  ) {
    throw new Error("This product is not available for private invitations.");
  }

  const token = randomBytes(32).toString("hex");

  const { data, error } = await supabase
    .from("store_purchase_invitations")
    .insert({
      organisation_id: input.organisationId,
      product_id: input.productId,
      customer_email: email,
      customer_name: input.customerName?.trim() || null,
      token_hash: hashPurchaseToken(token),
      approved_by: input.approvedBy,
      eligibility_verified: true,
      eligibility_notes: input.eligibilityNotes?.trim() || null,
      status: "pending",
      expires_at: new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
      ).toISOString(),
    })
    .select("id,expires_at")
    .single();

  if (error || !data) {
    throw new Error("The private purchase invitation could not be created.");
  }

  return {
    id: data.id,
    token,
    expiresAt: data.expires_at,
  };
}

export async function getPurchaseInvitation(token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) {
    throw new Error("Invalid purchase invitation.");
  }

  const { data, error } = await supabase
    .from("store_purchase_invitations")
    .select("*")
    .eq("token_hash", hashPurchaseToken(token))
    .maybeSingle();

  if (error || !data) {
    throw new Error("Purchase invitation not found.");
  }

  if (
    data.status !== "pending" ||
    data.revoked_at ||
    data.redeemed_at ||
    data.order_id ||
    !data.eligibility_verified ||
    Date.parse(data.expires_at) <= Date.now()
  ) {
    throw new Error(
      "This invitation has expired, been used or is no longer available."
    );
  }

  return data;
}
