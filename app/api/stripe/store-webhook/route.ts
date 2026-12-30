import { MTC_CREDIT_ORGANISATION_ID, resolveMtcCreditSku, expectedMtcCredits } from "@/lib/integrations/mtc/credit-products";
import { sendMtcPurchaseOnboardingSafely } from "@/lib/mtcPurchaseOnboarding";
import { syncPaidMtcCoursesSafely } from "@/lib/mtc-marketing/paid-course-sync";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { Resend } from "resend";

import {
  retrieveAndSyncStoreSubscription,
  syncStoreSubscriptionFromCheckout,
  syncStoreSubscriptionFromInvoice,
} from "@/lib/storeSubscriptions";

import {
  grantMtcPackCreditsSafely,
  syncMtcMemberships,
} from "@/lib/integrations/mtc/mtc";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// ============================================================
// ENVIRONMENT HELPER
// ============================================================

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value || !value.trim()) {
    throw new Error(`${name} is missing`);
  }

  return value.trim();
}

// ============================================================
// ENVIRONMENT
// ============================================================

const supabaseUrl = requireEnv(
  "NEXT_PUBLIC_SUPABASE_URL"
);

const supabaseServiceRoleKey = requireEnv(
  "SUPABASE_SERVICE_ROLE_KEY"
);

const stripeSecretKey = requireEnv(
  "STRIPE_SECRET_KEY"
);

const resendApiKey = requireEnv(
  "RESEND_API_KEY"
);

// ============================================================
// CLIENTS
// ============================================================

const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseServiceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

const stripe = new Stripe(
  stripeSecretKey
);

const resend = new Resend(
  resendApiKey
);

// ============================================================
// TYPES
// ============================================================

type StoreOrderRow = {
  id: string;
  organisation_id: string;
  customer_id?: string | null;
  order_number: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  subtotal: number | string;
  discount_amount: number | string;
  shipping_amount: number | string;
  total: number | string;
  payment_status: string;
  fulfilment_status: string;
  shipping_address: Record<string, unknown> | null;
  stripe_account_id?: string | null;
  stripe_checkout_session_id?: string | null;
  stripe_payment_intent_id?: string | null;
  stripe_customer_id?: string | null;
  currency?: string | null;
  checkout_completed_at?: string | null;
  paid_at?: string | null;
  discount_code?: string | null;
  discount_id?: string | null;
  created_at: string;
  updated_at: string;
};

type StoreOrderItemRow = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  sku: string | null;
  quantity: number;
  unit_price: number | string;
  total: number | string;
  created_at: string;
};

type StoreProductRow = {
  id: string;
  organisation_id: string;
  name: string;
  stock: number;
  inventory_quantity: number;
  track_inventory: boolean;
  is_active: boolean;
  status: string;
};

type CustomerRow = {
  id: string;
  organisation_id: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  notes: string | null;
  stage: string | null;
  address: string | null;
  client_type: string | null;
  status: string | null;
  on_mailing_list?: boolean | null;
  mailing_list_category?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type CrmContactRow = {
  id: string;
  organisation_id?: string | null;
  customer_id?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  website?: string | null;
  company_name?: string | null;
  company_details?: string | null;
  role?: string | null;
  [key: string]: unknown;
};

type ShippingDetailsLike = {
  name?: string | null;
  address?: {
    line1?: string | null;
    line2?: string | null;
    city?: string | null;
    state?: string | null;
    postal_code?: string | null;
    country?: string | null;
  } | null;
};

type NotificationRecipientRow = {
  user_id?: string | null;
  id?: string | null;
  role?: string | null;
};

// ============================================================
// STRING
// ============================================================

function asString(
  value: string | null | undefined
) {
  return typeof value === "string" &&
    value.trim()
    ? value.trim()
    : null;
}

// ============================================================
// EMAIL
// ============================================================

function normaliseEmail(
  value: string | null | undefined
) {
  const email = asString(value);

  return email
    ? email.toLowerCase()
    : null;
}

// ============================================================
// NUMBER
// ============================================================

function safeInteger(
  value: unknown,
  fallback = 0
) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.floor(number);
}

function safeNumber(
  value: unknown,
  fallback = 0
) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return number;
}

// ============================================================
// MONEY
// ============================================================

function formatMoney(
  value: unknown,
  currency = "GBP"
) {
  try {
    return safeNumber(
      value,
      0
    ).toLocaleString(
      "en-GB",
      {
        style: "currency",
        currency: currency.toUpperCase(),
      }
    );
  } catch {
    return `£${safeNumber(
      value,
      0
    ).toFixed(2)}`;
  }
}

// ============================================================
// EVENT CONNECTED ACCOUNT
// ============================================================

function getEventStripeAccountId(
  event: Stripe.Event
) {
  const account =
    event.account;

  return typeof account === "string"
    ? account
    : null;
}

// ============================================================
// PAYMENT INTENT ID
// ============================================================

function getPaymentIntentId(
  session: Stripe.Checkout.Session
) {
  if (
    typeof session.payment_intent ===
    "string"
  ) {
    return session.payment_intent;
  }

  if (
    session.payment_intent &&
    typeof session.payment_intent === "object"
  ) {
    return session.payment_intent.id;
  }

  return null;
}

// ============================================================
// STRIPE CUSTOMER ID
// ============================================================

function getStripeCustomerId(
  session: Stripe.Checkout.Session
) {
  if (
    typeof session.customer ===
    "string"
  ) {
    return session.customer;
  }

  if (
    session.customer &&
    typeof session.customer === "object"
  ) {
    return session.customer.id;
  }

  return null;
}

// ============================================================
// SHIPPING DETAILS
// ============================================================

function getRawShippingDetails(
  session: Stripe.Checkout.Session
): ShippingDetailsLike | null {
  const collected =
    session
      .collected_information
      ?.shipping_details as
      | ShippingDetailsLike
      | null
      | undefined;

  if (collected) {
    return collected;
  }

  const legacySession =
    session as
      Stripe.Checkout.Session & {
        shipping_details?:
          | ShippingDetailsLike
          | null;
      };

  return (
    legacySession
      .shipping_details ??
    null
  );
}

// ============================================================
// SHIPPING ADDRESS
// ============================================================

function getShippingAddress(
  session: Stripe.Checkout.Session
):
  | Record<string, unknown>
  | null {
  const shipping =
    getRawShippingDetails(
      session
    );

  if (!shipping) {
    return null;
  }

  return {
    name:
      shipping.name ??
      null,

    address:
      shipping.address
        ? {
            line1:
              shipping.address
                .line1 ??
              null,

            line2:
              shipping.address
                .line2 ??
              null,

            city:
              shipping.address
                .city ??
              null,

            state:
              shipping.address
                .state ??
              null,

            postal_code:
              shipping.address
                .postal_code ??
              null,

            country:
              shipping.address
                .country ??
              null,
          }
        : null,
  };
}

// ============================================================
// SHIPPING ADDRESS TEXT
// ============================================================

function getShippingAddressText(
  session: Stripe.Checkout.Session
) {
  const shipping =
    getRawShippingDetails(
      session
    );

  if (!shipping?.address) {
    return null;
  }

  return (
    [
      shipping.address.line1,
      shipping.address.line2,
      shipping.address.city,
      shipping.address.state,
      shipping.address.postal_code,
      shipping.address.country,
    ]
      .map((value) =>
        asString(value)
      )
      .filter(
        (value): value is string =>
          Boolean(value)
      )
      .join(", ") ||
    null
  );
}

// ============================================================
// CUSTOMER NAME
// ============================================================

function getCustomerName(
  session: Stripe.Checkout.Session
) {
  const shipping =
    getRawShippingDetails(
      session
    );

  return (
    asString(
      session
        .customer_details
        ?.name
    ) ||
    asString(
      shipping?.name
    )
  );
}

// ============================================================
// CUSTOMER EMAIL
// ============================================================

function getCustomerEmail(
  session: Stripe.Checkout.Session
) {
  return normaliseEmail(
    session
      .customer_details
      ?.email ||
      session
        .customer_email
  );
}

// ============================================================
// CUSTOMER PHONE
// ============================================================

function getCustomerPhone(
  session: Stripe.Checkout.Session
) {
  return asString(
    session
      .customer_details
      ?.phone
  );
}

// ============================================================
// GET ORDER
// ============================================================

async function getOrder(
  orderId: string
) {
  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("store_orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

  if (error) {
    throw error;
  }

  return data as
    | StoreOrderRow
    | null;
}

// ============================================================
// GET ORDER BY PAYMENT INTENT
// ============================================================

async function getOrderByPaymentIntent(
  paymentIntentId: string
) {
  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("store_orders")
      .select("*")
      .eq(
        "stripe_payment_intent_id",
        paymentIntentId
      )
      .maybeSingle();

  if (error) {
    throw error;
  }

  return data as
    | StoreOrderRow
    | null;
}

// ============================================================
// GET ORDER ITEMS
// ============================================================

async function getOrderItems(
  orderId: string
) {
  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("store_order_items")
      .select("*")
      .eq(
        "order_id",
        orderId
      );

  if (error) {
    throw error;
  }

  return (
    data ||
    []
  ) as StoreOrderItemRow[];
}

// ============================================================
// VERIFY CONNECTED ACCOUNT OWNS ORDER
// ============================================================

async function verifyOrderStripeAccount({
  order,
  eventStripeAccountId,
}: {
  order: StoreOrderRow;
  eventStripeAccountId: string | null;
}) {
  const storedAccountId =
    asString(
      order
        .stripe_account_id
    );

  if (
    storedAccountId &&
    eventStripeAccountId &&
    storedAccountId !==
      eventStripeAccountId
  ) {
    throw new Error(
      `Stripe account mismatch for order ${order.order_number}.`
    );
  }

  if (!eventStripeAccountId) {
    return;
  }

  // Current checkout destination: one active Stripe account per organisation.
  const { data: currentConnection, error: currentConnectionError } =
    await supabaseAdmin
      .from("store_stripe_accounts")
      .select("organisation_id, stripe_account_id")
      .eq("organisation_id", order.organisation_id)
      .eq("stripe_account_id", eventStripeAccountId)
      .maybeSingle();

  if (currentConnectionError) {
    throw currentConnectionError;
  }

  if (currentConnection) {
    return;
  }

  // Historical accounts may settle ONLY orders created against that exact
  // account before the recorded switch. Never use history for new checkouts.
  if (storedAccountId !== eventStripeAccountId) {
    throw new Error(
      `Historical Stripe account mismatch for order ${order.order_number}.`
    );
  }

  const { data: historicalSwitches, error: historyError } =
    await supabaseAdmin
      .from("store_stripe_account_switches")
      .select("old_stripe_account_id, switched_at")
      .eq("organisation_id", order.organisation_id)
      .eq("old_stripe_account_id", eventStripeAccountId)
      .order("switched_at", { ascending: false })
      .limit(1);

  if (historyError) {
    throw historyError;
  }

  const historicalSwitch = historicalSwitches?.[0];
  const orderCreatedAt = Date.parse(order.created_at);
  const switchedAt = historicalSwitch
    ? Date.parse(historicalSwitch.switched_at)
    : NaN;

  if (
    !historicalSwitch ||
    !Number.isFinite(orderCreatedAt) ||
    !Number.isFinite(switchedAt) ||
    orderCreatedAt > switchedAt
  ) {
    throw new Error(
      `Stripe account ${eventStripeAccountId} is not authorised for order ${order.order_number} in organisation ${order.organisation_id}.`
    );
  }
}

// ============================================================
// SAVE STRIPE REFERENCES
// ============================================================

async function saveStripeReferences({
  order,
  session,
  eventStripeAccountId,
}: {
  order: StoreOrderRow;
  session: Stripe.Checkout.Session;
  eventStripeAccountId: string | null;
}) {
  const paymentIntentId =
    getPaymentIntentId(
      session
    );

  const stripeCustomerId =
    getStripeCustomerId(
      session
    );

  const accountId =
    eventStripeAccountId ||
    asString(
      session
        .metadata
        ?.stripe_account_id
    ) ||
    asString(
      order
        .stripe_account_id
    );

  const currency =
    asString(
      session.currency
    )?.toLowerCase() ||
    asString(
      order.currency
    )?.toLowerCase() ||
    "gbp";

  const payload: Record<
    string,
    unknown
  > = {
    stripe_checkout_session_id:
      session.id,

    currency,

    updated_at:
      new Date()
        .toISOString(),
  };

  if (accountId) {
    payload.stripe_account_id =
      accountId;
  }

  if (paymentIntentId) {
    payload.stripe_payment_intent_id =
      paymentIntentId;
  }

  if (stripeCustomerId) {
    payload.stripe_customer_id =
      stripeCustomerId;
  }

  const {
    error,
  } =
    await supabaseAdmin
      .from("store_orders")
      .update(payload)
      .eq("id", order.id)
      .eq(
        "organisation_id",
        order.organisation_id
      );

  if (error) {
    console.error(
      `[TOTS STORE] Failed to save Stripe references for ${order.order_number}:`,
      error
    );

    throw error;
  }
}

// ============================================================
// NOTIFICATION RECIPIENTS
// ============================================================

async function getOrganisationNotificationRecipients(
  organisationId: string
) {
  const recipientIds =
    new Set<string>();

  const {
    data: teamMembers,
    error: teamMembersError,
  } =
    await supabaseAdmin
      .from("team_members")
      .select("user_id, role")
      .eq(
        "organisation_id",
        organisationId
      );

  if (teamMembersError) {
    console.warn(
      "[TOTS NOTIFICATIONS] Could not load team members:",
      teamMembersError
    );
  } else {
    for (
      const member of
      (
        teamMembers ||
        []
      ) as NotificationRecipientRow[]
    ) {
      const userId =
        asString(
          member.user_id
        );

      if (userId) {
        recipientIds.add(
          userId
        );
      }
    }
  }

  const {
    data: profiles,
    error: profilesError,
  } =
    await supabaseAdmin
      .from("profiles")
      .select("id, role")
      .eq(
        "organisation_id",
        organisationId
      );

  if (profilesError) {
    console.warn(
      "[TOTS NOTIFICATIONS] Profile fallback lookup failed:",
      profilesError
    );
  } else {
    for (
      const profile of
      (
        profiles ||
        []
      ) as NotificationRecipientRow[]
    ) {
      const userId =
        asString(
          profile.id
        );

      if (userId) {
        recipientIds.add(
          userId
        );
      }
    }
  }

  return Array.from(
    recipientIds
  );
}

// ============================================================
// CREATE ORDER NOTIFICATIONS
// ============================================================

async function createOrderNotifications({
  order,
  customerName,
  customerEmail,
  total,
}: {
  order: StoreOrderRow;
  customerName: string | null;
  customerEmail: string | null;
  total: number;
}) {
  try {
    const recipients =
      await getOrganisationNotificationRecipients(
        order.organisation_id
      );

    if (
      recipients.length === 0
    ) {
      console.warn(
        `[TOTS NOTIFICATIONS] No users found for organisation ${order.organisation_id}.`
      );

      return;
    }

    const customerLabel =
      customerName ||
      customerEmail ||
      "A customer";

    const money =
      formatMoney(
        total,
        order.currency ||
          "GBP"
      );

    const message =
      `${customerLabel} placed order ${order.order_number} for ${money}.`;

    const now =
      new Date()
        .toISOString();

    let createdCount = 0;

    for (
      const userId of
      recipients
    ) {
      const dedupeKey =
        `store-order-paid:${order.id}:${userId}`;

      const {
        data:
          existingNotification,

        error:
          existingError,
      } =
        await supabaseAdmin
          .from("notifications")
          .select("id")
          .eq("user_id", userId)
          .eq(
            "organisation_id",
            order.organisation_id
          )
          .eq(
            "dedupe_key",
            dedupeKey
          )
          .maybeSingle();

      if (existingError) {
        console.error(
          `[TOTS NOTIFICATIONS] Duplicate check failed for user ${userId}:`,
          existingError
        );

        continue;
      }

      if (existingNotification) {
        continue;
      }

      const {
        error:
          notificationError,
      } =
        await supabaseAdmin
          .from("notifications")
          .insert({
            user_id:
              userId,

            organisation_id:
              order.organisation_id,

            type:
              "order",

            title:
              "New store order",

            message,

            content:
              message,

            link:
              "/store",

            href:
              "/store",

            entity_type:
              "store_order",

            entity_id:
              order.id,

            is_read:
              false,

            read:
              false,

            read_at:
              null,

            dedupe_key:
              dedupeKey,

            metadata: {
              order_id:
                order.id,

              order_number:
                order.order_number,

              customer_name:
                customerName,

              customer_email:
                customerEmail,

              total,

              payment_status:
                "paid",

              fulfilment_status:
                order.fulfilment_status,

              stripe_account_id:
                order.stripe_account_id ||
                null,
            },

            created_at:
              now,

            updated_at:
              now,
          });

      if (notificationError) {
        console.error(
          `[TOTS NOTIFICATIONS] Order notification insert failed for user ${userId}:`,
          notificationError
        );

        continue;
      }

      createdCount += 1;
    }

    console.log(
      `[TOTS NOTIFICATIONS] Created ${createdCount} order notification(s) for ${order.order_number}.`
    );
  } catch (
    notificationError
  ) {
    console.error(
      `[TOTS NOTIFICATIONS] Unable to notify organisation about ${order.order_number}:`,
      notificationError
    );
  }
}

// ============================================================
// CREATE REFUND NOTIFICATIONS
// ============================================================

async function createRefundNotifications({
  order,
  refundId,
  amount,
}: {
  order: StoreOrderRow;
  refundId: string;
  amount: number;
}) {
  try {
    const recipients =
      await getOrganisationNotificationRecipients(
        order.organisation_id
      );

    if (
      recipients.length === 0
    ) {
      return;
    }

    const money =
      formatMoney(
        amount,
        order.currency ||
          "GBP"
      );

    const message =
      `${money} was refunded from order ${order.order_number}.`;

    const now =
      new Date()
        .toISOString();

    for (
      const userId of
      recipients
    ) {
      const dedupeKey =
        `store-refund:${refundId}:${userId}`;

      const {
        data: existing,
        error: lookupError,
      } =
        await supabaseAdmin
          .from("notifications")
          .select("id")
          .eq("user_id", userId)
          .eq(
            "dedupe_key",
            dedupeKey
          )
          .maybeSingle();

      if (lookupError) {
        console.error(
          "[TOTS NOTIFICATIONS] Refund duplicate lookup failed:",
          lookupError
        );

        continue;
      }

      if (existing) {
        continue;
      }

      const {
        error,
      } =
        await supabaseAdmin
          .from("notifications")
          .insert({
            user_id:
              userId,

            organisation_id:
              order.organisation_id,

            type:
              "order",

            title:
              "Store refund processed",

            message,

            content:
              message,

            link:
              "/store",

            href:
              "/store",

            entity_type:
              "store_order",

            entity_id:
              order.id,

            is_read:
              false,

            read:
              false,

            read_at:
              null,

            dedupe_key:
              dedupeKey,

            metadata: {
              order_id:
                order.id,

              order_number:
                order.order_number,

              refund_id:
                refundId,

              refund_amount:
                amount,

              stripe_account_id:
                order.stripe_account_id ||
                null,
            },

            created_at:
              now,

            updated_at:
              now,
          });

      if (error) {
        console.error(
          "[TOTS NOTIFICATIONS] Refund notification failed:",
          error
        );
      }
    }
  } catch (error) {
    console.error(
      "[TOTS NOTIFICATIONS] Refund notification error:",
      error
    );
  }
}

// ============================================================
// FIND CUSTOMER BY ID
// ============================================================

async function findCustomerById({
  organisationId,
  customerId,
}: {
  organisationId: string;
  customerId: string;
}) {
  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("customers")
      .select("*")
      .eq("id", customerId)
      .eq(
        "organisation_id",
        organisationId
      )
      .maybeSingle();

  if (error) {
    throw error;
  }

  return data as
    | CustomerRow
    | null;
}

// ============================================================
// FIND CUSTOMER BY EMAIL
// ============================================================

async function findCustomerByEmail({
  organisationId,
  email,
}: {
  organisationId: string;
  email: string;
}) {
  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("customers")
      .select("*")
      .eq(
        "organisation_id",
        organisationId
      )
      .ilike("email", email)
      .limit(1)
      .maybeSingle();

  if (error) {
    console.error(
      "[TOTS CRM] Customer lookup failed:",
      error
    );

    throw error;
  }

  return data as
    | CustomerRow
    | null;
}

// ============================================================
// CREATE CUSTOMER
// ============================================================

async function createCustomer({
  organisationId,
  name,
  email,
  phone,
  address,
}: {
  organisationId: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
}) {
  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("customers")
      .insert({
        organisation_id:
          organisationId,

        name,

        email,

        phone,

        address,

        company:
          null,

        notes:
          "Created automatically from a TOTS-OS storefront order.",

        stage:
          "client",

        status:
          "live",

        client_type:
          "store_customer",

        on_mailing_list:
          false,

        mailing_list_category:
          null,

        updated_at:
          new Date()
            .toISOString(),
      })
      .select("*")
      .single();

  if (error) {
    console.error(
      "[TOTS CRM] Customer creation failed:",
      error
    );

    throw error;
  }

  console.log(
    `[TOTS CRM] Created customer ${data.id}.`
  );

  return data as
    CustomerRow;
}

// ============================================================
// UPDATE CUSTOMER DETAILS
// ============================================================

async function updateCustomerDetails({
  customer,
  organisationId,
  name,
  email,
  phone,
  address,
}: {
  customer: CustomerRow;
  organisationId: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
}) {
  const payload: Record<
    string,
    unknown
  > = {
    stage:
      "client",

    status:
      "live",

    client_type:
      customer.client_type ||
      "store_customer",

    updated_at:
      new Date()
        .toISOString(),
  };

  if (
    !asString(
      customer.name
    ) &&
    name
  ) {
    payload.name =
      name;
  }

  if (
    !normaliseEmail(
      customer.email
    ) &&
    email
  ) {
    payload.email =
      email;
  }

  if (
    !asString(
      customer.phone
    ) &&
    phone
  ) {
    payload.phone =
      phone;
  }

  if (
    !asString(
      customer.address
    ) &&
    address
  ) {
    payload.address =
      address;
  }

  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("customers")
      .update(payload)
      .eq("id", customer.id)
      .eq(
        "organisation_id",
        organisationId
      )
      .select("*")
      .single();

  if (error) {
    console.error(
      "[TOTS CRM] Customer update failed:",
      error
    );

    throw error;
  }

  return data as
    CustomerRow;
}

// ============================================================
// FIND OR CREATE CUSTOMER
// ============================================================

async function findOrCreateCustomer({
  order,
  name,
  email,
  phone,
  address,
}: {
  order: StoreOrderRow;
  name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
}) {
  const existingOrderCustomerId =
    asString(
      order.customer_id
    );

  if (
    existingOrderCustomerId
  ) {
    const customer =
      await findCustomerById({
        organisationId:
          order.organisation_id,

        customerId:
          existingOrderCustomerId,
      });

    if (customer) {
      return updateCustomerDetails({
        customer,

        organisationId:
          order.organisation_id,

        name,
        email,
        phone,
        address,
      });
    }
  }

  if (email) {
    const customer =
      await findCustomerByEmail({
        organisationId:
          order.organisation_id,

        email,
      });

    if (customer) {
      return updateCustomerDetails({
        customer,

        organisationId:
          order.organisation_id,

        name,
        email,
        phone,
        address,
      });
    }
  }

  return createCustomer({
    organisationId:
      order.organisation_id,

    name,
    email,
    phone,
    address,
  });
}

// ============================================================
// FIND CONTACT BY CUSTOMER ID
// ============================================================

async function findContactByCustomerId({
  organisationId,
  customerId,
}: {
  organisationId: string;
  customerId: string;
}) {
  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("contacts")
      .select("*")
      .eq(
        "organisation_id",
        organisationId
      )
      .eq(
        "customer_id",
        customerId
      )
      .limit(1)
      .maybeSingle();

  if (error) {
    throw error;
  }

  return data as
    | CrmContactRow
    | null;
}

// ============================================================
// FIND CONTACT BY EMAIL
// ============================================================

async function findContactByEmail({
  organisationId,
  email,
}: {
  organisationId: string;
  email: string;
}) {
  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("contacts")
      .select("*")
      .eq(
        "organisation_id",
        organisationId
      )
      .ilike("email", email)
      .limit(1)
      .maybeSingle();

  if (error) {
    throw error;
  }

  return data as
    | CrmContactRow
    | null;
}

// ============================================================
// UPDATE CRM CONTACT
// ============================================================

async function updateCrmContact({
  contact,
  customerId,
  organisationId,
  name,
  email,
  phone,
  address,
}: {
  contact: CrmContactRow;
  customerId: string;
  organisationId: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
}) {
  const payload: Record<
    string,
    unknown
  > = {
    customer_id:
      customerId,

    role:
      "client",

    updated_at:
      new Date()
        .toISOString(),
  };

  if (
    !asString(
      contact.name
    ) &&
    name
  ) {
    payload.name =
      name;
  }

  if (
    !normaliseEmail(
      contact.email
    ) &&
    email
  ) {
    payload.email =
      email;
  }

  if (
    !asString(
      contact.phone
    ) &&
    phone
  ) {
    payload.phone =
      phone;
  }

  if (
    !asString(
      contact.address
    ) &&
    address
  ) {
    payload.address =
      address;
  }

  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("contacts")
      .update(payload)
      .eq("id", contact.id)
      .eq(
        "organisation_id",
        organisationId
      )
      .select("*")
      .single();

  if (error) {
    throw error;
  }

  return data as
    CrmContactRow;
}

// ============================================================
// CREATE CRM CONTACT
// ============================================================

async function createCrmContact({
  customerId,
  organisationId,
  name,
  email,
  phone,
  address,
}: {
  customerId: string;
  organisationId: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
}) {
  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("contacts")
      .insert({
        organisation_id:
          organisationId,

        customer_id:
          customerId,

        name,

        email,

        phone,

        address,

        role:
          "client",

        company_name:
          null,

        company_details:
          "Created automatically after a TOTS-OS storefront purchase.",

        updated_at:
          new Date()
            .toISOString(),
      })
      .select("*")
      .single();

  if (error) {
    throw error;
  }

  return data as
    CrmContactRow;
}

// ============================================================
// FIND / CREATE CRM CONTACT
// ============================================================

async function findOrCreateCrmContact({
  customer,
  order,
  name,
  email,
  phone,
  address,
}: {
  customer: CustomerRow;
  order: StoreOrderRow;
  name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
}) {
  const customerContact =
    await findContactByCustomerId({
      organisationId:
        order.organisation_id,

      customerId:
        customer.id,
    });

  if (customerContact) {
    return updateCrmContact({
      contact:
        customerContact,

      customerId:
        customer.id,

      organisationId:
        order.organisation_id,

      name,
      email,
      phone,
      address,
    });
  }

  if (email) {
    const emailContact =
      await findContactByEmail({
        organisationId:
          order.organisation_id,

        email,
      });

    if (emailContact) {
      return updateCrmContact({
        contact:
          emailContact,

        customerId:
          customer.id,

        organisationId:
          order.organisation_id,

        name,
        email,
        phone,
        address,
      });
    }
  }

  return createCrmContact({
    customerId:
      customer.id,

    organisationId:
      order.organisation_id,

    name,
    email,
    phone,
    address,
  });
}

// ============================================================
// LINK ORDER TO CUSTOMER
// ============================================================

async function linkOrderToCustomer({
  order,
  customerId,
}: {
  order: StoreOrderRow;
  customerId: string;
}) {
  const {
    error,
  } =
    await supabaseAdmin
      .from("store_orders")
      .update({
        customer_id:
          customerId,

        updated_at:
          new Date()
            .toISOString(),
      })
      .eq("id", order.id)
      .eq(
        "organisation_id",
        order.organisation_id
      );

  if (error) {
    throw error;
  }
}

// ============================================================
// SYNC ORDER TO CRM
// ============================================================

async function syncOrderToCrm({
  order,
  customerName,
  customerEmail,
  customerPhone,
  customerAddress,
}: {
  order: StoreOrderRow;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  customerAddress: string | null;
}) {
  if (
    !customerEmail &&
    !customerName
  ) {
    console.warn(
      `[TOTS CRM] ${order.order_number} has no customer identity.`
    );

    return null;
  }

  const customer =
    await findOrCreateCustomer({
      order,

      name:
        customerName,

      email:
        customerEmail,

      phone:
        customerPhone,

      address:
        customerAddress,
    });

  await linkOrderToCustomer({
    order,

    customerId:
      customer.id,
  });

  const contact =
    await findOrCreateCrmContact({
      customer,

      order,

      name:
        customerName,

      email:
        customerEmail,

      phone:
        customerPhone,

      address:
        customerAddress,
    });

  console.log(
    `[TOTS CRM] ${order.order_number} synced to customer ${customer.id}.`
  );

  return {
    customer,
    contact,
  };
}

// ============================================================
// CLAIM PAYMENT FOR PROCESSING
// ============================================================

async function claimOrderForPaymentProcessing(
  order: StoreOrderRow
) {
  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("store_orders")
      .update({
        payment_status:
          "processing",

        updated_at:
          new Date()
            .toISOString(),
      })
      .eq("id", order.id)
      .eq(
        "organisation_id",
        order.organisation_id
      )
      .eq(
        "payment_status",
        "pending"
      )
      .select("id")
      .maybeSingle();

  if (error) {
    throw error;
  }

  return Boolean(data);
}

// ============================================================
// RELEASE PROCESSING CLAIM
// ============================================================

async function releasePaymentProcessingClaim(
  order: StoreOrderRow
) {
  const {
    error,
  } =
    await supabaseAdmin
      .from("store_orders")
      .update({
        payment_status:
          "pending",

        updated_at:
          new Date()
            .toISOString(),
      })
      .eq("id", order.id)
      .eq(
        "organisation_id",
        order.organisation_id
      )
      .eq(
        "payment_status",
        "processing"
      );

  if (error) {
    console.error(
      `[TOTS STORE] Could not release processing state for ${order.order_number}:`,
      error
    );
  }
}

// ============================================================
// REDUCE STOCK
// ============================================================

async function reduceOrderStock(
  order: StoreOrderRow
) {
  const items =
    await getOrderItems(
      order.id
    );

  for (
    const item of
    items
  ) {
    if (!item.product_id) {
      continue;
    }

    const {
      data:
        productData,

      error:
        productError,
    } =
      await supabaseAdmin
        .from("store_products")
        .select(
          `
            id,
            organisation_id,
            name,
            stock,
            inventory_quantity,
            track_inventory,
            is_active,
            status
          `
        )
        .eq(
          "id",
          item.product_id
        )
        .eq(
          "organisation_id",
          order.organisation_id
        )
        .maybeSingle();

    if (productError) {
      throw productError;
    }

    if (!productData) {
      console.warn(
        `[TOTS STORE] Product ${item.product_id} no longer exists.`
      );

      continue;
    }

    const product =
      productData as
        StoreProductRow;

    if (
      product.track_inventory === false
    ) {
      continue;
    }

    const quantityPurchased =
      Math.max(
        0,
        safeInteger(
          item.quantity,
          0
        )
      );

    if (
      quantityPurchased <= 0
    ) {
      continue;
    }

    const currentInventory =
      Math.max(
        0,
        safeInteger(
          product.inventory_quantity,
          0
        )
      );

    const currentStock =
      Math.max(
        0,
        safeInteger(
          product.stock,
          currentInventory
        )
      );

    const newInventory =
      Math.max(
        0,
        currentInventory -
          quantityPurchased
      );

    const newStock =
      Math.max(
        0,
        currentStock -
          quantityPurchased
      );

    const {
      error:
        updateError,
    } =
      await supabaseAdmin
        .from("store_products")
        .update({
          inventory_quantity:
            newInventory,

          stock:
            newStock,

          updated_at:
            new Date()
              .toISOString(),
        })
        .eq(
          "id",
          product.id
        )
        .eq(
          "organisation_id",
          order.organisation_id
        );

    if (updateError) {
      throw updateError;
    }

    console.log(
      `[TOTS STORE] Reduced ${product.name} by ${quantityPurchased}. Inventory now ${newInventory}.`
    );
  }
}

// ============================================================
// INCREMENT DISCOUNT USAGE
// ============================================================

async function incrementDiscountUsage({
  session,
  organisationId,
}: {
  session: Stripe.Checkout.Session;
  organisationId: string;
}) {
  const discountId =
    asString(
      session
        .metadata
        ?.discount_id
    );

  if (!discountId) {
    return;
  }

  const {
    data: discount,
    error: lookupError,
  } =
    await supabaseAdmin
      .from("store_discounts")
      .select(
        "id, times_used"
      )
      .eq(
        "id",
        discountId
      )
      .eq(
        "organisation_id",
        organisationId
      )
      .maybeSingle();

  if (lookupError) {
    throw lookupError;
  }

  if (!discount) {
    console.warn(
      `[TOTS STORE] Discount ${discountId} no longer exists.`
    );

    return;
  }

  const timesUsed =
    Math.max(
      0,
      safeInteger(
        discount.times_used,
        0
      )
    );

  const {
    error:
      updateError,
  } =
    await supabaseAdmin
      .from("store_discounts")
      .update({
        times_used:
          timesUsed + 1,

        updated_at:
          new Date()
            .toISOString(),
      })
      .eq(
        "id",
        discountId
      )
      .eq(
        "organisation_id",
        organisationId
      );

  if (updateError) {
    throw updateError;
  }
}

// ============================================================
// FINALISE PAID ORDER
// ============================================================

async function finaliseOrderPaid({
  order,
  session,
  customerName,
  customerEmail,
  customerPhone,
  shippingAddress,
  stripeTotal,
  eventStripeAccountId,
  verifiedPaidAt,
}: {
  order: StoreOrderRow;
  session: Stripe.Checkout.Session;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  shippingAddress:
    | Record<string, unknown>
    | null;
  stripeTotal: number;
  eventStripeAccountId: string | null;
  verifiedPaidAt?: string;
}) {
  const paymentIntentId =
    getPaymentIntentId(
      session
    );

  const stripeCustomerId =
    getStripeCustomerId(
      session
    );

  const accountId =
    eventStripeAccountId ||
    asString(
      session
        .metadata
        ?.stripe_account_id
    ) ||
    asString(
      order
        .stripe_account_id
    );

  const now =
    new Date()
      .toISOString();

  const {
    data,
    error,
  } =
    await supabaseAdmin
      .from("store_orders")
      .update({
        customer_name:
          customerName,

        customer_email:
          customerEmail,

        customer_phone:
          customerPhone,

        shipping_address:
          shippingAddress,

        total:
          stripeTotal,

        currency:
          (
            session.currency ||
            order.currency ||
            "gbp"
          ).toLowerCase(),

        payment_status:
          "paid",

        fulfilment_status:
          order.fulfilment_status ||
          "new",

        stripe_account_id:
          accountId,

        stripe_checkout_session_id:
          session.id,

        stripe_payment_intent_id:
          paymentIntentId,

        stripe_customer_id:
          stripeCustomerId,

        checkout_completed_at:
          now,

        paid_at:
          verifiedPaidAt || now,

        updated_at:
          now,
      })
      .eq("id", order.id)
      .eq(
        "organisation_id",
        order.organisation_id
      )
      .eq(
        "payment_status",
        "processing"
      )
      .select("id")
      .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      `Order ${order.order_number} could not be finalised as paid.`
    );
  }
}

// ============================================================
// MTC COURSE AND WALK-IN FULFILMENT
// ============================================================

async function fulfilMtcCourseAndWalkInCredits({
  order,
  customerEmail,
}: {
  order: StoreOrderRow;
  customerEmail: string | null;
}) {
  if (order.organisation_id !== MTC_CREDIT_ORGANISATION_ID) return;

  const { data: items, error } = await supabaseAdmin
    .from("store_order_items")
    .select("id, order_id, product_id, product_name, sku, quantity, unit_price, total, created_at")
    .eq("order_id", order.id);
  if (error) throw error;
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error(`MTC order ${order.id} has no order items to verify.`);
  }

  // Resolve the complete basket before granting anything. Historical missing
  // SKUs use verified product IDs, never a product name or client input.
  const creditItems = (items as StoreOrderItemRow[]).map(item => ({
    item,
    sku: resolveMtcCreditSku({
      organisationId: order.organisation_id,
      productId: item.product_id,
      sku: item.sku,
    }),
  })).filter((entry): entry is { item: StoreOrderItemRow; sku: string } => entry.sku !== null);
  if (!creditItems.length) return;

  const email = normaliseEmail(customerEmail || order.customer_email);
  if (!email) throw new Error(`MTC credit order ${order.id} has no customer email.`);
  for (const { item, sku } of creditItems) {
    expectedMtcCredits(sku, item.quantity); // Reject invalid quantities; never default to a free credit.
  }

  for (const { item, sku } of creditItems) {
    const result = await grantMtcPackCreditsSafely({
      orderId: order.id,
      orderItemId: item.id,
      email,
      sku,
      quantity: item.quantity,
      ...(sku === "MTC-FLEXIBLE-WORKERS-10PACK"
        ? { purchasedAt: order.paid_at || undefined }
        : {}),
      planLabel: asString(item.product_name) || "Walk-In Session",
    });
    if (!result.success) {
      throw new Error(result.error || result.message || `MTC credit fulfilment failed for order item ${item.id}.`);
    }
    console.info("[MTC CREDIT] Fulfilment confirmed.", {
      orderId: order.id,
      orderItemId: item.id,
      sku,
      pending: result.pending === true,
      alreadyProcessed: result.alreadyProcessed === true,
      creditsAdded: result.creditsAdded,
    });
  }
}

// ============================================================
// COMPLETE ORDER
// ============================================================


async function verifyPrivatePurchasePayment(
  order: StoreOrderRow,
  session: Stripe.Checkout.Session,
  eventStripeAccountId: string | null,
) {
  const {data: items, error: itemsError} = await supabaseAdmin
    .from("store_order_items")
    .select("product_id,sku,quantity,unit_price,total")
    .eq("order_id", order.id);

  if (itemsError || !items?.length) {
    throw new Error("Order items could not be verified.");
  }

  const {data: products, error: productsError} = await supabaseAdmin
    .from("store_products")
    .select("id,purchase_access")
    .eq("organisation_id", order.organisation_id)
    .in("id", items.map(item => item.product_id));

  if (productsError) throw productsError;

  const invitationId = session.metadata?.private_invitation_id;

  const restricted = items.filter(item =>
    products?.some(product =>
      product.id === item.product_id &&
      ["private", "contact_only"].includes(product.purchase_access)
    ) ||
    (
      order.organisation_id === "2c96d537-2be4-4917-8982-e7491300f15f" &&
      (
        item.product_id === "9e0f2082-d795-45ab-bbc4-339f11e35365" ||
        item.sku === "MTC-FLEXIBLE-WORKERS-10PACK"
      )
    )
  );

  if (session.metadata?.flexible_workers_shared === "true") {
    if (
      invitationId ||
      order.organisation_id !== "2c96d537-2be4-4917-8982-e7491300f15f" ||
      items.length !== 1 ||
      items[0].sku !== "MTC-FLEXIBLE-WORKERS-10PACK" ||
      items[0].quantity !== 1 ||
      Number(items[0].unit_price) !== 120 ||
      Number(items[0].total) !== 120 ||
      session.mode !== "payment" ||
      session.amount_total !== 12000 ||
      session.currency !== "gbp" ||
      !eventStripeAccountId ||
      eventStripeAccountId !== order.stripe_account_id ||
      session.metadata?.flexible_workers_terms_version !== "2026-12-30-v1" ||
      !session.metadata?.flexible_workers_terms_accepted_at ||
      session.metadata?.flexible_workers_employment_confirmed !== "true" ||
      !normaliseEmail(order.customer_email) ||
      normaliseEmail(order.customer_email) !==
        normaliseEmail(getCustomerEmail(session))
    ) {
      throw new Error("Flexible workers purchase could not be verified.");
    }

    return null;
  }

  if (!restricted.length && !invitationId) return null;

  if (!invitationId || items.length !== 1 || items[0].quantity !== 1) {
    throw new Error("Private purchase authorisation is missing.");
  }

  const {data: invitation, error} = await supabaseAdmin
    .from("store_purchase_invitations")
    .select("*")
    .eq("id", invitationId)
    .eq("order_id", order.id)
    .eq("organisation_id", order.organisation_id)
    .eq("product_id", items[0].product_id)
    .maybeSingle();

  if (
    error ||
    !invitation ||
    !invitation.eligibility_verified ||
    invitation.revoked_at ||
    !["checkout_started", "redeemed"].includes(invitation.status) ||
    invitation.stripe_checkout_session_id !== session.id ||
    !eventStripeAccountId ||
    eventStripeAccountId !== order.stripe_account_id ||
    session.metadata?.private_terms_version !== "2026-12-30-v1" ||
    !session.metadata?.private_terms_accepted_at ||
    normaliseEmail(order.customer_email) !==
      normaliseEmail(invitation.customer_email) ||
    normaliseEmail(getCustomerEmail(session)) !==
      normaliseEmail(invitation.customer_email)
  ) {
    throw new Error("Private purchase authorisation could not be verified.");
  }

  const offshore =
    items[0].product_id === "9e0f2082-d795-45ab-bbc4-339f11e35365";

  const flexible =
    items[0].sku === "MTC-FLEXIBLE-WORKERS-10PACK";

  if (
    session.amount_total !== Math.round(Number(items[0].total) * 100) ||
    session.currency !== String(order.currency).toLowerCase() ||
    ((offshore || flexible) && session.currency !== "gbp") ||
    (offshore && (
      session.amount_total !== 4900 ||
      session.mode !== "subscription"
    )) ||
    (flexible && (
      session.amount_total !== 12000 ||
      session.mode !== "payment"
    ))
  ) {
    throw new Error("Private purchase payment amount could not be verified.");
  }

  return invitation;
}

async function redeemPrivatePurchaseInvitation(
  invitationId: string,
  orderId: string,
  sessionId: string,
) {
  const {data: invitation, error} = await supabaseAdmin
    .from("store_purchase_invitations")
    .update({
      status: "redeemed",
      redeemed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", invitationId)
    .eq("order_id", orderId)
    .eq("stripe_checkout_session_id", sessionId)
    .eq("status", "checkout_started")
    .select("id")
    .maybeSingle();

  if (error) throw error;

  if (!invitation) {
    const {data: existing, error: lookupError} = await supabaseAdmin
      .from("store_purchase_invitations")
      .select("id")
      .eq("id", invitationId)
      .eq("order_id", orderId)
      .eq("stripe_checkout_session_id", sessionId)
      .eq("status", "redeemed")
      .maybeSingle();

    if (lookupError || !existing) {
      throw new Error("Private invitation redemption could not be confirmed.");
    }
  }
}

export async function completeStoreOrder({
  session,
  eventStripeAccountId,
  paymentEventCreated,
}: {
  session: Stripe.Checkout.Session;
  eventStripeAccountId: string | null;
  paymentEventCreated: number;
}) {
  const orderId =
    asString(
      session
        .metadata
        ?.order_id
    );

  if (!orderId) {
    console.warn(
      `[TOTS STORE] Checkout ${session.id} has no order_id metadata.`
    );

    return;
  }

  let order =
    await getOrder(
      orderId
    );

  if (!order) {
    console.error(
      "[TOTS STORE] Store order not found:",
      orderId
    );

    return;
  }

  const metadataOrganisationId =
    asString(
      session
        .metadata
        ?.organisation_id
    );

  if (
    metadataOrganisationId &&
    metadataOrganisationId !==
      order.organisation_id
  ) {
    throw new Error(
      `Organisation mismatch for order ${order.order_number}.`
    );
  }

  await verifyOrderStripeAccount({
    order,
    eventStripeAccountId,
  });

  const privateInvitation = await verifyPrivatePurchasePayment(
    order,
    session,
    eventStripeAccountId,
  );

  await saveStripeReferences({
    order,
    session,
    eventStripeAccountId,
  });

  order =
    (
      await getOrder(
        order.id
      )
    ) ||
    order;

  const customerName =
    getCustomerName(
      session
    ) ||
    order.customer_name;

  const customerEmail =
    privateInvitation?.customer_email ||
    getCustomerEmail(session) ||
    normaliseEmail(order.customer_email);

  const customerPhone =
    getCustomerPhone(
      session
    ) ||
    order.customer_phone;

  const shippingAddress =
    getShippingAddress(
      session
    ) ||
    order.shipping_address;

  const customerAddress =
    getShippingAddressText(
      session
    );

  const stripeTotal =
    typeof session.amount_total === "number"
      ? session.amount_total / 100
      : safeNumber(
          order.total,
          0
        );

  if (
    order.payment_status === "paid"
  ) {
    console.log(
      `[TOTS STORE] ${order.order_number} already paid.`
    );

    try {
      await syncOrderToCrm({
        order,
        customerName,
        customerEmail,
        customerPhone,
        customerAddress,
      });
    } catch (
      crmError
    ) {
      console.error(
        `[TOTS CRM] Repair failed for ${order.order_number}:`,
        crmError
      );
    }

    try {
      await fulfilRaffleTickets({
        order,
        customerName,
        customerEmail,
      });
    } catch (raffleError) {
      console.error(
        `[TOTS RAFFLE] Repair fulfilment failed for ${order.order_number}:`,
        raffleError
      );
      throw raffleError;
    }

    await notifyOrderSafely({
      order,
      customerName,
      customerEmail,
      total:
        safeNumber(
          order.total,
          stripeTotal
        ),
    });

    await fulfilMtcCourseAndWalkInCredits({
      order,
      customerEmail,
    });

    if (privateInvitation) {
      await redeemPrivatePurchaseInvitation(
        privateInvitation.id,
        order.id,
        session.id,
      );
    }

    return;
  }

  // A completed subscription checkout can legitimately have a £0 first
  // invoice when a 100% introductory discount is applied. In that case
  // Stripe may report no_payment_required rather than a normal paid
  // PaymentIntent flow. Treat the completed £0 subscription checkout as
  // payment-satisfied so the order, subscription and MTC membership can
  // still be finalised and synced.
  // Never treat a non-zero Checkout amount as paid solely because the
  // locally stored order total is zero or Stripe reports no payment required.
  // The Stripe Checkout amount is authoritative for this check.
  const isCompletedZeroValueSubscription =
    session.mode === "subscription" &&
    session.status === "complete" &&
    session.amount_total === 0 &&
    session.payment_status === "no_payment_required";

  const paymentSatisfied =
    session.status === "complete" &&
    (session.payment_status === "paid" || isCompletedZeroValueSubscription);

  if (!paymentSatisfied) {
    console.log(
      `[TOTS STORE] ${session.id} completed but payment is not satisfied. ` +
        `mode=${session.mode}, ` +
        `status=${session.status}, ` +
        `payment_status=${session.payment_status}, ` +
        `amount_total=${session.amount_total}.`
    );

    return;
  }

  if (
    order.payment_status === "processing"
  ) {
    console.log(
      `[TOTS STORE] ${order.order_number} is already being processed.`
    );

    return;
  }

  if (
    !Number.isSafeInteger(paymentEventCreated) ||
    paymentEventCreated <= 0 ||
    paymentEventCreated * 1000 > Date.now() + 60000
  ) {
    throw new Error("Invalid Stripe payment event timestamp.");
  }

  const verifiedPaidAt =
    new Date(paymentEventCreated * 1000).toISOString();

  const claimed =
    await claimOrderForPaymentProcessing(
      order
    );

  if (!claimed) {
    const latest =
      await getOrder(
        order.id
      );

    if (
      latest?.payment_status === "paid"
    ) {
      await fulfilRaffleTickets({
        order: latest,
        customerName,
        customerEmail,
      });

      await notifyOrderSafely({
        order:
          latest,

        customerName,

        customerEmail,

        total:
          safeNumber(
            latest.total,
            stripeTotal
          ),
      });

      await fulfilMtcCourseAndWalkInCredits({
        order: latest,
        customerEmail,
      });
    }

    return;
  }

  try {
    await reduceOrderStock(
      order
    );
  } catch (
    inventoryError
  ) {
    console.error(
      `[TOTS STORE] Inventory failed for ${order.order_number}:`,
      inventoryError
    );

    await releasePaymentProcessingClaim(
      order
    );

    throw inventoryError;
  }

  try {
    await incrementDiscountUsage({
      session,
      organisationId:
        order.organisation_id,
    });
  } catch (
    discountError
  ) {
    console.error(
      `[TOTS STORE] Discount usage update failed for ${order.order_number}:`,
      discountError
    );
  }

  try {
    await finaliseOrderPaid({
      order,
      session,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      stripeTotal,
      eventStripeAccountId,
      verifiedPaidAt,
    });
  } catch (
    finaliseError
  ) {
    console.error(
      `[TOTS STORE] Final paid status failed for ${order.order_number}:`,
      finaliseError
    );

    throw finaliseError;
  }

  console.log(
    `[TOTS STORE] ${order.order_number} marked paid.`
  );

  const updatedOrder =
    await getOrder(
      order.id
    );

  if (!updatedOrder) {
    return;
  }

  try {
    await fulfilRaffleTickets({
      order: updatedOrder,
      customerName,
      customerEmail,
    });
  } catch (raffleError) {
    console.error(
      `[TOTS RAFFLE] Fulfilment failed for ${updatedOrder.order_number}:`,
      raffleError
    );
    throw raffleError;
  }

  try {
    await syncOrderToCrm({
      order:
        updatedOrder,

      customerName,

      customerEmail,

      customerPhone,

      customerAddress,
    });
  } catch (
    crmError
  ) {
    console.error(
      `[TOTS CRM] CRM sync failed for ${updatedOrder.order_number}:`,
      crmError
    );
  }

  await notifyOrderSafely({
    order:
      updatedOrder,

    customerName,

    customerEmail,

    total:
      safeNumber(
        updatedOrder.total,
        stripeTotal
      ),
  });

  await fulfilMtcCourseAndWalkInCredits({
    order: updatedOrder,
    customerEmail,
  });
}

// ============================================================
// RAFFLE FULFILMENT
// ============================================================

type StoreRaffleRow = {
  id: string;
  organisation_id: string;
  product_id: string;
  name: string;
  ticket_price: number | string;
  first_online_ticket: number;
  next_ticket_number: number;
  is_active: boolean;
};

type StoreRaffleTicketRow = {
  id: string;
  raffle_id: string;
  organisation_id: string;
  order_id: string;
  order_item_id: string;
  ticket_number: number;
  customer_name: string | null;
  customer_email: string;
  email_sent_at: string | null;
  created_at: string;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function fulfilRaffleTickets({
  order,
  customerName,
  customerEmail,
}: {
  order: StoreOrderRow;
  customerName: string | null;
  customerEmail: string | null;
}) {
  const email = normaliseEmail(
    customerEmail || order.customer_email
  );

  const name =
    asString(customerName) ||
    asString(order.customer_name) ||
    "there";

  const items = await getOrderItems(order.id);
  const productIds = Array.from(
    new Set(
      items
        .map((item) => item.product_id)
        .filter((value): value is string => Boolean(value))
    )
  );

  if (productIds.length === 0) {
    return;
  }

  const {
    data: raffleData,
    error: raffleError,
  } = await supabaseAdmin
    .from("store_raffles")
    .select(
      "id, organisation_id, product_id, name, ticket_price, first_online_ticket, next_ticket_number, is_active"
    )
    .eq("organisation_id", order.organisation_id)
    .eq("is_active", true)
    .in("product_id", productIds);

  if (raffleError) {
    throw raffleError;
  }

  const raffles = (raffleData || []) as StoreRaffleRow[];

  if (raffles.length === 0) {
    return;
  }

  if (!email) {
    throw new Error(
      `Raffle order ${order.order_number} has no customer email address.`
    );
  }

  const raffleByProductId = new Map(
    raffles.map((raffle) => [raffle.product_id, raffle])
  );

  for (const item of items) {
    if (!item.product_id) {
      continue;
    }

    const raffle = raffleByProductId.get(item.product_id);

    if (!raffle) {
      continue;
    }

    const quantity = Math.max(0, safeInteger(item.quantity, 0));

    if (quantity < 1) {
      continue;
    }

    // Rooted raffle strips contain five unique raffle numbers per strip.
    // Keep legacy single-ticket products at one number per quantity.
    const isRaffleStrip = /raffle\s+strip/i.test(item.product_name || "");
    const numbersPerUnit = isRaffleStrip ? 5 : 1;
    const expectedTicketCount = quantity * numbersPerUnit;

    const { error: allocationError } = await supabaseAdmin.rpc(
      "allocate_store_raffle_tickets",
      {
        p_raffle_id: raffle.id,
        p_order_id: order.id,
        p_order_item_id: item.id,
        p_quantity: expectedTicketCount,
        p_customer_name: name,
        p_customer_email: email,
      }
    );

    if (allocationError) {
      console.error(
        `[TOTS RAFFLE] Ticket allocation failed for ${order.order_number}/${item.id}:`,
        allocationError
      );
      throw allocationError;
    }

    const {
      data: ticketData,
      error: ticketError,
    } = await supabaseAdmin
      .from("store_raffle_tickets")
      .select(
        "id, raffle_id, organisation_id, order_id, order_item_id, ticket_number, customer_name, customer_email, email_sent_at, created_at"
      )
      .eq("raffle_id", raffle.id)
      .eq("order_id", order.id)
      .eq("order_item_id", item.id)
      .order("ticket_number", { ascending: true });

    if (ticketError) {
      throw ticketError;
    }

    const tickets = (ticketData || []) as StoreRaffleTicketRow[];

    if (tickets.length !== expectedTicketCount) {
      throw new Error(
        `Raffle ticket count mismatch for ${order.order_number}. Expected ${expectedTicketCount}, found ${tickets.length}.`
      );
    }

    const alreadyEmailed =
      tickets.length > 0 &&
      tickets.every((ticket) => Boolean(ticket.email_sent_at));

    if (alreadyEmailed) {
      console.log(
        `[TOTS RAFFLE] ${order.order_number} raffle email already sent for item ${item.id}.`
      );
      continue;
    }

    const ticketNumbers = tickets.map((ticket) => ticket.ticket_number);
    const ticketLabels = ticketNumbers.map((number) => `#${number}`);
    const ticketPrice = safeNumber(raffle.ticket_price, 2);
    // raffle.ticket_price is the price of the store raffle unit (a strip for
    // Rooted Raffle Strip), not the price of each generated number.
    const raffleTotal = ticketPrice * quantity;
    const escapedName = escapeHtml(name);
    const escapedOrderNumber = escapeHtml(order.order_number);
    const escapedRaffleName = escapeHtml(raffle.name);

    const ticketHtml = ticketLabels
      .map(
        (ticket) =>
          `<span style="display:inline-block;margin:6px;padding:12px 16px;border-radius:10px;background:#f3eee8;color:#1f1f1f;font-size:20px;font-weight:700;">${escapeHtml(ticket)}</span>`
      )
      .join("");

    const { error: emailError } = await resend.emails.send(
      {
        from: "Rooted CIC <hello@tots-os.co.uk>",
        to: email,
        subject:
          expectedTicketCount === 1
            ? "🎟️ Your Rooted CIC Raffle Ticket"
            : "🎟️ Your Rooted CIC Raffle Numbers",
        html: `
          <!doctype html>
          <html lang="en">
            <body style="margin:0;padding:0;background:#f7f5f2;font-family:Arial,Helvetica,sans-serif;color:#222;">
              <div style="max-width:640px;margin:0 auto;padding:32px 18px;">
                <div style="background:#111;border-radius:18px 18px 0 0;padding:28px;text-align:center;">
                  <div style="font-size:30px;font-weight:800;letter-spacing:2px;color:#f5efe5;">ROOTED</div>
                  <div style="margin-top:5px;font-size:13px;letter-spacing:3px;color:#0F3D32;">CIC</div>
                </div>
                <div style="background:#fff;border-radius:0 0 18px 18px;padding:32px;">
                  <h1 style="margin:0 0 16px;font-size:26px;">Your raffle tickets are here 🎟️</h1>
                  <p style="font-size:16px;line-height:1.6;">Hi ${escapedName},</p>
                  <p style="font-size:16px;line-height:1.6;">Thank you for supporting Rooted CIC. Your payment has been confirmed and your unique online raffle number${expectedTicketCount === 1 ? "" : "s"} ${expectedTicketCount === 1 ? "has" : "have"} been allocated.</p>
                  <div style="margin:26px 0;padding:22px;background:#faf8f5;border-radius:14px;text-align:center;">
                    <div style="margin-bottom:12px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#666;">Your raffle number${expectedTicketCount === 1 ? "" : "s"}</div>
                    <div>${ticketHtml}</div>
                  </div>
                  <div style="border-top:1px solid #eee;border-bottom:1px solid #eee;padding:18px 0;margin:24px 0;line-height:1.8;">
                    <strong>Raffle:</strong> ${escapedRaffleName}<br />
                    <strong>Order:</strong> ${escapedOrderNumber}<br />
                    <strong>${isRaffleStrip ? "Strips" : "Tickets"} purchased:</strong> ${quantity}<br />
                    <strong>Raffle numbers:</strong> ${expectedTicketCount}<br />
                    <strong>Price per ${isRaffleStrip ? "strip" : "ticket"}:</strong> ${escapeHtml(formatMoney(ticketPrice, order.currency || "GBP"))}<br />
                    <strong>Raffle total:</strong> ${escapeHtml(formatMoney(raffleTotal, order.currency || "GBP"))}
                  </div>
                  <p style="font-size:16px;line-height:1.6;">Please keep this email safe as confirmation of your raffle number${expectedTicketCount === 1 ? "" : "s"}.</p>
                  <p style="font-size:16px;line-height:1.6;margin-bottom:0;">Good luck, and thank you for helping Rooted grow in our community. 💚</p>
                </div>
                <div style="padding:18px;text-align:center;font-size:12px;color:#777;">Sent by Rooted CIC via TOTS-OS</div>
              </div>
            </body>
          </html>
        `,
        text: [
          `Hi ${name},`,
          "",
          "Thank you for supporting Rooted CIC.",
          "",
          `Your raffle number${expectedTicketCount === 1 ? " is" : "s are"}: ${ticketLabels.join(", ")}`,
          `Order: ${order.order_number}`,
          `${isRaffleStrip ? "Strips" : "Tickets"} purchased: ${quantity}`,
          `Raffle numbers: ${expectedTicketCount}`,
          `Price per ${isRaffleStrip ? "strip" : "ticket"}: ${formatMoney(ticketPrice, order.currency || "GBP")}`,
          `Raffle total: ${formatMoney(raffleTotal, order.currency || "GBP")}`,
          "",
          "Please keep this email safe as confirmation of your ticket numbers.",
          "",
          "Good luck, and thank you for supporting Rooted CIC.",
        ].join("\n"),
      },
      {
        idempotencyKey: `rooted-raffle-${order.id}-${item.id}`,
      }
    );

    if (emailError) {
      console.error(
        `[TOTS RAFFLE] Email failed for ${order.order_number}/${item.id}:`,
        emailError
      );
      throw new Error(
        `Raffle tickets were allocated for ${order.order_number}, but the confirmation email could not be sent.`
      );
    }

    const sentAt = new Date().toISOString();

    const { error: markSentError } = await supabaseAdmin
      .from("store_raffle_tickets")
      .update({ email_sent_at: sentAt })
      .eq("raffle_id", raffle.id)
      .eq("order_id", order.id)
      .eq("order_item_id", item.id)
      .is("email_sent_at", null);

    if (markSentError) {
      console.error(
        `[TOTS RAFFLE] Email sent but email_sent_at update failed for ${order.order_number}/${item.id}:`,
        markSentError
      );
      throw markSentError;
    }

    console.log(
      `[TOTS RAFFLE] ${order.order_number} allocated and emailed ${ticketLabels.join(", ")}.`
    );
  }
}

// ============================================================
// ASYNC PAYMENT FAILURE
// ============================================================

async function markOrderPaymentFailed({
  session,
  eventStripeAccountId,
}: {
  session: Stripe.Checkout.Session;
  eventStripeAccountId: string | null;
}) {
  const orderId =
    asString(
      session
        .metadata
        ?.order_id
    );

  if (!orderId) {
    return;
  }

  const order =
    await getOrder(
      orderId
    );

  if (!order) {
    return;
  }

  await verifyOrderStripeAccount({
    order,
    eventStripeAccountId,
  });

  const {
    error,
  } =
    await supabaseAdmin
      .from("store_orders")
      .update({
        payment_status:
          "pending",

        stripe_checkout_session_id:
          session.id,

        stripe_payment_intent_id:
          getPaymentIntentId(
            session
          ),

        stripe_customer_id:
          getStripeCustomerId(
            session
          ),

        stripe_account_id:
          eventStripeAccountId ||
          order.stripe_account_id ||
          null,

        updated_at:
          new Date()
            .toISOString(),
      })
      .eq("id", orderId)
      .eq(
        "organisation_id",
        order.organisation_id
      )
      .neq(
        "payment_status",
        "paid"
      );

  if (error) {
    throw error;
  }

  console.log(
    `[TOTS STORE] ${order.order_number} async payment failed.`
  );
}

// ============================================================
// PAYMENT INTENT CANCELLED
// ============================================================

async function handlePaymentIntentCancelled({
  paymentIntent,
  eventStripeAccountId,
}: {
  paymentIntent: Stripe.PaymentIntent;
  eventStripeAccountId: string | null;
}) {
  const orderId =
    asString(
      paymentIntent
        .metadata
        ?.order_id
    );

  if (!orderId) {
    return;
  }

  const order =
    await getOrder(
      orderId
    );

  if (!order) {
    return;
  }

  await verifyOrderStripeAccount({
    order,
    eventStripeAccountId,
  });

  const {
    error,
  } =
    await supabaseAdmin
      .from("store_orders")
      .update({
        payment_status:
          "pending",

        stripe_payment_intent_id:
          paymentIntent.id,

        stripe_account_id:
          eventStripeAccountId ||
          order.stripe_account_id ||
          null,

        updated_at:
          new Date()
            .toISOString(),
      })
      .eq("id", orderId)
      .eq(
        "organisation_id",
        order.organisation_id
      )
      .neq(
        "payment_status",
        "paid"
      );

  if (error) {
    throw error;
  }

  console.log(
    `[TOTS STORE] PaymentIntent ${paymentIntent.id} cancelled for ${order.order_number}.`
  );
}

// ============================================================
// SYNC REFUND STATUS FROM CHARGE
// ============================================================

async function syncChargeRefundStatus({
  charge,
  eventStripeAccountId,
}: {
  charge: Stripe.Charge;
  eventStripeAccountId: string | null;
}) {
  const paymentIntentId =
    typeof charge.payment_intent === "string"
      ? charge.payment_intent
      : charge.payment_intent?.id ||
        null;

  const orderId =
    asString(
      charge
        .metadata
        ?.order_id
    );

  let order:
    | StoreOrderRow
    | null =
    null;

  if (orderId) {
    order =
      await getOrder(
        orderId
      );
  }

  if (
    !order &&
    paymentIntentId
  ) {
    order =
      await getOrderByPaymentIntent(
        paymentIntentId
      );
  }

  if (!order) {
    console.warn(
      `[TOTS STORE] Could not find order for refunded charge ${charge.id}.`
    );

    return;
  }

  await verifyOrderStripeAccount({
    order,
    eventStripeAccountId,
  });

  const amountRefunded =
    safeNumber(
      charge.amount_refunded,
      0
    );

  const originalAmount =
    safeNumber(
      charge.amount,
      0
    );

  const fullyRefunded =
    charge.refunded === true ||
    (
      originalAmount > 0 &&
      amountRefunded >= originalAmount
    );

  const paymentStatus =
    fullyRefunded
      ? "refunded"
      : "partially_refunded";

  const {
    error,
  } =
    await supabaseAdmin
      .from("store_orders")
      .update({
        payment_status:
          paymentStatus,

        stripe_payment_intent_id:
          paymentIntentId ||
          order.stripe_payment_intent_id ||
          null,

        stripe_account_id:
          eventStripeAccountId ||
          order.stripe_account_id ||
          null,

        updated_at:
          new Date()
            .toISOString(),
      })
      .eq("id", order.id)
      .eq(
        "organisation_id",
        order.organisation_id
      );

  if (error) {
    throw error;
  }

  console.log(
    `[TOTS STORE] ${order.order_number} marked ${paymentStatus}.`
  );
}

// ============================================================
// REFUND CREATED
// ============================================================

async function handleRefundCreated({
  refund,
  eventStripeAccountId,
}: {
  refund: Stripe.Refund;
  eventStripeAccountId: string | null;
}) {
  const paymentIntentId =
    typeof refund.payment_intent === "string"
      ? refund.payment_intent
      : refund.payment_intent?.id ||
        null;

  const metadataOrderId =
    asString(
      refund
        .metadata
        ?.order_id
    );

  let order:
    | StoreOrderRow
    | null =
    null;

  if (metadataOrderId) {
    order =
      await getOrder(
        metadataOrderId
      );
  }

  if (
    !order &&
    paymentIntentId
  ) {
    order =
      await getOrderByPaymentIntent(
        paymentIntentId
      );
  }

  if (!order) {
    console.warn(
      `[TOTS STORE] Could not identify order for refund ${refund.id}.`
    );

    return;
  }

  await verifyOrderStripeAccount({
    order,
    eventStripeAccountId,
  });

  await createRefundNotifications({
    order,

    refundId:
      refund.id,

    amount:
      refund.amount / 100,
  });
}

// Notifications are secondary to payment/access fulfilment. A notification
// outage must not prevent course grants or the membership sync below.
async function notifyOrderSafely(args: Parameters<typeof createOrderNotifications>[0]) {
  try { await createOrderNotifications(args); }
  catch (error) { console.error("[TOTS STORE] Order notification failed.", error); }
}

async function syncMtcStoreSubscription(
  row: { id: string; organisation_id: string; product_id: string | null } | null,
  trigger: string,
) {
  if (!row || row.organisation_id !== "2c96d537-2be4-4917-8982-e7491300f15f") return;
  if (!row.product_id) throw new Error("MTC subscription has no mapped product.");
  const { data: product, error } = await supabaseAdmin
    .from("store_products")
    .select("external_system, external_plan_code")
    .eq("id", row.product_id)
    .eq("organisation_id", row.organisation_id)
    .maybeSingle();
  if (error) throw error;
  if (!product) throw new Error("MTC subscription product was not found.");
  if (product.external_system !== "mtc") return;
  if (!product.external_plan_code) throw new Error("MTC product has no plan code.");
  if (process.env.MTC_DURABLE_MEMBERSHIP_SYNC_ENABLED !== "true") {
    await syncMtcMemberships({ trigger, subscriptionId: row.id });
    return;
  }

  const { error: queueError } = await supabaseAdmin.rpc(
    "mtc_enqueue_membership_sync",
    {
      p_subscription_id: row.id,
      p_trigger: trigger,
    }
  );

  if (queueError) {
    throw new Error("Unable to persist MTC membership sync request.");
  }
}

// ============================================================
// SYNC CHECKOUT SUBSCRIPTION
// ============================================================

async function syncCheckoutSubscriptionIfNeeded({
  session,
  eventStripeAccountId,
}: {
  session: Stripe.Checkout.Session;
  eventStripeAccountId: string | null;
}) {
  if (
    session.mode !== "subscription"
  ) {
    return null;
  }

  if (!eventStripeAccountId) {
    console.warn(
      `[TOTS STORE SUBSCRIPTIONS] Checkout ${session.id} is subscription mode but no connected Stripe account was supplied.`
    );

    return null;
  }

  return syncStoreSubscriptionFromCheckout({
    session,

    stripeAccountId:
      eventStripeAccountId,
  });

}

// ============================================================
// POST
// ============================================================

export async function POST(
  req: Request
) {
  const platformWebhookSecret =
    process.env
      .STRIPE_STORE_WEBHOOK_SECRET
      ?.trim();

  const connectedWebhookSecret =
    process.env
      .STRIPE_CONNECTED_STORE_WEBHOOK_SECRET
      ?.trim();

  const webhookSecrets = [
    {
      source: "platform",
      secret: platformWebhookSecret,
    },
    {
      source: "connected",
      secret: connectedWebhookSecret,
    },
  ].filter(
    (item): item is { source: string; secret: string } =>
      Boolean(item.secret)
  );

  if (webhookSecrets.length === 0) {
    console.error(
      "[TOTS STORE WEBHOOK] No Stripe store webhook secrets are configured."
    );

    return NextResponse.json(
      {
        error:
          "Stripe store webhook secrets are not configured.",
      },
      {
        status:
          500,

        headers: {
          "Cache-Control":
            "no-store",
        },
      }
    );
  }

  const signature =
    req.headers.get(
      "stripe-signature"
    );

  if (!signature) {
    console.error(
      "[TOTS STORE WEBHOOK] Missing stripe-signature."
    );

    return NextResponse.json(
      {
        error:
          "Missing Stripe signature.",
      },
      {
        status:
          400,

        headers: {
          "Cache-Control":
            "no-store",
        },
      }
    );
  }

  let body: string;

  try {
    body =
      await req.text();
  } catch (
    error: unknown
  ) {
    console.error(
      "[TOTS STORE WEBHOOK] Could not read body:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Could not read webhook body.",
      },
      {
        status:
          400,

        headers: {
          "Cache-Control":
            "no-store",
        },
      }
    );
  }

  let event: Stripe.Event | null = null;
  let verifiedSource: string | null = null;
  let lastVerificationError: unknown = null;

  for (const webhookSecret of webhookSecrets) {
    try {
      event = stripe.webhooks.constructEvent(
        body,
        signature,
        webhookSecret.secret
      );
      verifiedSource = webhookSecret.source;
      break;
    } catch (error: unknown) {
      lastVerificationError = error;
    }
  }

  if (!event) {
    console.error(
      "[TOTS STORE WEBHOOK] Signature verification failed for all configured webhook secrets:",
      lastVerificationError
    );

    return NextResponse.json(
      {
        error:
          lastVerificationError instanceof Error
            ? `Webhook signature verification failed: ${lastVerificationError.message}`
            : "Invalid webhook signature.",
      },
      {
        status:
          400,

        headers: {
          "Cache-Control":
            "no-store",
        },
      }
    );
  }

  const eventStripeAccountId =
    getEventStripeAccountId(
      event
    );

  console.log(
    `[TOTS STORE WEBHOOK] ${event.type} (${event.id}) ` +
      `verifiedSource=${verifiedSource || "unknown"} ` +
      `account=${eventStripeAccountId || "platform"}`
  );

  // Claim only after Stripe signature verification. Fail closed if tracking
  // is unavailable: an untracked delivery must never execute side effects.
  let webhookClaimToken: string | null = null;
  try {
    const { data, error } = await supabaseAdmin.rpc(
      "claim_stripe_webhook_event",
      {
        p_event_id: event.id,
        p_stripe_account_id: eventStripeAccountId,
        p_event_type: event.type,
      }
    );
    if (error) throw error;
    const claim = Array.isArray(data) ? data[0] : null;
    if (!claim) throw new Error("Webhook claim returned no result.");

    if (claim.claim_status === "completed") {
      return NextResponse.json(
        { received: true, duplicate: true, eventId: event.id },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (claim.claim_status === "busy") {
      // Do not acknowledge another request's incomplete work.
      return NextResponse.json(
        { error: "Webhook event is already processing." },
        { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "30" } }
      );
    }
    if (claim.claim_status !== "claimed" || typeof claim.claim_token !== "string") {
      throw new Error("Invalid webhook claim response.");
    }
    webhookClaimToken = claim.claim_token;
  } catch (claimError) {
    console.error("[TOTS STORE WEBHOOK] Claim failed:", claimError);
    return NextResponse.json(
      { error: "Could not claim Stripe webhook event." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    switch (
      event.type
    ) {
      // ======================================================
      // CHECKOUT COMPLETE
      // ======================================================

      case "checkout.session.completed": {
        const session =
          event.data.object as
            Stripe.Checkout.Session;

        await completeStoreOrder({
          session,
          eventStripeAccountId,
          paymentEventCreated: event.created,
        });

        const subscriptionSynced =
          await syncCheckoutSubscriptionIfNeeded({
            session,
            eventStripeAccountId,
          });

        if (session.metadata?.order_id) {
          await sendMtcPurchaseOnboardingSafely(session.metadata.order_id);
          await syncPaidMtcCoursesSafely(session.metadata.order_id);
        }

        if (subscriptionSynced) {
          await syncMtcStoreSubscription(subscriptionSynced,
            "membership_created"
          );
        }

        break;
      }

      // ======================================================
      // ASYNC PAYMENT SUCCEEDED
      // ======================================================

      case "checkout.session.async_payment_succeeded": {
        const session =
          event.data.object as
            Stripe.Checkout.Session;

        await completeStoreOrder({
          session,
          eventStripeAccountId,
          paymentEventCreated: event.created,
        });

        const subscriptionSynced =
          await syncCheckoutSubscriptionIfNeeded({
            session,
            eventStripeAccountId,
          });

        if (session.metadata?.order_id) {
          await sendMtcPurchaseOnboardingSafely(session.metadata.order_id);
          await syncPaidMtcCoursesSafely(session.metadata.order_id);
        }

        if (subscriptionSynced) {
          await syncMtcStoreSubscription(subscriptionSynced,
            "payment_succeeded"
          );
        }

        break;
      }

      // ======================================================
      // ASYNC PAYMENT FAILED
      // ======================================================

      case "checkout.session.async_payment_failed": {
        const session =
          event.data.object as
            Stripe.Checkout.Session;

        await markOrderPaymentFailed({
          session,
          eventStripeAccountId,
        });

        /*
         * Stripe may already have transitioned the subscription
         * into incomplete / past_due / another relevant status.
         * If a subscription exists, refresh it too.
         */
        const subscriptionSynced =
          await syncCheckoutSubscriptionIfNeeded({
            session,
            eventStripeAccountId,
          });

        if (subscriptionSynced) {
          await syncMtcStoreSubscription(subscriptionSynced,
            "payment_failed"
          );
        }

        break;
      }

      // ======================================================
      // SUBSCRIPTION CREATED
      // ======================================================

      case "customer.subscription.created": {
        const subscription =
          event.data.object as
            Stripe.Subscription;

        if (!eventStripeAccountId) {
          console.warn(
            `[TOTS STORE SUBSCRIPTIONS] Ignoring ${event.type} because it did not come from a connected Stripe account.`
          );

          break;
        }

        const savedSubscription = await retrieveAndSyncStoreSubscription({
          stripeSubscriptionId: subscription.id,

          stripeAccountId:
            eventStripeAccountId,
        });

        await syncMtcStoreSubscription(savedSubscription,
          "membership_created"
        );

        break;
      }

      // ======================================================
      // SUBSCRIPTION UPDATED
      // ======================================================

      case "customer.subscription.updated":
      case "customer.subscription.paused": {
        const subscription =
          event.data.object as
            Stripe.Subscription;

        if (!eventStripeAccountId) {
          console.warn(
            `[TOTS STORE SUBSCRIPTIONS] Ignoring ${event.type} because it did not come from a connected Stripe account.`
          );

          break;
        }

        const savedSubscription = await retrieveAndSyncStoreSubscription({
          stripeSubscriptionId: subscription.id,

          stripeAccountId:
            eventStripeAccountId,
        });

        await syncMtcStoreSubscription(savedSubscription,
          "membership_updated"
        );

        break;
      }

      // ======================================================
      // SUBSCRIPTION DELETED / CANCELLED
      // ======================================================

      case "customer.subscription.deleted": {
        const subscription =
          event.data.object as
            Stripe.Subscription;

        if (!eventStripeAccountId) {
          console.warn(
            `[TOTS STORE SUBSCRIPTIONS] Ignoring ${event.type} because it did not come from a connected Stripe account.`
          );

          break;
        }

        const savedSubscription = await retrieveAndSyncStoreSubscription({
          stripeSubscriptionId: subscription.id,

          stripeAccountId:
            eventStripeAccountId,
        });

        await syncMtcStoreSubscription(savedSubscription,
          "membership_cancelled"
        );

        break;
      }

      // ======================================================
      // RECURRING INVOICE PAID
      // ======================================================

      case "invoice.paid": {
        const invoice =
          event.data.object as
            Stripe.Invoice;

        if (!eventStripeAccountId) {
          console.warn(
            `[TOTS STORE SUBSCRIPTIONS] Ignoring ${event.type} because it did not come from a connected Stripe account.`
          );

          break;
        }

        const savedSubscription = await syncStoreSubscriptionFromInvoice({
          invoice,

          stripeAccountId:
            eventStripeAccountId,
        });

        await syncMtcStoreSubscription(savedSubscription,
          "payment_succeeded"
        );

        break;
      }

      // ======================================================
      // RECURRING INVOICE PAYMENT FAILED
      // ======================================================

      case "invoice.payment_failed": {
        const invoice =
          event.data.object as
            Stripe.Invoice;

        if (!eventStripeAccountId) {
          console.warn(
            `[TOTS STORE SUBSCRIPTIONS] Ignoring ${event.type} because it did not come from a connected Stripe account.`
          );

          break;
        }

        const savedSubscription = await syncStoreSubscriptionFromInvoice({
          invoice,

          stripeAccountId:
            eventStripeAccountId,
        });

        await syncMtcStoreSubscription(savedSubscription,
          "payment_failed"
        );

        break;
      }

      // ======================================================
      // PAYMENT INTENT CANCELLED
      // ======================================================

      case "payment_intent.canceled": {
        const paymentIntent =
          event.data.object as
            Stripe.PaymentIntent;

        await handlePaymentIntentCancelled({
          paymentIntent,
          eventStripeAccountId,
        });

        break;
      }

      // ======================================================
      // REFUND CREATED
      // ======================================================

      case "refund.created": {
        const refund =
          event.data.object as
            Stripe.Refund;

        await handleRefundCreated({
          refund,
          eventStripeAccountId,
        });

        break;
      }

      // ======================================================
      // CHARGE REFUNDED
      // ======================================================

      case "charge.refunded": {
        const charge =
          event.data.object as
            Stripe.Charge;

        await syncChargeRefundStatus({
          charge,
          eventStripeAccountId,
        });

        break;
      }

      // ======================================================
      // EVERYTHING ELSE
      // ======================================================

      default: {
        console.log(
          `[TOTS STORE WEBHOOK] Ignoring ${event.type}.`
        );

        break;
      }
    }

    // Only acknowledge the event after all required side effects complete.
    const { data: completed, error: completionError } = await supabaseAdmin.rpc(
      "complete_stripe_webhook_event",
      { p_event_id: event.id, p_claim_token: webhookClaimToken }
    );
    if (completionError) throw completionError;
    if (completed !== true) {
      throw new Error(`Webhook ${event.id} could not be marked completed.`);
    }

    return NextResponse.json(
      {
        received:
          true,

        event:
          event.type,

        eventId:
          event.id,

        stripeAccountId:
          eventStripeAccountId,

        webhookSource:
          verifiedSource,
      },
      {
        status:
          200,

        headers: {
          "Cache-Control":
            "no-store",
        },
      }
    );
  } catch (
    error: unknown
  ) {
    console.error(
      `[TOTS STORE WEBHOOK] Processing failed for ${event.type} (${event.id}):`,
      error
    );

    // Release only our own claim. Never mask the original processing error.
    if (webhookClaimToken) {
      try {
        const { data: failed, error: failureError } = await supabaseAdmin.rpc(
          "fail_stripe_webhook_event",
          {
            p_event_id: event.id,
            p_claim_token: webhookClaimToken,
            p_error: error instanceof Error ? error.message : "Unknown processing error.",
          }
        );
        if (failureError) throw failureError;
        if (failed !== true) {
          console.warn("[TOTS STORE WEBHOOK] Claim no longer owned:", event.id);
        }
      } catch (trackingError) {
        console.error("[TOTS STORE WEBHOOK] Failure tracking failed:", trackingError);
      }
    }

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Webhook processing failed.",

        event:
          event.type,

        eventId:
          event.id,

        stripeAccountId:
          eventStripeAccountId,

        webhookSource:
          verifiedSource,
      },
      {
        status:
          500,

        headers: {
          "Cache-Control":
            "no-store",
        },
      }
    );
  }
}
