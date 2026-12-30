// @ts-nocheck
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Official Dev Infrastructure Stripe Connect Account (Locked 7.5% App-Wide)
const DEV_STRIPE_CONNECT_ACCOUNT_ID = "acct_1US3pv2d62PnIfST";
const DEV_RECIPIENT_EMAIL = "rayme3000@gmail.com";
const DEV_CUT_PERCENT = 7.5;
const SAT_AM_MIN_GROSS_PERCENT = 50.0;
const MAX_CREATOR_POOL_PERCENT = 100 - SAT_AM_MIN_GROSS_PERCENT - DEV_CUT_PERCENT; // 42.5%

const EXCLUDED_TEST_EMAILS = new Set([
  "rayme3000@gmail.com",
  "publisher@saturday-am.com",
  "saturday.editorial@gmail.com",
]);

const CREATOR_STRIPE_CONNECT_MAP: Record<string, string> = {
  "raymond brown": DEV_STRIPE_CONNECT_ACCOUNT_ID,
  "rayme3000": DEV_STRIPE_CONNECT_ACCOUNT_ID,
  "rayme3000@gmail.com": DEV_STRIPE_CONNECT_ACCOUNT_ID,
  "oscar fong": "acct_1USWwtGzA2Qad5v8",
  "odunze oguguo": "acct_1USiRECvtW3bYdhU",
  "whyt manga": "acct_1USiRECvtW3bYdhU",
  "odunze oguguo (whyt manga)": "acct_1USiRECvtW3bYdhU",
  "erick pedrucci": "acct_1USUE8GnNL3tCg0x",
  "eric pedrucci": "acct_1USUE8GnNL3tCg0x",
  "erick perducci": "acct_1USUE8GnNL3tCg0x",
  "eric perducci": "acct_1USUE8GnNL3tCg0x",
  "stefano romano": "acct_1USU8mKGryTzf1Ck",
  "jeyodin": "acct_1USMJFGv39K92CFY",
  "frank simmonds": "acct_1USDbD1EcQ1S1MjY",
  "effessart": "acct_1USDbD1EcQ1S1MjY",
  "austin harvey-younis": "acct_1UT6TNK9op8GbFK7",
  "austin harvey younis": "acct_1UT6TNK9op8GbFK7",
  "saturday.editorial@gmail.com": "acct_1UT6TNK9op8GbFK7",
  "frederick l. jones": "",
  "vee": "",
};

const resolveStripeAccount = (creatorName?: string, passedAccountId?: string): string => {
  const cleanPassed = String(passedAccountId || "").trim();
  if (cleanPassed.toUpperCase() === "SATURDAY_AM" || cleanPassed.toUpperCase() === "NONE") {
    return "";
  }
  if (cleanPassed.startsWith("acct_")) return cleanPassed;

  const lowerName = String(creatorName || "").trim().replace(/\s+/g, " ").toLowerCase();
  if (!lowerName) return "";

  if (lowerName in CREATOR_STRIPE_CONNECT_MAP) {
    return CREATOR_STRIPE_CONNECT_MAP[lowerName];
  }

  for (const [key, acctId] of Object.entries(CREATOR_STRIPE_CONNECT_MAP)) {
    if (acctId && key.length >= 6 && (lowerName.includes(key) || key.includes(lowerName))) {
      return acctId;
    }
  }

  return "";
};

const computeStripeFeeCents = (grossCents: number): number => {
  if (grossCents <= 0) return 0;
  return Math.round(grossCents * 0.029) + 30;
};

const computeGrossedUpTipCents = (baseTipCents: number): number => {
  return Math.ceil((baseTipCents + 30) / (1 - 0.029));
};

const ensureDynamicYear1Coupon = async (
  rawKey: string,
  promoCodeRaw: string,
  amountOffCents: number,
  displayLabel: string
): Promise<{ couponId: string; debug: string }> => {
  if (amountOffCents <= 0) return { couponId: "", debug: "zero_discount" };

  const headers = {
    "Authorization": `Bearer ${rawKey}`,
    "Content-Type": "application/x-www-form-urlencoded",
  };

  const slug =
    String(promoCodeRaw || "samvip")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 18) || "samvip";
  const deterministicId = `sam_y1_${slug}_${amountOffCents}`;
  const candidateIds = [deterministicId, `${deterministicId}_${Date.now()}`];

  for (const id of candidateIds) {
    const checkRes = await fetch(
      `https://api.stripe.com/v1/coupons/${encodeURIComponent(id)}`,
      { headers: { Authorization: `Bearer ${rawKey}` } }
    );
    if (checkRes.ok) {
      const existing = await checkRes.json().catch(() => ({}));
      if (existing?.valid !== false && Number(existing?.amount_off) === amountOffCents) {
        return { couponId: id, debug: `reused:${id}` };
      }
    }

    const params = new URLSearchParams();
    params.append("id", id);
    params.append("duration", "once");
    params.append("amount_off", String(amountOffCents));
    params.append("currency", "usd");
    params.append("name", displayLabel.slice(0, 40));

    const createRes = await fetch("https://api.stripe.com/v1/coupons", {
      method: "POST",
      headers,
      body: params.toString(),
    });
    const createJson = await createRes.json().catch(() => ({}));
    if (createRes.ok && createJson?.id) {
      return { couponId: String(createJson.id), debug: `created:${createJson.id}` };
    }
  }

  return { couponId: "", debug: "coupon_create_failed" };
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const k1 = (Deno.env.get("NEW LIVE KEY") || "").trim();
    const k2 = (Deno.env.get("STRIPE_SECRET_KEY") || "").trim();
    const validKey = [k1, k2].find((k) => k.startsWith("sk_") || k.startsWith("rk_"));
    const rawKey = validKey || k1 || k2;

    if (!rawKey) {
      throw new Error("Stripe key is empty in Supabase Secrets.");
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const body = await req.json();
    const {
      type = "subscription",
      productType = "",
      userId,
      userEmail,
      returnUrl,
      plan = "monthly",
      billingCycle = "",
      skipTrial = false,
      appliedPromoCode = "",
      starterHypeBoxId = "",
      bundleId = "",
      bundleTitle = "",
      creatorName,
      creatorNames = [],
      creatorSplits = [],
      commissionMode = "flat",
      commissionPercent = 0,
      splitEvenly = true,
      creatorBountyDollars = 0,
      stripeAccountId,
      amountDollars,
      amountCents,
      coverStripeFee = true,
      fanmail = "",
      seriesSlug = "",
      referralCode = "",
      referralRole = "",
      referralPartnerName = "",
      referralGrossDollars,
    } = body;

    // =========================================================================
    // ADMIN ACTION: LIVE DEV SPLIT AUDIT & CATCH-UP RECONCILIATION (7.5% LOCKED)
    // =========================================================================
    if (type === "audit_dev_splits" || type === "execute_dev_catchup") {
      const authHeader = req.headers.get("Authorization") ?? "";
      const jwt = authHeader.replace(/^Bearer\s+/i, "").trim();
      const { data: callerAuth } = jwt
        ? await supabaseAdmin.auth.getUser(jwt)
        : { data: { user: null } };
      const callerEmail = String(callerAuth?.user?.email || "").trim().toLowerCase();
      const allowedAdmins = new Set([
        "odunze.oguguo@yahoo.com",
        "saturday.editorial@gmail.com",
        "demetrene.billups@gmail.com",
        "publisher@saturday-am.com",
        "rayme3000@gmail.com",
      ]);
      if (!callerAuth?.user || !allowedAdmins.has(callerEmail)) {
        throw new Error("Unauthorized: Administrator credentials required.");
      }
      const stripeHeaders = {
        "Authorization": `Bearer ${rawKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      };

      const [chargesRes, transfersRes, subsRes, balanceRes] = await Promise.all([
        fetch("https://api.stripe.com/v1/charges?limit=100", { headers: stripeHeaders }),
        fetch(
          `https://api.stripe.com/v1/transfers?destination=${DEV_STRIPE_CONNECT_ACCOUNT_ID}&limit=100`,
          { headers: stripeHeaders }
        ),
        fetch("https://api.stripe.com/v1/subscriptions?status=all&limit=100", {
          headers: stripeHeaders,
        }),
        fetch("https://api.stripe.com/v1/balance", { headers: stripeHeaders }),
      ]);

      const [chargesJson, transfersJson, subsJson, balanceJson] = await Promise.all([
        chargesRes.json(),
        transfersRes.json(),
        subsRes.json(),
        balanceRes.json(),
      ]);

      const transfersList = Array.isArray(transfersJson?.data) ? transfersJson.data : [];
      const activeTransfers = transfersList.filter((t: any) => !t.reversed);
      const transferredChargeIds = new Set<string>();
      const transferredGroupKeys = new Set<string>();
      let alreadyTransferredCents = 0;

      activeTransfers.forEach((t: any) => {
        alreadyTransferredCents += Number(t.amount || 0);
        if (t.source_transaction) transferredChargeIds.add(String(t.source_transaction));
        if (t.transfer_group) transferredGroupKeys.add(String(t.transfer_group));
        if (t.metadata?.source_charge_id) {
          transferredChargeIds.add(String(t.metadata.source_charge_id));
        }
      });

      const allSubs = Array.isArray(subsJson?.data) ? subsJson.data : [];
      const appActiveSubs = allSubs.filter((s: any) => {
        const isActive = ["active", "trialing", "past_due"].includes(String(s.status || ""));
        if (!isActive) return false;
        const hasAppMeta = Boolean(
          s.metadata?.userId || s.metadata?.devRecipientEmail || s.metadata?.plan
        );
        const unitAmt = Number(s.items?.data?.[0]?.price?.unit_amount || s.plan?.amount || 0);
        const isAppPrice =
          unitAmt === 199 ||
          unitAmt === 999 ||
          unitAmt === 1499 ||
          unitAmt === 1999 ||
          unitAmt === 2000 ||
          unitAmt === 2499 ||
          unitAmt === 299 ||
          unitAmt === 3499 ||
          unitAmt === 3500;
        return hasAppMeta || isAppPrice;
      });

      const unpatchedSubs = appActiveSubs.filter(
        (s: any) =>
          s.transfer_data?.destination !== DEV_STRIPE_CONNECT_ACCOUNT_ID ||
          Number(s.transfer_data?.amount_percent) !== DEV_CUT_PERCENT
      );

      const allCharges = Array.isArray(chargesJson?.data) ? chargesJson.data : [];
      const succeededCharges = allCharges.filter(
        (c: any) => c.status === "succeeded" && !c.refunded && Number(c.amount || 0) > 0
      );

      let expectedDevCentsTotal = 0;
      let missedCatchupCentsTotal = 0;
      const chargeAuditRows: any[] = [];
      const unpaidDevChargesToTransfer: { chargeId: string; devCents: number; label: string }[] = [];

      for (const ch of succeededCharges) {
        const amtCents = Number(ch.amount || 0);
        const meta = ch.metadata || {};
        const metaType = String(meta.type || "").toLowerCase();
        const metaProdType = String(meta.productType || "").toLowerCase();
        const desc = String(ch.description || "").toLowerCase();
        const email = String(ch.billing_details?.email || ch.receipt_email || "")
          .trim()
          .toLowerCase();

        const isBundleCharge =
          amtCents === 2499 ||
          amtCents === 3499 ||
          metaType === "themed_bundle" ||
          metaProdType === "bundle";
        const isBoosterCharge = metaProdType === "booster_pack";

        if (
          !isBundleCharge &&
          !isBoosterCharge &&
          (metaType === "donation" || desc.includes("creator tip"))
        ) {
          continue;
        }
        if (email && EXCLUDED_TEST_EMAILS.has(email)) {
          continue;
        }

        const isExplicitAppMeta = Boolean(
          meta.userId ||
            meta.devRecipientEmail ||
            meta.bundleId ||
            metaType === "subscription" ||
            metaType === "themed_bundle" ||
            metaType === "store_item" ||
            isBoosterCharge
        );
        const isExactAppPricePoint =
          amtCents === 199 ||
          amtCents === 200 ||
          amtCents === 299 ||
          amtCents === 399 ||
          amtCents === 499 ||
          amtCents === 999 ||
          amtCents === 1499 ||
          amtCents === 1599 ||
          amtCents === 1999 ||
          amtCents === 2000 ||
          amtCents === 2299 ||
          amtCents === 2499 ||
          amtCents === 3499 ||
          amtCents === 500 ||
          amtCents === 1000;
        const isSubscriptionInvoice = Boolean(ch.invoice) && isExactAppPricePoint;

        if (!isExplicitAppMeta && !isSubscriptionInvoice && !isExactAppPricePoint) {
          continue;
        }

        const expectedDevCents = Math.round(amtCents * (DEV_CUT_PERCENT / 100));
        const categoryLabel = isBoosterCharge
          ? meta.bundleTitle || `3D Booster Pack ($${(amtCents / 100).toFixed(2)})`
          : isBundleCharge
          ? meta.bundleTitle || `Collector / Starter Bundle ($${(amtCents / 100).toFixed(2)})`
          : amtCents === 999
          ? "Promo Annual / Starter Sub ($9.99 Yr 1)"
          : amtCents === 1999 || amtCents === 2000
          ? "Annual PLUS Sub ($19.99)"
          : amtCents === 199
          ? "Monthly PLUS Sub ($1.99)"
          : meta.bundleTitle || `Digital Store Item ($${(amtCents / 100).toFixed(2)})`;

        const alreadyPaidDevOnThisCharge =
          ch.transfer_data?.destination === DEV_STRIPE_CONNECT_ACCOUNT_ID ||
          transferredChargeIds.has(String(ch.id)) ||
          (ch.transfer_group && transferredGroupKeys.has(String(ch.transfer_group)));

        expectedDevCentsTotal += expectedDevCents;

        if (!alreadyPaidDevOnThisCharge) {
          missedCatchupCentsTotal += expectedDevCents;
          unpaidDevChargesToTransfer.push({
            chargeId: ch.id,
            devCents: expectedDevCents,
            label: `${categoryLabel} (${email || ch.id.slice(-6)})`,
          });
        }

        chargeAuditRows.push({
          id: ch.id,
          created: new Date((ch.created || 0) * 1000).toISOString(),
          amountDollars: (amtCents / 100).toFixed(2),
          expectedDevDollars: (expectedDevCents / 100).toFixed(2),
          categoryLabel,
          receiptEmail: email || "Customer",
          hadAutoTransfer: alreadyPaidDevOnThisCharge,
        });
      }

      const availableUsdCents =
        (balanceJson?.available || []).find((b: any) => b.currency === "usd")?.amount || 0;
      const pendingUsdCents =
        (balanceJson?.pending || []).find((b: any) => b.currency === "usd")?.amount || 0;

      let patchedSubsCount = 0;
      let transferredCentsNow = 0;
      const executedTransfersList: any[] = [];
      const transferErrors: any[] = [];

      if (type === "execute_dev_catchup") {
        for (const sub of unpatchedSubs) {
          const patchParams = new URLSearchParams();
          patchParams.append("transfer_data[destination]", DEV_STRIPE_CONNECT_ACCOUNT_ID);
          patchParams.append("transfer_data[amount_percent]", String(DEV_CUT_PERCENT));
          const patchRes = await fetch(
            `https://api.stripe.com/v1/subscriptions/${sub.id}`,
            {
              method: "POST",
              headers: stripeHeaders,
              body: patchParams.toString(),
            }
          );
          if (patchRes.ok) patchedSubsCount += 1;
        }

        for (const item of unpaidDevChargesToTransfer) {
          const tParams = new URLSearchParams();
          tParams.append("amount", String(item.devCents));
          tParams.append("currency", "usd");
          tParams.append("destination", DEV_STRIPE_CONNECT_ACCOUNT_ID);
          tParams.append("description", `Dev Allocation (7.5%): ${item.label}`);
          tParams.append("metadata[source_charge_id]", item.chargeId);

          const stParams = new URLSearchParams(tParams);
          stParams.append("source_transaction", item.chargeId);

          let tRes = await fetch("https://api.stripe.com/v1/transfers", {
            method: "POST",
            headers: stripeHeaders,
            body: stParams.toString(),
          });
          let tJson = await tRes.json();

          if (!tRes.ok) {
            tRes = await fetch("https://api.stripe.com/v1/transfers", {
              method: "POST",
              headers: stripeHeaders,
              body: tParams.toString(),
            });
            tJson = await tRes.json();
          }

          if (tRes.ok) {
            transferredCentsNow += item.devCents;
            executedTransfersList.push(tJson);
          } else {
            transferErrors.push(`${item.label}: ${tJson?.error?.message || "Pending settlement"}`);
          }
        }
      }

      const remainingOwedCents = Math.max(0, missedCatchupCentsTotal - transferredCentsNow);

      return new Response(
        JSON.stringify({
          success: true,
          devAccountId: DEV_STRIPE_CONNECT_ACCOUNT_ID,
          expectedDevDollars: (expectedDevCentsTotal / 100).toFixed(2),
          alreadyTransferredDollars: (
            (alreadyTransferredCents + transferredCentsNow) /
            100
          ).toFixed(2),
          owedCatchupCents: remainingOwedCents,
          owedCatchupDollars: (remainingOwedCents / 100).toFixed(2),
          availablePlatformBalanceDollars: (availableUsdCents / 100).toFixed(2),
          pendingPlatformBalanceDollars: (pendingUsdCents / 100).toFixed(2),
          activeSubsCount: appActiveSubs.length,
          unpatchedSubsCount: Math.max(0, unpatchedSubs.length - patchedSubsCount),
          patchedSubsCount,
          executedTransfer:
            executedTransfersList.length > 0
              ? { amount: transferredCentsNow, count: executedTransfersList.length }
              : null,
          transferErrorMsg: transferErrors.length > 0 ? transferErrors.join(" | ") : null,
          chargeAuditRows,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const effectiveUserId = userId || "guest_checkout";

    // =========================================================================
    // CHECK BUYER'S LIVE PLUS TIER IN SUPABASE (SERVER-VERIFIED 3-TIER PRICING)
    // =========================================================================
    let buyerIsActivePlus = false;
    let buyerBillingTier: "free" | "month" | "year" = "free";
    let buyerExistingStripeSubId = "";
    let userAlreadyPaidRefCommission = false;
    let userAlreadyUsedTrial = false;

    if (effectiveUserId && effectiveUserId !== "guest_checkout") {
      const { data: buyerProf } = await supabaseAdmin
        .from("profiles")
        .select(
          "is_premium, billing_interval, subscription_plan, premium_until, stripe_subscription_id, referral_commission_paid_at, has_used_referral_trial"
        )
        .eq("id", effectiveUserId)
        .maybeSingle();
      buyerIsActivePlus = Boolean(buyerProf?.is_premium);
      buyerExistingStripeSubId = String(buyerProf?.stripe_subscription_id || "").trim();
      userAlreadyPaidRefCommission = Boolean(buyerProf?.referral_commission_paid_at);
      userAlreadyUsedTrial = Boolean(buyerProf?.has_used_referral_trial);

      if (buyerIsActivePlus) {
        const bi = String(buyerProf?.billing_interval || "").trim().toLowerCase();
        const sp = String(buyerProf?.subscription_plan || "").trim().toLowerCase();
        if (bi === "year" || bi === "annual" || sp === "annual" || sp === "starter_bundle") {
          buyerBillingTier = "year";
        } else if (buyerProf?.premium_until) {
          const endMs = new Date(buyerProf.premium_until).getTime();
          buyerBillingTier =
            !isNaN(endMs) && endMs - Date.now() > 45 * 24 * 60 * 60 * 1000 ? "year" : "month";
        } else {
          buyerBillingTier = "month";
        }
      }
    }

    // =========================================================================
    // SERVER-SIDE AUTHORITATIVE PRICE, 3-TIER VIP DISCOUNT & SPLIT VERIFICATION
    // =========================================================================
    let verifiedStoreCents: number | null = null;
    let verifiedRegularCentsForSplitScale: number | null = null;
    let verifiedStoreSplits: any[] | null = null;
    let verifiedCommissionMode: string | null = null;
    let verifiedTitleOverride: string | null = null;
    let verifiedProductTypeOverride: string | null = null;
    let verifiedStarterFlag = false;
    let verifiedStarterEditionKey = "";
    let isPlusVipDiscountApplied = false;
    let isPlusCosmeticUpgradeOnly = false;

    if ((type === "themed_bundle" || type === "store_item") && bundleId) {
      const cleanId = String(bundleId).replace(/^pack_/i, "").trim();
      const [
        { data: dbStoreProd },
        { data: dbLegacyBundle },
        { data: dbBoosterPack },
      ] = await Promise.all([
        supabaseAdmin
          .from("in_app_store_products")
          .select("*")
          .eq("id", cleanId)
          .maybeSingle(),
        supabaseAdmin
          .from("themed_annual_bundles")
          .select("*")
          .eq("id", cleanId)
          .maybeSingle(),
        supabaseAdmin
          .from("trading_card_packs")
          .select("*")
          .eq("id", cleanId)
          .maybeSingle(),
      ]);

      if (productType === "booster_pack" || (!dbStoreProd && !dbLegacyBundle && dbBoosterPack)) {
        if (!dbBoosterPack) {
          throw new Error("This Booster Pack was not found.");
        }
        if (dbBoosterPack.is_active === false || dbBoosterPack.in_store === false) {
          throw new Error("This Booster Pack is currently vaulted and not available in the Store.");
        }

        const nowMs = Date.now();
        const startMs = dbBoosterPack.available_from
          ? new Date(dbBoosterPack.available_from).getTime()
          : null;
        const endMs = dbBoosterPack.available_until
          ? new Date(dbBoosterPack.available_until).getTime()
          : null;

        if (startMs && !isNaN(startMs) && nowMs < startMs) {
          throw new Error("This Booster Pack drop has not gone live yet.");
        }
        if (
          endMs &&
          !isNaN(endMs) &&
          nowMs >= endMs &&
          dbBoosterPack.expiry_action === "send_to_draft"
        ) {
          throw new Error("This limited-time Booster Pack drop has ended.");
        }

        const hasReverted = Boolean(
          endMs &&
            !isNaN(endMs) &&
            nowMs >= endMs &&
            dbBoosterPack.expiry_action === "revert_price"
        );
        const regularPackPrice = hasReverted
          ? Number(dbBoosterPack.normal_price_dollars || dbBoosterPack.price_dollars || 2.99)
          : Number(dbBoosterPack.price_dollars ?? 2.99);

        const configuredPlusPackPrice =
          dbBoosterPack.plus_price_dollars !== null &&
          dbBoosterPack.plus_price_dollars !== undefined &&
          Number(dbBoosterPack.plus_price_dollars) > 0
            ? Number(dbBoosterPack.plus_price_dollars)
            : 1.99;

        const effectivePackPrice =
          buyerIsActivePlus && configuredPlusPackPrice < regularPackPrice
            ? configuredPlusPackPrice
            : regularPackPrice;

        isPlusVipDiscountApplied =
          buyerIsActivePlus && effectivePackPrice < regularPackPrice;

        verifiedRegularCentsForSplitScale = Math.max(99, Math.round(regularPackPrice * 100));
        verifiedStoreCents = Math.max(99, Math.round(effectivePackPrice * 100));

        if (Array.isArray(dbBoosterPack.creator_splits) && dbBoosterPack.creator_splits.length > 0) {
          verifiedStoreSplits = dbBoosterPack.creator_splits;
        }
        verifiedCommissionMode = dbBoosterPack.commission_mode || "flat";
        verifiedTitleOverride = isPlusVipDiscountApplied
          ? `${dbBoosterPack.title || "Saturday AM 3D Booster Pack"} (PLUS VIP Discount)`
          : dbBoosterPack.title || "Saturday AM 3D Booster Pack";
        verifiedProductTypeOverride = "booster_pack";
      } else if (dbStoreProd) {
        const nowMs = Date.now();
        const endMs = dbStoreProd.available_until
          ? new Date(dbStoreProd.available_until).getTime()
          : null;
        const hasReverted = Boolean(
          endMs &&
            !isNaN(endMs) &&
            nowMs >= endMs &&
            dbStoreProd.expiry_action === "revert_price"
        );
        const regularProdPrice = hasReverted
          ? Number(dbStoreProd.normal_price_dollars || dbStoreProd.listed_price_dollars || 24.99)
          : Number(dbStoreProd.listed_price_dollars || 24.99);

        const isBundle = dbStoreProd.product_type === "bundle";
        const isBundleWithSub = isBundle && dbStoreProd.include_1yr_sub !== false;

        verifiedStarterFlag = Boolean(dbStoreProd.is_starter_bundle);
        verifiedStarterEditionKey = verifiedStarterFlag
          ? String(dbStoreProd.starter_edition_key || "starter_v1").trim().toLowerCase()
          : "";

        let configuredAnnualPrice: number | null = null;
        if (
          dbStoreProd.plus_price_dollars !== null &&
          dbStoreProd.plus_price_dollars !== undefined &&
          Number(dbStoreProd.plus_price_dollars) > 0
        ) {
          configuredAnnualPrice = Number(dbStoreProd.plus_price_dollars);
        } else if (isBundleWithSub) {
          configuredAnnualPrice =
            dbStoreProd.is_flagship_bundle || regularProdPrice >= 30 ? 14.99 : 9.99;
        }

        let configuredMonthlyPrice: number | null = configuredAnnualPrice;
        if (isBundle) {
          if (
            dbStoreProd.monthly_plus_price_dollars !== null &&
            dbStoreProd.monthly_plus_price_dollars !== undefined &&
            Number(dbStoreProd.monthly_plus_price_dollars) > 0
          ) {
            configuredMonthlyPrice = Number(dbStoreProd.monthly_plus_price_dollars);
          } else {
            configuredMonthlyPrice =
              dbStoreProd.is_flagship_bundle || regularProdPrice >= 30 ? 22.99 : 15.99;
          }
        }

        const tierVipPrice =
          buyerBillingTier === "year" ? configuredAnnualPrice : configuredMonthlyPrice;

        const effectiveProdPrice =
          buyerIsActivePlus && tierVipPrice !== null && tierVipPrice < regularProdPrice
            ? tierVipPrice
            : regularProdPrice;

        isPlusVipDiscountApplied = buyerIsActivePlus && effectiveProdPrice < regularProdPrice;
        isPlusCosmeticUpgradeOnly = Boolean(isPlusVipDiscountApplied && isBundleWithSub);

        verifiedRegularCentsForSplitScale = Math.max(99, Math.round(regularProdPrice * 100));
        verifiedStoreCents = Math.max(99, Math.round(effectiveProdPrice * 100));

        if (Array.isArray(dbStoreProd.creator_splits) && dbStoreProd.creator_splits.length > 0) {
          verifiedStoreSplits = dbStoreProd.creator_splits;
        }
        verifiedCommissionMode = dbStoreProd.commission_mode || "flat";
        verifiedTitleOverride = isPlusCosmeticUpgradeOnly
          ? `${dbStoreProd.title} (${
              buyerBillingTier === "year" ? "Annual VIP" : "Monthly PLUS"
            } Cosmetics Upgrade)`
          : isPlusVipDiscountApplied
          ? `${dbStoreProd.title} (PLUS VIP Discount)`
          : dbStoreProd.title || null;
      } else if (dbLegacyBundle) {
        const regularLegPrice = Number(dbLegacyBundle.price_dollars || 24.99);
        const configuredAnnualLeg =
          dbLegacyBundle.plus_price_dollars !== null &&
          dbLegacyBundle.plus_price_dollars !== undefined &&
          Number(dbLegacyBundle.plus_price_dollars) > 0
            ? Number(dbLegacyBundle.plus_price_dollars)
            : dbLegacyBundle.is_flagship_bundle || regularLegPrice >= 30
            ? 14.99
            : 9.99;
        const configuredMonthlyLeg =
          dbLegacyBundle.monthly_plus_price_dollars !== null &&
          dbLegacyBundle.monthly_plus_price_dollars !== undefined &&
          Number(dbLegacyBundle.monthly_plus_price_dollars) > 0
            ? Number(dbLegacyBundle.monthly_plus_price_dollars)
            : dbLegacyBundle.is_flagship_bundle || regularLegPrice >= 30
            ? 22.99
            : 15.99;
        const tierVipLeg =
          buyerBillingTier === "year" ? configuredAnnualLeg : configuredMonthlyLeg;

        const effectiveLegPrice =
          buyerIsActivePlus && tierVipLeg < regularLegPrice ? tierVipLeg : regularLegPrice;

        isPlusVipDiscountApplied = buyerIsActivePlus && effectiveLegPrice < regularLegPrice;
        isPlusCosmeticUpgradeOnly = isPlusVipDiscountApplied;

        verifiedRegularCentsForSplitScale = Math.max(99, Math.round(regularLegPrice * 100));
        verifiedStoreCents = Math.max(99, Math.round(effectiveLegPrice * 100));
        verifiedTitleOverride = isPlusCosmeticUpgradeOnly
          ? `${dbLegacyBundle.title} (PLUS VIP Cosmetics Upgrade)`
          : dbLegacyBundle.title || null;
      }
    }
    const safeReturnUrl = returnUrl || "https://www.mangahype.com";

    let dbCreatorStripeId = "";
    if (creatorName) {
      const { data: scMatch } = await supabaseAdmin
        .from("series_creators")
        .select("stripe_account_id")
        .ilike("name", String(creatorName).trim())
        .limit(1)
        .maybeSingle();
      if (scMatch?.stripe_account_id) {
        dbCreatorStripeId = String(scMatch.stripe_account_id).trim();
      }
    }
    const resolvedConnectId = resolveStripeAccount(
      creatorName,
      stripeAccountId || dbCreatorStripeId
    );

    let referralConfig: any = {
      mode: "flat",
      creator_flat_dollars: 5.0,
      influencer_flat_dollars: 2.0,
      creator_percent: 25.0,
      influencer_percent: 10.0,
      partner_overrides: {},
    };
    let subPromoCfg: any = {
      starter_regular_price_dollars: 24.99,
      annual_base_price_dollars: 19.99,
      monthly_base_price_dollars: 1.99,
      starter_hype_box_id: "",
      starter_title: "Official AM+ Starter Bundle",
      promo_enabled: false,
      promo_target: "starter_bundle",
      promo_code: "",
      promo_price_dollars: 9.99,
      promo_expires_at: null,
      auto_apply_at_checkout: true,
    };

    if (type === "subscription") {
      const { data: appSet } = await supabaseAdmin
        .from("app_settings")
        .select("referral_bounty_config, subscription_promo_config")
        .eq("id", 1)
        .maybeSingle();

      if (appSet?.referral_bounty_config) {
        referralConfig = { ...referralConfig, ...appSet.referral_bounty_config };
      }
      if (appSet?.subscription_promo_config) {
        subPromoCfg = { ...subPromoCfg, ...appSet.subscription_promo_config };
      }
    }

    let couponDebug = "none";
    let couponId = "";

    const cleanReferralCode = String(referralCode || "").trim().toUpperCase();
    const hasReferral = Boolean(cleanReferralCode) && !userAlreadyPaidRefCommission;
    const normalizedPlan = String(plan || billingCycle || "monthly").toLowerCase();
    const isStarterBundlePlan = normalizedPlan === "starter_bundle" || normalizedPlan === "starter";
    const isYearly =
      isStarterBundlePlan ||
      hasReferral ||
      normalizedPlan === "yearly" ||
      normalizedPlan === "annual";
    const effectivePlan = isStarterBundlePlan
      ? "starter_bundle"
      : isYearly
      ? "annual"
      : "monthly";

    const promoExpiryMs = subPromoCfg.promo_expires_at
      ? new Date(subPromoCfg.promo_expires_at).getTime()
      : null;
    const isWithinPromoWindow =
      Boolean(subPromoCfg.promo_enabled) &&
      (!promoExpiryMs || isNaN(promoExpiryMs) || Date.now() <= promoExpiryMs);

    const cfgPromoCode = String(subPromoCfg.promo_code || "").trim().toUpperCase();
    const passedPromoCode = String(appliedPromoCode || "").trim().toUpperCase();
    const promoAppliesByCodeOrAuto =
      Boolean(subPromoCfg.auto_apply_at_checkout) ||
      (cfgPromoCode && passedPromoCode === cfgPromoCode);

    const targetSetting = String(subPromoCfg.promo_target || "starter_bundle").toLowerCase();
    const planMatchesPromoTarget =
      (isStarterBundlePlan && (targetSetting === "starter_bundle" || targetSetting === "both")) ||
      (!isStarterBundlePlan && isYearly && (targetSetting === "annual" || targetSetting === "both"));

    const dynamicPromoActive =
      type === "subscription" &&
      isWithinPromoWindow &&
      promoAppliesByCodeOrAuto &&
      planMatchesPromoTarget;

    const rawCfgAnnual = Number(subPromoCfg.annual_base_price_dollars ?? 19.99);
    const baseAnnualCents =
      !Number.isFinite(rawCfgAnnual) || rawCfgAnnual <= 0 || rawCfgAnnual === 20
        ? 1999
        : Math.round(rawCfgAnnual * 100);
    const baseAnnualDollarsLabel = (baseAnnualCents / 100).toFixed(2);
    const baseMonthlyCents = Math.max(
      99,
      Math.round(Number(subPromoCfg.monthly_base_price_dollars ?? 1.99) * 100)
    );
    const starterRegularCents = Math.max(
      baseAnnualCents,
      Math.round(Number(subPromoCfg.starter_regular_price_dollars || 24.99) * 100)
    );
    const promoTargetCents = Math.max(
      100,
      Math.round(Number(subPromoCfg.promo_price_dollars || 9.99) * 100)
    );

    let starterAddonOneTimeCents = 0;
    let year1CouponDiscountCents = 0;
    let effectiveYear1TotalCents = isYearly ? baseAnnualCents : baseMonthlyCents;

    if (type === "subscription" && isYearly) {
      if (isStarterBundlePlan) {
        const desiredYr1 = dynamicPromoActive ? promoTargetCents : starterRegularCents;
        effectiveYear1TotalCents = desiredYr1;
        if (desiredYr1 > baseAnnualCents) {
          starterAddonOneTimeCents = desiredYr1 - baseAnnualCents;
        } else if (desiredYr1 < baseAnnualCents) {
          year1CouponDiscountCents = baseAnnualCents - desiredYr1;
        }
      } else {
        const desiredYr1 = dynamicPromoActive ? promoTargetCents : baseAnnualCents;
        effectiveYear1TotalCents = desiredYr1;
        if (desiredYr1 < baseAnnualCents) {
          year1CouponDiscountCents = baseAnnualCents - desiredYr1;
        }
      }
    }

    if (year1CouponDiscountCents > 0) {
      const label = `${cfgPromoCode || "PROMO"} ($${(effectiveYear1TotalCents / 100).toFixed(
        2
      )} Yr 1, then $${baseAnnualDollarsLabel}/yr)`;
      const created = await ensureDynamicYear1Coupon(
        rawKey,
        cfgPromoCode || "promo",
        year1CouponDiscountCents,
        label
      );
      couponId = created.couponId;
      couponDebug = created.debug;
    }

    const shouldApply3DayTrial =
      type === "subscription" &&
      isYearly &&
      hasReferral &&
      !userAlreadyUsedTrial &&
      !Boolean(skipTrial);

    const resolvedStarterBoxId = String(
      starterHypeBoxId || subPromoCfg.starter_hype_box_id || ""
    ).trim();

    const buildParams = async (includeConnectTransfer: boolean, attachCoupon: boolean) => {
      const params = new URLSearchParams();

      // 1. DIRECT CREATOR TIP / DONATION
      if (type === "donation") {
        const validAmounts = [5, 10, 15, 20];
        const baseTipDollars = Number(amountDollars);
        if (!validAmounts.includes(baseTipDollars)) {
          throw new Error("Invalid donation amount. Please select $5, $10, $15, or $20.");
        }

        const baseTipCents = Math.round(baseTipDollars * 100);
        const fanCoversFee = Boolean(coverStripeFee);
        const grossChargedCents = fanCoversFee
          ? computeGrossedUpTipCents(baseTipCents)
          : baseTipCents;
        const estimatedStripeFeeCents = fanCoversFee
          ? grossChargedCents - baseTipCents
          : computeStripeFeeCents(baseTipCents);
        const creatorNetCents = fanCoversFee
          ? baseTipCents
          : Math.max(0, baseTipCents - estimatedStripeFeeCents);

        const cleanCreatorName = (creatorName || "Saturday AM Creator").trim();
        const cleanFanmail = String(fanmail || "").slice(0, 250);
        const useConnect = includeConnectTransfer && resolvedConnectId.startsWith("acct_");
        const payoutRouting = useConnect ? "creator_connect" : "saturday_am_default";

        params.append("mode", "payment");
        params.append("payment_method_types[0]", "card");
        if (userEmail) params.append("customer_email", userEmail);
        params.append("client_reference_id", effectiveUserId);

        params.append("line_items[0][quantity]", "1");
        params.append("line_items[0][price_data][currency]", "usd");
        params.append("line_items[0][price_data][unit_amount]", String(grossChargedCents));
        params.append(
          "line_items[0][price_data][product_data][name]",
          fanCoversFee
            ? `Support ${cleanCreatorName} ($${baseTipDollars.toFixed(2)} Tip + Processing Fee)`
            : `Support ${cleanCreatorName} ($${baseTipDollars.toFixed(2)} Creator Tip)`
        );
        params.append(
          "line_items[0][price_data][product_data][description]",
          cleanFanmail
            ? `Fanmail: "${cleanFanmail}"`
            : `Direct creator support for ${cleanCreatorName} on Saturday AM.`
        );

        const metaEntries: Record<string, string> = {
          type: "donation",
          userId: effectiveUserId,
          creatorName: cleanCreatorName,
          baseTipDollars: baseTipDollars.toFixed(2),
          grossChargedDollars: (grossChargedCents / 100).toFixed(2),
          creatorNetDollars: (creatorNetCents / 100).toFixed(2),
          stripeFeeDollars: (estimatedStripeFeeCents / 100).toFixed(2),
          coverStripeFee: fanCoversFee ? "true" : "false",
          amountDollars: (creatorNetCents / 100).toFixed(2),
          fanmail: cleanFanmail,
          seriesSlug: seriesSlug || "",
          stripeAccountId: useConnect ? resolvedConnectId : "",
          payoutRouting,
        };

        for (const [k, v] of Object.entries(metaEntries)) {
          params.append(`metadata[${k}]`, v);
          params.append(`payment_intent_data[metadata][${k}]`, v);
        }

        if (useConnect && creatorNetCents > 0) {
          params.append("payment_intent_data[transfer_data][destination]", resolvedConnectId);
          params.append("payment_intent_data[transfer_data][amount]", String(creatorNetCents));
        }

        const separator = safeReturnUrl.includes("?") ? "&" : "?";
        params.append(
          "success_url",
          `${safeReturnUrl}${separator}donation_status=success&creator=${encodeURIComponent(
            cleanCreatorName
          )}&amount=${baseTipDollars}`
        );
        params.append("cancel_url", `${safeReturnUrl}${separator}donation_status=cancelled`);

        // 2. MULTI-CREATOR STORE BUNDLES, DIGITAL ITEMS & BOOSTER PACKS
      } else if (type === "themed_bundle" || type === "store_item") {
        const effectiveProdType = String(
          verifiedProductTypeOverride ||
            productType ||
            (type === "themed_bundle" ? "bundle" : "store_item")
        );
        const isBoosterPack = effectiveProdType === "booster_pack";
        const isBundle = type === "themed_bundle" || effectiveProdType === "bundle";

        const rawCents =
          verifiedStoreCents ??
          (Number(amountCents) ||
            Math.round(Number(amountDollars || (isBoosterPack ? 2.99 : 24.99)) * 100));
        const unitAmountCents = Math.max(99, rawCents);
        const effectiveCreatorSplits = verifiedStoreSplits ?? creatorSplits;
        const effectiveCommMode = verifiedCommissionMode ?? commissionMode;
        const grossDollarsNum = unitAmountCents / 100;
        const grossDollars = grossDollarsNum.toFixed(2);

        const flatSplitPriceRatio =
          isPlusVipDiscountApplied &&
          verifiedRegularCentsForSplitScale &&
          verifiedRegularCentsForSplitScale > unitAmountCents
            ? unitAmountCents / verifiedRegularCentsForSplitScale
            : 1;

        const devTransferCents = Math.round(unitAmountCents * (DEV_CUT_PERCENT / 100));
        const devShareDollars = (devTransferCents / 100).toFixed(2);

        const maxCreatorPoolCents = Math.floor(
          unitAmountCents * (MAX_CREATOR_POOL_PERCENT / 100)
        );

        let normalizedSplits: { name: string; cents: number; percent: number }[] = [];

        if (Array.isArray(effectiveCreatorSplits) && effectiveCreatorSplits.length > 0) {
          const validRows = effectiveCreatorSplits.filter(
            (r: any) => r && String(r.creator_name || r.name || "").trim()
          );
          if (validRows.length > 0) {
            if (effectiveCommMode === "percent") {
              const rawTotalPct = validRows.reduce(
                (s: number, r: any) => s + Math.max(0, Number(r.percent || 0)),
                0
              );
              const scale =
                rawTotalPct > MAX_CREATOR_POOL_PERCENT && rawTotalPct > 0
                  ? MAX_CREATOR_POOL_PERCENT / rawTotalPct
                  : 1;
              normalizedSplits = validRows.map((r: any) => {
                const effPct = Math.max(0, Number(r.percent || 0)) * scale;
                return {
                  name: String(r.creator_name || r.name).trim(),
                  percent: Number(effPct.toFixed(2)),
                  cents: Math.round(unitAmountCents * (effPct / 100)),
                };
              });
            } else {
              const scaledFlatRows = validRows.map((r: any) => {
                const baseCents = Math.max(
                  0,
                  Math.round(Number(r.dollars ?? r.amount_dollars ?? 0) * 100)
                );
                return {
                  ...r,
                  scaledCents: Math.round(baseCents * flatSplitPriceRatio),
                };
              });
              const rawTotalCents = scaledFlatRows.reduce(
                (s: number, r: any) => s + r.scaledCents,
                0
              );
              const scale =
                rawTotalCents > maxCreatorPoolCents && rawTotalCents > 0
                  ? maxCreatorPoolCents / rawTotalCents
                  : 1;
              normalizedSplits = scaledFlatRows.map((r: any) => {
                const effCents = Math.round(r.scaledCents * scale);
                return {
                  name: String(r.creator_name || r.name).trim(),
                  cents: effCents,
                  percent: Number(((effCents / unitAmountCents) * 100).toFixed(2)),
                };
              });
            }
          }
        } else {
          const cleanCreatorList: string[] = Array.isArray(creatorNames)
            ? creatorNames.map((c: any) => String(c || "").trim()).filter(Boolean)
            : creatorName
            ? [String(creatorName).trim()]
            : [];

          if (cleanCreatorList.length > 0) {
            const requestedPoolCents =
              effectiveCommMode === "percent" && Number(commissionPercent) > 0
                ? Math.round(
                    unitAmountCents *
                      (Math.min(MAX_CREATOR_POOL_PERCENT, Number(commissionPercent)) / 100)
                  )
                : Math.min(
                    maxCreatorPoolCents,
                    Math.max(
                      0,
                      Math.round(
                        Number(creatorBountyDollars || 0) * 100 * flatSplitPriceRatio
                      )
                    )
                  );

            if (requestedPoolCents > 0) {
              if (splitEvenly !== false) {
                const perCreator = Math.floor(requestedPoolCents / cleanCreatorList.length);
                normalizedSplits = cleanCreatorList.map((cName, idx) => {
                  const cents =
                    idx === 0
                      ? requestedPoolCents - perCreator * (cleanCreatorList.length - 1)
                      : perCreator;
                  return {
                    name: cName,
                    cents,
                    percent: Number(((cents / unitAmountCents) * 100).toFixed(2)),
                  };
                });
              } else {
                normalizedSplits = [
                  {
                    name: cleanCreatorList[0],
                    cents: requestedPoolCents,
                    percent: Number(((requestedPoolCents / unitAmountCents) * 100).toFixed(2)),
                  },
                ];
              }
            }
          }
        }

        const totalCreatorBountyCents = normalizedSplits.reduce((s, r) => s + r.cents, 0);
        const totalCreatorBountyDollars = (totalCreatorBountyCents / 100).toFixed(2);
        const compactSplitsJson = JSON.stringify(normalizedSplits).slice(0, 490);

        const displayTitle = (
          verifiedTitleOverride ||
          bundleTitle ||
          (isBoosterPack
            ? "Saturday AM 3D Manga Booster Pack"
            : isBundle
            ? "Saturday AM+ Collector Bundle"
            : "Saturday AM Digital Store Unlock")
        ).trim();

        const cleanBundleId = String(bundleId || "").replace(/^pack_/i, "").trim();

        params.append("mode", "payment");
        params.append("payment_method_types[0]", "card");
        if (userEmail) params.append("customer_email", userEmail);
        params.append("client_reference_id", effectiveUserId);
        params.append("allow_promotion_codes", "true");

        params.append("line_items[0][quantity]", "1");
        params.append("line_items[0][price_data][currency]", "usd");
        params.append("line_items[0][price_data][unit_amount]", String(unitAmountCents));
        params.append("line_items[0][price_data][product_data][name]", displayTitle);
        params.append(
          "line_items[0][price_data][product_data][description]",
          isBoosterPack
            ? isPlusVipDiscountApplied
              ? `PLUS Member VIP Price ($${grossDollars}) • Instant 3D Foil Booster Pack Rip for your Hype Haven`
              : `Instant 3D Foil Booster Pack Rip for your Hype Haven Binder ($${grossDollars})`
            : isPlusCosmeticUpgradeOnly
            ? `PLUS Member VIP Perk ($${grossDollars}) • Unlocks all Exclusive Collector Card Skins, Avatars, Autographs & Vaulted Hypes (Cosmetics Only)`
            : isBundle
            ? `Includes 1-Year Saturday AM+ PLUS Pass & Exclusive Collector Cosmetics ($${grossDollars})`
            : `Instant permanent unlock for your Saturday AM Profile Loadout ($${grossDollars})`
        );

        const storeMeta: Record<string, string> = {
          type: isBundle ? "themed_bundle" : "store_item",
          productType: effectiveProdType,
          bundleId: cleanBundleId,
          bundleTitle: displayTitle,
          userId: effectiveUserId,
          amountDollars: grossDollars,
          isStarterBundle: verifiedStarterFlag ? "true" : "false",
          starterEditionKey: verifiedStarterEditionKey,
          buyerBillingTier,
          isPlusVipDiscount: isPlusVipDiscountApplied ? "true" : "false",
          isPlusCosmeticUpgrade: isPlusCosmeticUpgradeOnly ? "true" : "false",
          commissionMode: String(effectiveCommMode || "flat"),
          creatorBountyDollars: totalCreatorBountyDollars,
          creatorSplitsJson: compactSplitsJson,
          devRecipientEmail: DEV_RECIPIENT_EMAIL,
          devStripeAccountId: DEV_STRIPE_CONNECT_ACCOUNT_ID,
          devCutPercent: String(DEV_CUT_PERCENT),
          devShareDollars,
        };

        for (const [k, v] of Object.entries(storeMeta)) {
          params.append(`metadata[${k}]`, v);
          params.append(`payment_intent_data[metadata][${k}]`, v);
        }

        const successUrlWithSession = safeReturnUrl.includes("{CHECKOUT_SESSION_ID}")
          ? safeReturnUrl
          : `${safeReturnUrl}${
              safeReturnUrl.includes("?") ? "&" : "?"
            }session_id={CHECKOUT_SESSION_ID}${
              isPlusCosmeticUpgradeOnly ? "&plus_cosmetic_upgrade=1" : ""
            }`;

        const cancelUrl = safeReturnUrl.includes("?")
          ? `${safeReturnUrl.split("?")[0]}?view=shop`
          : safeReturnUrl;
        params.append("success_url", successUrlWithSession);
        params.append("cancel_url", cancelUrl);

        // 3. RECURRING SUBSCRIPTIONS (MONTHLY $1.99 | ANNUAL $19.99 | HYPE STARTER BUNDLE)
      } else {
        const recurringUnitCents = isYearly ? baseAnnualCents : baseMonthlyCents;
        const devShareDollars = (
          (effectiveYear1TotalCents / 100) *
          (DEV_CUT_PERCENT / 100)
        ).toFixed(2);
        const maxRefPoolCents = Math.floor(
          effectiveYear1TotalCents * (MAX_CREATOR_POOL_PERCENT / 100)
        );

        let grossRefCents = 0;
        if (hasReferral && isYearly) {
          const override = referralConfig?.partner_overrides?.[cleanReferralCode];
          const isInf = String(referralRole || override?.role || "").toLowerCase() === "influencer";

          if (referralGrossDollars !== undefined && Number(referralGrossDollars) >= 0) {
            grossRefCents = Math.round(Number(referralGrossDollars) * 100);
          } else if (override) {
            grossRefCents =
              override.mode === "percent"
                ? Math.round(effectiveYear1TotalCents * (Number(override.value || 0) / 100))
                : Math.round(Number(override.value || 5) * 100);
          } else if (referralConfig.mode === "percent") {
            const pct = isInf
              ? Number(referralConfig.influencer_percent ?? 10)
              : Number(referralConfig.creator_percent ?? 25);
            grossRefCents = Math.round(effectiveYear1TotalCents * (pct / 100));
          } else {
            const flat = isInf
              ? Number(referralConfig.influencer_flat_dollars ?? 2.0)
              : Number(referralConfig.creator_flat_dollars ?? 5.0);
            grossRefCents = Math.round(flat * 100);
          }
          grossRefCents = Math.min(maxRefPoolCents, Math.max(0, grossRefCents));
        }

        const partnerGrossCommissionDollars = (grossRefCents / 100).toFixed(2);

        params.append("mode", "subscription");
        params.append("payment_method_types[0]", "card");
        params.append("payment_method_collection", "always");
        if (userEmail) params.append("customer_email", userEmail);
        params.append("client_reference_id", effectiveUserId);

        if (shouldApply3DayTrial) {
          params.append("subscription_data[trial_period_days]", "3");
        }

        if (attachCoupon && couponId) {
          params.append("discounts[0][coupon]", couponId);
        } else {
          params.append("allow_promotion_codes", "true");
        }

        params.append("line_items[0][quantity]", "1");
        params.append("line_items[0][price_data][currency]", "usd");
        params.append(
          "line_items[0][price_data][product_data][name]",
          isStarterBundlePlan
            ? dynamicPromoActive
              ? `${subPromoCfg.starter_title || "Official AM+ Starter Bundle"} (${
                  cfgPromoCode || "PROMO"
                } • $${(effectiveYear1TotalCents / 100).toFixed(2)} Yr 1, then $${baseAnnualDollarsLabel}/yr)`
              : "Saturday AM+ Annual Membership (Official Starter Pass)"
            : isYearly
            ? dynamicPromoActive
              ? `Saturday AM+ Annual Membership (${cfgPromoCode || "PROMO"} • $${(
                  effectiveYear1TotalCents / 100
                ).toFixed(2)} Yr 1, then $${baseAnnualDollarsLabel}/yr)`
              : "Saturday AM+ Annual VIP Membership"
            : "Saturday AM+ Monthly PLUS Membership"
        );
        params.append(
          "line_items[0][price_data][product_data][description]",
          isStarterBundlePlan
            ? shouldApply3DayTrial
              ? `3-Day Free PLUS Trial ($0 today). Official AM+ Starter Bundle delivers automatically once Year-1 payment clears! Renews at $${baseAnnualDollarsLabel}/yr.`
              : `Includes 1-Year PLUS Pass + Official AM+ Starter Bundle (2 Hype Card Skins, 1 Booster Pack, 5 Avatars & +10 Vaulted Hypes). Renews at $${baseAnnualDollarsLabel}/yr.`
            : "Complete vault access, 12h early chapter drops, 3 weekly Super Hypes, VIP Store Discounts, and ad-free reading."
        );
        params.append("line_items[0][price_data][unit_amount]", String(recurringUnitCents));
        params.append(
          "line_items[0][price_data][recurring][interval]",
          isYearly ? "year" : "month"
        );

        if (isStarterBundlePlan && starterAddonOneTimeCents > 0) {
          params.append("line_items[1][quantity]", "1");
          params.append("line_items[1][price_data][currency]", "usd");
          params.append("line_items[1][price_data][unit_amount]", String(starterAddonOneTimeCents));
          params.append(
            "line_items[1][price_data][product_data][name]",
            "Official AM+ Starter Bundle (One-Time Upgrade)"
          );
          params.append(
            "line_items[1][price_data][product_data][description]",
            `2x Exclusive AM Hype Card Skins, 1x 4-Card Booster Pack, 5x Profile Avatars & +10 Vaulted Hypes (One-time add-on; membership renews at $${baseAnnualDollarsLabel}/yr).`
          );
        }

        if (includeConnectTransfer && DEV_STRIPE_CONNECT_ACCOUNT_ID.startsWith("acct_")) {
          params.append(
            "subscription_data[transfer_data][destination]",
            DEV_STRIPE_CONNECT_ACCOUNT_ID
          );
          params.append(
            "subscription_data[transfer_data][amount_percent]",
            String(DEV_CUT_PERCENT)
          );
        }

        const subMeta: Record<string, string> = {
          type: "subscription",
          userId: effectiveUserId,
          plan: effectivePlan,
          billingInterval: isYearly ? "year" : "month",
          replaceSubscriptionId:
            isYearly && buyerBillingTier === "month" && buyerExistingStripeSubId.startsWith("sub_")
              ? buyerExistingStripeSubId
              : "",
          includesStarterBundle: isStarterBundlePlan ? "true" : "false",
          starterHypeBoxId: isStarterBundlePlan ? resolvedStarterBoxId : "",
          promoCode: dynamicPromoActive ? cfgPromoCode : "",
          referralCode: hasReferral ? cleanReferralCode : "",
          referralRole: String(referralRole || ""),
          referralPartnerName: String(referralPartnerName || ""),
          partnerCommissionDollars: partnerGrossCommissionDollars,
          referralCommissionMode: String(referralConfig.mode || "flat"),
          referralOneTimeOnly: "true",
          creatorPaysStripeFee: "true",
          devRecipientEmail: DEV_RECIPIENT_EMAIL,
          devStripeAccountId: DEV_STRIPE_CONNECT_ACCOUNT_ID,
          devCutPercent: String(DEV_CUT_PERCENT),
          devShareDollars,
        };

        for (const [k, v] of Object.entries(subMeta)) {
          params.append(`metadata[${k}]`, v);
          params.append(`subscription_data[metadata][${k}]`, v);
        }

        const separator = safeReturnUrl.includes("?") ? "&" : "?";
        params.append(
          "success_url",
          `${safeReturnUrl}${separator}status=sub_success&plan=${effectivePlan}&trial=${
            shouldApply3DayTrial ? "1" : "0"
          }`
        );
        params.append("cancel_url", `${safeReturnUrl}${separator}status=sub_cancelled`);
      }

      return params;
    };

    const shouldUseConnect =
      type === "donation"
        ? resolvedConnectId.startsWith("acct_")
        : type === "themed_bundle" || type === "store_item"
        ? false
        : DEV_STRIPE_CONNECT_ACCOUNT_ID.startsWith("acct_");

    let attachCoupon = year1CouponDiscountCents > 0 && Boolean(couponId);
    const initialBody = (await buildParams(shouldUseConnect, attachCoupon)).toString();

    let stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${rawKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: initialBody,
    });

    let session = await stripeRes.json();

    if (!stripeRes.ok && attachCoupon) {
      attachCoupon = false;
      couponDebug = `${couponDebug};session_discount_rejected:${session?.error?.message || ""}`;
      const retryBody = (await buildParams(shouldUseConnect, false)).toString();
      stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${rawKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: retryBody,
      });
      session = await stripeRes.json();
    }

    if (!stripeRes.ok && shouldUseConnect) {
      const fallbackBody = (await buildParams(false, false)).toString();
      stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${rawKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: fallbackBody,
      });
      session = await stripeRes.json();
    }

    if (!stripeRes.ok) {
      throw new Error(session?.error?.message || "Stripe rejected checkout session creation.");
    }

    return new Response(
      JSON.stringify({
        url: session.url,
        couponDebug,
        discountAttached: attachCoupon,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err: any) {
    console.error("Stripe Checkout Error:", err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
// === END OF create-checkout-session ===