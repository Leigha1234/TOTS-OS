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
      month,
    } = body ?? {};

    if (
      typeof bookingPageId !== "string" ||
      !uuid.test(bookingPageId) ||
      (serviceId != null &&
        (typeof serviceId !== "string" ||
          !uuid.test(serviceId))) ||
      typeof month !== "string" ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)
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
      "orbi_public_month_availability",
      {
        p_booking_page_id: bookingPageId,
        p_booking_service_id: serviceId ?? null,
        p_month: `${month}-01`,
      }
    );

    if (error) {
      console.error(
        "Monthly booking availability failed:",
        error.code
      );

      return NextResponse.json(
        { error: "Unable to load monthly availability" },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { dates: data ?? [] },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load availability" },
      { status: 500 }
    );
  }
}
