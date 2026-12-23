import "server-only";
import { after } from "next/server";
import { processBookingNotifications } from "./notifications";

export function scheduleBookingNotifications(
  bookingId: string
) {
  if (process.env.BOOKING_NOTIFICATIONS_ENABLED !== "true") {
    return;
  }

  after(async () => {
    try {
      await processBookingNotifications(2, bookingId);
    } catch {
      // The durable queue remains available for the cron worker.
      console.error("Immediate booking notification processing failed");
    }
  });
}
