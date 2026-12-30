"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  
  type CSSProperties,
} from "react";

import {
  ArrowRight,
  Check,
  ChevronDown,
  ExternalLink,
  Instagram,
  Loader2,
  LockKeyhole,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";

import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";

// ============================================================
// TYPES
// ============================================================

type Storefront = {
  id: string;
  organisation_id: string;
  slug: string;

  store_name: string;

  store_description?: string | null;

  hero_title?: string | null;
  hero_text?: string | null;

  announcement?: string | null;

  accent_colour?: string | null;

  storefront_mode?: string | null;
  external_storefront_url?: string | null;

  favicon_url?: string | null;
  hero_image_url?: string | null;

  background_colour?: string | null;
  text_colour?: string | null;
  button_colour?: string | null;
  button_text_colour?: string | null;

  heading_font?: string | null;
  body_font?: string | null;

  layout_style?: string | null;
  card_style?: string | null;
  border_radius?: number | null;

  show_categories?: boolean | null;
  show_search?: boolean | null;
  show_stock?: boolean | null;
  show_prices?: boolean | null;

  footer_text?: string | null;

  facebook_url?: string | null;
  tiktok_url?: string | null;

  custom_css?: string | null;

  shipping_text?: string | null;

  support_email?: string | null;

  is_live?: boolean | null;

  company_name?: string | null;

  logo_url?: string | null;

  email?: string | null;
  phone?: string | null;
  address?: string | null;

  website_url?: string | null;
  instagram_url?: string | null;
};

type SellingModel =
  | "physical"
  | "digital_download"
  | "digital_delivery"
  | "collect"
  | "customisable"
  | "request_to_order"
  | "service";

type Product = {
  purchase_access?: "public" | "contact_only" | "private" | null;
  unlimited?: boolean | null;
  weekly_limit?: number | null;
  monthly_limit?: number | null;
  id: string;

  organisation_id?: string | null;

  name: string;

  slug?: string | null;

  description?: string | null;

  category?: string | null;

  selling_model?: SellingModel | string | null;

  price: number | string;

  compare_at_price?: number | string | null;

  cost_price?: number | string | null;

  image_url?: string | null;

  images?: string[] | null;

  inventory_quantity?: number | null;

  stock?: number | null;

  low_stock_threshold?: number | null;

  track_inventory?: boolean | null;

  sku?: string | null;

  is_active?: boolean | null;

  featured?: boolean | null;

  sort_order?: number | null;

  status?: string | null;

  created_at?: string | null;
  updated_at?: string | null;

  purchase_type?:
    | "one_off"
    | "subscription"
    | string
    | null;

  billing_interval?:
    | "week"
    | "month"
    | "year"
    | string
    | null;

  external_system?:
    | string
    | null;

  external_plan_code?:
    | string
    | null;

  beneficiary_mode?:
    | "none"
    | "single_adult"
    | "couple"
    | "child"
    | "child_plus_adult"
    | string
    | null;

  family_addon_eligible?: boolean | null;
  family_addon_discount?: number | string | null;
  family_addon_price?: number | string | null;
  family_addon_requires_couples?: boolean | null;

  [key: string]: unknown;
};

type CartLine = {
  product: Product;
  quantity: number;

  // Used only for products that explicitly support a customer-selected
  // price. The checkout API independently validates this value.
  customUnitPrice?: number;
};

type BeneficiaryType =
  | "adult"
  | "child";

type BeneficiaryMode =
  | "none"
  | "single_adult"
  | "couple"
  | "child"
  | "child_plus_adult";

type BeneficiaryDraft = {
  productId: string;
  slotKey: string;
  beneficiaryType: BeneficiaryType;
  isPrimary: boolean;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  relationshipToPayer: string;
};

type BeneficiarySpec = {
  key: string;
  beneficiaryType: BeneficiaryType;
  isPrimary: boolean;
  title: string;
  description: string;
  relationshipToPayer: string;
  emailRequired: boolean;
};

type StorefrontApiResponse = {
  store?: Storefront;
  products?: Product[];
  productLoadWarning?: string | null;
  error?: string;
};

type ContactApiResponse = {
  success?: boolean;
  message?: string;
  error?: string;
};

type CheckoutApiResponse = {
  success?: boolean;

  url?: string;
  checkoutUrl?: string;
  sessionUrl?: string;

  sessionId?: string;

  orderId?: string;
  orderNumber?: string;

  subtotal?: number;
  discountAmount?: number;
  shippingAmount?: number;
  total?: number;

  discountCode?: string | null;

  error?: string;
  message?: string;
};

// ============================================================
// CONSTANTS
// ============================================================

const STOREFRONT_REQUEST_TIMEOUT_MS = 30000;
const CONTACT_REQUEST_TIMEOUT_MS = 20000;

// ============================================================
// HELPERS
// ============================================================

function formatCurrency(
  value?: number | string | null
) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(Number(value || 0));
}

function normaliseColour(
  value?: string | null,
  fallback = "#0F3D32"
) {
  const trimmed = String(
    value || ""
  ).trim();

  if (
    /^#[0-9A-Fa-f]{6}$/.test(
      trimmed
    )
  ) {
    return trimmed;
  }

  return fallback;
}


function colourToRgb(
  colour: string
) {
  const normalised =
    normaliseColour(
      colour,
      "#ffffff"
    )
      .replace(
        "#",
        ""
      );

  return {
    r:
      parseInt(
        normalised.slice(
          0,
          2
        ),
        16
      ),

    g:
      parseInt(
        normalised.slice(
          2,
          4
        ),
        16
      ),

    b:
      parseInt(
        normalised.slice(
          4,
          6
        ),
        16
      ),
  };
}

function colourLuminance(
  colour: string
) {
  const {
    r,
    g,
    b,
  } =
    colourToRgb(
      colour
    );

  return (
    0.2126 *
      r +
    0.7152 *
      g +
    0.0722 *
      b
  );
}

function mixColours(
  first: string,
  second: string,
  amount: number
) {
  const a =
    colourToRgb(
      first
    );

  const b =
    colourToRgb(
      second
    );

  const mix = (
    x: number,
    y: number
  ) =>
    Math.round(
      x +
        (
          y -
          x
        ) *
          amount
    );

  const toHex = (
    value: number
  ) =>
    Math.max(
      0,
      Math.min(
        255,
        value
      )
    )
      .toString(
        16
      )
      .padStart(
        2,
        "0"
      );

  return `#${toHex(
    mix(
      a.r,
      b.r
    )
  )}${toHex(
    mix(
      a.g,
      b.g
    )
  )}${toHex(
    mix(
      a.b,
      b.b
    )
  )}`;
}

function normaliseDiscountCode(
  value: string
) {
  return value
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
}

function normaliseBeneficiaryMode(
  value: unknown
): BeneficiaryMode {
  switch (value) {
    case "single_adult":
    case "couple":
    case "child":
    case "child_plus_adult":
      return value;

    default:
      return "none";
  }
}

function isMembershipProduct(
  product: Product
) {
  return (
    String(
      product.purchase_type ||
        ""
    ).toLowerCase() ===
      "subscription" &&
    String(
      product.external_system ||
        ""
    ).toLowerCase() ===
      "mtc" &&
    normaliseBeneficiaryMode(
      product.beneficiary_mode
    ) !== "none"
  );
}

function isCouplesMembershipProduct(
  product: Product
) {
  if (!isMembershipProduct(product)) {
    return false;
  }

  const planCode = String(
    product.external_plan_code || ""
  )
    .trim()
    .toUpperCase();

  const sku = String(
    product.sku || ""
  )
    .trim()
    .toUpperCase();

  return (
    normaliseBeneficiaryMode(
      product.beneficiary_mode
    ) === "couple" ||
    planCode.startsWith("COUPLE_") ||
    sku.startsWith("MTC-COUPLE-")
  );
}

function isFamilyKidsAddonProduct(
  product: Product
) {
  if (!isMembershipProduct(product)) {
    return false;
  }

  const sku = String(
    product.sku || ""
  )
    .trim()
    .toUpperCase();

  const planCode = String(
    product.external_plan_code || ""
  )
    .trim()
    .toUpperCase();

  const explicitlyEligible =
    product.family_addon_eligible === true;

  const standardKidsPlan =
    [
      "MTC-KID-1PW",
      "MTC-KID-2PW",
      "MTC-KID-3PW",
    ].includes(sku) ||
    [
      "KID_1PW",
      "KID_2PW",
      "KID_3PW",
    ].includes(planCode);

  const hasAdultOpenGym =
    sku.includes("OPEN-GYM") ||
    planCode.includes("OPEN_GYM") ||
    normaliseBeneficiaryMode(
      product.beneficiary_mode
    ) === "child_plus_adult";

  return (
    !hasAdultOpenGym &&
    normaliseBeneficiaryMode(
      product.beneficiary_mode
    ) === "child" &&
    (explicitlyEligible || standardKidsPlan)
  );
}

function getFamilyAddonUnitPrice(
  product: Product
) {
  const basePrice = Number(
    product.price || 0
  );

  const configuredPrice = Number(
    product.family_addon_price
  );

  if (
    Number.isFinite(configuredPrice) &&
    configuredPrice > 0 &&
    configuredPrice < basePrice
  ) {
    return configuredPrice;
  }

  const configuredDiscount = Number(
    product.family_addon_discount
  );

  const discount =
    Number.isFinite(configuredDiscount) &&
    configuredDiscount > 0
      ? configuredDiscount
      : 5;

  return Math.max(
    0,
    basePrice - discount
  );
}

function getBeneficiarySpecs(
  line: CartLine
): BeneficiarySpec[] {
  if (
    !isMembershipProduct(
      line.product
    )
  ) {
    return [];
  }

  const mode =
    normaliseBeneficiaryMode(
      line.product
        .beneficiary_mode
    );

  const specs:
    BeneficiarySpec[] = [];

  const quantity =
    Math.max(
      1,
      Math.floor(
        Number(
          line.quantity ||
            1
        )
      )
    );

  for (
    let purchaseIndex = 0;
    purchaseIndex <
    quantity;
    purchaseIndex += 1
  ) {
    const purchaseSuffix =
      quantity > 1
        ? ` — membership ${purchaseIndex + 1}`
        : "";

    if (
      mode ===
      "single_adult"
    ) {
      specs.push({
        key:
          `${line.product.id}:${purchaseIndex}:adult:1`,
        beneficiaryType:
          "adult",
        isPrimary:
          true,
        title:
          `Member${purchaseSuffix}`,
        description:
          "Enter the adult who will use this membership.",
        relationshipToPayer:
          "self",
        emailRequired:
          true,
      });
    }

    if (
      mode === "couple"
    ) {
      specs.push(
        {
          key:
            `${line.product.id}:${purchaseIndex}:adult:1`,
          beneficiaryType:
            "adult",
          isPrimary:
            true,
          title:
            `Adult 1${purchaseSuffix}`,
          description:
            "First adult covered by the couples membership.",
          relationshipToPayer:
            "self",
          emailRequired:
            true,
        },
        {
          key:
            `${line.product.id}:${purchaseIndex}:adult:2`,
          beneficiaryType:
            "adult",
          isPrimary:
            false,
          title:
            `Adult 2${purchaseSuffix}`,
          description:
            "Second adult covered by the couples membership.",
          relationshipToPayer:
            "partner",
          emailRequired:
            true,
        }
      );
    }

    if (
      mode === "child"
    ) {
      specs.push({
        key:
          `${line.product.id}:${purchaseIndex}:child:1`,
        beneficiaryType:
          "child",
        isPrimary:
          true,
        title:
          `Child${purchaseSuffix}`,
        description:
          "Enter the child who will use this membership.",
        relationshipToPayer:
          "child",
        emailRequired:
          false,
      });
    }

    if (
      mode ===
      "child_plus_adult"
    ) {
      specs.push(
        {
          key:
            `${line.product.id}:${purchaseIndex}:adult:1`,
          beneficiaryType:
            "adult",
          isPrimary:
            true,
          title:
            `Adult / parent${purchaseSuffix}`,
          description:
            "This adult receives the Open Gym entitlement.",
          relationshipToPayer:
            "self",
          emailRequired:
            true,
        },
        {
          key:
            `${line.product.id}:${purchaseIndex}:child:1`,
          beneficiaryType:
            "child",
          isPrimary:
            false,
          title:
            `Child${purchaseSuffix}`,
          description:
            "This child receives the kids class entitlement.",
          relationshipToPayer:
            "child",
          emailRequired:
            false,
        }
      );
    }
  }

  return specs;
}

function getProductImage(
  product: Product
) {
  // Curated Organised Types imagery. These files live under
  // /public/images/tots-services/ and are keyed by the product SKU so other
  // stores continue to use their normal database image_url/fallback imagery.
  const organisedTypesServiceImages: Record<string, string> = {
    // Monthly services
    "MONTHLY-WEB-CARE": "/images/tots-services/monthly-services/website-care.png",
    "MONTHLY-WEB-GROWTH": "/images/tots-services/monthly-services/website-care-growth.png",
    "MONTHLY-SOCIAL-ESS": "/images/tots-services/monthly-services/social-media-essentials.png",
    "MONTHLY-SOCIAL-GROWTH": "/images/tots-services/monthly-services/social-media-growth.png",
    "MONTHLY-MARKETING-PARTNER": "/images/tots-services/monthly-services/marketing-partner.png",
    "MONTHLY-GOOGLE-ADS": "/images/tots-services/monthly-services/google-ads-management.png",
    "MONTHLY-EMAIL-MKTG": "/images/tots-services/monthly-services/email-marketing-management.png",
    "MONTHLY-BIZ-SUPPORT": "/images/tots-services/monthly-services/business-support.png",
    "MONTHLY-BIZ-SUPPORT-PLUS": "/images/tots-services/monthly-services/business-support-plus.png",
    "MONTHLY-SEO-GROWTH": "/images/tots-services/monthly-services/seo-content-growth.png",

    // Websites
    "WEB-MICRO": "/images/tots-services/websites/micro-website.png",
    "WEB-STARTER": "/images/tots-services/websites/starter-website.png",
    "WEB-SMALL": "/images/tots-services/websites/small-business-website.png",
    "WEB-PRO": "/images/tots-services/websites/pro-website.png",
    "WEB-ENTERPRISE": "/images/tots-services/websites/enterprise-website.png",

    // Website add-ons. The image pack is intentionally reused where the visual
    // concept fits more than one closely-related add-on.
    "ADD-LOGO": "/images/tots-services/branding/brand-starter-kit.png",
    "ADD-BRAND-GUIDE": "/images/tots-services/branding/brand-essential-kit.png",
    "ADD-PHOTO": "/images/tots-services/marketing/content-creation-day.png",
    "ADD-PAGE": "/images/tots-services/website-addons/extra-page-design.png",
    "ADD-SEO": "/images/tots-services/monthly-services/seo-content-growth.png",
    "ADD-CRM": "/images/tots-services/website-addons/crm-email-integration.png",
    "ADD-PORTAL": "/images/tots-services/website-addons/membership-client-portal.png",
    "ADD-BLOG": "/images/tots-services/website-addons/dedicated-blog-setup.png",
    "ADD-MAINT-HOURLY": "/images/tots-services/monthly-services/website-care.png",

    // One-off marketing
    "MARKETING-GADS-SETUP": "/images/tots-services/marketing/google-ads-setup.png",
    "MARKETING-SOCIAL-SETUP": "/images/tots-services/marketing/social-media-setup.png",
    "MARKETING-EMAIL-SETUP": "/images/tots-services/marketing/email-marketing-setup.png",
    "MARKETING-CONTENT-DAY": "/images/tots-services/marketing/content-creation-day.png",

    // Branding
    "BRAND-STARTER": "/images/tots-services/branding/brand-starter-kit.png",
    "BRAND-KICKSTART": "/images/tots-services/branding/brand-kickstart.png",
    "BRAND-ESSENTIAL": "/images/tots-services/branding/brand-essential-kit.png",
    "BRAND-COMPLETE": "/images/tots-services/branding/brand-complete-suite.png",
    "BRAND-SIGNATURE": "/images/tots-services/branding/brand-signature-kit.png",
    "BRAND-PREMIUM-SOCIAL": "/images/tots-services/branding/premium-brand-social-kit.png",

    // Business coaching
    "COACH-CLARITY": "/images/tots-services/coaching/clarity-call.png",
    "COACH-90DAY": "/images/tots-services/coaching/90-day-accelerator.png",
    "COACH-EXEC-6M": "/images/tots-services/coaching/executive-strategy.png",

    // TOTS-OS services
    "TOTS-DFY-SETUP": "/images/tots-services/tots-os/tots-os-done-for-you-setup.png",
    "MONTHLY-TOTS-CONCIERGE": "/images/tots-services/tots-os/tots-os-concierge.png",
  };

  const curatedImage = product.sku
    ? organisedTypesServiceImages[String(product.sku)]
    : undefined;

  if (curatedImage) {
    return curatedImage;
  }

  if (
    typeof product.image_url ===
      "string" &&
    product.image_url.trim()
  ) {
    return product.image_url.trim();
  }

  if (
    Array.isArray(
      product.images
    )
  ) {
    const first =
      product.images.find(
        (image) =>
          typeof image ===
            "string" &&
          image.trim()
      );

    if (first) {
      return first;
    }
  }

  return null;
}

// ============================================================
// INVENTORY
// ============================================================

function getAvailableQuantity(
  product: Product
) {
  if (
    product.track_inventory ===
    false
  ) {
    return null;
  }

  if (
    typeof product.inventory_quantity ===
      "number"
  ) {
    return product.inventory_quantity;
  }

  if (
    typeof product.stock ===
      "number"
  ) {
    return product.stock;
  }

  return null;
}

function isOutOfStock(
  product: Product
) {
  if (
    product.track_inventory ===
    false
  ) {
    return false;
  }

  const quantity =
    getAvailableQuantity(
      product
    );

  return (
    quantity !== null &&
    quantity <= 0
  );
}

function isLowStock(
  product: Product
) {
  if (
    product.track_inventory ===
    false
  ) {
    return false;
  }

  const quantity =
    getAvailableQuantity(
      product
    );

  const threshold =
    typeof product.low_stock_threshold ===
      "number"
      ? product.low_stock_threshold
      : 5;

  return (
    quantity !== null &&
    quantity > 0 &&
    quantity <= threshold
  );
}

// ============================================================
// SELLING MODELS
//
// The Store management page deliberately reuses the existing
// category + inventory schema, so the public storefront infers
// the selling model from those values.
//
// Supported models:
// - Physical product
// - Digital download
// - Digitally delivered
// - Order to collect
// - Customisable / made to order
// - Request to order / quote
// - Service
// ============================================================

function inferSellingModel(
  product: Product
): SellingModel {
  const storedModel =
    String(
      product.selling_model || ""
    )
      .trim()
      .toLowerCase();

  const validModels: SellingModel[] = [
    "physical",
    "digital_download",
    "digital_delivery",
    "collect",
    "customisable",
    "request_to_order",
    "service",
  ];

  if (
    validModels.includes(
      storedModel as SellingModel
    )
  ) {
    return storedModel as SellingModel;
  }

  // Legacy fallback for products created before selling_model
  // existed. New products should always use selling_model.
  const category =
    String(
      product.category || ""
    )
      .trim()
      .toLowerCase();

  if (
    category.includes(
      "digital download"
    ) ||
    category.includes(
      "download"
    ) ||
    category.includes(
      "template"
    ) ||
    category.includes(
      "ebook"
    )
  ) {
    return "digital_download";
  }

  if (
    category.includes(
      "digital delivery"
    ) ||
    category.includes(
      "digitally delivered"
    )
  ) {
    return "digital_delivery";
  }

  if (
    category.includes(
      "collect"
    ) ||
    category.includes(
      "collection"
    ) ||
    category.includes(
      "click and collect"
    )
  ) {
    return "collect";
  }

  if (
    category.includes(
      "custom"
    ) ||
    category.includes(
      "personalised"
    ) ||
    category.includes(
      "personalized"
    ) ||
    category.includes(
      "made to order"
    )
  ) {
    return "customisable";
  }

  if (
    category.includes(
      "request"
    ) ||
    category.includes(
      "quote"
    ) ||
    category.includes(
      "enquiry"
    )
  ) {
    return "request_to_order";
  }

  if (
    category.includes(
      "service"
    ) ||
    category.includes(
      "consult"
    ) ||
    category.includes(
      "session"
    ) ||
    category.includes(
      "booking"
    ) ||
    [
      "websites",
      "website",
      "website add-ons",
      "website add ons",
      "website maintenance",
      "branding",
      "business coaching",
      "coaching",
      "social media",
      "business support",
    ].includes(
      category
    )
  ) {
    return "service";
  }

  return product.track_inventory ===
    false
    ? "service"
    : "physical";
}

function isServiceProduct(
  product: Product
) {
  return (
    inferSellingModel(
      product
    ) ===
    "service"
  );
}

function isDigitalProduct(
  product: Product
) {
  const model =
    inferSellingModel(
      product
    );

  return (
    model ===
      "digital_download" ||
    model ===
      "digital_delivery"
  );
}

function isCollectionProduct(
  product: Product
) {
  return (
    inferSellingModel(
      product
    ) ===
    "collect"
  );
}

function isCustomisableProduct(
  product: Product
) {
  return (
    inferSellingModel(
      product
    ) ===
    "customisable"
  );
}

function isRequestToOrderProduct(
  product: Product
) {
  return (
    inferSellingModel(
      product
    ) ===
    "request_to_order"
  );
}

function requiresShipping(
  product: Product
) {
  return (
    inferSellingModel(
      product
    ) ===
    "physical"
  );
}

function getProductTypeLabel(
  product: Product
) {
  const model =
    inferSellingModel(
      product
    );

  switch (
    model
  ) {
    case "digital_download":
      return "Digital download";

    case "digital_delivery":
      return "Digital delivery";

    case "collect":
      return "Collection";

    case "customisable":
      return "Customisable";

    case "request_to_order":
      return "Request to order";

    case "service":
      return "Service";

    default:
      return "Physical product";
  }
}

function getProductActionLabel(
  product: Product
) {
  const model =
    inferSellingModel(
      product
    );

  switch (
    model
  ) {
    case "digital_download":
      return "Buy download";

    case "digital_delivery":
      return "Buy now";

    case "collect":
      return "Order to collect";

    case "customisable":
      return "Customise & order";

    case "request_to_order":
      return "Request to order";

    case "service":
      return "Add to basket";

    default:
      return "Add to basket";
  }
}

function getProductFulfilmentText(
  product: Product
) {
  const model =
    inferSellingModel(
      product
    );

  switch (
    model
  ) {
    case "digital_download":
      return "Digital product — no shipping required.";

    case "digital_delivery":
      return "Delivered digitally after purchase.";

    case "collect":
      return "Order online and collect from the business.";

    case "customisable":
      return "Made for you — send your custom details before ordering.";

    case "request_to_order":
      return "Send a request first. The business will confirm the details with you.";

    case "service":
      return product.purchase_type === "subscription"
        ? `Ongoing monthly service${product.billing_interval ? ` — billed ${product.billing_interval}ly` : ""}.`
        : "One-off service — the business will confirm next steps.";

    default:
      return "Physical product — delivery or fulfilment details are confirmed at checkout.";
  }
}

// ============================================================
// PAGE
// ============================================================

function productDetailPath(storeSlug: string, product: Product) {
  return `/shop/${encodeURIComponent(storeSlug)}/product/${encodeURIComponent(product.slug || product.id)}`;
}

function ProductDetailsLink({ product }: { product: Product }) {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = String(params?.slug || "");
  const query = new URLSearchParams(searchParams?.toString() || "");
  query.delete("session_id");
  query.delete("purchase");
  const suffix = query.toString();

  return (
    <Link
      href={`${productDetailPath(slug, product)}${suffix ? `?${suffix}` : ""}`}
      className="mt-4 inline-flex items-center gap-2 text-xs font-bold underline underline-offset-4"
      style={{ color: "var(--store-text)" }}
    >
      View full details <ArrowRight size={14} />
    </Link>
  );
}

export default function ShopFrontPage() {
  const params =
    useParams();

  const searchParams =
    useSearchParams();

  const slug =
    typeof params?.slug ===
    "string"
      ? params.slug
      : Array.isArray(
            params?.slug
          )
        ? params.slug[0]
        : "";

  const detailSlug =
    typeof params?.productSlug === "string"
      ? params.productSlug
      : "";

  const isOrganisedTypes =
    ["the-organised-types", "mor"].includes(slug.toLowerCase());

  const isMTC =
    slug.toLowerCase() === "moray-training-club";

  const MTC_APP_URL =
    "https://app.morayperformanceandwellbeing.com";

  const MTC_MEMBERSHIP_URL =
    `${MTC_APP_URL}/membership`;

  const requestedReturnTo =
    searchParams?.get("returnTo") || "";

  const requestedMtcView =
    (searchParams?.get("view") || "").toLowerCase();

  const mtcView =
    requestedMtcView === "memberships" ||
    requestedMtcView === "rooted" ||
    requestedMtcView === "gifts"
      ? requestedMtcView
      : "hub";

  const mtcStoreBaseUrl =
    `/shop/${encodeURIComponent(slug)}`;

  const mtcMembershipsStoreUrl =
    `${mtcStoreBaseUrl}?view=memberships`;

  const mtcRootedStoreUrl =
    `${mtcStoreBaseUrl}?view=rooted`;

  const mtcGiftsStoreUrl =
    `${mtcStoreBaseUrl}?view=gifts`;

  const mtcReturnUrl = (() => {
    if (!isMTC || !requestedReturnTo) {
      return MTC_MEMBERSHIP_URL;
    }

    try {
      const parsed = new URL(requestedReturnTo);
      const allowedHost = new URL(MTC_APP_URL).host;

      return parsed.host === allowedHost
        ? parsed.toString()
        : MTC_MEMBERSHIP_URL;
    } catch {
      return MTC_MEMBERSHIP_URL;
    }
  })();

  // ==========================================================
  // REQUEST MANAGEMENT
  // ==========================================================

  const requestControllerRef =
    useRef<AbortController | null>(
      null
    );

  const contactControllerRef =
    useRef<AbortController | null>(
      null
    );

  // ==========================================================
  // STORE
  // ==========================================================

  const [
    store,
    setStore,
  ] =
    useState<Storefront | null>(
      null
    );

  const [
    products,
    setProducts,
  ] =
    useState<Product[]>(
      []
    );

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    error,
    setError,
  ] =
    useState<string | null>(
      null
    );

  const [
    productLoadWarning,
    setProductLoadWarning,
  ] =
    useState<string | null>(
      null
    );

  // ==========================================================
  // FILTERS
  // ==========================================================

  const [
    search,
    setSearch,
  ] =
    useState("");

  const [
    category,
    setCategory,
  ] =
    useState("All");

  // ==========================================================
  // UI
  // ==========================================================

  const [
    mobileMenuOpen,
    setMobileMenuOpen,
  ] =
    useState(false);

  const [
    cartOpen,
    setCartOpen,
  ] =
    useState(false);

  const [
    contactOpen,
    setContactOpen,
  ] =
    useState(false);

  const [
    membershipSetupOpen,
    setMembershipSetupOpen,
  ] =
    useState(false);

  // ==========================================================
  // CONTACT
  // ==========================================================

  const [
    contactName,
    setContactName,
  ] =
    useState("");

  const [
    contactEmail,
    setContactEmail,
  ] =
    useState("");

  const [
    contactMessage,
    setContactMessage,
  ] =
    useState("");

  const [
    sendingMessage,
    setSendingMessage,
  ] =
    useState(false);

  const [
    messageSent,
    setMessageSent,
  ] =
    useState(false);

  const [
    messageError,
    setMessageError,
  ] =
    useState<string | null>(
      null
    );

  // ==========================================================
  // CART
  // ==========================================================

  const [
    cart,
    setCart,
  ] =
    useState<
      Record<
        string,
        CartLine
      >
    >({});

  const [
    checkingOut,
    setCheckingOut,
  ] =
    useState(false);

  const [
    checkoutError,
    setCheckoutError,
  ] =
    useState<string | null>(
      null
    );

  const [
    beneficiaryDrafts,
    setBeneficiaryDrafts,
  ] =
    useState<
      Record<
        string,
        BeneficiaryDraft
      >
    >({});

  // ==========================================================
  // DISCOUNTS
  // ==========================================================

  const [
    discountCode,
    setDiscountCode,
  ] =
    useState("");

  const [
    appliedDiscountCode,
    setAppliedDiscountCode,
  ] =
    useState("");

  const [
    discountMessage,
    setDiscountMessage,
  ] =
    useState<string | null>(
      null
    );

  // ==========================================================
  // LOAD STORE
  // ==========================================================

  const loadStore =
    useCallback(
      async () => {
        if (
          !slug ||
          !slug.trim()
        ) {
          setStore(null);
          setProducts([]);

          setError(
            "No store was specified."
          );

          setLoading(false);

          return;
        }

        requestControllerRef.current?.abort();

        const controller =
          new AbortController();

        requestControllerRef.current =
          controller;

        setLoading(true);

        setError(null);

        setProductLoadWarning(
          null
        );

        const safeSlug =
          slug
            .trim()
            .toLowerCase();

        let timeoutId:
          ReturnType<
            typeof setTimeout
          > | null =
          null;

        try {
          timeoutId =
            setTimeout(
              () => {
                controller.abort();
              },
              STOREFRONT_REQUEST_TIMEOUT_MS
            );

          const response =
            await fetch(
              `/api/storefront/${encodeURIComponent(
                safeSlug
              )}?t=${Date.now()}`,
              {
                method:
                  "GET",

                headers: {
                  Accept:
                    "application/json",
                },

                cache:
                  "no-store",

                signal:
                  controller.signal,
              }
            );

          const contentType =
            response.headers.get(
              "content-type"
            );

          let data:
            StorefrontApiResponse | null =
            null;

          if (
            contentType?.includes(
              "application/json"
            )
          ) {
            data =
              (await response.json()) as StorefrontApiResponse;
          } else {
            const text =
              await response.text();

            console.error(
              "[TOTS STORE] API returned a non-JSON response:",
              text.slice(
                0,
                500
              )
            );

            throw new Error(
              "The store server returned an unexpected response."
            );
          }

          if (
            !response.ok
          ) {
            throw new Error(
              data?.error ||
                "The store could not be loaded."
            );
          }

          if (
            !data?.store
          ) {
            throw new Error(
              "This store could not be found."
            );
          }

          const incomingProducts =
            Array.isArray(
              data.products
            )
              ? data.products
              : [];

          const cleanedProducts =
            incomingProducts
              .filter(
                (product) =>
                  Boolean(
                    product?.id
                  )
              )
              .filter(
                (product) =>
                  typeof product.name ===
                    "string" &&
                  Boolean(
                    product.name.trim()
                  )
              )
              // Keep normal storefront visibility rules, but explicitly restore
              // the MTC Offshore membership to the public shop. It is intentionally
              // allowed through here even if its product row is currently archived/inactive.
              .filter(
                (product) =>
                  String(product.id || "") === "9e0f2082-0000-0000-0000-000000000000" ||
                  String(product.id || "") === "9e0f2082-d795-45ab-bbc4-339f11e35365" ||
                  product.is_active !== false
              )
              .filter(
                (product) =>
                  String(product.id || "") === "9e0f2082-0000-0000-0000-000000000000" ||
                  String(product.id || "") === "9e0f2082-d795-45ab-bbc4-339f11e35365" ||
                  !product.status ||
                  product.status === "active"
              )
              // Never expose migrated / legacy MTC membership products on the
              // public storefront. Existing subscriptions are untouched; this
              // only removes the legacy products from the shop UI.
              .filter((product) => {
                // Offshore is a current special membership and should be visible
                // even if older metadata on the product contains legacy wording.
                if (String(product.id || "") === "9e0f2082-d795-45ab-bbc4-339f11e35365") {
                  return true;
                }

                // Legacy/migrated products are retained in the database for
                // existing subscriptions, but must never be purchasable from
                // the public storefront. Keep this unconditional so a route
                // alias or slug mismatch cannot accidentally expose them.
                const name = String(product.name || "").trim().toLowerCase();
                const slugValue = String(product.slug || "").trim().toLowerCase();
                const categoryValue = String(product.category || "").trim().toLowerCase();
                const sku = String(product.sku || "").trim().toLowerCase();
                const externalPlanCode = String(product.external_plan_code || "").trim().toLowerCase();

                return !(
                  categoryValue === "legacy membership" ||
                  categoryValue.includes("legacy") ||
                  name.includes("legacy") ||
                  slugValue.includes("legacy") ||
                  sku.includes("legacy") ||
                  externalPlanCode.includes("legacy")
                );
              })
              .sort(
                (
                  first,
                  second
                ) => {
                  const firstFeatured =
                    first.featured ===
                    true
                      ? 1
                      : 0;

                  const secondFeatured =
                    second.featured ===
                    true
                      ? 1
                      : 0;

                  if (
                    firstFeatured !==
                    secondFeatured
                  ) {
                    return (
                      secondFeatured -
                      firstFeatured
                    );
                  }

                  const firstOrder =
                    typeof first.sort_order ===
                    "number"
                      ? first.sort_order
                      : 999999;

                  const secondOrder =
                    typeof second.sort_order ===
                    "number"
                      ? second.sort_order
                      : 999999;

                  if (
                    firstOrder !==
                    secondOrder
                  ) {
                    return (
                      firstOrder -
                      secondOrder
                    );
                  }

                  return first.name.localeCompare(
                    second.name
                  );
                }
              );

          setStore(
            data.store
          );

          setProducts(
            cleanedProducts.filter((product) =>
              product.purchase_access !== "private" &&
              product.is_active !== false &&
              product.status !== "archived" &&
              product.status !== "draft"
            )
          );

          setProductLoadWarning(
            typeof data.productLoadWarning ===
              "string"
              ? data.productLoadWarning
              : null
          );

          setError(null);
        } catch (
          loadError: unknown
        ) {
          if (
            controller.signal.aborted
          ) {
            if (
              requestControllerRef.current !==
              controller
            ) {
              return;
            }

            setStore(null);

            setProducts([]);

            setError(
              "The store is taking longer than expected. Please try again."
            );

            return;
          }

          console.error(
            "[TOTS STORE] Storefront request failed:",
            loadError
          );

          setStore(null);

          setProducts([]);

          setError(
            loadError instanceof
              Error
              ? loadError.message
              : "We couldn't load this store right now."
          );
        } finally {
          if (
            timeoutId
          ) {
            clearTimeout(
              timeoutId
            );
          }

          if (
            requestControllerRef.current ===
            controller
          ) {
            setLoading(false);
          }
        }
      },
      [
        slug,
      ]
    );

  // ==========================================================
  // INITIAL LOAD
  // ==========================================================

  useEffect(
    () => {
      void loadStore();

      return () => {
        requestControllerRef.current?.abort();

        contactControllerRef.current?.abort();
      };
    },
    [
      loadStore,
    ]
  );

  // ==========================================================
  // CONTACT
  // ==========================================================

  async function sendContactMessage() {
    if (
      sendingMessage ||
      !store
    ) {
      return;
    }

    const name =
      contactName.trim();

    const email =
      contactEmail.trim();

    const message =
      contactMessage.trim();

    if (
      !name
    ) {
      setMessageError(
        "Please enter your name."
      );

      return;
    }

    if (
      !email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        email
      )
    ) {
      setMessageError(
        "Please enter a valid email address."
      );

      return;
    }

    if (
      !message
    ) {
      setMessageError(
        "Please enter a message."
      );

      return;
    }

    contactControllerRef.current?.abort();

    const controller =
      new AbortController();

    contactControllerRef.current =
      controller;

    setSendingMessage(true);

    setMessageError(null);

    setMessageSent(false);

    const timeoutId =
      setTimeout(
        () => {
          controller.abort();
        },
        CONTACT_REQUEST_TIMEOUT_MS
      );

    try {
      const response =
        await fetch(
          "/api/store-contact",
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",

              Accept:
                "application/json",
            },

            cache:
              "no-store",

            signal:
              controller.signal,

            body:
              JSON.stringify({
                organisationId:
                  store.organisation_id,

                storeId:
                  store.id,

                storeSlug:
                  store.slug,

                storeName:
                  store.store_name,

                name,
                email,
                message,

                source:
                  "storefront",
              }),
          }
        );

      const contentType =
        response.headers.get(
          "content-type"
        );

      let data:
        ContactApiResponse | null =
        null;

      if (
        contentType?.includes(
          "application/json"
        )
      ) {
        data =
          (await response.json()) as ContactApiResponse;
      } else {
        const text =
          await response.text();

        console.error(
          "[TOTS STORE] Contact endpoint returned non-JSON:",
          text.slice(
            0,
            500
          )
        );
      }

      if (
        !response.ok
      ) {
        throw new Error(
          data?.error ||
            data?.message ||
            "Your message could not be sent."
        );
      }

      setMessageSent(true);

      setContactName("");

      setContactEmail("");

      setContactMessage("");
    } catch (
      sendError: unknown
    ) {
      if (
        controller.signal.aborted
      ) {
        setMessageError(
          "Sending took too long. Please try again."
        );
      } else {
        setMessageError(
          sendError instanceof
            Error
            ? sendError.message
            : "Your message could not be sent."
        );
      }
    } finally {
      clearTimeout(
        timeoutId
      );

      if (
        contactControllerRef.current ===
        controller
      ) {
        setSendingMessage(false);
      }
    }
  }

  function openContactDrawer() {
    setMessageSent(false);

    setMessageError(null);

    setContactOpen(true);
  }

  // ==========================================================
  // CATEGORIES
  // ==========================================================

  const categories =
    useMemo(
      () => [
        "All",

        ...Array.from(
          new Set(
            products
              .map(
                (product) =>
                  product.category?.trim()
              )
              .filter(
                (
                  value
                ):
                  value is string =>
                    Boolean(
                      value
                    )
              )
          )
        ).sort((first, second) => {
          if (!isOrganisedTypes) {
            return first.localeCompare(second);
          }

          const order = [
            "Raffles",
            "Websites",
            "Branding",
            "Marketing",
            "Google Ads",
            "SEO",
            "Business Consultancy",
            "Additional Services",
          ];

          const firstIndex = order.indexOf(first);
          const secondIndex = order.indexOf(second);

          if (firstIndex === -1 && secondIndex === -1) return first.localeCompare(second);
          if (firstIndex === -1) return 1;
          if (secondIndex === -1) return -1;
          return firstIndex - secondIndex;
        }),
      ],
      [
        products,
      ]
    );

  const morRaffle = useMemo(() => products.find((product) =>
    String(product.slug || "").toLowerCase() === "mor-christmas-business-raffle-5-ticket"
  ), [products]);

  // ==========================================================
  // VISIBLE PRODUCTS
  // ==========================================================

  const visibleProducts =
    useMemo(
      () => {
        const query =
          search
            .trim()
            .toLowerCase();

        return products.filter(
          (product) => {
            if (
              category !==
                "All" &&
              product.category !==
                category
            ) {
              return false;
            }

            if (
              !query
            ) {
              return true;
            }

            return [
              product.name,
              product.description,
              product.category,
              product.sku,
            ]
              .filter(
                Boolean
              )
              .some(
                (value) =>
                  String(
                    value
                  )
                    .toLowerCase()
                    .includes(
                      query
                    )
              );
          }
        );
      },
      [
        products,
        search,
        category,
      ]
    );

  // ==========================================================
  // FEATURED
  // ==========================================================

  const featuredProducts =
    useMemo(
      () => {
        const explicit =
          products.filter(
            (product) =>
              product.featured ===
              true
          );

        return (
          explicit.length
            ? explicit
            : products
        ).slice(
          0,
          3
        );
      },
      [
        products,
      ]
    );


  // ==========================================================
  // CART
  // ==========================================================

  const cartLines =
    useMemo(
      () =>
        Object.values(
          cart
        ),
      [
        cart,
      ]
    );

  const cartCount =
    useMemo(
      () =>
        cartLines.reduce(
          (
            total,
            line
          ) =>
            total +
            line.quantity,
          0
        ),
      [
        cartLines,
      ]
    );

  const hasCouplesMembershipInCart =
    useMemo(
      () =>
        cartLines.some(
          (line) =>
            isCouplesMembershipProduct(
              line.product
            )
        ),
      [cartLines]
    );

  const eligibleFamilyAddonProducts =
    useMemo(
      () =>
        isMTC &&
        hasCouplesMembershipInCart
          ? products
              .filter(
                (product) =>
                  isFamilyKidsAddonProduct(
                    product
                  ) &&
                  product.is_active !== false &&
                  product.status !== "inactive"
              )
              .sort(
                (a, b) =>
                  getFamilyAddonUnitPrice(a) -
                  getFamilyAddonUnitPrice(b)
              )
          : [],
      [
        isMTC,
        hasCouplesMembershipInCart,
        products,
      ]
    );

  const getCartLineUnitPrice =
    useCallback(
      (line: CartLine) => {
        if (
          typeof line.customUnitPrice === "number" &&
          Number.isFinite(line.customUnitPrice) &&
          line.customUnitPrice > 0
        ) {
          return line.customUnitPrice;
        }

        if (
          hasCouplesMembershipInCart &&
          isFamilyKidsAddonProduct(
            line.product
          )
        ) {
          return getFamilyAddonUnitPrice(
            line.product
          );
        }

        return Number(
          line.product.price || 0
        );
      },
      [hasCouplesMembershipInCart]
    );

  const cartTotal =
    useMemo(
      () =>
        cartLines.reduce(
          (
            total,
            line
          ) =>
            total +
            getCartLineUnitPrice(
              line
            ) *
              line.quantity,
          0
        ),
      [
        cartLines,
        getCartLineUnitPrice,
      ]
    );

  const cartContainsPhysicalProduct =
    useMemo(
      () =>
        cartLines.some(
          (
            line
          ) =>
            requiresShipping(
              line.product
            )
        ),
      [
        cartLines,
      ]
    );

  const cartContainsCollectionProduct =
    useMemo(
      () =>
        cartLines.some(
          (
            line
          ) =>
            isCollectionProduct(
              line.product
            )
        ),
      [
        cartLines,
      ]
    );

  const cartContainsDigitalProduct =
    useMemo(
      () =>
        cartLines.some(
          (
            line
          ) =>
            isDigitalProduct(
              line.product
            )
        ),
      [
        cartLines,
      ]
    );

  const cartContainsServiceProduct =
    useMemo(
      () =>
        cartLines.some(
          (
            line
          ) =>
            isServiceProduct(
              line.product
            )
        ),
      [
        cartLines,
      ]
    );

  const membershipLines =
    useMemo(
      () =>
        cartLines.filter(
          (
            line
          ) =>
            isMembershipProduct(
              line.product
            )
        ),
      [
        cartLines,
      ]
    );

  const requiredBeneficiarySpecs =
    useMemo(
      () =>
        membershipLines.flatMap(
          (
            line
          ) =>
            getBeneficiarySpecs(
              line
            ).map(
              (
                spec
              ) => ({
                ...spec,
                productId:
                  line.product.id,
                productName:
                  line.product.name,
                planCode:
                  String(
                    line.product
                      .external_plan_code ||
                      ""
                  ).trim(),
              })
            )
        ),
      [
        membershipLines,
      ]
    );

  const [pendingDonationProduct, setPendingDonationProduct] = useState<Product | null>(null);
  const [pendingDonationAmount, setPendingDonationAmount] = useState("10");

  // ==========================================================
  // CART ACTIONS
  // ==========================================================

  function addToCart(
    product: Product,
    customUnitPrice?: number
  ) {
    if (product.purchase_access === "private") return;

    if (
      product.purchase_access === "contact_only" ||
      product.id === "9e0f2082-d795-45ab-bbc4-339f11e35365"
    ) {
      requestProduct(product);
      return;
    }

    if (
      isOutOfStock(
        product
      )
    ) {
      return;
    }

    const specialSlug = String(product.slug || "").toLowerCase();
    const isSpecialDonation = specialSlug === "rooted-direct-donation" || specialSlug === "rooted-christmas-market-stall";
    const minimum = specialSlug === "rooted-christmas-market-stall" ? 10 : 1;
    if (isSpecialDonation && (typeof customUnitPrice !== "number" || !Number.isFinite(customUnitPrice) || customUnitPrice < minimum || customUnitPrice > 5000 || Math.round(customUnitPrice * 100) !== customUnitPrice * 100)) {
      setPendingDonationProduct(product);
      setPendingDonationAmount(String(minimum === 10 ? 10 : 5));
      setCartOpen(false);
      return;
    }

    setCheckoutError(null);

    setCart(
      (previous) => {
        const existing =
          previous[
            product.id
          ];

        const isCustomDonation = ["rooted-direct-donation", "rooted-christmas-market-stall"].includes(String(product.slug || "").toLowerCase());
        let nextQuantity = isCustomDonation ? 1 : existing ? existing.quantity + 1 : 1;

        const available =
          getAvailableQuantity(
            product
          );

        if (
          available !==
          null
        ) {
          nextQuantity =
            Math.min(
              nextQuantity,
              Math.max(
                available,
                0
              )
            );
        }

        if (
          nextQuantity <=
          0
        ) {
          return previous;
        }

        return {
          ...previous,

          [product.id]: {
            product,

            quantity:
              nextQuantity,

            ...(typeof customUnitPrice === "number" &&
            Number.isFinite(customUnitPrice) &&
            customUnitPrice > 0
              ? {
                  customUnitPrice:
                    Number(customUnitPrice.toFixed(2)),
                }
              : existing?.customUnitPrice
                ? {
                    customUnitPrice:
                      existing.customUnitPrice,
                  }
                : {}),
          },
        };
      }
    );

    setCartOpen(true);
  }

  function requestProduct(
    product: Product
  ) {
    if (product.id === "9e0f2082-d795-45ab-bbc4-339f11e35365") {
      window.location.href =
        "mailto:moraytrainingclub@gmail.com?subject=" +
        encodeURIComponent("Offshore Membership Enquiry");
      return;
    }

    setCartOpen(false);

    setMessageSent(false);
    setMessageError(null);

    const model =
      inferSellingModel(
        product
      );

    const intro =
      model ===
      "customisable"
        ? `Hi, I'd like to customise and order "${product.name}". My customisation details are: `
        : model ===
            "request_to_order"
          ? `Hi, I'd like to request to order "${product.name}". Please can you let me know the next steps?`
          : `Hi, I'm interested in "${product.name}". Please can you send me more information?`;

    setContactMessage(
      intro
    );

    setContactOpen(true);
  }

  function setQuantity(
    productId: string,
    quantity: number
  ) {
    setCheckoutError(null);

    setCart(
      (previous) => {
        if (
          quantity <=
          0
        ) {
          const next = {
            ...previous,
          };

          delete next[
            productId
          ];

          return next;
        }

        const existing =
          previous[
            productId
          ];

        if (
          !existing
        ) {
          return previous;
        }

        let safeQuantity =
          quantity;

        const available =
          getAvailableQuantity(
            existing.product
          );

        if (
          available !==
          null
        ) {
          safeQuantity =
            Math.min(
              safeQuantity,
              Math.max(
                available,
                0
              )
            );
        }

        return {
          ...previous,

          [productId]: {
            ...existing,

            quantity:
              safeQuantity,
          },
        };
      }
    );
  }

  function removeFromCart(
    productId: string
  ) {
    setCheckoutError(null);

    setCart(
      (previous) => {
        const next = {
          ...previous,
        };

        delete next[
          productId
        ];

        return next;
      }
    );
  }

  // ==========================================================
  // MEMBERSHIP BENEFICIARIES
  // ==========================================================

  function updateBeneficiaryDraft(
    spec: BeneficiarySpec & {
      productId: string;
    },
    field:
      | "firstName"
      | "lastName"
      | "email"
      | "phone",
    value: string
  ) {
    setCheckoutError(
      null
    );

    setBeneficiaryDrafts(
      (
        previous
      ) => {
        const existing =
          previous[
            spec.key
          ];

        const base:
          BeneficiaryDraft =
          existing || {
            productId:
              spec.productId,
            slotKey:
              spec.key,
            beneficiaryType:
              spec.beneficiaryType,
            isPrimary:
              spec.isPrimary,
            firstName:
              "",
            lastName:
              "",
            email:
              "",
            phone:
              "",
            relationshipToPayer:
              spec.relationshipToPayer,
          };

        return {
          ...previous,

          [spec.key]: {
            ...base,
            [field]:
              value,
          },
        };
      }
    );
  }

  function buildCheckoutBeneficiaries() {
    const payload:
      Array<{
        productId: string;
        slotKey: string;
        beneficiaryType: BeneficiaryType;
        isPrimary: boolean;
        firstName: string;
        lastName: string;
        email: string | null;
        phone: string | null;
        relationshipToPayer: string | null;
      }> = [];

    for (
      const spec of
      requiredBeneficiarySpecs
    ) {
      const draft =
        beneficiaryDrafts[
          spec.key
        ];

      const firstName =
        String(
          draft?.firstName ||
            ""
        ).trim();

      const lastName =
        String(
          draft?.lastName ||
            ""
        ).trim();

      const email =
        String(
          draft?.email ||
            ""
        )
          .trim()
          .toLowerCase();

      const phone =
        String(
          draft?.phone ||
            ""
        ).trim();

      if (
        !firstName ||
        !lastName
      ) {
        throw new Error(
          `Enter the first and last name for ${spec.title} on ${spec.productName}.`
        );
      }

      if (
        spec.emailRequired &&
        !email
      ) {
        throw new Error(
          `Enter an email address for ${spec.title} on ${spec.productName}.`
        );
      }

      if (
        email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          email
        )
      ) {
        throw new Error(
          `Enter a valid email address for ${spec.title} on ${spec.productName}.`
        );
      }

      payload.push({
        productId:
          spec.productId,

        slotKey:
          spec.key,

        beneficiaryType:
          spec.beneficiaryType,

        isPrimary:
          spec.isPrimary,

        firstName,

        lastName,

        email:
          email ||
          null,

        phone:
          phone ||
          null,

        relationshipToPayer:
          spec.relationshipToPayer ||
          null,
      });
    }

    return payload;
  }

  // ==========================================================
  // DISCOUNT
  // ==========================================================

  function applyDiscountCode() {
    const code =
      normaliseDiscountCode(
        discountCode
      );

    setCheckoutError(null);

    setDiscountMessage(null);

    if (
      !code
    ) {
      setAppliedDiscountCode("");

      setDiscountMessage(
        "Enter a discount code first."
      );

      return;
    }

    setDiscountCode(code);

    setAppliedDiscountCode(
      code
    );

    setDiscountMessage(
      "We'll verify this code securely when you continue."
    );
  }

  function removeDiscountCode() {
    setDiscountCode("");

    setAppliedDiscountCode("");

    setDiscountMessage(null);

    setCheckoutError(null);
  }

  // ==========================================================
  // CHECKOUT
  // ==========================================================

  async function startCheckout() {
    if (
      checkingOut ||
      !store ||
      cartLines.length ===
        0
    ) {
      return;
    }

    setCheckingOut(true);

    setCheckoutError(null);

    try {
      const items =
        cartLines.map(
          (
            line
          ) => ({
            productId:
              line.product.id,

            quantity:
              line.quantity,

            ...(typeof line.customUnitPrice === "number" &&
            Number.isFinite(line.customUnitPrice) &&
            line.customUnitPrice > 0
              ? {
                  customUnitPrice:
                    line.customUnitPrice,
                }
              : {}),
          })
        );

      const resolvedDiscountCode =
        normaliseDiscountCode(
          discountCode ||
            appliedDiscountCode
        );

      const beneficiaries =
        buildCheckoutBeneficiaries();

      const response =
        await fetch(
          "/api/store-checkout",
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",

              Accept:
                "application/json",
            },

            cache:
              "no-store",

            body:
              JSON.stringify({
                storeSlug:
                  store.slug,

                items,

                discountCode:
                  resolvedDiscountCode ||
                  undefined,

                beneficiaries:
                  beneficiaries.length >
                  0
                    ? beneficiaries
                    : undefined,

                ...(isMTC
                  ? {
                      source: "mtc-app",
                      returnTo: mtcReturnUrl,
                    }
                  : {}),
              }),
          }
        );

      const contentType =
        response.headers.get(
          "content-type"
        );

      let data:
        CheckoutApiResponse | null =
        null;

      if (
        contentType?.includes(
          "application/json"
        )
      ) {
        data =
          (await response.json()) as CheckoutApiResponse;
      } else {
        const text =
          await response.text();

        console.error(
          "[TOTS STORE] Checkout returned non-JSON:",
          text.slice(
            0,
            500
          )
        );

        throw new Error(
          "Checkout returned an unexpected response."
        );
      }

      if (
        !response.ok
      ) {
        throw new Error(
          data?.error ||
            data?.message ||
            "Checkout could not be started."
        );
      }

      const checkoutUrl =
        data?.url ||
        data?.checkoutUrl ||
        data?.sessionUrl;

      if (
        !checkoutUrl
      ) {
        throw new Error(
          "Stripe checkout was created, but no checkout URL was returned."
        );
      }

      window.location.href =
        checkoutUrl;
    } catch (
      checkoutFailure: unknown
    ) {
      console.error(
        "[TOTS STORE] Checkout failed:",
        checkoutFailure
      );

      setCheckoutError(
        checkoutFailure instanceof
          Error
          ? checkoutFailure.message
          : "Checkout could not be started."
      );
    } finally {
      setCheckingOut(false);
    }
  }

  // ==========================================================
  // BRAND
  // ==========================================================

  const primary =
    normaliseColour(
      store?.accent_colour,
      "#0F3D32"
    );

  const secondary =
    `${primary}12`;

  const strongerSecondary =
    `${primary}20`;

  const storeName =
    store?.store_name ||
    store?.company_name ||
    "Online Store";

  const pageBackground =
    normaliseColour(
      store?.background_colour,
      "#f8f7f3"
    );

  const pageText =
    normaliseColour(
      store?.text_colour,
      "#1c1917"
    );

  const buttonColour =
    normaliseColour(
      store?.button_colour,
      primary
    );

  const buttonTextColour =
    normaliseColour(
      store?.button_text_colour,
      "#ffffff"
    );

  const configuredRadius =
    Math.max(
      0,
      Math.min(
        48,
        Number(
          store?.border_radius ??
          18
        ) || 18
      )
    );

  const cardStyle =
    store?.card_style ||
    "soft";

  const storeRadius =
    cardStyle ===
      "square"
      ? 0
      : configuredRadius;

  const darkTheme =
    colourLuminance(
      pageBackground
    ) <
    125;

  const storeSurface =
    darkTheme
      ? mixColours(
          pageBackground,
          "#ffffff",
          0.08
        )
      : "#ffffff";

  const storeSurfaceSoft =
    darkTheme
      ? mixColours(
          pageBackground,
          "#ffffff",
          0.13
        )
      : mixColours(
          pageBackground,
          "#ffffff",
          0.62
        );

  const storeSurfaceStrong =
    darkTheme
      ? mixColours(
          pageBackground,
          "#ffffff",
          0.18
        )
      : mixColours(
          pageBackground,
          "#000000",
          0.04
        );

  const storeMutedText =
    darkTheme
      ? mixColours(
          pageText,
          pageBackground,
          0.38
        )
      : mixColours(
          pageText,
          pageBackground,
          0.44
        );

  const storeFaintText =
    darkTheme
      ? mixColours(
          pageText,
          pageBackground,
          0.58
        )
      : mixColours(
          pageText,
          pageBackground,
          0.6
        );

  const storeBorder =
    darkTheme
      ? mixColours(
          pageBackground,
          pageText,
          0.2
        )
      : mixColours(
          pageBackground,
          pageText,
          0.14
        );

  const storeOverlay =
    darkTheme
      ? "rgba(0,0,0,0.72)"
      : "rgba(255,255,255,0.88)";

  const headingFont =
    store?.heading_font ||
    "Poppins";

  const bodyFont =
    store?.body_font ||
    "Poppins";

  const layoutStyle =
    store?.layout_style ||
    "minimal";

  const membershipLayout =
    isMTC ||
    layoutStyle ===
    "memberships";

  const showCategories =
    store?.show_categories !==
    false;

  const showSearch =
    store?.show_search !==
    false;

  const showStock =
    store?.show_stock ===
    true;

  const showPrices =
    store?.show_prices !==
    false;

  const detailProduct = detailSlug
    ? products.find((product) =>
        product.purchase_access !== "private" &&
        product.is_active !== false &&
        product.status !== "archived" &&
        product.status !== "draft" &&
        (product.slug === detailSlug || product.id === detailSlug)
      )
    : undefined;

  // ==========================================================
  // LOADING
  // ==========================================================

  if (
    loading
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f7f3] px-5">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
            <Loader2
              className="animate-spin text-stone-400"
              size={22}
            />
          </div>

          <p className="mt-5 text-[9px] font-black uppercase tracking-[0.22em] text-stone-400">
            Opening store
          </p>

          <p className="mt-2 text-xs text-stone-400">
            Getting everything ready for you.
          </p>
        </div>
      </div>
    );
  }

  // ==========================================================
  // ERROR
  // ==========================================================

  if (
    !store ||
    error
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f7f3] px-5">
        <div className="w-full max-w-lg rounded-[2rem] border border-stone-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-stone-100 text-stone-500">
            <Store
              size={22}
            />
          </div>

          <h1 className="mt-6 font-serif text-4xl italic text-stone-900">
            We couldn&apos;t open this store.
          </h1>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-stone-500">
            {error ||
              "This store could not be found."}
          </p>

          <button
            type="button"
            onClick={() =>
              void loadStore()
            }
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-stone-900 px-6 py-3.5 text-[9px] font-black uppercase tracking-[0.16em] text-white transition hover:bg-stone-800"
          >
            Try again

            <ArrowRight
              size={13}
            />
          </button>
        </div>

        <StorefrontGlobalStyles />
      </div>
    );
  }

  // ==========================================================
  // PAGE
  // ==========================================================

  return (
    <div
      className={`tots-store ${isMTC ? "mtc-app-store" : ""} min-h-screen ${
        membershipLayout
          ? "tots-store-memberships"
          : `tots-store-${layoutStyle}`
      }`}
      style={
        {
          "--brand":
            primary,
          "--store-bg":
            pageBackground,
          "--store-text":
            pageText,
          "--store-button":
            buttonColour,
          "--store-button-text":
            buttonTextColour,
          "--store-radius":
            `${storeRadius}px`,
          "--store-surface":
            storeSurface,
          "--store-surface-soft":
            storeSurfaceSoft,
          "--store-surface-strong":
            storeSurfaceStrong,
          "--store-muted":
            storeMutedText,
          "--store-faint":
            storeFaintText,
          "--store-border":
            storeBorder,
          "--store-overlay":
            storeOverlay,
          "--store-heading-font":
            headingFont,
          "--store-body-font":
            bodyFont,
          background:
            pageBackground,
          color:
            pageText,
          fontFamily:
            bodyFont,
        } as CSSProperties
      }
    >
      {store.custom_css && (
        <style
          dangerouslySetInnerHTML={{
            __html:
              store.custom_css,
          }}
        />
      )}
      <style>{`
        .tots-store {
          background: var(--store-bg);
          color: var(--store-text);
        }

        .tots-store,
        .tots-store * {
          border-color: var(--store-border);
        }

        .tots-store h1,
        .tots-store h2,
        .tots-store h3,
        .tots-store h4,
        .tots-store h5 {
          font-family: var(--store-heading-font);
          color: var(--store-text);
        }

        .tots-store p,
        .tots-store span,
        .tots-store label,
        .tots-store a,
        .tots-store button,
        .tots-store input,
        .tots-store select,
        .tots-store textarea {
          font-family: var(--store-body-font);
        }

        /* Turn the original generic white/stone storefront into the
           saved business theme without having to duplicate every component. */
        .tots-store .bg-white {
          background-color: var(--store-surface) !important;
        }

        .tots-store .bg-white\/95,
        .tots-store .bg-white\/90 {
          background-color: var(--store-overlay) !important;
        }

        .tots-store .bg-white\/55 {
          background-color: var(--store-surface-soft) !important;
          opacity: .72;
        }

        .tots-store .bg-stone-50,
        .tots-store .bg-stone-50\/70,
        .tots-store .bg-stone-100 {
          background-color: var(--store-surface-soft) !important;
        }

        .tots-store .bg-stone-900 {
          background-color: var(--store-surface-strong) !important;
        }

        .tots-store .text-stone-900,
        .tots-store .text-stone-800,
        .tots-store .text-stone-700 {
          color: var(--store-text) !important;
        }

        .tots-store .text-stone-600,
        .tots-store .text-stone-500 {
          color: var(--store-muted) !important;
        }

        .tots-store .text-stone-400,
        .tots-store .text-stone-300 {
          color: var(--store-faint) !important;
        }

        .tots-store .border-stone-100,
        .tots-store .border-stone-200,
        .tots-store .border-stone-200\/80,
        .tots-store .border-stone-300 {
          border-color: var(--store-border) !important;
        }

        .tots-store input,
        .tots-store select,
        .tots-store textarea {
          background: var(--store-surface) !important;
          color: var(--store-text) !important;
          border-color: var(--store-border) !important;
        }

        .tots-store input::placeholder,
        .tots-store textarea::placeholder {
          color: var(--store-faint) !important;
        }

        .tots-store button:not(:disabled) {
          border-color: var(--store-border);
        }

        .tots-store [class*="rounded"] {
          border-radius: var(--store-radius) !important;
        }

        .tots-store .rounded-full {
          border-radius: 9999px !important;
        }

        /* Main commerce action buttons use the saved button palette. */
        .tots-store .store-primary-action,
        .tots-store button[data-store-primary="true"],
        .tots-store a[data-store-primary="true"] {
          background: var(--store-button) !important;
          color: var(--store-button-text) !important;
          border-color: var(--store-button) !important;
        }

        /* Product cards and major storefront panels. */
        .tots-store article,
        .tots-store .store-card-radius {
          background: var(--store-surface);
          color: var(--store-text);
          border-color: var(--store-border);
          border-radius: var(--store-radius);
        }

        .tots-store article:hover {
          border-color: var(--brand);
        }

        .tots-store-memberships article {
          min-height: 100%;
        }

        .tots-store-memberships #shop [class*="grid-cols"] {
          align-items: stretch;
        }

        .tots-store-memberships header { background: rgba(0,0,0,.92) !important; }
        .tots-store-memberships #top > div { border: 0 !important; box-shadow: none !important; }
        .tots-store-memberships #top > div > div { min-height: 620px; }
        .tots-store-memberships #top h1 { font-size: clamp(4.4rem, 8vw, 8.5rem) !important; line-height: .82 !important; font-weight: 900 !important; letter-spacing: -.07em !important; text-transform: uppercase; max-width: 780px !important; }
        .tots-store-memberships #top p { font-size: 1rem !important; max-width: 580px !important; }
        .tots-store-memberships #shop { padding-top: 5rem !important; }
        .tots-store-memberships #shop h2 { font-size: clamp(3rem, 5vw, 5.5rem) !important; line-height: .9 !important; font-style: normal !important; font-weight: 900 !important; text-transform: uppercase; letter-spacing: -.05em !important; }
        /* ====================================================
           MTC APP STORE — visually behaves like part of the MTC app
        ==================================================== */
        .mtc-app-store {
          --mtc-navy: #07131f;
          --mtc-card: #0d1c2a;
          --mtc-border: rgba(255,255,255,.10);
          --mtc-gold: #c9a84c;
          background: var(--mtc-navy) !important;
          color: #f8fafc !important;
        }
        .mtc-app-store header {
          background: rgba(7,19,31,.96) !important;
          border-color: var(--mtc-border) !important;
          box-shadow: 0 10px 35px rgba(0,0,0,.18) !important;
        }
        .mtc-app-store header p,
        .mtc-app-store header a,
        .mtc-app-store header button { color: #f8fafc !important; }
        .mtc-app-store header p:last-child { color: rgba(248,250,252,.45) !important; }
        .mtc-app-store header button { background: rgba(255,255,255,.05) !important; border-color: var(--mtc-border) !important; }
        .mtc-app-store .mtc-membership-active { background: rgba(201,168,76,.12); color: var(--mtc-gold) !important; border: 1px solid rgba(201,168,76,.28); }
        .mtc-app-store .store-hero { background: var(--mtc-navy) !important; padding-top: 22px !important; padding-bottom: 34px !important; }
        .mtc-app-store #top > div { max-width: 1360px !important; border-radius: 24px !important; overflow: hidden !important; }
        .mtc-app-store #top > div > div { min-height: 0 !important; grid-template-columns: minmax(0, .92fr) minmax(420px, 1.08fr) !important; }
        .mtc-app-store #top > div > div > div:first-child { min-height: 470px !important; padding: 64px !important; position: relative; z-index: 2; }
        .mtc-app-store #top h1 { font-size: clamp(4rem, 6.2vw, 6.8rem) !important; line-height: .84 !important; max-width: 650px !important; letter-spacing: -.065em !important; }
        .mtc-app-store #top p { max-width: 600px !important; font-size: 15px !important; line-height: 1.8 !important; }
        .mtc-app-store #top .mtc-hero-trust { display: none !important; }
        .mtc-app-store #top > div > div > div:last-child { min-height: 470px !important; background: #0b1824 !important; }
        .mtc-app-store #top > div > div > div:last-child > div:last-child { padding: 0 !important; }
        .mtc-app-store #top > div > div > div:last-child > div:last-child > div { max-width: none !important; width: 100% !important; height: 100% !important; }
        .mtc-app-store #top > div > div > div:last-child > div:last-child > div > div:first-child { display: none !important; }
        .mtc-app-store #top > div > div > div:last-child img { position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important; object-fit: cover !important; filter: grayscale(1) contrast(1.06) brightness(.72) !important; }
        .mtc-app-store #top > div > div > div:last-child:after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(7,19,31,.68) 0%, rgba(7,19,31,.08) 38%, rgba(201,168,76,.10) 100%); pointer-events: none; }
        .mtc-app-store #top > div { background: var(--mtc-card) !important; border-color: var(--mtc-border) !important; box-shadow: 0 20px 60px rgba(0,0,0,.22) !important; }
        .mtc-app-store #top h1,
        .mtc-app-store #top h2,
        .mtc-app-store #top h3 { color: #f8fafc !important; }
        .mtc-app-store #top p { color: rgba(248,250,252,.58) !important; }
        .mtc-app-store #top button { background: rgba(255,255,255,.04) !important; border-color: var(--mtc-border) !important; color: #f8fafc !important; }
        .mtc-app-store #shop { background: var(--mtc-navy) !important; }
        .mtc-app-store #shop h2,
        .mtc-app-store #shop h3,
        .mtc-app-store #shop p { color: #f8fafc !important; }
        .mtc-app-store #shop p { opacity: .65; }
        .mtc-app-store .store-product-card { background: var(--mtc-card) !important; border-color: var(--mtc-border) !important; box-shadow: none !important; }
        .mtc-app-store .store-product-content { background: var(--mtc-card) !important; }
        .mtc-app-store .store-product-content h3 { color: #f8fafc !important; }
        .mtc-app-store .store-product-content p { color: rgba(248,250,252,.55) !important; }
        .mtc-app-store footer { background: #050d15 !important; border-color: var(--mtc-border) !important; color: #f8fafc !important; }
        .mtc-app-store footer p,
        .mtc-app-store footer a { color: rgba(248,250,252,.55) !important; }

        @media (max-width: 1023px) { .tots-store-memberships #top h1 { font-size: clamp(3.8rem, 15vw, 6rem) !important; } }

        @media (max-width: 1023px) {
          .mtc-app-store #top > div > div { grid-template-columns: 1fr !important; }
          .mtc-app-store #top > div > div > div:first-child { min-height: auto !important; padding: 42px 34px !important; }
          .mtc-app-store #top > div > div > div:last-child { min-height: 360px !important; }
          .mtc-app-store #top h1 { font-size: clamp(3.4rem, 14vw, 5.5rem) !important; }
        }
        @media (max-width: 640px) {
          .mtc-app-store .store-hero { padding-left: 12px !important; padding-right: 12px !important; }
          .mtc-app-store #top > div > div > div:first-child { padding: 36px 24px !important; }
          .mtc-app-store #top > div > div > div:last-child { min-height: 280px !important; }
        }

        /* ====================================================
           MTC MVP — match the member app rather than a marketing site
        ==================================================== */
        .mtc-app-store {
          --mtc-navy: #07131f;
          --mtc-panel: #0b1926;
          --mtc-panel-2: #0e2030;
          --mtc-border: rgba(255,255,255,.085);
          --mtc-muted: rgba(248,250,252,.58);
          --mtc-yellow: #f3e600;
        }
        .mtc-app-store > header > div,
        .mtc-app-store #top > div,
        .mtc-app-store #shop > div,
        .mtc-app-store footer > div {
          max-width: 1180px !important;
        }
        .mtc-app-store > header {
          height: auto !important;
          background: rgba(7,19,31,.96) !important;
          border-bottom: 1px solid var(--mtc-border) !important;
          box-shadow: none !important;
        }
        .mtc-app-store > header > div { height: 68px !important; }
        .mtc-app-store > header nav { gap: 24px !important; }
        .mtc-app-store > header nav a {
          color: rgba(248,250,252,.62) !important;
          font-size: 12px !important;
          font-weight: 700 !important;
        }
        .mtc-app-store > header nav a:hover { color: #fff !important; }
        .mtc-app-store .mtc-membership-active {
          background: rgba(243,230,0,.10) !important;
          border-color: rgba(243,230,0,.22) !important;
          color: var(--mtc-yellow) !important;
          padding: 8px 13px !important;
        }

        /* Compact in-app intro instead of a second landing page. */
        .mtc-app-store .store-hero {
          padding: 28px 24px 8px !important;
          background: var(--mtc-navy) !important;
        }
        .mtc-app-store #top > div {
          border: 1px solid var(--mtc-border) !important;
          border-radius: 20px !important;
          background: linear-gradient(135deg, #0d2030 0%, #0a1824 100%) !important;
          box-shadow: none !important;
        }
        .mtc-app-store #top > div > div {
          display: block !important;
          min-height: 0 !important;
        }
        .mtc-app-store #top > div > div > div:first-child {
          min-height: 0 !important;
          padding: 42px 46px !important;
        }
        .mtc-app-store #top > div > div > div:last-child {
          display: none !important;
        }
        .mtc-app-store #top h1 {
          margin-top: 14px !important;
          max-width: none !important;
          font-size: clamp(2.4rem, 5vw, 4.2rem) !important;
          line-height: .95 !important;
          letter-spacing: -.045em !important;
        }
        .mtc-app-store #top p {
          margin-top: 14px !important;
          max-width: 720px !important;
          color: var(--mtc-muted) !important;
          font-size: 14px !important;
          line-height: 1.65 !important;
        }
        .mtc-app-store #top a[href="#shop"] {
          margin-top: 2px !important;
          background: var(--mtc-yellow) !important;
          color: #07131f !important;
          box-shadow: none !important;
          border-radius: 12px !important;
          padding: 13px 18px !important;
          letter-spacing: .09em !important;
        }
        .mtc-app-store #top [class*="rounded-full"]:first-child {
          background: rgba(243,230,0,.10) !important;
          color: var(--mtc-yellow) !important;
          border: 1px solid rgba(243,230,0,.18) !important;
        }

        /* Membership area follows the same card language as Dashboard/Book. */
        .mtc-app-store #shop {
          padding: 34px 24px 72px !important;
          background: var(--mtc-navy) !important;
        }
        .mtc-app-store #shop h2 {
          font-size: clamp(2.25rem, 4vw, 3.6rem) !important;
          line-height: .98 !important;
          letter-spacing: -.045em !important;
          text-transform: none !important;
        }
        .mtc-app-store #shop > div > div:first-child { gap: 16px !important; }
        .mtc-app-store #shop .mt-12 { margin-top: 34px !important; }
        .mtc-app-store #shop .space-y-16 > :not([hidden]) ~ :not([hidden]) { margin-top: 48px !important; }
        .mtc-app-store #shop section > div:first-child {
          border-color: var(--mtc-border) !important;
          padding-bottom: 16px !important;
          margin-bottom: 18px !important;
        }
        .mtc-app-store #shop section > div:first-child h3 {
          margin-top: 5px !important;
          font-size: clamp(1.55rem, 3vw, 2.2rem) !important;
          line-height: 1 !important;
          text-transform: none !important;
          letter-spacing: -.035em !important;
        }
        .mtc-app-store #shop section > div:first-child p:first-child {
          color: var(--mtc-yellow) !important;
          font-size: 9px !important;
          letter-spacing: .16em !important;
        }
        .mtc-app-store #shop section > div:first-child p:last-child {
          margin-top: 8px !important;
          font-size: 13px !important;
          line-height: 1.6 !important;
        }
        .mtc-app-store #shop article {
          min-height: 340px !important;
          padding: 24px !important;
          border: 1px solid var(--mtc-border) !important;
          border-radius: 18px !important;
          background: var(--mtc-panel) !important;
          box-shadow: none !important;
          transition: transform .18s ease, border-color .18s ease, background .18s ease !important;
        }
        .mtc-app-store #shop article:hover {
          transform: translateY(-2px) !important;
          border-color: rgba(243,230,0,.25) !important;
          background: var(--mtc-panel-2) !important;
        }
        .mtc-app-store #shop article h3 {
          margin-top: 12px !important;
          font-size: clamp(1.65rem, 3vw, 2.3rem) !important;
          line-height: .98 !important;
          text-transform: none !important;
          letter-spacing: -.04em !important;
        }
        .mtc-app-store #shop article .my-7 { margin-top: 18px !important; margin-bottom: 18px !important; }
        .mtc-app-store #shop article .space-y-3 { font-size: 13px !important; color: rgba(248,250,252,.72) !important; }
        .mtc-app-store #shop article .pt-9 { padding-top: 22px !important; }
        .mtc-app-store #shop article .text-5xl { font-size: 2.25rem !important; }
        .mtc-app-store #shop article button.store-primary-action {
          margin-top: 16px !important;
          min-height: 48px !important;
          padding: 12px 15px !important;
          border-radius: 12px !important;
          background: var(--mtc-yellow) !important;
          color: #07131f !important;
          border: 0 !important;
          box-shadow: none !important;
        }
        .mtc-app-store #shop article > div.absolute {
          background: var(--mtc-yellow) !important;
          color: #07131f !important;
          border-radius: 0 17px 0 12px !important;
        }
        .mtc-app-store footer { background: #050d15 !important; }

        @media (max-width: 1023px) {
          .mtc-app-store .store-hero,
          .mtc-app-store #shop { padding-left: 18px !important; padding-right: 18px !important; }
          .mtc-app-store #top > div > div > div:first-child { padding: 34px !important; }
        }
        @media (max-width: 640px) {
          .mtc-app-store .store-hero { padding-top: 16px !important; }
          .mtc-app-store #top > div { border-radius: 16px !important; }
          .mtc-app-store #top > div > div > div:first-child { padding: 28px 22px !important; }
          .mtc-app-store #top h1 { font-size: 2.6rem !important; }
          .mtc-app-store #shop { padding-top: 26px !important; padding-bottom: 54px !important; }
          .mtc-app-store #shop article { min-height: 0 !important; padding: 21px !important; border-radius: 16px !important; }
        }

        /* ====================================================
           MEMBERSHIP CART — high contrast MTC checkout
        ==================================================== */
        .membership-cart {
          background: #0b0b0b !important;
          color: #fff !important;
          border-left: 1px solid rgba(255,255,255,.10) !important;
        }
        .membership-cart > div:first-of-type {
          padding: 28px 30px !important;
          border-color: rgba(255,255,255,.10) !important;
        }
        .membership-cart > div:first-of-type p { color: rgba(255,255,255,.48) !important; }
        .membership-cart > div:first-of-type h3 {
          color: #fff !important; font-family: var(--store-heading-font) !important;
          font-style: normal !important; font-weight: 900 !important; text-transform: uppercase;
          letter-spacing: -.04em !important;
        }
        .membership-cart > div:first-of-type button { background: #fff !important; color: #111 !important; }
        .membership-cart > div:nth-of-type(2) { padding: 22px 30px 8px !important; }
        .membership-cart > div:nth-of-type(2) > div > div {
          background: #151515 !important; border: 1px solid rgba(255,255,255,.10) !important;
          padding: 18px !important; border-radius: 0 !important;
        }
        .membership-cart > div:nth-of-type(2) > div > div > div > div:first-child {
          background: #0b0b0b !important; border: 1px solid rgba(255,255,255,.10) !important;
          width: 78px !important; height: 92px !important; border-radius: 0 !important;
        }
        .membership-cart > div:nth-of-type(2) p { color: rgba(255,255,255,.58) !important; }
        .membership-cart > div:nth-of-type(2) p.text-xs {
          color: #fff !important; font-size: 15px !important; line-height: 1.25 !important;
          font-weight: 900 !important; text-transform: uppercase; letter-spacing: -.015em; white-space: normal !important;
        }
        .membership-cart > div:nth-of-type(2) .font-serif {
          color: #fff !important; font-family: var(--store-heading-font) !important; font-style: normal !important; font-weight: 900 !important;
        }
        .membership-cart > div:nth-of-type(2) button { background: #0b0b0b !important; color: #fff !important; border-color: rgba(255,255,255,.12) !important; }
        .membership-cart-footer {
          margin-top: 10px !important; padding: 22px 30px 28px !important;
          background: #0b0b0b !important; border-color: rgba(255,255,255,.10) !important;
        }
        .membership-cart-footer > div:first-child {
          padding: 0 !important; border: 0 !important; background: transparent !important;
        }
        .membership-cart-footer > div:first-child > div:first-child { cursor: default; }
        .membership-cart-footer input { background: #151515 !important; color: #fff !important; border: 1px solid rgba(255,255,255,.12) !important; }
        .membership-cart-footer input::placeholder { color: rgba(255,255,255,.35) !important; }
        .membership-cart-footer > div:nth-child(2) {
          background: transparent !important; border: 0 !important; padding: 12px 0 0 !important;
        }
        .membership-cart-footer > div:nth-child(2) > div { background: transparent !important; padding: 0 !important; }
        .membership-cart-footer > div:nth-child(2) p { color: rgba(255,255,255,.48) !important; }
        .membership-cart-footer .border-t { border-color: rgba(255,255,255,.12) !important; }
        .membership-cart-footer strong {
          color: #fff !important; font-family: var(--store-heading-font) !important; font-style: normal !important; font-weight: 900 !important;
        }
        .membership-cart-footer .store-primary-action {
          min-height: 56px !important; background: var(--store-button) !important; color: var(--store-button-text) !important;
          border: 0 !important; border-radius: 0 !important; font-size: 10px !important; letter-spacing: .18em !important;
        }
        .membership-cart-footer > div:last-child { color: rgba(255,255,255,.38) !important; }
        @media (max-width: 640px) {
          .membership-cart > div:first-of-type,
          .membership-cart > div:nth-of-type(2),
          .membership-cart-footer { padding-left: 20px !important; padding-right: 20px !important; }
        }

        /* ====================================================
           MTC APP THEME — light member-app styling
        ==================================================== */
        .mtc-app-store {
          --mtc-bg: #f5f5f3;
          --mtc-surface: #ffffff;
          --mtc-surface-soft: #f8f8f6;
          --mtc-text: #171717;
          --mtc-muted-light: #6b6b68;
          --mtc-line: #e6e6e2;
          --mtc-yellow: #f4e600;
          --store-bg: var(--mtc-bg) !important;
          --store-text: var(--mtc-text) !important;
          --store-surface: var(--mtc-surface) !important;
          --store-surface-soft: var(--mtc-surface-soft) !important;
          --store-surface-strong: #efefec !important;
          --store-muted: var(--mtc-muted-light) !important;
          --store-faint: #969691 !important;
          --store-border: var(--mtc-line) !important;
          background: var(--mtc-bg) !important;
          color: var(--mtc-text) !important;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
        }
        .mtc-app-store, .mtc-app-store * { border-color: var(--mtc-line); }
        .mtc-app-store > header { background: rgba(255,255,255,.96) !important; border-bottom: 1px solid var(--mtc-line) !important; box-shadow: none !important; }
        .mtc-app-store > header p, .mtc-app-store > header a, .mtc-app-store > header button { color: var(--mtc-text) !important; }
        .mtc-app-store > header p:last-child { color: #8a8a86 !important; }
        .mtc-app-store > header button { background: #fff !important; border-color: var(--mtc-line) !important; box-shadow: none !important; }
        .mtc-app-store > header nav a { color: #696965 !important; }
        .mtc-app-store > header nav a:hover { color: #111 !important; }
        .mtc-app-store .mtc-membership-active { background: #111 !important; border-color: #111 !important; color: #fff !important; }
        .mtc-app-store .store-hero { background: var(--mtc-bg) !important; }
        .mtc-app-store #top > div { background: #fff !important; border: 1px solid var(--mtc-line) !important; box-shadow: 0 1px 2px rgba(0,0,0,.03) !important; }
        .mtc-app-store #top h1, .mtc-app-store #top h2, .mtc-app-store #top h3 { color: var(--mtc-text) !important; font-family: inherit !important; }
        .mtc-app-store #top p { color: var(--mtc-muted-light) !important; }
        .mtc-app-store #top [class*="rounded-full"]:first-child { background: #fffbea !important; color: #6d6500 !important; border-color: #eee59a !important; }
        .mtc-app-store #top a[href="#shop"] { background: #111 !important; color: #fff !important; border-radius: 12px !important; }
        .mtc-app-store #shop { background: var(--mtc-bg) !important; }
        .mtc-app-store #shop h2, .mtc-app-store #shop h3 { color: var(--mtc-text) !important; font-family: inherit !important; }
        .mtc-app-store #shop p { color: var(--mtc-muted-light) !important; opacity: 1 !important; }
        .mtc-app-store #shop section > div:first-child { border-color: var(--mtc-line) !important; }
        .mtc-app-store #shop section > div:first-child p:first-child { color: #777300 !important; }
        .mtc-app-store #shop article { background: #fff !important; border-color: var(--mtc-line) !important; color: var(--mtc-text) !important; box-shadow: 0 1px 2px rgba(0,0,0,.025) !important; }
        .mtc-app-store #shop article:hover { background: #fff !important; border-color: #d4d4cf !important; box-shadow: 0 10px 28px rgba(0,0,0,.055) !important; }
        .mtc-app-store #shop article h3, .mtc-app-store #shop article strong { color: var(--mtc-text) !important; font-family: inherit !important; }
        .mtc-app-store #shop article p, .mtc-app-store #shop article li, .mtc-app-store #shop article span { color: var(--mtc-muted-light); }
        .mtc-app-store #shop article svg { color: #8c8500 !important; }
        .mtc-app-store #shop article button.store-primary-action { background: #111 !important; color: #fff !important; border-radius: 12px !important; }
        .mtc-app-store #shop article button.store-primary-action svg { color: #fff !important; }
        .mtc-app-store #shop article > div.absolute { background: var(--mtc-yellow) !important; color: #111 !important; }
        .mtc-app-store footer { background: #fff !important; border-color: var(--mtc-line) !important; color: var(--mtc-text) !important; }
        .mtc-app-store footer p, .mtc-app-store footer a { color: var(--mtc-muted-light) !important; }

        /* MTC basket / checkout drawer */
        .mtc-app-store .membership-cart { background: #fff !important; color: var(--mtc-text) !important; border-left: 1px solid var(--mtc-line) !important; }
        .mtc-app-store .membership-cart > div:first-of-type { border-color: var(--mtc-line) !important; }
        .mtc-app-store .membership-cart > div:first-of-type p { color: var(--mtc-muted-light) !important; }
        .mtc-app-store .membership-cart > div:first-of-type h3 { color: var(--mtc-text) !important; font-family: inherit !important; text-transform: none !important; }
        .mtc-app-store .membership-cart > div:first-of-type button { background: #f4f4f1 !important; color: #111 !important; }
        .mtc-app-store .membership-cart > div:nth-of-type(2) > div > div { background: #f8f8f6 !important; border-color: var(--mtc-line) !important; }
        .mtc-app-store .membership-cart > div:nth-of-type(2) > div > div > div > div:first-child { background: #fff !important; border-color: var(--mtc-line) !important; }
        .mtc-app-store .membership-cart > div:nth-of-type(2) p { color: var(--mtc-muted-light) !important; }
        .mtc-app-store .membership-cart > div:nth-of-type(2) p.text-xs, .mtc-app-store .membership-cart > div:nth-of-type(2) .font-serif { color: var(--mtc-text) !important; font-family: inherit !important; text-transform: none !important; }
        .mtc-app-store .membership-cart > div:nth-of-type(2) button { background: #fff !important; color: #111 !important; border-color: var(--mtc-line) !important; }
        .mtc-app-store .membership-cart-footer { background: #fff !important; border-color: var(--mtc-line) !important; }
        .mtc-app-store .membership-cart-footer input { background: #fff !important; color: #111 !important; border-color: var(--mtc-line) !important; }
        .mtc-app-store .membership-cart-footer input::placeholder { color: #9a9a95 !important; }
        .mtc-app-store .membership-cart-footer p, .mtc-app-store .membership-cart-footer > div:last-child { color: var(--mtc-muted-light) !important; }
        .mtc-app-store .membership-cart-footer strong { color: var(--mtc-text) !important; font-family: inherit !important; }
        .mtc-app-store .membership-cart-footer .border-t { border-color: var(--mtc-line) !important; }
        .mtc-app-store .membership-cart-footer .store-primary-action { background: #111 !important; color: #fff !important; border-radius: 12px !important; }

        /* MTC membership hub: explicit accessible contrast.
           These rules intentionally override broad storefront typography
           rules so text can never become dark on the dark hub cards. */
        .mtc-app-store .mtc-hub-card {
          isolation: isolate;
          box-shadow: 0 18px 45px rgba(15, 23, 42, .12);
        }
        .mtc-app-store .mtc-hub-card--memberships {
          background: #102535 !important;
          color: #FFFFFF !important;
        }
        .mtc-app-store .mtc-hub-card--rooted {
          background: #315B45 !important;
          color: #FFFFFF !important;
        }
        .mtc-app-store .mtc-hub-card .mtc-hub-title {
          color: #FFFFFF !important;
        }
        .mtc-app-store .mtc-hub-card .mtc-hub-copy {
          color: #F2F5F3 !important;
          opacity: 1 !important;
        }
        .mtc-app-store .mtc-hub-card--memberships > div > span:first-child {
          color: #FFF45C !important;
          background: rgba(243, 230, 0, .12) !important;
          border-color: rgba(255, 244, 92, .55) !important;
        }
        .mtc-app-store .mtc-hub-card--rooted > div > span:first-child {
          color: #F1FF9A !important;
          background: rgba(255,255,255,.12) !important;
          border-color: rgba(255,255,255,.34) !important;
        }
        .mtc-app-store .mtc-hub-card--memberships .mtc-hub-cta {
          background: #F3E600 !important;
          color: #07131F !important;
        }
        .mtc-app-store .mtc-hub-card--rooted .mtc-hub-cta {
          background: #DDF247 !important;
          color: #173023 !important;
        }
        .mtc-app-store .mtc-hub-card .mtc-hub-cta svg {
          color: currentColor !important;
        }
        .mtc-app-store .mtc-hub-card:hover {
          box-shadow: 0 24px 58px rgba(15, 23, 42, .18);
        }

        /* =====================================================
           ACCESSIBILITY
           ===================================================== */
        .mtc-app-store :is(a, button, input, select, textarea):focus-visible {
          outline: 3px solid #1d4ed8 !important;
          outline-offset: 3px !important;
          box-shadow: 0 0 0 2px #ffffff !important;
        }

        .mtc-app-store button:disabled {
          cursor: not-allowed !important;
        }

        .mtc-app-store .rooted-kicker,
        .mtc-app-store .rooted-meta {
          font-size: 12px !important;
          line-height: 1.4 !important;
        }

        .mtc-app-store .rooted-body {
          color: #3f4a43 !important;
        }

        .mtc-app-store .rooted-on-dark {
          color: #ffffff !important;
        }

        .mtc-app-store .rooted-on-dark-muted {
          color: #e5eee8 !important;
        }

        .mtc-app-store .rooted-on-lime {
          color: #173023 !important;
        }

        /* Rooted storefront contrast + interaction accessibility */
        .mtc-app-store #rooted-fundraising button,
        .mtc-app-store #rooted-fundraising a {
          min-height: 44px;
        }

        .mtc-app-store #rooted-fundraising button:not(:disabled):hover {
          filter: brightness(.94);
        }

        .mtc-app-store #rooted-fundraising button:disabled {
          opacity: .55 !important;
          color: #ffffff !important;
        }

        .mtc-app-store #rooted-fundraising .store-primary-action {
          background: #315B45 !important;
          color: #FFFFFF !important;
          border: 1px solid #244535 !important;
        }

        .mtc-app-store #rooted-fundraising .store-primary-action svg {
          color: #FFFFFF !important;
        }

        .mtc-app-store #rooted-drinks article p {
          color: #4B5560 !important;
        }

        .mtc-app-store #rooted-drinks article h5 {
          color: #171717 !important;
        }

        .mtc-app-store #rooted-drinks img {
          max-width: 100%;
        }

        @media (forced-colors: active) {
          .mtc-app-store :is(a, button, input, select, textarea):focus-visible {
            outline: 3px solid Highlight !important;
          }

          .mtc-app-store #rooted-fundraising .store-primary-action {
            border: 2px solid ButtonText !important;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .mtc-app-store *,
          .mtc-app-store *::before,
          .mtc-app-store *::after {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
          }
        }

        /* ====================================================
           MINIMAL — editorial, calm and premium
        ==================================================== */
        .tots-store-minimal header {
          border-bottom: 1px solid var(--store-border) !important;
          box-shadow: 0 1px 0 rgba(0,0,0,.02);
        }
        .tots-store-minimal .store-hero { padding-top: 2.25rem !important; padding-bottom: 3.25rem !important; }
        .tots-store-minimal #top > div {
          max-width: 1280px !important;
          box-shadow: 0 24px 80px rgba(28,25,23,.07) !important;
          border-color: var(--store-border) !important;
        }
        .tots-store-minimal #top > div > div { grid-template-columns: 1.02fr .98fr !important; }
        .tots-store-minimal #top > div > div > div:first-child { min-height: 520px !important; }
        .tots-store-minimal #top h1 {
          font-size: clamp(3.1rem,5.3vw,5.9rem) !important;
          line-height: .94 !important;
          letter-spacing: -.055em !important;
          max-width: 760px !important;
        }
        .tots-store-minimal #top p { font-size: 1rem !important; line-height: 1.8 !important; max-width: 610px !important; }
        .tots-store-minimal #top > div > div > div:last-child:after {
          content: ""; position: absolute; inset: 0; pointer-events: none;
          background: linear-gradient(135deg, transparent 35%, color-mix(in srgb, var(--brand) 12%, transparent));
        }
        .tots-store-minimal #shop { padding-top: 5rem !important; }
        .tots-store-minimal #shop h2 { font-size: clamp(2.7rem,4vw,4.6rem) !important; line-height: .98 !important; letter-spacing: -.045em !important; }
        .tots-store-minimal .store-product-card {
          border-width: 1px !important; box-shadow: none !important; transform: none !important;
          transition: transform .35s ease, box-shadow .35s ease, border-color .35s ease !important;
        }
        .tots-store-minimal .store-product-card:hover { transform: translateY(-5px) !important; box-shadow: 0 24px 60px rgba(28,25,23,.09) !important; }
        .tots-store-minimal .store-product-image { aspect-ratio: 1 / 1 !important; }
        .tots-store-minimal .store-product-content { padding: 1.5rem !important; }
        .tots-store-minimal .store-product-content h3 { font-size: 1.05rem !important; line-height: 1.35 !important; }

        /* ====================================================
           CLASSIC — confident modern independent shop
        ==================================================== */
        .tots-store-classic header { box-shadow: 0 10px 35px rgba(0,0,0,.05); }
        .tots-store-classic .store-hero { padding-top: 1.25rem !important; padding-bottom: 2.25rem !important; }
        .tots-store-classic #top > div { max-width: 1440px !important; border: 0 !important; box-shadow: none !important; }
        .tots-store-classic #top > div > div { grid-template-columns: .9fr 1.1fr !important; }
        .tots-store-classic #top > div > div > div:first-child { min-height: 570px !important; }
        .tots-store-classic #top h1 { font-size: clamp(3.5rem,6vw,6.8rem) !important; line-height: .9 !important; letter-spacing: -.06em !important; }
        .tots-store-classic #top p { font-size: 1rem !important; line-height: 1.75 !important; }
        .tots-store-classic #top > div > div > div:last-child { min-height: 570px !important; }
        .tots-store-classic #top > div > div > div:last-child img { transform: scale(1.02); }
        .tots-store-classic #shop { padding-top: 5.5rem !important; }
        .tots-store-classic #shop h2 { font-size: clamp(3rem,4.8vw,5.4rem) !important; line-height: .92 !important; letter-spacing: -.05em !important; }
        .tots-store-classic .store-product-card { box-shadow: 0 12px 34px rgba(0,0,0,.055); }
        .tots-store-classic .store-product-card:hover { box-shadow: 0 28px 70px rgba(0,0,0,.13) !important; }
        .tots-store-classic .store-product-image { aspect-ratio: 4 / 3 !important; }
        .tots-store-classic .store-product-content { padding: 1.6rem !important; }
        .tots-store-classic .store-product-content h3 { font-size: 1.1rem !important; line-height: 1.35 !important; }

        @media (max-width: 1023px) {
          .tots-store-minimal #top > div > div,
          .tots-store-classic #top > div > div { grid-template-columns: 1fr !important; }
          .tots-store-minimal #top > div > div > div:first-child,
          .tots-store-classic #top > div > div > div:first-child { min-height: auto !important; }
          .tots-store-classic #top h1, .tots-store-minimal #top h1 { font-size: clamp(3rem,12vw,5rem) !important; }
        }
      `}</style>

      {/* =====================================================
          ANNOUNCEMENT
      ===================================================== */}

      <div
        className={`${membershipLayout ? "hidden" : ""} px-4 py-2.5 text-center text-[8px] font-black uppercase tracking-[0.2em] text-white`}
        style={{
          background:
            buttonColour,
          color:
            buttonTextColour,
        }}
      >
        {store.announcement ||
          "Shop securely with us online"}
      </div>

      {/* =====================================================
          HEADER
      ===================================================== */}

      <header className="sticky top-0 z-40 border-b border-stone-200/80 backdrop-blur-xl" style={{ background: `${pageBackground}F2` }}>
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

          <button
            type="button"
            aria-label="Open menu"
            onClick={() =>
              setMobileMenuOpen(
                true
              )
            }
            className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white lg:hidden"
          >
            <Menu
              size={16}
            />
          </button>

          <a
            href={isMTC ? MTC_APP_URL : "#top"}
            className="flex min-w-0 items-center gap-3 no-underline"
          >
            {store.logo_url ? (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-white">
                <img
                  src={
                    store.logo_url
                  }
                  alt={`${storeName} logo`}
                  className="h-full w-full object-contain p-1"
                />
              </div>
            ) : (
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
                style={{
                  background:
                    primary,
                }}
              >
                <Store
                  size={17}
                />
              </div>
            )}

            <div className="min-w-0">
              <p className="truncate text-sm font-black tracking-[-0.01em] text-stone-900">
                {
                  storeName
                }
              </p>

              <p className="mt-0.5 hidden text-[9px] text-stone-400 sm:block">
                {isMTC ? "Membership Store" : "Online store"}
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-7 lg:flex">
            {isMTC ? (
              <>
                <a href={MTC_APP_URL} className="text-xs font-semibold no-underline transition">Home</a>
                <a href={`${MTC_APP_URL}/book`} className="text-xs font-semibold no-underline transition">Book</a>
                <a href={`${MTC_APP_URL}/prs`} className="text-xs font-semibold no-underline transition">Progress</a>
                <a href={`${MTC_APP_URL}/account`} className="text-xs font-semibold no-underline transition">Account</a>
                <a href={mtcReturnUrl} className="text-xs font-semibold no-underline transition">Membership</a>
                <a
                  href={mtcStoreBaseUrl}
                  aria-current={mtcView === "hub" ? "page" : undefined}
                  className={`rounded-full px-4 py-2 text-xs font-black no-underline ${
                    mtcView === "hub" ? "mtc-membership-active" : ""
                  }`}
                >
                  Membership Hub
                </a>
                <a
                  href={mtcMembershipsStoreUrl}
                  aria-current={mtcView === "memberships" ? "page" : undefined}
                  className={`rounded-full px-4 py-2 text-xs font-black no-underline ${
                    mtcView === "memberships" ? "mtc-membership-active" : ""
                  }`}
                >
                  Memberships
                </a>
                <a
                  href={mtcGiftsStoreUrl}
                  aria-current={mtcView === "gifts" ? "page" : undefined}
                  className={`rounded-full px-4 py-2 text-xs font-black no-underline ${
                    mtcView === "gifts" ? "mtc-membership-active" : ""
                  }`}
                >
                  Gift Vouchers
                </a>
                <a
                  href={mtcRootedStoreUrl}
                  aria-current={mtcView === "rooted" ? "page" : undefined}
                  className={`rounded-full px-4 py-2 text-xs font-black no-underline ${
                    mtcView === "rooted" ? "mtc-membership-active" : ""
                  }`}
                >
                  Rooted
                </a>
              </>
            ) : (
              <>
                <a href="#shop" className="text-xs font-semibold text-stone-500 no-underline transition hover:text-stone-900">Shop</a>
                {featuredProducts.length > 0 && (
                  <a href="#featured" className="text-xs font-semibold text-stone-500 no-underline transition hover:text-stone-900">Featured</a>
                )}
                <a href="#about" className="text-xs font-semibold text-stone-500 no-underline transition hover:text-stone-900">About</a>
                <button type="button" onClick={openContactDrawer} className="text-xs font-semibold text-stone-500 transition hover:text-stone-900">Contact</button>
              </>
            )}
          </nav>

          <button
            type="button"
            aria-label={`Open basket with ${cartCount} items`}
            onClick={() =>
              setCartOpen(
                true
              )
            }
            className="relative flex h-11 items-center gap-2 rounded-full border border-stone-200 bg-white px-4 text-xs font-bold text-stone-700 shadow-sm transition hover:border-stone-300 hover:shadow-md"
          >
            <ShoppingBag
              size={15}
            />

            <span className="hidden sm:inline">
              Basket
            </span>

            {cartCount >
              0 && (
              <span
                className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[8px] font-black text-white"
                style={{
                  background:
                    primary,
                }}
              >
                {
                  cartCount
                }
              </span>
            )}
          </button>
        </div>
      </header>

      {/* =====================================================
          MOBILE MENU
      ===================================================== */}

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[150] bg-stone-950/40 backdrop-blur-sm lg:hidden">

          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0"
            onClick={() =>
              setMobileMenuOpen(
                false
              )
            }
          />

          <aside
            className="absolute left-0 top-0 h-full w-[88%] max-w-sm p-6 shadow-2xl"
            style={{
              background:
                storeSurface,
              color:
                pageText,
            }}
          >

            <div className="flex items-center justify-between">
              <p className="text-sm font-black text-stone-900">
                {
                  storeName
                }
              </p>

              <button
                type="button"
                onClick={() =>
                  setMobileMenuOpen(
                    false
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-100"
              >
                <X
                  size={15}
                />
              </button>
            </div>

            <div className="mt-8 space-y-2">

              <MobileMenuLink
                href="#shop"
                label="Shop everything"
                onClick={() =>
                  setMobileMenuOpen(
                    false
                  )
                }
              />

              {isMTC && (
                <>
                  <MobileMenuLink
                    href={MTC_MEMBERSHIP_URL}
                    label="Back to MTC App"
                    onClick={() =>
                      setMobileMenuOpen(false)
                    }
                  />
                  <MobileMenuLink
                    href={mtcStoreBaseUrl}
                    label="Membership Hub"
                    onClick={() =>
                      setMobileMenuOpen(false)
                    }
                  />
                  <MobileMenuLink
                    href={mtcMembershipsStoreUrl}
                    label="View Memberships"
                    onClick={() =>
                      setMobileMenuOpen(false)
                    }
                  />
                  <MobileMenuLink
                    href={mtcRootedStoreUrl}
                    label="Support Rooted"
                    onClick={() =>
                      setMobileMenuOpen(false)
                    }
                  />
                </>
              )}

              {featuredProducts.length >
                0 && (
                <MobileMenuLink
                  href="#featured"
                  label="Featured"
                  onClick={() =>
                    setMobileMenuOpen(
                      false
                    )
                  }
                />
              )}

              <MobileMenuLink
                href="#about"
                label="About us"
                onClick={() =>
                  setMobileMenuOpen(
                    false
                  )
                }
              />

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(
                    false
                  );

                  openContactDrawer();
                }}
                data-store-primary="true"
                className="store-primary-action mt-4 flex w-full items-center justify-between rounded-2xl px-4 py-4 text-left text-sm font-bold"
                style={{
                  background:
                    primary,
                }}
              >
                Get in touch

                <MessageCircle
                  size={15}
                />
              </button>
            </div>

          </aside>
        </div>
      )}

      {/* MOR. Christmas campaign — full-width feature above the shop hero. */}
      {isOrganisedTypes && morRaffle && !membershipLayout && (
        <section aria-labelledby="mor-christmas-title" className="w-full bg-[#380C16] text-[#F7EFE6]">
          <div className="relative isolate mx-auto grid max-w-[1600px] overflow-hidden lg:min-h-[570px] lg:grid-cols-[1.15fr_.85fr]">
            <div className="pointer-events-none absolute -left-32 -top-44 h-[420px] w-[420px] rounded-full bg-[#A75D69]/20 blur-[110px]" />
            <div className="relative z-10 flex flex-col justify-center px-6 py-14 sm:px-12 sm:py-20 lg:px-20 lg:py-24">
              <div className="mb-8 flex flex-wrap items-center gap-3">
                <span className="rounded-full border border-[#F7EFE6]/30 px-4 py-2 text-[10px] font-bold uppercase tracking-[.22em] text-[#F7EFE6]">MOR. Christmas 2026</span>
                <span className="text-[10px] uppercase tracking-[.18em] text-[#E9C7C6]">Three winners · Three business prizes</span>
              </div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[.3em] text-[#E9C7C6]">A little something for your big ideas</p>
              <h2 id="mor-christmas-title" className="!text-[#F7EFE6] text-[clamp(3.2rem,7vw,7rem)] leading-[.94] tracking-[-.055em]" style={{fontFamily:'Georgia, "Times New Roman", serif'}}>
                Give your business <span className="italic font-normal text-[#E9C7C6]">more.</span>
              </h2>
              <p className="mt-7 max-w-xl text-base leading-8 !text-[#F7EFE6]/85 sm:text-lg">Our Christmas business giveaway features three prizes worth a combined <strong className="text-[#F7EFE6]">£2,240</strong> — a website makeover, a business breakthrough and a brand transformation.</p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <a href="#mor-raffle-details" className="inline-flex items-center gap-3 rounded-full bg-[#F7EFE6] px-7 py-4 text-xs font-extrabold uppercase tracking-[.13em] !text-[#380C16] no-underline transition hover:-translate-y-1 hover:bg-white">Explore the prizes <ArrowRight size={16}/></a>
                <a href="#shop" className="inline-flex items-center gap-2 rounded-full border border-[#F7EFE6]/40 px-7 py-4 text-xs font-bold uppercase tracking-[.12em] !text-[#F7EFE6] no-underline transition hover:bg-white/10">Explore MOR. services</a>
              </div>
              <p className="mt-7 text-xs !text-[#E9C7C6]">£5 per ticket · Three separate winning businesses · Draw planned for 24 December</p>
            </div>
            <div className="relative flex min-h-[340px] items-center justify-center overflow-hidden bg-gradient-to-br from-[#57212B] via-[#380C16] to-[#21070D] px-6 py-12 sm:px-12 lg:min-h-full">
              <div className="pointer-events-none absolute inset-0 opacity-40" style={{backgroundImage:'radial-gradient(circle at 25% 20%, #d4a7a2 0 1px, transparent 2px), radial-gradient(circle at 80% 65%, #d4a7a2 0 1px, transparent 2px)',backgroundSize:'75px 90px'}} />
              <div className="relative w-full max-w-[470px] border border-[#E9C7C6]/35 bg-[#F7EFE6] p-5 text-[#380C16] shadow-[0_40px_110px_rgba(0,0,0,.35)] sm:p-8" style={{transform:'rotate(-2deg)'}}>
                <div className="flex items-center justify-between border-b border-[#380C16]/20 pb-5"><span className="font-serif text-4xl tracking-[-.06em]">MOR.</span><Sparkles size={24}/></div>
                <p className="mt-7 text-[10px] font-bold uppercase tracking-[.23em]">The Christmas business raffle</p>
                <p className="mt-3 font-serif text-5xl leading-none sm:text-6xl">3 prizes.<br/><span className="italic">3 winners.</span></p>
                <div className="mt-8 space-y-4 border-t border-[#380C16]/20 pt-6">
                  <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">01 / Website Makeover</span><span className="font-serif text-xl">£995</span></div>
                  <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">02 / Business Breakthrough</span><span className="font-serif text-xl">£750</span></div>
                  <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">03 / Brand Transformation</span><span className="font-serif text-xl">£495</span></div>
                </div>
                <div className="mt-8 flex items-center justify-between border-t border-[#380C16]/20 pt-5"><span className="text-[10px] font-bold uppercase tracking-[.15em]">Total prize value</span><span className="font-serif text-3xl">£2,240</span></div>
              </div>
            </div>
          </div>
        </section>
      )}
      {isOrganisedTypes && morRaffle && !membershipLayout && (
        <section id="mor-raffle-details" className="scroll-mt-28 border-b border-[#380C16]/10 bg-[#F7EFE6] px-5 py-8 sm:px-8">
          <div className="mx-auto flex max-w-[1360px] flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#8A4551]">Christmas business raffle</p><h3 className="mt-2 font-serif text-2xl text-[#380C16] sm:text-3xl">One ticket. A chance at one of three prizes.</h3><p className="mt-2 max-w-2xl text-sm leading-6 text-[#6D4C50]">Entries are £5 each. Ticket sales are planned to close 23 December, with three separate winners announced on Christmas Eve. Terms and eligibility apply.</p></div>
            <button type="button" onClick={() => requestProduct(morRaffle)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#380C16] px-7 py-4 text-xs font-bold uppercase tracking-[.12em] text-white transition hover:bg-[#5C1A28]">Enquire about the raffle <ArrowRight size={16}/></button>
          </div>
        </section>
      )}

      {/* =====================================================
          HERO
      ===================================================== */}

      <section
        id="top"
        className="store-hero px-4 pb-8 pt-5 sm:px-6 lg:px-8 lg:pt-7"
      >
        <div className="mx-auto max-w-[1360px] overflow-hidden border shadow-[0_16px_50px_rgba(0,0,0,0.12)]" style={{ borderRadius: `${storeRadius}px`, background: storeSurface, borderColor: storeBorder }}>

          <div className="grid lg:grid-cols-[1.08fr_.92fr]">

            <div className="flex min-h-[490px] items-center p-7 sm:p-10 lg:p-14 xl:p-16">

              <div className="max-w-2xl">

                <div
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[8px] font-black uppercase tracking-[0.18em]"
                  style={{
                    background:
                      strongerSecondary,

                    color:
                      primary,
                  }}
                >
                  <Sparkles
                    size={11}
                  />

                  {isMTC ? "MORAY TRAINING CLUB" : membershipLayout ? "BUILT FOR YOUR TRAINING" : <>Welcome to{" "}{storeName}</>}
                </div>

                <h1 className="mt-6 max-w-[720px] text-[3.4rem] font-semibold leading-[0.92] tracking-[-0.035em] sm:text-6xl lg:text-[4.5rem]" style={{ fontFamily: headingFont, color: pageText }}>
                  {isMTC ? "TRAIN YOUR WAY." : membershipLayout ? "TRAIN YOUR WAY." : (store.hero_title || `Everything you need, all in one place.`)}
                </h1>

                <p className="mt-6 max-w-xl text-sm leading-7 text-stone-500 sm:text-[15px]">
                  {isMTC ? "From flexible weekly training to unlimited access — choose your membership and manage everything through your MTC account." : membershipLayout ? "Choose a membership that fits how you train — from weekly sessions to unlimited access." : isOrganisedTypes ? "Websites, marketing, branding and practical business support — all in one place." : (store.hero_text || store.store_description || `Explore products and services from ${storeName}.`)}
                </p>

                <div className="mt-8 flex flex-wrap gap-3">

                  <a
                    href="#shop"
                    className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[9px] font-black uppercase tracking-[0.16em] text-white no-underline shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    style={{
                      background:
                        buttonColour,
                      color:
                        buttonTextColour,
                    }}
                  >
                    {membershipLayout ? "Explore memberships" : isOrganisedTypes ? "Explore our services" : "Shop now"}

                    <ArrowRight
                      size={13}
                    />
                  </a>

                  {!isMTC && (
                    <button
                      type="button"
                      onClick={openContactDrawer}
                      className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-6 py-3.5 text-[9px] font-black uppercase tracking-[0.16em] text-stone-600 transition hover:border-stone-300 hover:bg-stone-50"
                    >
                      Ask a question
                    </button>
                  )}


                </div>

                <div className={`mt-8 flex flex-wrap gap-x-6 gap-y-3 border-t border-stone-100 pt-6 ${isMTC ? "mtc-hero-trust" : ""}`}>

                  <TrustItem
                    icon={
                      <ShieldCheck
                        size={13}
                      />
                    }
                    text={membershipLayout ? "Simple monthly membership" : "Secure payment"}
                    primary={
                      primary
                    }
                  />

                  <TrustItem
                    icon={
                      <MessageCircle
                        size={13}
                      />
                    }
                    text={membershipLayout ? "Manage bookings in the app" : "Direct support"}
                    primary={
                      primary
                    }
                  />

                  <TrustItem
                    icon={
                      <ShoppingBag
                        size={13}
                      />
                    }
                    text={membershipLayout ? "Train with MTC" : "Independent business"}
                    primary={
                      primary
                    }
                  />

                </div>
              </div>
            </div>

            <div
              className="relative min-h-[340px] overflow-hidden lg:min-h-[520px]"
              style={{
                background:
                  secondary,
              }}
            >
              <div
                className="absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-40 blur-3xl"
                style={{
                  background:
                    primary,
                }}
              />

              <div className="absolute inset-0 flex items-center justify-center p-7 sm:p-10 lg:p-12">

                {store.hero_image_url ? (
                  <div className="relative w-full max-w-[760px]">

                    <div className="absolute -left-6 top-10 h-[82%] w-full rotate-[-2deg] rounded-[2rem] bg-white/55" />

                    <div
                      className="relative aspect-[16/9] overflow-hidden bg-white shadow-[0_30px_90px_rgba(28,25,23,0.16)]"
                      style={{
                        borderRadius:
                          `${storeRadius}px`,
                      }}
                    >

                      <img
                        src={
                          store.hero_image_url
                        }
                        alt={`${storeName} hero`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="text-center">

                    <div
                      className="mx-auto flex h-28 w-28 items-center justify-center rounded-[2rem] text-white shadow-xl"
                      style={{
                        background:
                          primary,
                      }}
                    >
                      {store.logo_url ? (
                        <img
                          src={
                            store.logo_url
                          }
                          alt={`${storeName} logo`}
                          className="h-20 w-20 object-contain"
                        />
                      ) : (
                        <ShoppingBag
                          size={38}
                        />
                      )}
                    </div>

                    <p className="mt-5 text-sm font-bold text-stone-700">
                      {
                        storeName
                      }
                    </p>
                  </div>
                )}

              </div>
            </div>

          </div>
        </div>
      </section>

      {isOrganisedTypes && !membershipLayout && (
        <section className="px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="mx-auto max-w-[1360px]">
            <div className="max-w-3xl">
              <p className="text-[9px] font-black uppercase tracking-[0.2em]" style={{ color: primary }}>
                How can we help?
              </p>
              <h2 className="mt-3 font-serif text-4xl italic tracking-[-0.03em] text-stone-900 sm:text-5xl">
                Start with what your business needs.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-stone-500">
                Choose a service area below. Ongoing support is built around simple monthly packages, while websites, branding and setup work can be purchased as one-off projects.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { title: "Business consultancy", text: "Clear direction, practical strategy and support for growth.", category: "Business Consultancy" },
                { title: "Build a website", text: "From focused micro sites to complete business websites and portals.", category: "Websites" },
                { title: "Marketing", text: "Social media, campaigns and ongoing marketing support.", category: "Marketing" },
                { title: "Build your brand", text: "Brand identity packages designed to give your business a consistent look.", category: "Branding" },
              ].map((item) => (
                <button
                  type="button"
                  key={item.category}
                  onClick={() => {
                    setSearch("");
                    setCategory("All");
                    const targetId =
                      item.category === "Business Consultancy" ? "tots-business-consultancy" :
                      item.category === "Websites" ? "tots-websites" :
                      item.category === "Marketing" ? "tots-marketing" :
                      item.category === "Branding" ? "tots-branding" : "shop";
                    window.setTimeout(() => {
                      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 0);
                  }}
                  className="group flex min-h-[180px] flex-col rounded-[24px] border border-stone-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-stone-300 hover:shadow-lg"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full" style={{ background: `${primary}12`, color: primary }}>
                    <ArrowRight size={16} />
                  </div>
                  <h3 className="mt-6 text-lg font-black tracking-[-0.02em] text-stone-900">{item.title}</h3>
                  <p className="mt-2 text-[11px] leading-5 text-stone-500">{item.text}</p>
                  <span className="mt-auto pt-5 text-[8px] font-black uppercase tracking-[0.14em]" style={{ color: primary }}>
                    View services
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================
          CATEGORY BAR
      ===================================================== */}

      {!membershipLayout && showCategories &&
        categories.length >
          1 && (
        <section className="px-4 sm:px-6 lg:px-8">

          <div className="mx-auto max-w-[1360px]">

            <div className="no-scrollbar flex gap-2 overflow-x-auto py-3">

              {categories.map(
                (
                  item
                ) => (
                  <button
                    type="button"
                    key={
                      item
                    }
                    onClick={() => {
                      setCategory(
                        item
                      );

                      document
                        .getElementById(
                          "shop"
                        )
                        ?.scrollIntoView({
                          behavior:
                            "smooth",
                        });
                    }}
                    className="shrink-0 rounded-full border px-4 py-2.5 text-xs font-black uppercase tracking-[0.08em] transition"
                    style={
                      category ===
                      item
                        ? {
                            borderColor:
                              primary,

                            background:
                              primary,

                            color:
                              "#ffffff",
                          }
                        : {
                            borderColor:
                              "#e7e5e4",

                            background:
                              "#ffffff",

                            color:
                              "#78716c",
                          }
                    }
                  >
                    {
                      item
                    }
                  </button>
                )
              )}

            </div>
          </div>
        </section>
      )}

      {/* =====================================================
          FEATURED
      ===================================================== */}

      {!membershipLayout &&
        !isOrganisedTypes &&
        featuredProducts.length >
          0 && (
        <section
          id="featured"
          className="px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
        >
          <div className="mx-auto max-w-[1360px]">

            <SectionHeading
              eyebrow="Popular right now"
              title="Featured picks."
              description={`A few popular choices from ${storeName}.`}
              primary={
                primary
              }
            />

            <div className="mt-8 grid gap-5 lg:grid-cols-3">

              {featuredProducts
                .filter(
                  (
                    product
                  ) =>
                    Boolean(
                      product &&
                      product.id &&
                      product.name
                    )
                )
                .map(
                (
                  product
                ) => (
                  <ProductCard
                    key={
                      product.id
                    }
                    product={
                      product
                    }
                    primary={
                      primary
                    }
                    onAdd={() =>
                      addToCart(
                        product
                      )
                    }
                    onRequest={() =>
                      requestProduct(
                        product
                      )
                    }
                    featuredLayout
                  />
                )
              )}

            </div>
          </div>
        </section>
      )}

      {/* =====================================================
          SHOP
      ===================================================== */}

      <section
        id="shop"
        className="px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="mx-auto max-w-[1360px]">

          {detailSlug ? (
            <div className="mx-auto max-w-5xl">
              <Link
                href={isMTC ? mtcMembershipsStoreUrl : mtcStoreBaseUrl}
                className="mb-8 inline-flex items-center gap-2 text-sm font-bold underline"
              >
                ← Back to {isMTC ? "memberships" : "shop"}
              </Link>

              {detailProduct ? (
                <ProductDetailView
                  product={detailProduct}
                  primary={primary}
                  onAdd={() => addToCart(detailProduct)}
                  onRequest={() => requestProduct(detailProduct)}
                />
              ) : (
                <EmptyState
                  icon={<Package size={26} />}
                  title="Product unavailable"
                  description="This product is not publicly available or is no longer listed."
                />
              )}
            </div>
          ) : (
          <>
          {isMTC && mtcView === "memberships" && visibleProducts.filter(isMtcJanuaryReset).map((product) => (
            <div key={product.id} className="mb-9" id={`january-reset-${product.id}`}>
              <MembershipCard product={product} primary={primary} onChoose={() => addToCart(product)} />
            </div>
          ))}

          {isMTC && mtcView !== "gifts" && (
            <a href={mtcGiftsStoreUrl} className="mb-9 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-[#171717] px-6 py-6 text-white no-underline shadow-sm transition hover:border-amber-400 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Christmas at MTC</p>
                <p className="mt-2 text-xl font-bold text-white sm:text-2xl">Give them something to train for.</p>
                <p className="mt-1 text-sm text-white">Gift vouchers from £25 · Collect at Moray Training Club</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-amber-300">Explore gift vouchers <ArrowRight size={16}/></span>
            </a>
          )}

          <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">

            <SectionHeading
              eyebrow={
                isMTC && mtcView === "gifts"
                  ? "Christmas at MTC"
                  : membershipLayout
                    ? "Memberships"
                    : "Browse the store"
              }
              title={
                isMTC && mtcView === "gifts"
                  ? "Give the gift of training."
                  : membershipLayout
                    ? "Choose your membership."
                    : isOrganisedTypes
                    ? "Choose the right support for your business."
                    : "Find what you need."
              }
              description={
                isMTC && mtcView === "gifts"
                  ? "From beginner courses to class packs and gift vouchers. Buy online and collect your physical voucher at Moray Training Club. Valid for six months from purchase; redeem with the team."
                  : membershipLayout
                    ? "Pick the membership that best suits you. TOTS handles the membership setup and keeps your access connected."
                    : isOrganisedTypes
                    ? "Clear packages, straightforward pricing and support you can add as your business grows."
                    : "Browse everything available, or use the filters to narrow things down."
              }
              primary={
                primary
              }
            />

            {!membershipLayout && !isOrganisedTypes && (
            <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">

              {showSearch && (
              <div className="relative flex-1 lg:w-[300px]">

                <Search
                  size={14}
                  aria-hidden="true"
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400"
                />

                <label htmlFor="store-product-search" className="sr-only">
                  Search store products
                </label>

                <input
                  id="store-product-search"
                  type="search"
                  aria-label="Search store products"
                  value={
                    search
                  }
                  onChange={(
                    event
                  ) =>
                    setSearch(
                      event.target.value
                    )
                  }
                  placeholder="Search products..."
                  className="h-12 w-full rounded-2xl border border-stone-200 bg-white pl-11 pr-4 text-xs text-stone-700 outline-none transition focus:border-stone-400 focus:shadow-sm"
                />

                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() =>
                      setSearch(
                        ""
                      )
                    }
                    className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-stone-100 text-stone-400"
                  >
                    <X
                      size={11}
                    />
                  </button>
                )}

              </div>
              )}

              {showCategories &&
                categories.length >
                1 && (
                <div className="relative">

                  <label htmlFor="store-category-filter" className="sr-only">
                    Filter products by category
                  </label>

                  <select
                    id="store-category-filter"
                    aria-label="Filter products by category"
                    value={
                      category
                    }
                    onChange={(
                      event
                    ) =>
                      setCategory(
                        event.target.value
                      )
                    }
                    className="h-12 w-full appearance-none rounded-2xl border border-stone-200 bg-white pl-4 pr-10 text-xs font-semibold text-stone-600 outline-none sm:w-52"
                  >
                    {categories.map(
                      (
                        item
                      ) => (
                        <option
                          key={
                            item
                          }
                          value={
                            item
                          }
                        >
                          {
                            item
                          }
                        </option>
                      )
                    )}
                  </select>

                  <ChevronDown
                    size={12}
                    aria-hidden="true"
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-stone-400"
                  />

                </div>
              )}

            </div>
            )}
          </div>

          {!membershipLayout && !isOrganisedTypes && (<div className="mt-6 flex items-center justify-between border-b border-stone-200 pb-4">

            <p className="text-xs text-stone-400">
              <strong className="font-bold text-stone-700">
                {
                  visibleProducts.length
                }
              </strong>{" "}
              {visibleProducts.length ===
              1
                ? "result"
                : "results"}
            </p>

            {(search ||
              category !==
                "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");

                  setCategory(
                    "All"
                  );
                }}
                className="text-[9px] font-black uppercase tracking-[0.12em] text-stone-500"
              >
                Reset filters
              </button>
            )}

          </div>)}

          {productLoadWarning && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">

              <p className="text-xs font-semibold text-amber-700">
                {
                  productLoadWarning
                }
              </p>

              <button
                type="button"
                onClick={() =>
                  void loadStore()
                }
                className="mt-2 text-[9px] font-black uppercase tracking-[0.12em] text-amber-700 underline"
              >
                Try again
              </button>

            </div>
          )}

          {visibleProducts.length >
          0 || (isMTC && mtcView === "gifts") ? (
            membershipLayout ? (
              <>
                {isMTC && mtcView === "hub" ? (
                  <MtcMembershipHub
                    membershipsUrl={mtcMembershipsStoreUrl}
                    rootedUrl={mtcRootedStoreUrl}
                    appMembershipUrl={mtcReturnUrl}
                  />
                ) : isMTC && mtcView === "gifts" ? (
                  <div className="mt-8">
                    <div className="relative mb-8 overflow-hidden rounded-[24px] bg-[#111111] px-7 py-9 text-white sm:px-10 sm:py-11">
                      <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full border-[35px] border-[#F5E500]/15" aria-hidden="true" />
                      <div className="relative z-10 max-w-2xl">
                        <span className="inline-block rounded-full bg-[#F5E500] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-black">MTC Christmas 2026</span>
                        <h2 className="mt-5 text-4xl font-black tracking-tight sm:text-5xl" style={{ color: "#FFFFFF" }}>Give them something <span style={{ color: "#F5E500" }}>to train for.</span></h2>
                        <p className="mt-4 max-w-xl text-base leading-7" style={{ color: "#F5F5F5" }}>From their first HYROX session to a month of unlimited training. Real gifts, real progress.</p>
                        <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold" style={{ color: "#F5E500" }}><MapPin size={16}/> Free collection from Moray Training Club</p>
                      </div>
                    </div>
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-[0.15em] text-stone-500">Something for everyone</p>
                        <h3 className="mt-1 text-2xl font-black tracking-tight text-[#161616]">Choose their gift</h3>
                      </div>
                      <span className="rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700">Physical vouchers · No postage</span>
                    </div>
                    {products.some((product) => String(product.sku || "").toUpperCase().startsWith("MTC-GIFT-")) ? (
                      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {products.filter((product) => String(product.sku || "").toUpperCase().startsWith("MTC-GIFT-")).map((product) => {
                          const sku = String(product.sku || "").toUpperCase();
                          const giftTitle = sku.endsWith("HYROX") ? "Beginner HYROX" : sku.endsWith("CROSSFIT") ? "Beginner CrossFit" : sku.endsWith("UNLIMITED") ? "1 Month Unlimited" : sku.endsWith("10PACK") ? "10-Class Pack" : sku.endsWith("-25") ? "£25 Gift Voucher" : sku.endsWith("-50") ? "£50 Gift Voucher" : product.name;
                          const giftSubtitle = sku.endsWith("HYROX") || sku.endsWith("CROSSFIT") ? "4-week beginner course" : sku.endsWith("UNLIMITED") ? "A full month of training" : sku.endsWith("10PACK") ? "Ten sessions, their choice" : "Let them choose their training";
                          const unavailable = isOutOfStock(product);
                          return (
                            <article key={product.id} className="group flex flex-col overflow-hidden rounded-[22px] border border-[#e5e5e5] bg-white shadow-[0_5px_22px_rgba(0,0,0,0.035)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_14px_35px_rgba(0,0,0,0.09)]">
                              <div className="relative overflow-hidden bg-[#F5E500] px-6 pb-7 pt-6 text-[#111111]">
                                <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full border-[22px] border-black/10" aria-hidden="true" />
                                <div className="relative flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-black uppercase tracking-[0.16em]">MTC / GIFT CARD</span>
                                  <span className="rounded-full border border-black/20 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider">Christmas '26</span>
                                </div>
                                <div className="relative mt-8">
                                  <p className="text-[11px] font-bold uppercase tracking-wider text-black/65">Give the gift of training</p>
                                  <h4 className="mt-2 min-h-[64px] text-[26px] font-black leading-[1.12] tracking-tight text-[#111111]">{giftTitle}</h4>
                                  <p className="mt-2 text-sm font-medium text-black/70">{giftSubtitle}</p>
                                </div>
                              </div>
                              <div className="flex flex-1 flex-col px-6 pb-6 pt-5">
                                <div className="flex items-end justify-between gap-3">
                                  <div>
                                    <p className="text-[10px] font-bold uppercase tracking-widest text-stone-500">Gift voucher</p>
                                    <p className="mt-1 text-3xl font-black tracking-tight text-[#111111]">{formatCurrency(product.price)}</p>
                                  </div>
                                  <span className="rounded-full bg-[#f5f5f5] px-3 py-1.5 text-[11px] font-semibold text-stone-700">Collect at MTC</span>
                                </div>
                                <ProductDetailsLink product={product} />
                                <p className="mt-4 flex items-center gap-2 text-xs text-stone-600"><MapPin size={14} className="shrink-0 text-[#111111]"/> Free collection · Valid for 6 months</p>
                                <button type="button" onClick={() => addToCart(product)} disabled={unavailable} className="mt-5 flex w-full items-center justify-between rounded-xl bg-[#111111] px-5 py-4 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#303030] disabled:cursor-not-allowed disabled:opacity-50">
                                  <span>{unavailable ? "Unavailable" : "Add to basket"}</span><ArrowRight size={17}/>
                                </button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-stone-200 bg-white px-6 py-12 text-center">
                        <p className="text-lg font-bold text-stone-900">Gift vouchers coming soon</p>
                        <p className="mt-2 text-sm text-stone-500">Check back shortly for our Christmas gift vouchers.</p>
                      </div>
                    )}
                    <div className="mt-7 rounded-2xl border border-stone-200 bg-white px-6 py-5 text-sm leading-6 text-stone-700">
                      <strong className="text-[#111111]">How it works:</strong> Buy online, collect your physical voucher at Moray Training Club, and gift it to someone special. Vouchers are valid for six months from purchase. Memberships and classes are arranged when the voucher is redeemed, not when it is purchased.
                    </div>
                  </div>
                ) : isMTC && mtcView === "rooted" ? (
                  <RootedFundraiserSection
                    products={products.filter(
                      (product) => {
                        const category = String(
                          product.category || ""
                        ).toLowerCase();

                        const slug = String(
                          product.slug || ""
                        ).toLowerCase();

                        const sku = String(
                          product.sku || ""
                        )
                          .trim()
                          .toUpperCase();

                        const isRootedDrink =
                          sku.startsWith("MTC-DRINK-") ||
                          [
                            "celsius",
                            "nocco",
                            "huel-ready-to-drink",
                            "still-water",
                          ].includes(slug);

                        return (
                          category === "rooted cic" ||
                          category === "raffle" ||
                          slug === "rooted-raffle-ticket" ||
                          isRootedDrink
                        );
                      }
                    )}
                    primary={primary}
                    onAdd={addToCart}
                  />
                ) : (
                  <MembershipShopSections
                    products={visibleProducts.filter((product) => {
                      const productCategory = String(product.category || "").trim().toLowerCase();
                      const productName = String(product.name || "").trim().toLowerCase();
                      const productSlug = String(product.slug || "").trim().toLowerCase();
                      const productSku = String(product.sku || "").trim().toLowerCase();

                      const isOffshoreMembership = String(product.id || "") === "9e0f2082-d795-45ab-bbc4-339f11e35365";

                      return (
                        isOffshoreMembership ||
                        (!productSku.startsWith("mtc-gift-") && productCategory !== "rooted cic" &&
                          !productCategory.includes("legacy") &&
                          !productName.includes("legacy") &&
                          !productSlug.includes("legacy") &&
                          !productSku.includes("legacy"))
                      );
                    })}
                    primary={primary}
                    onChoose={addToCart}
                  />
                )}
              </>
            ) : isOrganisedTypes && category === "All" && !search.trim() ? (
              <OrganisedTypesServiceSections
                products={visibleProducts}
                primary={primary}
                onAdd={addToCart}
                onRequest={requestProduct}
              />
            ) : visibleProducts.some((product) =>
              ["rooted-direct-donation", "rooted-christmas-market-stall"].includes(String(product.slug || "").toLowerCase())
            ) ? (
              <RootedFundraiserSection
                products={visibleProducts}
                primary={primary}
                onAdd={addToCart}
              />
            ) : (
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    primary={primary}
                    onAdd={() => addToCart(product)}
                    onRequest={() => requestProduct(product)}
                  />
                ))}
              </div>
            )
          ) : products.length ===
            0 ? (
            <EmptyState
              icon={
                <Package
                  size={26}
                />
              }
              title="Nothing here yet."
              description="New products and services will appear here when they're published."
            />
          ) : (
            <EmptyState
              icon={
                <Search
                  size={26}
                />
              }
              title="No matches found."
              description="Try another search term or clear your filters."
            />
          )}
          </>
          )}

        </div>
      </section>

      {/* =====================================================
          ABOUT
      ===================================================== */}

      <section
        id="about"
        style={membershipLayout ? { display: "none" } : undefined}
        className="px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
      >
        <div
          className="mx-auto max-w-[1360px] overflow-hidden border"
          style={{
            background:
              storeSurface,
            borderColor:
              storeBorder,
            borderRadius:
              `${storeRadius}px`,
          }}
        >

          <div className="grid lg:grid-cols-[1.1fr_.9fr]">

            <div className="p-8 sm:p-10 lg:p-14">

              <p
                className="text-[8px] font-black uppercase tracking-[0.22em]"
                style={{
                  color:
                    primary,
                }}
              >
                About us
              </p>

              <h2 className="mt-4 max-w-xl font-serif text-4xl italic tracking-[-0.02em] text-stone-900 sm:text-5xl">
                The people behind{" "}
                {
                  storeName
                }.
              </h2>

              <p className="mt-5 max-w-xl whitespace-pre-line text-sm leading-7 text-stone-500">
                {store.store_description ||
                  `Welcome to ${storeName}. We're an independent business creating products and services designed to make things easier for our customers.`}
              </p>

              <div className="mt-7 flex flex-wrap gap-2">

                {store.website_url && (
                  <a
                    href={
                      store.website_url
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-stone-200 px-5 py-3 text-[9px] font-black uppercase tracking-[0.14em] text-stone-600 no-underline transition hover:bg-stone-50"
                  >
                    Visit website

                    <ExternalLink
                      size={12}
                    />
                  </a>
                )}

                <button
                  type="button"
                  onClick={
                    openContactDrawer
                  }
                  className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-[9px] font-black uppercase tracking-[0.14em] text-white"
                  style={{
                    background:
                      primary,
                  }}
                >
                  Contact us

                  <MessageCircle
                    size={12}
                  />
                </button>

              </div>
            </div>

            <div
              className="flex min-h-[300px] items-center justify-center p-10"
              style={{
                background:
                  secondary,
              }}
            >

              <div className="text-center">

                {store.logo_url ? (
                  <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-[2rem] bg-white p-4 shadow-sm">
                    <img
                      src={
                        store.logo_url
                      }
                      alt={`${storeName} logo`}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                ) : (
                  <div
                    className="mx-auto flex h-24 w-24 items-center justify-center rounded-[2rem] text-white"
                    style={{
                      background:
                        primary,
                    }}
                  >
                    <Store
                      size={30}
                    />
                  </div>
                )}

                <p className="mt-5 text-base font-bold text-stone-700">
                  {
                    storeName
                  }
                </p>

                <p className="mt-1 text-[8px] font-black uppercase tracking-[0.17em] text-stone-400">
                  Independent business
                </p>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* =====================================================
          CONTACT CTA
      ===================================================== */}

      <section className="px-4 pb-16 pt-4 sm:px-6 lg:px-8">

        <div className="mx-auto max-w-[1360px] overflow-hidden rounded-[2rem] bg-stone-900 p-8 text-white sm:p-10 lg:p-14">

          <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">

            <div>

              <p
                className="text-[8px] font-black uppercase tracking-[0.22em]"
                style={{
                  color:
                    primary,
                }}
              >
                Need some help?
              </p>

              <h2 className="mt-4 max-w-2xl font-serif text-4xl italic tracking-[-0.02em] sm:text-5xl">
                Not sure what to choose?
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-7 text-stone-400">
                Send us a message before you order and we&apos;ll help point you in the right direction.
              </p>

              <button
                type="button"
                onClick={
                  openContactDrawer
                }
                className="mt-7 inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[9px] font-black uppercase tracking-[0.15em] text-white"
                style={{
                  background:
                    primary,
                }}
              >
                Talk to us

                <ArrowRight
                  size={13}
                />
              </button>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:w-[440px]">

              {store.email && (
                <ContactItem
                  href={`mailto:${store.email}`}
                  icon={
                    <Mail
                      size={15}
                    />
                  }
                  label={
                    store.email
                  }
                  primary={
                    primary
                  }
                />
              )}

              {store.phone && (
                <ContactItem
                  href={`tel:${store.phone}`}
                  icon={
                    <Phone
                      size={15}
                    />
                  }
                  label={
                    store.phone
                  }
                  primary={
                    primary
                  }
                />
              )}

              {store.address && (
                <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-white/5 p-4">
                  <MapPin
                    size={15}
                    style={{
                      color:
                        primary,
                    }}
                  />

                  <span className="text-xs text-stone-300">
                    {
                      store.address
                    }
                  </span>
                </div>
              )}

              {store.instagram_url && (
                <ContactItem
                  href={
                    store.instagram_url
                  }
                  external
                  icon={
                    <Instagram
                      size={15}
                    />
                  }
                  label="Instagram"
                  primary={
                    primary
                  }
                />
              )}

            </div>

          </div>
        </div>
      </section>

      {/* =====================================================
          FOOTER
      ===================================================== */}

      <footer className="border-t border-stone-200 px-4 py-8 sm:px-6 lg:px-8" style={{ background: pageBackground }}>

        <div className="mx-auto flex max-w-[1360px] flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-3">

            {store.logo_url ? (
              <img
                src={
                  store.logo_url
                }
                alt={`${storeName} logo`}
                className="h-9 w-9 rounded-xl object-contain"
              />
            ) : (
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                style={{
                  background:
                    primary,
                }}
              >
                <Store
                  size={14}
                />
              </div>
            )}

            <div>

              <p className="text-xs font-bold text-stone-700">
                {
                  storeName
                }
              </p>

              <p className="mt-0.5 text-[8px] text-stone-400">
                ©{" "}
                {new Date().getFullYear()}{" "}
                {
                  storeName
                }
              </p>

              {store.footer_text && (
                <p className="mt-1 max-w-md text-[8px] leading-4 text-stone-400">
                  {store.footer_text}
                </p>
              )}

            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[8px] text-stone-400">

            {store.instagram_url && (
              <a
                href={store.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-stone-400 no-underline hover:text-stone-700"
              >
                <Instagram size={10} />
                Instagram
              </a>
            )}

            {store.facebook_url && (
              <a
                href={store.facebook_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-stone-400 no-underline hover:text-stone-700"
              >
                Facebook
              </a>
            )}

            {store.tiktok_url && (
              <a
                href={store.tiktok_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-stone-400 no-underline hover:text-stone-700"
              >
                TikTok
              </a>
            )}

            <span className="flex items-center gap-1.5">
              <LockKeyhole
                size={10}
              />

              Secure checkout
            </span>

            <span className="flex items-center gap-1.5">
              <Sparkles
                size={10}
                style={{
                  color:
                    primary,
                }}
              />

              Powered by ORBI.
            </span>

          </div>

        </div>
      </footer>

      {/* =====================================================
          FLOATING CONTACT
      ===================================================== */}

      {!contactOpen &&
        !cartOpen && (
        <button
          type="button"
          onClick={
            openContactDrawer
          }
          className="fixed bottom-5 right-5 z-[80] flex h-12 items-center gap-2 rounded-full px-5 text-[9px] font-black uppercase tracking-[0.14em] text-white shadow-[0_16px_45px_rgba(0,0,0,0.2)] transition hover:-translate-y-0.5"
          style={{
            background:
              primary,
          }}
        >
          <MessageCircle
            size={15}
          />

          <span className="hidden sm:inline">
            Need help?
          </span>
        </button>
      )}

      {/* =====================================================
          CONTACT DRAWER
      ===================================================== */}

      {contactOpen && (
        <div className="fixed inset-0 z-[170] bg-stone-950/40 backdrop-blur-sm">

          <button
            type="button"
            aria-label="Close contact panel"
            className="absolute inset-0"
            onClick={() => {
              if (
                !sendingMessage
              ) {
                setContactOpen(
                  false
                );
              }
            }}
          />

          <aside className="absolute right-0 top-0 flex h-full w-full max-w-[480px] flex-col shadow-2xl"
          style={{
            background:
              storeSurface,
            color:
              pageText,
          }}>

            <div
              className="border-b border-stone-100 px-6 pb-7 pt-7"
              style={{
                background:
                  secondary,
              }}
            >

              <div className="flex items-start justify-between gap-5">

                <div>

                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-2xl text-white"
                    style={{
                      background:
                        primary,
                    }}
                  >
                    <MessageCircle
                      size={19}
                    />
                  </div>

                  <p
                    className="mt-5 text-[8px] font-black uppercase tracking-[0.2em]"
                    style={{
                      color:
                        primary,
                    }}
                  >
                    Contact{" "}
                    {
                      storeName
                    }
                  </p>

                  <h2 className="mt-2 font-serif text-4xl italic leading-none text-stone-900">
                    How can we help?
                  </h2>

                  <p className="mt-3 max-w-sm text-xs leading-6 text-stone-500">
                    Send us a message and we&apos;ll get back to you as soon as we can.
                  </p>

                </div>

                <button
                  type="button"
                  disabled={
                    sendingMessage
                  }
                  onClick={() =>
                    setContactOpen(
                      false
                    )
                  }
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-stone-500 shadow-sm disabled:opacity-50"
                >
                  <X
                    size={15}
                  />
                </button>

              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">

              {messageSent ? (
                <div className="flex min-h-[430px] flex-col items-center justify-center text-center">

                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-2xl text-white"
                    style={{
                      background:
                        primary,
                    }}
                  >
                    <Check
                      size={25}
                    />
                  </div>

                  <h3 className="mt-6 font-serif text-4xl italic text-stone-900">
                    Message sent.
                  </h3>

                  <p className="mt-3 max-w-xs text-sm leading-6 text-stone-500">
                    Thanks for getting in touch. We&apos;ll get back to you as soon as possible.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setMessageSent(
                        false
                      );

                      setContactOpen(
                        false
                      );
                    }}
                    className="mt-7 rounded-full px-6 py-3.5 text-[9px] font-black uppercase tracking-[0.15em] text-white"
                    style={{
                      background:
                        primary,
                    }}
                  >
                    Done
                  </button>

                </div>
              ) : (
                <div className="space-y-5">

                  <StoreInput
                    label="Your name"
                    id="store-contact-name"
                    value={
                      contactName
                    }
                    onChange={
                      setContactName
                    }
                    placeholder="Your name"
                    autoComplete="name"
                  />

                  <StoreInput
                    label="Email address"
                    id="store-contact-email"
                    type="email"
                    value={
                      contactEmail
                    }
                    onChange={
                      setContactEmail
                    }
                    placeholder="you@example.com"
                    autoComplete="email"
                  />

                  <div>

                    <label
                      htmlFor="store-contact-message"
                      className="mb-2 block text-[8px] font-black uppercase tracking-[0.16em] text-stone-400"
                    >
                      How can we help?
                    </label>

                    <textarea
                      id="store-contact-message"
                      value={
                        contactMessage
                      }
                      onChange={(
                        event
                      ) =>
                        setContactMessage(
                          event.target.value
                        )
                      }
                      placeholder="Tell us what you'd like to know..."
                      rows={7}
                      className="store-contact-input resize-none"
                    />

                  </div>

                  {messageError && (
                    <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3">

                      <p className="text-xs leading-5 text-red-600">
                        {
                          messageError
                        }
                      </p>

                    </div>
                  )}

                  <button
                    type="button"
                    disabled={
                      sendingMessage
                    }
                    onClick={() =>
                      void sendContactMessage()
                    }
                    data-store-primary="true"
                    className="store-primary-action flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[9px] font-black uppercase tracking-[0.16em] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    style={{
                      background:
                        primary,
                    }}
                  >
                    {sendingMessage ? (
                      <>
                        <Loader2
                          size={14}
                          className="animate-spin"
                        />

                        Sending...
                      </>
                    ) : (
                      <>
                        <Send
                          size={14}
                        />

                        Send message
                      </>
                    )}
                  </button>

                  <div className="rounded-2xl bg-stone-50 p-4">

                    <div className="flex items-start gap-3">

                      <ShieldCheck
                        size={14}
                        className="mt-0.5 shrink-0"
                        style={{
                          color:
                            primary,
                        }}
                      />

                      <p className="text-[10px] leading-5 text-stone-400">
                        Your message goes directly to{" "}
                        <strong className="font-semibold text-stone-600">
                          {
                            storeName
                          }
                        </strong>
                        .
                      </p>

                    </div>
                  </div>

                  {store.email && (
                    <p className="text-center text-[9px] leading-5 text-stone-400">
                      Prefer email?{" "}

                      <a
                        href={`mailto:${store.email}`}
                        className="font-semibold underline"
                        style={{
                          color:
                            primary,
                        }}
                      >
                        {
                          store.email
                        }
                      </a>
                    </p>
                  )}

                </div>
              )}

            </div>
          </aside>
        </div>
      )}

      {pendingDonationProduct && (() => {
        const isStall = String(pendingDonationProduct.slug || "").toLowerCase() === "rooted-christmas-market-stall";
        const minimum = isStall ? 10 : 1;
        const amount = Number(pendingDonationAmount);
        const valid = pendingDonationAmount.trim() !== "" && Number.isFinite(amount) && amount >= minimum && amount <= 5000 && Math.round(amount * 100) === amount * 100;
        return (
          <div className="fixed inset-0 z-[210] flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true" aria-labelledby="rooted-amount-title">
            <div className="w-full max-w-lg rounded-3xl bg-white p-6 text-[#173023] shadow-2xl sm:p-9">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#315B45]">Rooted CIC</p>
                  <h2 id="rooted-amount-title" className="mt-2 text-2xl font-black">{isStall ? "Book your Christmas market stall" : "Make a donation"}</h2>
                  <p className="mt-2 text-sm text-stone-600">{isStall ? "Minimum stall donation £10. Choose how much you'd like to contribute." : "Choose how much you'd like to donate (minimum £1)."}</p>
                </div>
                <button type="button" onClick={() => setPendingDonationProduct(null)} aria-label="Close" className="rounded-full border px-3 py-2">✕</button>
              </div>
              <div className="mt-6 grid grid-cols-4 gap-2">
                {(isStall ? [10, 15, 20, 25] : [5, 10, 20, 50]).map(value => (
                  <button key={value} type="button" onClick={() => setPendingDonationAmount(String(value))} className={`rounded-xl border px-2 py-3 font-bold ${amount === value ? "border-[#315B45] bg-[#315B45] text-white" : "border-stone-300"}`}>£{value}</button>
                ))}
              </div>
              <label htmlFor="rooted-selected-amount" className="mt-6 block text-sm font-bold">Or enter your own amount (£)</label>
              <input id="rooted-selected-amount" type="number" inputMode="decimal" min={minimum} max={5000} step="0.01" value={pendingDonationAmount} onChange={e => setPendingDonationAmount(e.target.value)} className="mt-2 w-full rounded-xl border border-stone-300 p-4 text-lg font-bold" />
              {!valid && <p role="alert" className="mt-2 text-sm text-red-700">Enter an amount between £{minimum} and £5,000 (maximum two decimal places).</p>}
              <button type="button" disabled={!valid} onClick={() => { const product = pendingDonationProduct; setPendingDonationProduct(null); addToCart(product, amount); }} className="mt-6 w-full rounded-xl bg-[#315B45] px-5 py-4 font-bold text-white disabled:opacity-40">{isStall ? "Add stall booking" : "Add donation"} · {valid ? formatCurrency(amount) : ""}</button>
            </div>
          </div>
        );
      })()}

      {/* =====================================================
          CART DRAWER
      ===================================================== */}

      {cartOpen && (
        <div className="fixed inset-0 z-[160] bg-stone-950/40 backdrop-blur-sm">

          <button
            type="button"
            aria-label="Close basket"
            className="absolute inset-0"
            onClick={() => {
              if (
                !checkingOut
              ) {
                setCartOpen(
                  false
                );
              }
            }}
          />

          <aside className={`absolute right-0 top-0 flex h-full w-full max-w-[520px] flex-col shadow-2xl ${membershipLayout ? "membership-cart" : ""}`}
          style={{
            background: membershipLayout ? "#0b0b0b" : storeSurface,
            color: membershipLayout ? "#ffffff" : pageText,
          }}>

            {/* HEADER */}

            <div className="border-b border-stone-100 px-5 py-5 sm:px-6">

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-[8px] font-black uppercase tracking-[0.18em] text-stone-400">
                    Your basket
                  </p>

                  <div className="mt-1 flex items-baseline gap-2">

                    <h3 className="font-serif text-3xl italic">
                      {
                        cartCount
                      }{" "}
                      {cartCount ===
                      1
                        ? "item"
                        : "items"}
                    </h3>

                  </div>
                </div>

                <button
                  type="button"
                  disabled={
                    checkingOut
                  }
                  onClick={() =>
                    setCartOpen(
                      false
                    )
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-500 disabled:opacity-50"
                >
                  <X
                    size={16}
                  />
                </button>

              </div>
            </div>

            {/* ITEMS */}

            <div className={`${membershipLayout && cartLines.length > 0 ? "flex-none" : "flex-1"} overflow-y-auto px-5 py-5 sm:px-6`}>

              {cartLines.length ===
              0 ? (
                <div className="flex h-full min-h-[420px] flex-col items-center justify-center text-center">

                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-stone-100 text-stone-400">
                    <ShoppingCart
                      size={22}
                    />
                  </div>

                  <h4 className="mt-5 font-serif text-3xl italic text-stone-800">
                    Your basket is empty.
                  </h4>

                  <p className="mt-2 max-w-xs text-xs leading-5 text-stone-400">
                    Browse the store and add something you love.
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      setCartOpen(
                        false
                      )
                    }
                    className="mt-6 rounded-full bg-stone-900 px-6 py-3 text-[8px] font-black uppercase tracking-[0.14em] text-white"
                  >
                    Continue shopping
                  </button>

                </div>
              ) : (
                <div className="space-y-3">

                  {cartLines.map(
                    (
                      line
                    ) => {
                      const image =
                        getProductImage(
                          line.product
                        );

                      const maxStock =
                        getAvailableQuantity(
                          line.product
                        );

                      return (
                        <div
                          key={
                            line.product.id
                          }
                          className="rounded-2xl border border-stone-100 bg-stone-50 p-3"
                        >

                          <div className="flex gap-3">

                            {image && (
                              <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-white">
                                <img
                                  src={image}
                                  alt={line.product.name}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">

                              <div className="flex items-start justify-between gap-3">

                                <div className="min-w-0">

                                  <p className="truncate text-xs font-bold text-stone-700">
                                    {
                                      line.product.name
                                    }
                                  </p>

                                  <p className="mt-1 text-[9px] text-stone-400">
                                    {getProductTypeLabel(
                                      line.product
                                    )}
                                  </p>

                                </div>

                                <button
                                  type="button"
                                  aria-label={`Remove ${line.product.name}`}
                                  disabled={
                                    checkingOut
                                  }
                                  onClick={() =>
                                    removeFromCart(
                                      line.product.id
                                    )
                                  }
                                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-stone-400 transition hover:text-red-500 disabled:opacity-40"
                                >
                                  <Trash2
                                    size={11}
                                  />
                                </button>

                              </div>

                              <div className="mt-3 flex items-center justify-between">

                                <div className="flex items-center rounded-full border border-stone-200 bg-white p-1">

                                  <button
                                    type="button"
                                    aria-label="Decrease quantity"
                                    disabled={
                                      checkingOut
                                    }
                                    onClick={() =>
                                      setQuantity(
                                        line.product.id,
                                        line.quantity -
                                          1
                                      )
                                    }
                                    className="flex h-7 w-7 items-center justify-center rounded-full text-stone-500 hover:bg-stone-50 disabled:opacity-40"
                                  >
                                    <Minus
                                      size={10}
                                    />
                                  </button>

                                  <span className="min-w-7 text-center text-[10px] font-bold">
                                    {
                                      line.quantity
                                    }
                                  </span>

                                  <button
                                    type="button"
                                    aria-label="Increase quantity"
                                    disabled={
                                      checkingOut ||
                                      (
                                        maxStock !==
                                          null &&
                                        line.quantity >=
                                          maxStock
                                      )
                                    }
                                    onClick={() =>
                                      setQuantity(
                                        line.product.id,
                                        line.quantity +
                                          1
                                      )
                                    }
                                    className="flex h-7 w-7 items-center justify-center rounded-full text-stone-500 hover:bg-stone-50 disabled:opacity-30"
                                  >
                                    <Plus
                                      size={10}
                                    />
                                  </button>

                                </div>

                                <div className="text-right">

                                  <p className="font-serif text-xl italic text-stone-800">
                                    {formatCurrency(
                                      getCartLineUnitPrice(
                                        line
                                      ) *
                                        line.quantity
                                    )}
                                  </p>

                                </div>

                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }
                  )}

                  {isMTC &&
                    hasCouplesMembershipInCart &&
                    eligibleFamilyAddonProducts.length > 0 && (
                      <div className="mt-4 rounded-2xl border border-[#d7b34a]/40 bg-[#d7b34a]/10 p-4">
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#d7b34a] text-black">
                            <Plus size={15} />
                          </div>

                          <div className="min-w-0">
                            <p className="text-sm font-black text-stone-900">
                              Make it a family membership
                            </p>
                            <p className="mt-1 text-[11px] leading-5 text-stone-600">
                              Add a standard Kids membership to your Couples membership and save £5 per month on each Kids membership.
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 space-y-2">
                          {eligibleFamilyAddonProducts.map(
                            (product) => {
                              const alreadyAdded =
                                Boolean(
                                  cart[
                                    product.id
                                  ]
                                );

                              const familyPrice =
                                getFamilyAddonUnitPrice(
                                  product
                                );

                              return (
                                <div
                                  key={
                                    product.id
                                  }
                                  className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-black text-stone-800">
                                      {
                                        product.name
                                      }
                                    </p>

                                    <div className="mt-1 flex items-center gap-2">
                                      <span className="text-xs font-black text-stone-900">
                                        {formatCurrency(
                                          familyPrice
                                        )}
                                        /month
                                      </span>
                                      <span className="text-[10px] text-stone-400 line-through">
                                        {formatCurrency(
                                          Number(
                                            product.price ||
                                              0
                                          )
                                        )}
                                      </span>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    disabled={
                                      checkingOut
                                    }
                                    onClick={() =>
                                      alreadyAdded
                                        ? removeFromCart(
                                            product.id
                                          )
                                        : addToCart(
                                            product
                                          )
                                    }
                                    className={`shrink-0 rounded-full px-4 py-2 text-[9px] font-black uppercase tracking-[0.1em] ${
                                      alreadyAdded
                                        ? "border border-stone-200 bg-stone-100 text-stone-600"
                                        : "bg-stone-900 text-white"
                                    }`}
                                  >
                                    {alreadyAdded
                                      ? "Remove"
                                      : "Add child"}
                                  </button>
                                </div>
                              );
                            }
                          )}
                        </div>

                        <p className="mt-3 text-[10px] leading-4 text-stone-500">
                          Adult Open Gym Kids plans are not included in the family add-on offer.
                        </p>
                      </div>
                    )}

                </div>
              )}

            </div>

            {/* FOOTER */}

            {cartLines.length >
              0 && (
              <div className={`border-t border-stone-100 bg-white px-5 pb-5 pt-5 sm:px-6 ${membershipLayout ? "membership-cart-footer" : ""}`}>

                {/* DISCOUNT */}

                <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4">

                  <div className="flex items-center gap-2">

                    <Tag
                      size={13}
                      style={{
                        color:
                          primary,
                      }}
                    />

                    <p className="text-xs font-black uppercase tracking-[0.08em] text-stone-500">
                      Have a discount code?
                    </p>

                  </div>

                  {appliedDiscountCode ? (
                    <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-stone-100 bg-white px-4 py-3">

                      <div className="min-w-0">

                        <div className="flex items-center gap-2">

                          <div
                            className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                            style={{
                              background:
                                primary,
                            }}
                          >
                            <Check
                              size={10}
                            />
                          </div>

                          <p className="truncate text-xs font-black text-stone-700">
                            {
                              appliedDiscountCode
                            }
                          </p>

                        </div>

                        <p className="mt-1 pl-7 text-[9px] text-stone-400">
                          Ready to be verified at checkout.
                        </p>

                      </div>

                      <button
                        type="button"
                        disabled={
                          checkingOut
                        }
                        onClick={
                          removeDiscountCode
                        }
                        className="text-xs font-black uppercase tracking-[0.08em] text-stone-400 underline disabled:opacity-40"
                      >
                        Remove
                      </button>

                    </div>
                  ) : (
                    <div className="mt-3 flex gap-2">

                      <label htmlFor="store-discount-code" className="sr-only">
                        Discount code
                      </label>
                      <input
                        id="store-discount-code"
                        type="text"
                        aria-label="Discount code"
                        value={
                          discountCode
                        }
                        disabled={
                          checkingOut
                        }
                        onChange={(
                          event
                        ) => {
                          setDiscountCode(
                            event.target.value.toUpperCase()
                          );

                          setCheckoutError(
                            null
                          );

                          setDiscountMessage(
                            null
                          );
                        }}
                        onKeyDown={(
                          event
                        ) => {
                          if (
                            event.key ===
                            "Enter"
                          ) {
                            event.preventDefault();

                            applyDiscountCode();
                          }
                        }}
                        placeholder="Enter code"
                        autoComplete="off"
                        spellCheck={
                          false
                        }
                        className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs font-bold uppercase tracking-[0.06em] text-stone-700 outline-none transition focus:border-stone-400 disabled:opacity-50"
                      />

                      <button
                        type="button"
                        disabled={
                          checkingOut ||
                          !discountCode.trim()
                        }
                        onClick={
                          applyDiscountCode
                        }
                        className="shrink-0 rounded-xl bg-stone-900 px-5 py-3 text-xs font-black uppercase tracking-[0.08em] text-white disabled:opacity-40"
                      >
                        Apply
                      </button>

                    </div>
                  )}

                  {discountMessage && (
                    <p role="status" aria-live="polite" className="mt-2 text-sm leading-5 text-stone-700">
                      {
                        discountMessage
                      }
                    </p>
                  )}

                </div>

                {/* SHIPPING / DELIVERY */}

                <div className="mt-4">

                  {store.shipping_text ? (
                    <div className="flex items-start gap-3 rounded-2xl bg-stone-50 p-4">

                      <Truck
                        size={14}
                        className="mt-0.5 shrink-0"
                        style={{
                          color:
                            primary,
                        }}
                      />

                      <p className="text-sm leading-6 text-stone-700">
                        {
                          store.shipping_text
                        }
                      </p>

                    </div>
                  ) : (
                    <div className="flex items-start gap-3 rounded-2xl bg-stone-50 p-4">

                      {cartContainsPhysicalProduct ? (
                        <Truck
                          size={14}
                          className="mt-0.5 shrink-0"
                          style={{
                            color:
                              primary,
                          }}
                        />
                      ) : (
                        <Check
                          size={14}
                          className="mt-0.5 shrink-0"
                          style={{
                            color:
                              primary,
                          }}
                        />
                      )}

                      <p className="text-sm leading-6 text-stone-700">
                        {cartContainsPhysicalProduct
                          ? "Your basket includes a physical product. Delivery details will be confirmed during checkout."
                          : cartContainsCollectionProduct
                            ? "This order includes collection items. The business will confirm collection details with you."
                            : cartContainsDigitalProduct
                              ? "No shipping required. Digital fulfilment details will be provided after purchase."
                              : cartContainsServiceProduct
                                ? "No shipping required. The business will confirm the next steps for your service."
                                : "No shipping required for these items."}
                      </p>

                    </div>
                  )}

                </div>

                {/* ERROR */}

                {checkoutError && (
                  <div role="alert" aria-live="assertive" className="mt-4 rounded-xl border border-red-700 bg-red-50 px-4 py-4 text-red-900">

                    <p className="text-sm font-semibold leading-6 text-red-900">
                      {
                        checkoutError
                      }
                    </p>

                    {appliedDiscountCode && (
                      <button
                        type="button"
                        onClick={
                          removeDiscountCode
                        }
                        className="mt-2 text-xs font-black uppercase tracking-[0.08em] text-red-500 underline"
                      >
                        Remove discount code
                      </button>
                    )}

                  </div>
                )}

                {/* TOTAL */}

                <div className="mt-5 border-t border-stone-100 pt-5">

                  <div className="flex items-center justify-between">

                    <div>

                      <p className="text-sm font-semibold text-stone-600">
                        Subtotal
                      </p>

                      <p className="mt-1 text-xs text-stone-600">
                        Discounts applied at checkout
                      </p>

                    </div>

                    <strong className="font-serif text-3xl italic text-stone-900">
                      {formatCurrency(
                        cartTotal
                      )}
                    </strong>

                  </div>

                </div>

                {/* CHECKOUT */}

                <button
                  type="button"
                  disabled={
                    checkingOut
                  }
                  onClick={() => {
                    if (
                      requiredBeneficiarySpecs.length > 0
                    ) {
                      setCheckoutError(null);
                      setCartOpen(false);
                      setMembershipSetupOpen(true);
                      return;
                    }

                    void startCheckout();
                  }}
                  data-store-primary="true"
                  className="store-primary-action mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-4 text-base font-black uppercase tracking-[0.12em] shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{
                    background:
                      primary,
                  }}
                >
                  {checkingOut ? (
                    <>
                      <Loader2
                        size={13}
                        className="animate-spin"
                      />

                      Preparing checkout...
                    </>
                  ) : (
                    <>
                      {requiredBeneficiarySpecs.length > 0
                        ? "Continue to membership setup"
                        : "Checkout securely"}

                      <ArrowRight
                        size={13}
                      />
                    </>
                  )}
                </button>

                <div className="mt-3 flex items-center justify-center gap-2 text-sm text-white/50">

                  <LockKeyhole
                    size={10}
                  />

                  Secure payment powered by Stripe

                </div>

              </div>
            )}

          </aside>
        </div>
      )}

      {/* =====================================================
          MEMBERSHIP SETUP
      ===================================================== */}

      {membershipSetupOpen && requiredBeneficiarySpecs.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="membership-setup-title"
          className="fixed inset-0 z-[190] overflow-y-auto"
          style={{ background: storeSurface, color: pageText }}
        >
          <div className="sticky top-0 z-20 border-b border-white/10 bg-black/95 backdrop-blur-xl">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
              <button
                type="button"
                disabled={checkingOut}
                onClick={() => {
                  setMembershipSetupOpen(false);
                  setCartOpen(true);
                }}
                className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.12em] text-white/80 disabled:opacity-40"
              >
                <ArrowRight size={13} className="rotate-180" />
                Back to basket
              </button>

              <div className="text-center">
                <p className="text-sm font-black uppercase tracking-[0.16em] text-stone-300">
                  Membership setup
                </p>
                <p className="mt-1 text-sm font-bold text-white/80">
                  Step 1 of 2 · Member details
                </p>
              </div>

              <button
                type="button"
                aria-label="Close membership setup"
                disabled={checkingOut}
                onClick={() => setMembershipSetupOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/70 disabled:opacity-40"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <main className="mx-auto grid max-w-6xl gap-8 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
            <section>
              <div className="max-w-2xl">
                <div
                  className="mb-5 flex h-12 w-12 items-center justify-center rounded-full text-white"
                  style={{ background: primary }}
                >
                  <ShieldCheck size={20} />
                </div>

                <p className="text-sm font-black uppercase tracking-[0.16em]" style={{ color: primary }}>
                  Almost there
                </p>
                <h2 id="membership-setup-title" className="mt-3 font-serif text-4xl italic text-white sm:text-5xl lg:text-6xl">
                  Who is this membership for?
                </h2>
                <p className="mt-4 max-w-2xl rooted-on-dark-muted text-base leading-7 sm:text-lg">
                  Add the details for each person covered by the membership. We use these details to connect the correct access in the MTC app. Payment is handled securely by Stripe on the next step.
                </p>
              </div>

              <div className="mt-8 space-y-5">
                {requiredBeneficiarySpecs.map((spec, index) => {
                  const draft = beneficiaryDrafts[spec.key];

                  return (
                    <div key={spec.key} className="rounded-2xl border border-white/15 bg-white/[0.045] p-6 shadow-sm sm:p-8">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex min-w-0 items-start gap-4">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-black"
                            style={{ background: primary, color: "var(--store-button-text)" }}
                          >
                            {index + 1}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-2xl font-black text-white">{spec.title}</h3>
                            <p className="mt-1 text-sm font-bold uppercase tracking-[0.08em] text-white/55">
                              {spec.productName}{spec.planCode ? ` · ${spec.planCode}` : ""}
                            </p>
                            <p className="mt-2 text-base leading-6 text-white/70">{spec.description}</p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-white/10 px-3 py-2 text-xs font-black uppercase tracking-[0.1em] text-white/75">
                          {spec.beneficiaryType}
                        </span>
                      </div>

                      <div className="mt-6 grid gap-3 sm:grid-cols-2">
                        <label className="block">
                          <span className="mb-2 block text-sm font-black uppercase tracking-[0.1em] text-white/75">First name *</span>
                          <input
                            type="text"
                            value={draft?.firstName || ""}
                            disabled={checkingOut}
                            onChange={(event) => updateBeneficiaryDraft(spec, "firstName", event.target.value)}
                            autoComplete="given-name"
                            required
                            className="w-full rounded-xl border border-white/20 bg-black/25 px-4 py-4 text-base font-semibold text-white outline-none transition placeholder:text-white/30 focus:border-white/45 focus:bg-black/35 disabled:opacity-50"
                          />
                        </label>

                        <label className="block">
                          <span className="mb-2 block text-sm font-black uppercase tracking-[0.1em] text-white/75">Last name *</span>
                          <input
                            type="text"
                            value={draft?.lastName || ""}
                            disabled={checkingOut}
                            onChange={(event) => updateBeneficiaryDraft(spec, "lastName", event.target.value)}
                            autoComplete="family-name"
                            required
                            className="w-full rounded-xl border border-white/20 bg-black/25 px-4 py-4 text-base font-semibold text-white outline-none transition placeholder:text-white/30 focus:border-white/45 focus:bg-black/35 disabled:opacity-50"
                          />
                        </label>

                        <label className="block sm:col-span-2">
                          <span className="mb-2 block text-sm font-black uppercase tracking-[0.1em] text-white/75">
                            Email {spec.emailRequired ? "*" : "(optional)"}
                          </span>
                          <input
                            type="email"
                            value={draft?.email || ""}
                            disabled={checkingOut}
                            onChange={(event) => updateBeneficiaryDraft(spec, "email", event.target.value)}
                            autoComplete="email"
                            className="w-full rounded-xl border border-white/20 bg-black/25 px-4 py-4 text-base font-semibold text-white outline-none transition placeholder:text-white/30 focus:border-white/45 focus:bg-black/35 disabled:opacity-50"
                          />
                        </label>

                        <label className="block sm:col-span-2">
                          <span className="mb-2 block text-sm font-black uppercase tracking-[0.1em] text-white/75">Phone (optional)</span>
                          <input
                            type="tel"
                            value={draft?.phone || ""}
                            disabled={checkingOut}
                            onChange={(event) => updateBeneficiaryDraft(spec, "phone", event.target.value)}
                            autoComplete="tel"
                            className="w-full rounded-xl border border-white/20 bg-black/25 px-4 py-4 text-base font-semibold text-white outline-none transition placeholder:text-white/30 focus:border-white/45 focus:bg-black/35 disabled:opacity-50"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <aside className="lg:sticky lg:top-28 lg:self-start">
              <div className="rounded-2xl border border-white/15 bg-white/[0.045] p-6 shadow-sm sm:p-7">
                <p className="text-sm font-black uppercase tracking-[0.14em] text-white/55">Your membership</p>

                <div className="mt-5 space-y-4">
                  {membershipLines.map((line) => (
                    <div key={line.product.id} className="flex items-start justify-between gap-4 border-b border-stone-100 pb-4 last:border-0 last:pb-0">
                      <div>
                        <p className="text-lg font-black text-white">{line.product.name}</p>
                        <p className="mt-1 text-sm text-white/55">
                          {hasCouplesMembershipInCart &&
                          isFamilyKidsAddonProduct(line.product)
                            ? `Family add-on · £5 monthly saving`
                            : line.quantity > 1
                              ? `${line.quantity} memberships`
                              : "Monthly membership"}
                        </p>
                      </div>
                      <p className="font-serif text-2xl italic text-white">
                        {formatCurrency(getCartLineUnitPrice(line) * line.quantity)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.04] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-semibold text-white/70">Subtotal</span>
                    <strong className="font-serif text-3xl italic text-white">{formatCurrency(cartTotal)}</strong>
                  </div>
                  <p className="mt-2 text-sm leading-5 text-white/55">Any valid discount code from your basket will be verified during checkout.</p>
                </div>

                {checkoutError && (
                  <div className="mt-4 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-4">
                    <p className="text-sm font-semibold leading-6 text-red-200">{checkoutError}</p>
                  </div>
                )}

                <button
                  type="button"
                  disabled={checkingOut}
                  onClick={() => void startCheckout()}
                  data-store-primary="true"
                  className="store-primary-action mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-4 text-base font-black uppercase tracking-[0.12em] shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ background: primary }}
                >
                  {checkingOut ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      Preparing secure payment...
                    </>
                  ) : (
                    <>
                      Continue to secure payment
                      <ArrowRight size={13} />
                    </>
                  )}
                </button>

                <div className="mt-3 flex items-center justify-center gap-2 text-sm text-white/50">
                  <LockKeyhole size={10} />
                  Secure payment powered by Stripe
                </div>
              </div>
            </aside>
          </main>
        </div>
      )}


      <StorefrontGlobalStyles />
    </div>
  );
}

// ============================================================
// PRODUCT CARD
// ============================================================


function MtcMembershipHub({
  membershipsUrl,
  rootedUrl,
  appMembershipUrl,
}: {
  membershipsUrl: string;
  rootedUrl: string;
  appMembershipUrl: string;
}) {
  return (
    <div className="mt-10">
      <div className="grid gap-5 lg:grid-cols-2">
        <a
          href={membershipsUrl}
          className="mtc-hub-card mtc-hub-card--memberships group relative min-h-[390px] overflow-hidden rounded-[28px] border border-white/10 bg-[#102535] p-8 text-white no-underline transition hover:-translate-y-1 hover:border-[#F3E600]/30 sm:p-10 lg:p-12"
        >
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border-[48px] border-white/[.035]" />
          <div className="relative flex h-full flex-col">
            <span className="w-fit rounded-full bg-[#F3E600]/10 px-4 py-2 text-[9px] font-black uppercase tracking-[.18em] text-[#F3E600] ring-1 ring-inset ring-[#F3E600]/20">
              MTC Memberships
            </span>

            <h3 className="mtc-hub-title mt-8 max-w-md text-[clamp(2.6rem,5vw,4.6rem)] font-black leading-[.88] tracking-[-.055em]">
              Find your
              <br />
              membership.
            </h3>

            <p className="mtc-hub-copy mt-6 max-w-md text-sm leading-7 text-white/60">
              Compare Adult, Couples, Kids and Junior memberships, choose the right
              class allowance and start your membership securely.
            </p>

            <span className="mtc-hub-cta mt-auto flex items-center justify-between rounded-full bg-[#F3E600] px-6 py-4 text-[10px] font-black uppercase tracking-[.13em] text-[#07131F]">
              View memberships
              <ArrowRight size={16} />
            </span>
          </div>
        </a>

        <a
          href={rootedUrl}
          className="mtc-hub-card mtc-hub-card--rooted group relative min-h-[390px] overflow-hidden rounded-[28px] bg-[#315B45] p-8 text-white no-underline transition hover:-translate-y-1 sm:p-10 lg:p-12"
        >
          <div className="absolute -bottom-24 -right-16 h-72 w-72 rounded-full border-[52px] border-[#DDF247]/10" />
          <div className="relative flex h-full flex-col">
            <span className="w-fit rounded-full bg-white/10 px-4 py-2 rooted-kicker text-xs font-black uppercase tracking-[.12em] text-[#E9F77A] ring-1 ring-inset ring-white/15">
              Rooted CIC
            </span>

            <h3 className="mtc-hub-title mt-8 max-w-md text-[clamp(2.6rem,5vw,4.6rem)] font-black leading-[.88] tracking-[-.055em]">
              Support
              <br />
              your community.
            </h3>

            <p className="mtc-hub-copy mt-6 max-w-md text-sm leading-7 text-white/65">
              Buy a Fun Day Pass, raffle strips, donate a coffee or choose
              your own amount to support Rooted community projects.
            </p>

            <span className="mtc-hub-cta mt-auto flex items-center justify-between rounded-full bg-[#DDF247] px-6 py-4 text-sm font-black uppercase tracking-[.08em] text-[#173023]">
              Donate to Rooted
              <ArrowRight size={16} />
            </span>
          </div>
        </a>
      </div>

      <div className="mt-5 flex flex-col gap-4 rounded-[22px] border border-white/10 bg-white/[.035] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[9px] font-black uppercase tracking-[.18em] text-[#F3E600]">
            Already a member?
          </p>
          <p className="mt-2 text-sm text-white/60">
            Manage your existing membership and account from the MTC app.
          </p>
        </div>

        <a
          href={appMembershipUrl}
          className="inline-flex shrink-0 items-center justify-center gap-3 rounded-full border border-white/15 px-5 py-3 text-[9px] font-black uppercase tracking-[.13em] text-white no-underline transition hover:bg-white/10"
        >
          Manage membership
          <ArrowRight size={14} />
        </a>
      </div>
    </div>
  );
}

// ============================================================
// ROOTED CIC FUNDRAISING
// ============================================================

function RootedFundraiserSection({
  products,
  primary,
  onAdd,
}: {
  products: Product[];
  primary: string;
  onAdd: (product: Product, customUnitPrice?: number) => void;
}) {
  const [donationAmount, setDonationAmount] = useState("10");
  const [stallAmount, setStallAmount] = useState("10");

  if (!products.length) {
    return null;
  }

  const isDrinkProduct = (product: Product) => {
    const sku = String(product.sku || "").trim().toUpperCase();
    const slug = String(product.slug || "").trim().toLowerCase();

    return (
      sku.startsWith("MTC-DRINK-") ||
      ["celsius", "nocco", "huel-ready-to-drink", "still-water"].includes(slug)
    );
  };

  const directDonation = products.find(
    (product) =>
      String(product.slug || "").toLowerCase() ===
      "rooted-direct-donation"
  );

  const marketStall = products.find(product => String(product.slug || "").toLowerCase() === "rooted-christmas-market-stall");
  const stallValue = Number(stallAmount);
  const stallIsValid = Number.isFinite(stallValue) && stallValue >= 10 && stallValue <= 5000 && Math.round(stallValue * 100) === stallValue * 100;

  const drinkProducts = products.filter(isDrinkProduct);

  const fixedProducts = products.filter(
    (product) =>
      String(product.slug || "").toLowerCase() !==
        "rooted-direct-donation" &&
      String(product.slug || "").toLowerCase() !== "rooted-christmas-market-stall" &&
      !isDrinkProduct(product)
  );

  const parsedDonation = Number(donationAmount);
  const donationIsValid =
    Number.isFinite(parsedDonation) &&
    parsedDonation >= 1 &&
    parsedDonation <= 5000;

  const quickAmounts = [5, 10, 20, 50];

  const rootedGreen = "#315B45";
  const rootedSage = "#DDE8DF";
  const rootedCream = "#F6F1E7";
  const rootedLime = "#DDF247";

  return (
    <section
      id="rooted-fundraising"
      className="relative mt-20 overflow-hidden rounded-[32px] bg-[#F6F1E7] sm:mt-24"
    >
      <div className="relative overflow-hidden bg-[#315B45] px-7 py-10 text-white sm:px-10 sm:py-12 lg:px-14 lg:py-14">
        <div
          aria-hidden="true"
          className="absolute -right-20 -top-28 h-72 w-72 rounded-full border-[52px] border-white/[.05]"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-[-90px] right-[20%] h-44 w-44 rounded-full bg-[#DDF247]/10 blur-2xl"
        />

        <div className="relative grid gap-8 lg:grid-cols-[1.2fr_.8fr] lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 rooted-kicker text-xs font-black uppercase tracking-[.12em] text-[#E9F77A] ring-1 ring-inset ring-white/15">
              <span className="h-1.5 w-1.5 rounded-full bg-[#DDF247]" />
              Rooted CIC Fundraising
            </div>

            <h3 className="mt-6 max-w-4xl text-[clamp(2.7rem,6vw,5.7rem)] font-black uppercase leading-[.84] tracking-[-.055em]">
              Big impact
              <br />
              starts local.
            </h3>
          </div>

          <div className="max-w-lg lg:justify-self-end">
            <p className="rooted-on-dark-muted text-base leading-7">
              Help us make activity, wellbeing and community support more
              accessible across Moray. Pick something fun, donate a coffee,
              or simply give what you can.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {["Community", "Wellbeing", "Accessible activity"].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/15 px-3 py-1.5 rooted-meta text-xs font-bold uppercase tracking-[.08em] text-white"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-10">
        {fixedProducts.length > 0 && (
          <div className="grid gap-4 md:grid-cols-3">
            {fixedProducts.map((product, index) => {
              const slug = String(product.slug || "").toLowerCase();

              const isRaffle =
                slug === "rooted-raffle-ticket" ||
                slug === "rooted-raffle-strip";

              const eyebrow =
                slug === "rooted-childrens-fun-day-pass"
                  ? "Open Day"
                  : isRaffle
                  ? slug === "rooted-raffle-strip"
                    ? "£2 = 5 numbers"
                    : "£2 = 1 entry"
                  : "Pay it forward";

              const cta =
                slug === "rooted-donate-a-coffee"
                  ? "Donate a coffee"
                  : slug === "rooted-raffle-strip"
                  ? "Add raffle strip"
                  : isRaffle
                  ? "Add raffle ticket"
                  : "Add to basket";

              return (
                <article
                  key={product.id}
                  className="group relative flex min-h-[330px] flex-col overflow-hidden rounded-[24px] border border-black/[.07] bg-white p-6 shadow-[0_10px_30px_rgba(49,91,69,.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(49,91,69,.12)] sm:p-7"
                >
                  <div
                    aria-hidden="true"
                    className="absolute right-[-30px] top-[-30px] h-28 w-28 rounded-full bg-[#DDE8DF] transition duration-300 group-hover:scale-125"
                  />

                  <div className="relative flex items-start justify-between gap-5">
                    <div>
                      <p className="rooted-kicker text-xs font-black uppercase tracking-[.12em] text-[#254735]">
                        {eyebrow}
                      </p>

                      <h4 className="mt-3 max-w-[260px] text-[1.65rem] font-black uppercase leading-[.92] tracking-[-.04em] text-stone-950">
                        {product.name}
                      </h4>
                    </div>

                    <span className="relative shrink-0 rounded-full bg-[#DDF247] px-3 py-2 text-sm font-black text-[#1D3327]">
                      {formatCurrency(Number(product.price || 0))}
                    </span>
                  </div>

                  <p className="rooted-body relative mt-6 flex-1 text-base leading-7">
                    {isRaffle
                      ? slug === "rooted-raffle-strip"
                        ? "Each £2 raffle strip gives you 5 unique raffle numbers. Add as many strips as you like — all of your numbers will be emailed to you after payment."
                        : "Every £2 gives you one unique raffle entry. Your raffle number will be emailed to you after payment."
                      : product.description || "Support Rooted CIC through MTC."}
                  </p>

                  <button
                    type="button"
                    aria-label={`${cta}: ${product.name}`}
                    onClick={() => onAdd(product)}
                    className="store-primary-action relative mt-8 flex min-h-12 w-full items-center justify-between rounded-full bg-[#315B45] px-5 py-4 text-sm font-black uppercase tracking-[.08em] text-white transition hover:bg-[#244535]"
                  >
                    <span>{cta}</span>
                    <ArrowRight size={15} />
                  </button>
                </article>
              );
            })}
          </div>
        )}

        {drinkProducts.length > 0 && (
          <section
            id="rooted-drinks"
            className="mt-8 overflow-hidden rounded-[28px] border border-black/[.07] bg-white p-6 sm:p-8 lg:p-10"
          >
            <div className="flex flex-col gap-3 border-b border-black/[.08] pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="rooted-kicker text-xs font-black uppercase tracking-[.12em] text-[#315B45]">
                  Drinks fridge
                </p>
                <h4 className="mt-2 text-3xl font-black uppercase tracking-[-.04em] text-stone-950 sm:text-4xl">
                  Grab a drink
                </h4>
              </div>

              <p className="rooted-body max-w-md text-sm leading-6 text-[#3F4A43]">
                Pick your drink, pay securely online and collect it from the fridge at MTC.
              </p>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {drinkProducts.map((product) => {
                const image = getProductImage(product);

                return (
                  <article
                    key={product.id}
                    className="group flex min-h-[300px] flex-col overflow-hidden rounded-[22px] border border-[#D7DDD8] bg-white shadow-[0_8px_24px_rgba(49,91,69,.07)] transition duration-300 hover:-translate-y-1 hover:border-[#AFC0B5] hover:shadow-[0_16px_36px_rgba(49,91,69,.12)]"
                  >
                    {image && (
                      <div className="relative flex h-36 items-center justify-center overflow-hidden bg-[#F4F7F4] p-4">
                        <img
                          src={image}
                          alt={`${product.name} product`}
                          loading="lazy"
                          className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                    )}

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h5 className="text-lg font-black leading-tight tracking-[-.025em] text-[#171717]">
                          {product.name}
                        </h5>
                        <span
                          className="shrink-0 rounded-full bg-[#DDF247] px-3 py-1.5 text-sm font-black text-[#173023]"
                          aria-label={`Price ${formatCurrency(Number(product.price || 0))}`}
                        >
                          {formatCurrency(Number(product.price || 0))}
                        </span>
                      </div>

                      <p className="mt-3 flex-1 text-sm leading-6 text-[#4B5560]">
                        {product.description || "Available from the MTC drinks fridge."}
                      </p>

                      <button
                        type="button"
                        aria-label={`Add ${product.name} to basket`}
                        onClick={() => onAdd(product)}
                        className="store-primary-action mt-5 flex min-h-12 w-full items-center justify-between rounded-full bg-[#315B45] px-4 py-3 text-xs font-black uppercase tracking-[.08em] text-white transition hover:bg-[#244535]"
                      >
                        <span>Add to basket</span>
                        <Plus size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {marketStall && (
          <div id="rooted-market-stall" className="mt-6 overflow-hidden rounded-[28px] bg-[#315B45] p-7 text-white sm:p-10">
            <p className="text-xs font-black uppercase tracking-[.16em] text-[#DDF247]">Saturday 28 November 2026</p>
            <h4 className="mt-3 text-3xl font-black uppercase tracking-tight sm:text-4xl">Christmas Farmers Market · Book a Stall</h4>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#E5EEE8]">Reserve your stall with a minimum £10 donation to Rooted CIC. You're welcome to give more. We'll ask for your business name, what you sell and whether you can contribute a raffle prize during secure checkout.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {[10, 15, 20, 25].map(amount => (
                <button key={amount} type="button" onClick={() => setStallAmount(String(amount))} aria-pressed={stallValue === amount}
                  className={`rounded-full border px-5 py-3 text-sm font-black ${stallValue === amount ? "border-[#DDF247] bg-[#DDF247] text-[#173023]" : "border-white/30 text-white"}`}>£{amount}</button>
              ))}
            </div>
            <label htmlFor="rooted-stall-amount" className="mt-6 block text-sm font-bold">Your stall donation (£10 minimum)</label>
            <input id="rooted-stall-amount" type="number" min="10" max="5000" step="0.01" inputMode="decimal" value={stallAmount} onChange={e => setStallAmount(e.target.value)}
              className="mt-2 w-full max-w-xs rounded-xl bg-white px-4 py-3 font-bold text-[#173023]" />
            {!stallIsValid && <p role="alert" className="mt-2 text-sm text-[#F4FAAE]">Enter an amount between £10 and £5,000.</p>}
            <button type="button" disabled={!stallIsValid} onClick={() => onAdd(marketStall, Number(stallValue.toFixed(2)))}
              className="mt-5 block rounded-full bg-[#DDF247] px-7 py-4 text-sm font-black uppercase text-[#173023] disabled:opacity-40">Add stall booking to basket · {stallIsValid ? formatCurrency(stallValue) : ""}</button>
            <p className="mt-3 text-xs text-[#E5EEE8]">One stall per checkout. Your booking is confirmed once payment succeeds.</p>
          </div>
        )}

        {directDonation && (
          <div
            id="rooted-direct-donation"
            className="mt-5 overflow-hidden rounded-[28px] bg-[#DDE8DF]"
          >
            <div className="grid lg:grid-cols-[.9fr_1.1fr]">
              <div className="relative overflow-hidden bg-[#DDF247] p-8 text-[#1D3327] sm:p-10 lg:p-12">
                <div
                  aria-hidden="true"
                  className="absolute -bottom-20 -right-16 h-60 w-60 rounded-full border-[45px] border-[#315B45]/10"
                />

                <div className="relative">
                  <p className="rooted-kicker text-xs font-black uppercase tracking-[.12em] text-[#254735]">
                    Give any amount
                  </p>

                  <h4 className="mt-5 text-[clamp(2.5rem,5vw,4.7rem)] font-black uppercase leading-[.84] tracking-[-.055em]">
                    Your £5
                    <br />
                    matters.
                  </h4>

                  <p className="mt-6 max-w-sm text-base font-medium leading-7 text-[#254735]">
                    No donation is too small. Choose an amount that suits you
                    and help Rooted keep creating opportunities for the local
                    community.
                  </p>
                </div>
              </div>

              <div className="bg-[#315B45] p-8 text-white sm:p-10 lg:p-12">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="rooted-kicker text-xs font-black uppercase tracking-[.12em] text-[#E9F77A]">
                      Direct donation
                    </p>
                    <h5 className="mt-2 text-2xl font-black uppercase tracking-[-.035em]">
                      Choose your amount
                    </h5>
                  </div>

                  <span className="hidden rooted-meta text-xs font-bold uppercase tracking-[.08em] text-white sm:block">
                    Secure checkout
                  </span>
                </div>

                <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {quickAmounts.map((amount) => {
                    const selected = Number(donationAmount) === amount;

                    return (
                      <button
                        key={amount}
                        type="button"
                        aria-pressed={selected}
                        aria-label={`Donate £${amount}`}
                        onClick={() => setDonationAmount(String(amount))}
                        className={`rounded-2xl border px-4 py-4 text-lg font-black transition ${
                          selected
                            ? "border-[#DDF247] bg-[#DDF247] text-[#1D3327]"
                            : "border-white/15 bg-white/[.06] text-white hover:border-white/35 hover:bg-white/[.10]"
                        }`}
                      >
                        £{amount}
                      </button>
                    );
                  })}
                </div>

                <div className="my-6 flex items-center gap-4">
                  <span className="h-px flex-1 bg-white/15" />
                  <span className="rooted-meta text-xs font-black uppercase tracking-[.08em] text-white">
                    Or another amount
                  </span>
                  <span className="h-px flex-1 bg-white/15" />
                </div>

                <div className="flex items-center rounded-2xl bg-white px-5 shadow-sm ring-1 ring-inset ring-black/5">
                  <span className="text-xl font-black text-[#315B45]">
                    £
                  </span>

                  <label htmlFor="rooted-donation-amount" className="sr-only">
                    Custom donation amount in pounds
                  </label>
                  <input
                    id="rooted-donation-amount"
                    aria-describedby="rooted-donation-help"
                    aria-invalid={!donationIsValid}
                    type="number"
                    min="1"
                    max="5000"
                    step="0.01"
                    inputMode="decimal"
                    value={donationAmount}
                    onChange={(event) =>
                      setDonationAmount(event.target.value)
                    }
                    className="min-w-0 flex-1 bg-transparent px-3 py-5 text-xl font-black text-stone-950 outline-none"
                    placeholder="Enter amount"
                  />
                </div>

                {!donationIsValid && (
                  <p id="rooted-donation-help" role="alert" className="mt-3 text-sm font-semibold text-[#F4FAAE]">
                    Enter a donation between £1 and £5,000.
                  </p>
                )}

                {donationIsValid && (
                  <p id="rooted-donation-help" className="sr-only">
                    Enter an amount between £1 and £5,000.
                  </p>
                )}

                <button
                  type="button"
                  aria-label={
                    donationIsValid
                      ? `Add ${formatCurrency(parsedDonation)} donation to basket`
                      : "Enter a valid donation amount"
                  }
                  disabled={!donationIsValid}
                  onClick={() =>
                    onAdd(
                      directDonation,
                      Number(parsedDonation.toFixed(2))
                    )
                  }
                  className="mt-4 flex w-full items-center justify-between rounded-full bg-[#DDF247] px-6 py-4 text-sm font-black uppercase tracking-[.08em] text-[#173023] transition hover:-translate-y-0.5 hover:bg-[#E8F86F] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <span>
                    Donate{" "}
                    {donationIsValid
                      ? formatCurrency(parsedDonation)
                      : ""}
                  </span>
                  <ArrowRight size={15} />
                </button>

                <p className="mt-4 text-center text-sm leading-6 text-[#E5EEE8]">
                  Every contribution supports Rooted CIC community projects.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// ============================================================
// MTC MEMBERSHIP SECTIONS
// ============================================================

function isMtcJanuaryReset(product: Product) {
  return /january[\s_-]*reset|jan[\s_-]*reset/i.test(`${product.name || ""} ${product.slug || ""} ${product.sku || ""}`);
}

function isMtcCourse(product: Product) {
  const value = `${product.name || ""} ${product.slug || ""} ${product.category || ""} ${product.sku || ""}`;
  return isMtcJanuaryReset(product) || /\bcourses?\b|\bprogrammes?\b|\bbeginner\b|mum[\s_-]*fit|\b\d+[\s-]*weeks?\b/i.test(value);
}

function mtcCourseTitle(product: Product) {
  const name = String(product.name || "Course");
  if (isMtcJanuaryReset(product)) return name;
  // Use evergreen titles for recurring courses, rather than advertising an old intake.
  if (/mum[\s_-]*fit/i.test(name)) return "Mum Fit";
  if (/hyrox/i.test(name)) return /beginner/i.test(name) ? "Beginner HYROX Course" : "HYROX Course";
  if (/crossfit/i.test(name)) return /beginner/i.test(name) ? "Beginner CrossFit Course" : "CrossFit Course";
  return name.replace(/\s*[-–—|,(]?\s*(?:starting\s+|starts\s+|from\s+)?(?:\d{1,2}(?:st|nd|rd|th)?\s+)?(?:January|February|March|April|May|June|July|August|September|October|November|December)(?:\s+\d{1,2}(?:st|nd|rd|th)?)?(?:\s+\d{4})?\s*\)?$/i, "").trim() || name;
}

function ProductDetailView({
  product,
  primary,
  onAdd,
  onRequest,
}: {
  product: Product;
  primary: string;
  onAdd: () => void;
  onRequest: () => void;
}) {
  const offshore =
    product.id === "9e0f2082-d795-45ab-bbc4-339f11e35365";

  const model = inferSellingModel(product);
  const contactOnly =
    offshore ||
    product.purchase_access === "contact_only" ||
    model === "customisable" ||
    model === "request_to_order";

  const recurring = product.purchase_type === "subscription";
  const image = getProductImage(product);
  const unavailable = !contactOnly && isOutOfStock(product);

  const benefits = [
    product.unlimited === true || offshore
      ? "Unlimited classes"
      : null,
    Number(product.weekly_limit) > 0
      ? `${product.weekly_limit} sessions per week`
      : null,
    Number(product.monthly_limit) > 0
      ? `${product.monthly_limit} sessions per month`
      : null,
    offshore ? "No joining fee" : null,
    offshore ? "Three-month minimum membership" : null,
    offshore ? "30 days’ cancellation notice after the minimum term" : null,
    offshore ? "Work eligibility must be confirmed by the club" : null,
    recurring ? "Recurring membership payment" : "One-off payment",
  ].filter(Boolean);

  return (
    <article
      className="overflow-hidden border"
      style={{
        background: "var(--store-surface)",
        borderRadius: "var(--store-radius)",
      }}
    >
      <div className={image ? "grid lg:grid-cols-2" : ""}>
        {image && (
          <img
            src={image}
            alt={product.name}
            className="h-full min-h-[280px] w-full object-cover"
          />
        )}

        <div className="p-7 sm:p-12">
          <p
            className="text-xs font-black uppercase tracking-widest"
            style={{ color: primary }}
          >
            {offshore ? "For rotational workers" : product.category || "Product details"}
          </p>

          <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-6xl">
            {product.name}
          </h1>

          <p className="mt-6 text-5xl font-black">
            {formatCurrency(product.price)}
            {recurring && (
              <span className="ml-2 text-sm font-medium">
                / {product.billing_interval || "month"}
              </span>
            )}
          </p>

          <p
            className="mt-6 whitespace-pre-line text-base leading-8"
            style={{ color: "var(--store-muted)" }}
          >
            {product.description || getProductFulfilmentText(product)}
          </p>

          <div className="my-8 space-y-4 border-y py-7">
            {benefits.map((benefit) => (
              <div key={benefit} className="flex items-start gap-3">
                <Check size={18} style={{ color: primary }} />
                <span>{benefit}</span>
              </div>
            ))}
          </div>

          {offshore && (
            <p className="mb-6 text-sm leading-6">
              Contact the team to confirm your eligibility.
              If a monthly membership is unsuitable, ask us about
              the Flexible Workers’ 10-Class Pack.
            </p>
          )}

          <button
            type="button"
            disabled={unavailable}
            onClick={contactOnly ? onRequest : onAdd}
            className="store-primary-action flex w-full items-center justify-between px-6 py-5 text-sm font-black uppercase tracking-wider disabled:opacity-50"
            style={{
              background: primary,
              color: "var(--store-button-text)",
              borderRadius: "var(--store-radius)",
            }}
          >
            {contactOnly
              ? "Contact us"
              : unavailable
                ? "Unavailable"
                : isMtcJanuaryReset(product)
                  ? "Claim my place"
                  : isMtcCourse(product)
                    ? "Book course"
                    : recurring
                      ? "Choose membership"
                      : "Add to basket"}
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}

function MembershipShopSections({
  products,
  primary,
  onChoose,
}: {
  products: Product[];
  primary: string;
  onChoose: (product: Product) => void;
}) {
  const classify = (product: Product) => {
    const value = `${product.name || ""} ${product.sku || ""} ${(product as any).external_plan_code || ""}`.toLowerCase();
    if (isMtcJanuaryReset(product)) return "reset";
    if (isMtcCourse(product)) return "course";
    if (/junior/.test(value)) return "junior";
    if (/kid|child/.test(value)) return "kids";
    if (/student/.test(value)) return "student";
    if (String(product.external_plan_code || "").toUpperCase() === "OPEN_GYM_ONLY" || /open gym only/.test(value)) return "opengym";
    if (/couple|joint|partner/.test(value)) return "joint";
    if (product.purchase_type === "one_off" || /walk[ -]?in|drop[ -]?in|day pass|single session|one[ -]?off/.test(value)) return "dropin";
    return "adult";
  };

  const sections = [
    {
      key: "course",
      eyebrow: "Coached training",
      title: "Courses",
      description: "Build confidence and develop your skills with coached training. Contact the club to confirm the next intake.",
    },
    {
      key: "adult",
      eyebrow: "For you",
      title: "Adult memberships",
      description: "Choose your weekly allowance or go unlimited.",
    },
    {
      key: "opengym",
      eyebrow: "Train your way",
      title: "Open Gym membership",
      description: "Independent Open Gym training, up to 13 sessions per month for £39. Coached classes are not included.",
    },
    {
      key: "student",
      eyebrow: "Student savings",
      title: "Student memberships",
      description: "Save 10% on our standard 13-class and Unlimited memberships. Valid student identification required.",
    },
    {
      key: "joint",
      eyebrow: "Train together",
      title: "Couples memberships",
      description: "One membership covering two adults, with access managed individually in the MTC app.",
    },
    {
      key: "kids",
      eyebrow: "Junior training",
      title: "Kids memberships",
      description: "Choose 1, 2 or 3 Kids sessions per week, with Adult Open Gym options where available.",
    },
    {
      key: "junior",
      eyebrow: "Ages 13–17",
      title: "Junior memberships",
      description: "Choose 4 or 8 eligible coached adult classes per calendar month. Parent or guardian consent required. Kids classes and Open Gym are not included.",
    },
    {
      key: "dropin",
      eyebrow: "No membership needed",
      title: "Drop-in",
      description: "Pay for a single session without starting a monthly membership.",
    },
  ] as const;

  return (
    <div className="mt-12 space-y-16 lg:space-y-20">
      {sections.map((section) => {
        const items = products.filter((product) => classify(product) === section.key);
        if (!items.length) return null;

        return (
          <section key={section.key} id={`memberships-${section.key}`}>
            <div className="mb-7 border-b border-white/10 pb-6">
              <p className="text-sm font-black uppercase tracking-[.16em]" style={{ color: primary }}>
                {section.eyebrow}
              </p>
              <h3 className="mt-2 text-3xl font-black uppercase tracking-[-.035em] sm:text-4xl lg:text-5xl">
                {section.title}
              </h3>
              <p className="mt-3 max-w-2xl text-base leading-7" style={{ color: "var(--store-muted)" }}>
                {section.description}
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((product) => (
                <MembershipCard
                  key={product.id}
                  product={product}
                  primary={primary}
                  onChoose={() => onChoose(product)}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function MembershipCard({
  product,
  primary,
  onChoose,
}: {
  product: Product;
  primary: string;
  onChoose: () => void;
}) {
  const name = String(product?.name || "Membership");
  const price = Number(product?.price || 0);
  const purchaseType = String((product as any)?.purchase_type || "").toLowerCase();
  const productType = String((product as any)?.product_type || "").toLowerCase();
  const category = String((product as any)?.category || "").toLowerCase();
  const sku = String(product?.sku || "").toLowerCase();

  const januaryReset = isMtcJanuaryReset(product);
  const course = isMtcCourse(product);
  const oneOff =
    course ||
    purchaseType === "one_off" ||
    productType !== "membership" &&
      (/walk[ -]?in|drop[ -]?in|day pass|single session|one[ -]?off/.test(`${name} ${sku} ${category}`.toLowerCase()));

  const contactOnly =
    product.purchase_access === "contact_only" ||
    product.id === "9e0f2082-d795-45ab-bbc4-339f11e35365";

  const unlimited = !oneOff &&
    (product.unlimited === true || /unlimited/i.test(name));
  const couple = !oneOff && /couple/i.test(name);
  const junior = !oneOff && (/^JUNIOR_/.test(String(product.external_plan_code || "").toUpperCase()) || /junior/i.test(name));
  const kids = !oneOff && /kid/i.test(name);
  const openGym = /open gym/i.test(name);
  const openGymOnly = String(product.external_plan_code || "").toUpperCase() === "OPEN_GYM_ONLY";
  const student = /^STUDENT_/.test(String(product.external_plan_code || "").toUpperCase());
  const monthlyLimit = Number(product.monthly_limit);
  const standardPrice = Number(product.compare_at_price || 0);

  const frequency = januaryReset ? "6 weeks, 3 coached sessions a week"
    : course ? (name.match(/\d+\s*[- ]?week(?:s)?/i)?.[0] || "Coached course")
    : junior && monthlyLimit > 0
    ? `${monthlyLimit} classes per calendar month`
    : openGymOnly
    ? "13 Open Gym sessions per month"
    : student && !unlimited && monthlyLimit === 13
      ? "13 classes per month"
    : oneOff
    ? "One session"
    : unlimited
      ? "Unlimited training"
      : (name.match(/\d+\s*Per Week/i)?.[0] || "Monthly membership");

  const audience = oneOff
    ? "One-off"
    : student
      ? "Student"
    : junior
      ? "Junior"
    : kids
      ? "Kids"
      : couple
        ? "Couples"
        : "Adult";

  const title = course ? mtcCourseTitle(product) : oneOff
    ? name
    : name.replace(/^(Adult|Couples|Kids|Junior)\s*[–—-]\s*/i, "");

  return (
    <article
      className="relative flex min-h-[430px] flex-col overflow-hidden border p-7 sm:p-8 lg:p-10"
      style={{
        background: "var(--store-surface)",
        borderColor: unlimited ? primary : "var(--store-border)",
        borderRadius: "var(--store-radius)",
      }}
    >
      {unlimited && !contactOnly && (
        <div
          className="absolute right-0 top-0 px-5 py-2 text-[8px] font-black uppercase tracking-[.18em]"
          style={{ background: primary, color: "var(--store-button-text)" }}
        >
          Most flexible
        </div>
      )}

      <div>
        <p
          className="text-[9px] font-black uppercase tracking-[.22em]"
          style={{ color: primary }}
        >
          {januaryReset ? "January Reset · 6-week programme" : course ? "Coached course" : oneOff ? "One-off session" : `${audience} membership`}
        </p>

        <h3 className="mt-5 text-4xl font-black uppercase leading-[.95] tracking-[-.04em] sm:text-5xl">
          {title}
        </h3>

        <ProductDetailsLink product={product} />

        <p
          className="mt-4 text-sm leading-6"
          style={{ color: "var(--store-muted)" }}
        >
          {januaryReset ? "Kick-start your training with six weeks of coached sessions at Moray Training Club." : course ? "Build confidence and improve your skills with coached training. Contact the club to confirm the next intake." : product?.description ||
            (oneOff
              ? "Book a single session at Moray Training Club with no monthly membership required."
              : `${frequency} at ${audience === "Adult" ? "the club" : "Moray Training Club"}.`)}
        </p>
      </div>

      <div
        className="my-7 h-px w-full"
        style={{ background: "var(--store-border)" }}
      />

      <div className="space-y-3 text-sm">
        <div className="flex items-center gap-3">
          <Check size={16} style={{ color: primary }} />
          <span>{frequency}</span>
        </div>

        <div className="flex items-center gap-3">
          <Check size={16} style={{ color: primary }} />
          <span>
            {oneOff
              ? "No monthly membership required"
              : "Book and manage sessions in the MTC app"}
          </span>
        </div>

        {oneOff && (
          <div className="flex items-center gap-3">
            <Check size={16} style={{ color: primary }} />
            <span>One-time payment</span>
          </div>
        )}

        {junior && (
          <>
            <div className="flex items-center gap-3">
              <Check size={16} style={{ color: primary }} />
              <span>Ages 13–17 · guardian consent required</span>
            </div>
            <div className="flex items-center gap-3">
              <Check size={16} style={{ color: primary }} />
              <span>Eligible coached adult classes · no Open Gym</span>
            </div>
          </>
        )}

        {student && !oneOff && (
          <div className="flex items-center gap-3">
            <Check size={16} style={{ color: primary }} />
            <span>10% student discount · student ID required</span>
          </div>
        )}

        {openGymOnly && (
          <div className="flex items-center gap-3">
            <Check size={16} style={{ color: primary }} />
            <span>Open Gym only · no coached classes</span>
          </div>
        )}

        {openGym && !openGymOnly && !oneOff && (
          <div className="flex items-center gap-3">
            <Check size={16} style={{ color: primary }} />
            <span>Includes adult open gym access</span>
          </div>
        )}

        {couple && !oneOff && (
          <div className="flex items-center gap-3">
            <Check size={16} style={{ color: primary }} />
            <span>Membership for two adults</span>
          </div>
        )}
      </div>

      <div className="mt-auto pt-9">
        <div className="flex items-end gap-2">
          <span className="text-5xl font-black tracking-[-.05em]">
            {formatCurrency(price)}
          </span>

          {!oneOff && (
            <span
              className="pb-1 text-xs font-bold uppercase tracking-[.12em]"
              style={{ color: "var(--store-muted)" }}
            >
              / month
            </span>
          )}
        </div>

        {student && standardPrice > price && (
          <p className="mt-2 text-xs font-semibold" style={{ color: "var(--store-muted)" }}>
            <span className="line-through">{formatCurrency(standardPrice)}</span> standard price · save 10%
          </p>
        )}

        {oneOff && (
          <p
            className="mt-2 text-[10px] font-bold uppercase tracking-[.14em]"
            style={{ color: "var(--store-muted)" }}
          >
            {januaryReset ? "One-time payment for all 6 weeks" : course ? "Full course payment" : "One-time payment"}
          </p>
        )}

        <button
          type="button"
          onClick={onChoose}
          aria-label={`${contactOnly ? "Contact us about" : januaryReset ? "Claim my place on" : course ? "Book" : oneOff ? "Book" : "Choose"} ${title} for ${formatCurrency(price)}${oneOff ? "" : " per month"}`}
          data-store-primary="true"
          className="store-primary-action mt-6 flex w-full items-center justify-between px-5 py-4 text-[10px] font-black uppercase tracking-[.16em] transition hover:-translate-y-0.5"
          style={{
            background: primary,
            color: "var(--store-button-text)",
            borderRadius: "var(--store-radius)",
          }}
        >
          {contactOnly ? "Contact us" : januaryReset ? "Claim my place" : course ? "Book course" : oneOff ? "Book one-off session" : "Choose membership"}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

function OrganisedTypesServiceSections({
  products,
  primary,
  onAdd,
  onRequest,
}: {
  products: Product[];
  primary: string;
  onAdd: (product: Product) => void;
  onRequest: (product: Product) => void;
}) {
  const sections = [
    {category: "Websites", eyebrow: "Digital foundations", title: "Websites designed to move you forward.", description: "From a focused three-page launch to a complete online shop — find the right fit for your business."},
    {category: "Branding", eyebrow: "Visual identity", title: "Make your first impression count.", description: "Considered brand identities that feel like you and give your business room to grow."},
    {category: "Marketing", eyebrow: "Get noticed", title: "Marketing with purpose.", description: "From a strong social presence to ongoing campaign support."},
    {category: "Google Ads", eyebrow: "Paid search", title: "Be found by the right people.", description: "Advertising setup and management, with ad spend always separate."},
    {category: "SEO", eyebrow: "Organic visibility", title: "Show up where it matters.", description: "Search optimisation, audits and ongoing improvements."},
    {category: "Business Consultancy", eyebrow: "Business growth", title: "A clearer plan for what comes next.", description: "Practical advice and structured support for ambitious businesses."},
    {category: "Additional Services", eyebrow: "Finishing touches", title: "The extras that make it work.", description: "Website updates, email marketing and automation support."},
  ];
  const addOns = products.filter((product) => product.category === "Website Add-ons");
  const coreMonthlySkus = [
    "MONTHLY-WEB-CARE",
    "MONTHLY-SOCIAL-ESS",
    "MONTHLY-SOCIAL-GROWTH",
    "MONTHLY-MARKETING-PARTNER",
  ];
  const websiteOrder = ["WEB-MICRO", "WEB-STARTER", "WEB-SMALL", "WEB-PRO", "WEB-ENTERPRISE"];

  return (
    <div className="mt-10 space-y-16">
      {sections.map((section) => {
        let sectionProducts = products.filter((product) => product.category === section.category);
        if (!sectionProducts.length) return null;

        if (section.category === "Websites") {
          sectionProducts = [...sectionProducts].sort((a, b) => {
            const ai = websiteOrder.indexOf(String(a.sku || ""));
            const bi = websiteOrder.indexOf(String(b.sku || ""));
            return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
          });
        }

        const coreMonthly = section.category === "Monthly Services"
          ? coreMonthlySkus.map((sku) => sectionProducts.find((product) => product.sku === sku)).filter(Boolean) as Product[]
          : [];
        const specialistMonthly = section.category === "Monthly Services"
          ? sectionProducts.filter((product) => !coreMonthlySkus.includes(String(product.sku || "")))
          : [];
        const displayedProducts = section.category === "Monthly Services" ? coreMonthly : sectionProducts;
        const sectionId = `tots-${section.category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

        return (
          <section key={section.category} id={sectionId} className="scroll-mt-28">
            <div className="flex flex-col gap-3 border-b border-stone-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[8px] font-black uppercase tracking-[0.18em]" style={{ color: primary }}>{section.eyebrow}</p>
                <h3 className="mt-2 font-serif text-3xl italic tracking-[-0.025em] text-stone-900 sm:text-4xl">{section.title}</h3>
                <p className="mt-3 max-w-2xl text-xs leading-6 text-stone-500">{section.description}</p>
              </div>
              <p className="shrink-0 text-[9px] font-bold text-stone-400">
                {section.category === "Monthly Services" ? `${coreMonthly.length} core packages` : `${sectionProducts.length} ${sectionProducts.length === 1 ? "option" : "options"}`}
              </p>
            </div>

            <div className={`mt-6 grid gap-5 sm:grid-cols-2 ${section.category === "Monthly Services" ? "lg:grid-cols-2 xl:grid-cols-4" : "lg:grid-cols-3 xl:grid-cols-4"}`}>
              {displayedProducts.map((product) => (
                <div key={product.id} className={product.sku === "MONTHLY-MARKETING-PARTNER" ? "relative rounded-[26px] ring-2 ring-offset-4" : ""} style={product.sku === "MONTHLY-MARKETING-PARTNER" ? { ['--tw-ring-color' as any]: primary } : undefined}>
                  {product.sku === "MONTHLY-MARKETING-PARTNER" && (
                    <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-1.5 text-[7px] font-black uppercase tracking-[0.16em] text-white shadow-sm" style={{ background: primary }}>
                      Full-service support
                    </div>
                  )}
                  <ProductCard
                    product={product}
                    primary={primary}
                    onAdd={() => onAdd(product)}
                    onRequest={() => onRequest(product)}
                    featuredLayout={section.category === "Monthly Services"}
                  />
                </div>
              ))}
            </div>

            {section.category === "Monthly Services" && specialistMonthly.length > 0 && (
              <details className="group mt-7 rounded-[24px] border border-stone-200 bg-white p-5 sm:p-7">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                  <div>
                    <p className="text-[8px] font-black uppercase tracking-[0.18em]" style={{ color: primary }}>Specialist monthly support</p>
                    <h4 className="mt-2 text-lg font-black tracking-[-0.02em] text-stone-900">Need something more specific?</h4>
                    <p className="mt-1 text-[11px] leading-5 text-stone-500">Google Ads, email marketing, SEO and flexible business support are available as standalone monthly services.</p>
                  </div>
                  <div className="flex items-center gap-3 text-stone-400">
                    <span className="text-[9px] font-bold">{specialistMonthly.length} services</span>
                    <ChevronDown size={18} className="transition group-open:rotate-180" />
                  </div>
                </summary>
                <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {specialistMonthly.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      primary={primary}
                      onAdd={() => onAdd(product)}
                      onRequest={() => onRequest(product)}
                    />
                  ))}
                </div>
              </details>
            )}
          </section>
        );
      })}

      {addOns.length > 0 && (
        <details className="group rounded-[24px] border border-stone-200 bg-white p-5 sm:p-7">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
            <div>
              <p className="text-[8px] font-black uppercase tracking-[0.18em]" style={{ color: primary }}>Optional extras</p>
              <h3 className="mt-2 text-xl font-black tracking-[-0.02em] text-stone-900">Website add-ons & one-off fixes</h3>
              <p className="mt-1 text-[11px] leading-5 text-stone-500">Extra pages, integrations, SEO, portals and troubleshooting when your website needs more.</p>
            </div>
            <ChevronDown size={18} className="shrink-0 text-stone-400 transition group-open:rotate-180" />
          </summary>
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {addOns.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                primary={primary}
                onAdd={() => onAdd(product)}
                onRequest={() => onRequest(product)}
              />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function ProductCard({
  product,
  primary,
  onAdd,
  onRequest,
  featuredLayout = false,
}: {
  product: Product;
  primary: string;
  onAdd: () => void;
  onRequest: () => void;
  featuredLayout?: boolean;
}) {
  const image =
    getProductImage(
      product
    );

  const outOfStock =
    isOutOfStock(
      product
    );

  const lowStock =
    isLowStock(
      product
    );

  const available =
    getAvailableQuantity(
      product
    );

  const compareAt =
    Number(
      product.compare_at_price ||
        0
    );

  const price =
    Number(
      product.price ||
        0
    );

  const onSale =
    compareAt >
      price &&
    price >
      0;

  const typeLabel =
    getProductTypeLabel(
      product
    );

  const sellingModel =
    inferSellingModel(
      product
    );

  const requestAction =
    product.purchase_access === "contact_only" ||
    sellingModel ===
      "customisable" ||
    sellingModel ===
      "request_to_order";

  const saving =
    onSale
      ? compareAt -
        price
      : 0;

  return (
    <article
      className="store-product-card group flex min-w-0 flex-col overflow-hidden border transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_55px_rgba(0,0,0,0.16)]"
      style={{
        borderRadius:
          "var(--store-radius)",
        background:
          "var(--store-surface)",
        borderColor:
          "var(--store-border)",
      }}
    >

      {/* IMAGE */}

      {image && (
      <div
        className={`store-product-image relative overflow-hidden bg-[#f2f0ec] ${
          featuredLayout
            ? "aspect-[16/11]"
            : "aspect-[4/3]"
        }`}
      >
        <img
          src={image}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]"
        />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">

          {product.featured && (
            <span
              className="rounded-full px-3 py-1.5 text-[6px] font-black uppercase tracking-[0.13em] text-white shadow-sm"
              style={{
                background:
                  primary,
              }}
            >
              Featured
            </span>
          )}

          {onSale && (
            <span className="rounded-full bg-stone-900 px-3 py-1.5 text-[6px] font-black uppercase tracking-[0.13em] text-white shadow-sm">
              Save{" "}
              {formatCurrency(
                saving
              )}
            </span>
          )}

          {outOfStock && (
            <span className="rounded-full bg-white px-3 py-1.5 text-[6px] font-black uppercase tracking-[0.13em] text-stone-500 shadow-sm">
              Unavailable
            </span>
          )}

        </div>

        <div className="absolute bottom-3 right-3">

          <span className="rounded-full bg-white/90 px-3 py-1.5 text-[6px] font-black uppercase tracking-[0.12em] text-stone-500 shadow-sm backdrop-blur">
            {
              typeLabel
            }
          </span>

        </div>
      </div>
      )}

      {/* CONTENT */}

      <div className="store-product-content flex flex-1 flex-col p-5">

        <p
          className="text-[7px] font-black uppercase tracking-[0.16em]"
          style={{
            color:
              primary,
          }}
        >
          {product.category ||
            "General"}
        </p>

        <h3 className="mt-2 line-clamp-2 text-[15px] font-bold leading-5 text-stone-800">
          {
            product.name
          }
        </h3>

        <ProductDetailsLink product={product} />

        {product.description ? (
          <p className="mt-2 line-clamp-2 min-h-[42px] text-[10px] leading-5 text-stone-400">
            {
              product.description
            }
          </p>
        ) : (
          <div className="min-h-[50px]" />
        )}

        <div className="mt-3 flex items-start gap-2 rounded-xl bg-stone-50 px-3 py-2.5">
          {sellingModel ===
          "physical" ? (
            <Truck
              size={12}
              className="mt-0.5 shrink-0"
              style={{
                color:
                  primary,
              }}
            />
          ) : sellingModel ===
              "collect" ? (
            <MapPin
              size={12}
              className="mt-0.5 shrink-0"
              style={{
                color:
                  primary,
              }}
            />
          ) : (
            <Check
              size={12}
              className="mt-0.5 shrink-0"
              style={{
                color:
                  primary,
              }}
            />
          )}

          <p className="text-[8px] leading-4 text-stone-500">
            {getProductFulfilmentText(
              product
            )}
          </p>
        </div>

        <div className="mt-auto pt-5">

          <div className="flex items-end justify-between gap-3">

            <div>

              <div className="flex items-end gap-2">

                <p className="font-serif text-[1.8rem] italic leading-none text-stone-900">
                  {formatCurrency(product.price)}
                  {product.purchase_type === "subscription" && product.billing_interval && (
                    <span className="ml-1 font-sans text-[10px] font-bold not-italic uppercase tracking-[0.08em] text-stone-400">
                      / {product.billing_interval}
                    </span>
                  )}
                </p>

                {onSale && (
                  <p className="pb-0.5 text-[9px] text-stone-400 line-through">
                    {formatCurrency(
                      compareAt
                    )}
                  </p>
                )}

              </div>

              {lowStock &&
                available !==
                  null && (
                  <p className="mt-2 text-[7px] font-black uppercase tracking-[0.12em] text-amber-600">
                    Only{" "}
                    {
                      available
                    }{" "}
                    left
                  </p>
                )}

            </div>
          </div>

          <button
            type="button"
            disabled={
              outOfStock &&
              !requestAction
            }
            onClick={
              requestAction
                ? onRequest
                : onAdd
            }
            data-store-primary="true"
            className="store-primary-action mt-4 flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            style={{
              background:
                outOfStock &&
                !requestAction
                  ? "#d6d3d1"
                  : primary,
            }}
          >
            <span className="text-xs font-black uppercase tracking-[0.08em]">
              {outOfStock &&
              !requestAction
                ? "Unavailable"
                : product.purchase_access === "contact_only"
                  ? "Contact us"
                  : getProductActionLabel(product)}
            </span>

            {(!outOfStock ||
              requestAction) && (
              <ArrowRight
                size={12}
              />
            )}
          </button>

        </div>
      </div>
    </article>
  );
}

// ============================================================
// SECTION HEADING
// ============================================================

function SectionHeading({
  eyebrow,
  title,
  description,
  primary,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  primary: string;
}) {
  return (
    <div>

      <p
        className="text-[8px] font-black uppercase tracking-[0.22em]"
        style={{
          color:
            primary,
        }}
      >
        {
          eyebrow
        }
      </p>

      <h2 className="mt-2 font-serif text-4xl italic tracking-[-0.025em] text-stone-900 sm:text-5xl">
        {
          title
        }
      </h2>

      {description && (
        <p className="mt-2 max-w-xl text-sm leading-6 text-stone-500">
          {
            description
          }
        </p>
      )}

    </div>
  );
}

// ============================================================
// TRUST ITEM
// ============================================================

function TrustItem({
  icon,
  text,
  primary,
}: {
  icon: React.ReactNode;
  text: string;
  primary: string;
}) {
  return (
    <div className="flex items-center gap-2 text-sm font-semibold text-stone-600">

      <span
        style={{
          color:
            primary,
        }}
      >
        {
          icon
        }
      </span>

      {
        text
      }

    </div>
  );
}

// ============================================================
// CONTACT ITEM
// ============================================================

function ContactItem({
  href,
  icon,
  label,
  primary,
  external = false,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  primary: string;
  external?: boolean;
}) {
  return (
    <a
      href={
        href
      }
      target={
        external
          ? "_blank"
          : undefined
      }
      rel={
        external
          ? "noopener noreferrer"
          : undefined
      }
      className="flex min-w-0 items-center gap-3 rounded-2xl bg-white/5 p-4 no-underline transition hover:bg-white/10"
    >
      <span
        style={{
          color:
            primary,
        }}
      >
        {
          icon
        }
      </span>

      <span className="truncate text-xs text-stone-300">
        {
          label
        }
      </span>
    </a>
  );
}

// ============================================================
// MOBILE MENU LINK
// ============================================================

function MobileMenuLink({
  href,
  label,
  onClick,
}: {
  href: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <a
      href={
        href
      }
      onClick={
        onClick
      }
      className="flex items-center justify-between rounded-2xl bg-stone-50 px-4 py-4 text-sm font-semibold text-stone-700 no-underline"
    >
      {
        label
      }

      <ArrowRight
        size={14}
      />
    </a>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="mt-8 rounded-[2rem] border border-dashed border-stone-200 bg-white py-20 text-center">

      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-stone-50 text-stone-300">
        {
          icon
        }
      </div>

      <p className="mt-5 text-sm font-bold text-stone-600">
        {
          title
        }
      </p>

      <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-stone-400">
        {
          description
        }
      </p>

    </div>
  );
}

// ============================================================
// INPUT
// ============================================================

function StoreInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (
    value: string
  ) => void;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div>

      <label
        htmlFor={
          id
        }
        className="mb-2 block text-[8px] font-black uppercase tracking-[0.16em] text-stone-400"
      >
        {
          label
        }
      </label>

      <input
        id={
          id
        }
        type={
          type
        }
        value={
          value
        }
        onChange={(
          event
        ) =>
          onChange(
            event.target.value
          )
        }
        placeholder={
          placeholder
        }
        autoComplete={
          autoComplete
        }
        className="store-contact-input"
      />

    </div>
  );
}

// ============================================================
// GLOBAL STYLES
// ============================================================

function StorefrontGlobalStyles() {
  return (
    <style jsx global>{`
      @import url("https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@1&family=Inter:wght@400;500;600;700;800&display=swap");

      html {
        scroll-behavior: smooth;
      }

      body {
        font-family:
          "Inter",
          Arial,
          sans-serif;
      }

      .font-serif {
        font-family:
          "Instrument Serif",
          Georgia,
          serif;
      }

      .no-scrollbar::-webkit-scrollbar {
        display: none;
      }

      .no-scrollbar {
        -ms-overflow-style: none;
        scrollbar-width: none;
      }

      .store-contact-input {
        width: 100%;
        border: 1px solid #e7e5e4;
        background: #fafaf9;
        border-radius: 1rem;
        padding: 0.95rem 1rem;
        font-size: 0.78rem;
        color: #44403c;
        outline: none;
        transition:
          border-color 0.2s ease,
          background 0.2s ease,
          box-shadow 0.2s ease;
      }

      .store-contact-input::placeholder {
        color: #b9b4ae;
      }

      .store-contact-input:focus {
        background: #ffffff;
        border-color: var(--brand);
        box-shadow:
          0 0 0 3px
          color-mix(
            in srgb,
            var(--brand) 12%,
            transparent
          );
      }

      button,
      a,
      input,
      textarea,
      select {
        -webkit-tap-highlight-color: transparent;
      }

      @media (max-width: 640px) {
        .font-serif {
          text-wrap: balance;
        }
      }
    `}</style>
  );
}