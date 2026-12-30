"use client";

import { useState } from "react";

type Props = {
  storeSlug: string;
  storeName: string;
  token: string;
  email: string;
  customerName: string;
  product: {
    id: string;
    name: string;
    description: string;
    price: number;
    subscription: boolean;
    interval: string;
    offshore: boolean;
    flexible: boolean;
  };
};

export default function PrivatePurchaseForm({
  storeSlug,
  storeName,
  token,
  email,
  customerName,
  product,
}: Props) {
  const nameParts = customerName.trim().split(/\s+/);

  const [firstName, setFirstName] = useState(nameParts[0] || "");
  const [lastName, setLastName] = useState(nameParts.slice(1).join(" "));
  const [phone, setPhone] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const terms = product.offshore
    ? "£49 per month. No joining fee. A minimum membership term of 3 months applies, followed by 30 days' notice to cancel."
    : product.flexible
      ? "£120 one-off payment. Includes 10 coached adult class credits, valid for 3 months from purchase. No automatic renewal. Proof of eligible employment is required."
      : product.subscription
        ? `Recurring payment of £${product.price.toFixed(2)} per ${product.interval}.`
        : `One-off payment of £${product.price.toFixed(2)}.`;

  async function checkout(event: React.FormEvent) {
    event.preventDefault();

    if (!accepted || loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/store-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeSlug,
          invitationToken: token,
          acceptedTerms: true,
          items: [{ productId: product.id, quantity: 1 }],
          customer: {
            name: `${firstName} ${lastName}`.trim(),
            email,
            phone,
          },
          beneficiaries: product.offshore
            ? [{
                productId: product.id,
                slotKey: `${product.id}:0:adult:1`,
                beneficiaryType: "adult",
                isPrimary: true,
                firstName,
                lastName,
                email,
                phone,
                relationshipToPayer: "self",
              }]
            : [],
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.checkoutUrl) {
        throw new Error(result.error || "Checkout could not be started.");
      }

      window.location.assign(result.checkoutUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-stone-950 px-5 py-12 text-white">
      <div className="mx-auto max-w-xl">
        <p className="text-sm font-bold uppercase tracking-widest text-yellow-300">
          {storeName}
        </p>

        <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-8">
          <span className="rounded-full bg-yellow-300 px-3 py-1 text-xs font-bold text-black">
            Private invitation
          </span>

          <h1 className="mt-5 text-3xl font-bold">{product.name}</h1>

          <p className="mt-4 text-stone-300">{product.description}</p>

          <div className="mt-6 text-4xl font-bold text-yellow-300">
            £{product.price.toFixed(2)}
            <span className="ml-2 text-base font-normal text-stone-300">
              {product.subscription ? `per ${product.interval}` : "one-off"}
            </span>
          </div>

          <form onSubmit={checkout} className="mt-8 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">
                First name
                <input
                  required
                  value={firstName}
                  onChange={e => setFirstName(e.target.value)}
                  className="mt-2 w-full rounded-xl bg-white p-3 text-black"
                />
              </label>

              <label className="text-sm">
                Last name
                <input
                  required
                  value={lastName}
                  onChange={e => setLastName(e.target.value)}
                  className="mt-2 w-full rounded-xl bg-white p-3 text-black"
                />
              </label>
            </div>

            <label className="block text-sm">
              Approved email address
              <input
                type="email"
                value={email}
                readOnly
                className="mt-2 w-full rounded-xl bg-stone-800 p-3 text-stone-300"
              />
              <span className="mt-2 block text-xs text-stone-400">
                Your purchase will be linked to this email address.
              </span>
            </label>

            <label className="block text-sm">
              Mobile number
              <input
                required
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="mt-2 w-full rounded-xl bg-white p-3 text-black"
              />
            </label>

            <div className="rounded-xl border border-white/10 p-4">
              <h2 className="font-semibold">Purchase terms</h2>
              <p className="mt-2 text-sm leading-relaxed text-stone-300">
                {terms}
              </p>

              <label className="mt-4 flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  required
                  checked={accepted}
                  onChange={e => setAccepted(e.target.checked)}
                  className="mt-1"
                />
                I have read and agree to the purchase terms above.
              </label>
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-red-950 p-3 text-sm text-red-200">
                {error}
              </p>
            )}

            <button
              disabled={!accepted || loading}
              className="w-full rounded-xl bg-yellow-300 p-4 font-bold text-black disabled:opacity-40"
            >
              {loading ? "Preparing checkout..." : "Continue to secure payment"}
            </button>

            <p className="text-center text-xs text-stone-400">
              Secure payment powered by Stripe
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}
