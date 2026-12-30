import { useState, useEffect, useMemo } from 'react';
import {
  X,
  Edit3,
  Check,
  Crown,
  Gift,
  Package,
  Sparkles,
  Search,
  Inbox
} from 'lucide-react';
import { supabase } from '../supabase';

type AvatarAccessTier = 'Free' | 'Premium' | 'Exclusive';
type VaultFilterTab = 'all' | 'free' | 'plus' | 'assigned' | 'unused';

interface AvatarUsageInfo {
  bundles: string[];
  hypeBoxes: string[];
  inContestPrizes: boolean;
}

function resolveAvatarTier(avatar: any): AvatarAccessTier {
  if (Boolean(avatar?.is_free_starter)) return 'Free';
  const raw = String(avatar?.tier || '').trim().toLowerCase();
  if (raw === 'premium' || raw === 'plus') return 'Premium';
  if (raw === 'free') return 'Free';
  return 'Exclusive';
}

export const AvatarMaker = ({ Dropzone, ThumbnailCropperModal }: any) => {
  const [avatars, setAvatars] = useState<any[]>([]);
  const [usageByUrl, setUsageByUrl] = useState<Record<string, AvatarUsageInfo>>({});
  const [equippedCountByUrl, setEquippedCountByUrl] = useState<Record<string, number>>({});
  const [cropSourceImage, setCropSourceImage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [vaultFilter, setVaultFilter] = useState<VaultFilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [formData, setFormData] = useState<{
    name: string;
    imageUrl: string;
    accessTier: AvatarAccessTier;
  }>({
    name: '',
    imageUrl: '',
    accessTier: 'Exclusive'
  });

  const fetchAvatarsAndLiveUsage = async () => {
    const [
      { data: avRows },
      { data: activeStoreBundles },
      { data: activeLegacyBundles },
      { data: hypeBoxes },
      { data: appSet },
      { data: equippedProfiles }
    ] = await Promise.all([
      supabase.from('avatars').select('*').order('created_at', { ascending: false }),
      supabase
        .from('in_app_store_products')
        .select('title, product_type, is_active, avatar_urls')
        .eq('is_active', true)
        .eq('product_type', 'bundle'),
      supabase
        .from('themed_annual_bundles')
        .select('title, is_active, avatar_urls')
        .eq('is_active', true),
      supabase
        .from('collectable_hype_boxes')
        .select(
          'title, is_active, fixed_avatar_url, fixed_bundle_items, pool_include_avatars, random_rolls_count'
        )
        .eq('is_active', true),
      supabase
        .from('app_settings')
        .select('leaderboard_prizes_config')
        .eq('id', 1)
        .maybeSingle(),
      supabase.from('profiles').select('avatar_url').not('avatar_url', 'is', null)
    ]);

    if (avRows) setAvatars(avRows);

    // Count how many live users currently have each avatar equipped so Admin never deletes an active avatar blindly!
    const eqMap: Record<string, number> = {};
    (equippedProfiles || []).forEach((p: any) => {
      const u = String(p?.avatar_url || '').trim();
      if (u) eqMap[u] = (eqMap[u] || 0) + 1;
    });
    setEquippedCountByUrl(eqMap);

    // Build accurate, real-time usage map across LIVE Bundles, Saved Hype Boxes & Contest Prizes
    const nextUsage: Record<string, AvatarUsageInfo> = {};
    const ensureEntry = (url: string): AvatarUsageInfo => {
      if (!nextUsage[url]) {
        nextUsage[url] = { bundles: [], hypeBoxes: [], inContestPrizes: false };
      }
      return nextUsage[url];
    };

    (activeStoreBundles || []).forEach((b: any) => {
      const title = String(b.title || 'Collector Bundle').trim();
      (Array.isArray(b.avatar_urls) ? b.avatar_urls : []).forEach((u: string) => {
        const clean = String(u || '').trim();
        if (clean) {
          const entry = ensureEntry(clean);
          if (!entry.bundles.includes(title)) entry.bundles.push(title);
        }
      });
    });

    (activeLegacyBundles || []).forEach((b: any) => {
      const title = String(b.title || 'Annual Bundle').trim();
      (Array.isArray(b.avatar_urls) ? b.avatar_urls : []).forEach((u: string) => {
        const clean = String(u || '').trim();
        if (clean) {
          const entry = ensureEntry(clean);
          if (!entry.bundles.includes(title)) entry.bundles.push(title);
        }
      });
    });

    (hypeBoxes || []).forEach((hb: any) => {
      const title = String(hb.title || 'Hype Box').trim();
      const urls = new Set<string>();
      if (hb.fixed_avatar_url) urls.add(String(hb.fixed_avatar_url).trim());
      const bundleAvs = hb.fixed_bundle_items?.avatar_urls;
      if (Array.isArray(bundleAvs)) {
        bundleAvs.forEach((u: string) => u && urls.add(String(u).trim()));
      }
      urls.forEach(clean => {
        if (clean) {
          const entry = ensureEntry(clean);
          if (!entry.hypeBoxes.includes(title)) entry.hypeBoxes.push(title);
        }
      });
    });

    const prizeJsonStr = JSON.stringify(appSet?.leaderboard_prizes_config || {});
    (avRows || []).forEach((av: any) => {
      const u = String(av?.image_url || '').trim();
      if (u && prizeJsonStr.includes(u)) {
        ensureEntry(u).inContestPrizes = true;
      }
    });

    setUsageByUrl(nextUsage);
  };

  useEffect(() => {
    fetchAvatarsAndLiveUsage();
  }, []);

  const handleSaveAvatar = async () => {
    if (!formData.name.trim() || !formData.imageUrl) {
      return alert('Avatar Name and Image are required.');
    }
    setIsSaving(true);
    try {
      const isFree = formData.accessTier === 'Free';
      const payload = {
        name: formData.name.trim(),
        tier: formData.accessTier,
        image_url: formData.imageUrl,
        is_free_starter: isFree,
        is_active: true
      };

      if (editingId) {
        const { error } = await supabase
          .from('avatars')
          .update(payload)
          .eq('id', editingId);
        if (error) throw error;
        alert('Avatar updated in Vault!');
      } else {
        const { error } = await supabase.from('avatars').insert([payload]);
        if (error) throw error;
        alert('Avatar added to Vault!');
      }

      setFormData({ name: '', imageUrl: '', accessTier: 'Exclusive' });
      setEditingId(null);
      fetchAvatarsAndLiveUsage();
      window.dispatchEvent(new Event('vaultUpdated'));
    } catch (e: any) {
      alert('Error saving avatar: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Cycles cleanly: Exclusive (Hype Box / Bundle) -> Free Starter -> PLUS Subscriber -> Exclusive
  const handleCycleAvatarTier = async (avatar: any) => {
    const currentTier = resolveAvatarTier(avatar);
    const nextTier: AvatarAccessTier =
      currentTier === 'Exclusive'
        ? 'Free'
        : currentTier === 'Free'
        ? 'Premium'
        : 'Exclusive';

    const url = String(avatar.image_url || '').trim();
    const usage = usageByUrl[url];
    const inLiveBundle = (usage?.bundles?.length || 0) > 0;

    if (nextTier === 'Free' && inLiveBundle) {
      const ok = window.confirm(
        `"${avatar.name}" is currently part of a live Collector Bundle (${usage.bundles.join(
          ', '
        )}). Make it a Free Starter for all users anyway?`
      );
      if (!ok) return;
    }

    setTogglingId(String(avatar.id));
    try {
      const nextIsFree = nextTier === 'Free';
      const { error } = await supabase
        .from('avatars')
        .update({
          tier: nextTier,
          is_free_starter: nextIsFree
        })
        .eq('id', avatar.id);
      if (error) throw error;

      setAvatars(prev =>
        prev.map(a =>
          a.id === avatar.id
            ? { ...a, tier: nextTier, is_free_starter: nextIsFree }
            : a
        )
      );
      if (editingId === avatar.id) {
        setFormData(prev => ({ ...prev, accessTier: nextTier }));
      }
      window.dispatchEvent(new Event('vaultUpdated'));
    } catch (e: any) {
      alert('Failed to update avatar tier: ' + e.message);
    } finally {
      setTogglingId(null);
    }
  };

  const handleEditClick = (avatar: any) => {
    setEditingId(avatar.id);
    setFormData({
      name: avatar.name || '',
      imageUrl: avatar.image_url || '',
      accessTier: resolveAvatarTier(avatar)
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData({ name: '', imageUrl: '', accessTier: 'Exclusive' });
  };

  const deleteAvatar = async (avatar: any) => {
    const url = String(avatar.image_url || '').trim();
    const equippedCount = equippedCountByUrl[url] || 0;
    const usage = usageByUrl[url];
    const usedPlaces = [
      ...(usage?.bundles || []),
      ...(usage?.hypeBoxes || []),
      ...(usage?.inContestPrizes ? ['Leaderboard Prizes'] : [])
    ];

    if (equippedCount > 0 || usedPlaces.length > 0) {
      const warnLines = [
        `HOLD ON! "${avatar.name}" is currently active:`,
        equippedCount > 0 ? `• Equipped by ${equippedCount} live user(s)` : '',
        usedPlaces.length > 0 ? `• Attached to: ${usedPlaces.join(', ')}` : '',
        '',
        'Deleting it from the Vault is NOT recommended. Type "DELETE" only if you are 100% sure:'
      ]
        .filter(Boolean)
        .join('\n');
      const challenge = window.prompt(warnLines);
      if (challenge?.trim().toUpperCase() !== 'DELETE') return;
    } else {
      if (!window.confirm(`Permanently delete unused avatar "${avatar.name}" from the Vault?`)) {
        return;
      }
    }

    await supabase.from('avatars').delete().eq('id', avatar.id);
    if (editingId === avatar.id) cancelEdit();
    fetchAvatarsAndLiveUsage();
    window.dispatchEvent(new Event('vaultUpdated'));
  };

  const counts = useMemo(() => {
    let free = 0;
    let plus = 0;
    let assigned = 0;
    let unused = 0;

    avatars.forEach(a => {
      const t = resolveAvatarTier(a);
      const u = usageByUrl[String(a.image_url || '').trim()];
      const isAssignedSomewhere =
        Boolean(u) &&
        (u.bundles.length > 0 || u.hypeBoxes.length > 0 || u.inContestPrizes);

      if (t === 'Free') free++;
      else if (t === 'Premium') plus++;
      else if (isAssignedSomewhere) assigned++;
      else unused++;
    });

    return { free, plus, assigned, unused };
  }, [avatars, usageByUrl]);

  const filteredAvatars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return avatars.filter(a => {
      if (q && !String(a.name || '').toLowerCase().includes(q)) return false;

      const t = resolveAvatarTier(a);
      const u = usageByUrl[String(a.image_url || '').trim()];
      const isAssignedSomewhere =
        Boolean(u) &&
        (u.bundles.length > 0 || u.hypeBoxes.length > 0 || u.inContestPrizes);

      if (vaultFilter === 'free') return t === 'Free';
      if (vaultFilter === 'plus') return t === 'Premium';
      if (vaultFilter === 'assigned') return t === 'Exclusive' && isAssignedSomewhere;
      if (vaultFilter === 'unused') return t === 'Exclusive' && !isAssignedSomewhere;
      return true;
    });
  }, [avatars, usageByUrl, vaultFilter, searchQuery]);

  return (
    <div className="space-y-6 animate-fade-in-up">
      {cropSourceImage && (
        <ThumbnailCropperModal
          imageUrl={cropSourceImage}
          uploadFolder="user-avatars"
          onCropComplete={(newUrl: any) => {
            setFormData(prev => ({ ...prev, imageUrl: newUrl }));
            setCropSourceImage(null);
          }}
          onCancel={() => setCropSourceImage(null)}
        />
      )}

      {/* UPLOAD & ADD TO VAULT SECTION */}
      <div
        className={`bg-zinc-900 border p-6 rounded-xl shadow-md transition-colors ${
          editingId ? 'border-[#fe9a00]' : 'border-zinc-800'
        }`}
      >
        <div className="flex justify-between items-center mb-6 border-b border-zinc-800 pb-4">
          <div>
            <h3 className="font-bold text-[#fe9a00] uppercase tracking-widest text-xs">
              {editingId ? `Editing Avatar: ${formData.name}` : 'Create New Character Avatar'}
            </h3>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mt-0.5">
              Choose whether this avatar is a Free Starter, a PLUS Subscriber Perk, or an Exclusive Drop for Hype Boxes &amp; Collector Bundles
            </p>
          </div>
          {editingId && (
            <button
              onClick={cancelEdit}
              className="text-[10px] font-black text-red-500 uppercase tracking-widest hover:text-white transition-colors bg-red-900/20 px-3 py-1.5 rounded cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-1 flex flex-col items-center gap-3">
            {formData.imageUrl ? (
              <>
                <div className="relative group/avatar w-full aspect-square max-w-[180px] mx-auto">
                  <img
                    src={formData.imageUrl}
                    className="w-full h-full object-cover rounded-full border-4 border-[#fe9a00]"
                    alt="Avatar Preview"
                  />
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, imageUrl: '' }))}
                    className="absolute top-1 right-1 p-1.5 rounded-full bg-black/80 text-zinc-300 hover:text-red-400 border border-zinc-700 cursor-pointer"
                    title="Clear Image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="w-full max-w-[180px]">
                  <Dropzone
                    label="Replace Image"
                    height="p-2.5 rounded-full"
                    folderPath="temp"
                    onUploadComplete={(url: any) => setCropSourceImage(url)}
                  />
                </div>
              </>
            ) : (
              <div className="w-full aspect-square max-w-[180px] mx-auto">
                <Dropzone
                  label={editingId ? '+ Replace Image' : '+ Upload & Crop'}
                  height="h-full min-h-[180px] rounded-full"
                  folderPath="temp"
                  onUploadComplete={(url: any) => setCropSourceImage(url)}
                />
              </div>
            )}
          </div>

          <div className="md:col-span-2 flex flex-col justify-center space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                Avatar Name
              </label>
              <input
                type="text"
                placeholder="e.g., Kareem Hooded or Zarqa Chibi"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-black border border-zinc-700 rounded-xl p-3.5 text-white font-bold focus:outline-none focus:border-[#fe9a00]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                Access Tier
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    {
                      id: 'Exclusive' as AvatarAccessTier,
                      title: '🎁 Exclusive Drop',
                      desc: 'Hype Boxes, Collector Bundles & Contest Prizes (Shows in Hype Haven)'
                    },
                    {
                      id: 'Premium' as AvatarAccessTier,
                      title: '👑 PLUS Perk',
                      desc: 'Unlocked in Profile Loadout for active Saturday AM+ subscribers'
                    },
                    {
                      id: 'Free' as AvatarAccessTier,
                      title: '🟢 Free Starter',
                      desc: 'Unlocked immediately for every registered Free & PLUS reader'
                    }
                  ]
                ).map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, accessTier: opt.id }))}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      formData.accessTier === opt.id
                        ? 'bg-[#fe9a00]/15 border-[#fe9a00] text-white shadow'
                        : 'bg-black border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-black uppercase tracking-wider text-white">
                      {opt.title}
                    </div>
                    <div className="text-[9.5px] font-bold text-zinc-400 mt-1 leading-snug">
                      {opt.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleSaveAvatar}
              disabled={isSaving || !formData.name.trim() || !formData.imageUrl}
              className={`w-full py-4 font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer ${
                isSaving || !formData.name.trim() || !formData.imageUrl
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  : 'bg-[#fe9a00] text-black hover:bg-white shadow-[0_0_15px_rgba(254,154,0,0.3)]'
              }`}
            >
              {isSaving ? 'SAVING...' : editingId ? 'UPDATE AVATAR IN VAULT' : 'ADD AVATAR TO VAULT'}
            </button>
          </div>
        </div>
      </div>

      {/* VAULT GALLERY WITH 5 CLEAR AUDIT TABS & LIVE ASSIGNMENT PILLS */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl shadow-md space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h3 className="font-bold text-[#fe9a00] uppercase tracking-widest text-xs">
              Avatar Vault Audit ({avatars.length} Total)
            </h3>
            <p className="text-[10px] font-bold text-zinc-400 mt-0.5">
              Click the bottom tier pill on any card to cycle: <strong className="text-amber-300">Exclusive Drop</strong> → <strong className="text-emerald-300">Free Starter</strong> → <strong className="text-purple-300">PLUS Perk</strong>. All Non-Free avatars are also eligible for Hype Box Mystery Rolls!
            </p>
          </div>

          <div className="relative w-full lg:w-60 shrink-0">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search avatar name..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-black border border-zinc-700 rounded-xl pl-8 pr-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00]"
            />
          </div>
        </div>

        {/* 5 AUDIT FILTER TABS */}
        <div className="flex flex-wrap gap-1.5 bg-black p-1.5 rounded-xl border border-zinc-800">
          <button
            type="button"
            onClick={() => setVaultFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-[9.5px] font-black uppercase tracking-wider cursor-pointer ${
              vaultFilter === 'all' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            All ({avatars.length})
          </button>
          <button
            type="button"
            onClick={() => setVaultFilter('free')}
            className={`px-3 py-1.5 rounded-lg text-[9.5px] font-black uppercase tracking-wider cursor-pointer ${
              vaultFilter === 'free'
                ? 'bg-emerald-400 text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            🟢 Free Starters ({counts.free})
          </button>
          <button
            type="button"
            onClick={() => setVaultFilter('plus')}
            className={`px-3 py-1.5 rounded-lg text-[9.5px] font-black uppercase tracking-wider cursor-pointer ${
              vaultFilter === 'plus'
                ? 'bg-purple-400 text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            👑 PLUS Perks ({counts.plus})
          </button>
          <button
            type="button"
            onClick={() => setVaultFilter('assigned')}
            className={`px-3 py-1.5 rounded-lg text-[9.5px] font-black uppercase tracking-wider cursor-pointer ${
              vaultFilter === 'assigned'
                ? 'bg-yellow-300 text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            🎁 In Bundles / Hype Boxes ({counts.assigned})
          </button>
          <button
            type="button"
            onClick={() => setVaultFilter('unused')}
            className={`px-3 py-1.5 rounded-lg text-[9.5px] font-black uppercase tracking-wider cursor-pointer ${
              vaultFilter === 'unused'
                ? 'bg-sky-400 text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            💤 Unused in Vault ({counts.unused})
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {filteredAvatars.map(avatar => {
            const url = String(avatar.image_url || '').trim();
            const tier = resolveAvatarTier(avatar);
            const usage = usageByUrl[url];
            const equippedCount = equippedCountByUrl[url] || 0;

            const inBundleName = usage?.bundles?.[0] || '';
            const inBoxName = usage?.hypeBoxes?.[0] || '';
            const inContest = Boolean(usage?.inContestPrizes);

            return (
              <div
                key={avatar.id}
                className={`bg-black border rounded-xl p-3 flex flex-col items-center justify-between text-center relative group transition-all ${
                  tier === 'Free'
                    ? 'border-emerald-500/40 hover:border-emerald-400'
                    : tier === 'Premium'
                    ? 'border-purple-500/45 hover:border-purple-400'
                    : inBundleName || inBoxName || inContest
                    ? 'border-yellow-400/50 hover:border-yellow-300'
                    : 'border-zinc-800 hover:border-sky-400/60'
                } ${
                  editingId === avatar.id
                    ? 'ring-2 ring-[#fe9a00] ring-offset-2 ring-offset-black'
                    : ''
                }`}
              >
                <button
                  onClick={() => deleteAvatar(avatar)}
                  className="absolute top-1.5 right-1.5 p-1 bg-black/80 text-zinc-500 hover:text-red-500 rounded opacity-0 group-hover:opacity-100 transition-opacity z-10 cursor-pointer"
                  title="Delete Avatar"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleEditClick(avatar)}
                  className="absolute top-1.5 left-1.5 px-2 py-0.5 bg-black/80 text-zinc-300 hover:text-[#fe9a00] text-[8px] font-black uppercase tracking-widest rounded opacity-0 group-hover:opacity-100 transition-opacity z-10 border border-zinc-700 hover:border-[#fe9a00] flex items-center gap-1 cursor-pointer"
                  title="Edit Avatar"
                >
                  <Edit3 className="w-2.5 h-2.5" /> Edit
                </button>

                <div className="flex flex-col items-center w-full">
                  <div className="relative mb-2">
                    <img
                      src={avatar.image_url}
                      alt={avatar.name}
                      className={`w-16 h-16 rounded-full object-cover border-2 transition-colors ${
                        tier === 'Free'
                          ? 'border-emerald-500/70'
                          : tier === 'Premium'
                          ? 'border-purple-400/80'
                          : 'border-yellow-400/70'
                      }`}
                    />
                    {equippedCount > 0 && (
                      <span
                        title={`Currently equipped by ${equippedCount} live user(s)`}
                        className="absolute -bottom-1 right-0 px-1.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-[7px] font-mono font-black text-zinc-200"
                      >
                        👤 {equippedCount}
                      </span>
                    )}
                  </div>

                  <h4 className="text-[10px] font-bold text-white leading-tight line-clamp-2 mb-1.5">
                    {avatar.name}
                  </h4>

                  {/* REAL-TIME WHERE-IS-IT-USED TAG */}
                  {tier === 'Exclusive' && (
                    <div className="w-full mb-2">
                      {inBundleName ? (
                        <span
                          title={`Included in live bundle: ${usage.bundles.join(', ')}`}
                          className="inline-flex items-center justify-center gap-1 w-full px-1.5 py-0.5 rounded bg-amber-950/80 border border-yellow-400/50 text-yellow-200 text-[7.5px] font-black uppercase truncate"
                        >
                          <Package className="w-2.5 h-2.5 shrink-0" /> {inBundleName}
                        </span>
                      ) : inBoxName ? (
                        <span
                          title={`Included in Hype Box: ${usage.hypeBoxes.join(', ')}`}
                          className="inline-flex items-center justify-center gap-1 w-full px-1.5 py-0.5 rounded bg-amber-950/60 border border-[#fe9a00]/40 text-amber-200 text-[7.5px] font-black uppercase truncate"
                        >
                          <Gift className="w-2.5 h-2.5 shrink-0" /> {inBoxName}
                        </span>
                      ) : inContest ? (
                        <span className="inline-flex items-center justify-center gap-1 w-full px-1.5 py-0.5 rounded bg-purple-950/70 border border-purple-400/50 text-purple-200 text-[7.5px] font-black uppercase truncate">
                          <Sparkles className="w-2.5 h-2.5 shrink-0" /> Contest Prize
                        </span>
                      ) : (
                        <span
                          title="Not pinned to a specific bundle yet — available for Hype Box Mystery Rolls!"
                          className="inline-flex items-center justify-center gap-1 w-full px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-sky-300 text-[7.5px] font-black uppercase truncate"
                        >
                          <Inbox className="w-2.5 h-2.5 shrink-0" /> Unused (Roll Pool)
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* 1-CLICK ACCESS TIER CYCLE BUTTON */}
                <button
                  type="button"
                  disabled={togglingId === String(avatar.id)}
                  onClick={() => handleCycleAvatarTier(avatar)}
                  className={`w-full py-1.5 px-2 rounded-lg text-[8px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    tier === 'Free'
                      ? 'bg-emerald-500/20 hover:bg-emerald-400 text-emerald-300 hover:text-black border border-emerald-500/50'
                      : tier === 'Premium'
                      ? 'bg-purple-500/20 hover:bg-purple-400 text-purple-200 hover:text-black border border-purple-400/50'
                      : 'bg-zinc-900 hover:bg-yellow-300 text-yellow-200 hover:text-black border border-yellow-400/40'
                  }`}
                  title="Click to cycle tier: Exclusive Drop -> Free Starter -> PLUS Perk"
                >
                  {tier === 'Free' ? (
                    <>
                      <Check className="w-2.5 h-2.5 shrink-0" /> Free Starter
                    </>
                  ) : tier === 'Premium' ? (
                    <>
                      <Crown className="w-2.5 h-2.5 shrink-0" /> PLUS Perk
                    </>
                  ) : (
                    <>
                      <Gift className="w-2.5 h-2.5 shrink-0" /> Exclusive Drop
                    </>
                  )}
                </button>
              </div>
            );
          })}

          {filteredAvatars.length === 0 && (
            <p className="col-span-full text-center text-zinc-500 text-xs py-10 uppercase tracking-widest font-bold">
              No avatars match this filter.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};