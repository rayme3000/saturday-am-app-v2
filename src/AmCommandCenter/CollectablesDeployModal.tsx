import React, { useState, useEffect } from 'react';
import { X, ShoppingBag, Package, Trophy, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { supabase } from '../supabase';
import {
  DEFAULT_LEADERBOARD_PRIZES_CONFIG,
  normalizeFivePrizeTiers,
  type GrandPrizeStackItem,
  type LeaderboardPrizesConfig,
  type LeaderboardPrizeTierConfig
} from '../MainViews/Leaderboard';

export type VaultDeployItemType =
  | 'trading_card'
  | 'booster_pack'
  | 'collectable_book'
  | 'emote'
  | 'emote_pack'
  | 'hype_box';

export interface VaultDeployTarget {
  id: string;
  type: VaultDeployItemType;
  title: string;
  subtitle?: string;
  imageUrl: string;
  inStore?: boolean;
  priceDollars?: number;
}

const TABLE_BY_TYPE: Record<VaultDeployItemType, string> = {
  trading_card: 'trading_cards',
  booster_pack: 'trading_card_packs',
  collectable_book: 'collectable_books',
  emote: 'collectable_emotes',
  emote_pack: 'collectable_emote_packs',
  hype_box: 'collectable_hype_boxes'
};

const BUNDLE_COLUMN_BY_TYPE: Record<VaultDeployItemType, string> = {
  trading_card: 'trading_card_ids',
  booster_pack: 'booster_pack_ids',
  collectable_book: 'collectable_book_ids',
  emote: 'emote_ids',
  emote_pack: 'emote_ids',
  hype_box: 'hype_box_ids'
};

const TAG_BY_TYPE: Record<VaultDeployItemType, string> = {
  trading_card: '3D TRADING CARD',
  booster_pack: 'BOOSTER PACK',
  collectable_book: '3D TANKŌBON COVER',
  emote: 'EXCLUSIVE EMOTE',
  emote_pack: 'EMOTE PACK',
  hype_box: 'CONTEST HYPE BOX'
};

const PRIZE_PREFIX_BY_TYPE: Record<VaultDeployItemType, string> = {
  trading_card: 'trading_card_',
  booster_pack: 'booster_pack_',
  collectable_book: 'book_',
  emote: 'emote_',
  emote_pack: 'emote_pack_',
  hype_box: 'hype_box_'
};

export const CollectablesDeployModal: React.FC<{
  item: VaultDeployTarget | null;
  onClose: () => void;
  onDeployed?: () => void;
}> = ({ item, onClose, onDeployed }) => {
  const [activeAction, setActiveAction] = useState<'store' | 'bundle' | 'contest'>('store');
  const [busy, setBusy] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  // 1. Store Deployment State
  const [inStoreToggle, setInStoreToggle] = useState<boolean>(false);
  const [storePrice, setStorePrice] = useState<string>('2.00');

  // 2. Existing Bundles State
  const [bundles, setBundles] = useState<any[]>([]);
  const [selectedBundleId, setSelectedBundleId] = useState<string>('');

  // 3. Contest Prize Rank State
  const [contestRank, setContestRank] = useState<1 | 2 | 3 | 4>(1);
  const [contestMonthKey, setContestMonthKey] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const isContestOnlyItem = item?.type === 'hype_box';

  useEffect(() => {
    if (!item) return;
    setDoneMessage(null);

    if (item.type === 'hype_box') {
      setActiveAction('contest');
      setInStoreToggle(false);
    } else {
      setInStoreToggle(Boolean(item.inStore));
    }

    setStorePrice(
      String(
        item.priceDollars !== undefined && item.priceDollars > 0
          ? Number(item.priceDollars).toFixed(2)
          : item.type === 'collectable_book'
          ? '4.99'
          : item.type === 'booster_pack'
          ? '2.00'
          : '1.99'
      )
    );

    supabase
      .from('in_app_store_products')
      .select(
        'id, title, product_type, is_active, trading_card_ids, booster_pack_ids, collectable_book_ids, emote_ids'
      )
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        setBundles(list);
        if (list.length > 0) setSelectedBundleId(String(list[0].id));
      });
  }, [item]);

  if (!item) return null;

  const handleSaveStoreVisibility = async () => {
    if (isContestOnlyItem) return;
    setBusy(true);
    try {
      const table = TABLE_BY_TYPE[item.type];
      const cleanPrice = Math.max(0, Number(storePrice || 0));
      const { error } = await supabase
        .from(table)
        .update({
          in_store: inStoreToggle,
          price_dollars: cleanPrice
        })
        .eq('id', item.id);
      if (error) throw error;

      window.dispatchEvent(new Event('vaultUpdated'));
      window.dispatchEvent(new Event('storeCatalogUpdated'));
      window.dispatchEvent(new Event('tradingCardsUpdated'));
      window.dispatchEvent(new Event('collectableBooksUpdated'));

      setDoneMessage(
        inStoreToggle
          ? `Published "${item.title}" to the live AM Store ($${cleanPrice.toFixed(2)})!`
          : `Returned "${item.title}" safely to Vault-Only status (hidden from Store).`
      );
      if (onDeployed) onDeployed();
    } catch (err: any) {
      alert('Could not update store status: ' + err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAttachToBundle = async () => {
    if (isContestOnlyItem) return;
    if (!selectedBundleId) return alert('Select a Store Product / Bundle first.');
    setBusy(true);
    try {
      const targetBundle = bundles.find(b => String(b.id) === String(selectedBundleId));
      if (!targetBundle) throw new Error('Bundle not found.');

      const col = BUNDLE_COLUMN_BY_TYPE[item.type];
      const existingIds: string[] = Array.isArray(targetBundle[col])
        ? targetBundle[col].map(String)
        : [];
      const mergedIds = Array.from(new Set([...existingIds, String(item.id)]));

      const { error } = await supabase
        .from('in_app_store_products')
        .update({ [col]: mergedIds })
        .eq('id', targetBundle.id);
      if (error) throw error;

      if (targetBundle.product_type === 'bundle' && targetBundle.title) {
        await supabase
          .from('themed_annual_bundles')
          .update({ [col]: mergedIds })
          .eq('title', targetBundle.title);
      }

      window.dispatchEvent(new Event('storeCatalogUpdated'));
      setDoneMessage(`Added "${item.title}" into bundle "${targetBundle.title}"!`);
      if (onDeployed) onDeployed();
    } catch (err: any) {
      alert('Could not attach to bundle: ' + err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAssignToContestRank = async () => {
    setBusy(true);
    try {
      const { data: settingsRow } = await supabase
        .from('app_settings')
        .select('leaderboard_prizes_config')
        .eq('id', 1)
        .maybeSingle();

      const rawCfg: LeaderboardPrizesConfig = {
        ...DEFAULT_LEADERBOARD_PRIZES_CONFIG,
        ...(settingsRow?.leaderboard_prizes_config || {})
      };

      const newStackItem: GrandPrizeStackItem = {
        id: `vault_${item.type}_${Date.now()}`,
        tag: TAG_BY_TYPE[item.type],
        title: item.title,
        description:
          item.subtitle || `Exclusive ${TAG_BY_TYPE[item.type]} from the Saturday AM Vault.`,
        imageUrl: item.imageUrl,
        linkedStoreProductId: `${PRIZE_PREFIX_BY_TYPE[item.type]}${item.id}`,
        itemType: 'digital',
        shippingNote: false,
        showShopLogo: false
      };

      const appendToTiers = (
        tiersInput: LeaderboardPrizeTierConfig[]
      ): LeaderboardPrizeTierConfig[] => {
        const normed = normalizeFivePrizeTiers(tiersInput);
        return normed.map(t => {
          if (t.place !== contestRank && !(contestRank === 4 && t.place === 5)) return t;
          const prevItems = Array.isArray(t.prizeItems) ? t.prizeItems : [];
          const nextItems = [
            ...prevItems,
            { ...newStackItem, id: `${newStackItem.id}_r${t.place}` }
          ];
          const nextPerks = Array.from(new Set([...(t.perks || []), item.title]));
          return {
            ...t,
            title: nextItems.map(i => i.title).filter(Boolean).join(' + '),
            prizeItems: nextItems,
            perks: nextPerks
          };
        });
      };

      let nextCfg: LeaderboardPrizesConfig = { ...rawCfg };
      if (contestMonthKey === 'default') {
        const updatedTiers = appendToTiers(rawCfg.tiers || DEFAULT_LEADERBOARD_PRIZES_CONFIG.tiers);
        nextCfg = {
          ...rawCfg,
          cookingPrizesMode: false,
          tiers: updatedTiers,
          grandPrizeItems: updatedTiers[0]?.prizeItems || rawCfg.grandPrizeItems
        };
      } else {
        const existingSlice = rawCfg.scheduledMonths?.[contestMonthKey] || {
          contestTheme: rawCfg.contestTheme || 'Monthly Fandom Prize Pool',
          seasonTitle: rawCfg.seasonTitle || `${contestMonthKey} Super Fan Drop`,
          seasonSubtitle: rawCfg.seasonSubtitle || '',
          heroBannerUrl: rawCfg.heroBannerUrl || '',
          grandPrizeItems: rawCfg.grandPrizeItems || [],
          tiers: rawCfg.tiers || DEFAULT_LEADERBOARD_PRIZES_CONFIG.tiers
        };
        const updatedTiers = appendToTiers(existingSlice.tiers);
        nextCfg = {
          ...rawCfg,
          scheduledMonths: {
            ...(rawCfg.scheduledMonths || {}),
            [contestMonthKey]: {
              ...existingSlice,
              cookingPrizesMode: false,
              tiers: updatedTiers,
              grandPrizeItems: updatedTiers[0]?.prizeItems || existingSlice.grandPrizeItems
            }
          }
        };
      }

      localStorage.setItem('am_leaderboard_prizes_config', JSON.stringify(nextCfg));
      const { error } = await supabase
        .from('app_settings')
        .upsert({ id: 1, leaderboard_prizes_config: nextCfg });
      if (error) throw error;

      window.dispatchEvent(new Event('vaultUpdated'));
      setDoneMessage(
        `Assigned "${item.title}" to Rank ${
          contestRank === 4 ? '#4 & #5' : `#${contestRank}`
        } (${contestMonthKey})!`
      );
      if (onDeployed) onDeployed();
    } catch (err: any) {
      alert('Could not assign contest prize: ' + err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9200] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="bg-zinc-950 border-2 border-[#fe9a00] rounded-3xl p-6 max-w-lg w-full space-y-5 text-white shadow-[0_0_55px_rgba(254,154,0,0.3)] relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3.5 border-b border-zinc-800 pb-4">
          <img
            src={item.imageUrl}
            alt={item.title}
            className="w-14 h-18 rounded-xl object-cover border border-[#fe9a00] bg-black shrink-0"
          />
          <div className="min-w-0">
            <span className="px-2 py-0.5 rounded bg-[#fe9a00]/20 text-[#fe9a00] border border-[#fe9a00]/40 text-[8.5px] font-black uppercase tracking-widest">
              Vault Deployment Hub • {TAG_BY_TYPE[item.type]}
            </span>
            <h3 className="text-lg font-black italic uppercase text-white truncate mt-1">
              {item.title}
            </h3>
            {item.subtitle && (
              <p className="text-[10px] font-bold text-zinc-400 truncate">{item.subtitle}</p>
            )}
          </div>
        </div>

        {isContestOnlyItem ? (
          <div className="bg-amber-950/50 border border-[#fe9a00]/50 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#fe9a00]" /> Strictly Contest &amp; Gift Drop Only (Store Disabled)
            </span>
            <span className="px-2 py-0.5 rounded bg-[#fe9a00] text-black text-[8.5px] font-black uppercase">
              Contest Vault
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 bg-black p-1 rounded-xl border border-zinc-800">
            <button
              type="button"
              onClick={() => {
                setActiveAction('store');
                setDoneMessage(null);
              }}
              className={`py-2 px-2 rounded-lg text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer ${
                activeAction === 'store' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" /> 1. Store Shelf
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveAction('bundle');
                setDoneMessage(null);
              }}
              className={`py-2 px-2 rounded-lg text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer ${
                activeAction === 'bundle' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Package className="w-3.5 h-3.5" /> 2. Add to Bundle
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveAction('contest');
                setDoneMessage(null);
              }}
              className={`py-2 px-2 rounded-lg text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer ${
                activeAction === 'contest' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" /> 3. Contest Prize
            </button>
          </div>
        )}

        {doneMessage && (
          <div className="bg-emerald-950/80 border border-emerald-500 text-emerald-200 rounded-xl p-3 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{doneMessage}</span>
          </div>
        )}

        {activeAction === 'store' && !isContestOnlyItem && (
          <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-4">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <span className="block text-xs font-black uppercase text-white">
                  Show Live in AM Store
                </span>
                <span className="block text-[10px] font-bold text-zinc-400">
                  Uncheck to keep safely vaulted (Vault-Only for Bundles or Contest Prizes)
                </span>
              </div>
              <input
                type="checkbox"
                checked={inStoreToggle}
                onChange={e => setInStoreToggle(e.target.checked)}
                className="w-5 h-5 accent-[#fe9a00] cursor-pointer"
              />
            </label>

            <div>
              <label className="block text-[9px] font-black uppercase text-emerald-400 mb-1">
                Store Price ($ USD)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={storePrice}
                onChange={e => setStorePrice(e.target.value)}
                className="w-full bg-zinc-900 border border-emerald-500/50 rounded-xl px-3 py-2 text-sm font-black text-emerald-400"
              />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleSaveStoreVisibility}
              className="w-full py-3 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{inStoreToggle ? 'Publish to Live Store' : 'Save as Vault-Only'}</span>
            </button>
          </div>
        )}

        {activeAction === 'bundle' && !isContestOnlyItem && (
          <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-4">
            <div>
              <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">
                Choose Existing Store Product / Annual Bundle
              </label>
              {bundles.length === 0 ? (
                <p className="text-xs font-bold text-zinc-500">
                  No bundles created in Store Manager yet.
                </p>
              ) : (
                <select
                  value={selectedBundleId}
                  onChange={e => setSelectedBundleId(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  {bundles.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.is_active ? 'Live' : 'Draft'})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="button"
              disabled={busy || bundles.length === 0}
              onClick={handleAttachToBundle}
              className="w-full py-3 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Attach Vault Item to Selected Bundle</span>
            </button>
          </div>
        )}

        {activeAction === 'contest' && (
          <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">
                  Target Contest Month
                </label>
                <input
                  type="month"
                  value={contestMonthKey === 'default' ? '' : contestMonthKey}
                  onChange={e => setContestMonthKey(e.target.value || 'default')}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                />
              </div>

              <div>
                <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">
                  Super Fan Prize Tier
                </label>
                <select
                  value={contestRank}
                  onChange={e => setContestRank(Number(e.target.value) as 1 | 2 | 3 | 4)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <option value={1}>Rank #1 Grand Prize</option>
                  <option value={2}>Rank #2 Super Fan</option>
                  <option value={3}>Rank #3 Super Fan</option>
                  <option value={4}>Ranks #4 &amp; #5 Super Fans</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleAssignToContestRank}
              className="w-full py-3 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Add to Contest Prize Pool</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};