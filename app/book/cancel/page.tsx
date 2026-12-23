import type { Metadata } from "next";
import { Suspense } from "react";
import CancelBookingClient from "./CancelBookingClient";

export const metadata: Metadata = {
  title: "Cancel appointment | ORBI.",
  robots: {
    index: false,
    follow: false,
  },
  referrer: "no-referrer",
};

export default function CancelBookingPage() {
  return (
    <Suspense fallback={
      <div className="p-12 text-center">
        Loading appointment...
      </div>
    }>
      <CancelBookingClient />
    </Suspense>
  );
}
