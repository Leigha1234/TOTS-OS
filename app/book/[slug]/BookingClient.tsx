"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";



// ==================================================
// TYPES
// ==================================================

interface BookingOwner {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
}

interface PublicBookingService {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  buffer_before_minutes: number;
  buffer_after_minutes: number;
  price_pence: number;
  payment_rule: "none" | "fixed" | "percentage" | "full" | "in_person" | "choice";
  deposit_value: number;
}

interface BookingClientProps {
  services?: PublicBookingService[];
  servicesLoadFailed?: boolean;
  bookingPage: {
    id: string;
    user_id: string;
    organisation_id?: string | null;
    title: string;
    price_pence?: number;
    payment_requirement?: "none" | "deposit" | "full";
    payment_policy?: string;
    deposit_type?: "fixed" | "percentage";
    deposit_value?: number;
    duration_minutes: number;
    buffer_before_minutes: number;
    buffer_after_minutes: number;

    location_type: string;

    location_value?:
      | string
      | null;

    video_provider?:
      | string
      | null;

    video_link?:
      | string
      | null;

    availability: Record<
      string,
      {
        start: string;
        end: string;
      }[]
    >;

    min_notice_hours: number;
    max_days_ahead: number;
    timezone: string;
  };

  owner: BookingOwner;
}

// ==================================================
// HELPERS
// ==================================================

function getMeetingProviderLabel(
  provider?: string | null
) {
  switch (provider) {
    case "google_meet":
      return "🟢 Google Meet";

    case "zoom":
      return "🔵 Zoom";

    case "teams":
      return "🟣 Microsoft Teams";

    case "custom":
      return "🔗 Online meeting";

    default:
      return "💻 Online meeting";
  }
}

function isValidEmail(
  value: string
) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    value.trim()
  );
}

// ==================================================
// COMPONENT
// ==================================================

export default function BookingClient({
  bookingPage,
  owner,
  services = [],
  servicesLoadFailed = false,
}: BookingClientProps) {
  const [
    selectedDate,
    setSelectedDate,
  ] = useState("");

  const [
    selectedTime,
    setSelectedTime,
  ] = useState("");

  const [
    name,
    setName,
  ] = useState("");

  const [
    email,
    setEmail,
  ] = useState("");

  const [
    meetingOption,
    setMeetingOption,
  ] = useState<
    "online" | "in_person"
  >(
    bookingPage.location_type ===
      "in_person"
      ? "in_person"
      : "online"
  );

  const [
    message,
    setMessage,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    success,
    setSuccess,
  ] = useState(false);

  const [
    weekOffset,
    setWeekOffset,
  ] = useState(0);

  const [availableSlots, setAvailableSlots] = useState<
    { slot_time: string; start_time: string }[]
  >([]);

  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [loadedAvailabilityKey, setLoadedAvailabilityKey] = useState("");

  const [selectedServiceId, setSelectedServiceId] = useState("");
  const selectedService = services.find((service) => service.id === selectedServiceId);
  const serviceDuration = selectedService?.duration_minutes ?? bookingPage.duration_minutes;
  // Each service controls its own charge and duration. The server recalculates all amounts.
  const serviceCheckoutNotReady = services.length > 0 && !selectedService;
  const [payOnline, setPayOnline] = useState(false);
  const requiresPayment = selectedService
    ? (selectedService.payment_rule === "choice" ? payOnline : !["none", "in_person"].includes(selectedService.payment_rule)) && selectedService.price_pence > 0
    : bookingPage.payment_requirement === "full" || bookingPage.payment_requirement === "deposit";
  const paymentsTestEnabled = process.env.NEXT_PUBLIC_ORBI_BOOKING_PAYMENTS_TEST_MODE === "true";
  const price = selectedService?.price_pence ?? bookingPage.price_pence ?? 0;
  const dueNow = selectedService
    ? ["full", "choice"].includes(selectedService.payment_rule) ? price
      : selectedService.payment_rule === "percentage" ? Math.ceil(price * selectedService.deposit_value / 100)
      : selectedService.payment_rule === "fixed" ? selectedService.deposit_value : 0
    : bookingPage.payment_requirement === "full" ? price
      : bookingPage.payment_requirement === "deposit" ? (bookingPage.deposit_type === "percentage" ? Math.ceil(price * (bookingPage.deposit_value || 0) / 100) : (bookingPage.deposit_value || 0)) : 0;
  const money = (pence: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100);

  // ==================================================
  // RESET SELECTED TIME
  // ==================================================

  useEffect(() => {
    setSelectedTime("");
  }, [
    selectedDate,
  ]);

  // ==================================================
  // FORCE CORRECT MEETING TYPE
  // ==================================================

  useEffect(() => {
    if (
      bookingPage.location_type ===
      "in_person"
    ) {
      setMeetingOption(
        "in_person"
      );

      return;
    }

    if (
      bookingPage.location_type ===
        "video" ||
      bookingPage.location_type ===
        "phone"
    ) {
      setMeetingOption(
        "online"
      );
    }
  }, [
    bookingPage.location_type,
  ]);

  // ==================================================
  // LOAD SECURE PUBLIC AVAILABILITY
  // ==================================================

  const availabilityKey = JSON.stringify([
    bookingPage.id,
    selectedServiceId,
    selectedDate,
  ]);

  useEffect(() => {
    setAvailableSlots([]);
    setAvailabilityError("");
    setLoadedAvailabilityKey("");
    setSelectedTime("");

    if (!selectedDate || serviceCheckoutNotReady || servicesLoadFailed) {
      setAvailabilityLoading(false);
      return;
    }

    const controller = new AbortController();

    setAvailabilityLoading(true);

    async function loadAvailability() {
      try {
        const response = await fetch("/api/bookings/availability", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          signal: controller.signal,
          body: JSON.stringify({
            bookingPageId: bookingPage.id,
            serviceId: selectedServiceId || null,
            date: selectedDate,
          }),
        });

        const result = await response.json();

        if (!response.ok || !Array.isArray(result.slots)) {
          throw new Error(
            result.error || "Unable to load availability"
          );
        }

        if (!controller.signal.aborted) {
          setAvailableSlots(result.slots);
          setLoadedAvailabilityKey(availabilityKey);
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Availability error:", error);
          setAvailableSlots([]);
          setAvailabilityError(
            "Unable to load appointments. Please select the date again."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setAvailabilityLoading(false);
        }
      }
    }

    void loadAvailability();

    return () => controller.abort();

  }, [
    bookingPage.id,
    selectedDate,
    selectedServiceId,
    serviceCheckoutNotReady,
    servicesLoadFailed,
    availabilityKey,
  ]);

  // ==================================================
  // AVAILABLE DATES
  // ==================================================

  const dates =
    useMemo(() => {
      const result:
        string[] = [];

      const now =
        new Date();

      const start =
        new Date();

      start.setHours(
        12,
        0,
        0,
        0
      );

      start.setDate(
        start.getDate() +
          weekOffset * 7
      );

      for (
        let i = 0;
        i < 7;
        i += 1
      ) {
        const date =
          new Date(start);

        date.setDate(
          start.getDate() +
            i
        );

        // Do not show dates outside the configured
        // booking horizon.

        const maxDate =
          new Date(now);

        maxDate.setDate(
          now.getDate() +
            bookingPage.max_days_ahead
        );

        maxDate.setHours(
          23,
          59,
          59,
          999
        );

        if (
          date >
          maxDate
        ) {
          continue;
        }

        const day =
          date
            .toLocaleDateString(
              "en-GB",
              {
                weekday:
                  "short",
              }
            )
            .toLowerCase()
            .slice(
              0,
              3
            );

        if (
          (bookingPage.availability?.[`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`] ?? bookingPage.availability?.[day])?.length
        ) {
          const year =
            date.getFullYear();

          const month =
            String(
              date.getMonth() +
                1
            ).padStart(
              2,
              "0"
            );

          const dayNumber =
            String(
              date.getDate()
            ).padStart(
              2,
              "0"
            );

          result.push(
            `${year}-${month}-${dayNumber}`
          );
        }
      }

      return result;
    }, [
      bookingPage.availability,
      bookingPage.max_days_ahead,
      weekOffset,
    ]);

  // ==================================================
  // AVAILABLE TIMES
  // ==================================================

  const availableTimes = useMemo(
    () => loadedAvailabilityKey === availabilityKey
      ? [...new Set(availableSlots.map(slot => slot.slot_time))].sort()
      : [],
    [availableSlots, loadedAvailabilityKey, availabilityKey]
  );


  // ==================================================
  // CREATE BOOKING
  // ==================================================

  async function createBooking() {
    if (serviceCheckoutNotReady || servicesLoadFailed) {
      setMessage("Please select a service before continuing. No appointment has been made or charged.");
      return;
    }
    if (
      !selectedDate ||
      !selectedTime ||
      !name.trim() ||
      !email.trim()
    ) {
      setMessage(
        "Please complete all required fields."
      );

      return;
    }

    if (
      !isValidEmail(
        email
      )
    ) {
      setMessage(
        "Please enter a valid email address."
      );

      return;
    }

    setLoading(
      true
    );

    setMessage(
      ""
    );

    try {
      const selectedSlot =
        loadedAvailabilityKey === availabilityKey
          ? availableSlots.find(
              slot => slot.slot_time === selectedTime
            )
          : undefined;

      if (!selectedSlot || availabilityLoading) {
        setSelectedTime("");
        throw new Error(
          "Please select an available appointment time again."
        );
      }

      const start = new Date(selectedSlot.start_time);

      if (!Number.isFinite(start.getTime())) {
        throw new Error("Invalid appointment time.");
      }

      const end = new Date(
        start.getTime() + serviceDuration * 60000
      );

      // The booking and checkout endpoints perform the
      // authoritative conflict checks inside the database.

      const location =
        meetingOption ===
        "online"
          ? `${getMeetingProviderLabel(
              bookingPage.video_provider
            )}: ${
              bookingPage.video_link ||
              "Link will be provided"
            }`
          : bookingPage.location_value ||
            "In person";

      // Paid appointments must use verified Stripe Checkout, never the free-booking endpoint.
      if (requiresPayment) {
        if (!paymentsTestEnabled) throw new Error("Online booking payments are not available yet. Please contact the business.");
        const checkoutResponse = await fetch("/api/bookings/checkout", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookingPageId: bookingPage.id, customerName: name.trim(),
            customerEmail: email.trim().toLowerCase(), startTime: start.toISOString(), meetingOption, serviceId: selectedService?.id ?? null, slug: window.location.pathname.split("/").filter(Boolean).pop() }),
        });
        const checkout = await checkoutResponse.json().catch(() => null);
        if (!checkoutResponse.ok || typeof checkout?.checkoutUrl !== "string" ||
          !checkout.checkoutUrl.startsWith("https://checkout.stripe.com/")) {
          if (checkoutResponse.status === 409) setSelectedTime("");
          throw new Error(checkout?.error || "Unable to start secure checkout");
        }
        window.location.assign(checkout.checkoutUrl);
        return;
      }

      // ==============================================
      // CREATE LINKED BOOKING + EVENT ON THE SERVER
      // ==============================================

      const bookingResponse = await fetch("/api/bookings/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingPageId: bookingPage.id,
          customerName: name.trim(),
          customerEmail: email.trim().toLowerCase(),
          startTime: start.toISOString(),
          meetingOption,
          serviceId: selectedService?.id ?? null,
        }),
      });

      const bookingResult = await bookingResponse.json().catch(() => null);
      if (!bookingResponse.ok || !bookingResult?.eventId) {
        if (bookingResponse.status === 409) setSelectedTime("");
        throw new Error(bookingResult?.error || "Unable to create booking");
      }

      const insertedEvent = { id: bookingResult.eventId };

      // ==============================================
      // SEND CUSTOMER + OWNER EMAILS
      // ==============================================

      const emailResponse =
        await fetch(
          "/api/bookings/confirmation",
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                bookingPageId:
                  bookingPage.id,

                eventId:
                  insertedEvent.id,

                customerName:
                  name.trim(),

                customerEmail:
                  email
                    .trim()
                    .toLowerCase(),

                bookingTitle:
                  bookingPage.title,

                date:
                  selectedDate,

                time:
                  selectedTime,

                duration:
                  serviceDuration,

                location,

                meetingOption,

                meetingLink:
                  meetingOption ===
                  "online"
                    ? bookingPage.video_link ||
                      null
                    : null,

                ownerUserId:
                  bookingPage.user_id,

                ownerName:
                  owner.full_name,

                ownerEmail:
                  owner.email,

                startTime:
                  start.toISOString(),

                endTime:
                  end.toISOString(),

                timezone:
                  bookingPage.timezone,
              }),
          }
        );

      const emailResult =
        await emailResponse
          .json()
          .catch(
            () => null
          );

      if (
        !emailResponse.ok
      ) {
        console.error(
          "BOOKING EMAIL ERROR:",
          JSON.stringify(
            emailResult,
            null,
            2
          )
        );

        /*
         * The booking already exists at this point.
         * We should NOT tell the customer their booking
         * failed merely because an email notification failed.
         */

        setSuccess(
          true
        );

        setMessage(
          "Your booking was created, but there was a problem sending one of the confirmation emails."
        );

        return;
      }

      setSuccess(
        true
      );
    } catch (error) {
      console.error(
        "CREATE BOOKING ERROR:",
        error instanceof
          Error
          ? error.message
          : JSON.stringify(
              error,
              null,
              2
            )
      );

      setMessage(
        error instanceof
          Error
          ? error.message
          : "Something went wrong creating your booking."
      );
    } finally {
      setLoading(
        false
      );
    }
  }

  // ==================================================
  // SUCCESS
  // ==================================================

  if (success) {
    return (
      <div className="rounded-[2rem] border border-green-100 bg-green-50 p-8 text-center sm:p-10">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl">
          ✓
        </div>

        <h2 className="text-2xl font-semibold text-stone-900">
          Booking confirmed
        </h2>

        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-stone-600">
          Your meeting with{" "}
          {owner.full_name ||
            "the organiser"}{" "}
          has been added to the
          calendar.
        </p>

        <div className="mx-auto mt-6 max-w-md rounded-2xl bg-white p-5 text-left text-sm shadow-sm">
          <p>
            <strong>
              Date:
            </strong>{" "}
            {new Date(
              `${selectedDate}T12:00:00`
            ).toLocaleDateString(
              "en-GB",
              {
                weekday:
                  "long",

                day:
                  "numeric",

                month:
                  "long",

                year:
                  "numeric",
              }
            )}
          </p>

          <p className="mt-2">
            <strong>
              Time:
            </strong>{" "}
            {selectedTime}
          </p>

          <p className="mt-2">
            <strong>
              Duration:
            </strong>{" "}
            {
              serviceDuration
            }{" "}
            minutes
          </p>
        </div>

        <p className="mt-6 text-xs text-stone-500">
          A confirmation email
          has been sent to{" "}
          <strong>
            {email}
          </strong>
          .
        </p>

        {message && (
          <p className="mt-3 text-xs text-amber-700">
            {message}
          </p>
        )}
      </div>
    );
  }

  // ==================================================
  // UI
  // ==================================================

  return (
    <div>
      {servicesLoadFailed && <p role="alert" className="mb-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Services are temporarily unavailable. Please try again later.</p>}
      {services.length > 0 && (
        <section className="mb-8 rounded-2xl border border-stone-200 bg-stone-50 p-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#0F3D32]">Choose your treatment or service</p>
          <h2 className="mt-1 text-xl font-semibold text-stone-900">What would you like to book?</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {services.map((service) => {
              const due = service.payment_rule === "full" ? service.price_pence : service.payment_rule === "fixed" ? service.deposit_value : service.payment_rule === "percentage" ? Math.ceil(service.price_pence * service.deposit_value / 100) : 0;
              return <button key={service.id} type="button" onClick={() => { setSelectedServiceId(service.id); setSelectedTime(""); setPayOnline(false); }} className={`rounded-xl border p-4 text-left transition ${selectedServiceId === service.id ? "border-[#0F3D32] bg-emerald-50" : "border-stone-200 bg-white hover:border-[#0F3D32]"}`}>
                <span className="block font-semibold text-stone-900">{service.name}</span>
                {service.description && <span className="mt-1 block text-xs text-stone-500">{service.description}</span>}
                <span className="mt-2 block text-sm text-stone-700">{service.duration_minutes} min · {money(service.price_pence)}</span>
                <span className="mt-1 block text-xs text-[#0F3D32]">{due > 0 ? `${money(due)} due to book` : "No upfront payment"}</span>
              </button>;
            })}
          </div>
          <p className="mt-4 text-xs text-amber-800">Select a service to see its duration and payment requirement. Choose your preferred payment method where available.</p>
        </section>
      )}
      <div className="grid gap-8 md:grid-cols-2">

      {/* ==================================================
          DATE
      ================================================== */}

      <div>
        <div className="mb-5 flex items-center justify-between">

          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#0F3D32]">
              Step 1
            </p>

            <h2 className="mt-1 text-lg font-semibold">
              Choose a date
            </h2>
          </div>

          <div className="flex gap-2">

            <button
              type="button"
              disabled={
                weekOffset ===
                0
              }
              onClick={() =>
                setWeekOffset(
                  (
                    value
                  ) =>
                    Math.max(
                      0,
                      value -
                        1
                    )
                )
              }
              className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-stone-600 transition hover:bg-stone-50 disabled:opacity-30"
            >
              ←
            </button>

            <button
              type="button"
              onClick={() =>
                setWeekOffset(
                  (
                    value
                  ) =>
                    value +
                    1
                )
              }
              className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-stone-600 transition hover:bg-stone-50"
            >
              →
            </button>

          </div>
        </div>

        <div className="grid gap-3">

          {dates.length ===
            0 && (
            <div className="rounded-2xl border border-dashed border-stone-200 p-8 text-center">
              <p className="text-sm text-stone-400">
                No booking
                dates are
                available in
                this week.
              </p>
            </div>
          )}

          {dates.map(
            (date) => (
              <button
                key={
                  date
                }
                type="button"
                onClick={() =>
                  setSelectedDate(
                    date
                  )
                }
                className={`rounded-2xl border p-4 text-left transition ${
                  selectedDate ===
                  date
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-200 bg-white hover:border-stone-400"
                }`}
              >
                <p className="font-semibold">
                  {new Date(
                    `${date}T12:00:00`
                  ).toLocaleDateString(
                    "en-GB",
                    {
                      weekday:
                        "long",

                      day:
                        "numeric",

                      month:
                        "long",
                    }
                  )}
                </p>
              </button>
            )
          )}

        </div>
      </div>

      {/* ==================================================
          TIME + DETAILS
      ================================================== */}

      <div>

        <div className="mb-5">
          <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#0F3D32]">
            Step 2
          </p>

          <h2 className="mt-1 text-lg font-semibold">
            Choose a time
          </h2>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3">

          {serviceCheckoutNotReady ? (
            <p className="col-span-2 rounded-2xl bg-stone-50 p-5 text-sm text-stone-500">
              Please select a service first.
            </p>
          ) : availabilityLoading ? (
            <p className="col-span-2 rounded-2xl bg-stone-50 p-5 text-sm text-stone-500">
              Checking available appointments…
            </p>
          ) : availabilityError ? (
            <p className="col-span-2 rounded-2xl bg-red-50 p-5 text-sm text-red-700">
              {availabilityError}
            </p>
          ) : selectedDate &&
          availableTimes.length ===
            0 ? (
            <p className="col-span-2 rounded-2xl bg-stone-50 p-5 text-sm text-stone-500">
              There are no
              available times
              remaining on this
              date.
            </p>
          ) : availableTimes.length ? (
            availableTimes.map(
              (
                time
              ) => (
                <button
                  key={
                    time
                  }
                  type="button"
                  onClick={() =>
                    setSelectedTime(
                      time
                    )
                  }
                  className={`rounded-xl border p-3 text-sm font-semibold transition ${
                    selectedTime ===
                    time
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-200 hover:border-stone-900"
                  }`}
                >
                  {
                    time
                  }
                </button>
              )
            )
          ) : (
            <p className="col-span-2 rounded-2xl bg-stone-50 p-5 text-sm text-stone-500">
              Select a date to
              view available
              times.
            </p>
          )}

        </div>

        {/* ==================================================
            SUMMARY
        ================================================== */}

        {selectedDate &&
          selectedTime && (
            <div className="mb-6 rounded-[1.5rem] border border-stone-200 bg-stone-50 p-5">

              <p className="mb-4 text-[9px] font-black uppercase tracking-[0.2em] text-[#0F3D32]">
                Your Booking
              </p>

              <div className="space-y-2 text-sm text-stone-700">

                <p>
                  <strong>
                    Meeting:
                  </strong>{" "}
                  {
                    bookingPage.title
                  }
                </p>

                {owner.full_name && (
                  <p>
                    <strong>
                      With:
                    </strong>{" "}
                    {
                      owner.full_name
                    }
                  </p>
                )}

                <p>
                  <strong>
                    Date:
                  </strong>{" "}
                  {new Date(
                    `${selectedDate}T12:00:00`
                  ).toLocaleDateString(
                    "en-GB"
                  )}
                </p>

                <p>
                  <strong>
                    Time:
                  </strong>{" "}
                  {
                    selectedTime
                  }
                </p>

                <p>
                  <strong>
                    Duration:
                  </strong>{" "}
                  {
                    serviceDuration
                  }{" "}
                  minutes
                </p>

              </div>

              {/* ============================================
                  MEETING TYPE
              ============================================ */}

              {bookingPage.location_type ===
                "both" && (
                <div className="mt-5">

                  <p className="mb-2 text-sm font-semibold">
                    Meeting type
                  </p>

                  <div className="flex gap-3">

                    <button
                      type="button"
                      onClick={() =>
                        setMeetingOption(
                          "online"
                        )
                      }
                      className={`rounded-xl border px-4 py-2 text-sm ${
                        meetingOption ===
                        "online"
                          ? "border-stone-900 bg-stone-900 text-white"
                          : "border-stone-200 bg-white"
                      }`}
                    >
                      Online
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setMeetingOption(
                          "in_person"
                        )
                      }
                      className={`rounded-xl border px-4 py-2 text-sm ${
                        meetingOption ===
                        "in_person"
                          ? "border-stone-900 bg-stone-900 text-white"
                          : "border-stone-200 bg-white"
                      }`}
                    >
                      In person
                    </button>

                  </div>
                </div>
              )}

              {meetingOption ===
                "online" &&
                bookingPage.location_type !==
                  "in_person" && (
                  <p className="mt-4 text-sm text-stone-600">
                    {getMeetingProviderLabel(
                      bookingPage.video_provider
                    )}
                  </p>
                )}

              {meetingOption ===
                "in_person" &&
                bookingPage.location_value && (
                  <p className="mt-4 text-sm text-stone-600">
                    📍{" "}
                    {
                      bookingPage.location_value
                    }
                  </p>
                )}

            </div>
          )}

        {/* ==================================================
            CUSTOMER DETAILS
        ================================================== */}

        <div className="space-y-3">

          <input
            className="w-full rounded-xl border border-stone-200 bg-white p-4 text-sm outline-none transition focus:border-stone-900"
            placeholder="Your name"
            value={
              name
            }
            onChange={(
              event
            ) =>
              setName(
                event.target
                  .value
              )
            }
          />

          <input
            type="email"
            className="w-full rounded-xl border border-stone-200 bg-white p-4 text-sm outline-none transition focus:border-stone-900"
            placeholder="Email address"
            value={
              email
            }
            onChange={(
              event
            ) =>
              setEmail(
                event.target
                  .value
              )
            }
          />

          {message && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {
                message
              }
            </p>
          )}

          {selectedService?.payment_rule === "choice" && <fieldset className="rounded-xl border p-4 space-y-3"><legend>Choose how to pay</legend><label className="block"><input type="radio" checked={!payOnline} onChange={() => setPayOnline(false)} /> Pay at your appointment — {money(price)}</label><label className="block"><input type="radio" checked={payOnline} onChange={() => setPayOnline(true)} /> Pay online — {money(price)}</label></fieldset>}
          {!requiresPayment && selectedService && price > 0 && <p className="text-sm">Pay at your appointment: {money(price)}</p>}
          {requiresPayment && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
              <div className="flex justify-between"><span>Appointment total</span><strong>{money(price)}</strong></div>
              <div className="mt-2 flex justify-between"><span>Pay now</span><strong>{money(dueNow)}</strong></div>
              <div className="mt-2 flex justify-between"><span>Remaining after payment</span><strong>{money(Math.max(0, price - dueNow))}</strong></div>
              <p className="mt-3 text-xs">Your appointment is only confirmed once payment is verified.</p>
              {!paymentsTestEnabled && <p className="mt-2 text-xs font-semibold">Online payments are not enabled yet. Contact the business to book.</p>}
            </div>
          )}
          <button
            type="button"
            onClick={() =>
              void createBooking()
            }
            disabled={
              loading ||
              serviceCheckoutNotReady ||
              servicesLoadFailed ||
              (requiresPayment && !paymentsTestEnabled) ||
              !selectedDate ||
              !selectedTime ||
              !name.trim() ||
              !email.trim()
            }
            className="w-full rounded-xl bg-stone-900 p-4 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading
              ? "Please wait..."
              : requiresPayment ? `Pay ${money(dueNow)} securely` : "Confirm Booking"}
          </button>

        </div>
      </div>
      </div>
    </div>
  );
}