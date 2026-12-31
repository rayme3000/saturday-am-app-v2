import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Package,
  Mail,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  X,
  ShieldCheck,
  Trophy,
  Copy,
  Check,
  ExternalLink,
  ShoppingBag
} from 'lucide-react';
import { supabase, getSyncAuthUserFromStorage } from '../supabase';

const PENDING_CLAIMS_CACHE_KEY = (uid: string) => `am_winner_pending_claims_${uid}`;
const WON_COUPONS_CACHE_KEY = (uid: string) => `am_winner_shop_coupons_${uid}`;

export const WinnerPrizeClaimBanner: React.FC<{ userId?: string | null }> = ({ userId }) => {
  const initialUid = userId || getSyncAuthUserFromStorage()?.id || null;

  const [pendingClaims, setPendingClaims] = useState<any[]>(() => {
    if (!initialUid || typeof window === 'undefined') return [];
    try {
      const raw = sessionStorage.getItem(PENDING_CLAIMS_CACHE_KEY(initialUid));
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [recentSubmitted, setRecentSubmitted] = useState<any | null>(null);
  const [activeClaim, setActiveClaim] = useState<any | null>(null);
  const [wonShopCoupons, setWonShopCoupons] = useState<
    { id: string; title: string; code: string; label: string; createdAt: string }[]
  >(() => {
    if (!initialUid || typeof window === 'undefined') return [];
    try {
      const raw = sessionStorage.getItem(WON_COUPONS_CACHE_KEY(initialUid));
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [legalFullName, setLegalFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateProvince, setStateProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');
  const [merchNotes, setMerchNotes] = useState('');
  const [waiverAccepted, setWaiverAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetFormBlank = () => {
    setLegalFullName('');
    setEmail('');
    setPhone('');
    setAddressLine1('');
    setAddressLine2('');
    setCity('');
    setStateProvince('');
    setPostalCode('');
    setCountry('United States');
    setMerchNotes('');
    setWaiverAccepted(false);
    setErrorMsg(null);
  };

  useEffect(() => {
    if (!activeClaim) return;
    window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: true }));
    return () => {
      window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: false }));
    };
  }, [activeClaim]);

  const fetchMyClaims = useCallback(async () => {
    let uid = userId || getSyncAuthUserFromStorage()?.id || null;
    if (!uid) {
      const { data: sessionRes } = await supabase.auth.getSession();
      uid = sessionRes?.session?.user?.id || null;
    }
    if (!uid) {
      setPendingClaims([]);
      setActiveClaim(null);
      return;
    }

    const [{ data, error }, { data: winnerNotifs }] = await Promise.all([
      supabase
        .from('winner_prize_claims')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false }),
      supabase
        .from('app_notifications')
        .select('id, title, message, source_key, created_at')
        .ilike('source_key', 'winner_%_' + uid)
        .order('created_at', { ascending: false })
        .limit(12)
    ]);

    const extractedCoupons: {
      id: string;
      title: string;
      code: string;
      label: string;
      createdAt: string;
    }[] = [];
    const seenCodes = new Set<string>();
    (winnerNotifs || []).forEach((n: any) => {
      const msg = String(n.message || '');
      const m = msg.match(/Shop Code(?:\s*\(([^)]+)\))?:\s*([A-Z0-9_-]{3,40})/i);
      if (m && m[2]) {
        const cleanCode = m[2].trim();
        const dismissedKey = 'am_hide_won_coupon_' + n.id;
        if (!seenCodes.has(cleanCode) && !localStorage.getItem(dismissedKey)) {
          seenCodes.add(cleanCode);
          extractedCoupons.push({
            id: String(n.id),
            title: String(n.title || 'Contest Winner Reward'),
            label: (m[1] || 'AM Shop Winner Discount').trim(),
            code: cleanCode,
            createdAt: n.created_at || ''
          });
        }
      }
    });
    setWonShopCoupons(extractedCoupons);
    try {
      sessionStorage.setItem(WON_COUPONS_CACHE_KEY(uid), JSON.stringify(extractedCoupons));
    } catch {}

    if (error || !Array.isArray(data)) return;

    const pending = data.filter(r => r.status === 'pending');
    setPendingClaims(pending);
    try {
      sessionStorage.setItem(PENDING_CLAIMS_CACHE_KEY(uid), JSON.stringify(pending));
    } catch {}

    if (pending.length > 0) {
      const dismissedInTab = sessionStorage.getItem('am_claim_dismissed_' + pending[0].id);
      if (!dismissedInTab) {
        resetFormBlank();
        setActiveClaim(pending[0]);
      }
    }
  }, [userId]);

  useEffect(() => {
    fetchMyClaims();
    window.addEventListener('profileUpdated', fetchMyClaims);
    window.addEventListener('winnerClaimsUpdated', fetchMyClaims);
    return () => {
      window.removeEventListener('profileUpdated', fetchMyClaims);
      window.removeEventListener('winnerClaimsUpdated', fetchMyClaims);
    };
  }, [fetchMyClaims]);

  const handleOpenClaimModal = (claim: any) => {
    resetFormBlank();
    setActiveClaim(claim);
  };

  const handleCloseForLater = () => {
    if (activeClaim?.id) {
      sessionStorage.setItem('am_claim_dismissed_' + activeClaim.id, '1');
    }
    setActiveClaim(null);
  };

  const isEmailOnlyShopClaim = (claim: any) =>
    String(claim?.shop_discount_code || '').startsWith('EMAIL_ONLY::');

  const getDiscountTierText = (claim: any) =>
    String(claim?.shop_discount_code || '')
      .replace(/^EMAIL_ONLY::/, '')
      .replace(/^PHYSICAL_PLUS::/, '')
      .trim();

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClaim) return;
    setErrorMsg(null);

    if (!waiverAccepted) {
      setErrorMsg('Please check the confirmation & release box before submitting.');
      return;
    }

    const emailOnly = isEmailOnlyShopClaim(activeClaim);
    const discountTierLabel = getDiscountTierText(activeClaim);

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('submit-winner-claim', {
        body: {
          claimId: activeClaim.id,
          userId: activeClaim.user_id,
          username: activeClaim.username,
          contestMonthLabel: activeClaim.contest_month_label,
          rank: activeClaim.rank,
          prizeSummary: activeClaim.prize_summary,
          discountTierLabel,
          emailOnlyClaim: emailOnly,
          isTest: Boolean(activeClaim.is_test),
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
          waiverAccepted
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const fallbackDispatchedTo: string[] = [];
      if (!data?.emailSent) {
        const targetEmails: string[] =
          Array.isArray(data?.recipients) && data.recipients.length > 0
            ? data.recipients
            : ['rayme3000@gmail.com', 'publisher@saturday-am.com'];
        for (const targetEm of targetEmails) {
          try {
            const fsRes = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(targetEm), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({
                _subject:
                  (activeClaim.is_test ? '[TEST] ' : '') +
                  'Saturday AM Winner Claim - #' +
                  activeClaim.rank +
                  ' @' +
                  (activeClaim.username || legalFullName),
                _replyto: email,
                Contest_Month: activeClaim.contest_month_label,
                Winner_Rank: '#' + activeClaim.rank,
                Username: '@' + (activeClaim.username || 'Winner'),
                Prize_Package: activeClaim.prize_summary,
                Manual_Shop_Code_To_Send: discountTierLabel || 'None',
                Winner_Legal_Name: legalFullName,
                Send_Shop_Code_To_Email: email,
                Phone: phone || 'N/A',
                Shipping_Address: emailOnly
                  ? 'Email-Only Shop Code Claim'
                  : [addressLine1, addressLine2, city, stateProvince, postalCode, country]
                      .filter(Boolean)
                      .join(', '),
                Notes_Size: merchNotes || 'None',
                Waiver_Signed_UTC: new Date().toISOString()
              })
            });
            if (fsRes.ok) fallbackDispatchedTo.push(targetEm);
          } catch {}
        }
      }

      if (activeClaim.is_test) {
        if (data?.emailSent) {
          alert(
            'Fulfillment email sent via Resend to: ' + (data.deliveredTo || []).join(', ') + '!'
          );
        } else if (fallbackDispatchedTo.length > 0) {
          alert(
            'Email dispatched to: ' +
              fallbackDispatchedTo.join(', ') +
              '!\n\n(If this is your first time using keyless FormSubmit on that address, open the 1-time Activate email from noreply@formsubmit.co and click Activate once — every future winner form will land straight in your inbox!)'
          );
        } else if (Array.isArray(data?.deliveryErrors) && data.deliveryErrors.length > 0) {
          alert('Claim saved in Command Center! Email note: ' + data.deliveryErrors.join(' | '));
        }
      }

      setRecentSubmitted(activeClaim);
      setActiveClaim(null);
      await fetchMyClaims();
      window.dispatchEvent(new Event('winnerClaimsUpdated'));
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not submit form. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (
    pendingClaims.length === 0 &&
    !recentSubmitted &&
    !activeClaim &&
    wonShopCoupons.length === 0
  )
    return null;

  const activeIsEmailOnly = activeClaim ? isEmailOnlyShopClaim(activeClaim) : false;
  const activeDiscountLabel = activeClaim ? getDiscountTierText(activeClaim) : '';

  return (
    <div className="px-6 mb-6 space-y-3">
      {wonShopCoupons.map(cp => (
        <div
          key={cp.id}
          className="bg-gradient-to-r from-zinc-950 via-black to-amber-950/40 border-2 border-[#fe9a00]/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_0_25px_rgba(254,154,0,0.22)]"
        >
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="p-3 rounded-xl bg-[#fe9a00]/15 border border-[#fe9a00]/50 text-[#fe9a00] shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
                Automatic Winner Reward • {cp.label}
              </span>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="font-mono font-black text-sm sm:text-base tracking-widest text-white bg-zinc-900 border border-[#fe9a00]/60 px-3 py-1 rounded-lg select-all">
                  {cp.code}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(cp.code);
                    setCopiedCode(cp.code);
                    setTimeout(() => setCopiedCode(null), 2200);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-[#fe9a00] text-zinc-200 hover:text-black border border-zinc-700 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors"
                >
                  {copiedCode === cp.code ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy Code
                    </>
                  )}
                </button>
              </div>
              <p className="text-[10px] text-zinc-400 font-bold mt-1">
                Click &ldquo;Redeem at AM Shop&rdquo; to auto-apply your discount code at checkout!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={
                'https://shopsaturdayam.com/discount/' +
                encodeURIComponent(cp.code) +
                '?utm_source=saturday_am_app&utm_medium=contest_winner'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-3 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-[10px] sm:text-xs flex items-center gap-1.5 shadow-[0_0_18px_rgba(254,154,0,0.35)] transition-colors"
            >
              Redeem at AM Shop <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('am_hide_won_coupon_' + cp.id, '1');
                setWonShopCoupons(prev => prev.filter(x => x.id !== cp.id));
              }}
              title="Dismiss card (code stays in your Bell Notifications)"
              className="p-2 rounded-lg text-zinc-500 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}

      {pendingClaims.map(claim => {
        const emailOnly = isEmailOnlyShopClaim(claim);
        return (
          <div
            key={claim.id}
            className="bg-gradient-to-r from-amber-950/90 via-zinc-950 to-amber-950/90 border-2 border-[#fe9a00] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_0_30px_rgba(254,154,0,0.3)]"
          >
            <div className="flex items-start gap-3.5">
              <div className="p-3 rounded-xl bg-[#fe9a00] text-black shrink-0 shadow-lg">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                    {claim.is_test
                      ? 'Sandbox Test Win'
                      : 'Action Required — Contest Winner Claim!'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-black border border-[#fe9a00]/50 text-[9px] font-black uppercase text-white">
                    Rank #{claim.rank} • {claim.contest_month_label}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-black italic uppercase text-white mt-1">
                  {claim.prize_summary}
                </h3>
                <p className="text-[11px] text-zinc-300 font-bold mt-0.5">
                  {emailOnly
                    ? 'Confirm your email address so our team can send your Saturday AM Shop discount code!'
                    : 'Submit your shipping address & email so our team can fulfill your physical prize and send your Shop discount code!'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleOpenClaimModal(claim)}
              className="px-5 py-3 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs shrink-0 shadow-[0_0_20px_rgba(254,154,0,0.45)] flex items-center gap-2 cursor-pointer"
            >
              {emailOnly ? (
                <>
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>Claim Shop Code</span>
                </>
              ) : (
                <>
                  <Package className="w-4 h-4 shrink-0" />
                  <span>Complete Winner Form</span>
                </>
              )}
            </button>
          </div>
        );
      })}

      {recentSubmitted && pendingClaims.length === 0 && (
        <div className="bg-emerald-950/70 border border-emerald-500/60 rounded-2xl p-4 flex items-center justify-between gap-3 text-emerald-100 text-xs font-bold">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>
              Details received for <strong>{recentSubmitted.prize_summary}</strong>! Our fulfillment
              team will send your Saturday AM Shop discount code and shipping updates to the email
              you provided.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setRecentSubmitted(null)}
            className="text-zinc-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeClaim &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in">
            <div
              onClick={e => e.stopPropagation()}
              className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-5 sm:p-7 max-w-xl w-full max-h-[90vh] overflow-y-auto custom-scrollbar shadow-[0_0_60px_rgba(254,154,0,0.35)] text-white space-y-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-[#fe9a00] text-black shrink-0">
                    <Package className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] block">
                      {activeClaim.is_test
                        ? 'Test Fulfillment Claim'
                        : '#' + activeClaim.rank + ' Winner • ' + activeClaim.contest_month_label}
                    </span>
                    <h3 className="text-lg sm:text-xl font-black italic uppercase text-white leading-tight">
                      {activeIsEmailOnly
                        ? 'Claim Your Shop Discount Code'
                        : 'Claim Your Physical Prize & Shop Code'}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCloseForLater}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0"
                  title="Close for now — stays pinned at top of your Profile"
                >
                  <X className="w-3.5 h-3.5" /> Later
                </button>
              </div>

              <div className="bg-black border border-zinc-800 rounded-xl p-3.5 text-xs font-bold space-y-1.5">
                <div className="text-zinc-400 uppercase text-[9px] font-black tracking-widest">
                  Your Winner Fulfillment Package:
                </div>
                <div className="text-[#fe9a00] font-black text-sm">{activeClaim.prize_summary}</div>
                {activeDiscountLabel && (
                  <div className="text-zinc-300 text-[11px] flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      Your <strong className="text-emerald-400">{activeDiscountLabel}</strong> will
                      be emailed directly to the address you enter below.
                    </span>
                  </div>
                )}
              </div>

              {errorMsg && (
                <div className="bg-red-950/70 border border-red-500/50 rounded-xl p-3 flex items-start gap-2 text-red-200 text-xs font-bold">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmitClaim} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                    Legal Full Name (First &amp; Last) *
                  </label>
                  <input
                    type="text"
                    required
                    value={legalFullName}
                    onChange={e => setLegalFullName(e.target.value)}
                    placeholder="Full name"
                    className="w-full bg-black border border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-[#fe9a00] mb-1">
                      Email for Shop Code &amp; Updates *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-black border border-[#fe9a00]/60 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                      {activeIsEmailOnly
                        ? 'Phone Number (Optional)'
                        : 'Phone Number (For Carrier Updates) *'}
                    </label>
                    <input
                      type="tel"
                      required={!activeIsEmailOnly}
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full bg-black border border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                    />
                  </div>
                </div>

                {!activeIsEmailOnly && (
                  <>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                        Street Address *
                      </label>
                      <input
                        type="text"
                        required
                        value={addressLine1}
                        onChange={e => setAddressLine1(e.target.value)}
                        placeholder="123 Manga Way"
                        className="w-full bg-black border border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                        Apt, Suite, Unit (Optional)
                      </label>
                      <input
                        type="text"
                        value={addressLine2}
                        onChange={e => setAddressLine2(e.target.value)}
                        placeholder="Apt 4B"
                        className="w-full bg-black border border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                          City *
                        </label>
                        <input
                          type="text"
                          required
                          value={city}
                          onChange={e => setCity(e.target.value)}
                          className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                          State / Province *
                        </label>
                        <input
                          type="text"
                          required
                          value={stateProvince}
                          onChange={e => setStateProvince(e.target.value)}
                          className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                          ZIP / Postal Code *
                        </label>
                        <input
                          type="text"
                          required
                          value={postalCode}
                          onChange={e => setPostalCode(e.target.value)}
                          className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                          Country *
                        </label>
                        <input
                          type="text"
                          required
                          value={country}
                          onChange={e => setCountry(e.target.value)}
                          className="w-full bg-black border border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                          Apparel Size / Variant Notes (Optional)
                        </label>
                        <input
                          type="text"
                          value={merchNotes}
                          onChange={e => setMerchNotes(e.target.value)}
                          placeholder="e.g. Adult Large"
                          className="w-full bg-black border border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                        />
                      </div>
                    </div>
                  </>
                )}

                <label className="flex items-start gap-3 bg-zinc-900/90 border border-[#fe9a00]/50 rounded-2xl p-4 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    required
                    checked={waiverAccepted}
                    onChange={e => setWaiverAccepted(e.target.checked)}
                    className="accent-[#fe9a00] w-4 h-4 mt-0.5 shrink-0 cursor-pointer"
                  />
                  <span className="text-[11px] text-zinc-200 font-bold leading-relaxed">
                    {activeIsEmailOnly ? (
                      <>
                        <strong className="text-[#fe9a00] uppercase">Winner Confirmation:</strong> I
                        confirm that the email address entered above is accurate for receiving my
                        Saturday AM Shop discount code and that I am 18+ (or submitting with
                        parent/guardian permission).
                      </>
                    ) : (
                      <>
                        <strong className="text-[#fe9a00] uppercase">
                          Eligibility, Guardian Co-Sign &amp; 90-Day Auto-Purge:
                        </strong>{' '}
                        I confirm I am at least 13 years old (and if aged 13–17, my parent or legal
                        guardian has reviewed and co-signed this prize claim), my shipping details
                        are accurate, and I understand shipping addresses are automatically purged
                        90 days after fulfillment (or I may request a no-cost digital Shop Code
                        alternative via Support). Once handed off to the carrier with tracking,
                        Saturday AM is not responsible for carrier transit delays or incorrect
                        addresses.
                      </>
                    )}
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting || !waiverAccepted}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(254,154,0,0.4)] cursor-pointer disabled:opacity-40"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Submitting Details...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" /> Submit Details &amp; Claim Rewards
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};