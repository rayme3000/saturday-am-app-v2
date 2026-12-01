// @ts-nocheck
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPPORT_RECIPIENTS = [
  "publisher@saturday-am.com",
  "rayme3000@gmail.com",
];

const escapeHtml = (str: string): string =>
  String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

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
    const category = String(body.category || "General Feedback").trim().slice(0, 80);
    const name = String(body.name || "").trim().slice(0, 120);
    const username = String(body.username || "").trim().slice(0, 120);
    const email = String(body.email || "").trim().toLowerCase().slice(0, 180);
    const userId = body.userId ? String(body.userId).trim() : null;
    const userTier = String(body.userTier || "visitor").trim().slice(0, 40);
    const subject = String(body.subject || "App Support Request").trim().slice(0, 200);
    const message = String(body.message || "").trim().slice(0, 5000);
    const pageUrl = String(body.pageUrl || "").trim().slice(0, 500);
    const userAgent = String(body.userAgent || "").trim().slice(0, 500);
    const screenshotUrls: string[] = Array.isArray(body.screenshotUrls)
      ? body.screenshotUrls
          .map((u: any) => String(u || "").trim())
          .filter((u: string) => /^https?:\/\//i.test(u))
          .slice(0, 3)
      : [];

    if (!email || !email.includes("@")) {
      throw new Error("Please enter a valid email address so we can reply to you.");
    }
    if (!message) {
      throw new Error("Please include details in your message.");
    }

    // 1. Save ticket in Postgres backup table
    const { data: insertedTicket, error: dbErr } = await supabaseAdmin
      .from("support_tickets")
      .insert([
        {
          user_id: userId && /^[0-9a-f-]{36}$/i.test(userId) ? userId : null,
          username: username || null,
          name: name || username || "Reader",
          email,
          user_tier: userTier,
          category,
          subject,
          message,
          screenshot_urls: screenshotUrls,
          page_url: pageUrl || null,
          user_agent: userAgent || null,
          status: "open",
        },
      ])
      .select("id, created_at")
      .maybeSingle();

    if (dbErr) {
      console.error("support_tickets insert warning:", dbErr.message);
    }

    // 2. Fetch Resend API Key
    const { data: settings } = await supabaseAdmin
      .from("app_settings")
      .select("resend_api_key")
      .eq("id", 1)
      .maybeSingle();

    const resendKey = (
      Deno.env.get("RESEND_API_KEY") ??
      settings?.resend_api_key ?? settings?.leaderboard_prizes_config?.resendApiKey ??
      ""
    ).trim();

    let emailDispatched = false;
    if (resendKey) {
      const ticketIdShort = insertedTicket?.id
        ? String(insertedTicket.id).slice(0, 8).toUpperCase()
        : String(Date.now()).slice(-6);

      const screenshotsHtml =
        screenshotUrls.length > 0
          ? `
            <div style="margin-top:20px;border-top:1px solid #27272a;padding-top:16px;">
              <div style="color:#fe9a00;font-weight:800;text-transform:uppercase;font-size:11px;letter-spacing:1px;margin-bottom:10px;">
                Attached Screenshots (${screenshotUrls.length})
              </div>
              ${screenshotUrls
                .map(
                  (url, i) => `
                  <div style="margin-bottom:14px;background:#18181b;padding:12px;border-radius:10px;border:1px solid #3f3f46;">
                    <div style="margin-bottom:8px;font-size:12px;">
                      <a href="${escapeHtml(url)}" target="_blank" style="color:#fe9a00;font-weight:700;text-decoration:underline;">
                        Open Screenshot #${i + 1} (Full Resolution)
                      </a>
                    </div>
                    <a href="${escapeHtml(url)}" target="_blank">
                      <img src="${escapeHtml(url)}" alt="Screenshot ${i + 1}" style="max-width:100%;max-height:360px;border-radius:8px;border:1px solid #27272a;display:block;" />
                    </a>
                  </div>
                `
                )
                .join("")}
            </div>
          `
          : "";

      const htmlBody = `
        <div style="background-color:#09090b;color:#ffffff;padding:32px 24px;font-family:sans-serif;max-width:620px;margin:0 auto;border-radius:16px;border:1px solid #27272a;">
          <div style="display:inline-block;background-color:#fe9a00;color:#000000;font-weight:900;font-size:10px;text-transform:uppercase;letter-spacing:2px;padding:5px 12px;border-radius:999px;margin-bottom:12px;">
            Ticket #${ticketIdShort} • ${escapeHtml(category)}
          </div>
          <h2 style="color:#ffffff;font-style:italic;text-transform:uppercase;margin:0 0 6px 0;font-size:22px;">
            ${escapeHtml(subject)}
          </h2>
          <p style="color:#a1a1aa;font-size:12px;margin-top:0;">
            Hit <strong>Reply</strong> in your email client to respond directly to ${escapeHtml(email)}.
          </p>

          <div style="background-color:#18181b;border:1px solid #3f3f46;border-radius:12px;padding:16px;margin:18px 0;font-size:13px;line-height:1.8;">
            <div><strong>From:</strong> ${escapeHtml(name || username || "Reader")} ${username ? `(@${escapeHtml(username)})` : ""}</div>
            <div><strong>Email:</strong> <a href="mailto:${escapeHtml(email)}" style="color:#fe9a00;">${escapeHtml(email)}</a></div>
            <div><strong>Account Tier:</strong> ${escapeHtml(userTier.toUpperCase())} ${userId ? `(ID: ${escapeHtml(userId)})` : ""}</div>
            ${pageUrl ? `<div><strong>Submitted From:</strong> ${escapeHtml(pageUrl)}</div>` : ""}
            ${userAgent ? `<div style="color:#71717a;font-size:11px;"><strong>Device:</strong> ${escapeHtml(userAgent)}</div>` : ""}
          </div>

          <div style="background-color:#18181b;border-left:4px solid #fe9a00;border-radius:10px;padding:18px;margin:18px 0;">
            <div style="color:#fe9a00;font-weight:800;text-transform:uppercase;font-size:10px;letter-spacing:1.5px;margin-bottom:8px;">
              User Message
            </div>
            <div style="color:#f4f4f5;font-size:14px;line-height:1.65;white-space:pre-wrap;">${escapeHtml(message)}</div>
          </div>

          ${screenshotsHtml}
        </div>
      `;

      const sendWithFrom = async (fromAddr: string) =>
        fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + resendKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromAddr,
            to: SUPPORT_RECIPIENTS,
            reply_to: email,
            subject: `[AM Support • ${category}] ${subject} (${name || username || email})`,
            html: htmlBody,
          }),
        });

      for (const singleRecipient of SUPPORT_RECIPIENTS) {
        const sendSingle = async (fromAddr: string) =>
          fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { "Authorization": "Bearer " + resendKey, "Content-Type": "application/json" },
            body: JSON.stringify({
              from: fromAddr,
              to: [singleRecipient],
              reply_to: email,
              subject: `[AM Support • ${category}] ${subject} (${name || username || email})`,
              html: htmlBody,
            }),
          });
        let r = await sendSingle("Saturday AM Manga Hype <support@mangahype.com>");
        if (!r.ok) r = await sendSingle("Saturday AM Support <onboarding@resend.dev>");
        if (r.ok) emailDispatched = true;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        ticketId: insertedTicket?.id || null,
        emailDispatched,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("Support Ticket Error:", err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
