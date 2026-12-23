import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      bookingPageId,
      serviceId,
      date,
    } = body ?? {};

    if (
      typeof bookingPageId !== "string" ||
      !uuid.test(bookingPageId) ||
      (serviceId != null &&
        (typeof serviceId !== "string" || !uuid.test(serviceId))) ||
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return NextResponse.json(
        { error: "Invalid availability request" },
        { status: 400 }
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      return NextResponse.json(
        { error: "Booking service unavailable" },
        { status: 503 }
      );
    }

    const db = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data, error } = await db.rpc(
      "orbi_public_available_slots",
      {
        p_booking_page_id: bookingPageId,
        p_booking_service_id: serviceId ?? null,
        p_date: date,
      }
    );

    if (error) {
      console.error("Booking availability failed:", error);

      return NextResponse.json(
        { error: "Unable to load available appointments" },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { slots: data ?? [] },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch (error) {
    console.error("Booking availability request failed:", error);

    return NextResponse.json(
      { error: "Unable to load availability" },
      { status: 500 }
    );
  }
}
