import { scheduleBookingNotifications } from "@/lib/bookings/schedule-notifications";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function response(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    const bookingId = body?.bookingId;
    const token = body?.token;

    if (
      typeof bookingId !== "string" ||
      typeof token !== "string" ||
      !UUID.test(bookingId) ||
      !UUID.test(token)
    ) {
      return response({
        error: "This cancellation link is invalid."
      }, 400);
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      return response({
        error: "Cancellation is temporarily unavailable."
      }, 503);
    }

    const db = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data, error } = await db.rpc(
      "orbi_cancel_booking_by_customer",
      {
        p_booking_id: bookingId,
        p_cancel_token: token,
      }
    );

    if (error) {
      console.error(
        "Customer cancellation database error",
        error.code
      );

      return response({
        error: "Unable to cancel your appointment. Please try again."
      }, 500);
    }

    if (data !== true) {
      return response({
        error: "This appointment cannot be cancelled using this link. It may already be cancelled or have taken place."
      }, 409);
    }

    scheduleBookingNotifications(bookingId);

    return response({
      success: true,
      cancelled: true,
    });
  } catch {
    return response({
      error: "Unable to process your cancellation."
    }, 500);
  }
}
