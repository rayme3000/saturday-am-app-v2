import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase';

interface PrizeDotProps {
  currentUser?: any;
  currentView?: string;
  onNavigate?: (target: any) => void;
}

const findNavAvatarElement = (): HTMLElement | null => {
  if (typeof document === 'undefined') return null;
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const candidates = Array.from(
    document.querySelectorAll('img, [class*="rounded-full"]')
  ) as HTMLElement[];

  let bestEl: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    const r = el.getBoundingClientRect();
    if (r.width < 36 || r.width > 88 || r.height < 36 || r.height > 88) continue;
    if (Math.abs(r.width - r.height) > 10) continue;
    if (r.bottom < vh - 150 || r.top > vh - 10) continue;
    const cx = r.left + r.width / 2;
    const distFromCenter = Math.abs(cx - vw / 2);
    const tagBonus = el.tagName === 'IMG' ? -25 : 0;
    const score = distFromCenter + tagBonus;
    if (distFromCenter < 140 && score < bestScore) {
      bestScore = score;
      bestEl = el;
    }
  }
  return bestEl;
};

export const PrizeNotificationDot: React.FC<PrizeDotProps> = ({
  currentUser,
  currentView,
  onNavigate
}) => {
  const [hasPendingClaim, setHasPendingClaim] = useState(false);
  const [unreadWinnerNotifIds, setUnreadWinnerNotifIds] = useState<string[]>([]);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [coords, setCoords] = useState<{ left: number; top: number } | null>(null);

  const checkPrizeAlerts = useCallback(async () => {
    const uid = currentUser?.id;
    if (!uid) {
      setHasPendingClaim(false);
      setUnreadWinnerNotifIds([]);
      return;
    }

    const nowIso = new Date().toISOString();
    const [claimsRes, notifsRes, hypeBoxRes] = await Promise.all([
      supabase
        .from('winner_prize_claims')
        .select('id, status')
        .eq('user_id', uid)
        .eq('status', 'pending'),
      supabase
        .from('app_notifications')
        .select('id, source_key')
        .ilike('source_key', 'winner_%_' + uid)
        .order('created_at', { ascending: false })
        .limit(10),
      supabase
        .from('user_hype_box_inbox')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', uid)
        .eq('status', 'unopened')
        .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
    ]);

    const pending =
      (Array.isArray(claimsRes.data) && claimsRes.data.length > 0) ||
      Number(hypeBoxRes.count || 0) > 0;
    setHasPendingClaim(pending);

    const unseen: string[] = [];
    (notifsRes.data || []).forEach((n: any) => {
      if (!localStorage.getItem('am_seen_prize_dot_' + n.id)) {
        unseen.push(String(n.id));
      }
    });
    setUnreadWinnerNotifIds(unseen);
  }, [currentUser?.id]);

  useEffect(() => {
    checkPrizeAlerts();
    const refresh = () => checkPrizeAlerts();
    const onOverlay = (e: any) => setOverlayOpen(Boolean(e?.detail));
    window.addEventListener('hypeBoxInboxUpdated', refresh);
    window.addEventListener('winnerClaimsUpdated', refresh);
    window.addEventListener('notificationsUpdated', refresh);
    window.addEventListener('profileUpdated', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('appOverlayActive', onOverlay as EventListener);
    return () => {
      window.removeEventListener('hypeBoxInboxUpdated', refresh);
      window.removeEventListener('winnerClaimsUpdated', refresh);
      window.removeEventListener('notificationsUpdated', refresh);
      window.removeEventListener('profileUpdated', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('appOverlayActive', onOverlay as EventListener);
    };
  }, [checkPrizeAlerts]);

  useEffect(() => {
    if (currentView === 'profile' && unreadWinnerNotifIds.length > 0) {
      unreadWinnerNotifIds.forEach(id => {
        try { localStorage.setItem('am_seen_prize_dot_' + id, '1'); } catch {}
      });
      setUnreadWinnerNotifIds([]);
    }
  }, [currentView, unreadWinnerNotifIds]);

  const showDot = !overlayOpen && (hasPendingClaim || unreadWinnerNotifIds.length > 0);

  useEffect(() => {
    if (!showDot) {
      setCoords(null);
      return;
    }
    let activeAvatar: HTMLElement | null = null;
    const updatePos = () => {
      const el =
        activeAvatar && document.body.contains(activeAvatar)
          ? activeAvatar
          : findNavAvatarElement();
      activeAvatar = el;
      if (el) {
        const r = el.getBoundingClientRect();
        const nextLeft = Math.round(r.left + r.width / 2);
        const nextTop = Math.round(r.top - 3);
        setCoords(prev =>
          prev && prev.left === nextLeft && prev.top === nextTop
            ? prev
            : { left: nextLeft, top: nextTop }
        );
      } else {
        setCoords(null);
      }
    };
    updatePos();
    const timer = window.setInterval(updatePos, 2000);
    window.addEventListener('resize', updatePos);

    const handleDocClickCapture = (ev: MouseEvent) => {
      if (!activeAvatar || currentView === 'profile') return;
      const target = ev.target as Node | null;
      if (target && (activeAvatar === target || activeAvatar.contains(target) || activeAvatar.parentElement?.contains(target))) {
        ev.stopPropagation();
        ev.preventDefault();
        onNavigate?.({ action: 'profile' });
      }
    };
    document.addEventListener('click', handleDocClickCapture, true);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('resize', updatePos);
      document.removeEventListener('click', handleDocClickCapture, true);
    };
  }, [showDot, currentView, onNavigate]);

  if (!showDot || !coords) return null;

  return (
    <button
      type="button"
      onClick={e => {
        e.stopPropagation();
        onNavigate?.({ action: 'profile' });
      }}
      style={{ left: coords.left + 'px', top: coords.top + 'px' }}
      title="You have an unclaimed Gift or Contest Prize! Tap to claim"
      aria-label="Claim Gift or Contest Prize"
      className="fixed -translate-x-1/2 -translate-y-1/2 z-[8900] flex items-center justify-center cursor-pointer pointer-events-auto"
    >
      <span className="absolute w-6 h-6 rounded-full bg-[#fe9a00] opacity-75 animate-ping" />
      <span className="relative w-4 h-4 rounded-full bg-gradient-to-b from-yellow-200 via-[#fe9a00] to-amber-600 border-2 border-black shadow-[0_0_15px_rgba(254,154,0,1)]" />
    </button>
  );
};