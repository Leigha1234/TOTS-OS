import Stripe from "stripe";

const secret = process.env.STRIPE_SECRET_KEY;

if (!secret) {
  throw new Error("Missing STRIPE_SECRET_KEY");
}

if (!secret.startsWith("sk_test_") && !(secret.startsWith("sk_live_") && process.argv.includes("--live"))) {
  throw new Error("Use a test key or explicitly pass --live to create live prices.");
}

const stripe = new Stripe(secret);

const products = [
  ["clientsProjects", "ORBI Clients & Projects", 2000],
  ["clientsBookings", "ORBI Clients & Bookings", 2000],
  ["agencies", "ORBI Agencies", 2000],
  ["finance", "ORBI Finance", 2000],
  ["social", "ORBI Social Studio", 2000],
  ["email", "ORBI Email Marketing", 2000],
  ["store", "ORBI Store", 2000],
  ["complete", "ORBI Complete", 12000],
  ["agency10", "ORBI Agency Upgrade - 10 Clients", 1500],
  ["agency20", "ORBI Agency Upgrade - 20 Clients", 4000],
  ["agency50", "ORBI Agency Upgrade - 50 Clients", 10500],
  ["agencyStaff", "ORBI Additional Agency Staff Seat", 500],
  ["aiStarter", "Clarity AI Starter", 1900],
  ["aiPlus", "Clarity AI Plus", 3900],
  ["aiPro", "Clarity AI Pro", 6900],
];

for (const [key, name, amount] of products) {
  const lookupKey = `tots_v3_${key}_monthly`;

  const existing = await stripe.prices.list({
    lookup_keys: [lookupKey],
    limit: 10,
  });

  if (existing.data.length) {
    const price = existing.data[0];

    if (
      price.unit_amount !== amount ||
      price.currency !== "gbp" ||
      price.recurring?.interval !== "month" ||
      price.recurring?.interval_count !== 1 ||
      !price.active
    ) {
      throw new Error(`Incorrect existing price: ${lookupKey}`);
    }

    console.log(`EXISTS: ${name} - £${amount / 100}`);
    continue;
  }

  const product = await stripe.products.create(
    {
      name,
      metadata: {
        tots_billing_key: key,
        tots_billing_model: "modular_v3",
        tots_billing_version: "v3",
        tots_source: "orbi",
      },
    },
    { idempotencyKey: `orbi-v3-product-${key}` }
  );

  const price = await stripe.prices.create(
    {
      product: product.id,
      currency: "gbp",
      unit_amount: amount,
      recurring: {
        interval: "month",
      },
      lookup_key: lookupKey,
      metadata: {
        tots_billing_key: key,
        tots_billing_model: "modular_v3",
        tots_billing_version: "v3",
      },
    },
    { idempotencyKey: `orbi-v3-price-${key}` }
  );

  console.log(
    `CREATED: ${name} - £${amount / 100} - ${price.id}`
  );
}

console.log("ORBI V3 Stripe pricing sync complete.");
