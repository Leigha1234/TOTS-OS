import { createClient } from "@supabase/supabase-js";
import { getPurchaseInvitation } from "@/lib/store/purchase-invitations";
import PrivatePurchaseForm from "./PrivatePurchaseForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Private purchase invitation",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};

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

export default async function PrivatePurchasePage({
  params,
}: {
  params: Promise<{ slug: string; token: string }>;
}) {
  const { slug, token } = await params;

  try {
    const invitation = await getPurchaseInvitation(token);

    const { data: store } = await supabase
      .from("store_settings")
      .select("store_name,slug,is_live")
      .eq("organisation_id", invitation.organisation_id)
      .eq("slug", slug)
      .single();

    const { data: product } = await supabase
      .from("store_products")
      .select("id,name,description,price,purchase_type,billing_interval,purchase_access,status,is_active,sku,external_plan_code")
      .eq("id", invitation.product_id)
      .eq("organisation_id", invitation.organisation_id)
      .single();

    if (
      !store?.is_live ||
      !product ||
      product.status !== "active" ||
      product.is_active !== true ||
      !["private", "contact_only"].includes(product.purchase_access)
    ) {
      throw new Error("Invitation unavailable.");
    }

    return (
      <PrivatePurchaseForm
        storeSlug={slug}
        storeName={store.store_name || "Store"}
        token={token}
        email={invitation.customer_email}
        customerName={invitation.customer_name || ""}
        product={{
          id: product.id,
          name: product.name,
          description: product.description || "",
          price: Number(product.price),
          subscription: product.purchase_type === "subscription",
          interval: product.billing_interval || "month",
          offshore: product.external_plan_code === "LEGACY_OFFSHORE",
          flexible: product.sku === "MTC-FLEXIBLE-WORKERS-10PACK",
        }}
      />
    );
  } catch {
    return (
      <main className="min-h-screen bg-stone-100 flex items-center justify-center p-6">
        <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow">
          <h1 className="text-2xl font-bold">
            Invitation unavailable
          </h1>
          <p className="mt-4 text-stone-600">
            This invitation may have expired, already been used,
            or been withdrawn. Please contact the business for help.
          </p>
        </div>
      </main>
    );
  }
}
