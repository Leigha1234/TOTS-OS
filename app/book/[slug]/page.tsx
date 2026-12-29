import { notFound } from "next/navigation";
import BookingClient from "./BookingClient";
import { createClient } from "@/lib/auth";

interface PageProps {
  searchParams: Promise<{ embed?: string | string[] }>;
  params: Promise<{
    slug: string;
  }>;
}

export default async function BookingPage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const embedded = (await searchParams).embed === "true";

  const supabase = await createClient();

  // ==================================================
  // LOAD BOOKING PAGE
  // ==================================================

  const {
    data: bookingPage,
    error: bookingPageError,
  } = await supabase
    .from("booking_pages")
    .select(`
      id,
      user_id,
      organisation_id,
      slug,
      title,
      description,
      duration_minutes,
      location_type,
      location_value,
      video_provider,
      video_link,
      buffer_before_minutes,
      buffer_after_minutes,
      min_notice_hours,
      max_days_ahead,
      booking_disclaimer,
      timezone,
      availability,
      is_active,
      price_pence,
      payment_requirement,
      deposit_type,
      deposit_value,
      payment_policy
    `)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (
    bookingPageError ||
    !bookingPage
  ) {
    console.error(
      "BOOKING PAGE LOAD ERROR:",
      bookingPageError
    );

    notFound();
  }

  // Load public services independently. Existing single-service pages still work.
  const { data: services, error: servicesError } = await supabase
    .from("booking_services")
    .select("id,name,description,duration_minutes,buffer_before_minutes,buffer_after_minutes,price_pence,payment_rule,deposit_value,sort_order")
    .eq("booking_page_id", bookingPage.id)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (servicesError) console.error("BOOKING SERVICES LOAD ERROR:", servicesError);

  // ==================================================
  // LOAD BOOKING PAGE OWNER
  // ==================================================

  const {
    data: owner,
    error: ownerError,
  } = await supabase
    .from("profiles")
    .select(`
      id,
      full_name,
      email,
      avatar_url
    `)
    .eq("id", bookingPage.user_id)
    .maybeSingle();

  if (ownerError) {
    console.error(
      "BOOKING OWNER LOAD ERROR:",
      ownerError
    );
  }

  // ==================================================
  // SAFE OWNER DATA
  // ==================================================

  const ownerData = {
    id: bookingPage.user_id,
    full_name:
      owner?.full_name || null,
    email:
      owner?.email || null,
    avatar_url:
      owner?.avatar_url || null,
  };

  // ==================================================
  // PAGE
  // ==================================================

  return (
    <main className={embedded ? "bg-white px-3 py-4 sm:px-6" : "min-h-screen bg-[#F9F9F7] px-4 py-6 sm:py-10"}>
      <div className="mx-auto max-w-5xl">
        <div className={embedded ? "bg-white" : "rounded-2xl border border-stone-200 bg-white shadow-sm"}>
          <header className="flex items-center gap-3 border-b border-stone-100 px-3 py-4 sm:px-6">
            {ownerData.avatar_url ? (
              <img src={ownerData.avatar_url} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xl font-bold text-[#0F3D32]">
                {(ownerData.full_name || bookingPage.title).charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F3D32]">Online booking</p>
              <h1 className="text-xl font-semibold tracking-tight text-stone-900 sm:text-2xl">{bookingPage.title}</h1>
              {ownerData.full_name && <p className="text-sm text-stone-600">{ownerData.full_name}</p>}
            </div>
          </header>
          <div className="px-3 py-4 sm:px-6 sm:py-5">
            {bookingPage.description && <p className="mb-4 text-sm leading-relaxed text-stone-600">{bookingPage.description}</p>}
            {!servicesError && !services?.length && bookingPage.price_pence > 0 && <p className="mb-3 text-sm font-semibold text-[#0F3D32]">Appointment price: £{(bookingPage.price_pence / 100).toFixed(2)}</p>}
            {bookingPage.payment_policy && <details className="mb-4 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700">
              <summary className="cursor-pointer font-medium">Payment and cancellation policy</summary>
              <p className="mt-3 whitespace-pre-wrap leading-relaxed">{bookingPage.payment_policy}</p>
            </details>}
            {bookingPage.booking_disclaimer && (
              <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4">
                <h2 className="mb-2 text-sm font-semibold text-[#0F3D32]">
                  Important booking information
                </h2>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-stone-700">
                  {bookingPage.booking_disclaimer}
                </p>
              </div>
            )}
            <BookingClient bookingPage={bookingPage} services={services || []} servicesLoadFailed={Boolean(servicesError)} owner={ownerData} />
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-stone-500">Booking powered by ORBI.</p>
      </div>
    </main>
  );
}
