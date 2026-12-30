"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  AlertCircle,
  BadgePoundSterling,
  Check,
  ChevronRight,
  CreditCard,
  Edit3,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  Tag,
  Upload,
  ExternalLink,
  Image as ImageIcon,
  Settings2,
  Trash2,
  X,
  QrCode,
  Copy,
  Download,
  Link2,
  Power,
  PowerOff,
  Sparkles,
  WandSparkles,
  ClipboardCopy,
  Megaphone,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

// ============================================================
// SUPABASE
// ============================================================
// IMPORTANT:
// Use the app-wide @supabase/ssr browser client so Store shares the exact
// same persisted PKCE auth session as the rest of TOTS-OS.
// If your supabase client file lives somewhere else, only change the
// import path above.
// ============================================================

// ============================================================
// TYPES
// ============================================================

type Organisation = {
  id: string;
  name: string;
  store_enabled?: boolean | null;
};

type Product = {
  id: string;
  organisation_id: string;
  name: string;
  slug?: string | null;
  description?: string | null;
  sku?: string | null;
  category?: string | null;
  price: number | string;
  compare_at_price?: number | string | null;
  cost_price?: number | string | null;
  stock?: number | null;
  inventory_quantity?: number | null;
  low_stock_threshold?: number | null;
  track_inventory?: boolean | null;
  image_url?: string | null;
  featured?: boolean | null;
  status?: string | null;
  is_active?: boolean | null;
  sort_order?: number | null;
  selling_model?: string | null;
  purchase_type?: string | null;
  purchase_access?: "public" | "contact_only" | "private" | null;
  billing_interval?: string | null;
  beneficiary_mode?: string | null;
  product_type?: string | null;
  family_addon_eligible?: boolean | null;
  family_addon_discount?: number | string | null;
  family_addon_requires_couples?: boolean | null;
  unlimited?: boolean | null;
  weekly_limit?: number | null;
  monthly_limit?: number | null;
  stripe_product_id?: string | null;
  stripe_price_id?: string | null;
  external_system?: string | null;
  external_plan_code?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type StoreOrderItem = {
  id?: string;
  order_id?: string | null;
  product_id?: string | null;
  product_name?: string | null;
  name?: string | null;
  title?: string | null;
  description?: string | null;
  quantity?: number | null;
  [key: string]: unknown;
};

type StoreOrder = {
  id: string;
  organisation_id: string;
  order_number?: string | null;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_phone?: string | null;
  subtotal?: number | string | null;
  discount_amount?: number | string | null;
  shipping_amount?: number | string | null;
  total?: number | string | null;
  payment_status?: string | null;
  fulfilment_status?: string | null;
  currency?: string | null;
  stripe_checkout_session_id?: string | null;
  stripe_payment_intent_id?: string | null;
  stripe_customer_id?: string | null;
  stripe_account_id?: string | null;
  refunded_amount?: number | string | null;
  created_at?: string | null;
  updated_at?: string | null;
  paid_at?: string | null;
};

type Subscription = {
  id: string;
  organisation_id: string;
  product_id?: string | null;
  order_id?: string | null;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_phone?: string | null;
  status?: string | null;
  quantity?: number | null;
  currency?: string | null;
  unit_amount_pence?: number | null;
  billing_interval?: string | null;
  current_period_start?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end?: boolean | null;
  cancelled_at?: string | null;
  stripe_subscription_id?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type DiscountDuration = "once" | "forever" | "repeating";

type Discount = {
  id: string;
  organisation_id: string;
  code: string;
  discount_type?: string | null;
  value?: number | string | null;
  minimum_order_amount?: number | string | null;
  maximum_discount_amount?: number | string | null;
  usage_limit?: number | null;
  times_used?: number | null;
  duration?: DiscountDuration | null;
  duration_in_months?: number | null;
  starts_at?: string | null;
  expires_at?: string | null;
  is_active?: boolean | null;
  created_at?: string | null;
};

type DiscountDraft = {
  code: string;
  discount_type: "percentage" | "fixed";
  value: string;
  minimum_order_amount: string;
  maximum_discount_amount: string;
  usage_limit: string;
  duration: DiscountDuration;
  duration_in_months: string;
  starts_at: string;
  expires_at: string;
  is_active: boolean;
};

const blankDiscount: DiscountDraft = {
  code: "",
  discount_type: "percentage",
  value: "10",
  minimum_order_amount: "",
  maximum_discount_amount: "",
  usage_limit: "",
  duration: "once",
  duration_in_months: "",
  starts_at: "",
  expires_at: "",
  is_active: true,
};

type ProductDraft = {
  name: string;
  description: string;
  sku: string;
  category: string;
  price: string;
  compare_at_price: string;
  cost_price: string;
  inventory_quantity: string;
  low_stock_threshold: string;
  image_url: string;
  show_image: boolean;
  selling_model: string;
  purchase_type: string;
  purchase_access: "public" | "contact_only" | "private";
  billing_interval: string;
  beneficiary_mode: string;
  product_type: string;
  family_addon_eligible: boolean;
  family_addon_discount: string;
  family_addon_requires_couples: boolean;
  unlimited: boolean;
  weekly_limit: string;
  monthly_limit: string;
  external_system: string;
  external_plan_code: string;
  track_inventory: boolean;
  featured: boolean;
  is_active: boolean;
};


type AiCopy = {
  title: string;
  short_description: string;
  description: string;
  seo_title: string;
  meta_description: string;
  alt_text: string;
  category: string;
  tags: string[];
  instagram: string;
  facebook: string;
  tiktok: string;
  email_subject: string;
  email_body: string;
};

type Tab =
  | "overview"
  | "products"
  | "orders"
  | "subscriptions"
  | "discounts"
  | "qr"
  | "settings";

type StoreQrCode = {
  id: string;
  organisation_id: string;
  name: string;
  slug: string;
  destination_type:
    | "storefront"
    | "category"
    | "product"
    | "membership"
    | "drinks"
    | "rooted"
    | "custom";
  destination_url: string;
  category?: string | null;
  product_id?: string | null;
  description?: string | null;
  is_active: boolean;
  track_scans: boolean;
  scan_count: number;
  foreground_color?: string | null;
  background_color?: string | null;
  label?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type QrDraft = {
  name: string;
  slug: string;
  destination_type: StoreQrCode["destination_type"];
  destination_url: string;
  description: string;
  track_scans: boolean;
};

type StoreSettings = {
  id?: string;
  organisation_id: string;
  slug: string;
  store_name: string;
  store_description?: string | null;
  hero_title?: string | null;
  hero_text?: string | null;
  announcement?: string | null;
  accent_colour?: string | null;
  shipping_text?: string | null;
  support_email?: string | null;
  is_live?: boolean | null;
  storefront_mode?: string | null;
  external_store_url?: string | null;
  external_storefront_url?: string | null;
  logo_url?: string | null;
  hero_image_url?: string | null;
  favicon_url?: string | null;
  background_colour?: string | null;
  text_colour?: string | null;
  button_colour?: string | null;
  button_text_colour?: string | null;
  heading_font?: string | null;
  body_font?: string | null;
  layout_style?: string | null;
  card_style?: string | null;
  border_radius?: number | null;
  show_search?: boolean | null;
  show_categories?: boolean | null;
  show_stock?: boolean | null;
  show_prices?: boolean | null;
  footer_text?: string | null;
  facebook_url?: string | null;
  instagram_url?: string | null;
  tiktok_url?: string | null;
  custom_css?: string | null;
};

// ============================================================
// HELPERS
// ============================================================

// Keep these values aligned with store_settings_layout_style_check.
const STORE_LAYOUTS = [
  "minimal",
  "editorial",
  "catalogue",
  "memberships",
  "custom",
] as const;

function isStoreLayout(value: string): boolean {
  return STORE_LAYOUTS.some((layout) => layout === value);
}

const inputClass =
  "h-11 w-full rounded-xl border border-stone-200 bg-white px-4 text-sm text-stone-900 outline-none transition placeholder:text-stone-300 focus:border-stone-400 focus:ring-2 focus:ring-stone-100";

const blankProduct: ProductDraft = {
  name: "",
  description: "",
  sku: "",
  category: "",
  price: "",
  compare_at_price: "",
  cost_price: "",
  inventory_quantity: "0",
  low_stock_threshold: "5",
  image_url: "",
  show_image: true,
  selling_model: "physical",
  purchase_type: "one_off",
  purchase_access: "public",
  billing_interval: "",
  beneficiary_mode: "none",
  product_type: "product",
  family_addon_eligible: false,
  family_addon_discount: "0",
  family_addon_requires_couples: false,
  unlimited: false,
  weekly_limit: "",
  monthly_limit: "",
  external_system: "",
  external_plan_code: "",
  track_inventory: true,
  featured: false,
  is_active: true,
};

function isRunClubProduct(product: Product) {
  return product.slug === "mtc-run-club-single-session" || product.slug === "mtc-run-club-8-week-block";
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatMoney(value: unknown, currency = "GBP") {
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(toNumber(value));
  } catch {
    return `£${toNumber(value).toFixed(2)}`;
  }
}

function formatPence(value: unknown, currency = "GBP") {
  return formatMoney(toNumber(value) / 100, currency);
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function statusClasses(value?: string | null) {
  const status = value?.toLowerCase() ?? "";

  if (
    ["active", "paid", "complete", "completed", "fulfilled"].includes(status)
  ) {
    return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  }

  if (["pending", "processing", "unfulfilled"].includes(status)) {
    return "bg-amber-50 text-amber-700 ring-amber-200";
  }

  if (["cancelled", "canceled", "failed", "refunded"].includes(status)) {
    return "bg-red-50 text-red-700 ring-red-200";
  }

  return "bg-stone-100 text-stone-600 ring-stone-200";
}

function getStoredOrganisationId() {
  if (typeof window === "undefined") return null;

  const keys = [
    "activeOrganisationId",
    "active_organisation_id",
    "currentOrganisationId",
    "current_organisation_id",
    "organisationId",
    "organisation_id",
    "organizationId",
    "organization_id",
    "selectedOrganisationId",
  ];

  for (const key of keys) {
    const value = window.localStorage.getItem(key);

    if (
      value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
      )
    ) {
      return value;
    }
  }

  return null;
}

function pickOrganisationId(record: Record<string, unknown> | null) {
  if (!record) return null;

  const candidates = [
    record.organisation_id,
    record.organization_id,
    record.active_organisation_id,
    record.active_organization_id,
    record.current_organisation_id,
    record.current_organization_id,
    record.default_organisation_id,
    record.default_organization_id,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.length > 0) {
      return candidate;
    }
  }

  return null;
}

// ============================================================
// PAGE
// ============================================================

export default function StoreDashboardPage() {
  const [organisation, setOrganisation] = useState<Organisation | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [orderItems, setOrderItems] = useState<StoreOrderItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<Discount | null>(null);
  const [discountDraft, setDiscountDraft] = useState<DiscountDraft>(blankDiscount);
  const [savingDiscount, setSavingDiscount] = useState(false);
  const [qrCodes, setQrCodes] = useState<StoreQrCode[]>([]);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [editingQr, setEditingQr] = useState<StoreQrCode | null>(null);
  const [savingQr, setSavingQr] = useState(false);
  const [qrPreviewSvg, setQrPreviewSvg] = useState<Record<string, string>>({});
  const [qrDraft, setQrDraft] = useState<QrDraft>({
    name: "",
    slug: "",
    destination_type: "custom",
    destination_url: "",
    description: "",
    track_scans: true,
  });
  const [storeSettings, setStoreSettings] = useState<StoreSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [stripeConnect, setStripeConnect] = useState<{ connected: boolean; details_submitted?: boolean; charges_enabled?: boolean; payouts_enabled?: boolean; account_id?: string | null } | null>(null);
  const [stripeConnectBusy, setStripeConnectBusy] = useState(false);
  const [stripeConnectLoading, setStripeConnectLoading] = useState(false);
  const [stripeConnectError, setStripeConnectError] = useState<string | null>(null);
  const [stripeManageAction, setStripeManageAction] = useState<"disconnect" | "switch" | null>(null);
  const [stripeConfirmText, setStripeConfirmText] = useState("");
  const [stripeTargetAccountId, setStripeTargetAccountId] = useState("");
  const [stripeConnectNotice, setStripeConnectNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("overview");

  const refreshStripeConnect = useCallback(async () => {
    if (!organisation?.id) return;
    setStripeConnectLoading(true);
    setStripeConnectError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Please sign in again.");
      const response = await fetch(`/api/store/stripe-connect/status?organisation_id=${encodeURIComponent(organisation.id)}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not check Stripe connection.");
      setStripeConnect({
        connected: Boolean(result.connected ?? result.account_id ?? result.stripe_account_id),
        account_id: result.account_id ?? result.stripe_account_id ?? null,
        details_submitted: Boolean(result.details_submitted),
        charges_enabled: Boolean(result.charges_enabled),
        payouts_enabled: Boolean(result.payouts_enabled),
      });
    } catch (e) {
      setStripeConnectError(e instanceof Error ? e.message : "Could not check Stripe connection.");
    } finally {
      setStripeConnectLoading(false);
    }
  }, [organisation?.id]);

  useEffect(() => {
    if (tab === "settings" && organisation?.id) void refreshStripeConnect();
  }, [tab, organisation?.id, refreshStripeConnect]);

  async function openStripeConnect(action: "onboard" | "dashboard") {
    if (!organisation?.id || stripeConnectBusy) return;
    setStripeConnectBusy(true);
    setStripeConnectError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Please sign in again.");
      const response = await fetch(`/api/store/stripe-connect/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ organisation_id: organisation.id }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Stripe could not be opened.");
      const destination = result.url ?? result.onboarding_url ?? result.dashboard_url;
      if (typeof destination !== "string" || !destination.startsWith("https://")) {
        throw new Error("The Stripe endpoint did not return a secure redirect URL.");
      }
      window.location.assign(destination);
    } catch (e) {
      setStripeConnectError(e instanceof Error ? e.message : "Stripe could not be opened.");
      setStripeConnectBusy(false);
    }
  }

  async function authoriseExistingStripe() {
    if (!organisation?.id || stripeConnectBusy || stripeConfirmText !== "SWITCH") return;
    const target = stripeTargetAccountId.trim();
    if (!/^acct_[A-Za-z0-9]+$/.test(target)) {
      setStripeConnectError("Enter the destination Stripe account ID (acct_...)."); return;
    }
    setStripeConnectBusy(true);
    setStripeConnectError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw Error("Please sign in again.");
      const response = await fetch("/api/store/stripe/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ organisationId: organisation.id, expectedAccountId: stripeConnect?.account_id, targetAccountId: target }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw Error(result.error || "Unable to start Stripe authorisation.");
      if (typeof result.url !== "string" || !result.url.startsWith("https://connect.stripe.com/")) throw Error("Invalid Stripe authorisation URL.");
      window.location.assign(result.url);
    } catch (e) {
      setStripeConnectError(e instanceof Error ? e.message : "Stripe authorisation failed.");
      setStripeConnectBusy(false);
    }
  }

  async function changeStripeConnection() {
    if (!organisation?.id || stripeManageAction !== "disconnect" || stripeConnectBusy || stripeConfirmText !== "DISCONNECT") return;
    setStripeConnectBusy(true);
    setStripeConnectError(null);
    setStripeConnectNotice(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Please sign in again.");
      // Must be implemented server-side with ownership checks and pending-payment safeguards.
      const response = await fetch("/api/store/stripe-connect/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ organisation_id: organisation.id, expected_account_id: stripeConnect?.account_id }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || (response.status === 404 ? "Stripe disconnect is not configured on the server yet." : "Could not disconnect Stripe."));
      setStripeManageAction(null);
      setStripeConfirmText("");
      await refreshStripeConnect();
      setStripeConnectNotice("Stripe connection removed from this organisation. Existing Stripe transactions remain in Stripe.");
    } catch (e) {
      setStripeConnectError(e instanceof Error ? e.message : "Stripe connection change failed.");
    } finally {
      setStripeConnectBusy(false);
    }
  }

  const [uploadingAsset, setUploadingAsset] = useState<"logo" | "hero" | "favicon" | null>(null);
  const [uploadingProductImage, setUploadingProductImage] = useState(false);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [draft, setDraft] = useState<ProductDraft>(blankProduct);
  const [savingProduct, setSavingProduct] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiCopy, setAiCopy] = useState<AiCopy | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiFacts, setAiFacts] = useState("");
  const [productAdvancedOpen, setProductAdvancedOpen] = useState(false);
  const [aiBulkBusy, setAiBulkBusy] = useState(false);
  const [aiBulkProgress, setAiBulkProgress] = useState("");
  const [aiSelected, setAiSelected] = useState<string[]>([]);


  const resolveOrganisationId = useCallback(async () => {
    // 1. Prefer an already-selected organisation stored by TOTS-OS.
    const stored = getStoredOrganisationId();
    if (stored) return stored;

    // 2. Resolve from the logged-in Supabase user.
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError) throw authError;

    const user = authData.user;

    if (!user) {
      throw new Error("You are not signed in.");
    }

    // 3. Check auth metadata.
    const metadataId = pickOrganisationId({
      ...(user.user_metadata ?? {}),
      ...(user.app_metadata ?? {}),
    });

    if (metadataId) return metadataId;

    // 4. Check profiles.
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    const profileOrganisationId = pickOrganisationId(
      (profile ?? null) as Record<string, unknown> | null,
    );

    if (profileOrganisationId) return profileOrganisationId;

    // 5. Compatibility fallbacks for membership tables.
    const membershipTables = [
      "organisation_members",
      "organization_members",
      "organisation_users",
      "organization_users",
    ];

    for (const table of membershipTables) {
      const { data } = await supabase
        .from(table)
        .select("*")
        .eq("user_id", user.id)
        .limit(1);

      const row =
        Array.isArray(data) && data.length > 0
          ? (data[0] as Record<string, unknown>)
          : null;

      const id = pickOrganisationId(row);

      if (id) return id;
    }

    throw new Error(
      "We could not determine which organisation is currently active.",
    );
  }, []);

  const loadStore = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const organisationId = await resolveOrganisationId();

        const [
          organisationResult,
          productsResult,
          ordersResult,
          subscriptionsResult,
          discountsResult,
          qrCodesResult,
          settingsResult,
        ] = await Promise.all([
          supabase
            .from("organisations")
            .select("id, name, store_enabled")
            .eq("id", organisationId)
            .single(),

          supabase
            .from("store_products")
            .select("*")
            .eq("organisation_id", organisationId)
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false }),

          supabase
            .from("store_orders")
            .select("*")
            .eq("organisation_id", organisationId)
            .order("created_at", { ascending: false }),

          supabase
            .from("store_subscriptions")
            .select("*")
            .eq("organisation_id", organisationId)
            .order("created_at", { ascending: false }),

          supabase
            .from("store_discounts")
            .select("*")
            .eq("organisation_id", organisationId)
            .order("created_at", { ascending: false }),

          supabase
            .from("store_qr_codes")
            .select("*")
            .eq("organisation_id", organisationId)
            .order("created_at", { ascending: false }),

          supabase
            .from("store_settings")
            .select("*")
            .eq("organisation_id", organisationId)
            .maybeSingle(),
        ]);

        if (organisationResult.error) throw organisationResult.error;
        if (productsResult.error) throw productsResult.error;
        if (ordersResult.error) throw ordersResult.error;
        if (subscriptionsResult.error) throw subscriptionsResult.error;
        if (discountsResult.error) throw discountsResult.error;
        if (qrCodesResult.error) throw qrCodesResult.error;
        if (settingsResult.error) throw settingsResult.error;

        setOrganisation(organisationResult.data as Organisation);
        setProducts((productsResult.data ?? []) as Product[]);
        setOrders((ordersResult.data ?? []) as StoreOrder[]);

        // Order items are scoped to the organisation's fetched orders.
        // Keep the orders view usable if an older database has no items table.
        const orderIds = (ordersResult.data ?? []).map((order) => order.id);
        const fetchedItems: StoreOrderItem[] = [];
        for (let offset = 0; offset < orderIds.length; offset += 100) {
          const { data: itemsData, error: itemsError } = await supabase
            .from("store_order_items")
            .select("*")
            .in("order_id", orderIds.slice(offset, offset + 100));
          if (itemsError) {
            console.warn("[store] Could not load order item details:", itemsError.message);
            break;
          }
          fetchedItems.push(...((itemsData ?? []) as StoreOrderItem[]));
        }
        setOrderItems(fetchedItems);
        setSubscriptions((subscriptionsResult.data ?? []) as Subscription[]);
        setDiscounts((discountsResult.data ?? []) as Discount[]);
        setQrCodes((qrCodesResult.data ?? []) as StoreQrCode[]);
        setStoreSettings(
          settingsResult.data
            ? (settingsResult.data as StoreSettings)
            : {
                organisation_id: organisationId,
                slug: "",
                store_name: organisationResult.data?.name || "Store",
                background_colour: "#ffffff",
                text_colour: "#1c1917",
                accent_colour: "#0F3D32",
                button_colour: "#1c1917",
                button_text_colour: "#ffffff",
                heading_font: "Inter",
                body_font: "Inter",
                layout_style: "minimal",
                card_style: "rounded",
                border_radius: 24,
                show_search: true,
                show_categories: true,
                show_stock: true,
                show_prices: true,
                storefront_mode: "hosted",
                is_live: false,
              },
        );
      } catch (loadError) {
        console.error("Store dashboard load error:", loadError);

        setOrganisation(null);
        setError(
          loadError instanceof Error
            ? loadError.message
            : "We couldn't load this store.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [resolveOrganisationId],
  );

  useEffect(() => {
    void loadStore();
  }, [loadStore]);

  const metrics = useMemo(() => {
    const activeProducts = products.filter(
      (product) =>
        product.is_active !== false &&
        product.status?.toLowerCase() !== "archived",
    ).length;

    const paidOrders = orders.filter(
      (order) => order.payment_status?.toLowerCase() === "paid",
    );

    const revenue = paidOrders.reduce(
      (sum, order) => sum + toNumber(order.total),
      0,
    );

    const activeSubscriptions = subscriptions.filter(
      (subscription) => subscription.status?.toLowerCase() === "active",
    );

    const monthlySubscriptionValue = activeSubscriptions.reduce(
      (sum, subscription) => {
        const amount = toNumber(subscription.unit_amount_pence) / 100;
        const quantity = subscription.quantity ?? 1;
        const interval = subscription.billing_interval?.toLowerCase();

        if (["year", "yearly", "annual"].includes(interval ?? "")) {
          return sum + (amount * quantity) / 12;
        }

        return sum + amount * quantity;
      },
      0,
    );

    return {
      activeProducts,
      revenue,
      paidOrders: paidOrders.length,
      activeSubscriptions: activeSubscriptions.length,
      monthlySubscriptionValue,
    };
  }, [products, orders, subscriptions]);

  const [productFilter, setProductFilter] = useState<"all" | "run_club">("all");
  const runClubProducts = useMemo(() => products.filter(isRunClubProduct), [products]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const visibleProducts = productFilter === "run_club" ? runClubProducts : products;
    if (!query) return visibleProducts;

    return visibleProducts.filter(
      (product) =>
        product.name.toLowerCase().includes(query) ||
        product.category?.toLowerCase().includes(query) ||
        product.sku?.toLowerCase().includes(query),
    );
  }, [products, search, productFilter, runClubProducts]);

  const orderItemLabels = useMemo(() => {
    const productNames = new Map(products.map((product) => [product.id, product.name]));
    const labels = new Map<string, string[]>();
    for (const item of orderItems) {
      if (!item.order_id) continue;
      const name =
        item.product_name?.trim() ||
        item.name?.trim() ||
        item.title?.trim() ||
        (item.product_id ? productNames.get(item.product_id) : undefined) ||
        item.description?.trim() ||
        "Product details unavailable";
      const qty = Number(item.quantity ?? 1);
      const label = qty > 1 ? `${name} × ${qty}` : name;
      labels.set(item.order_id, [...(labels.get(item.order_id) ?? []), label]);
    }
    return labels;
  }, [orderItems, products]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return orders;

    return orders.filter(
      (order) =>
        order.order_number?.toLowerCase().includes(query) ||
        order.customer_name?.toLowerCase().includes(query) ||
        order.customer_email?.toLowerCase().includes(query) ||
        (orderItemLabels.get(order.id) ?? []).some((name) => name.toLowerCase().includes(query)),
    );
  }, [orders, search, orderItemLabels]);

  const subscriptionProductLabels = useMemo(() => {
    const names = new Map(products.map((product) => [product.id, product.name]));
    const labels = new Map<string, string>();
    for (const subscription of subscriptions) {
      const directName = subscription.product_id
        ? names.get(subscription.product_id)
        : undefined;
      const orderName = subscription.order_id
        ? (orderItemLabels.get(subscription.order_id) ?? []).join(", ")
        : undefined;
      labels.set(subscription.id, directName || orderName || "Product details unavailable");
    }
    return labels;
  }, [subscriptions, products, orderItemLabels]);

  const filteredSubscriptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return subscriptions;

    return subscriptions.filter(
      (subscription) =>
        subscription.customer_name?.toLowerCase().includes(query) ||
        subscription.customer_email?.toLowerCase().includes(query) ||
        subscription.status?.toLowerCase().includes(query) ||
        subscriptionProductLabels.get(subscription.id)?.toLowerCase().includes(query),
    );
  }, [subscriptions, search, subscriptionProductLabels]);


  async function requestAi(product: ProductDraft, facts = aiFacts) {
    if (!organisation) throw new Error("Select an organisation first.");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) throw new Error("Please sign in again.");
    const response = await fetch("/api/store/ai", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        organisation_id: organisation.id,
        product,
        additional_facts: facts,
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "AI generation failed.");
    return result.copy as AiCopy;
  }

  async function generateAi() {
    setAiBusy(true);
    setAiError(null);
    try {
      const result = await requestAi(draft);
      setAiCopy(result);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "AI generation failed.");
    } finally {
      setAiBusy(false);
    }
  }

  async function saveAiCopy(productId: string, copy: AiCopy) {
    if (!organisation) return;
    const { error: upsertError } = await supabase
      .from("store_product_ai_content")
      .upsert({
        organisation_id: organisation.id,
        product_id: productId,
        content: copy,
        updated_at: new Date().toISOString(),
      }, { onConflict: "product_id" });
    if (upsertError) throw upsertError;
  }

  async function openProductAi(product?: Product) {
    setAiError(null);
    setAiCopy(null);
    setAiOpen(true);
    if (!product) return;
    try {
      const { data, error: readError } = await supabase
        .from("store_product_ai_content")
        .select("content")
        .eq("product_id", product.id)
        .maybeSingle();
      if (readError) throw readError;
      if (data?.content) setAiCopy(data.content as AiCopy);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "Could not load saved AI copy.");
    }
  }

  async function saveCurrentAi() {
    if (!editingProduct || !aiCopy) return;
    setAiBusy(true);
    setAiError(null);
    try {
      await saveAiCopy(editingProduct.id, aiCopy);
      setAiOpen(false);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "Could not save AI content.");
    } finally {
      setAiBusy(false);
    }
  }

  async function generateMissingDescriptions() {
    if (!organisation || aiSelected.length === 0) return;
    setAiBulkBusy(true);
    setAiBulkProgress("");
    let success = 0;
    let failed = 0;
    try {
      for (const [index, id] of aiSelected.entries()) {
        const product = products.find((item) => item.id === id);
        if (!product) continue;
        setAiBulkProgress(`Generating ${index + 1} of ${aiSelected.length}: ${product.name}`);
        try {
          const copy = await requestAi({
            ...blankProduct,
            name: product.name,
            description: product.description || "",
            category: product.category || "",
            price: String(product.price),
            image_url: product.image_url || "",
            selling_model: product.selling_model || "physical",
          });
          await saveAiCopy(id, copy);
          // Only fill an empty description; never overwrite existing copy.
          if (!product.description?.trim()) {
            const { error: updateError } = await supabase
              .from("store_products")
              .update({ description: copy.description })
              .eq("id", id)
              .eq("organisation_id", organisation.id);
            if (updateError) throw updateError;
          }
          success++;
        } catch (e) {
          console.error("Bulk AI product failed", id, e);
          failed++;
        }
      }
      setAiBulkProgress(`Finished: ${success} generated, ${failed} failed.`);
      setAiSelected([]);
      await loadStore(true);
    } finally {
      setAiBulkBusy(false);
    }
  }

  function openNewProduct() {
    setEditingProduct(null);
    setAiCopy(null);
    setAiFacts("");
    setProductAdvancedOpen(false);
    setDraft(blankProduct);
    setProductModalOpen(true);
  }

  async function generatePrivatePurchaseLink(product: Product) {
    const customerEmail = window.prompt("Customer's email address:");

    if (!customerEmail?.trim()) return;

    const customerName = window.prompt("Customer's name (optional):") || "";

    const eligibilityVerified = window.confirm(
      "Have you checked the customer's employment eligibility and confirmed this is the appropriate product for them?"
    );

    if (!eligibilityVerified) return;

    const eligibilityNotes = window.prompt(
      "Eligibility notes (optional). Do not include sensitive documents:"
    ) || "";

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Please sign in again.");
      }

      const response = await fetch("/api/store/purchase-invitations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          organisationId: product.organisation_id,
          productId: product.id,
          customerEmail,
          customerName,
          eligibilityVerified,
          eligibilityNotes,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Could not generate private link.");
      }

      window.prompt(
        "Private purchase link — valid for seven days. Copy and send to the approved customer:",
        result.url
      );
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "Could not generate link."
      );
    }
  }

  async function managePrivateInvitations(product: Product) {
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Please sign in again.");
      }

      const headers = {
        Authorization: `Bearer ${session.access_token}`,
        "Content-Type": "application/json",
      };

      const params = new URLSearchParams({
        organisationId: product.organisation_id,
        productId: product.id,
      });

      const response = await fetch(
        `/api/store/purchase-invitations?${params}`,
        { headers, cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not load invitations.");
      }

      const allRows = result.invitations;

      if (!Array.isArray(allRows)) {
        throw new Error("Unexpected invitation response.");
      }

      const rows = allRows.filter(
        (row) => row.product_id === product.id
      );

      if (!rows.length) {
        window.alert("No invitations found for this product.");
        return;
      }

      const list = rows.map((row, index) => {
        const expired =
          row.status === "pending" &&
          new Date(row.expires_at).getTime() <= Date.now();

        return [
          `${index + 1}. ${row.customer_name || row.customer_email}`,
          `Email: ${row.customer_email}`,
          `Status: ${expired ? "expired" : row.status}`,
          `Expires: ${new Date(row.expires_at).toLocaleDateString("en-GB")}`,
        ].join("\\n");
      }).join("\\n\\n");

      const choice = window.prompt(
        `${product.name}\\n\\n${list}\\n\\nEnter an invitation number to revoke it, or press Cancel to close.`
      );

      if (!choice) return;

      const index = Number(choice) - 1;

      if (!Number.isInteger(index) || !rows[index]) {
        throw new Error("Invalid invitation number.");
      }

      const selected = rows[index];

      if (selected.status !== "pending" || selected.order_id) {
        throw new Error("Only unused invitations can be revoked.");
      }

      if (!window.confirm(
        `Revoke the invitation for ${selected.customer_email}?`
      )) return;

      const revoked = await fetch(
        "/api/store/purchase-invitations",
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            organisationId: product.organisation_id,
            invitationId: selected.id,
            action: "revoke",
          }),
        }
      );

      const revokedResult = await revoked.json();

      if (!revoked.ok || !revokedResult.success) {
        throw new Error(revokedResult.error || "Could not revoke invitation.");
      }

      window.alert("Invitation revoked successfully.");
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "Could not manage invitations."
      );
    }
  }

  function openEditProduct(product: Product) {
    setEditingProduct(product);
    setAiCopy(null);

    setDraft({
      name: product.name ?? "",
      description: product.description ?? "",
      sku: product.sku ?? "",
      category: product.category ?? "",
      price:
        product.price !== null && product.price !== undefined
          ? String(product.price)
          : "",
      compare_at_price:
        product.compare_at_price !== null &&
        product.compare_at_price !== undefined
          ? String(product.compare_at_price)
          : "",
      cost_price:
        product.cost_price !== null && product.cost_price !== undefined
          ? String(product.cost_price)
          : "",
      inventory_quantity: String(
        product.inventory_quantity ?? product.stock ?? 0,
      ),
      low_stock_threshold: String(product.low_stock_threshold ?? 5),
      image_url: product.image_url ?? "",
      show_image: Boolean(product.image_url),
      selling_model: product.selling_model ?? "physical",
      purchase_type: product.purchase_type ?? "one_off",
      purchase_access: product.purchase_access ?? "public",
      billing_interval: product.billing_interval ?? "",
      beneficiary_mode: product.beneficiary_mode ?? "none",
      product_type: product.product_type ?? "product",
      family_addon_eligible: product.family_addon_eligible ?? false,
      family_addon_discount:
        product.family_addon_discount !== null &&
        product.family_addon_discount !== undefined
          ? String(product.family_addon_discount)
          : "0",
      family_addon_requires_couples:
        product.family_addon_requires_couples ?? false,
      unlimited: product.unlimited ?? false,
      weekly_limit:
        product.weekly_limit !== null && product.weekly_limit !== undefined
          ? String(product.weekly_limit)
          : "",
      monthly_limit:
        product.monthly_limit !== null && product.monthly_limit !== undefined
          ? String(product.monthly_limit)
          : "",
      external_system: product.external_system ?? "",
      external_plan_code: product.external_plan_code ?? "",
      track_inventory: product.track_inventory ?? true,
      featured: product.featured ?? false,
      is_active: product.is_active ?? true,
    });

    setProductAdvancedOpen(true);
    setProductModalOpen(true);
  }

  async function prepareProductWithClarity() {
    if (!draft.name.trim()) {
      setAiError("Just give Clarity a product name first.");
      return;
    }
    setAiBusy(true);
    setAiError(null);
    try {
      const copy = await requestAi(draft, aiFacts);
      setAiCopy(copy);
      setDraft((current) => ({
        ...current,
        name: copy.title?.trim() || current.name,
        description: copy.description?.trim() || current.description,
        category: copy.category?.trim() || current.category,
      }));
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "Clarity couldn't prepare this product.");
    } finally {
      setAiBusy(false);
    }
  }

  async function saveProduct(event: FormEvent) {
    event.preventDefault();

    if (!organisation) return;

    if (!draft.name.trim()) {
      setError("Enter a product name.");
      return;
    }

    const price = Number(draft.price);

    if (Number.isNaN(price) || price < 0) {
      setError("Enter a valid product price.");
      return;
    }

    setSavingProduct(true);
    setError(null);

    try {
      const inventoryQuantity = Number(draft.inventory_quantity || "0");
      const lowStockThreshold = Number(draft.low_stock_threshold || "0");

      const payload = {
        organisation_id: organisation.id,
        name: draft.name.trim(),
        slug: editingProduct?.slug || slugify(draft.name),
        description: draft.description.trim() || null,
        sku: draft.sku.trim() || null,
        category: draft.category.trim() || null,
        price,
        compare_at_price: draft.compare_at_price.trim()
          ? Number(draft.compare_at_price)
          : null,
        cost_price: draft.cost_price.trim()
          ? Number(draft.cost_price)
          : null,
        inventory_quantity: Number.isFinite(inventoryQuantity)
          ? inventoryQuantity
          : 0,
        stock: Number.isFinite(inventoryQuantity) ? inventoryQuantity : 0,
        low_stock_threshold: Number.isFinite(lowStockThreshold)
          ? lowStockThreshold
          : 0,
        track_inventory: draft.track_inventory,
        image_url: draft.show_image ? (draft.image_url.trim() || null) : null,
        featured: draft.featured,
        status: draft.is_active ? "active" : "draft",
        is_active: draft.is_active,
        selling_model: draft.selling_model,
        purchase_type: draft.purchase_type,
        purchase_access: draft.purchase_access,
        billing_interval:
          draft.purchase_type === "one_off"
            ? null
            : draft.billing_interval || null,
        beneficiary_mode: draft.beneficiary_mode || "none",
        product_type: draft.product_type || "product",
        family_addon_eligible: draft.family_addon_eligible,
        family_addon_discount: draft.family_addon_eligible
          ? Number(draft.family_addon_discount || "0")
          : 0,
        family_addon_requires_couples:
          draft.family_addon_eligible &&
          draft.family_addon_requires_couples,
        unlimited:
          draft.purchase_type === "one_off" ? false : draft.unlimited,
        weekly_limit:
          draft.purchase_type === "one_off" || draft.unlimited || !draft.weekly_limit
            ? null
            : Number(draft.weekly_limit),
        monthly_limit:
          draft.purchase_type === "one_off" || draft.unlimited || !draft.monthly_limit
            ? null
            : Number(draft.monthly_limit),
        external_system: draft.external_system.trim() || null,
        external_plan_code: draft.external_plan_code.trim() || null,
        updated_at: new Date().toISOString(),
      };

      if (editingProduct) {
        const { error: updateError } = await supabase
          .from("store_products")
          .update(payload)
          .eq("id", editingProduct.id)
          .eq("organisation_id", organisation.id);

        if (updateError) throw updateError;
        if (aiCopy) await saveAiCopy(editingProduct.id, aiCopy);
      } else {
        const { data: inserted, error: insertError } = await supabase
          .from("store_products")
          .insert({
            ...payload,
            created_at: new Date().toISOString(),
          })
          .select("id")
          .single();

        if (insertError) throw insertError;
        if (inserted && aiCopy) await saveAiCopy(inserted.id, aiCopy);
      }

      setProductModalOpen(false);
      setEditingProduct(null);
      setDraft(blankProduct);

      await loadStore(true);
    } catch (saveError) {
      console.error("Product save error:", saveError);

      setError(
        saveError instanceof Error
          ? saveError.message
          : "We couldn't save that product.",
      );
    } finally {
      setSavingProduct(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (!organisation) return;

    const confirmed = window.confirm(
      `Delete "${product.name}"? This cannot be undone.`,
    );

    if (!confirmed) return;

    setError(null);

    try {
      const { error: deleteError } = await supabase
        .from("store_products")
        .delete()
        .eq("id", product.id)
        .eq("organisation_id", organisation.id);

      if (deleteError) throw deleteError;

      setProducts((current) =>
        current.filter((item) => item.id !== product.id),
      );
    } catch (deleteError) {
      console.error("Product delete error:", deleteError);

      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "We couldn't delete that product.",
      );
    }
  }

  function updateStoreSetting<K extends keyof StoreSettings>(
    key: K,
    value: StoreSettings[K],
  ) {
    setStoreSettings((current) =>
      current
        ? {
            ...current,
            [key]: value,
          }
        : current,
    );
  }

  async function saveStoreSettings() {
    if (!organisation || !storeSettings) return;

    const layoutStyle = storeSettings.layout_style ?? "minimal";
    if (!isStoreLayout(layoutStyle)) {
      setError("Choose a supported layout before saving: Minimal, Editorial, Catalogue, Memberships or Custom.");
      return;
    }

    const slug =
      storeSettings.slug.trim() ||
      slugify(storeSettings.store_name || organisation.name);

    if (!slug) {
      setError("Enter a store name or storefront slug.");
      return;
    }

    setSavingSettings(true);
    setError(null);

    try {
      const payload = {
        ...storeSettings,
        organisation_id: organisation.id,
        layout_style: layoutStyle,
        slug,
        store_name: storeSettings.store_name.trim() || organisation.name,
        updated_at: new Date().toISOString(),
      };

      delete (payload as Partial<StoreSettings>).id;

      const { data, error: settingsError } = await supabase
        .from("store_settings")
        .upsert(payload, {
          onConflict: "organisation_id",
        })
        .select("*")
        .single();

      if (settingsError) throw settingsError;

      setStoreSettings(data as StoreSettings);
    } catch (settingsError) {
      console.error("Store settings save error:", settingsError);
      setError(
        settingsError instanceof Error
          ? settingsError.message
          : typeof settingsError === "object" && settingsError !== null &&
              "message" in settingsError && typeof settingsError.message === "string"
            ? settingsError.message
          : "We couldn't save the storefront settings.",
      );
    } finally {
      setSavingSettings(false);
    }
  }

  async function uploadStoreImage(file: File, folder: "products" | "branding", name: string): Promise<string> {
    if (!organisation) throw new Error("Select an organisation first.");
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      throw new Error("Please choose a JPG, PNG, WebP or GIF image.");
    }
    if (file.size > 8 * 1024 * 1024) throw new Error("Images must be under 8 MB.");
    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : file.type === "image/gif" ? "gif" : "jpg";
    // Unique filenames avoid requiring UPDATE/UPSERT permissions on existing objects.
    const path = `${organisation.id}/${folder}/${name}-${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("store-assets")
      .upload(path, file, { upsert: false, contentType: file.type, cacheControl: "3600" });
    if (uploadError) throw uploadError;
    return supabase.storage.from("store-assets").getPublicUrl(path).data.publicUrl;
  }

  async function uploadStoreAsset(assetType: "logo" | "hero" | "favicon", file: File) {
    if (!organisation || !storeSettings) return;
    setUploadingAsset(assetType);
    setError(null);
    try {
      const url = await uploadStoreImage(file, "branding", assetType);
      updateStoreSetting(assetType === "logo" ? "logo_url" : assetType === "hero" ? "hero_image_url" : "favicon_url", url);
    } catch (uploadError) {
      console.error("Store asset upload error:", uploadError);
      setError(uploadError instanceof Error ? uploadError.message : "We couldn't upload that image.");
    } finally {
      setUploadingAsset(null);
    }
  }

  async function uploadProductImage(file: File) {
    setUploadingProductImage(true);
    setError(null);
    try {
      const url = await uploadStoreImage(file, "products", "product");
      setDraft(current => ({ ...current, image_url: url, show_image: true }));
    } catch (uploadError) {
      console.error("Product image upload error:", uploadError);
      setError(uploadError instanceof Error ? uploadError.message : "We couldn't upload the product image.");
    } finally {
      setUploadingProductImage(false);
    }
  }


  const openNewDiscount = () => {
    setEditingDiscount(null);
    setDiscountDraft(blankDiscount);
    setDiscountModalOpen(true);
  };

  const openEditDiscount = (discount: Discount) => {
    setEditingDiscount(discount);
    const toLocalInput = (value?: string | null) => {
      if (!value) return "";
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return "";
      const offset = date.getTimezoneOffset() * 60000;
      return new Date(date.getTime() - offset).toISOString().slice(0, 16);
    };
    setDiscountDraft({
      code: discount.code || "",
      discount_type: discount.discount_type === "fixed" ? "fixed" : "percentage",
      value: discount.value != null ? String(discount.value) : "",
      minimum_order_amount: discount.minimum_order_amount != null ? String(discount.minimum_order_amount) : "",
      maximum_discount_amount: discount.maximum_discount_amount != null ? String(discount.maximum_discount_amount) : "",
      usage_limit: discount.usage_limit != null ? String(discount.usage_limit) : "",
      duration: discount.duration === "forever" || discount.duration === "repeating" ? discount.duration : "once",
      duration_in_months: discount.duration_in_months != null ? String(discount.duration_in_months) : "",
      starts_at: toLocalInput(discount.starts_at),
      expires_at: toLocalInput(discount.expires_at),
      is_active: discount.is_active !== false,
    });
    setDiscountModalOpen(true);
  };

  const saveDiscount = async (event: FormEvent) => {
    event.preventDefault();
    if (!organisation) return;
    const code = discountDraft.code.trim().toUpperCase().replace(/\s+/g, "");
    const value = Number(discountDraft.value);
    if (!code) return setError("Enter a discount code.");
    if (!Number.isFinite(value) || value <= 0) return setError("Enter a valid discount value.");
    if (discountDraft.discount_type === "percentage" && value > 100) return setError("Percentage discounts cannot be more than 100%.");
    if (discountDraft.duration === "repeating" && (!Number.isInteger(Number(discountDraft.duration_in_months)) || Number(discountDraft.duration_in_months) < 1 || Number(discountDraft.duration_in_months) > 36)) return setError("Enter a duration between 1 and 36 months.");
    setSavingDiscount(true);
    setError(null);
    try {
      const payload = {
        organisation_id: organisation.id,
        code,
        discount_type: discountDraft.discount_type,
        value,
        minimum_order_amount: discountDraft.minimum_order_amount ? Number(discountDraft.minimum_order_amount) : null,
        maximum_discount_amount: discountDraft.discount_type === "percentage" && discountDraft.maximum_discount_amount ? Number(discountDraft.maximum_discount_amount) : null,
        usage_limit: discountDraft.usage_limit ? Math.max(1, Number.parseInt(discountDraft.usage_limit, 10)) : null,
        duration: discountDraft.duration,
        duration_in_months: discountDraft.duration === "repeating" ? Number(discountDraft.duration_in_months) : null,
        starts_at: discountDraft.starts_at ? new Date(discountDraft.starts_at).toISOString() : null,
        expires_at: discountDraft.expires_at ? new Date(discountDraft.expires_at).toISOString() : null,
        is_active: discountDraft.is_active,
      };
      if (payload.starts_at && payload.expires_at && new Date(payload.expires_at) <= new Date(payload.starts_at)) {
        throw new Error("The expiry date must be after the start date.");
      }
      if (editingDiscount) {
        const { data, error: updateError } = await supabase.from("store_discounts").update(payload).eq("id", editingDiscount.id).eq("organisation_id", organisation.id).select("*").single();
        if (updateError) throw updateError;
        setDiscounts((current) => current.map((item) => item.id === editingDiscount.id ? data as Discount : item));
      } else {
        const { data, error: insertError } = await supabase.from("store_discounts").insert(payload).select("*").single();
        if (insertError) throw insertError;
        setDiscounts((current) => [data as Discount, ...current]);
      }
      setDiscountModalOpen(false);
      setEditingDiscount(null);
      setDiscountDraft(blankDiscount);
    } catch (saveError) {
      console.error("Discount save error:", saveError);
      setError(saveError instanceof Error ? saveError.message : "We couldn't save that discount code.");
    } finally {
      setSavingDiscount(false);
    }
  };

  const toggleDiscountActive = async (discount: Discount) => {
    if (!organisation) return;
    const { data, error: updateError } = await supabase.from("store_discounts").update({ is_active: discount.is_active === false }).eq("id", discount.id).eq("organisation_id", organisation.id).select("*").single();
    if (updateError) return setError(updateError.message);
    setDiscounts((current) => current.map((item) => item.id === discount.id ? data as Discount : item));
  };

  const deleteDiscount = async (discount: Discount) => {
    if (!organisation || !window.confirm(`Delete discount code "${discount.code}"?`)) return;
    const { error: deleteError } = await supabase.from("store_discounts").delete().eq("id", discount.id).eq("organisation_id", organisation.id);
    if (deleteError) return setError(deleteError.message);
    setDiscounts((current) => current.filter((item) => item.id !== discount.id));
  };

  const publicQrUrl = (slug: string) => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/q/${slug}`;
    }
    return `https://www.tots-os.co.uk/q/${slug}`;
  };

  const normaliseQrSlug = (value: string) =>
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);

  const openNewQr = () => {
    setEditingQr(null);
    setQrDraft({
      name: "",
      slug: "",
      destination_type: "custom",
      destination_url: "",
      description: "",
      track_scans: true,
    });
    setQrModalOpen(true);
  };

  const openEditQr = (qr: StoreQrCode) => {
    setEditingQr(qr);
    setQrDraft({
      name: qr.name,
      slug: qr.slug,
      destination_type: qr.destination_type,
      destination_url: qr.destination_url,
      description: qr.description || "",
      track_scans: qr.track_scans,
    });
    setQrModalOpen(true);
  };

  const saveQrCode = async (event: FormEvent) => {
    event.preventDefault();
    if (!organisation) return;

    const name = qrDraft.name.trim();
    const slug = normaliseQrSlug(qrDraft.slug || qrDraft.name);
    const destinationUrl = qrDraft.destination_url.trim();

    if (!name || !slug || !destinationUrl) {
      setError("QR name, slug and destination are required.");
      return;
    }

    setSavingQr(true);
    setError(null);

    try {
      const { data: authData } = await supabase.auth.getUser();
      const payload = {
        organisation_id: organisation.id,
        name,
        slug,
        destination_type: qrDraft.destination_type,
        destination_url: destinationUrl,
        description: qrDraft.description.trim() || null,
        track_scans: qrDraft.track_scans,
        created_by: authData.user?.id ?? null,
      };

      if (editingQr) {
        const { data, error: updateError } = await supabase
          .from("store_qr_codes")
          .update({
            name: payload.name,
            slug: payload.slug,
            destination_type: payload.destination_type,
            destination_url: payload.destination_url,
            description: payload.description,
            track_scans: payload.track_scans,
          })
          .eq("id", editingQr.id)
          .eq("organisation_id", organisation.id)
          .select("*")
          .single();

        if (updateError) throw updateError;
        setQrCodes((current) =>
          current.map((item) => (item.id === editingQr.id ? (data as StoreQrCode) : item)),
        );
      } else {
        const { data, error: insertError } = await supabase
          .from("store_qr_codes")
          .insert(payload)
          .select("*")
          .single();

        if (insertError) throw insertError;
        setQrCodes((current) => [data as StoreQrCode, ...current]);
      }

      setQrModalOpen(false);
    } catch (saveError) {
      console.error("Unable to save QR code:", saveError);
      setError(saveError instanceof Error ? saveError.message : "Unable to save QR code.");
    } finally {
      setSavingQr(false);
    }
  };

  const toggleQrActive = async (qr: StoreQrCode) => {
    const { data, error: updateError } = await supabase
      .from("store_qr_codes")
      .update({ is_active: !qr.is_active })
      .eq("id", qr.id)
      .select("*")
      .single();

    if (updateError) {
      setError(updateError.message);
      return;
    }
    setQrCodes((current) =>
      current.map((item) => (item.id === qr.id ? (data as StoreQrCode) : item)),
    );
  };

  const deleteQrCode = async (qr: StoreQrCode) => {
    if (!window.confirm(`Delete "${qr.name}"? Printed copies of this QR will stop working.`)) return;
    const { error: deleteError } = await supabase
      .from("store_qr_codes")
      .delete()
      .eq("id", qr.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setQrCodes((current) => current.filter((item) => item.id !== qr.id));
  };

  const ensureQrSvg = async (qr: StoreQrCode) => {
    if (qrPreviewSvg[qr.id]) return qrPreviewSvg[qr.id];
    const QRCode = await import("qrcode");
    const svg = await QRCode.toString(publicQrUrl(qr.slug), {
      type: "svg",
      width: 360,
      margin: 2,
      color: {
        dark: qr.foreground_color || "#000000",
        light: qr.background_color || "#FFFFFF",
      },
    });
    setQrPreviewSvg((current) => ({ ...current, [qr.id]: svg }));
    return svg;
  };

  const downloadQr = async (qr: StoreQrCode) => {
    try {
      const QRCode = await import("qrcode");
      const dataUrl = await QRCode.toDataURL(publicQrUrl(qr.slug), {
        width: 1200,
        margin: 3,
        errorCorrectionLevel: "H",
        color: {
          dark: qr.foreground_color || "#000000",
          light: qr.background_color || "#FFFFFF",
        },
      });
      const anchor = document.createElement("a");
      anchor.href = dataUrl;
      anchor.download = `${qr.slug}-qr.png`;
      anchor.click();
    } catch (downloadError) {
      console.error(downloadError);
      setError("Unable to generate the QR image.");
    }
  };

  useEffect(() => {
    if (tab !== "qr") return;
    qrCodes.forEach((qr) => {
      void ensureQrSvg(qr);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, qrCodes]);

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-stone-200 bg-white shadow-sm">
            <Loader2 className="h-6 w-6 animate-spin text-stone-700" />
          </div>

          <div className="text-center">
            <p className="font-semibold text-stone-900">Loading your store</p>
            <p className="mt-1 text-sm text-stone-500">
              Connecting to your organisation…
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!organisation) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-[28px] border border-stone-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50">
            <AlertCircle className="h-6 w-6 text-red-600" />
          </div>

          <h1 className="mt-5 text-xl font-semibold text-stone-900">
            We couldn't open this store
          </h1>

          <p className="mt-2 text-sm leading-6 text-stone-500">
            {error ?? "No active organisation could be found for this account."}
          </p>

          <button
            type="button"
            onClick={() => void loadStore()}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-stone-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-stone-800"
          >
            <RefreshCw className="h-4 w-4" />
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <div className="mx-auto w-full max-w-[1600px] px-5 py-7 md:px-8 lg:px-10">
        {/* ORBI. Commerce — redesigned overview and primary actions */}
        <header className="relative isolate overflow-hidden rounded-[30px] bg-[#0F3D32] px-6 py-7 text-[#F7EFE6] shadow-[0_22px_60px_-30px_rgba(15,61,50,0.6)] md:px-9 md:py-9">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-48 h-[420px] w-[420px] rounded-full border border-white/15" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-32 h-[320px] w-[320px] rounded-full border border-white/10" />
          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D4E2D9]">
                <ShoppingBag className="h-4 w-4" /> ORBI. / Commerce
              </div>
              <h1 className="font-serif text-4xl tracking-tight md:text-5xl">Your store, in control.</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[#DCE8E0]">
                Products, orders, recurring revenue and your storefront — everything in one place for {organisation.name}.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-[#F7EFE6]">
                <span className={`h-2 w-2 rounded-full ${organisation.store_enabled === false ? "bg-amber-300" : "bg-emerald-300"}`} />
                {organisation.store_enabled === false ? "Store disabled" : "Store workspace connected"}
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={() => void loadStore(true)} disabled={refreshing} className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-50">
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
              </button>
              <button type="button" onClick={openNewProduct} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F7EFE6] px-5 text-sm font-semibold text-[#0F3D32] shadow-sm transition hover:bg-white">
                <Plus className="h-4 w-4" /> Add product
              </button>
            </div>
          </div>
        </header>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <button type="button" onClick={() => setTab("orders")} className="group flex items-center justify-between rounded-2xl border border-[#E6E9E4] bg-white px-4 py-4 text-left shadow-sm transition hover:border-[#A8BDA8] hover:shadow-md">
            <span className="flex items-center gap-2.5 text-sm font-semibold text-[#263A32]"><ShoppingBag className="h-4 w-4 text-[#0F3D32]" /> Orders</span><ChevronRight className="h-4 w-4 text-[#7D9285] transition group-hover:translate-x-1" />
          </button>
          <button type="button" onClick={() => setTab("subscriptions")} className="group flex items-center justify-between rounded-2xl border border-[#E6E9E4] bg-white px-4 py-4 text-left shadow-sm transition hover:border-[#A8BDA8] hover:shadow-md">
            <span className="flex items-center gap-2.5 text-sm font-semibold text-[#263A32]"><CreditCard className="h-4 w-4 text-[#0F3D32]" /> Subscriptions</span><ChevronRight className="h-4 w-4 text-[#7D9285] transition group-hover:translate-x-1" />
          </button>
          <button type="button" onClick={() => setTab("discounts")} className="group flex items-center justify-between rounded-2xl border border-[#E6E9E4] bg-white px-4 py-4 text-left shadow-sm transition hover:border-[#A8BDA8] hover:shadow-md">
            <span className="flex items-center gap-2.5 text-sm font-semibold text-[#263A32]"><Tag className="h-4 w-4 text-[#0F3D32]" /> Discounts</span><ChevronRight className="h-4 w-4 text-[#7D9285] transition group-hover:translate-x-1" />
          </button>
          <button type="button" onClick={() => setTab("settings")} className="group flex items-center justify-between rounded-2xl border border-[#E6E9E4] bg-white px-4 py-4 text-left shadow-sm transition hover:border-[#A8BDA8] hover:shadow-md">
            <span className="flex items-center gap-2.5 text-sm font-semibold text-[#263A32]"><Settings2 className="h-4 w-4 text-[#0F3D32]" /> Storefront</span><ChevronRight className="h-4 w-4 text-[#7D9285] transition group-hover:translate-x-1" />
          </button>
        </div>

        {error && (
          <div className="mt-5 flex items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>

            <button type="button" onClick={() => setError(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {organisation.store_enabled === false && (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
            <p className="text-sm font-semibold text-amber-900">
              Store module disabled
            </p>
            <p className="mt-1 text-sm text-amber-700">
              This organisation currently has store_enabled set to false.
            </p>
          </div>
        )}

        <div className="mt-7 mb-3 flex items-end justify-between gap-4">
          <div><p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#73877C]">At a glance</p><h2 className="mt-1 font-serif text-2xl text-[#173D31]">Commerce performance</h2></div>
          <span className="hidden text-xs text-[#73877C] sm:block">Live organisation data</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            icon={BadgePoundSterling}
            label="Paid order revenue"
            value={formatMoney(metrics.revenue)}
            detail={`${metrics.paidOrders} paid orders · all-time loaded`}
          />
          <MetricCard
            icon={Package}
            label="Active products"
            value={String(metrics.activeProducts)}
            detail={`${products.length} total`}
          />


          <MetricCard
            icon={CreditCard}
            label="Active subscriptions"
            value={String(metrics.activeSubscriptions)}
            detail={`${subscriptions.length} total`}
          />

          <MetricCard
            icon={BadgePoundSterling}
            label="Monthly subscription value"
            value={formatMoney(metrics.monthlySubscriptionValue)}
            detail="Approx. monthly recurring"
          />
        </div>

        <div className="mt-7 overflow-x-auto">
          <div className="inline-flex min-w-max gap-1 rounded-2xl border border-[#E1E9E2] bg-white p-1.5 shadow-sm">
            <TabButton active={tab === "overview"} onClick={() => setTab("overview")}>
              Overview
            </TabButton>

            <TabButton active={tab === "products"} onClick={() => setTab("products")}>
              Products <CountBadge>{products.length}</CountBadge>
            </TabButton>

            <TabButton active={tab === "orders"} onClick={() => setTab("orders")}>
              Orders <CountBadge>{orders.length}</CountBadge>
            </TabButton>

            <TabButton
              active={tab === "subscriptions"}
              onClick={() => setTab("subscriptions")}
            >
              Subscriptions <CountBadge>{subscriptions.length}</CountBadge>
            </TabButton>

            <TabButton
              active={tab === "discounts"}
              onClick={() => setTab("discounts")}
            >
              Discounts <CountBadge>{discounts.length}</CountBadge>
            </TabButton>

            <TabButton active={tab === "qr"} onClick={() => setTab("qr")}>
              <span className="inline-flex items-center gap-2">
                <QrCode className="h-4 w-4" />
                QR Codes <CountBadge>{qrCodes.length}</CountBadge>
              </span>
            </TabButton>

            <TabButton
              active={tab === "settings"}
              onClick={() => setTab("settings")}
            >
              <span className="inline-flex items-center gap-2">
                <Settings2 className="h-4 w-4" />
                Storefront
              </span>
            </TabButton>
          </div>
        </div>

        {(tab === "overview" || tab === "products") && runClubProducts.length > 0 && (
          <section className="mt-6 overflow-hidden rounded-[24px] bg-stone-950 p-6 text-white shadow-sm">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-yellow-300">MTC × Rooted CIC</p>
                <h2 className="mt-2 text-2xl font-bold">MTC Run Club</h2>
                <p className="mt-2 text-sm text-stone-300">Sundays, 9am · Meet at MTC, Lossiemouth</p>
                <p className="mt-1 text-sm text-stone-300">Run or walk. Finish at The Den for coffee and a catch-up.</p>
                <p className="mt-3 text-xs text-stone-400">Included for MTC members. These passes are for non-members. Café purchases are separate.</p>
              </div>
              <button type="button" onClick={() => { setTab("products"); setProductFilter("run_club"); setSearch(""); }} className="rounded-xl bg-yellow-300 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-yellow-200">View Run Club products</button>
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {runClubProducts.map((product) => (
                <button key={product.id} type="button" onClick={() => openEditProduct(product)} className="rounded-2xl border border-white/15 bg-white/5 p-4 text-left transition hover:bg-white/10">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold">{product.name}</h3>
                    <span className="text-xl font-bold text-yellow-300">{formatMoney(product.price)}</span>
                  </div>
                  <p className="mt-2 text-xs text-stone-300">{product.slug === "mtc-run-club-8-week-block" ? "8-week block" : "Single session"} · One-off payment</p>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span>{product.is_active === false || product.status?.toLowerCase() === "archived" ? "Inactive" : "Active"}</span>
                    <span className="inline-flex items-center gap-1">Edit product <ChevronRight className="h-3.5 w-3.5" /></span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {tab === "overview" && (
          <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
            <section className="rounded-[24px] border border-[#E1E9E2] bg-white shadow-[0_8px_30px_-22px_rgba(15,61,50,0.4)]">
              <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
                <div>
                  <h2 className="font-semibold text-stone-950">Products</h2>
                  <p className="mt-1 text-sm text-stone-500">
                    Latest products in {organisation.name}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setTab("products")}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-stone-600 transition hover:text-stone-950"
                >
                  View all
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="divide-y divide-stone-100">
                {products.slice(0, 6).map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    onEdit={() => openEditProduct(product)}
                  />
                ))}

                {products.length === 0 && (
                  <EmptyState
                    icon={Package}
                    title="No products yet"
                    description="Add your first product to start building your store."
                    action={
                      <button
                        type="button"
                        onClick={openNewProduct}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-stone-950 px-4 py-2.5 text-sm font-semibold text-white"
                      >
                        <Plus className="h-4 w-4" />
                        Add product
                      </button>
                    }
                  />
                )}
              </div>
            </section>

            <div className="space-y-6">
              <section className="rounded-[24px] border border-stone-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-stone-950">Store health</h2>
                    <p className="mt-1 text-sm text-stone-500">Database status</p>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf2e8]">
                    <Check className="h-5 w-5 text-[#617451]" />
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  <HealthRow label="Organisation" value="Connected" good />
                  <HealthRow
                    label="Products"
                    value={`${products.length}`}
                    good={products.length > 0}
                  />
                  <HealthRow label="Orders" value={`${orders.length}`} good />
                  <HealthRow
                    label="Subscriptions"
                    value={`${subscriptions.length}`}
                    good
                  />
                  <HealthRow
                    label="Discounts"
                    value={`${discounts.length}`}
                    good
                  />
                </div>
              </section>

              <section className="rounded-[24px] bg-[#0F3D32] p-6 text-white shadow-sm">
                <ShoppingBag className="h-6 w-6" />

                <h2 className="mt-5 text-xl font-semibold">{organisation.name}</h2>

                <p className="mt-2 text-sm leading-6 text-stone-400">
                  Your commerce workspace is connected to this organisation. Manage products, orders, payments and your storefront together.
                </p>

                <div className="mt-5 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500">
                    Organisation ID
                  </p>
                  <p className="mt-1 break-all font-mono text-xs text-stone-300">
                    {organisation.id}
                  </p>
                </div>
              </section>
            </div>
          </div>
        )}

        {tab === "products" && (
          <section className="mt-6 overflow-hidden rounded-[24px] border border-[#E1E9E2] bg-white shadow-[0_8px_30px_-22px_rgba(15,61,50,0.4)]">
            <SectionHeader
              title="Products"
              description="Manage products available through your store."
            >
              <SearchBox
                value={search}
                onChange={setSearch}
                placeholder="Search products..."
              />
              <button
                type="button"
                onClick={() => void generateMissingDescriptions()}
                disabled={aiBulkBusy || aiSelected.length === 0}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#cbd8bf] bg-[#edf2e8] px-4 text-xs font-bold text-[#526744] disabled:opacity-40"
              >
                {aiBulkBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                AI bulk ({aiSelected.length})
              </button>

              <button
                type="button"
                onClick={openNewProduct}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-stone-950 px-4 text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                Add product
              </button>
            </SectionHeader>

            {runClubProducts.length > 0 && (
              <div className="flex gap-2 border-b border-stone-100 px-6 py-3">
                <button type="button" aria-pressed={productFilter === "all"} onClick={() => setProductFilter("all")} className={`rounded-lg px-3 py-2 text-xs font-semibold ${productFilter === "all" ? "bg-stone-950 text-white" : "bg-stone-100 text-stone-600"}`}>All products</button>
                <button type="button" aria-pressed={productFilter === "run_club"} onClick={() => setProductFilter("run_club")} className={`rounded-lg px-3 py-2 text-xs font-semibold ${productFilter === "run_club" ? "bg-stone-950 text-white" : "bg-stone-100 text-stone-600"}`}>Run Club ({runClubProducts.length})</button>
              </div>
            )}

            {aiBulkProgress && (
              <p className="border-b border-stone-100 px-6 py-3 text-xs text-stone-600" role="status">{aiBulkProgress}</p>
            )}
            {filteredProducts.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px]">
                  <thead className="border-b border-stone-100 bg-stone-50/80">
                    <tr className="text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">
                      <th className="pl-6 py-4">
                        <input type="checkbox" aria-label="Select visible products" checked={filteredProducts.length > 0 && filteredProducts.every((p) => aiSelected.includes(p.id))} onChange={(e) => setAiSelected(e.target.checked ? filteredProducts.map((p) => p.id) : [])} />
                      </th>
                      <th className="px-6 py-4">Product</th>
                      <th className="px-4 py-4">Category</th>
                      <th className="px-4 py-4">Price</th>
                      <th className="px-4 py-4">Stock</th>
                      <th className="px-4 py-4">Status</th>
                      <th className="px-4 py-4">Type</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-stone-100">
                    {filteredProducts.map((product) => (
                      <tr
                        key={product.id}
                        className="transition hover:bg-stone-50/60"
                      >
                        <td className="pl-6 py-4"><input type="checkbox" aria-label={`Select ${product.name}`} checked={aiSelected.includes(product.id)} onChange={(e) => setAiSelected((current) => e.target.checked ? [...new Set([...current, product.id])] : current.filter((id) => id !== product.id))} /></td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <ProductImage product={product} />

                            <div>
                              <p className="font-semibold text-stone-900">
                                {product.name}
                              </p>
                              <p className="mt-0.5 text-xs text-stone-400">
                                {product.sku || product.slug || "No SKU"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-sm text-stone-600">
                          {product.category || "—"}
                        </td>

                        <td className="px-4 py-4 text-sm font-semibold text-stone-900">
                          {formatMoney(product.price)}
                        </td>

                        <td className="px-4 py-4 text-sm text-stone-600">
                          {product.track_inventory === false
                            ? "Not tracked"
                            : product.inventory_quantity ?? product.stock ?? 0}
                        </td>

                        <td className="px-4 py-4">
                          <StatusBadge
                            status={
                              product.is_active === false
                                ? "draft"
                                : product.status || "active"
                            }
                          />
                        </td>

                        <td className="px-4 py-4 text-sm capitalize text-stone-600">
                          {(product.selling_model || "physical").replaceAll(
                            "_",
                            " ",
                          )}
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex justify-end gap-2">
                            {(product.purchase_access === "contact_only" ||
                              product.purchase_access === "private") && (
                              <button
                                type="button"
                                onClick={() => void generatePrivatePurchaseLink(product)}
                                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                              >
                                Generate private link
                              </button>
                            )}

                            {(product.purchase_access === "contact_only" ||
                              product.purchase_access === "private") && (
                              <button
                                type="button"
                                onClick={() => void managePrivateInvitations(product)}
                                className="rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                              >
                                Manage invitations
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => openEditProduct(product)}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition hover:bg-stone-50 hover:text-stone-950"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => void deleteProduct(product)}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 text-red-500 transition hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={Package}
                title="No products found"
                description={
                  search
                    ? "Nothing matched your search."
                    : "Add your first product to get started."
                }
              />
            )}
          </section>
        )}

        {tab === "orders" && (
          <section className="mt-6 overflow-hidden rounded-[24px] border border-[#E1E9E2] bg-white shadow-[0_8px_30px_-22px_rgba(15,61,50,0.4)]">
            <SectionHeader
              title="Orders"
              description="Orders placed through this organisation's store."
            >
              <SearchBox
                value={search}
                onChange={setSearch}
                placeholder="Search orders..."
              />
            </SectionHeader>

            {filteredOrders.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px]">
                  <thead className="border-b border-stone-100 bg-stone-50/80">
                    <tr className="text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">
                      <th className="px-6 py-4">Order</th>
                      <th className="px-4 py-4">Customer</th>
                      <th className="px-4 py-4">Items purchased</th>
                      <th className="px-4 py-4">Total</th>
                      <th className="px-4 py-4">Payment</th>
                      <th className="px-4 py-4">Fulfilment</th>
                      <th className="px-6 py-4">Date</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-stone-100">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-stone-50/60">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-stone-900">
                            {order.order_number || order.id.slice(0, 8)}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <p className="text-sm font-medium text-stone-800">
                            {order.customer_name || "Customer"}
                          </p>
                          <p className="mt-0.5 text-xs text-stone-400">
                            {order.customer_email || "—"}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          {(orderItemLabels.get(order.id) ?? []).length ? (
                            <div className="space-y-1">
                              {orderItemLabels.get(order.id)!.map((label, index) => (
                                <p key={`${order.id}-item-${index}`} className="text-sm font-medium text-stone-800">
                                  {label}
                                </p>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-stone-400">Item details unavailable</span>
                          )}
                        </td>
                        <td className="px-4 py-4 font-semibold text-stone-900">
                          {formatMoney(order.total, order.currency || "GBP")}
                        </td>

                        <td className="px-4 py-4">
                          <StatusBadge status={order.payment_status || "pending"} />
                        </td>

                        <td className="px-4 py-4">
                          <StatusBadge
                            status={order.fulfilment_status || "unfulfilled"}
                          />
                        </td>

                        <td className="px-6 py-4 text-sm text-stone-500">
                          {formatDateTime(order.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={ShoppingBag}
                title="No orders yet"
                description="Orders will appear here when customers purchase through your store."
              />
            )}
          </section>
        )}

        {tab === "subscriptions" && (
          <section className="mt-6 overflow-hidden rounded-[24px] border border-[#E1E9E2] bg-white shadow-[0_8px_30px_-22px_rgba(15,61,50,0.4)]">
            <SectionHeader
              title="Subscriptions"
              description="Recurring memberships and subscriptions attached to this store."
            >
              <SearchBox
                value={search}
                onChange={setSearch}
                placeholder="Search subscriptions..."
              />
            </SectionHeader>

            {filteredSubscriptions.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px]">
                  <thead className="border-b border-stone-100 bg-stone-50/80">
                    <tr className="text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">
                      <th className="px-6 py-4">Customer</th>
                      <th className="px-4 py-4">Membership / product</th>
                      <th className="px-4 py-4">Amount</th>
                      <th className="px-4 py-4">Interval</th>
                      <th className="px-4 py-4">Status</th>
                      <th className="px-4 py-4">Started</th>
                      <th className="px-6 py-4">Subscription ID</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-stone-100">
                    {filteredSubscriptions.map((subscription) => (
                      <tr
                        key={subscription.id}
                        className="hover:bg-stone-50/60"
                      >
                        <td className="px-6 py-4">
                          <p className="font-semibold text-stone-900">
                            {subscription.customer_name || "Customer"}
                          </p>
                          <p className="mt-0.5 text-xs text-stone-400">
                            {subscription.customer_email || "—"}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <p className="max-w-[300px] text-sm font-medium text-stone-800">
                            {subscriptionProductLabels.get(subscription.id) || "Product details unavailable"}
                          </p>
                        </td>

                        <td className="px-4 py-4 font-semibold text-stone-900">
                          {formatPence(
                            subscription.unit_amount_pence,
                            subscription.currency || "GBP",
                          )}
                        </td>

                        <td className="px-4 py-4 text-sm capitalize text-stone-600">
                          {subscription.billing_interval || "—"}
                        </td>

                        <td className="px-4 py-4">
                          <StatusBadge
                            status={subscription.status || "unknown"}
                          />
                        </td>

                        <td className="px-4 py-4 text-sm text-stone-500">
                          {formatDate(
                            subscription.current_period_start ||
                              subscription.created_at,
                          )}
                        </td>

                        <td className="px-6 py-4">
                          <p className="max-w-[260px] truncate font-mono text-xs text-stone-500">
                            {subscription.stripe_subscription_id || "—"}
                          </p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={CreditCard}
                title="No subscriptions"
                description="Active store subscriptions and memberships will appear here."
              />
            )}
          </section>
        )}

        {tab === "discounts" && (
          <section className="mt-6 overflow-hidden rounded-[24px] border border-[#E1E9E2] bg-white shadow-[0_8px_30px_-22px_rgba(15,61,50,0.4)]">
            <SectionHeader
              title="Discounts"
              description="Create, edit and manage discount codes without leaving Store."
            >
              <button type="button" onClick={openNewDiscount} className="inline-flex h-10 items-center gap-2 rounded-xl bg-stone-950 px-4 text-sm font-semibold text-white hover:bg-stone-800">
                <Plus className="h-4 w-4" /> Create discount
              </button>
            </SectionHeader>

            {discounts.length > 0 ? (
              <div className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-3">
                {discounts.map((discount) => (
                  <div key={discount.id} className="rounded-2xl border border-stone-200 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf2e8]"><Tag className="h-5 w-5 text-[#617451]" /></div>
                      <StatusBadge status={discount.is_active === false ? "inactive" : "active"} />
                    </div>
                    <p className="mt-5 font-mono text-lg font-bold text-stone-950">{discount.code}</p>
                    <p className="mt-2 text-sm text-stone-500">{discount.discount_type === "percentage" ? `${toNumber(discount.value)}% off` : `${formatMoney(discount.value)} off`}</p>
                    <p className="mt-1 text-xs font-medium text-[#0F3D32]">{discount.duration === "forever" ? "Every billing cycle (forever)" : discount.duration === "repeating" ? `First ${discount.duration_in_months ?? "?"} month(s)` : "First payment only"}</p>
                    {discount.minimum_order_amount ? <p className="mt-1 text-xs text-stone-400">Minimum spend {formatMoney(discount.minimum_order_amount)}</p> : null}
                    <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4 text-xs text-stone-400">
                      <span>Used {discount.times_used ?? 0}{discount.usage_limit ? ` / ${discount.usage_limit}` : ""}</span>
                      <span>{discount.expires_at ? `Ends ${formatDate(discount.expires_at)}` : "No expiry"}</span>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <button type="button" onClick={() => openEditDiscount(discount)} className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"><Edit3 className="h-3.5 w-3.5" /> Edit</button>
                      <button type="button" onClick={() => void toggleDiscountActive(discount)} className="inline-flex h-9 items-center justify-center rounded-xl border border-stone-200 px-3 text-stone-600 hover:bg-stone-50" title={discount.is_active === false ? "Activate" : "Pause"}>{discount.is_active === false ? <Power className="h-4 w-4" /> : <PowerOff className="h-4 w-4" />}</button>
                      <button type="button" onClick={() => void deleteDiscount(discount)} className="inline-flex h-9 items-center justify-center rounded-xl border border-red-100 px-3 text-red-600 hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6">
                <EmptyState icon={Tag} title="No discount codes" description="Create your first percentage or fixed-value discount code here." />
                <div className="flex justify-center pb-4"><button type="button" onClick={openNewDiscount} className="inline-flex h-10 items-center gap-2 rounded-xl bg-stone-950 px-4 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> Create discount</button></div>
              </div>
            )}
          </section>
        )}

        {tab === "qr" && (
          <div className="mt-6 space-y-6">
            <section className="overflow-hidden rounded-[24px] border border-[#E1E9E2] bg-white shadow-[0_8px_30px_-22px_rgba(15,61,50,0.4)]">
              <SectionHeader
                title="QR Codes"
                description="Create permanent, trackable QR links for your shop, products, memberships and in-person sales."
              >
                <button
                  type="button"
                  onClick={openNewQr}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-stone-950 px-4 text-sm font-semibold text-white hover:bg-stone-800"
                >
                  <Plus className="h-4 w-4" />
                  Create QR code
                </button>
              </SectionHeader>

              {qrCodes.length ? (
                <div className="grid gap-5 p-6 lg:grid-cols-2 2xl:grid-cols-3">
                  {qrCodes.map((qr) => (
                    <article key={qr.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                      <div className="grid grid-cols-[132px_1fr] gap-5 p-5">
                        <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-stone-200 bg-white p-2">
                          {qrPreviewSvg[qr.id] ? (
                            <div
                              className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
                              dangerouslySetInnerHTML={{ __html: qrPreviewSvg[qr.id] }}
                            />
                          ) : (
                            <Loader2 className="h-5 w-5 animate-spin text-stone-300" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="truncate font-semibold text-stone-950">{qr.name}</h3>
                              <p className="mt-1 text-xs capitalize text-stone-400">
                                {qr.destination_type.replaceAll("_", " ")}
                              </p>
                            </div>
                            <StatusBadge status={qr.is_active ? "active" : "inactive"} />
                          </div>

                          <div className="mt-4 rounded-xl bg-stone-50 px-3 py-2">
                            <p className="truncate font-mono text-[11px] text-stone-500">
                              /q/{qr.slug}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center gap-4 text-xs text-stone-500">
                            <span><strong className="text-stone-900">{qr.scan_count ?? 0}</strong> scans</span>
                            <span>{qr.track_scans ? "Tracking on" : "Tracking off"}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 border-t border-stone-100 p-4">
                        <button
                          type="button"
                          onClick={() => void navigator.clipboard.writeText(publicQrUrl(qr.slug))}
                          className="inline-flex h-9 items-center gap-2 rounded-xl border border-stone-200 px-3 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                        >
                          <Copy className="h-3.5 w-3.5" /> Copy link
                        </button>
                        <button
                          type="button"
                          onClick={() => void downloadQr(qr)}
                          className="inline-flex h-9 items-center gap-2 rounded-xl border border-stone-200 px-3 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                        >
                          <Download className="h-3.5 w-3.5" /> Download PNG
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditQr(qr)}
                          className="inline-flex h-9 items-center gap-2 rounded-xl border border-stone-200 px-3 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleQrActive(qr)}
                          className="inline-flex h-9 items-center gap-2 rounded-xl border border-stone-200 px-3 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                        >
                          {qr.is_active ? <PowerOff className="h-3.5 w-3.5" /> : <Power className="h-3.5 w-3.5" />}
                          {qr.is_active ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteQrCode(qr)}
                          className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-xl border border-red-100 text-red-500 hover:bg-red-50"
                          aria-label={`Delete ${qr.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={QrCode}
                  title="No QR codes yet"
                  description="Create a permanent QR for memberships, a product range, drinks, events or any other store destination."
                  action={
                    <button
                      type="button"
                      onClick={openNewQr}
                      className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-stone-950 px-4 text-sm font-semibold text-white"
                    >
                      <Plus className="h-4 w-4" /> Create your first QR
                    </button>
                  }
                />
              )}
            </section>
          </div>
        )}

        {tab === "settings" && storeSettings && (
          <div className="mt-6 space-y-6">
            <section className="rounded-[24px] border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900"><CreditCard className="h-5 w-5" /> Stripe Connect</h2>
                  <p className="mt-1 text-sm text-stone-500">Connect your organisation’s Stripe account to accept payments and receive payouts.</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stripeConnect?.charges_enabled && stripeConnect?.payouts_enabled ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                  {stripeConnectLoading ? "Checking…" : stripeConnect?.charges_enabled && stripeConnect?.payouts_enabled ? "Ready to take payments" : stripeConnect?.connected ? "Setup incomplete" : "Not connected"}
                </span>
              </div>
              {stripeConnectError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{stripeConnectError}</p>}
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" disabled={stripeConnectBusy || stripeConnectLoading} onClick={() => void openStripeConnect("onboard")} className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-700 disabled:opacity-50">
                  {stripeConnectBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  {!stripeConnect?.connected ? "Connect with Stripe" : stripeConnect.charges_enabled && stripeConnect.payouts_enabled ? "Manage Stripe setup" : "Complete Stripe setup"}
                </button>
                {stripeConnect?.connected && <button type="button" disabled={stripeConnectBusy} onClick={() => void openStripeConnect("dashboard")} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-50">Open Stripe Dashboard <ExternalLink className="h-4 w-4" /></button>}
                <button type="button" disabled={stripeConnectLoading} onClick={() => void refreshStripeConnect()} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${stripeConnectLoading ? "animate-spin" : ""}`} /> Refresh status</button>
              </div>
              {stripeConnectNotice && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{stripeConnectNotice}</p>}
              {stripeConnect?.connected && (
                <div className="mt-5 rounded-2xl border border-stone-200 bg-stone-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Connected Stripe account</p>
                  <p className="mt-1 break-all font-mono text-sm text-stone-800">{stripeConnect.account_id || "Account ID unavailable"}</p>
                  <p className="mt-2 text-xs text-stone-500">Changing accounts may affect checkout, subscriptions, refunds and payouts. Existing payments stay with the original Stripe account.</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" disabled={stripeConnectBusy || stripeConnectLoading} onClick={() => { setStripeManageAction("switch"); setStripeConfirmText(""); }} className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 disabled:opacity-50">Connect a different account</button>
                    <button type="button" disabled={stripeConnectBusy || stripeConnectLoading} onClick={() => { setStripeManageAction("disconnect"); setStripeConfirmText(""); }} className="rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50">Disconnect Stripe</button>
                  </div>
                </div>
              )}
              {stripeManageAction === "switch" && (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                  <h3 className="font-semibold text-amber-950">Authorise a different existing Stripe account</h3>
                  <p className="mt-2 text-sm text-amber-900">Your current account stays connected until Stripe authorises the replacement. Historical orders are not changed. Only an organisation owner can approve this switch.</p>
                  <label className="mt-4 block text-xs font-semibold text-amber-950">Destination Stripe account ID</label>
                  <input value={stripeTargetAccountId} onChange={e => setStripeTargetAccountId(e.target.value)} placeholder="acct_..." className="mt-2 w-full max-w-md rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm" />
                  <label className="mt-4 block text-xs font-semibold text-amber-950">Type SWITCH to authorise a change to future payment routing</label>
                  <input value={stripeConfirmText} onChange={e => setStripeConfirmText(e.target.value)} placeholder="SWITCH" className="mt-2 w-full max-w-xs rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm" />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" disabled={stripeConnectBusy || stripeConfirmText !== "SWITCH" || !/^acct_[A-Za-z0-9]+$/.test(stripeTargetAccountId.trim())} onClick={() => void authoriseExistingStripe()} className="rounded-xl bg-amber-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{stripeConnectBusy ? "Opening Stripe…" : "Authorise existing Stripe account"}</button>
                    <button type="button" disabled={stripeConnectBusy} onClick={() => { setStripeManageAction(null); setStripeConfirmText(""); }} className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold">Cancel</button>
                  </div>
                </div>
              )}
              {stripeManageAction === "disconnect" && (
                <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-5">
                  <h3 className="font-semibold text-red-900">Disconnect Stripe account</h3>
                  <p className="mt-2 text-sm text-red-800">This is separate from switching accounts. Disconnection may be blocked when the account has payment history.</p>
                  <label className="mt-4 block text-xs font-semibold text-red-900">Type DISCONNECT to confirm</label>
                  <input value={stripeConfirmText} onChange={e => setStripeConfirmText(e.target.value)} placeholder="DISCONNECT" className="mt-2 w-full max-w-xs rounded-xl border border-red-200 bg-white px-3 py-2 text-sm" />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" disabled={stripeConnectBusy || stripeConfirmText !== "DISCONNECT"} onClick={() => void changeStripeConnection()} className="rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Confirm disconnect</button>
                    <button type="button" disabled={stripeConnectBusy} onClick={() => { setStripeManageAction(null); setStripeConfirmText(""); }} className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold">Cancel</button>
                  </div>
                </div>
              )}
              {stripeConnect?.connected && <p className="mt-3 text-xs text-stone-500">Payments: {stripeConnect.charges_enabled ? "Enabled" : "Pending"} · Payouts: {stripeConnect.payouts_enabled ? "Enabled" : "Pending"}</p>}
            </section>
            <section className="rounded-[24px] border border-[#E1E9E2] bg-white shadow-[0_8px_30px_-22px_rgba(15,61,50,0.4)]">
              <SectionHeader
                title="Storefront"
                description="Control how your public store looks and where customers shop."
              >
                {storeSettings.slug && storeSettings.storefront_mode !== "external" && (
                  <a
                    href={`/shop/${storeSettings.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                  >
                    Preview store
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </SectionHeader>

              <div className="grid gap-5 p-6 md:grid-cols-2">
                <Field label="Storefront mode">
                  <select
                    value={storeSettings.storefront_mode || "hosted"}
                    onChange={(event) =>
                      updateStoreSetting("storefront_mode", event.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="hosted">TOTS hosted storefront</option>
                    <option value="external">External storefront</option>
                  </select>
                </Field>

                <Field label="Store live">
                  <label className="flex h-11 items-center justify-between rounded-xl border border-stone-200 px-4">
                    <span className="text-sm text-stone-700">
                      {storeSettings.is_live ? "Live" : "Hidden"}
                    </span>
                    <input
                      type="checkbox"
                      checked={storeSettings.is_live === true}
                      onChange={(event) =>
                        updateStoreSetting("is_live", event.target.checked)
                      }
                      className="h-4 w-4"
                    />
                  </label>
                </Field>

                <Field label="Store name">
                  <input
                    value={storeSettings.store_name || ""}
                    onChange={(event) =>
                      updateStoreSetting("store_name", event.target.value)
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="Store slug">
                  <input
                    value={storeSettings.slug || ""}
                    onChange={(event) =>
                      updateStoreSetting("slug", slugify(event.target.value))
                    }
                    className={inputClass}
                    placeholder="moray-training-club"
                  />
                </Field>

                {storeSettings.storefront_mode === "external" && (
                  <Field label="External store URL" className="md:col-span-2">
                    <input
                      value={
                        storeSettings.external_store_url ||
                        storeSettings.external_storefront_url ||
                        ""
                      }
                      onChange={(event) =>
                        updateStoreSetting("external_store_url", event.target.value)
                      }
                      className={inputClass}
                      placeholder="https://..."
                    />
                  </Field>
                )}

                <Field label="Store description" className="md:col-span-2">
                  <textarea
                    value={storeSettings.store_description || ""}
                    onChange={(event) =>
                      updateStoreSetting("store_description", event.target.value)
                    }
                    rows={3}
                    className={`${inputClass} h-auto resize-none py-3`}
                  />
                </Field>
              </div>
            </section>

            <section className="rounded-[24px] border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="font-semibold text-stone-950">Brand assets</h2>
              <p className="mt-1 text-sm text-stone-500">
                Upload images directly. No image URLs are required.
              </p>

              <div className="mt-5 grid gap-4 lg:grid-cols-3">
                <StoreAssetUpload
                  label="Logo"
                  value={storeSettings.logo_url || ""}
                  uploading={uploadingAsset === "logo"}
                  onFile={(file) => void uploadStoreAsset("logo", file)}
                  onRemove={() => updateStoreSetting("logo_url", "")}
                />
                <StoreAssetUpload
                  label="Hero image"
                  value={storeSettings.hero_image_url || ""}
                  uploading={uploadingAsset === "hero"}
                  onFile={(file) => void uploadStoreAsset("hero", file)}
                  onRemove={() => updateStoreSetting("hero_image_url", "")}
                />
                <StoreAssetUpload
                  label="Favicon"
                  value={storeSettings.favicon_url || ""}
                  uploading={uploadingAsset === "favicon"}
                  onFile={(file) => void uploadStoreAsset("favicon", file)}
                  onRemove={() => updateStoreSetting("favicon_url", "")}
                />
              </div>
            </section>

            <section className="rounded-[24px] border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="font-semibold text-stone-950">Colours & typography</h2>
              <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                {([
                  ["Background", "background_colour", "#ffffff"],
                  ["Text", "text_colour", "#1c1917"],
                  ["Accent", "accent_colour", "#0F3D32"],
                  ["Button", "button_colour", "#1c1917"],
                  ["Button text", "button_text_colour", "#ffffff"],
                ] as const).map(([label, key, fallback]) => (
                  <Field key={key} label={label}>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={(storeSettings[key] as string) || fallback}
                        onChange={(event) => updateStoreSetting(key, event.target.value)}
                        className="h-11 w-14 rounded-xl border border-stone-200 bg-white p-1"
                      />
                      <input
                        value={(storeSettings[key] as string) || fallback}
                        onChange={(event) => updateStoreSetting(key, event.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </Field>
                ))}

                <Field label="Heading font">
                  <select
                    value={storeSettings.heading_font || "Inter"}
                    onChange={(event) =>
                      updateStoreSetting("heading_font", event.target.value)
                    }
                    className={inputClass}
                  >
                    <option>Inter</option>
                    <option>Poppins</option>
                    <option>Montserrat</option>
                    <option>Playfair Display</option>
                    <option>DM Sans</option>
                  </select>
                </Field>

                <Field label="Body font">
                  <select
                    value={storeSettings.body_font || "Inter"}
                    onChange={(event) =>
                      updateStoreSetting("body_font", event.target.value)
                    }
                    className={inputClass}
                  >
                    <option>Inter</option>
                    <option>Poppins</option>
                    <option>Montserrat</option>
                    <option>DM Sans</option>
                  </select>
                </Field>
              </div>
            </section>

            <section className="rounded-[24px] border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="font-semibold text-stone-950">Layout & content</h2>
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                <Field label="Layout">
                  <select
                    value={storeSettings.layout_style ?? "minimal"}
                    onChange={(event) =>
                      updateStoreSetting("layout_style", event.target.value)
                    }
                    className={inputClass}
                  >
                    {storeSettings.layout_style != null &&
                      !isStoreLayout(storeSettings.layout_style) && (
                        <option value={storeSettings.layout_style} disabled>
                          Unsupported layout — choose another
                        </option>
                      )}
                    <option value="minimal">Minimal</option>
                    <option value="editorial">Editorial</option>
                    <option value="catalogue">Catalogue</option>
                    <option value="memberships">Memberships</option>
                    <option value="custom">Custom</option>
                  </select>
                </Field>

                <Field label="Card style">
                  <select
                    value={storeSettings.card_style || "rounded"}
                    onChange={(event) =>
                      updateStoreSetting("card_style", event.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="rounded">Rounded</option>
                    <option value="soft">Soft</option>
                    <option value="square">Square</option>
                  </select>
                </Field>

                <Field label="Border radius">
                  <input
                    type="number"
                    min="0"
                    max="48"
                    value={storeSettings.border_radius ?? 24}
                    onChange={(event) =>
                      updateStoreSetting("border_radius", Number(event.target.value))
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="Support email">
                  <input
                    type="email"
                    value={storeSettings.support_email || ""}
                    onChange={(event) =>
                      updateStoreSetting("support_email", event.target.value)
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="Hero title">
                  <input
                    value={storeSettings.hero_title || ""}
                    onChange={(event) =>
                      updateStoreSetting("hero_title", event.target.value)
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="Announcement">
                  <input
                    value={storeSettings.announcement || ""}
                    onChange={(event) =>
                      updateStoreSetting("announcement", event.target.value)
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="Hero text" className="md:col-span-2">
                  <textarea
                    value={storeSettings.hero_text || ""}
                    onChange={(event) =>
                      updateStoreSetting("hero_text", event.target.value)
                    }
                    rows={3}
                    className={`${inputClass} h-auto resize-none py-3`}
                  />
                </Field>

                <Field label="Shipping text">
                  <input
                    value={storeSettings.shipping_text || ""}
                    onChange={(event) =>
                      updateStoreSetting("shipping_text", event.target.value)
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="Footer text">
                  <input
                    value={storeSettings.footer_text || ""}
                    onChange={(event) =>
                      updateStoreSetting("footer_text", event.target.value)
                    }
                    className={inputClass}
                  />
                </Field>

                <div className="md:col-span-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {([
                    ["Search", "show_search"],
                    ["Categories", "show_categories"],
                    ["Stock", "show_stock"],
                    ["Prices", "show_prices"],
                  ] as const).map(([label, key]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between rounded-xl border border-stone-200 px-4 py-3 text-sm text-stone-700"
                    >
                      {label}
                      <input
                        type="checkbox"
                        checked={storeSettings[key] !== false}
                        onChange={(event) =>
                          updateStoreSetting(key, event.target.checked)
                        }
                        className="h-4 w-4"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </section>

            <section className="rounded-[24px] border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="font-semibold text-stone-950">Social & advanced</h2>
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                <Field label="Instagram">
                  <input
                    value={storeSettings.instagram_url || ""}
                    onChange={(event) =>
                      updateStoreSetting("instagram_url", event.target.value)
                    }
                    className={inputClass}
                    placeholder="https://instagram.com/..."
                  />
                </Field>
                <Field label="Facebook">
                  <input
                    value={storeSettings.facebook_url || ""}
                    onChange={(event) =>
                      updateStoreSetting("facebook_url", event.target.value)
                    }
                    className={inputClass}
                    placeholder="https://facebook.com/..."
                  />
                </Field>
                <Field label="TikTok">
                  <input
                    value={storeSettings.tiktok_url || ""}
                    onChange={(event) =>
                      updateStoreSetting("tiktok_url", event.target.value)
                    }
                    className={inputClass}
                    placeholder="https://tiktok.com/@..."
                  />
                </Field>
                <Field label="Custom CSS" className="md:col-span-2">
                  <textarea
                    value={storeSettings.custom_css || ""}
                    onChange={(event) =>
                      updateStoreSetting("custom_css", event.target.value)
                    }
                    rows={7}
                    className={`${inputClass} h-auto resize-y py-3 font-mono text-xs`}
                    placeholder=".store-theme { ... }"
                  />
                </Field>
              </div>

              <div className="mt-6 flex justify-end border-t border-stone-100 pt-5">
                <button
                  type="button"
                  onClick={() => void saveStoreSettings()}
                  disabled={savingSettings}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-stone-950 px-5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                >
                  {savingSettings ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  Save storefront settings
                </button>
              </div>
            </section>
          </div>
        )}

      </div>

      {discountModalOpen && (
        <div className="fixed inset-0 z-[145] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <form onSubmit={(event) => void saveDiscount(event)} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
              <div><h2 className="text-xl font-semibold text-stone-950">{editingDiscount ? "Edit discount" : "Create a discount"}</h2><p className="mt-1 text-sm text-stone-500">Set the code and offer. Everything else is optional.</p></div>
              <button type="button" onClick={() => setDiscountModalOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-stone-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-5 p-6 md:grid-cols-2">
              <Field label="Discount code" required><input className={`${inputClass} font-mono uppercase`} value={discountDraft.code} onChange={(e) => setDiscountDraft((d) => ({...d, code:e.target.value.toUpperCase().replace(/\s/g, "")}))} placeholder="WELCOME10" required /></Field>
              <Field label="Discount type"><select className={inputClass} value={discountDraft.discount_type} onChange={(e) => setDiscountDraft((d) => ({...d, discount_type:e.target.value as DiscountDraft["discount_type"]}))}><option value="percentage">Percentage off</option><option value="fixed">Fixed amount off</option></select></Field>
              <Field label={discountDraft.discount_type === "percentage" ? "Percentage off" : "Amount off"} required><div className="relative">{discountDraft.discount_type === "fixed" ? <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-stone-400">£</span> : null}<input type="number" min="0" max={discountDraft.discount_type === "percentage" ? 100 : undefined} step="0.01" className={`${inputClass} ${discountDraft.discount_type === "fixed" ? "pl-8" : "pr-8"}`} value={discountDraft.value} onChange={(e) => setDiscountDraft((d) => ({...d, value:e.target.value}))} required />{discountDraft.discount_type === "percentage" ? <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-stone-400">%</span> : null}</div></Field>
              <Field label="Minimum spend"><div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-stone-400">£</span><input type="number" min="0" step="0.01" className={`${inputClass} pl-8`} value={discountDraft.minimum_order_amount} onChange={(e) => setDiscountDraft((d) => ({...d, minimum_order_amount:e.target.value}))} placeholder="Optional" /></div></Field>
              {discountDraft.discount_type === "percentage" ? <Field label="Maximum discount"><div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-stone-400">£</span><input type="number" min="0" step="0.01" className={`${inputClass} pl-8`} value={discountDraft.maximum_discount_amount} onChange={(e) => setDiscountDraft((d) => ({...d, maximum_discount_amount:e.target.value}))} placeholder="Optional" /></div></Field> : null}
              <Field label="Subscription discount duration"><select className={inputClass} value={discountDraft.duration} onChange={(e) => setDiscountDraft((d) => ({...d, duration: e.target.value as DiscountDuration, duration_in_months: e.target.value === "repeating" ? d.duration_in_months : ""}))}><option value="once">Once — first payment only</option><option value="forever">Forever — every billing cycle</option><option value="repeating">Multiple months — limited duration</option></select></Field>
              {discountDraft.duration === "repeating" ? <Field label="Number of months"><input type="number" min="1" max="36" step="1" required className={inputClass} value={discountDraft.duration_in_months} onChange={(e) => setDiscountDraft((d) => ({...d, duration_in_months: e.target.value}))} placeholder="e.g. 3" /></Field> : null}
              <p className="text-xs text-stone-500 md:col-span-2">Duration applies to subscription invoices. One-off purchases receive the discount once. This does not change existing subscriptions.</p>
              <Field label="Usage limit"><input type="number" min="1" step="1" className={inputClass} value={discountDraft.usage_limit} onChange={(e) => setDiscountDraft((d) => ({...d, usage_limit:e.target.value}))} placeholder="Unlimited" /></Field>
              <Field label="Starts"><input type="datetime-local" className={inputClass} value={discountDraft.starts_at} onChange={(e) => setDiscountDraft((d) => ({...d, starts_at:e.target.value}))} /></Field>
              <Field label="Expires"><input type="datetime-local" className={inputClass} value={discountDraft.expires_at} onChange={(e) => setDiscountDraft((d) => ({...d, expires_at:e.target.value}))} /></Field>
              <div className="md:col-span-2"><ToggleCard label="Active discount" description="Customers can use this code while it is active and within its date limits." checked={discountDraft.is_active} onChange={(value) => setDiscountDraft((d) => ({...d, is_active:value}))} /></div>
            </div>
            <div className="flex justify-end gap-3 border-t border-stone-100 px-6 py-5"><button type="button" onClick={() => setDiscountModalOpen(false)} className="h-11 rounded-xl border border-stone-200 px-5 text-sm font-semibold text-stone-700 hover:bg-stone-50">Cancel</button><button type="submit" disabled={savingDiscount} className="inline-flex h-11 items-center gap-2 rounded-xl bg-stone-950 px-5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50">{savingDiscount ? <Loader2 className="h-4 w-4 animate-spin" /> : <Tag className="h-4 w-4" />}{editingDiscount ? "Save discount" : "Create discount"}</button></div>
          </form>
        </div>
      )}

      {qrModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <form
            onSubmit={(event) => void saveQrCode(event)}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-stone-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-semibold text-stone-950">
                  {editingQr ? "Edit QR code" : "Create QR code"}
                </h2>
                <p className="mt-1 text-sm text-stone-500">
                  The printed QR stays the same even when you change its destination.
                </p>
              </div>
              <button type="button" onClick={() => setQrModalOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-stone-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-5 p-6 md:grid-cols-2">
              <Field label="QR name" required>
                <input
                  className={inputClass}
                  value={qrDraft.name}
                  onChange={(event) =>
                    setQrDraft((current) => ({
                      ...current,
                      name: event.target.value,
                      slug: editingQr ? current.slug : normaliseQrSlug(event.target.value),
                    }))
                  }
                  placeholder="Buy a Drink"
                  required
                />
              </Field>

              <Field label="Permanent slug" required>
                <input
                  className={inputClass}
                  value={qrDraft.slug}
                  onChange={(event) => setQrDraft((current) => ({ ...current, slug: normaliseQrSlug(event.target.value) }))}
                  placeholder="mtc-drinks"
                  required
                />
                <span className="mt-2 block text-xs text-stone-400">/q/{qrDraft.slug || "your-code"}</span>
              </Field>

              <Field label="Destination type">
                <select
                  className={inputClass}
                  value={qrDraft.destination_type}
                  onChange={(event) =>
                    setQrDraft((current) => ({
                      ...current,
                      destination_type: event.target.value as StoreQrCode["destination_type"],
                    }))
                  }
                >
                  <option value="storefront">Storefront</option>
                  <option value="category">Category</option>
                  <option value="product">Product</option>
                  <option value="membership">Memberships</option>
                  <option value="drinks">Drinks / self-service</option>
                  <option value="rooted">Rooted</option>
                  <option value="custom">Custom URL</option>
                </select>
              </Field>

              <Field label="Destination URL" required>
                <div className="relative">
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-300" />
                  <input
                    className={`${inputClass} pl-10`}
                    value={qrDraft.destination_url}
                    onChange={(event) => setQrDraft((current) => ({ ...current, destination_url: event.target.value }))}
                    placeholder="/shop/your-store or https://..."
                    required
                  />
                </div>
              </Field>

              <Field label="Description" className="md:col-span-2">
                <textarea
                  className={`${inputClass} h-auto min-h-24 resize-y py-3`}
                  value={qrDraft.description}
                  onChange={(event) => setQrDraft((current) => ({ ...current, description: event.target.value }))}
                  placeholder="Optional internal note about where this QR will be displayed."
                />
              </Field>

              <div className="md:col-span-2">
                <ToggleCard
                  label="Track scans"
                  description="Count how many times this QR is scanned. No raw IP address is stored."
                  checked={qrDraft.track_scans}
                  onChange={(value) => setQrDraft((current) => ({ ...current, track_scans: value }))}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-stone-100 px-6 py-5">
              <button type="button" onClick={() => setQrModalOpen(false)} className="h-11 rounded-xl border border-stone-200 px-5 text-sm font-semibold text-stone-700 hover:bg-stone-50">
                Cancel
              </button>
              <button type="submit" disabled={savingQr} className="inline-flex h-11 items-center gap-2 rounded-xl bg-stone-950 px-5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50">
                {savingQr ? <Loader2 className="h-4 w-4 animate-spin" /> : <QrCode className="h-4 w-4" />}
                {editingQr ? "Save QR code" : "Create QR code"}
              </button>
            </div>
          </form>
        </div>
      )}


      {aiOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-stone-950/60 p-3 backdrop-blur-sm sm:p-5">
          <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] bg-[#faf9f6] shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-stone-200 bg-white px-5 py-5 sm:px-7">
              <div>
                <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#7b9568]"><Sparkles className="h-4 w-4" /> Clarity AI · Store</p>
                <h2 className="mt-1 text-2xl font-semibold text-stone-900">AI Product Assistant</h2>
                <p className="mt-1 text-xs text-stone-500">Generate product copy, SEO, image alt text and marketing captions. Nothing is published automatically.</p>
              </div>
              <button type="button" onClick={() => setAiOpen(false)} className="rounded-xl p-2 hover:bg-stone-100" aria-label="Close AI assistant"><X className="h-5 w-5" /></button>
            </div>
            <div className="overflow-y-auto p-5 sm:p-7">
              <div className="rounded-2xl border border-[#dfe9d8] bg-[#f4f7f1] p-4">
                <div className="flex items-start gap-3">
                  <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#617451]" />
                  <div>
                    <p className="text-sm font-semibold text-stone-900">Clarity already knows your business</p>
                    <p className="mt-1 text-xs leading-5 text-stone-600">It automatically uses your organisation, storefront and existing product copy to match the tone and language already used across ORBI.. You only need to tell it facts that are unique to this product.</p>
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <Field label="Anything Clarity should know? (optional)"><textarea className={`${inputClass} h-auto min-h-20 py-3`} value={aiFacts} onChange={(e) => setAiFacts(e.target.value)} placeholder="e.g. Handmade in Scotland, available in 3 sizes, collection only..." /></Field>
              </div>
              <button type="button" disabled={aiBusy || !draft.name.trim()} onClick={() => void generateAi()} className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-stone-900 px-5 text-sm font-bold text-white disabled:opacity-40">
                {aiBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <WandSparkles className="h-4 w-4" />}
                {aiBusy ? "Generating..." : aiCopy ? "Regenerate all copy" : "Generate product content"}
              </button>
              {!draft.name.trim() && <p className="mt-2 text-xs text-amber-700">Enter the product name first, then open Clarity AI.</p>}
              {aiError && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{aiError}</p>}
              {aiCopy && (
                <div className="mt-6 space-y-5">
                  <div className="rounded-2xl border border-stone-200 bg-white p-5">
                    <h3 className="mb-4 text-sm font-bold text-stone-900">Product listing</h3>
                    <AiTextEditor label="Product title" value={aiCopy.title} onChange={(value) => setAiCopy({ ...aiCopy, title: value })} onUse={() => setDraft((p) => ({ ...p, name: aiCopy.title }))} />
                    <AiTextEditor label="Short description" value={aiCopy.short_description} onChange={(value) => setAiCopy({ ...aiCopy, short_description: value })} />
                    <AiTextEditor label="Full description" value={aiCopy.description} onChange={(value) => setAiCopy({ ...aiCopy, description: value })} onUse={() => setDraft((p) => ({ ...p, description: aiCopy.description }))} />
                    <AiTextEditor label="Suggested category" value={aiCopy.category} onChange={(value) => setAiCopy({ ...aiCopy, category: value })} onUse={() => setDraft((p) => ({ ...p, category: aiCopy.category }))} />
                    <AiTextEditor label="Tags" value={aiCopy.tags.join(", ")} onChange={(value) => setAiCopy({ ...aiCopy, tags: value.split(",").map((v) => v.trim()).filter(Boolean) })} />
                  </div>
                  <div className="rounded-2xl border border-stone-200 bg-white p-5">
                    <h3 className="mb-4 text-sm font-bold text-stone-900">SEO & accessibility</h3>
                    <AiTextEditor label="SEO title" value={aiCopy.seo_title} onChange={(value) => setAiCopy({ ...aiCopy, seo_title: value })} />
                    <AiTextEditor label="Meta description" value={aiCopy.meta_description} onChange={(value) => setAiCopy({ ...aiCopy, meta_description: value })} />
                    <AiTextEditor label="Image alt text" value={aiCopy.alt_text} onChange={(value) => setAiCopy({ ...aiCopy, alt_text: value })} />
                    <p className="text-xs text-stone-400">Review alt text against the actual product image before using it.</p>
                  </div>
                  <div className="rounded-2xl border border-stone-200 bg-white p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-stone-900"><Megaphone className="h-4 w-4" /> Promote with AI</h3>
                    <AiTextEditor label="Instagram caption" value={aiCopy.instagram} onChange={(value) => setAiCopy({ ...aiCopy, instagram: value })} />
                    <AiTextEditor label="Facebook caption" value={aiCopy.facebook} onChange={(value) => setAiCopy({ ...aiCopy, facebook: value })} />
                    <AiTextEditor label="TikTok caption" value={aiCopy.tiktok} onChange={(value) => setAiCopy({ ...aiCopy, tiktok: value })} />
                    <AiTextEditor label="Email subject" value={aiCopy.email_subject} onChange={(value) => setAiCopy({ ...aiCopy, email_subject: value })} />
                    <AiTextEditor label="Email launch copy" value={aiCopy.email_body} onChange={(value) => setAiCopy({ ...aiCopy, email_body: value })} />
                    <p className="text-xs text-stone-400">Copy captions into Social Studio or email campaigns. Direct scheduling integration is not enabled in this version.</p>
                  </div>
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center justify-end gap-3 border-t border-stone-200 bg-white px-5 py-4 sm:px-7">
              <button type="button" onClick={() => setAiOpen(false)} className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold">Close</button>
              {editingProduct && aiCopy && <button type="button" disabled={aiBusy} onClick={() => void saveCurrentAi()} className="rounded-xl bg-[#0F3D32] px-4 py-2.5 text-sm font-bold text-stone-900 disabled:opacity-50">Save AI content</button>}
            </div>
          </div>
        </div>
      )}

      {productModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-[28px] border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-semibold text-stone-950">{editingProduct ? "Edit product" : "Add a product"}</h2>
                <p className="mt-1 text-sm text-stone-500">{editingProduct ? "Update the product below." : "Give us the basics. Clarity can do the writing for you."}</p>
              </div>
              <button type="button" onClick={() => setProductModalOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 text-stone-500 hover:bg-stone-50"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={saveProduct} className="max-h-[calc(92vh-82px)] overflow-y-auto">
              <div className="space-y-5 p-6">
                {!editingProduct && (
                  <div className="rounded-2xl border border-[#dfe9d8] bg-[#f4f7f1] p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white"><Sparkles className="h-4 w-4 text-[#617451]" /></div>
                      <div>
                        <p className="text-sm font-semibold text-stone-900">Clarity does the boring bits</p>
                        <p className="mt-1 text-xs leading-5 text-stone-600">Add the name, price and anything important. Clarity uses your existing ORBI. business context to write the description, category, SEO, alt text and promotional copy in your usual voice.</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="What are you selling?" required className="md:col-span-2">
                    <input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} className={inputClass} placeholder="e.g. Personalised dog lead" autoFocus={!editingProduct} />
                  </Field>

                  <Field label="Price" required>
                    <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-stone-400">£</span><input type="number" min="0" step="0.01" value={draft.price} onChange={(event) => setDraft((current) => ({ ...current, price: event.target.value }))} className={`${inputClass} pl-8`} placeholder="0.00" /></div>
                  </Field>

                  <Field label="Product image" className="md:col-span-2">
                    <div className="space-y-3">
                      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3">
                        <input
                          type="checkbox"
                          checked={draft.show_image}
                          onChange={(event) => setDraft((current) => ({ ...current, show_image: event.target.checked }))}
                          className="h-4 w-4 accent-[#617451]"
                        />
                        <span>
                          <span className="block text-sm font-semibold text-stone-900">Show an image for this product</span>
                          <span className="block text-xs text-stone-500">Turn off for simple items such as water. No image is required.</span>
                        </span>
                      </label>
                      {draft.show_image ? (
                        <div className="space-y-2">
                          {draft.image_url && <img src={draft.image_url} alt="Product preview" className="h-28 w-full rounded-xl border border-stone-200 object-contain" />}
                          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#0F3D32] bg-[#f4f7f1] px-3 py-3 text-sm font-semibold text-[#526744]">
                            {uploadingProductImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                            {uploadingProductImage ? "Uploading image…" : "Upload product image"}
                            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" disabled={uploadingProductImage} onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadProductImage(file); event.target.value = ""; }} />
                          </label>
                          <input type="url" value={draft.image_url} onChange={(event) => setDraft((current) => ({ ...current, image_url: event.target.value }))} className={inputClass} placeholder="Or paste an image URL" />
                          {draft.image_url && <button type="button" onClick={() => setDraft(current => ({ ...current, image_url: "" }))} className="text-xs text-red-600">Remove image</button>}
                        </div>
                      ) : (
                        <p className="rounded-xl bg-[#f4f7f1] px-4 py-3 text-xs text-[#526744]">This product will be saved without an image. Its name, price and details will still be shown.</p>
                      )}
                    </div>
                  </Field>

                  <Field label="Anything else Clarity should know?" className="md:col-span-2">
                    <textarea value={aiFacts} onChange={(event) => setAiFacts(event.target.value)} rows={3} className={`${inputClass} h-auto resize-none py-3`} placeholder="Optional — e.g. handmade in Scotland, comes in 3 sizes, collection only, includes gift box..." />
                  </Field>
                </div>

                {!editingProduct && (
                  <button type="button" disabled={aiBusy || !draft.name.trim()} onClick={() => void prepareProductWithClarity()} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#edf2e8] px-5 py-4 text-sm font-bold text-[#526744] transition hover:bg-[#dfe9d8] disabled:opacity-50">
                    {aiBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <WandSparkles className="h-4 w-4" />}
                    {aiBusy ? "Clarity is preparing your product..." : aiCopy ? "Regenerate with Clarity" : "Let Clarity prepare the product"}
                  </button>
                )}
                {aiError && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{aiError}</p>}
                {aiCopy && !editingProduct && <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><Check className="h-4 w-4" /> Description, category, SEO and marketing copy are ready and will be saved with this product.</div>}

                <button type="button" onClick={() => setProductAdvancedOpen((value) => !value)} className="flex w-full items-center justify-between border-t border-stone-100 pt-5 text-left text-sm font-semibold text-stone-600">
                  <span>{productAdvancedOpen ? "Hide product details" : "More product details"}</span><ChevronRight className={`h-4 w-4 transition ${productAdvancedOpen ? "rotate-90" : ""}`} />
                </button>

                {productAdvancedOpen && (
                  <div className="grid gap-5 rounded-2xl bg-stone-50 p-5 md:grid-cols-2">
                    <Field label="Description" className="md:col-span-2"><textarea value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} rows={4} className={`${inputClass} h-auto resize-none py-3`} placeholder="Clarity can write this for you." /></Field>
                    <Field label="Category"><input value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))} className={inputClass} placeholder="Clarity can choose this" /></Field>
                    <Field label="SKU"><input value={draft.sku} onChange={(event) => setDraft((current) => ({ ...current, sku: event.target.value }))} className={inputClass} placeholder="Optional" /></Field>
                    <Field label="Compare at price"><div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-stone-400">£</span><input type="number" min="0" step="0.01" value={draft.compare_at_price} onChange={(event) => setDraft((current) => ({ ...current, compare_at_price: event.target.value }))} className={`${inputClass} pl-8`} placeholder="Optional" /></div></Field>
                    <Field label="Cost price"><div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-stone-400">£</span><input type="number" min="0" step="0.01" value={draft.cost_price} onChange={(event) => setDraft((current) => ({ ...current, cost_price: event.target.value }))} className={`${inputClass} pl-8`} placeholder="Optional" /></div></Field>
                    <Field label="Selling model"><select value={draft.selling_model} onChange={(event) => setDraft((current) => ({ ...current, selling_model: event.target.value }))} className={inputClass}><option value="physical">Physical product</option><option value="digital_download">Digital download</option><option value="digital_delivery">Digital delivery</option><option value="collect">Collection</option><option value="customisable">Customisable</option><option value="request_to_order">Request to order</option><option value="service">Service</option></select></Field>
                    <Field label="Purchase access" className="md:col-span-2">
                      <div className="space-y-2">
                        <select
                          value={draft.purchase_access}
                          onChange={(event) =>
                            setDraft((current) => ({
                              ...current,
                              purchase_access: event.target.value as ProductDraft["purchase_access"],
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="public">Public — anyone can purchase</option>
                          <option value="contact_only">Contact only — approval required</option>
                          <option value="private">Private — approved link only</option>
                        </select>
                        <p className="text-xs text-stone-500">
                          {draft.purchase_access === "public"
                            ? "Visible in your shop and available through normal checkout."
                            : draft.purchase_access === "contact_only"
                            ? "Visible in your shop, but customers must contact you before purchasing."
                            : "Hidden from your public shop. Customers require an approved purchase link."}
                        </p>
                      </div>
                    </Field>

                    <Field label="Purchase type">
                      <select
                        value={draft.purchase_type}
                        onChange={(event) =>
                          setDraft((current) => {
                            const purchase_type = event.target.value;
                            return {
                              ...current,
                              purchase_type,
                              billing_interval:
                                purchase_type === "one_off"
                                  ? ""
                                  : current.billing_interval || "month",
                              unlimited:
                                purchase_type === "one_off" ? false : current.unlimited,
                              weekly_limit:
                                purchase_type === "one_off" ? "" : current.weekly_limit,
                              monthly_limit:
                                purchase_type === "one_off" ? "" : current.monthly_limit,
                            };
                          })
                        }
                        className={inputClass}
                      >
                        <option value="one_off">One-off</option>
                        <option value="subscription">Subscription</option>
                        <option value="membership">Membership</option>
                      </select>
                    </Field>

                    <Field label="Product type">
                      <select
                        value={draft.product_type}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            product_type: event.target.value,
                          }))
                        }
                        className={inputClass}
                      >
                        <option value="product">Product</option>
                        <option value="course">Course</option>
                        <option value="membership">Membership</option>
                      </select>
                    </Field>

                    <Field label="Who is it for?">
                      <select
                        value={draft.beneficiary_mode}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            beneficiary_mode: event.target.value,
                          }))
                        }
                        className={inputClass}
                      >
                        <option value="none">No beneficiary details needed</option>
                        <option value="single_adult">Single adult</option>
                        <option value="couple">Couple</option>
                        <option value="child">Child</option>
                        <option value="child_plus_adult">Child + adult</option>
                      </select>
                    </Field>

                    {draft.purchase_type !== "one_off" && (
                      <Field label="Billing interval">
                        <select
                          value={draft.billing_interval || "month"}
                          onChange={(event) =>
                            setDraft((current) => ({
                              ...current,
                              billing_interval: event.target.value,
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="week">Weekly</option>
                          <option value="month">Monthly</option>
                          <option value="year">Yearly</option>
                        </select>
                      </Field>
                    )}

                    {draft.purchase_type !== "one_off" && (
                      <>
                        <Field label="Weekly visit / booking limit">
                          <input
                            type="number"
                            min="0"
                            value={draft.weekly_limit}
                            disabled={draft.unlimited}
                            onChange={(event) =>
                              setDraft((current) => ({
                                ...current,
                                weekly_limit: event.target.value,
                              }))
                            }
                            className={inputClass}
                            placeholder={draft.unlimited ? "Unlimited" : "Optional"}
                          />
                        </Field>

                        <Field label="Monthly visit / booking limit">
                          <input
                            type="number"
                            min="0"
                            value={draft.monthly_limit}
                            disabled={draft.unlimited}
                            onChange={(event) =>
                              setDraft((current) => ({
                                ...current,
                                monthly_limit: event.target.value,
                              }))
                            }
                            className={inputClass}
                            placeholder={draft.unlimited ? "Unlimited" : "Optional"}
                          />
                        </Field>

                        <div className="md:col-span-2">
                          <ToggleCard
                            label="Unlimited"
                            description="No weekly or monthly usage limit"
                            checked={draft.unlimited}
                            onChange={(value) =>
                              setDraft((current) => ({
                                ...current,
                                unlimited: value,
                                weekly_limit: value ? "" : current.weekly_limit,
                                monthly_limit: value ? "" : current.monthly_limit,
                              }))
                            }
                          />
                        </div>
                      </>
                    )}

                    <div className="md:col-span-2 grid gap-3 sm:grid-cols-2">
                      <ToggleCard
                        label="Family add-on eligible"
                        description="Allow this product to use the family add-on rules"
                        checked={draft.family_addon_eligible}
                        onChange={(value) =>
                          setDraft((current) => ({
                            ...current,
                            family_addon_eligible: value,
                            family_addon_discount: value
                              ? current.family_addon_discount
                              : "0",
                            family_addon_requires_couples: value
                              ? current.family_addon_requires_couples
                              : false,
                          }))
                        }
                      />
                      <ToggleCard
                        label="Requires couples plan"
                        description="Only apply family add-on when the base plan is a couple"
                        checked={draft.family_addon_requires_couples}
                        onChange={(value) =>
                          setDraft((current) => ({
                            ...current,
                            family_addon_requires_couples: value,
                          }))
                        }
                      />
                    </div>

                    {draft.family_addon_eligible && (
                      <Field label="Family add-on discount">
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-stone-400">£</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={draft.family_addon_discount}
                            onChange={(event) =>
                              setDraft((current) => ({
                                ...current,
                                family_addon_discount: event.target.value,
                              }))
                            }
                            className={`${inputClass} pl-8`}
                            placeholder="0.00"
                          />
                        </div>
                      </Field>
                    )}

                    <Field label="External system">
                      <input
                        value={draft.external_system}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            external_system: event.target.value,
                          }))
                        }
                        className={inputClass}
                        placeholder="Optional"
                      />
                    </Field>

                    <Field label="External plan code">
                      <input
                        value={draft.external_plan_code}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            external_plan_code: event.target.value,
                          }))
                        }
                        className={inputClass}
                        placeholder="Optional"
                      />
                    </Field>
                    <Field label="Inventory"><input type="number" min="0" value={draft.inventory_quantity} onChange={(event) => setDraft((current) => ({ ...current, inventory_quantity: event.target.value }))} className={inputClass} /></Field>
                    <Field label="Low stock warning"><input type="number" min="0" value={draft.low_stock_threshold} onChange={(event) => setDraft((current) => ({ ...current, low_stock_threshold: event.target.value }))} className={inputClass} /></Field>
                    <div className="grid gap-3 md:col-span-2 sm:grid-cols-3">
                      <ToggleCard label="Active" description="Show in store" checked={draft.is_active} onChange={(value) => setDraft((current) => ({ ...current, is_active: value }))} />
                      <ToggleCard label="Featured" description="Highlight product" checked={draft.featured} onChange={(value) => setDraft((current) => ({ ...current, featured: value }))} />
                      <ToggleCard label="Track stock" description="Inventory enabled" checked={draft.track_inventory} onChange={(value) => setDraft((current) => ({ ...current, track_inventory: value }))} />
                    </div>
                    {editingProduct && (editingProduct.stripe_product_id || editingProduct.stripe_price_id) && (
                      <div className="md:col-span-2 rounded-2xl border border-stone-200 bg-white p-4">
                        <p className="text-xs font-bold uppercase tracking-[0.12em] text-stone-400">
                          Stripe connection
                        </p>
                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                          <div>
                            <p className="text-xs text-stone-400">Product ID</p>
                            <p className="mt-1 break-all font-mono text-xs text-stone-700">
                              {editingProduct.stripe_product_id || "Not created"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-stone-400">Price ID</p>
                            <p className="mt-1 break-all font-mono text-xs text-stone-700">
                              {editingProduct.stripe_price_id || "Not created"}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="md:col-span-2"><button type="button" onClick={() => void openProductAi(editingProduct ?? undefined)} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700"><Sparkles className="h-4 w-4" /> Open full Clarity workspace</button></div>
                  </div>
                )}
              </div>

              <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-stone-100 bg-white px-6 py-4">
                <p className="hidden text-xs text-stone-400 sm:block">You can edit everything later.</p>
                <div className="ml-auto flex gap-3"><button type="button" onClick={() => setProductModalOpen(false)} className="h-11 rounded-xl border border-stone-200 px-5 text-sm font-semibold text-stone-700">Cancel</button><button type="submit" disabled={savingProduct} className="inline-flex h-11 min-w-[130px] items-center justify-center gap-2 rounded-xl bg-stone-950 px-5 text-sm font-semibold text-white disabled:opacity-60">{savingProduct ? <><Loader2 className="h-4 w-4 animate-spin" />Saving</> : <><Check className="h-4 w-4" />{editingProduct ? "Save changes" : "Add product"}</>}</button></div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// UI COMPONENTS
// ============================================================

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Store;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-[24px] border border-[#E1E9E2] bg-white p-5 shadow-[0_8px_28px_-18px_rgba(15,61,50,0.35)] transition duration-200 hover:-translate-y-0.5 hover:border-[#A8BDA8] hover:shadow-lg">
      <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-8 rounded-full bg-[#E5EDE6]/60 transition group-hover:scale-125" />
      <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E5EDE6]">
        <Icon className="h-5 w-5 text-[#0F3D32]" />
      </div>
      <p className="relative mt-5 text-[13px] font-medium text-[#64766B]">{label}</p>
      <p className="relative mt-1 font-serif text-[32px] leading-tight tracking-tight text-[#173D31]">{value}</p>
      <p className="relative mt-2 text-xs text-[#73877C]">{detail}</p>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${
        active
          ? "bg-[#0F3D32] text-white shadow-sm"
          : "text-[#64766B] hover:bg-[#E5EDE6] hover:text-[#0F3D32]"
      }`}
    >
      {children}
    </button>
  );
}

function CountBadge({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-md bg-black/5 px-1.5 py-0.5 text-[10px] font-bold">
      {children}
    </span>
  );
}

function SectionHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-stone-100 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <h2 className="font-semibold text-stone-950">{title}</h2>
        <p className="mt-1 text-sm text-stone-500">{description}</p>
      </div>

      {children && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {children}
        </div>
      )}
    </div>
  );
}

function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative">
      <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full min-w-[240px] rounded-xl border border-stone-200 bg-white pl-10 pr-4 text-sm outline-none transition placeholder:text-stone-400 focus:border-stone-400"
      />
    </div>
  );
}

function ProductImage({ product }: { product: Product }) {
  if (product.image_url) {
    return (
      <div className="h-11 w-11 overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image_url}
          alt=""
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100">
      <Package className="h-5 w-5 text-stone-400" />
    </div>
  );
}

function ProductRow({
  product,
  onEdit,
}: {
  product: Product;
  onEdit: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onEdit}
      className="flex w-full items-center gap-4 px-6 py-4 text-left transition hover:bg-stone-50"
    >
      <ProductImage product={product} />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-stone-900">
          {product.name}
        </p>
        <p className="mt-0.5 truncate text-xs text-stone-400">
          {product.category || product.selling_model || "Product"}
        </p>
      </div>

      <p className="text-sm font-semibold text-stone-900">
        {formatMoney(product.price)}
      </p>

      <ChevronRight className="h-4 w-4 text-stone-300" />
    </button>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusClasses(
        status,
      )}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function HealthRow({
  label,
  value,
  good,
}: {
  label: string;
  value: string;
  good: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-stone-500">{label}</span>

      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold text-stone-800">{value}</span>
        <span
          className={`h-2 w-2 rounded-full ${
            good ? "bg-emerald-500" : "bg-amber-400"
          }`}
        />
      </div>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: typeof Store;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100">
        <Icon className="h-5 w-5 text-stone-400" />
      </div>

      <h3 className="mt-4 font-semibold text-stone-900">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-stone-500">
        {description}
      </p>

      {action}
    </div>
  );
}

function StoreAssetUpload({
  label,
  value,
  uploading,
  onFile,
  onRemove,
}: {
  label: string;
  value: string;
  uploading: boolean;
  onFile: (file: File) => void;
  onRemove: () => void;
}) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-stone-800">{label}</p>
        {value && (
          <button
            type="button"
            onClick={onRemove}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-400 hover:text-red-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-dashed border-stone-200 bg-white">
        <div className="flex min-h-[150px] items-center justify-center p-4">
          {value ? (
            <img src={value} alt={label} className="max-h-[180px] max-w-full object-contain" />
          ) : (
            <div className="text-center text-stone-300">
              <ImageIcon className="mx-auto h-7 w-7" />
              <p className="mt-2 text-xs">No image uploaded</p>
            </div>
          )}
        </div>

        <label className="flex cursor-pointer items-center justify-center gap-2 border-t border-stone-100 px-4 py-3 text-xs font-semibold text-stone-700 hover:bg-stone-50">
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          {uploading ? "Uploading..." : value ? "Replace image" : "Upload image"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon"
            disabled={uploading}
            className="hidden"
            onChange={(event) => {
              const input = event.currentTarget;
              const file = input.files?.item(0) ?? null;
              if (file) onFile(file);
              input.value = "";
            }}
          />
        </label>
      </div>
    </div>
  );
}

function Field({
  label,
  required,
  className = "",
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-stone-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>

      {children}
    </label>
  );
}

function ToggleCard({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
        checked
          ? "border-[#0F3D32] bg-[#f4f7f1]"
          : "border-stone-200 bg-white"
      }`}
    >
      <div>
        <p className="text-sm font-semibold text-stone-900">{label}</p>
        <p className="mt-0.5 text-xs text-stone-400">{description}</p>
      </div>

      <div
        className={`relative h-6 w-11 rounded-full transition ${
          checked ? "bg-[#718261]" : "bg-stone-200"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </div>
    </button>
  );
}

function AiTextEditor({ label, value, onChange, onUse }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onUse?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* Clipboard may be unavailable. */ }
  }
  return (
    <div className="mb-4 last:mb-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold text-stone-600">{label}</label>
        <div className="flex gap-2">
          {onUse && <button type="button" onClick={onUse} className="rounded-lg bg-[#edf2e8] px-3 py-1.5 text-[11px] font-bold text-[#526744]">Use in product</button>}
          <button type="button" onClick={() => void copy()} className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-[11px] font-bold text-stone-600"><ClipboardCopy className="h-3 w-3" />{copied ? "Copied" : "Copy"}</button>
        </div>
      </div>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={value.length > 150 ? 5 : 2} className="w-full resize-y rounded-xl border border-stone-200 bg-[#faf9f6] px-3 py-2.5 text-sm leading-6 text-stone-800 outline-none focus:border-stone-500" />
    </div>
  );
}

