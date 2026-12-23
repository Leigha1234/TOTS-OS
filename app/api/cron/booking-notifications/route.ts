import { NextResponse } from "next/server";
import { processBookingNotifications } from "@/lib/bookings/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (
    !secret ||
    request.headers.get("authorization") !== `Bearer ${secret}`
  ) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const result = await processBookingNotifications(10);

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch {
    console.error("Booking notification worker failed");

    return NextResponse.json(
      { error: "Notification processing failed" },
      { status: 500 }
    );
  }
}
