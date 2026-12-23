import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { scheduleBookingNotifications } from "@/lib/bookings/schedule-notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function response(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      return response({
        error: "Booking cancellation is temporarily unavailable.",
      }, 503);
    }

    const authorization =
      request.headers.get("authorization") || "";

    const accessToken = authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : "";

    if (!accessToken) {
      return response({
        error: "You must be signed in to cancel a booking.",
      }, 401);
    }

    const body = await request.json().catch(() => null);
    const eventId = body?.eventId;

    if (typeof eventId !== "string" || !UUID.test(eventId)) {
      return response({
        error: "A valid booking event ID is required.",
      }, 400);
    }

    const db = createClient(url, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const {
      data: { user },
      error: userError,
    } = await db.auth.getUser(accessToken);

    if (userError || !user) {
      return response({
        error: "Your session could not be verified.",
      }, 401);
    }

    const { data: booking, error: bookingError } = await db
      .from("bookings")
      .select("id")
      .eq("event_id", eventId)
      .eq("user_id", user.id)
      .eq("status", "confirmed")
      .maybeSingle();

    if (bookingError) {
      return response({
        error: "Unable to retrieve the booking.",
      }, 500);
    }

    if (!booking) {
      return response({
        error: "No confirmed booking was found.",
      }, 404);
    }

    const { data: bookingId, error: cancelError } =
      await db.rpc("orbi_cancel_booking_by_owner", {
        p_event_id: eventId,
        p_owner_id: user.id,
      });

    if (
      cancelError ||
      typeof bookingId !== "string" ||
      !UUID.test(bookingId)
    ) {
      console.error(
        "Owner booking cancellation failed",
        cancelError?.code
      );

      return response({
        error: "Unable to cancel this appointment.",
      }, 409);
    }

    try {
      scheduleBookingNotifications(bookingId);
    } catch {
      console.error(
        "Unable to schedule immediate booking notification"
      );
    }

    return response({
      success: true,
      cancelled: true,
      bookingId,
    });
  } catch {
    return response({
      error: "Unable to process your cancellation.",
    }, 500);
  }
}
