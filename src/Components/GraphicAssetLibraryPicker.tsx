import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { FolderOpen, Search, Trash2, X, Check, Sparkles, RefreshCw } from 'lucide-react';
import { supabase } from '../supabase';

export type GraphicAssetCategory =
  | 'home_banner_desktop'
  | 'home_banner_mobile'
  | 'contest_banner'
  | 'prize_image'
  | 'upsell_ad'
  | 'video_reward'
  | 'shopify_graphic'
  | 'social_media';

export interface SavedGraphicAsset {
  id: string;
  title: string;
  category: GraphicAssetCategory;
  image_url: string;
  width?: number;
  height?: number;
  preset_id?: string;
  created_at: string;
}

export const GRAPHIC_ASSET_CATEGORIES: { id: GraphicAssetCategory; label: string }[] = [
  { id: 'home_banner_desktop', label: 'Home Page Banners (PC 3:1)' },
  { id: 'home_banner_mobile', label: 'Home Page Banners (Mobile 2:3)' },
  { id: 'contest_banner', label: 'Contest Banners (1.58:1)' },
  { id: 'prize_image', label: 'Contest Prize Images' },
  { id: 'upsell_ad', label: 'Upsell Popup Ads (16:9)' },
  { id: 'video_reward', label: 'Video Reward Ad Images' },
  { id: 'shopify_graphic', label: 'Shopify Product & Hero Shots' },
  { id: 'social_media', label: 'Social Media Graphics' }
];

const LOCAL_FALLBACK_KEY = 'am_graphic_assets_library_v1';

export const fetchSavedGraphicAssets = async (): Promise<SavedGraphicAsset[]> => {
  let localItems: SavedGraphicAsset[] = [];
  try {
    localItems = JSON.parse(localStorage.getItem(LOCAL_FALLBACK_KEY) || '[]');
  } catch {
    localItems = [];
  }

  const { data, error } = await supabase
    .from('graphic_assets')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(300);

  if (!error && Array.isArray(data)) {
    const merged = new Map<string, SavedGraphicAsset>();
    [...data, ...localItems].forEach((item: any) => {
      if (item && item.image_url) {
        merged.set(String(item.image_url), {
          id: String(item.id || item.image_url),
          title: item.title || 'Saved Graphic',
          category: (item.category || 'shopify_graphic') as GraphicAssetCategory,
          image_url: item.image_url,
          width: item.width,
          height: item.height,
          preset_id: item.preset_id,
          created_at: item.created_at || new Date().toISOString()
        });
      }
    });
    return Array.from(merged.values());
  }
  return localItems;
};

export const saveGraphicAssetRecord = async (
  entry: Omit<SavedGraphicAsset, 'id' | 'created_at'>
): Promise<SavedGraphicAsset> => {
  const newLocal: SavedGraphicAsset = {
    ...entry,
    id: `ga_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    created_at: new Date().toISOString()
  };

  try {
    const prev: SavedGraphicAsset[] = JSON.parse(localStorage.getItem(LOCAL_FALLBACK_KEY) || '[]');
    const filtered = prev.filter(x => x.image_url !== entry.image_url);
    localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify([newLocal, ...filtered].slice(0, 150)));
  } catch {
    // ignore local quota
  }

  const { data } = await supabase
    .from('graphic_assets')
    .insert([
      {
        title: entry.title,
        category: entry.category,
        image_url: entry.image_url,
        width: entry.width || null,
        height: entry.height || null,
        preset_id: entry.preset_id || null
      }
    ])
    .select('*')
    .maybeSingle();

  window.dispatchEvent(new Event('graphicAssetsUpdated'));
  return (data as SavedGraphicAsset) || newLocal;
};

interface PickerProps {
  defaultCategory?: 'all' | GraphicAssetCategory;
  buttonLabel?: string;
  compact?: boolean;
  currentUrl?: string;
  onSelect: (url: string, asset: SavedGraphicAsset) => void;
}

export const GraphicAssetLibraryPicker: React.FC<PickerProps> = ({
  defaultCategory = 'all',
  buttonLabel = 'Choose from Graphic Library',
  compact = false,
  currentUrl,
  onSelect
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [assets, setAssets] = useState<SavedGraphicAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'all' | GraphicAssetCategory>(defaultCategory);
  const [search, setSearch] = useState('');

  const loadAssets = useCallback(async () => {
    setLoading(true);
    const rows = await fetchSavedGraphicAssets();
    setAssets(rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setActiveCategory(defaultCategory);
      loadAssets();
    }
  }, [isOpen, defaultCategory, loadAssets]);

  useEffect(() => {
    const onRefresh = () => {
      if (isOpen) loadAssets();
    };
    window.addEventListener('graphicAssetsUpdated', onRefresh);
    return () => window.removeEventListener('graphicAssetsUpdated', onRefresh);
  }, [isOpen, loadAssets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter(a => {
      if (activeCategory !== 'all' && a.category !== activeCategory) return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [assets, activeCategory, search]);

  const handleDelete = async (asset: SavedGraphicAsset, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Remove "${asset.title}" from the Graphic Assets Library?`)) return;
    setAssets(prev => prev.filter(x => x.image_url !== asset.image_url));
    try {
      const prevLocal: SavedGraphicAsset[] = JSON.parse(
        localStorage.getItem(LOCAL_FALLBACK_KEY) || '[]'
      );
      localStorage.setItem(
        LOCAL_FALLBACK_KEY,
        JSON.stringify(prevLocal.filter(x => x.image_url !== asset.image_url))
      );
    } catch {
      // ignore
    }
    await supabase.from('graphic_assets').delete().eq('image_url', asset.image_url);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={
          compact
            ? 'w-full py-1.5 px-2.5 rounded-lg bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/50 text-[9px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-colors cursor-pointer'
            : 'w-full py-2.5 px-3.5 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/50 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors cursor-pointer mb-2'
        }
      >
        <FolderOpen className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
        <span className="truncate">{buttonLabel}</span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[9800] bg-black/92 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-5 sm:p-6 max-w-4xl w-full max-h-[88vh] flex flex-col gap-4 shadow-[0_0_60px_rgba(254,154,0,0.3)] text-white"
          >
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Shared Graphic Assets Library
                </span>
                <h3 className="text-lg font-black italic uppercase tracking-wider text-white">
                  Select Saved Banner, Ad, or Prize Graphic
                </h3>
                <p className="text-[10px] text-zinc-400 font-bold mt-0.5">
                  Create graphics inside <strong className="text-white">Banner &amp; Ad Designer</strong> and click &ldquo;Save to Library&rdquo; to make them selectable everywhere.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={loadAssets}
                  className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 cursor-pointer"
                  title="Refresh Library"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#fe9a00]' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-5">
                <select
                  value={activeCategory}
                  onChange={e => setActiveCategory(e.target.value as any)}
                  className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer focus:border-[#fe9a00] outline-none"
                >
                  <option value="all">All Saved Categories ({assets.length})</option>
                  {GRAPHIC_ASSET_CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label} ({assets.filter(a => a.category === cat.id).length})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-7 relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search graphic title..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full bg-black border border-zinc-700 rounded-xl pl-8 pr-3 py-2 text-xs font-bold text-white focus:border-[#fe9a00] outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar min-h-[260px]">
              {filtered.length === 0 ? (
                <div className="h-60 flex flex-col items-center justify-center text-center border border-dashed border-zinc-800 rounded-2xl p-6">
                  <FolderOpen className="w-8 h-8 text-zinc-600 mb-2" />
                  <p className="text-xs font-black uppercase tracking-widest text-zinc-300">
                    {activeCategory === 'all'
                      ? 'No Graphics Saved in Library Yet'
                      : 'No Graphics in This Category Yet'}
                  </p>
                  <p className="text-[11px] text-zinc-500 font-bold mt-1 max-w-md">
                    {activeCategory !== 'all'
                      ? 'Switch the dropdown above to "All Saved Categories" or save a new graphic from Banner & Ad Designer!'
                      : 'Open Banner & Ad Designer, build any graphic, and click "Save to Library" to store it here.'}
                  </p>
                  {activeCategory !== 'all' && assets.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveCategory('all')}
                      className="mt-3 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/40 text-[10px] font-black uppercase tracking-widest cursor-pointer"
                    >
                      Show All ({assets.length}) Saved Graphics
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {filtered.map(asset => {
                    const isSelected = currentUrl === asset.image_url;
                    const catLabel =
                      GRAPHIC_ASSET_CATEGORIES.find(c => c.id === asset.category)?.label ||
                      asset.category;
                    return (
                      <div
                        key={asset.id}
                        onClick={() => {
                          onSelect(asset.image_url, asset);
                          setIsOpen(false);
                        }}
                        className={`group relative bg-black rounded-2xl overflow-hidden border-2 cursor-pointer transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'border-emerald-400 ring-2 ring-emerald-400/30'
                            : 'border-zinc-800 hover:border-[#fe9a00]'
                        }`}
                      >
                        <div className="aspect-video bg-zinc-900 relative flex items-center justify-center overflow-hidden p-1.5">
                          <img
                            src={asset.image_url}
                            alt={asset.title}
                            loading="lazy"
                            className="max-w-full max-h-full object-contain rounded group-hover:scale-105 transition-transform"
                          />
                          {asset.width && asset.height && (
                            <span className="absolute bottom-1.5 right-1.5 bg-black/85 border border-zinc-700 text-[#fe9a00] text-[8px] font-mono font-bold px-1.5 py-0.5 rounded">
                              {asset.width}×{asset.height}
                            </span>
                          )}
                          {isSelected && (
                            <span className="absolute top-1.5 left-1.5 bg-emerald-400 text-black text-[8px] font-black uppercase px-2 py-0.5 rounded flex items-center gap-0.5">
                              <Check className="w-2.5 h-2.5" /> Selected
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={e => handleDelete(asset, e)}
                            className="absolute top-1.5 right-1.5 p-1 rounded bg-black/80 text-zinc-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Delete from library"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="p-2.5 border-t border-zinc-900 bg-zinc-950">
                          <p className="text-[11px] font-black text-white truncate">{asset.title}</p>
                          <p className="text-[9px] font-bold text-[#fe9a00] uppercase tracking-wider truncate mt-0.5">
                            {catLabel}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
