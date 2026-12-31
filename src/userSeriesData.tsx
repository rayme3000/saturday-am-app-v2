import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from './supabase';

const SeriesContext = createContext<any>(null);
const GLOBAL_CATALOG_CACHE_KEY = 'am_global_catalog_cache_v2';

interface CachedCatalogPayload {
  seriesList: any[];
  magazines: any[];
  vaultAvatars: any[];
  cardSkins: any[];
  vaultFrames: any[];
}

const readCachedCatalog = (): CachedCatalogPayload | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(GLOBAL_CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.seriesList) && parsed.seriesList.length > 0) {
      return parsed;
    }
  } catch {}
  return null;
};

export const SeriesProvider = ({ children }: { children: React.ReactNode }) => {
  const initialCache = useMemo(() => readCachedCatalog(), []);

  const [seriesList, setSeriesList] = useState<any[]>(() => initialCache?.seriesList || []);
  const [magazines, setMagazines] = useState<any[]>(() => initialCache?.magazines || []);
  const [vaultAvatars, setVaultAvatars] = useState<any[]>(() => initialCache?.vaultAvatars || []);
  const [cardSkins, setCardSkins] = useState<any[]>(() => initialCache?.cardSkins || []);
  const [vaultFrames, setVaultFrames] = useState<any[]>(() => initialCache?.vaultFrames || []);
  const [isLoading, setIsLoading] = useState<boolean>(() => !initialCache);

  const fetchAllGlobalData = useCallback(async () => {
    try {
      const [
        seriesRes,
        magazinesRes,
        avatarsRes,
        skinsRes,
        framesRes
      ] = await Promise.all([
        supabase
          .from('series')
          .select('*, creators:series_creators(*)')
          .order('display_order', { ascending: true }),
        supabase.from('magazines').select('*').order('publish_date', { ascending: false }),
        supabase
          .from('avatars')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false }),
        supabase
          .from('card_skins')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false }),
        supabase
          .from('avatar_frames')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
      ]);

      if (seriesRes.error) throw seriesRes.error;

      const nextSeries = seriesRes.data || [];
      const nextMags = magazinesRes.data || [];
      const nextAvatars = avatarsRes.data || [];
      const nextSkins = skinsRes.data || [];
      const nextFrames = framesRes.data || [];

      setSeriesList(nextSeries);
      setMagazines(nextMags);
      setVaultAvatars(nextAvatars);
      setCardSkins(nextSkins);
      setVaultFrames(nextFrames);

      try {
        sessionStorage.setItem(
          GLOBAL_CATALOG_CACHE_KEY,
          JSON.stringify({
            seriesList: nextSeries,
            magazines: nextMags,
            vaultAvatars: nextAvatars,
            cardSkins: nextSkins,
            vaultFrames: nextFrames
          })
        );
      } catch {}
    } catch (error) {
      console.error('Global cache fetch error:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshSeriesData = useCallback(async () => {
    await fetchAllGlobalData();
  }, [fetchAllGlobalData]);

  useEffect(() => {
    fetchAllGlobalData();
    window.addEventListener('seriesUpdated', refreshSeriesData);
    window.addEventListener('vaultUpdated', refreshSeriesData);
    return () => {
      window.removeEventListener('seriesUpdated', refreshSeriesData);
      window.removeEventListener('vaultUpdated', refreshSeriesData);
    };
  }, [fetchAllGlobalData, refreshSeriesData]);

  const contextValue = useMemo(
    () => ({
      seriesList,
      magazines,
      vaultAvatars,
      cardSkins,
      vaultFrames,
      isLoading,
      refreshSeriesData
    }),
    [seriesList, magazines, vaultAvatars, cardSkins, vaultFrames, isLoading, refreshSeriesData]
  );

  return <SeriesContext.Provider value={contextValue}>{children}</SeriesContext.Provider>;
};

export const useSeriesData = () => useContext(SeriesContext);