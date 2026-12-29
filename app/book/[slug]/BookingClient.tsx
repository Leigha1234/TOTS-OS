"use client";

import {
  normalizeEmail,
  isValidBookingEmail,
  suggestBookingEmail,
} from "@/lib/bookings/email-validation";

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

  const [confirmedEmail, setConfirmedEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);

  const emailSuggestion = suggestBookingEmail(email);
  const emailWarning = Boolean(
    emailSuggestion &&
    confirmedEmail !== normalizeEmail(email)
  );

  const emailInvalid = Boolean(
    emailTouched &&
    email.trim() &&
    !isValidBookingEmail(email)
  );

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

  const [monthOffset, setMonthOffset] = useState(0);
  const [monthDates, setMonthDates] = useState<Record<string, boolean>>({});
  const [monthLoading, setMonthLoading] = useState(false);
  const [monthError, setMonthError] = useState("");
  const [loadedMonthKey, setLoadedMonthKey] = useState("");
  const [monthRetry, setMonthRetry] = useState(0);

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
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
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

  const todayKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: bookingPage.timezone || "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const today = new Date(`${todayKey}T12:00:00Z`);

  const currentMonth = new Date(Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth() + monthOffset,
    1
  ));

  const monthKey = currentMonth.toISOString().slice(0, 7);

  const maxDate = new Date(today);
  maxDate.setUTCDate(
    maxDate.getUTCDate() + bookingPage.max_days_ahead
  );

  const maxMonthOffset =
    (maxDate.getUTCFullYear() - today.getUTCFullYear()) * 12 +
    maxDate.getUTCMonth() - today.getUTCMonth();

  const monthLabel = currentMonth.toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const monthRequestKey = JSON.stringify([
    bookingPage.id,
    selectedServiceId,
    monthKey,
    monthRetry,
  ]);

  const monthReady =
    loadedMonthKey === monthRequestKey;

  useEffect(() => {
    setMonthDates({});
    setLoadedMonthKey("");
    setMonthError("");
    setSelectedDate("");
    setSelectedTime("");

    if (serviceCheckoutNotReady || servicesLoadFailed) {
      setMonthLoading(false);
      return;
    }

    const controller = new AbortController();
    setMonthLoading(true);

    async function loadMonth() {
      try {
        const response = await fetch(
          "/api/bookings/month-availability",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            cache: "no-store",
            signal: controller.signal,
            body: JSON.stringify({
              bookingPageId: bookingPage.id,
              serviceId: selectedServiceId || null,
              month: monthKey,
            }),
          }
        );

        const result = await response.json();

        if (!response.ok || !Array.isArray(result.dates)) {
          throw new Error("Unable to load calendar");
        }

        const next: Record<string, boolean> = {};

        for (const row of result.dates) {
          next[row.booking_date] =
            row.has_availability === true;
        }

        if (!controller.signal.aborted) {
          setMonthDates(next);
          setLoadedMonthKey(monthRequestKey);
        }
      } catch {
        if (!controller.signal.aborted) {
          setMonthError(
            "Unable to load calendar availability."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setMonthLoading(false);
        }
      }
    }

    void loadMonth();

    return () => controller.abort();
  }, [
    bookingPage.id,
    selectedServiceId,
    monthKey,
    monthRequestKey,
    serviceCheckoutNotReady,
    servicesLoadFailed,
  ]);

  const calendarDays = useMemo(() => {
    const [year, month] = monthKey.split("-").map(Number);

    const first = new Date(Date.UTC(year, month - 1, 1));
    const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const leading = (first.getUTCDay() + 6) % 7;

    const cells: (string | null)[] =
      Array.from({ length: leading }, () => null);

    for (let day = 1; day <= count; day++) {
      cells.push(
        `${monthKey}-${String(day).padStart(2, "0")}`
      );
    }

    while (cells.length % 7 !== 0) {
      cells.push(null);
    }

    return cells;
  }, [monthKey]);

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
      !email.trim() ||
      !phone.trim()
    ) {
      setMessage(
        "Please complete all required fields."
      );

      return;
    }

    if (emailWarning) {
      setMessage("Please confirm or correct your email address.");
      return;
    }

    if (!isValidBookingEmail(email)) {
      setMessage(
        "Please enter a valid email address."
      );

      return;
    }


    if (
      phone.length > 40 ||
      !/^[+0-9().\s-]+$/.test(phone) ||
      phone.replace(/\D/g, "").length < 7 ||
      phone.replace(/\D/g, "").length > 15
    ) {
      setMessage("Please enter a valid phone number.");
      return;
    }

    if (notes.length > 2000) {
      setMessage("Appointment notes must be 2,000 characters or fewer.");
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

      // Paid appointments must use verified Stripe Checkout, never the free-booking endpoint.
      if (requiresPayment) {
        if (window.self !== window.top) {
          throw new Error("Please open the booking page in a new tab to complete secure online payment.");
        }
        if (!paymentsTestEnabled) throw new Error("Online booking payments are not available yet. Please contact the business.");
        const checkoutResponse = await fetch("/api/bookings/checkout", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookingPageId: bookingPage.id, customerName: name.trim(),
            customerEmail: normalizeEmail(email),
          emailTypoConfirmed: confirmedEmail === normalizeEmail(email),
          customerPhone: phone.trim(),
          appointmentNotes: notes.trim(),
 startTime: start.toISOString(), meetingOption, serviceId: selectedService?.id ?? null, slug: window.location.pathname.split("/").filter(Boolean).pop() }),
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
          customerEmail: normalizeEmail(email),
          emailTypoConfirmed: confirmedEmail === normalizeEmail(email),
          customerPhone: phone.trim(),
          appointmentNotes: notes.trim(),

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

      setSuccess(true);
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
          Your confirmation email
          will be sent to{" "}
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
        <section className="mb-5 rounded-xl border border-stone-200 bg-white p-3 sm:p-4">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#0F3D32]">Choose your treatment or service</p>
          <h2 className="mt-1 text-xl font-semibold text-stone-900">What would you like to book?</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {services.map((service) => {
              const due = service.payment_rule === "full" ? service.price_pence : service.payment_rule === "fixed" ? service.deposit_value : service.payment_rule === "percentage" ? Math.ceil(service.price_pence * service.deposit_value / 100) : 0;
              return <button key={service.id} aria-pressed={selectedServiceId === service.id} type="button" onClick={() => { setSelectedServiceId(service.id); setSelectedTime(""); setPayOnline(false); }} className={`rounded-xl border p-3 text-left transition ${selectedServiceId === service.id ? "border-[#0F3D32] bg-emerald-50" : "border-stone-200 bg-white hover:border-[#0F3D32]"}`}>
                <span className="block font-semibold text-stone-900">{service.name}</span>
                {service.description && <span className="mt-1 block text-xs text-stone-500">{service.description}</span>}
                <span className="mt-2 block text-sm text-stone-700">{service.duration_minutes} min · {money(service.price_pence)}</span>
                <span className="mt-1 block text-xs text-[#0F3D32]">{due > 0 ? `${money(due)} due to book` : "No upfront payment"}</span>
              </button>;
            })}
          </div>
          <p className="mt-4 text-xs text-stone-600">Select a service to see its duration and payment requirement. Choose your preferred payment method where available.</p>
        </section>
      )}
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">

      {/* ==================================================
          DATE
      ================================================== */}

      <div>
        <div className="mb-4">
          <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#0F3D32]">
            {services.length > 0 ? "Step 2" : "Step 1"}
          </p>
          <h2 className="mt-1 text-lg font-semibold">
            Choose a date
          </h2>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-3 sm:p-4">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              disabled={monthOffset === 0}
              onClick={() => {
                setSelectedDate("");
                setSelectedTime("");
                setMonthOffset(value => Math.max(0, value - 1));
              }}
              className="rounded-lg border border-stone-200 px-3 py-2 disabled:opacity-30"
            >
              ←
            </button>

            <h3 className="text-sm font-semibold text-stone-900">
              {monthLabel}
            </h3>

            <button
              type="button"
              aria-label="Next month"
              disabled={monthOffset >= maxMonthOffset}
              onClick={() => {
                setSelectedDate("");
                setSelectedTime("");
                setMonthOffset(value =>
                  Math.min(maxMonthOffset, value + 1)
                );
              }}
              className="rounded-lg border border-stone-200 px-3 py-2 disabled:opacity-30"
            >
              →
            </button>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(day => (
              <span
                key={day}
                className="py-2 text-center text-[10px] font-semibold text-stone-500"
              >
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((date, index) => {
              if (!date) {
                return <div key={`empty-${index}`} />;
              }

              const available =
                monthReady &&
                !monthLoading &&
                !monthError &&
                !serviceCheckoutNotReady &&
                !servicesLoadFailed &&
                monthDates[date] === true;

              const selected = available && selectedDate === date;

              return (
                <button
                  key={date}
                  type="button"
                  disabled={!available}
                  aria-pressed={selected}
                  aria-label={`${new Date(
                    `${date}T12:00:00Z`
                  ).toLocaleDateString("en-GB", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC",
                  })}${available ? "" : ", unavailable"}`}
                  onClick={() => {
                    setSelectedTime("");
                    setSelectedDate(date);
                  }}
                  className={`aspect-square min-h-8 rounded-lg text-xs font-semibold transition sm:text-sm ${
                    selected
                      ? "bg-[#0F3D32] text-white"
                      : available
                        ? "bg-emerald-50 text-[#0F3D32] hover:bg-emerald-100"
                        : "cursor-not-allowed bg-stone-50 text-stone-400"
                  }`}
                >
                  {Number(date.slice(-2))}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-4 text-[10px] text-stone-500">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-emerald-100" />
              Available
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-stone-100" />
              Unavailable
            </span>
          </div>

          {serviceCheckoutNotReady ? (
            <p className="mt-3 text-xs text-stone-500">
              Select a service to view available dates.
            </p>
          ) : monthLoading ? (
            <p role="status" className="mt-3 text-xs text-stone-500">
              Checking available dates…
            </p>
          ) : monthError ? (
            <div role="alert" className="mt-3 text-xs text-red-700">
              {monthError}
              <button
                type="button"
                onClick={() => setMonthRetry(value => value + 1)}
                className="ml-2 underline"
              >
                Retry
              </button>
            </div>
          ) : monthReady && !Object.values(monthDates).some(Boolean) ? (
            <p className="mt-3 text-xs text-stone-500">
              No appointments available this month.
            </p>
          ) : null}
        </div>
      </div>

      {/* ==================================================
          TIME + DETAILS
      ================================================== */}

      <div>

        <div className="mb-5">
          <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#0F3D32]">
            {services.length > 0 ? "Step 3" : "Step 2"}
          </p>

          <h2 className="mt-1 text-lg font-semibold">
            Choose a time
          </h2>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-2">

          {serviceCheckoutNotReady ? (
            <p className="col-span-full rounded-xl bg-stone-50 p-5 text-sm text-stone-500">
              Please select a service first.
            </p>
          ) : availabilityLoading ? (
            <p className="col-span-full rounded-xl bg-stone-50 p-5 text-sm text-stone-500">
              Checking available appointments…
            </p>
          ) : availabilityError ? (
            <p className="col-span-full rounded-xl bg-red-50 p-5 text-sm text-red-700">
              {availabilityError}
            </p>
          ) : selectedDate &&
          availableTimes.length ===
            0 ? (
            <p className="col-span-full rounded-xl bg-stone-50 p-5 text-sm text-stone-500">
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
                      ? "border-[#0F3D32] bg-[#0F3D32] text-white"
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
            <p className="col-span-full rounded-xl bg-stone-50 p-5 text-sm text-stone-500">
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
            <div className="mb-4 rounded-xl border border-stone-200 bg-stone-50 p-4">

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
                          ? "border-[#0F3D32] bg-[#0F3D32] text-white"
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
                          ? "border-[#0F3D32] bg-[#0F3D32] text-white"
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

        <div className="space-y-3 border-t border-stone-200 pt-4">
          <h2 className="text-lg font-semibold text-stone-900">Your details</h2>
          <p className="text-sm text-stone-600">Enter your contact details to complete your appointment.</p>
          <label htmlFor="booking-name" className="block text-sm font-medium">Full name *</label>
          <input id="booking-name"
            className="w-full rounded-xl border border-stone-200 bg-white p-3 text-base outline-none transition focus:border-stone-900"
            placeholder="Full name *"
            aria-label="Full name"
            autoComplete="name"
            maxLength={150}
            required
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

          <label htmlFor="booking-email" className="block text-sm font-medium">Email address *</label>
          <input id="booking-email"
            type="email"
            className="w-full rounded-xl border border-stone-200 bg-white p-3 text-base outline-none transition focus:border-stone-900"
            placeholder="Email address *"
            aria-label="Email address"
            autoComplete="email"
            maxLength={254}
            required
            value={
              email
            }
            aria-invalid={emailInvalid}
            aria-describedby="booking-email-feedback"
            onBlur={() => setEmailTouched(true)}
            onChange={(event) => {
              setEmail(event.target.value);
              setConfirmedEmail("");
            }}
          />

          <div id="booking-email-feedback" aria-live="polite">
            {emailWarning && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                <p className="font-semibold">
                  Did you mean this email address?
                </p>

                <p className="mt-2 break-all font-medium">
                  {emailSuggestion}
                </p>

                <p className="mt-2 text-xs leading-relaxed">
                  Please double-check your email so we can send
                  your booking confirmation.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(emailSuggestion || "");
                      setConfirmedEmail("");
                      setMessage("");
                    }}
                    className="rounded-lg bg-[#0F3D32] px-3 py-2 text-xs font-semibold text-white"
                  >
                    Use suggested email
                  </button>

                  {isValidBookingEmail(email) && (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmedEmail(normalizeEmail(email));
                        setMessage("");
                      }}
                      className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold"
                    >
                      Keep my email
                    </button>
                  )}
                </div>
              </div>
            )}

            {emailInvalid && !emailWarning && (
              <p className="text-xs text-red-600">
                Please enter a valid email address.
              </p>
            )}

            {!emailWarning && confirmedEmail &&
              confirmedEmail === normalizeEmail(email) && (
                <p className="text-xs text-emerald-700">
                  Email address confirmed.
                </p>
              )}
          </div>


          <label htmlFor="booking-phone" className="block text-sm font-medium">Phone number *</label>
          <input id="booking-phone"
            type="tel"
            autoComplete="tel"
            aria-label="Phone number"
            placeholder="Phone number *"
            required
            maxLength={40}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-white p-3 text-base outline-none transition focus:border-stone-900"
          />

          <div>
            <label
              htmlFor="appointment-notes"
              className="mb-2 block text-sm font-medium text-stone-700"
            >
              Appointment notes (optional)
            </label>

            <textarea
              id="appointment-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={2000}
              rows={3}
              placeholder="Anything the business should know before your appointment?"
              className="w-full resize-y rounded-xl border border-stone-200 bg-white p-3 text-base outline-none transition focus:border-stone-900"
            />

            <p className="mt-1 text-xs text-stone-500">
              Please avoid including sensitive medical or payment information.
            </p>

            <p className="mt-1 text-right text-xs text-stone-400">
              {notes.length}/2000
            </p>
          </div>

          <p className="text-xs text-stone-500">
            * Required fields
          </p>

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
          {requiresPayment && <a href="?embed=false" target="_blank" rel="noopener noreferrer" className="block text-sm font-semibold text-[#0F3D32] underline">Open booking in a new tab for secure payment if embedded</a>}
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
              !isValidBookingEmail(email) ||
              emailWarning ||
              !phone.trim()
            }
            className="w-full rounded-xl bg-[#0F3D32] p-4 text-sm font-semibold text-white transition hover:bg-[#195747] disabled:cursor-not-allowed disabled:opacity-40"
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