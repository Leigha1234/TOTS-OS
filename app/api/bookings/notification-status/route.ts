import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const token = request.headers
      .get("authorization")
      ?.match(/^Bearer (.+)$/i)?.[1];

    if (!token) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      return NextResponse.json(
        { error: "Service unavailable" },
        { status: 503 }
      );
    }

    const admin = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: auth, error: authError } =
      await admin.auth.getUser(token);

    if (authError || !auth.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { bookingId } = await request.json();

    if (
      typeof bookingId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bookingId)
    ) {
      return NextResponse.json(
        { error: "Invalid booking" },
        { status: 400 }
      );
    }

    const { data: booking, error: bookingError } =
      await admin
        .from("bookings")
        .select("id")
        .eq("id", bookingId)
        .eq("user_id", auth.user.id)
        .maybeSingle();

    if (bookingError) {
      return NextResponse.json(
        { error: "Unable to check booking" },
        { status: 503 }
      );
    }

    if (!booking) {
      return NextResponse.json(
        { error: "Booking not found" },
        { status: 404 }
      );
    }

    const { data: notifications, error } =
      await admin
        .from("booking_notifications")
        .select("recipient_type,status")
        .eq("booking_id", bookingId)
        .eq("notification_type", "confirmation");

    if (error) {
      return NextResponse.json(
        { error: "Unable to check email status" },
        { status: 503 }
      );
    }

    const rows = notifications ?? [];

    const customerSent = rows.some(
      row =>
        row.recipient_type === "customer" &&
        row.status === "sent"
    );

    const ownerSent = rows.some(
      row =>
        row.recipient_type === "owner" &&
        row.status === "sent"
    );

    const needsReview = rows.some(
      row => row.status === "manual_review"
    );

    return NextResponse.json(
      {
        status:
          customerSent && ownerSent
            ? "sent"
            : needsReview
              ? "attention"
              : "sending",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to check email status" },
      { status: 500 }
    );
  }
}
