import { useState, useEffect } from 'react';
import { ArrowLeft, Shield, FileText, Scale } from 'lucide-react';

export const LegalPages = ({ onBack }: any) => {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms' | 'dmca_ai' | 'contest_global'>('privacy');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-black/95 text-zinc-300 relative pb-32 font-sans">
      {/* HEADER WITH ANTI-COLLISION PADDING */}
      <div className="sticky top-0 z-50 bg-black/90 backdrop-blur-xl px-4 pt-6 pb-4 border-b border-zinc-800 pr-16 sm:pr-24 shadow-xl">
        <button
          onClick={onBack}
          className="mb-4 flex items-center gap-2 text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-[10px] font-black uppercase tracking-widest">Back</span>
        </button>
        <h1 className="text-3xl font-black italic uppercase tracking-tighter text-white">
          Legal & Compliance
        </h1>
      </div>

      <div className="sticky top-[93px] z-40 flex border-b border-zinc-800 bg-black/90 backdrop-blur-md shadow-md overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('privacy')}
          className={`flex-1 flex items-center justify-center gap-2 py-4 px-3 text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'privacy'
              ? 'bg-zinc-900 text-[#fe9a00] border-b-2 border-[#fe9a00]'
              : 'text-zinc-500 hover:text-white hover:bg-zinc-900/50'
          }`}
        >
          <Shield className="w-4 h-4 shrink-0" /> Privacy & Data
        </button>
        <button
          onClick={() => setActiveTab('terms')}
          className={`flex-1 flex items-center justify-center gap-2 py-4 px-3 text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'terms'
              ? 'bg-zinc-900 text-[#fe9a00] border-b-2 border-[#fe9a00]'
              : 'text-zinc-500 hover:text-white hover:bg-zinc-900/50'
          }`}
        >
          <FileText className="w-4 h-4 shrink-0" /> Terms of Service
        </button>
        <button
          onClick={() => setActiveTab('dmca_ai')}
          className={`flex-1 flex items-center justify-center gap-2 py-4 px-3 text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'dmca_ai'
              ? 'bg-zinc-900 text-[#fe9a00] border-b-2 border-[#fe9a00]'
              : 'text-zinc-500 hover:text-white hover:bg-zinc-900/50'
          }`}
        >
          <Scale className="w-4 h-4 shrink-0" /> DMCA, AI & Safety
        </button>
        <button
          onClick={() => setActiveTab('contest_global')}
          className={`flex-1 flex items-center justify-center gap-2 py-4 px-3 text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'contest_global'
              ? 'bg-zinc-900 text-[#fe9a00] border-b-2 border-[#fe9a00]'
              : 'text-zinc-500 hover:text-white hover:bg-zinc-900/50'
          }`}
        >
          <FileText className="w-4 h-4 shrink-0" /> Contest & Global Store
        </button>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-8">
        <div className="prose prose-invert prose-zinc max-w-none prose-headings:font-black prose-headings:italic prose-headings:uppercase prose-headings:tracking-tighter prose-h2:text-2xl prose-h2:text-white prose-p:text-sm prose-p:font-bold prose-p:leading-relaxed prose-p:text-zinc-400 mb-12">
          {activeTab === 'privacy' && (
            <div className="animate-fade-in">
              <h2>Privacy Policy & Data Disclosures</h2>
              <p>Last Updated: November 2026</p>

              <div className="mt-8 space-y-8">
                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">1. Explicit List of Information We Collect</h3>
                  <p>When you register for a Saturday AM account, subscribe to Saturday AM+, interact with manga chapters, or make a purchase, we collect the following categories of personal and behavioral data:</p>
                  <ul className="list-disc pl-5 mt-2 space-y-2 text-sm font-bold text-zinc-400">
                    <li><strong>Account & Identity Data:</strong> Your first and last name, username, email address, country/region of residence, and (only when redeeming physical prize/store bundles) physical shipping address, phone number, and date of birth.</li>
                    <li><strong>Reading & Behavioral Telemetry:</strong> Chapters read, page-level reading progress (reading_history), favorite/bookshelf series, Hypes given, Smart Comments/Emoji reactions, banner clicks, and series page visits (useTelemetry) used to calculate Fandom Scores and global leaderboards.</li>
                    <li><strong>Payment & Transaction Data:</strong> All credit/debit card numbers and billing credentials are tokenized and processed directly by <strong>Stripe</strong> or <strong>Shopify</strong>. Saturday AM never stores raw credit card numbers or CVV security codes on our servers.</li>
                    <li><strong>Device & Local Storage Data:</strong> Browser local/session storage tokens used to maintain login sessions, dismissed notification IDs, and Progressive Web App (PWA) installation preferences.</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">2. Third-Party Service Providers (Sub-Processors)</h3>
                  <p>We do not sell or rent your personal data to data brokers or third-party advertisers. To operate the App, we share necessary operational data exclusively with the following infrastructure providers:</p>
                  <ul className="list-disc pl-5 mt-2 space-y-2 text-sm font-bold text-zinc-400">
                    <li><strong>Supabase, Inc.:</strong> Secure cloud PostgreSQL database hosting, user authentication, and serverless Edge Functions.</li>
                    <li><strong>Stripe, Inc.:</strong> PCI-DSS Level 1 compliant subscription billing, 3-day free trial processing, and Stripe Connect creator tip/commission payouts.</li>
                    <li><strong>Cloudflare, Inc. (Cloudflare R2 & CDN):</strong> Global Content Delivery Network and object storage for manga pages, avatars, and media assets.</li>
                    <li><strong>Resend, Inc.:</strong> Transactional email delivery (account confirmation, password resets, store access codes, and creator tip notifications).</li>
                    <li><strong>Shopify, Inc.:</strong> Physical merchandise fulfillment and AM Shop order verification.</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">3. Children's Privacy & Age Restrictions (COPPA Compliance)</h3>
                  <p>Saturday AM is intended strictly for users who are <strong>at least 13 years of age</strong> (or <strong>16 years of age</strong> in the European Economic Area and United Kingdom). We do not knowingly collect, solicit, or store personal information from children under 13 without verifiable parental consent in compliance with the Children's Online Privacy Protection Act (COPPA). If we learn that we have inadvertently collected personal data from a child under 13, we will immediately delete that account and all associated data. Parents or guardians who believe their child under 13 has registered may contact us at <strong>support@saturday-am.com</strong> for immediate removal.</p>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">4. Data Retention Schedules, Cross-Border Transfers & Your Rights (GDPR / CCPA / NDPA / POPIA / DPDP)</h3>
                  <p><strong>Specific Retention & Auto-Purge Schedules:</strong> Account profile and reading history are retained while your account is active (inactive accounts with zero logins for 24 months are slated for deletion). Physical contest winner shipping addresses and phone numbers are <strong>automatically redacted 90 days after fulfillment</strong>. Security/telemetry logs rotate within 12 months. Sensitive date-of-birth and guardian records are isolated in encrypted private storage under written information security controls.</p>
                  <p className="mt-3"><strong>International Cross-Border Data Transfers (EEA/UK, Nigeria NDPA, South Africa POPIA, India DPDP, Japan APPI):</strong> Saturday AM / MyFutprint Entertainment LLC is headquartered in the United States. By using the Service, you acknowledge that necessary operational data is transferred to and processed in the United States under Standard Contractual Clauses (SCCs) and strict sub-processor agreements. You have the right to <strong>1-Click Export Your Data (JSON)</strong> or <strong>Permanently Delete Your Account</strong> anytime in Settings:</p>
                  <ul className="list-disc pl-5 mt-2 space-y-2 text-sm font-bold text-zinc-400">
                    <li><strong>Instant In-App Account & Data Deletion:</strong> You can permanently scrub your account, profile, reading history, likes, comments, and authentication credentials at any time by going to <strong>Settings &rarr; Data &amp; Privacy Rights &rarr; Delete Account</strong> inside the App.</li>
                    <li><strong>Do Not Sell or Share My Personal Information:</strong> Saturday AM does not sell personal information as defined under CCPA/CPRA and honors Global Privacy Control (GPC) browser signals.</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">5. Digital Autographs & Non-Biometric Notice</h3>
                  <p>Creator signatures displayed in the Bingo Book and on Series pages are pre-supplied static promotional graphic assets unlocked via event PINs or referrals. Saturday AM does not collect, scan, or store biometric identifiers or biometric information (as defined under the Illinois Biometric Information Privacy Act or similar laws) from users.</p>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">6. Privacy Contact</h3>
                  <p>For data access requests, privacy inquiries, or account assistance, contact our Privacy Officer at <strong>support@saturday-am.com</strong> or <strong>publisher@saturday-am.com</strong>.</p>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'terms' && (
            <div className="animate-fade-in">
              <h2>Terms of Service</h2>
              <p>Last Updated: November 2026</p>

              <div className="mt-8 space-y-8">
                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">1. Acceptance of Terms & Eligibility</h3>
                  <p>By accessing, browsing, or registering for the Saturday AM App ("Service"), you agree to be bound by these Terms of Service and our Privacy Policy. You represent and warrant that you are at least 13 years of age (or 16+ in the EEA/UK).</p>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">2. Subscriptions, 3-Day Free Trials & 1-Click Cancellation (FTC Negative Option Disclosure)</h3>
                  <p><strong>Recurring Billing:</strong> Saturday AM+ PLUS memberships are offered on a monthly ($1.99/month) or annual ($20.00/year) auto-renewing basis.</p>
                  <p className="mt-3"><strong>3-Day Free Trial Terms:</strong> When you subscribe to the Annual Plan using a valid partner referral link or code, you receive a <strong>3-Day Free Trial</strong> ($0.00 due today). Unless you cancel before the end of your 3-day trial period, your payment method on file will automatically be charged <strong>$20.00/year</strong> at the conclusion of the 72-hour trial, and annually thereafter until canceled.</p>
                  <p className="mt-3"><strong>1-Click Cancellation:</strong> You may cancel your trial or recurring subscription at any time in one click with no penalty by navigating to <strong>Settings &rarr; Billing &amp; Plan &rarr; Cancel Subscription</strong>. Upon cancellation, you will never be charged again, and your earned Fandom Score, reading history, and unlocked Bingo Book signatures will remain saved on your free account.</p>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">3. Virtual Items, Hypes, Fandom Score & Creator Tips</h3>
                  <p><strong>No Monetary Value:</strong> Weekly Hypes, Super Hypes, Fandom Scores, Leaderboard Ranks, Avatar Frames, Hype Card Skins, and Bingo Book digital signatures are licensed solely for entertainment within the App. They are not property, are non-transferable, cannot be redeemed for cash or fiat currency, and hold <strong>zero monetary or securities value</strong>.</p>
                  <p className="mt-3"><strong>Creator Support Tips:</strong> Voluntary tips/donations sent to creators via Stripe Checkout are non-refundable gifts of support and do not confer equity, ownership, or contractual rights.</p>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">4. User Conduct & Community Moderation</h3>
                  <p>We reserve the right to remove any comment or suspend any user account that engages in harassment, hate speech, threats of violence, sexually explicit posts, spam, or leaderboard manipulation. Users can report any comment or reaction directly inside the App for immediate review.</p>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">5. Copyright Complaints & Repeat Infringers</h3>
                  <p>Saturday AM respects intellectual property rights and expects all users and creators to do the same. Users and creators agree not to submit, upload, or distribute copyrighted material, artwork, characters, stories, logos, or other protected works without the necessary authorization.</p>
                  <p className="mt-3">Saturday AM may investigate notices of alleged infringement, remove or disable access to disputed content, restrict monetization, suspend accounts, and terminate repeat infringers in accordance with applicable law and its intellectual property policies. Users and creators acknowledge that Saturday AM may disclose relevant account information and submission records when reasonably necessary to investigate intellectual property complaints, respond to lawful requests, or comply with applicable legal obligations, including the Digital Millennium Copyright Act (DMCA). Anyone who knowingly submits false or misleading copyright complaints may be subject to account restrictions or termination.</p>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">6. Artificial Intelligence & Derivative Content</h3>
                  <p>Users and creators must comply with Saturday AM's policies regarding AI-generated, AI-assisted, and AI-modified content. Creators remain responsible for ensuring that all submitted content complies with applicable intellectual property laws and does not unlawfully reproduce, imitate, or misappropriate another creator's protected work, characters, artwork, or other intellectual property.</p>
                  <p className="mt-3">Saturday AM may require disclosure of material AI-generated or AI-assisted elements and may restrict, label, demonetize, or remove content that violates its AI content policies. No user, creator, or third party may use Saturday AM's platform, creator content, or other users' intellectual property to train, develop, or improve artificial intelligence systems without the applicable rights holder's express authorization and written permission from Saturday AM. Saturday AM does not guarantee that AI-generated material qualifies for copyright protection or exclusive rights.</p>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">7. Binding Arbitration & Class-Action Waiver</h3>
                  <p className="uppercase text-xs text-zinc-300 border border-zinc-800 bg-zinc-900/60 p-4 rounded-xl">
                    PLEASE READ CAREFULLY: EXCEPT WHERE PROHIBITED BY LAW, YOU AND SATURDAY AM AGREE THAT ANY DISPUTE, CLAIM, OR CONTROVERSY ARISING OUT OF OR RELATING TO THESE TERMS OR THE APP SHALL BE RESOLVED SOLELY THROUGH BINDING INDIVIDUAL ARBITRATION AND NOT IN A CLASS, REPRESENTATIVE, OR CONSOLIDATED ACTION OR PROCEEDING. YOU EXPRESSLY WAIVE ANY RIGHT TO PARTICIPATE IN A CLASS-ACTION LAWSUIT OR CLASS-WIDE ARBITRATION.
                  </p>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'dmca_ai' && (
            <div className="animate-fade-in">
              <h2>DMCA Safe Harbor, AI Disclosure & Safety Policy</h2>
              <p>Last Updated: November 2026</p>

              <div className="mt-8 space-y-8">
                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">1. Artificial Intelligence (AI) Transparency & Derivative Content Policy</h3>
                  <p><strong>Automated Comment Moderation:</strong> Saturday AM utilizes automated profanity filters and AI-assisted moderation (moderate-comments) to screen user-submitted community comments and Smart Reactions for hate speech, harassment, and spam to keep our community safe.</p>
                  <p className="mt-3"><strong>Human-Created Manga & No AI Scraping:</strong> Saturday AM celebrates human creators. Neither users nor third parties may scrape or use Saturday AM's platform, creator content, or intellectual property to train, develop, or improve artificial intelligence systems without the applicable rights holder's express authorization and Saturday AM's written consent.</p>
                  <p className="mt-3"><strong>Creator AI Disclosures:</strong> Creators must disclose any AI-generated or AI-assisted elements in submitted works and remain solely responsible for ensuring submissions do not unlawfully reproduce or misappropriate third-party works. Saturday AM reserves the right to restrict, label, demonetize, or remove content that violates its AI policies, and makes no guarantee that AI-generated material qualifies for copyright protection.</p>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">2. DMCA Copyright Safe Harbor Notice (17 U.S.C. § 512) & Repeat Infringers</h3>
                  <p>Saturday AM respects the intellectual property rights of others and complies with the Digital Millennium Copyright Act (DMCA). We maintain a strict repeat-infringer termination policy and reserve the right to remove disputed content, restrict monetization, and disclose relevant submission records when reasonably necessary to resolve intellectual property claims. If you believe that any content on the App infringes your copyright, please send a written DMCA takedown notice containing:</p>
                  <ul className="list-disc pl-5 mt-2 space-y-2 text-sm font-bold text-zinc-400">
                    <li>Identification of the copyrighted work claimed to have been infringed;</li>
                    <li>Identification of the material that is claimed to be infringing and its location in the App;</li>
                    <li>Your contact information (name, mailing address, telephone number, and email address);</li>
                    <li>A statement that you have a good-faith belief that use of the material is not authorized by the copyright owner; and</li>
                    <li>A statement, under penalty of perjury, that the information in the notification is accurate and that you are authorized to act on behalf of the copyright owner, along with your physical or electronic signature.</li>
                  </ul>
                  <p className="mt-3"><strong>Designated Copyright / DMCA Contact:</strong> Send notices to <strong>publisher@saturday-am.com</strong> (Subject: "DMCA Takedown Notice").</p>
                </section>

                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">3. Community Crisis & Self-Harm Support Resources</h3>
                  <p>If you or someone you know is going through a difficult time, experiencing a mental health crisis, or having thoughts of self-harm, please know that you are not alone and free, confidential support is available 24/7 from real human professionals:</p>
                  <div className="bg-zinc-900 border border-[#fe9a00]/50 p-4 rounded-xl mt-3 text-xs text-white space-y-1.5">
                    <p><strong>• U.S. &amp; Canada Suicide &amp; Crisis Lifeline:</strong> Call or text <strong>988</strong> (Available 24/7, free and confidential) or chat at <strong>988lifeline.org</strong></p>
                    <p><strong>• Crisis Text Line:</strong> Text <strong>HOME</strong> to <strong>741741</strong></p>
                    <p><strong>• U.K.:</strong> Call <strong>111</strong> (NHS) or <strong>116 123</strong> (Samaritans)</p>
                    <p><strong>• International Resources:</strong> Find support in your country at <strong>findahelpline.com</strong></p>
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'contest_global' && (
            <div className="animate-fade-in">
              <h2>Official Monthly Contest Rules & Global Commerce Disclosures</h2>
              <p>Last Updated: December 2026 • NO PURCHASE OR PAYMENT NECESSARY TO ENTER OR WIN. A PURCHASE OR TIP WILL NOT INCREASE YOUR CHANCES OF WINNING.</p>
              <div className="mt-8 space-y-8">
                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">1. Sponsor, Contest Period & Eligibility</h3>
                  <p><strong>Sponsor:</strong> MyFutprint Entertainment LLC d/b/a Saturday AM (North Carolina, USA; Contact: publisher@saturday-am.com). Each Monthly Fandom Prize Pool runs from the 1st day of the calendar month at 12:00:00 AM Eastern Time through the last day of the calendar month at 11:59:59 PM Eastern Time.</p>
                  <p className="mt-2"><strong>Eligibility:</strong> Open to registered Saturday AM readers aged 13 or older (ages 13–17 require parent/legal guardian consent to claim physical prizes). Void where prohibited or restricted by law. Employees, contractors, official creators, and staff of Saturday AM are excluded from Monthly Contest rankings.</p>
                </section>
                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">2. 100% Free-Play Scoring & Tie-Breaker Rules</h3>
                  <p>Free and PLUS accounts compete under identical monthly point caps—paid Creator Tips and extra paid/Vaulted Hypes award <strong>0 Monthly Contest points</strong> (they apply only to All-Time Profile Fandom Scores). Monthly Contest points are earned via: Completed Chapter Reads (+10 pts per unique chapter), Weekly Hypes (+10 pts each, capped equally at 5 Hypes / 50 pts per month for all tiers), Daily Login (+5 pts/day), Constructive Comments (+3 pts), Smart Reactions (+2 pts), Likes (+1 pt), Author Note Reads (+1 pt, max 15/day), and Social Shares (+5 pts, max 3/day with #SaturdayAMContest). Ties are broken by earliest timestamp reaching the tied score.</p>
                </section>
                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">3. Prizes, ARV, Shipping & Taxes</h3>
                  <p>Top 5 monthly finishers receive the digital cosmetics, Saturday AM Shop discount codes, and/or physical merchandise displayed in that month's "See All Prizes" showcase (Approximate Retail Value: Rank #1 $50–$95 USD; Rank #2 $35 USD; Rank #3 $15 USD; Ranks #4–#5 $5–$10 USD). Physical winners who prefer not to cover international customs/carrier shipping may elect a 100% free digital Shop Code & Vaulted Hype equivalent at zero cost. Winners are responsible for any applicable taxes (IRS Form 1099-MISC issued if annual prizes reach $600+).</p>
                </section>
                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">4. EU / UK 14-Day Digital Right of Withdrawal & Loot Box Fairness</h3>
                  <p><strong>EU/UK Digital Waiver:</strong> Under the EU Consumer Rights Directive and UK Consumer Contracts Regulations, digital subscriptions, bundles, skins, and avatars unlock immediately upon checkout; by completing checkout, you expressly consent to immediate performance and acknowledge waiving the 14-day statutory cooling-off period once unlocked.</p>
                  <p className="mt-2"><strong>Digital Collectibles & Booster Packs:</strong> Any randomized collectible packs display exact server-enforced drop probabilities prior to purchase, hold $0 cash/fiat value, cannot be traded or cashed out, are disabled in restricted jurisdictions (including Belgium) and for accounts under 18, and can be hidden anytime in Settings.</p>
                </section>
                <section>
                  <h3 className="text-[#fe9a00] text-lg mb-2">5. Japan Specified Commercial Transactions Act (特定商取引法に基づく表記)</h3>
                  <ul className="list-disc pl-5 mt-2 space-y-1.5 text-sm font-bold text-zinc-400">
                    <li><strong>Seller / Distributor:</strong> MyFutprint Entertainment LLC (Saturday AM)</li>
                    <li><strong>Operations Representative:</strong> Frederick L. Jones (Publisher)</li>
                    <li><strong>Contact & Address Disclosure:</strong> support@mangahype.com / publisher@saturday-am.com (Physical business address & telephone disclosed promptly upon electronic request)</li>
                    <li><strong>Selling Price:</strong> Displayed in USD on each checkout screen (inclusive of digital access; card issuer FX fees may apply)</li>
                    <li><strong>Payment Timing & Method:</strong> Immediate credit/debit card settlement via Stripe Checkout</li>
                    <li><strong>Delivery Timing:</strong> Instant digital unlock upon payment confirmation</li>
                    <li><strong>Returns / Cancellations:</strong> Subscriptions can be canceled anytime in 1 click in Settings (stops all future renewals). Digital items are non-refundable once unlocked except in cases of technical defect.</li>
                  </ul>
                </section>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM THUMB ZONE RETURN */}
        <div className="mt-12 border-t border-zinc-800 pt-8">
          <button
            onClick={onBack}
            className="w-full max-w-sm mx-auto py-4 bg-zinc-900 border border-zinc-800 text-white font-black uppercase tracking-widest text-[10px] rounded-xl hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2 shadow-lg cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Return to App
          </button>
        </div>
      </div>
    </div>
  );
};

export default LegalPages;