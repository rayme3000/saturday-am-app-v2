import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles, Plus, Trash2, Edit3, Package, Play, ShieldCheck, Layers, Check } from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import { MarvelSnap3DCard, TradingCardPackOpener, RARITY_META, type TradingCardItem } from '../Components/TradingCardPackOpener';

const DEFAULT_WRAPPER_URL = 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg';

export const TradingCardMaker: React.FC<{ Dropzone: any; setIsDirty?: (v: boolean) => void }> = ({ Dropzone, setIsDirty }) => {
  const { seriesList = [] } = useSeriesData();
  const [subView, setSubView] = useState<'cards' | 'packs'>('cards');
  const [cards, setCards] = useState<any[]>([]);
  const [packs, setPacks] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  // Card Form State
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [previewFlipped, setPreviewFlipped] = useState(false);
  const [cardForm, setCardForm] = useState({
    name: '',
    series_slug: '',
    rarity: 'rare' as 'common' | 'rare' | 'ultra_rare' | 'secret_foil',
    card_number: '001',
    front_image_url: '',
    popout_layer_url: '',
    back_image_url: '',
    pronoun: 'HE/HIM',
    height_label: "5'6\"",
    creator_name: '',
    first_appearance: 'SATURDAY AM #1',
    read_volume_label: 'READ THE STORY IN VOLUME 1!',
    character_bio: ''
  });

  // Booster Pack Form State
  const [editingPackId, setEditingPackId] = useState<string | null>(null);
  const [packForm, setPackForm] = useState({
    title: 'Series 1 Starter Booster Pack',
    description: 'Contains 5 random Saturday AM Trading Cards with 1 Guaranteed Rare or higher!',
    wrapper_image_url: DEFAULT_WRAPPER_URL,
    cards_per_pack: 5,
    price_dollars: '4.99',
    odds_common: 60,
    odds_rare: 28,
    odds_ultra_rare: 10,
    odds_secret_foil: 2,
    guarantee_rare_plus: true,
    pity_threshold: 10,
    dupe_hypes_common: 1,
    dupe_hypes_rare: 2,
    dupe_hypes_ultra: 5,
    card_pool_ids: [] as string[]
  });

  // Sandbox Pack Rip Test State
  const [testRipPack, setTestRipPack] = useState<{ title: string; wrapper: string; pulls: TradingCardItem[] } | null>(null);

  const fetchAll = useCallback(async () => {
    const [{ data: cData }, { data: pData }] = await Promise.all([
      supabase.from('trading_cards').select('*').order('created_at', { ascending: false }),
      supabase.from('trading_card_packs').select('*').order('created_at', { ascending: false })
    ]);
    if (cData) setCards(cData);
    if (pData) setPacks(pData);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardForm.name.trim() || !cardForm.front_image_url) {
      return alert('Please enter a Card Name and upload Front Card Artwork.');
    }
    setSaving(true);
    try {
      const matchedSeries = seriesList.find((s: any) => s.slug === cardForm.series_slug);
      const payload = {
        ...cardForm,
        name: cardForm.name.trim(),
        series_title: matchedSeries?.title || 'Saturday AM',
        popout_layer_url: cardForm.popout_layer_url || null,
        back_image_url: cardForm.back_image_url || null,
        is_active: true
      };
      if (editingCardId) {
        const { error } = await supabase.from('trading_cards').update(payload).eq('id', editingCardId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('trading_cards').insert([payload]);
        if (error) throw error;
      }
      setEditingCardId(null);
      setCardForm({
        name: '', series_slug: '', rarity: 'rare', card_number: '001', front_image_url: '', popout_layer_url: '', back_image_url: '',
        pronoun: 'HE/HIM', height_label: "5'6\"", creator_name: '', first_appearance: 'SATURDAY AM #1', read_volume_label: 'READ THE STORY IN VOLUME 1!', character_bio: ''
      });
      if (setIsDirty) setIsDirty(false);
      await fetchAll();
      alert('Trading Card saved to Vault!');
    } catch (err: any) {
      alert('Error saving trading card: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSavePack = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalOdds = Number(packForm.odds_common) + Number(packForm.odds_rare) + Number(packForm.odds_ultra_rare) + Number(packForm.odds_secret_foil);
    if (totalOdds !== 100) {
      return alert('Rarity drop rates must add up to exactly 100% (currently ' + totalOdds + '%).');
    }
    setSaving(true);
    try {
      const payload = {
        title: packForm.title.trim(),
        description: packForm.description.trim(),
        wrapper_image_url: packForm.wrapper_image_url || DEFAULT_WRAPPER_URL,
        cards_per_pack: Number(packForm.cards_per_pack) || 5,
        price_dollars: Number(packForm.price_dollars) || 4.99,
        odds_common: Number(packForm.odds_common),
        odds_rare: Number(packForm.odds_rare),
        odds_ultra_rare: Number(packForm.odds_ultra_rare),
        odds_secret_foil: Number(packForm.odds_secret_foil),
        guarantee_rare_plus: Boolean(packForm.guarantee_rare_plus),
        pity_threshold: Number(packForm.pity_threshold) || 10,
        dupe_hypes_common: Number(packForm.dupe_hypes_common) || 1,
        dupe_hypes_rare: Number(packForm.dupe_hypes_rare) || 2,
        dupe_hypes_ultra: Number(packForm.dupe_hypes_ultra) || 5,
        card_pool_ids: packForm.card_pool_ids.length > 0 ? packForm.card_pool_ids : cards.map(c => c.id),
        is_active: true
      };
      if (editingPackId) {
        const { error } = await supabase.from('trading_card_packs').update(payload).eq('id', editingPackId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('trading_card_packs').insert([payload]);
        if (error) throw error;
      }
      setEditingPackId(null);
      if (setIsDirty) setIsDirty(false);
      await fetchAll();
      alert('Booster Pack saved!');
    } catch (err: any) {
      alert('Error saving pack: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSimulatePackRip = (pack: any) => {
    const pool = cards.filter(c => !Array.isArray(pack.card_pool_ids) || pack.card_pool_ids.length === 0 || pack.card_pool_ids.includes(c.id));
    if (pool.length === 0) return alert('Create at least 1 Trading Card first to test pack opening!');
    const count = Math.max(1, Number(pack.cards_per_pack || 5));
    const pulls: TradingCardItem[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < count; i++) {
      const roll = Math.random() * 100;
      let targetRarity = 'common';
      if (roll < pack.odds_secret_foil) targetRarity = 'secret_foil';
      else if (roll < pack.odds_secret_foil + pack.odds_ultra_rare) targetRarity = 'ultra_rare';
      else if (roll < pack.odds_secret_foil + pack.odds_ultra_rare + pack.odds_rare || (i === count - 1 && pack.guarantee_rare_plus)) targetRarity = 'rare';
      const matchingRarity = pool.filter(c => c.rarity === targetRarity);
      const sourcePool = matchingRarity.length > 0 ? matchingRarity : pool;
      const picked = sourcePool[Math.floor(Math.random() * sourcePool.length)];
      const isDupe = seen.has(picked.id);
      seen.add(picked.id);
      pulls.push({
        ...picked,
        isDuplicate: isDupe,
        dupeHypesAwarded: picked.rarity === 'ultra_rare' || picked.rarity === 'secret_foil' ? pack.dupe_hypes_ultra : picked.rarity === 'rare' ? pack.dupe_hypes_rare : pack.dupe_hypes_common
      });
    }
    setTestRipPack({ title: pack.title, wrapper: pack.wrapper_image_url || DEFAULT_WRAPPER_URL, pulls });
  };

  const livePreviewCard: TradingCardItem = {
    id: 'preview',
    name: cardForm.name || 'SANO BENGOTE TAMASHII',
    series_title: seriesList.find((s: any) => s.slug === cardForm.series_slug)?.title || 'APPLE BLACK',
    rarity: cardForm.rarity,
    card_number: cardForm.card_number,
    front_image_url: cardForm.front_image_url || 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg',
    popout_layer_url: cardForm.popout_layer_url || undefined,
    back_image_url: cardForm.back_image_url || undefined,
    pronoun: cardForm.pronoun,
    height_label: cardForm.height_label,
    creator_name: cardForm.creator_name || 'Odunze Oguguo (Whyt Manga)',
    first_appearance: cardForm.first_appearance,
    read_volume_label: cardForm.read_volume_label,
    character_bio: cardForm.character_bio || 'Brave, kind, and a bit socially awkward, Sano is destined to be the TRINITY.'
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl max-w-6xl space-y-6 text-white animate-fade-in">
      {testRipPack && (
        <TradingCardPackOpener
          isOpen={true}
          packTitle={testRipPack.title}
          wrapperImageUrl={testRipPack.wrapper}
          pulledCards={testRipPack.pulls}
          onClose={() => setTestRipPack(null)}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9px] font-black uppercase tracking-widest">
            🧪 STAGING SANDBOX • COLLECTIBLE TRADING CARDS
          </span>
          <h2 className="text-xl font-black uppercase italic tracking-wider text-[#fe9a00] mt-1">
            Trading Card &amp; Booster Pack Studio
          </h2>
        </div>

        <div className="flex gap-2 bg-black p-1 rounded-xl border border-zinc-800">
          <button
            type="button"
            onClick={() => setSubView('cards')}
            className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer ${subView === 'cards' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'}`}
          >
            1. Card Vault ({cards.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('packs')}
            className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer ${subView === 'packs' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'}`}
          >
            2. Booster Packs &amp; RNG ({packs.length})
          </button>
        </div>
      </div>

      {subView === 'cards' ? (
        <div className="space-y-8">
          <form onSubmit={handleSaveCard} className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-black border border-zinc-800 rounded-2xl p-5">
            <div className="lg:col-span-7 space-y-4">
              <h3 className="text-xs font-black uppercase tracking-widest text-[#fe9a00]">
                {editingCardId ? 'Edit Trading Card' : 'Create New 3D Trading Card'}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">Character / Card Name *</label>
                  <input type="text" required value={cardForm.name} onChange={e => setCardForm({ ...cardForm, name: e.target.value })} placeholder="e.g. Sano Bengote Tamashii" className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white" />
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">Card #</label>
                  <input type="text" value={cardForm.card_number} onChange={e => setCardForm({ ...cardForm, card_number: e.target.value })} placeholder="001" className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-mono font-black text-[#fe9a00]" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">Series</label>
                  <select value={cardForm.series_slug} onChange={e => setCardForm({ ...cardForm, series_slug: e.target.value })} className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white">
                    <option value="">-- Select Series --</option>
                    {seriesList.map((s: any) => (<option key={s.slug} value={s.slug}>{s.title}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">Rarity Tier</label>
                  <select value={cardForm.rarity} onChange={e => setCardForm({ ...cardForm, rarity: e.target.value as any })} className="w-full bg-zinc-900 border border-[#fe9a00]/60 rounded-xl px-3 py-2.5 text-xs font-black text-[#fe9a00]">
                    <option value="common">Common (Standard)</option>
                    <option value="rare">Rare (Blue Holo)</option>
                    <option value="ultra_rare">Ultra Rare (Gold Shimmer)</option>
                    <option value="secret_foil">Secret Foil (Prismatic 3D)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">1. Front Card Art *</label>
                  <Dropzone label={cardForm.front_image_url ? '✓ Replace Front Art' : '+ Upload Front Art'} height="p-3" folderPath="trading-cards" onUploadComplete={(url: string) => setCardForm({ ...cardForm, front_image_url: url })} />
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-cyan-400 mb-1">2. Optional 3D Pop-Out PNG</label>
                  <Dropzone label={cardForm.popout_layer_url ? '✓ Replace Pop-Out' : '+ Pop-Out Layer'} height="p-3" folderPath="trading-cards" onUploadComplete={(url: string) => setCardForm({ ...cardForm, popout_layer_url: url })} />
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-purple-400 mb-1">3. Optional Custom Back Art</label>
                  <Dropzone label={cardForm.back_image_url ? '✓ Replace Back Art' : '+ Upload Back Art'} height="p-3" folderPath="trading-cards" onUploadComplete={(url: string) => setCardForm({ ...cardForm, back_image_url: url })} />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-zinc-800">
                <input type="text" placeholder="Pronoun (HE/HIM)" value={cardForm.pronoun} onChange={e => setCardForm({ ...cardForm, pronoun: e.target.value })} className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs font-bold text-white" />
                <input type="text" placeholder="Height (e.g. 5ft 6in)" value={cardForm.height_label} onChange={e => setCardForm({ ...cardForm, height_label: e.target.value })} className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs font-bold text-white" />
                <input type="text" placeholder="Creator Name" value={cardForm.creator_name} onChange={e => setCardForm({ ...cardForm, creator_name: e.target.value })} className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs font-bold text-white" />
                <input type="text" placeholder="1st Issue (SAT AM #1)" value={cardForm.first_appearance} onChange={e => setCardForm({ ...cardForm, first_appearance: e.target.value })} className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs font-bold text-white" />
              </div>

              <textarea rows={2} placeholder="Character Bio (shown on Quarto-style card back when flipped)..." value={cardForm.character_bio} onChange={e => setCardForm({ ...cardForm, character_bio: e.target.value })} className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white" />

              <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs cursor-pointer">
                {saving ? 'Saving...' : editingCardId ? 'Update Trading Card' : '+ Save Trading Card to Vault'}
              </button>
            </div>

            {/* LIVE MARVEL SNAP 3D TILT & FLIP PREVIEW */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between w-full">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">Live 3D Tilt &amp; Flip Preview</span>
                <button type="button" onClick={() => setPreviewFlipped(f => !f)} className="px-3 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-[9px] font-black uppercase text-white cursor-pointer">
                  {previewFlipped ? 'Show Front' : 'Flip to Back'}
                </button>
              </div>
              <div className="w-56 sm:w-64">
                <MarvelSnap3DCard card={livePreviewCard} isFlipped={previewFlipped} onToggleFlip={() => setPreviewFlipped(f => !f)} />
              </div>
            </div>
          </form>

          {/* SAVED CARDS GRID */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4">
            {cards.map(c => (
              <div key={c.id} className="bg-black border border-zinc-800 rounded-2xl p-2.5 space-y-2">
                <MarvelSnap3DCard card={c} compact />
                <div className="flex items-center justify-between gap-1 px-1">
                  <span className="text-[10px] font-black text-white truncate">{c.name}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => { setEditingCardId(c.id); setCardForm({ ...cardForm, ...c }); }} className="p-1 text-zinc-400 hover:text-[#fe9a00] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={async () => { if (window.confirm('Delete card?')) { await supabase.from('trading_cards').delete().eq('id', c.id); fetchAll(); } }} className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <form onSubmit={handleSavePack} className="bg-black border border-zinc-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                <Package className="w-4 h-4" /> Booster Pack &amp; Fair RNG Configurator
              </h3>
              <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Odds Must Total 100% • Dupes Convert to Vaulted Hypes
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">Booster Pack Title *</label>
                <input type="text" required value={packForm.title} onChange={e => setPackForm({ ...packForm, title: e.target.value })} className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white" />
              </div>
              <div>
                <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">Cards Per Pack</label>
                <input type="number" min={1} max={10} value={packForm.cards_per_pack} onChange={e => setPackForm({ ...packForm, cards_per_pack: Number(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-black text-[#fe9a00]" />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[9px] font-black uppercase text-zinc-300 mb-1">Common %</label>
                <input type="number" min={0} max={100} value={packForm.odds_common} onChange={e => setPackForm({ ...packForm, odds_common: Number(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-black text-white" />
              </div>
              <div>
                <label className="block text-[9px] font-black uppercase text-sky-400 mb-1">Rare %</label>
                <input type="number" min={0} max={100} value={packForm.odds_rare} onChange={e => setPackForm({ ...packForm, odds_rare: Number(e.target.value) })} className="w-full bg-zinc-900 border border-sky-500/40 rounded-lg px-3 py-2 text-xs font-black text-sky-300" />
              </div>
              <div>
                <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">Ultra Rare %</label>
                <input type="number" min={0} max={100} value={packForm.odds_ultra_rare} onChange={e => setPackForm({ ...packForm, odds_ultra_rare: Number(e.target.value) })} className="w-full bg-zinc-900 border border-[#fe9a00]/40 rounded-lg px-3 py-2 text-xs font-black text-[#fe9a00]" />
              </div>
              <div>
                <label className="block text-[9px] font-black uppercase text-fuchsia-400 mb-1">Secret Foil %</label>
                <input type="number" min={0} max={100} value={packForm.odds_secret_foil} onChange={e => setPackForm({ ...packForm, odds_secret_foil: Number(e.target.value) })} className="w-full bg-zinc-900 border border-fuchsia-500/40 rounded-lg px-3 py-2 text-xs font-black text-fuchsia-300" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
              <label className="flex items-center gap-2 text-[10px] font-black uppercase text-emerald-300 cursor-pointer">
                <input type="checkbox" checked={packForm.guarantee_rare_plus} onChange={e => setPackForm({ ...packForm, guarantee_rare_plus: e.target.checked })} className="accent-[#fe9a00]" />
                <span>Guarantee 1+ Rare/Pack</span>
              </label>
              <div>
                <label className="block text-[8px] font-black uppercase text-zinc-400">Common Dupe Hypes</label>
                <input type="number" min={0} value={packForm.dupe_hypes_common} onChange={e => setPackForm({ ...packForm, dupe_hypes_common: Number(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-yellow-300" />
              </div>
              <div>
                <label className="block text-[8px] font-black uppercase text-zinc-400">Rare Dupe Hypes</label>
                <input type="number" min={0} value={packForm.dupe_hypes_rare} onChange={e => setPackForm({ ...packForm, dupe_hypes_rare: Number(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-yellow-300" />
              </div>
              <div>
                <label className="block text-[8px] font-black uppercase text-zinc-400">Ultra/Foil Dupe Hypes</label>
                <input type="number" min={0} value={packForm.dupe_hypes_ultra} onChange={e => setPackForm({ ...packForm, dupe_hypes_ultra: Number(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-yellow-300" />
              </div>
            </div>

            <div>
              <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">Foil Wrapper Art</label>
              <Dropzone label="+ Upload Foil Pack Wrapper Image" height="p-3" folderPath="trading-cards" onUploadComplete={(url: string) => setPackForm({ ...packForm, wrapper_image_url: url })} />
            </div>

            <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs cursor-pointer">
              {saving ? 'Saving...' : '+ Save Booster Pack'}
            </button>
          </form>

          <div className="space-y-3">
            {packs.map(pk => (
              <div key={pk.id} className="bg-black border border-zinc-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img src={pk.wrapper_image_url} alt={pk.title} className="w-12 h-16 object-cover rounded-lg border border-[#fe9a00]" />
                  <div>
                    <h4 className="text-sm font-black uppercase text-white">{pk.title}</h4>
                    <p className="text-[10px] font-bold text-zinc-400">
                      {pk.cards_per_pack} Cards • Odds: {pk.odds_common}% C / {pk.odds_rare}% R / {pk.odds_ultra_rare}% UR / {pk.odds_secret_foil}% SF
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSimulatePackRip(pk)}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-white text-black font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-black" /> Test Foil Pack Rip-Open
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};