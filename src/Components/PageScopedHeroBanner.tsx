import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../supabase';
import { useTelemetry } from './useTelemetry';
import { useSeriesData } from '../userSeriesData';

export type ScopedBannerPage = 'shop' | 'sub';

interface PageScopedHeroBannerProps {
  pageScope: ScopedBannerPage;
  onNavigate?: (dest: any) => void;
  className?: string;
}

export const PageScopedHeroBanner: React.FC<PageScopedHeroBannerProps> = ({
  pageScope,
  onNavigate,
  className = ''
}) => {
  const { seriesList = [] } = useSeriesData();
  const { trackEvent } = useTelemetry();
  const [slides, setSlides] = useState<any[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const prefix = `${pageScope}::`;

  const fetchScopedSlides = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('hero_slides')
        .select('*')
        .like('link_type', `${prefix}%`)
        .order('id', { ascending: true });

      if (!error && Array.isArray(data)) {
        setSlides(data);
      }
    } catch (err) {
      console.error(`Error loading ${pageScope} hero slides:`, err);
    }
  }, [pageScope, prefix]);

  useEffect(() => {
    fetchScopedSlides();
    const handleRefresh = () => fetchScopedSlides();
    window.addEventListener('scopedBannersUpdated', handleRefresh);
    window.addEventListener('storeCatalogUpdated', handleRefresh);
    window.addEventListener('vaultUpdated', handleRefresh);
    return () => {
      window.removeEventListener('scopedBannersUpdated', handleRefresh);
      window.removeEventListener('storeCatalogUpdated', handleRefresh);
      window.removeEventListener('vaultUpdated', handleRefresh);
    };
  }, [fetchScopedSlides]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const activeSlides = useMemo(() => {
    return slides.filter(s => {
      if (!s.desktop_url && !s.mobile_url) return false;
      if (s.starts_at) {
        const startMs = new Date(s.starts_at).getTime();
        if (!isNaN(startMs) && nowTick < startMs) return false;
      }
      if (s.ends_at) {
        const endMs = new Date(s.ends_at).getTime();
        if (!isNaN(endMs) && nowTick >= endMs) return false;
      }
      return true;
    });
  }, [slides, nowTick]);

  useEffect(() => {
    if (currentSlide >= activeSlides.length && activeSlides.length > 0) {
      setCurrentSlide(0);
    }
  }, [activeSlides.length, currentSlide]);

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % activeSlides.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [activeSlides.length]);

  const handleSlideClick = (slide: any) => {
    const rawType = String(slide.link_type || '');
    const actualType = rawType.includes('::') ? rawType.split('::')[1] : rawType;
    const rawTarget = String(slide.link_target || '').trim();

    trackEvent('banner_click', {
      page_scope: pageScope,
      target: rawTarget || actualType,
      link_type: actualType
    });

    if (actualType === 'news') {
      if (rawTarget && rawTarget !== 'all' && rawTarget !== 'news') {
        try {
          sessionStorage.setItem('am_target_news_post_id', rawTarget);
        } catch {}
      }
      if (onNavigate) onNavigate({ action: 'news' });
      return;
    }

    if (actualType === 'app_view') {
      const dest = rawTarget || (pageScope === 'shop' ? 'shop' : 'sub');
      if (dest === 'feedback-support') {
        window.dispatchEvent(new CustomEvent('openFeedbackSupport'));
        return;
      }
      if (dest === pageScope) {
        const anchorId =
          pageScope === 'shop' ? 'shop-digital-store-anchor' : 'sub-starter-bundle-anchor';
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (onNavigate) onNavigate({ action: dest });
      return;
    }

    if (!rawTarget) return;

    if (actualType === 'series') {
      const matchedSeries = seriesList.find((s: any) => s.slug === rawTarget);
      if (matchedSeries && !matchedSeries.is_hidden && onNavigate) {
        onNavigate(matchedSeries);
      }
      return;
    }

    if (actualType === 'external') {
      if (rawTarget.startsWith('/') || rawTarget.startsWith('?')) {
        const cleanQuery = rawTarget.replace(/^\/\?/, '?');
        const params = new URLSearchParams(cleanQuery.startsWith('?') ? cleanQuery : '');
        const itemSlug = params.get('item');
        const viewTarget = params.get('view') || rawTarget.replace(/^\//, '').split('?')[0];

        if (itemSlug) {
          if (/^pack_/i.test(itemSlug)) {
            const cleanPackId = itemSlug.replace(/^pack_/i, '');
            const packEl = document.getElementById(`booster-pack-card-${cleanPackId}`);
            if (pageScope === 'shop' && packEl) {
              packEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
              return;
            }
            sessionStorage.setItem('am_pending_pack_inspect', itemSlug);
          } else {
            sessionStorage.setItem('am_target_store_item', itemSlug);
          }
        }

        if (viewTarget === pageScope) {
          if (!itemSlug && pageScope === 'sub') {
            document
              .getElementById('sub-starter-bundle-anchor')
              ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
          }
          window.dispatchEvent(new Event('storeCatalogUpdated'));
          return;
        }

        if (viewTarget && onNavigate) {
          onNavigate({ action: viewTarget });
          return;
        }
      }

      const normalizedExternalUrl = /^https?:\/\//i.test(rawTarget)
        ? rawTarget
        : `https://${rawTarget.replace(/^\/+/, '')}`;
      window.open(normalizedExternalUrl, '_blank', 'noopener,noreferrer');
    }
  };

  if (activeSlides.length === 0) return null;

  return (
    <div className={`w-full flex flex-col items-center animate-fade-in ${className}`}>
      <div className="w-full relative overflow-hidden rounded-2xl aspect-[2/3] md:aspect-[3/1] bg-zinc-900/80 border border-[#fe9a00]/40 shadow-[0_0_35px_rgba(254,154,0,0.16)] group">
        {activeSlides.map((slide, index) => (
          <div
            key={slide.id}
            onClick={() => handleSlideClick(slide)}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out cursor-pointer ${
              index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <img
              src={slide.mobile_url || slide.desktop_url}
              alt={`Promo Slide ${index + 1}`}
              className="md:hidden w-full h-full object-cover"
            />
            <img
              src={slide.desktop_url || slide.mobile_url}
              alt={`Promo Slide ${index + 1}`}
              className="hidden md:block w-full h-full object-cover"
            />
          </div>
        ))}

        {activeSlides.length > 1 && (
          <>
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setCurrentSlide(prev => (prev - 1 + activeSlides.length) % activeSlides.length);
              }}
              aria-label="Previous banner"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/75 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-lg cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setCurrentSlide(prev => (prev + 1) % activeSlides.length);
              }}
              aria-label="Next banner"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/75 hover:bg-[#fe9a00] text-white hover:text-black border border-zinc-700 hover:border-[#fe9a00] flex items-center justify-center transition-all shadow-lg cursor-pointer"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            <div className="absolute bottom-4 left-0 right-0 z-20 flex justify-center gap-2">
              {activeSlides.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    setCurrentSlide(index);
                  }}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    index === currentSlide
                      ? 'bg-[#fe9a00] w-6'
                      : 'bg-white/50 w-1.5 hover:bg-white'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};