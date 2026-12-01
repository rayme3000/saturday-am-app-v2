// @ts-nocheck
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DEFAULT_RECIPIENTS = [
  "rayme3000@gmail.com",
  "publisher@saturday-am.com",
];

const esc = (s: any): string =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const body = await req.json();
    const {
      testPingOnly,
      overrideResendKey,
      overrideRecipients,
      claimId,
      userId,
      username,
      contestMonthLabel,
      rank,
      prizeSummary,
      discountTierLabel,
      emailOnlyClaim,
      isTest,
      legalFullName,
      email,
      phone,
      addressLine1,
      addressLine2,
      city,
      stateProvince,
      postalCode,
      country,
      merchNotes,
      waiverAccepted,
    } = body;

    const nowIso = new Date().toISOString();

    if (!testPingOnly) {
      if (!claimId || !legalFullName || !email) {
        throw new Error("Please enter your full name and email address.");
      }
      if (!emailOnlyClaim && (!addressLine1 || !city || !postalCode || !country)) {
        throw new Error("Please complete all required shipping address fields.");
      }
      if (!waiverAccepted) {
        throw new Error("Please check the confirmation & release box before submitting.");
      }

      const { error: updateErr } = await supabaseAdmin
        .from("winner_prize_claims")
        .update({
          status: "submitted",
          legal_full_name: String(legalFullName).trim(),
          email: String(email).trim().toLowerCase(),
          phone: String(phone || "").trim() || null,
          address_line1: String(addressLine1 || (emailOnlyClaim ? "Digital Shop Code Claim (Email Only)" : "")).trim(),
          address_line2: String(addressLine2 || "").trim() || null,
          city: String(city || "").trim() || null,
          state_province: String(stateProvince || "").trim() || null,
          postal_code: String(postalCode || "").trim() || null,
          country: String(country || "").trim() || null,
          merch_notes: String(merchNotes || "").trim() || null,
          waiver_accepted: true,
          waiver_accepted_at: nowIso,
          submitted_at: nowIso,
        })
        .eq("id", claimId);

      if (updateErr) {
        throw new Error("Database update failed: " + updateErr.message);
      }
    }

    const { data: settings } = await supabaseAdmin
      .from("app_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    const cfgObj = settings?.leaderboard_prizes_config || {};
    const secretKey = (Deno.env.get("RESEND_API_KEY") ?? "").trim();
    const dbKey = String(overrideResendKey || settings?.resend_api_key || cfgObj?.resendApiKey || "").trim();
    const candidateKeys = Array.from(new Set([dbKey, secretKey].filter(Boolean)));

    const recipientsSet = new Set<string>();
    const customListRaw = String(overrideRecipients || cfgObj?.fulfillmentEmails || "");
    if (customListRaw.trim()) {
      customListRaw.split(/[,;\s]+/).forEach((em: string) => {
        const clean = em.trim().toLowerCase();
        if (clean.includes("@")) recipientsSet.add(clean);
      });
    } else {
      DEFAULT_RECIPIENTS.forEach(em => recipientsSet.add(em));
    }
    const recipients = Array.from(recipientsSet);

    const subject = testPingOnly
      ? "[TEST] Saturday AM Winner Fulfillment Email Connected!"
      : (isTest ? "[TEST DRY-RUN] " : "") +
        (emailOnlyClaim ? "Winner Shop Code Email Claim - #" : "Winner Physical & Shop Code Claim - #") +
        (rank || 1) + " " + (username || legalFullName) + " (" + (contestMonthLabel || "Monthly Contest") + ")";

    const htmlBody = testPingOnly
      ? "<div style=\"background:#09090b;color:#fff;padding:28px;font-family:sans-serif;border-radius:16px;border:2px solid #fe9a00;\"><h2 style=\"color:#fe9a00;margin-top:0;\">Winner Fulfillment Emails Connected!</h2><p>Every submitted Contest Winner Shipping &amp; Shop Code Claim will deliver straight to: <strong>" + esc(recipients.join(", ")) + "</strong>.</p></div>"
      : "<div style=\"background-color:#09090b;color:#ffffff;padding:32px 24px;font-family:sans-serif;max-width:620px;margin:0 auto;border-radius:16px;border:2px solid #fe9a00;\">" +
        "<div style=\"display:inline-block;background-color:#fe9a00;color:#000000;font-weight:900;font-size:10px;text-transform:uppercase;letter-spacing:2px;padding:5px 12px;border-radius:999px;margin-bottom:12px;\">" +
        (isTest ? "SANDBOX TEST SUBMISSION" : "OFFICIAL CONTEST WINNER CLAIM") + " • RANK #" + esc(rank || 1) +
        "</div>" +
        "<h2 style=\"color:#ffffff;font-style:italic;text-transform:uppercase;margin:0 0 6px 0;font-size:22px;\">" +
        esc(contestMonthLabel || "Monthly Contest") + " Winner Fulfillment</h2>" +
        "<p style=\"color:#a1a1aa;font-size:12px;margin-top:0;\">Submitted by <strong>@" + esc(username || "Winner") + "</strong> (User ID: " + esc(userId || "N/A") + ")</p>" +
        "<div style=\"background-color:#18181b;border:1px solid #fe9a00;border-radius:12px;padding:16px;margin:18px 0;font-size:13px;line-height:1.8;\">" +
        "<div style=\"color:#fe9a00;font-weight:800;text-transform:uppercase;font-size:11px;letter-spacing:1px;margin-bottom:6px;\">Prizes &amp; Shop Code To Fulfill Manually</div>" +
        "<div><strong>Prize Package:</strong> " + esc(prizeSummary) + "</div>" +
        (discountTierLabel ? "<div><strong>Manual Shop Code to Email Winner:</strong> <span style=\"color:#fe9a00;font-weight:900;\">" + esc(discountTierLabel) + "</span></div>" : "") +
        (merchNotes ? "<div><strong>Winner Size / Notes:</strong> " + esc(merchNotes) + "</div>" : "") +
        "</div>" +
        "<div style=\"background-color:#18181b;border:1px solid #3f3f46;border-radius:12px;padding:16px;margin:18px 0;font-size:13px;line-height:1.8;\">" +
        "<div style=\"color:#fe9a00;font-weight:800;text-transform:uppercase;font-size:11px;letter-spacing:1px;margin-bottom:6px;\">Winner Contact" + (emailOnlyClaim ? "" : " &amp; Verified Shipping Address") + "</div>" +
        "<div><strong>Legal Full Name:</strong> " + esc(legalFullName) + "</div>" +
        "<div><strong>Send Shop Code To Email:</strong> <a href=\"mailto:" + esc(email) + "\" style=\"color:#fe9a00;font-weight:800;\">" + esc(email) + "</a></div>" +
        (phone ? "<div><strong>Phone:</strong> " + esc(phone) + "</div>" : "") +
        (!emailOnlyClaim ? "<div style=\"margin-top:8px;padding-top:8px;border-top:1px solid #27272a;\"><strong>Mailing Address:</strong><br/>" +
          esc(legalFullName) + "<br/>" +
          esc(addressLine1) + "<br/>" +
          (addressLine2 ? esc(addressLine2) + "<br/>" : "") +
          esc(city) + ", " + esc(stateProvince) + " " + esc(postalCode) + "<br/>" +
          esc(country) + "</div>" : "") +
        "</div>" +
        "<div style=\"background-color:#052e16;border:1px solid #10b981;border-radius:12px;padding:14px;font-size:12px;color:#d1fae5;line-height:1.6;\">" +
        "<strong>Terms &amp; Release Signed</strong> • Accepted UTC: <strong>" + esc(nowIso) + "</strong>" +
        "</div></div>";

    const deliveredTo: string[] = [];
    const deliveryErrors: string[] = [];
    const senderCandidates = [
      "Saturday AM Manga Hype <support@mangahype.com>",
      "Saturday AM <noreply@saturday-am.com>",
      "Saturday AM Fulfillment <onboarding@resend.dev>",
    ];

    if (candidateKeys.length > 0) {
      for (const recipient of recipients) {
        let sentThisRecipient = false;
        let lastErrText = "";
        for (const apiKey of candidateKeys) {
          if (sentThisRecipient) break;
          for (const sender of senderCandidates) {
            const r = await fetch("https://api.resend.com/emails", {
              method: "POST",
              headers: {
                "Authorization": "Bearer " + apiKey,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                from: sender,
                to: [recipient],
                ...(email ? { reply_to: String(email).trim() } : {}),
                subject,
                html: htmlBody,
              }),
            });
            if (r.ok) {
              sentThisRecipient = true;
              deliveredTo.push(recipient);
              break;
            } else {
              lastErrText = await r.text().catch(() => String(r.status));
            }
          }
        }
        if (!sentThisRecipient && lastErrText) {
          deliveryErrors.push(recipient + ": " + lastErrText);
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        hasResendKey: candidateKeys.length > 0,
        emailSent: deliveredTo.length > 0,
        deliveredTo,
        recipients,
        deliveryErrors,
        submittedAt: nowIso,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("Winner Claim Error:", err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});