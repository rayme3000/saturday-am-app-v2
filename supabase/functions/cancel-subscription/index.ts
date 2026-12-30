// @ts-nocheck
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const k1 = (Deno.env.get("NEW LIVE KEY") ?? "").trim();
    const k2 = (Deno.env.get("STRIPE_SECRET_KEY") ?? "").trim();
    const stripeKey =
      [k1, k2].find((k) => k.startsWith("sk_") || k.startsWith("rk_")) ?? k1 ?? k2;

    if (!stripeKey) {
      throw new Error("Missing Stripe Secret Key.");
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization") ?? "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!jwt) {
      throw new Error("Authentication required to cancel subscription.");
    }
    const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(jwt);
    if (authErr || !authData?.user) {
      throw new Error("Invalid or expired login session. Please sign in again.");
    }
    const callerUser = authData.user;
    const adminEmails = new Set([
      "odunze.oguguo@yahoo.com",
      "saturday.editorial@gmail.com",
      "demetrene.billups@gmail.com",
      "publisher@saturday-am.com",
      "rayme3000@gmail.com",
    ]);
    const isCallerAdmin = adminEmails.has(
      String(callerUser.email || "").trim().toLowerCase()
    );

    const { userId, userEmail, immediate = false } = await req.json();
    const resolvedUserId = userId || callerUser.id;

    if (!isCallerAdmin && userId && userId !== callerUser.id) {
      throw new Error("Unauthorized: You can only cancel your own subscription.");
    }
    if (
      !isCallerAdmin &&
      userEmail &&
      String(userEmail).trim().toLowerCase() !==
        String(callerUser.email || "").trim().toLowerCase()
    ) {
      throw new Error("Unauthorized: Email mismatch.");
    }

    const stripeHeaders = {
      Authorization: `Bearer ${stripeKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    };

    const targetSubs = new Map<string, any>();
    let targetEmail = String(userEmail || callerUser.email || "")
      .trim()
      .toLowerCase();
    let existingPremiumUntil: string | null = null;

    if (resolvedUserId) {
      const { data: prof } = await supabaseAdmin
        .from("profiles")
        .select("email, stripe_customer_id, stripe_subscription_id, premium_until")
        .eq("id", resolvedUserId)
        .maybeSingle();

      if (prof?.email && !targetEmail) {
        targetEmail = String(prof.email).trim().toLowerCase();
      }
      if (prof?.premium_until) {
        existingPremiumUntil = prof.premium_until;
      }

      if (prof?.stripe_subscription_id) {
        const directRes = await fetch(
          `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(
            prof.stripe_subscription_id
          )}`,
          { headers: stripeHeaders }
        );
        if (directRes.ok) {
          const directSub = await directRes.json();
          if (["active", "trialing", "past_due"].includes(directSub?.status)) {
            targetSubs.set(directSub.id, directSub);
          }
        }
      }

      if (prof?.stripe_customer_id) {
        const subRes = await fetch(
          `https://api.stripe.com/v1/subscriptions?customer=${encodeURIComponent(
            prof.stripe_customer_id
          )}&status=all`,
          { headers: stripeHeaders }
        );
        const subJson = await subRes.json();
        (subJson?.data || []).forEach((s: any) => {
          if (["active", "trialing", "past_due"].includes(s.status)) {
            targetSubs.set(s.id, s);
          }
        });
      }
    }

    // Fallback: Lookup Stripe customers by email if subscription ID wasn't stored on profile
    if (targetSubs.size === 0 && targetEmail) {
      const custRes = await fetch(
        `https://api.stripe.com/v1/customers?email=${encodeURIComponent(
          targetEmail
        )}&limit=10`,
        { headers: stripeHeaders }
      );
      const custJson = await custRes.json();
      for (const cust of custJson?.data || []) {
        const subRes = await fetch(
          `https://api.stripe.com/v1/subscriptions?customer=${encodeURIComponent(
            cust.id
          )}&status=all`,
          { headers: stripeHeaders }
        );
        const subJson = await subRes.json();
        (subJson?.data || []).forEach((s: any) => {
          if (["active", "trialing", "past_due"].includes(s.status)) {
            targetSubs.set(s.id, s);
          }
        });
      }
    }

    const canceledIds: string[] = [];
    let latestPeriodEndUnix = 0;

    for (const [subId, subObj] of targetSubs.entries()) {
      const isTrial = subObj?.status === "trialing";
      if (immediate || isTrial) {
        // Free trial or explicit admin immediate cancel: cancel immediately so $0 is ever charged
        const delRes = await fetch(
          `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subId)}`,
          { method: "DELETE", headers: stripeHeaders }
        );
        if (delRes.ok) canceledIds.push(subId);
      } else {
        // Paid active cycle: turn off auto-renewal at period end so user keeps benefits they paid for
        const body = new URLSearchParams({ cancel_at_period_end: "true" });
        const updRes = await fetch(
          `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subId)}`,
          {
            method: "POST",
            headers: stripeHeaders,
            body: body.toString(),
          }
        );
        const updJson = await updRes.json();
        if (updRes.ok) {
          canceledIds.push(subId);
          const pEnd = Number(updJson?.current_period_end || subObj?.current_period_end || 0);
          if (pEnd > latestPeriodEndUnix) latestPeriodEndUnix = pEnd;
        }
      }
    }

    let accessEndsAtIso: string | null =
      latestPeriodEndUnix > 0
        ? new Date(latestPeriodEndUnix * 1000).toISOString()
        : existingPremiumUntil;

    if (resolvedUserId) {
      if (targetSubs.size > 0 && latestPeriodEndUnix === 0) {
        // Trial canceled immediately -> downgrade right away so $0 is billed
        await supabaseAdmin
          .from("profiles")
          .update({
            is_premium: false,
            subscription_status: "canceled",
            premium_until: new Date().toISOString(),
          })
          .eq("id", resolvedUserId);
        accessEndsAtIso = new Date().toISOString();
      } else {
        // Active paid plan or non-recurring prepaid bundle/code -> keep PLUS active until period end, mark auto-renew canceled
        const patch: Record<string, any> = {
          subscription_status: "canceled",
        };
        if (accessEndsAtIso) {
          patch.premium_until = accessEndsAtIso;
        }
        await supabaseAdmin.from("profiles").update(patch).eq("id", resolvedUserId);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        canceledSubscriptions: canceledIds,
        hadRecurringStripeSub: targetSubs.size > 0,
        accessEndsAt: accessEndsAtIso,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("Cancel Subscription Error:", err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});