import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import PrivatePurchaseForm from "../private/[token]/PrivatePurchaseForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Flexible Workers' 10-Class Pack | Moray Training Club",
  robots: { index: false, follow: false },
};

export default async function FlexibleWorkersPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug !== "moray-training-club") notFound();

  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  const organisationId = "2c96d537-2be4-4917-8982-e7491300f15f";

  const [store, product] = await Promise.all([
    db.from("store_settings")
      .select("store_name,is_live")
      .eq("organisation_id", organisationId)
      .eq("slug", slug)
      .single(),
    db.from("store_products")
      .select("id,name,description,price,purchase_type,purchase_access,status,is_active,selling_model")
      .eq("organisation_id", organisationId)
      .eq("sku", "MTC-FLEXIBLE-WORKERS-10PACK")
      .single()
  ]);

  const item = product.data;

  if (
    store.error || product.error ||
    !store.data?.is_live || !item ||
    item.purchase_access !== "private" ||
    item.status !== "active" ||
    item.is_active !== true ||
    item.purchase_type !== "one_off" ||
    item.selling_model !== "service" ||
    Number(item.price) !== 120
  ) notFound();

  return (
    <PrivatePurchaseForm
      storeSlug={slug}
      storeName={store.data.store_name || "Moray Training Club"}
      token=""
      sharedFlexible
      email=""
      customerName=""
      product={{
        id: item.id,
        name: item.name,
        description: item.description ||
          "For offshore, forces and shift workers. We'll ask to see proof of work.",
        price: 120,
        subscription: false,
        interval: "month",
        offshore: false,
        flexible: true
      }}
    />
  );
}
