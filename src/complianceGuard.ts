import React, { useState, useEffect } from 'react';
import { Shield } from 'lucide-react';

export const CONSENT_STORAGE_KEY = 'am_privacy_consent_v1';
export const AGE_LOCK_STORAGE_KEY = 'am_age_gate_blocked_until';

export const EEA_UK_COUNTRIES = new Set([
  'GB', 'UK', 'IE', 'FR', 'DE', 'IT', 'ES', 'NL', 'BE', 'AT', 'PT', 'SE', 'NO', 'DK', 'FI', 'PL', 'CZ', 'GR', 'HU', 'RO', 'BG', 'HR', 'SK', 'SI', 'LT', 'LV', 'EE', 'CY', 'LU', 'MT', 'IS', 'LI', 'CH',
  'United Kingdom', 'Ireland', 'France', 'Germany', 'Italy', 'Spain'
]);

export const GUARDIAN_UNDER_18_COUNTRIES = new Set([
  'Nigeria', 'South Africa', 'India', 'South Korea', 'United Kingdom', 'Ireland', 'France', 'Germany', 'Italy', 'Spain', 'Brazil', 'Philippines'
]);

export const hasAnalyticsAndMarketingConsent = (isAuthenticated13Plus = false): boolean => {
  try {
    if (localStorage.getItem(AGE_LOCK_STORAGE_KEY)) return false;
    const choice = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (choice === 'accepted') return true;
    if (choice === 'essential_only') return false;
    const cachedGeo = sessionStorage.getItem('am_visitor_geo_v1');
    if (cachedGeo) {
      const parsed = JSON.parse(cachedGeo);
      if (parsed?.continent === 'EU' || EEA_UK_COUNTRIES.has(String(parsed?.country || ''))) {
        return false;
      }
    }
    return Boolean(isAuthenticated13Plus);
  } catch {
    return false;
  }
};

export const setPrivacyConsentChoice = (choice: 'accepted' | 'essential_only') => {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    const win = window as any;
    win.adsbygoogle = win.adsbygoogle || [];
    win.adsbygoogle.requestNonPersonalizedAds = choice === 'accepted' ? 0 : 1;
    window.dispatchEvent(new CustomEvent('amPrivacyConsentChanged', { detail: choice }));
  } catch {}
};

export const GlobalPrivacyConsentBanner: React.FC<{ onOpenLegal?: () => void }> = ({ onOpenLegal }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(CONSENT_STORAGE_KEY)) return;
      const checkGeo = async () => {
        let showBanner = false;
        try {
          const saved = sessionStorage.getItem('am_visitor_geo_v1');
          if (saved) {
            const g = JSON.parse(saved);
            if (g?.continent === 'EU' || g?.continent === 'AF' || EEA_UK_COUNTRIES.has(String(g?.country || ''))) showBanner = true;
          } else if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
            const res = await fetch('/api/geo', { method: 'GET', credentials: 'same-origin' });
            if (res.ok) {
              const g = await res.json();
              sessionStorage.setItem('am_visitor_geo_v1', JSON.stringify(g));
              if (g?.continent === 'EU' || g?.continent === 'AF' || EEA_UK_COUNTRIES.has(String(g?.country || ''))) showBanner = true;
            }
          }
        } catch {}
        if (showBanner && !localStorage.getItem(CONSENT_STORAGE_KEY)) setVisible(true);
      };
      checkGeo();
    } catch {}
  }, []);

  if (!visible) return null;

  return React.createElement(
    'div',
    { className: 'fixed bottom-24 sm:bottom-6 left-1/2 -translate-x-1/2 z-[6500] w-[94%] max-w-xl bg-zinc-950/95 backdrop-blur-xl border border-zinc-700 rounded-2xl p-4 shadow-[0_15px_50px_rgba(0,0,0,0.95)] text-white animate-fade-in' },
    React.createElement(
      'div',
      { className: 'flex flex-col sm:flex-row sm:items-center justify-between gap-3.5' },
      React.createElement(
        'div',
        { className: 'flex items-start gap-2.5 text-left' },
        React.createElement(Shield, { className: 'w-4 h-4 text-[#fe9a00] shrink-0 mt-0.5' }),
        React.createElement(
          'p',
          { className: 'text-[11px] text-zinc-300 font-bold leading-snug' },
          'We use essential storage for login and reading progress. Optional analytics & personalized ads stay off unless accepted. ',
          onOpenLegal ? React.createElement('button', { type: 'button', onClick: onOpenLegal, className: 'text-[#fe9a00] underline ml-1 cursor-pointer font-black uppercase text-[10px]' }, 'Privacy Policy') : null
        )
      ),
      React.createElement(
        'div',
        { className: 'flex items-center gap-2 shrink-0' },
        React.createElement(
          'button',
          { type: 'button', onClick: () => { setPrivacyConsentChoice('essential_only'); setVisible(false); }, className: 'flex-1 sm:flex-initial px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-600 text-[10px] font-black uppercase tracking-wider cursor-pointer' },
          'Essential Only'
        ),
        React.createElement(
          'button',
          { type: 'button', onClick: () => { setPrivacyConsentChoice('accepted'); setVisible(false); }, className: 'flex-1 sm:flex-initial px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-600 hover:border-[#fe9a00] text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors' },
          'Accept All'
        )
      )
    )
  );
};