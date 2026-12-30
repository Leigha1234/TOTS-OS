import { notFound } from "next/navigation";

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

  const email = "mailto:moraytrainingclub@gmail.com?subject=" +
    encodeURIComponent("Flexible Workers 10-Class Pack Application") +
    "&body=" + encodeURIComponent(
      "Full name: \\nEmail address: \\nMobile number: \\nOccupation: \\nWorking pattern: \\nExisting MTC membership: \\n\\nPlease let me know how to provide proof of employment."
    );

  return (
    <main className="min-h-screen bg-black px-5 py-12 text-white">
      <div className="mx-auto max-w-xl">
        <p className="font-bold uppercase tracking-widest text-yellow-300">
          Moray Training Club
        </p>

        <div className="mt-6 rounded-3xl border border-white/15 bg-white/5 p-8">
          <h1 className="text-3xl font-black">
            Flexible Workers&apos; 10-Class Pack
          </h1>

          <p className="mt-5 text-5xl font-black text-yellow-300">
            £120
          </p>

          <p className="mt-2 text-stone-300">One-off payment</p>

          <p className="mt-6 text-stone-300">
            For offshore, forces and shift workers.
            We&apos;ll ask to see proof of work.
          </p>

          <ul className="mt-6 space-y-3">
            <li>✓ 10 coached adult class credits</li>
            <li>✓ CrossFit, HYROX and eligible adult classes</li>
            <li>✓ Valid for 3 months from purchase</li>
            <li>✓ No automatic renewal</li>
          </ul>

          <div className="mt-8 rounded-xl bg-white/10 p-5">
            <h2 className="font-bold">Eligibility</h2>
            <p className="mt-2 text-sm text-stone-300">
              Available to eligible flexible workers who cannot
              commit to a regular weekly membership. Existing
              monthly members cannot switch directly to this pack.
              Applications must be approved before payment.
            </p>
          </div>

          <a
            href={email}
            className="mt-8 block rounded-xl bg-yellow-300 p-4 text-center font-black text-black"
          >
            Apply for the 10-class pack
          </a>

          <p className="mt-4 text-center text-sm text-stone-400">
            Once approved, we will send you a secure payment link.
          </p>
        </div>
      </div>
    </main>
  );
}
