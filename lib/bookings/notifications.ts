import "server-only";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function validEmail(value: unknown): value is string {
  return typeof value === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function emailTemplate(
  heading: string,
  content: string
) {
  return `
    <div style="background:#FAF9F6;padding:32px 16px;font-family:Arial,sans-serif;color:#1E2A27">
      <div style="max-width:600px;margin:auto;background:white;border-radius:20px;overflow:hidden;border:1px solid #e7e5e4">
        <div style="background:#0F3D32;padding:28px;color:white">
          <div style="font-size:25px;font-weight:bold">ORBI.</div>
          <div style="font-size:12px;margin-top:5px">BOOKINGS</div>
        </div>
        <div style="padding:32px;line-height:1.7">
          <h1 style="font-size:24px;color:#0F3D32">${escapeHtml(heading)}</h1>
          ${content}
        </div>
        <div style="padding:20px;text-align:center;color:#78716c;font-size:12px">
          Powered by ORBI. · Everything in your orbit.
        </div>
      </div>
    </div>
  `;
}


function safeMeetingUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function escapeIcs(value: unknown): string {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function icsDate(value: string): string {
  return new Date(value)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function calendarAttachment(input: {
  eventId: string;
  title: string;
  start: string;
  end: string;
  location: string;
  meetingLink: string | null;
  createdAt: string;
}) {
  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ORBI//Bookings//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeIcs(input.eventId)}@tots-os.co.uk`,
    `DTSTAMP:${icsDate(input.createdAt)}`,
    `DTSTART:${icsDate(input.start)}`,
    `DTEND:${icsDate(input.end)}`,
    `SUMMARY:${escapeIcs(input.title)}`,
    `LOCATION:${escapeIcs(input.location)}`,
    `DESCRIPTION:${escapeIcs(input.meetingLink || "")}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");

  return {
    filename: "appointment.ics",
    content: Buffer.from(content, "utf8"),
  };
}

export async function processBookingNotifications(
  limit = 10,
  bookingId?: string
) {
  // Keep delivery disabled until the production email cutover.
  if (process.env.BOOKING_NOTIFICATIONS_ENABLED !== "true") {
    return {
      claimed: 0,
      sent: 0,
      failed: 0,
      manualReview: 0,
    };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const resendKey = process.env.RESEND_API_KEY;

  if (!url || !key || !resendKey) {
    throw new Error("Booking notifications not configured");
  }

  const db = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const resend = new Resend(resendKey);
  const from = "ORBI. Bookings <bookings@tots-os.co.uk>";
  const appUrl = "https://www.orbi-os.co.uk";

  const { data: notifications, error: claimError } =
    await db.rpc("orbi_claim_booking_notifications_v2", {
      p_limit: limit,
      p_booking_id: bookingId ?? null,
    });

  if (claimError) throw claimError;

  let sent = 0;
  let failed = 0;
  let manualReview = 0;

  for (const notification of notifications ?? []) {
    let deliveryAttempted = false;

    const updateNotification = async (
      values: Record<string, unknown>
    ) => {
      const { error } = await db
        .from("booking_notifications")
        .update({
          ...values,
          updated_at: new Date().toISOString(),
        })
        .eq("id", notification.id)
        .eq("status", "processing")
        .eq("attempts", notification.attempts);

      if (error) throw error;
    };

    try {
      const { data: booking, error: bookingError } = await db
        .from("bookings")
        .select(`
          id,
          booking_page_id,
          booking_service_id,
          organisation_id,
          user_id,
          event_id,
          invitee_name,
          invitee_email,
          start_time,
          end_time,
          status,
          cancel_token,
          cancellation_source,
          answers
        `)
        .eq("id", notification.booking_id)
        .single();

      if (bookingError || !booking) {
        throw new Error("Booking lookup failed");
      }

      const cancellation =
        notification.notification_type === "cancellation";

      if (
        (!cancellation && booking.status !== "confirmed") ||
        (cancellation && booking.status !== "cancelled")
      ) {
        await updateNotification({
          status: "manual_review",
          last_error: "Notification no longer matches booking status",
        });
        manualReview++;
        continue;
      }

      const { data: page, error: pageError } = await db
        .from("booking_pages")
        .select("title,timezone,allow_customer_cancellation")
        .eq("id", booking.booking_page_id)
        .eq("user_id", booking.user_id)
        .single();

      if (pageError || !page) {
        throw new Error("Booking page lookup failed");
      }

      let serviceName = page.title || "Appointment";

      if (booking.booking_service_id) {
        const { data: service, error: serviceError } = await db
          .from("booking_services")
          .select("name")
          .eq("id", booking.booking_service_id)
          .eq("booking_page_id", booking.booking_page_id)
          .maybeSingle();

        if (serviceError) throw serviceError;
        if (service?.name) serviceName = service.name;
      }

      const { data: profile, error: profileError } = await db
        .from("profiles")
        .select("full_name")
        .eq("id", booking.user_id)
        .maybeSingle();

      if (profileError) throw profileError;

      const ownerName = profile?.full_name || "there";

      let timezone = page.timezone || "Europe/London";

      try {
        new Intl.DateTimeFormat("en-GB", {
          timeZone: timezone,
        }).format();
      } catch {
        timezone = "Europe/London";
      }

      const date = new Date(booking.start_time).toLocaleDateString(
        "en-GB",
        {
          timeZone: timezone,
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }
      );

      const time = new Date(booking.start_time).toLocaleTimeString(
        "en-GB",
        {
          timeZone: timezone,
          hour: "2-digit",
          minute: "2-digit",
        }
      );

      const duration = Math.round(
        (Date.parse(booking.end_time) -
          Date.parse(booking.start_time)) / 60000
      );

      const { data: payment, error: paymentError } = await db
        .from("booking_payment_reservations")
        .select("status,due_now_pence,currency,stripe_payment_intent_id")
        .eq("booking_id", booking.id)
        .maybeSingle();

      if (paymentError) throw paymentError;

      let paymentLabel = "No verified online payment recorded";

      if (
        payment &&
        ["paid", "confirmed"].includes(payment.status) &&
        payment.stripe_payment_intent_id
      ) {
        paymentLabel = new Intl.NumberFormat("en-GB", {
          style: "currency",
          currency: payment.currency.toUpperCase(),
        }).format(payment.due_now_pence / 100);
      } else if (booking.answers?.import_source) {
        paymentLabel = "Imported appointment — check original payment records";
      }

      const customerName = booking.invitee_name || "there";
      const customerRecipient =
        notification.recipient_type === "customer";

      let recipient = booking.invitee_email;

      if (!customerRecipient) {
        const { data: owner, error: ownerError } =
          await db.auth.admin.getUserById(booking.user_id);

        if (ownerError) throw ownerError;

        recipient = owner.user?.email || "";
      }

      if (!validEmail(recipient)) {
        await updateNotification({
          status: "manual_review",
          last_error: "No valid recipient email address",
        });
        manualReview++;
        continue;
      }


      let location = "";
      let meetingLink: string | null = null;

      if (!cancellation && booking.event_id) {
        const { data: event, error: eventError } = await db
          .from("events")
          .select("location,meeting_link")
          .eq("id", booking.event_id)
          .eq("booking_id", booking.id)
          .eq("user_id", booking.user_id)
          .maybeSingle();

        if (eventError) throw eventError;

        location = event?.location || "";
        meetingLink = safeMeetingUrl(event?.meeting_link);
      }

      const appointmentDetails = `
        <div style="background:#FAF9F6;border-radius:14px;padding:20px;margin:20px 0">
          <strong>Service:</strong> ${escapeHtml(serviceName)}<br>
          <strong>Date:</strong> ${escapeHtml(date)}<br>
          <strong>Time:</strong> ${escapeHtml(time)} (${escapeHtml(timezone)})<br>
          <strong>Duration:</strong> ${duration} minutes
          ${location ? `<br><strong>Location:</strong> ${escapeHtml(location)}` : ""}
          ${meetingLink ? `<br><a href="${escapeHtml(meetingLink)}">Join online appointment</a>` : ""}
        </div>
      `;

      let subject: string;
      let content: string;
      let heading: string;

      if (cancellation && customerRecipient) {
        const cancelledByOwner =
          booking.cancellation_source === "owner";

        subject = cancelledByOwner
          ? "Appointment cancelled by the business"
          : "Your appointment has been cancelled";
        heading = "Appointment cancelled";
        content = `
          <p>Hi ${escapeHtml(customerName)},</p>
          <p>${cancelledByOwner
            ? "The business has cancelled your upcoming appointment."
            : "Your appointment has been successfully cancelled."
          }</p>
          ${cancelledByOwner
            ? "<p>Please contact the business or return to its booking page to arrange another appointment.</p>"
            : ""
          }
          ${appointmentDetails}
          <p>No automatic refund has been processed.
          Please contact the business directly regarding any refund
          that may be due under its cancellation policy.</p>
        `;
      } else if (cancellation) {
        subject = "Appointment cancelled — " + customerName;
        heading = "A customer has cancelled";
        content = `
          <p>Hi ${escapeHtml(ownerName)},</p>
          <p>A customer has cancelled their upcoming appointment.</p>
          <p>
            <strong>Customer:</strong> ${escapeHtml(customerName)}<br>
            <strong>Email:</strong> ${escapeHtml(booking.invitee_email)}
          </p>
          ${appointmentDetails}
          <p><strong>Online payment:</strong> ${escapeHtml(paymentLabel)}</p>
          <p>The appointment has been removed from your calendar
          and the time slot is available for other customers to book.</p>
          <p><strong>No automatic refund has been processed.</strong>
          Please review the customer's payment and arrange a refund
          if necessary, in accordance with your cancellation policy.</p>
          <p>You can view the customer's appointment history within
          your ORBI CRM.</p>
        `;
      } else if (customerRecipient) {
        subject = "Booking confirmed — " + serviceName;
        heading = "You're booked!";
        const cancelUrl =
          appUrl + "/book/cancel#booking=" +
          encodeURIComponent(booking.id) +
          "&token=" + encodeURIComponent(booking.cancel_token);

        content = `
          <p>Hi ${escapeHtml(customerName)},</p>
          <p>Your appointment with ${escapeHtml(ownerName)} is confirmed.</p>
          ${appointmentDetails}
          <p><strong>Online payment:</strong> ${escapeHtml(paymentLabel)}</p>
          ${page.allow_customer_cancellation ? `
            <p>Need to cancel your appointment?</p>
            <a href="${escapeHtml(cancelUrl)}"
               style="display:inline-block;background:#0F3D32;color:white;padding:12px 20px;border-radius:10px;text-decoration:none">
              Cancel appointment
            </a>
          ` : `
            <p><strong>Need to cancel or rearrange?</strong></p>
            <p>Please contact the business directly.
            Online cancellations are not available for this appointment.</p>
          `}
          <p style="font-size:12px;color:#78716c">
            Cancellation and refund policies are managed by the business.
          </p>
        `;
      } else {
        subject = "New booking — " + customerName;
        heading = "You have a new booking";
        content = `
          <p>Hi ${escapeHtml(ownerName)},</p>
          <p>A new appointment has been added to your calendar.</p>
          <p>
            <strong>Customer:</strong> ${escapeHtml(customerName)}<br>
            <strong>Email:</strong> ${escapeHtml(booking.invitee_email)}
          </p>
          ${appointmentDetails}
          <p><strong>Online payment:</strong> ${escapeHtml(paymentLabel)}</p>
          <a href="${appUrl}/calendar"
             style="display:inline-block;background:#0F3D32;color:white;padding:12px 20px;border-radius:10px;text-decoration:none">
            View calendar
          </a>
        `;
      }

      deliveryAttempted = true;

      const result = await resend.emails.send(
        {
          from,
          to: recipient,
          subject: subject.replace(/[\r\n]/g, " "),
          html: emailTemplate(heading, content),
          ...(!cancellation && booking.event_id ? {
            attachments: [
              calendarAttachment({
                eventId: booking.event_id,
                title: customerRecipient
                  ? serviceName
                  : `${serviceName} - ${customerName}`,
                start: booking.start_time,
                end: booking.end_time,
                location,
                meetingLink,
                createdAt: notification.created_at,
              }),
            ],
          } : {}),
        },
        {
          idempotencyKey: "orbi-booking-" + notification.id,
        }
      );

      if (result.error || !result.data?.id) {
        // Delivery was not positively confirmed.
        // Do not blindly retry an uncertain provider outcome.
        await updateNotification({
          status: "manual_review",
          last_error: "Email provider did not confirm delivery acceptance",
        });
        manualReview++;
        continue;
      }

      await updateNotification({
        status: "sent",
        sent_at: new Date().toISOString(),
        provider_message_id: result.data.id,
        last_error: null,
      });

      sent++;
    } catch {
      try {
        await updateNotification({
          status:
            deliveryAttempted || notification.attempts >= 5
              ? "manual_review"
              : "failed",
          last_error: deliveryAttempted
            ? "Email delivery outcome requires review"
            : "Notification preparation failed",
          next_attempt_at: new Date(
            Date.now() + 5 * 60000
          ).toISOString(),
        });
      } catch {
        console.error(
          "Unable to update booking notification",
          notification.id
        );
      }

      failed++;
    }
  }

  return {
    claimed: notifications?.length ?? 0,
    sent,
    failed,
    manualReview,
  };
}
