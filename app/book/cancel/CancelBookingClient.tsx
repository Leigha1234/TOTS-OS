"use client";

import { useEffect, useState } from "react";
import {
  CalendarX,
  CheckCircle2,
  Loader2,
} from "lucide-react";

export default function CancelBookingClient() {
  const [bookingId, setBookingId] = useState("");
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Keep the cancellation token in the URL fragment,
    // rather than sending it in server request URLs.
    const params = new URLSearchParams(
      window.location.hash.slice(1)
    );

    setBookingId(params.get("booking") || "");
    setToken(params.get("token") || "");
    setReady(true);
  }, []);

  async function cancelAppointment() {
    if (busy || cancelled || !bookingId || !token) return;

    setBusy(true);
    setError("");

    try {
      const response = await fetch(
        "/api/bookings/customer-cancel",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            bookingId,
            token,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.cancelled) {
        throw new Error(
          result.error || "Unable to cancel appointment."
        );
      }

      setCancelled(true);

      window.history.replaceState(
        null,
        "",
        window.location.pathname
      );

      setToken("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-5 py-12">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl">

        <div className="bg-[#0F3D32] px-8 py-6 text-white">
          <p className="text-2xl font-bold tracking-tight">
            ORBI.
          </p>
          <p className="mt-1 text-xs uppercase tracking-widest text-white/70">
            Bookings
          </p>
        </div>

        <div className="p-8 sm:p-10">

          {cancelled ? (
            <>
              <CheckCircle2
                size={44}
                className="mb-5 text-[#0F3D32]"
              />

              <h1 className="text-2xl font-bold text-stone-900">
                Appointment cancelled
              </h1>

              <p className="mt-4 text-sm leading-7 text-stone-600">
                Your appointment has been cancelled and the
                business will be notified.
              </p>

              <p className="mt-4 text-sm leading-7 text-stone-600">
                If you paid online, please contact the business
                regarding any refund you may be entitled to.
                Refunds are not processed automatically.
              </p>
            </>
          ) : (
            <>
              <CalendarX
                size={40}
                className="mb-5 text-[#0F3D32]"
              />

              <h1 className="text-2xl font-bold text-stone-900">
                Cancel your appointment?
              </h1>

              <p className="mt-4 text-sm leading-7 text-stone-600">
                Confirm below to cancel your appointment.
                Your reserved time will be released and made
                available to other customers.
              </p>

              <div className="mt-5 rounded-xl bg-stone-50 p-4 text-sm leading-6 text-stone-600">
                Any applicable refunds will be handled directly
                by the business in accordance with its
                cancellation policy.
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              {ready && (!bookingId || !token) ? (
                <p className="mt-5 text-sm text-red-700">
                  This cancellation link is incomplete.
                  Please use the link in your booking email.
                </p>
              ) : (
                <button
                  type="button"
                  disabled={!ready || busy}
                  onClick={() => void cancelAppointment()}
                  className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F3D32] px-5 py-4 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {busy && (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  {busy
                    ? "Cancelling..."
                    : "Confirm cancellation"}
                </button>
              )}

              <p className="mt-4 text-center text-xs text-stone-500">
                Changed your mind? Close this page to keep
                your appointment.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
