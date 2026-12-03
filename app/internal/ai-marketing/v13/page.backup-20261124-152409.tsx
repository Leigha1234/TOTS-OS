"use client";

import { useState } from "react";

export default function MarketingV13() {
  const [business, setBusiness] = useState("Moray Training Club");
  const [goal, setGoal] = useState("");
  const [budget, setBudget] = useState("10");
  const [mode, setMode] = useState("assistant");
  const [social, setSocial] = useState(true);
  const [ads, setAds] = useState(true);
  const [email, setEmail] = useState(true);
  const [message, setMessage] = useState("");

  const card = "rounded-2xl border border-gray-200 bg-white p-6 shadow-sm";
  const input = "w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-emerald-700";

  function preparePlan() {
    if (!goal.trim()) {
      setMessage("Tell ORBI what you want to achieve first.");
      return;
    }

    setMessage(
      `Marketing brief prepared for ${business}.\n\n` +
      `Goal: ${goal}\n` +
      `Advertising budget limit: £${budget || "0"}/day\n` +
      `Channels: ${[
        social && "Social Media",
        ads && "Advertising",
        email && "Email Marketing"
      ].filter(Boolean).join(", ") || "None selected"}\n` +
      `Mode: ${mode === "assistant" ? "Assistant" : "Autopilot requested"}\n\n` +
      "This is a planning preview. No posts, ads or emails have been created, scheduled or sent."
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f8f7] px-5 py-10 text-gray-900">
      <div className="mx-auto max-w-5xl space-y-6">

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-emerald-900">
              ORBI / AI MARKETING
            </p>
            <h1 className="mt-2 text-3xl font-semibold">
              Your AI Marketing Assistant
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              One assistant. Every marketing channel. One simple workspace.
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-4 py-2 text-xs font-semibold text-emerald-900">
            V13 Preview · No live actions
          </span>
        </header>

        <section className={card}>
          <h2 className="text-xl font-semibold">
            What would you like ORBI to achieve?
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Describe your marketing goal in plain English.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium">Business</label>
              <input
                className={input}
                value={business}
                onChange={(e) => setBusiness(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Your marketing goal
              </label>
              <textarea
                className={input}
                rows={5}
                placeholder="Example: Get more beginner HYROX bookings. Post on Instagram and Facebook four times per week, run local ads and create a monthly email newsletter."
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Maximum daily advertising budget (£)
              </label>
              <input
                className={input}
                type="number"
                min="0"
                step="1"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
              <p className="mt-1 text-xs text-gray-500">
                Planning only. This does not authorise or spend money.
              </p>
            </div>
          </div>
        </section>

        <section className={card}>
          <h2 className="text-lg font-semibold">Marketing channels</h2>
          <p className="mt-1 text-sm text-gray-500">
            Choose what ORBI should include in your strategy.
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {[
              { label: "Social Media", value: social, set: setSocial, icon: "📱" },
              { label: "Paid Advertising", value: ads, set: setAds, icon: "📣" },
              { label: "Email Marketing", value: email, set: setEmail, icon: "✉️" }
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => item.set(!item.value)}
                className={`rounded-xl border p-5 text-left transition ${
                  item.value
                    ? "border-emerald-700 bg-emerald-50"
                    : "border-gray-200 bg-white"
                }`}
              >
                <div className="text-2xl">{item.icon}</div>
                <div className="mt-3 font-semibold">{item.label}</div>
                <div className="mt-2 text-xs text-gray-500">
                  {item.value ? "✓ Included" : "Not included"}
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className={card}>
          <h2 className="text-lg font-semibold">How should ORBI work?</h2>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode("assistant")}
              className={`rounded-xl border p-5 text-left ${
                mode === "assistant"
                  ? "border-emerald-700 bg-emerald-50"
                  : "border-gray-200"
              }`}
            >
              <div className="font-semibold">🤖 Assistant Mode</div>
              <p className="mt-2 text-sm text-gray-500">
                ORBI prepares your marketing for you to review.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode("autopilot")}
              className={`rounded-xl border p-5 text-left ${
                mode === "autopilot"
                  ? "border-emerald-700 bg-emerald-50"
                  : "border-gray-200"
              }`}
            >
              <div className="font-semibold">⚡ Autopilot Mode</div>
              <p className="mt-2 text-sm text-gray-500">
                Future option for approved automatic publishing and campaigns.
              </p>
            </button>
          </div>

          <p className="mt-4 text-xs text-amber-700">
            Autopilot is not active in this preview. Selecting it does not
            enable publishing, sending or advertising.
          </p>
        </section>

        <button
          type="button"
          onClick={preparePlan}
          className="w-full rounded-xl bg-[#104b3c] px-6 py-4 font-semibold text-white hover:bg-[#0b392d]"
        >
          ✨ Prepare My Marketing Brief
        </button>

        {message && (
          <section className={card}>
            <h2 className="mb-3 text-lg font-semibold">Your marketing brief</h2>
            <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-gray-700">
              {message}
            </pre>
          </section>
        )}

        <footer className="py-4 text-center text-xs text-gray-400">
          ORBI AI Marketing V13 · Internal preview · No live publishing
        </footer>
      </div>
    </main>
  );
}
