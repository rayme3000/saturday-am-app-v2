import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  Package,
  Play,
  ShieldCheck,
  ArrowUp,
  ArrowDown,
  Move,
  Sparkles,
  Eye,
  EyeOff,
  Lock,
  RotateCcw
} from 'lucide-react';
import { supabase } from '../supabase';
import { useSeriesData } from '../userSeriesData';
import {
  MarvelSnap3DCard,
  TradingCardPackOpener,
  type TradingCardItem,
  type CardLayerItem,
  type CardTitleConfig
} from '../Components/TradingCardPackOpener';

const DEFAULT_WRAPPER_URL = 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg';

const CARD_SET_PRESETS = [
  'Saturday AM Manga Set',
  'Saturday AM Classic Cover Set',
  'Saturday AM March Art Madness 2027 Set',
  'Saturday Wars Cosmic Set',
  'Saturday AM Short Story Set',
  'Clock Striker Set',
  'Apple Black Set'
];

const DEFAULT_TITLE_CONFIG: CardTitleConfig = {
  text: '',
  show_text: true,
  x: 50,
  y: 86,
  scale: 100,
  fill_color: '#facc15',
  stroke_color: '#000000'
};

export const TradingCardMaker: React.FC<{ Dropzone: any; setIsDirty?: (v: boolean) => void }> = ({ Dropzone, setIsDirty }) => {
  const { seriesList = [] } = useSeriesData();
  const [subView, setSubView] = useState<'cards' | 'packs'>('cards');
  const [cards, setCards] = useState<any[]>([]);
  const [packs, setPacks] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  // Studio Interactive Mode ('drag' to position layers on canvas, 'tilt' to test 3D parallax)
  const [previewMode, setPreviewMode] = useState<'drag' | 'tilt'>('drag');
  const [activeTargetId, setActiveTargetId] = useState<string>('title');

  // Single-Sided Multi-Layer Card Form State
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardName, setCardName] = useState('');
  const [setName, setSetName] = useState('Saturday AM Manga Set');
  const [seriesSlug, setSeriesSlug] = useState('');
  const [rarity, setRarity] = useState<'common' | 'rare' | 'ultra_rare' | 'secret_foil'>('rare');
  const [cardNumber, setCardNumber] = useState('001');
  const [bgImageUrl, setBgImageUrl] = useState('');
  const [bgZoom, setBgZoom] = useState<number>(106);
  const [layers, setLayers] = useState<CardLayerItem[]>([]);
  const [titleConfig, setTitleConfig] = useState<CardTitleConfig>({ ...DEFAULT_TITLE_CONFIG });

  // Booster Pack Form State ($1.99 for 3 cards default; Hypes NEVER purchase packs)
  const [editingPackId, setEditingPackId] = useState<string | null>(null);
  const [packForm, setPackForm] = useState({
    title: 'Saturday AM Manga Set Booster (3 Cards)',
    set_name: 'Saturday AM Manga Set',
    description: 'Contains 3 random Manga Panel 3D Trading Cards! Duplicates automatically exchange for Vaulted Hypes.',
    wrapper_image_url: DEFAULT_WRAPPER_URL,
    cards_per_pack: 3,
    price_dollars: '1.99',
    odds_common: 60,
    odds_rare: 28,
    odds_ultra_rare: 10,
    odds_secret_foil: 2,
    guarantee_rare_plus: true,
    pity_threshold: 10,
    dupe_hypes_common: 1,
    dupe_hypes_rare: 2,
    dupe_hypes_ultra: 4,
    dupe_hypes_secret: 8,
    card_pool_ids: [] as string[]
  });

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

  const handleAddLayer = (uploadedUrl: string) => {
    if (!uploadedUrl) return;
    const nextIdx = layers.length + 1;
    const newLayer: CardLayerItem = {
      id: 'layer_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      name: nextIdx === 1 ? 'Character Cutout' : 'FX / Prop Layer #' + nextIdx,
      image_url: uploadedUrl,
      x: 50,
      y: 48,
      scale: 105,
      depth: Math.min(60, 20 + nextIdx * 10),
      hidden: false,
      break_frame: 'auto'
    };
    setLayers(prev => [...prev, newLayer]);
    setActiveTargetId(newLayer.id);
    setPreviewMode('drag');
    if (setIsDirty) setIsDirty(true);
  };

  const moveLayerOrder = (index: number, direction: 'up' | 'down') => {
    setLayers(prev => {
      const next = [...prev];
      const targetIdx = direction === 'up' ? index + 1 : index - 1;
      if (targetIdx < 0 || targetIdx >= next.length) return prev;
      const temp = next[index];
      next[index] = next[targetIdx];
      next[targetIdx] = temp;
      return next;
    });
    if (setIsDirty) setIsDirty(true);
  };

  const updateLayer = (id: string, patch: Partial<CardLayerItem>) => {
    setLayers(prev => prev.map(l => (l.id === id ? { ...l, ...patch } : l)));
    if (setIsDirty) setIsDirty(true);
  };

  const handleDragTargetMove = (targetId: string, nextX: number, nextY: number) => {
    if (targetId === 'title') {
      setTitleConfig(prev => ({ ...prev, x: nextX, y: nextY }));
    } else {
      setLayers(prev => prev.map(l => (l.id === targetId ? { ...l, x: nextX, y: nextY } : l)));
    }
    if (setIsDirty) setIsDirty(true);
  };

  const resetCardBuilder = () => {
    setEditingCardId(null);
    setCardName('');
    setSeriesSlug('');
    setRarity('rare');
    setCardNumber(String(cards.length + 1).padStart(3, '0'));
    setBgImageUrl('');
    setBgZoom(106);
    setLayers([]);
    setTitleConfig({ ...DEFAULT_TITLE_CONFIG });
    setActiveTargetId('title');
  };

  const loadCardForEdit = (c: any) => {
    setEditingCardId(c.id);
    setCardName(c.name || '');
    setSetName(c.set_name || 'Saturday AM Manga Set');
    setSeriesSlug(c.series_slug || '');
    setRarity(c.rarity || 'rare');
    setCardNumber(c.card_number || '001');
    setBgImageUrl(c.front_image_url || '');
    setBgZoom(Number(c.bg_zoom || 106));
    if (Array.isArray(c.layers) && c.layers.length > 0) {
      setLayers(c.layers);
    } else if (c.popout_layer_url) {
      setLayers([{
        id: 'layer_popout',
        name: 'Character Cutout',
        image_url: c.popout_layer_url,
        x: 50,
        y: 50,
        scale: 105,
        depth: 28,
        break_frame: 'auto'
      }]);
    } else {
      setLayers([]);
    }
    setTitleConfig({ ...DEFAULT_TITLE_CONFIG, ...(c.title_config || {}) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardName.trim() || !bgImageUrl) {
      return alert('Please enter a Character/Card Name and upload the Locked Background Layer.');
    }
    setSaving(true);
    try {
      const matchedSeries = seriesList.find((s: any) => s.slug === seriesSlug);
      const payload = {
        name: cardName.trim(),
        set_name: setName.trim() || 'Saturday AM Manga Set',
        series_slug: seriesSlug || null,
        series_title: matchedSeries?.title || 'Saturday AM',
        rarity,
        card_number: cardNumber.trim() || '001',
        front_image_url: bgImageUrl,
        bg_zoom: bgZoom,
        popout_layer_url: layers[0]?.image_url || null,
        layers,
        title_config: {
          ...titleConfig,
          text: titleConfig.text.trim() || cardName.trim()
        },
        is_active: true
      };
      if (editingCardId) {
        const { error } = await supabase.from('trading_cards').update(payload).eq('id', editingCardId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('trading_cards').insert([payload]);
        if (error) throw error;
      }
      resetCardBuilder();
      if (setIsDirty) setIsDirty(false);
      await fetchAll();
      alert('Single-Sided 3D Manga Panel Card saved to Vault!');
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
      return alert('Rarity drop rates must total 100% (currently ' + totalOdds + '%).');
    }
    setSaving(true);
    try {
      const setFilteredCardIds = cards
        .filter(c => !packForm.set_name || c.set_name === packForm.set_name)
        .map(c => c.id);
      const payload = {
        title: packForm.title.trim(),
        set_name: packForm.set_name,
        description: packForm.description.trim(),
        wrapper_image_url: packForm.wrapper_image_url || DEFAULT_WRAPPER_URL,
        cards_per_pack: Math.max(1, Number(packForm.cards_per_pack) || 3),
        price_dollars: Math.max(0.99, Number(packForm.price_dollars) || 1.99),
        odds_common: Number(packForm.odds_common),
        odds_rare: Number(packForm.odds_rare),
        odds_ultra_rare: Number(packForm.odds_ultra_rare),
        odds_secret_foil: Number(packForm.odds_secret_foil),
        guarantee_rare_plus: Boolean(packForm.guarantee_rare_plus),
        pity_threshold: Number(packForm.pity_threshold) || 10,
        dupe_hypes_common: Number(packForm.dupe_hypes_common) || 1,
        dupe_hypes_rare: Number(packForm.dupe_hypes_rare) || 2,
        dupe_hypes_ultra: Number(packForm.dupe_hypes_ultra) || 4,
        dupe_hypes_secret: Number(packForm.dupe_hypes_secret) || 8,
        card_pool_ids: packForm.card_pool_ids.length > 0 ? packForm.card_pool_ids : (setFilteredCardIds.length > 0 ? setFilteredCardIds : cards.map(c => c.id)),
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
    const effectivePool = pool.length > 0 ? pool : cards;
    if (effectivePool.length === 0) return alert('Create at least 1 Trading Card first to test pack opening!');

    const count = Math.max(1, Number(pack.cards_per_pack || 3));
    const pulls: TradingCardItem[] = [];
    const seen = new Set<string>();

    for (let i = 0; i < count; i++) {
      const roll = Math.random() * 100;
      let rolledRarity: 'common' | 'rare' | 'ultra_rare' | 'secret_foil' = 'common';
      if (roll < pack.odds_secret_foil) rolledRarity = 'secret_foil';
      else if (roll < pack.odds_secret_foil + pack.odds_ultra_rare) rolledRarity = 'ultra_rare';
      else if (roll < pack.odds_secret_foil + pack.odds_ultra_rare + pack.odds_rare || (i === count - 1 && pack.guarantee_rare_plus)) rolledRarity = 'rare';

      const exactPool = effectivePool.filter(c => c.rarity === rolledRarity);
      const sourcePool = exactPool.length > 0 ? exactPool : effectivePool;
      const picked = sourcePool[Math.floor(Math.random() * sourcePool.length)];
      const isDupe = seen.has(picked.id);
      seen.add(picked.id);

      const dupeReward =
        rolledRarity === 'secret_foil' ? (pack.dupe_hypes_secret ?? 8) :
        rolledRarity === 'ultra_rare' ? (pack.dupe_hypes_ultra ?? 4) :
        rolledRarity === 'rare' ? (pack.dupe_hypes_rare ?? 2) :
        (pack.dupe_hypes_common ?? 1);

      pulls.push({
        ...picked,
        rarity: rolledRarity,
        isDuplicate: isDupe,
        dupeHypesAwarded: dupeReward
      });
    }
    setTestRipPack({ title: pack.title, wrapper: pack.wrapper_image_url || DEFAULT_WRAPPER_URL, pulls });
  };

  const activeSelectedLayer = layers.find(l => l.id === activeTargetId) || null;

  const livePreviewCard: TradingCardItem = {
    id: 'preview',
    name: cardName || 'SANO',
    set_name: setName,
    rarity,
    card_number: cardNumber,
    front_image_url: bgImageUrl || 'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/homepage-graphic-assets/AM%20App%20load%20screen.jpg',
    bg_zoom: bgZoom,
    layers,
    title_config: {
      ...titleConfig,
      text: titleConfig.text || cardName || 'SANO'
    }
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
            🧪 STAGING SANDBOX • MANGA PANEL 3D PARALLAX CARDS
          </span>
          <h2 className="text-xl font-black uppercase italic tracking-wider text-[#fe9a00] mt-1">
            Trading Card &amp; Booster Pack Studio
          </h2>
          <p className="text-[10px] font-bold text-zinc-400">
            Single-sided Marvel Snap style • Locked BG + Reorderable Parallax Layers • Rarity Frame-Break Progression
          </p>
        </div>

        <div className="flex gap-2 bg-black p-1 rounded-xl border border-zinc-800">
          <button
            type="button"
            onClick={() => setSubView('cards')}
            className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer ${subView === 'cards' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'}`}
          >
            1. Layered Card Builder ({cards.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('packs')}
            className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer ${subView === 'packs' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'}`}
          >
            2. Booster Packs ($1.99 / 3) ({packs.length})
          </button>
        </div>
      </div>

      {subView === 'cards' ? (
        <div className="space-y-8">
          <form onSubmit={handleSaveCard} className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-black border border-zinc-800 rounded-2xl p-5 items-start">
            {/* LEFT: MULTI-LAYER BUILDER CONTROLS */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-widest text-[#fe9a00]">
                  {editingCardId ? 'Editing Layered Card' : 'Build Single-Sided Parallax Card'}
                </h3>
                {editingCardId && (
                  <button type="button" onClick={resetCardBuilder} className="text-[10px] font-black uppercase text-red-400 hover:text-white cursor-pointer">
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">Character / Card Name *</label>
                  <input type="text" required value={cardName} onChange={e => setCardName(e.target.value)} placeholder="e.g. Sano" className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white" />
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">Card #</label>
                  <input type="text" value={cardNumber} onChange={e => setCardNumber(e.target.value)} placeholder="001" className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono font-black text-[#fe9a00]" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">Card Set</label>
                  <input type="text" list="card-sets-datalist" value={setName} onChange={e => setSetName(e.target.value)} className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white" />
                  <datalist id="card-sets-datalist">
                    {CARD_SET_PRESETS.map(s => (<option key={s} value={s} />))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">Series</label>
                  <select value={seriesSlug} onChange={e => setSeriesSlug(e.target.value)} className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white">
                    <option value="">-- Select Series --</option>
                    {seriesList.map((s: any) => (<option key={s.slug} value={s.slug}>{s.title}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">Rarity &amp; Frame-Break</label>
                  <select value={rarity} onChange={e => setRarity(e.target.value as any)} className="w-full bg-zinc-900 border border-[#fe9a00] rounded-xl px-3 py-2 text-xs font-black text-[#fe9a00]">
                    <option value="common">Common (Inside Manga Panel)</option>
                    <option value="rare">Rare (Name Breaks Panel)</option>
                    <option value="ultra_rare">Ultra Rare (Art + Name Break Panel)</option>
                    <option value="secret_foil">Chase Foil (Full Break + Sparkles)</option>
                  </select>
                </div>
              </div>

              {/* LOCKED BACKGROUND LAYER */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#fe9a00]" /> Base Layer 0: Locked Background Panel Art *
                  </span>
                  <span className="text-[9px] font-bold text-zinc-500">Zoom: {bgZoom}%</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <Dropzone
                    label={bgImageUrl ? '✓ Replace Background Art' : '+ Upload Locked BG Art'}
                    height="p-2.5"
                    folderPath="trading-cards"
                    onUploadComplete={(url: string) => setBgImageUrl(url)}
                  />
                  <input
                    type="range"
                    min={100}
                    max={160}
                    value={bgZoom}
                    onChange={e => setBgZoom(Number(e.target.value))}
                    className="w-full accent-[#fe9a00]"
                  />
                </div>
              </div>

              {/* ADD & REORDER PARALLAX LAYERS */}
              <div className="bg-zinc-950 border border-[#fe9a00]/50 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00] flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" /> Parallax PNG Layers ({layers.length}) — Drag on Card or Reorder
                  </span>
                  <div className="w-56">
                    <Dropzone
                      label="+ Add Parallax PNG Layer"
                      height="p-2"
                      folderPath="trading-cards"
                      onUploadComplete={handleAddLayer}
                    />
                  </div>
                </div>

                {layers.length === 0 ? (
                  <p className="text-[10px] text-zinc-500 font-bold text-center py-3">
                    Upload transparent character cutouts, foreground energy slashes, or logo PNGs above — each layer parallaxes independently!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {[...layers].map((layer, idx) => {
                      const isSelected = activeTargetId === layer.id;
                      return (
                        <div
                          key={layer.id}
                          onClick={() => { setActiveTargetId(layer.id); setPreviewMode('drag'); }}
                          className={`p-2.5 rounded-xl border transition-all cursor-pointer ${isSelected ? 'bg-zinc-900 border-[#fe9a00]' : 'bg-black border-zinc-800 hover:border-zinc-700'}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <img src={layer.image_url} alt="" className="w-8 h-8 rounded object-contain bg-zinc-950 border border-zinc-700 shrink-0" />
                              <input
                                type="text"
                                value={layer.name}
                                onClick={e => e.stopPropagation()}
                                onChange={e => updateLayer(layer.id, { name: e.target.value })}
                                className="bg-transparent text-xs font-black text-white focus:outline-none border-b border-transparent focus:border-[#fe9a00] w-full"
                              />
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button type="button" title="Move Forward (Higher Z)" disabled={idx === layers.length - 1} onClick={e => { e.stopPropagation(); moveLayerOrder(idx, 'up'); }} className="p-1 rounded bg-zinc-800 text-zinc-300 hover:text-white disabled:opacity-30 cursor-pointer">
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button type="button" title="Send Backward (Lower Z)" disabled={idx === 0} onClick={e => { e.stopPropagation(); moveLayerOrder(idx, 'down'); }} className="p-1 rounded bg-zinc-800 text-zinc-300 hover:text-white disabled:opacity-30 cursor-pointer">
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button type="button" onClick={e => { e.stopPropagation(); updateLayer(layer.id, { hidden: !layer.hidden }); }} className="p-1 rounded bg-zinc-800 text-zinc-300 hover:text-[#fe9a00] cursor-pointer">
                                {layer.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                              <button type="button" onClick={e => { e.stopPropagation(); setLayers(prev => prev.filter(x => x.id !== layer.id)); }} className="p-1 rounded bg-zinc-800 text-zinc-500 hover:text-red-400 cursor-pointer">
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {isSelected && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2.5 mt-2 border-t border-zinc-800" onClick={e => e.stopPropagation()}>
                              <div>
                                <span className="text-[8px] font-black uppercase text-zinc-400 block">Size ({layer.scale}%)</span>
                                <input type="range" min={25} max={220} value={layer.scale} onChange={e => updateLayer(layer.id, { scale: Number(e.target.value) })} className="w-full accent-[#fe9a00]" />
                              </div>
                              <div>
                                <span className="text-[8px] font-black uppercase text-cyan-400 block">3D Parallax Depth ({layer.depth})</span>
                                <input type="range" min={5} max={65} value={layer.depth} onChange={e => updateLayer(layer.id, { depth: Number(e.target.value) })} className="w-full accent-cyan-400" />
                              </div>
                              <div>
                                <span className="text-[8px] font-black uppercase text-zinc-400 block">Panel Border Rule</span>
                                <select value={layer.break_frame || 'auto'} onChange={e => updateLayer(layer.id, { break_frame: e.target.value as any })} className="w-full bg-black border border-zinc-700 rounded px-1.5 py-1 text-[9px] font-black text-[#fe9a00]">
                                  <option value="auto">Auto by Rarity</option>
                                  <option value="always">Always Break Panel</option>
                                  <option value="inside">Stay Inside Panel</option>
                                </select>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* POP-OUT SHONEN CHARACTER NAMEPLATE */}
              <div
                onClick={() => { setActiveTargetId('title'); setPreviewMode('drag'); }}
                className={`bg-zinc-950 border rounded-xl p-3.5 space-y-2.5 cursor-pointer ${activeTargetId === 'title' ? 'border-[#fe9a00]' : 'border-zinc-800'}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#fe9a00]">
                    Pop-Out Character Nameplate (Breaks Panel on Rare+)
                  </span>
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); setTitleConfig(prev => ({ ...prev, show_text: !prev.show_text })); }}
                    className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[9px] font-black uppercase text-zinc-200 cursor-pointer"
                  >
                    {titleConfig.show_text ? 'Visible' : 'Hidden (Using PNG Logo)'}
                  </button>
                </div>
                {titleConfig.show_text && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-center" onClick={e => e.stopPropagation()}>
                    <input
                      type="text"
                      placeholder={cardName || 'Display Title'}
                      value={titleConfig.text}
                      onChange={e => setTitleConfig(prev => ({ ...prev, text: e.target.value }))}
                      className="col-span-2 bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-white"
                    />
                    <div className="flex items-center gap-1.5">
                      <span className="text-[8px] font-black uppercase text-zinc-400">Fill</span>
                      <input type="color" value={titleConfig.fill_color} onChange={e => setTitleConfig(prev => ({ ...prev, fill_color: e.target.value }))} className="w-7 h-7 bg-transparent border-0 cursor-pointer" />
                      <span className="text-[8px] font-black uppercase text-zinc-400">Ink</span>
                      <input type="color" value={titleConfig.stroke_color} onChange={e => setTitleConfig(prev => ({ ...prev, stroke_color: e.target.value }))} className="w-7 h-7 bg-transparent border-0 cursor-pointer" />
                    </div>
                    <div>
                      <span className="text-[8px] font-black uppercase text-zinc-400 block">Scale ({titleConfig.scale}%)</span>
                      <input type="range" min={60} max={160} value={titleConfig.scale} onChange={e => setTitleConfig(prev => ({ ...prev, scale: Number(e.target.value) }))} className="w-full accent-[#fe9a00]" />
                    </div>
                  </div>
                )}
              </div>

              <button type="submit" disabled={saving} className="w-full py-3.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black font-black uppercase tracking-widest text-xs cursor-pointer shadow-[0_0_20px_rgba(254,154,0,0.3)]">
                {saving ? 'Saving...' : editingCardId ? 'Update Layered Card' : '+ Save Layered Card to Vault'}
              </button>
            </div>

            {/* RIGHT: INTERACTIVE CANVAS DRAG & 3D PARALLAX STAGE */}
            <div className="lg:col-span-5 flex flex-col items-center bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-4 lg:sticky lg:top-6">
              <div className="w-full flex items-center justify-between gap-2">
                <div className="flex bg-black p-1 rounded-xl border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('drag')}
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer ${previewMode === 'drag' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'}`}
                  >
                    <Move className="w-3 h-3" /> Drag Layers
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('tilt')}
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer ${previewMode === 'tilt' ? 'bg-emerald-400 text-black' : 'text-zinc-400 hover:text-white'}`}
                  >
                    <Sparkles className="w-3 h-3" /> 3D Tilt Test
                  </button>
                </div>

                <button
                  type="button"
                  title="Center Selected Layer"
                  onClick={() => {
                    if (activeTargetId === 'title') setTitleConfig(prev => ({ ...prev, x: 50, y: 86 }));
                    else if (activeSelectedLayer) updateLayer(activeSelectedLayer.id, { x: 50, y: 48 });
                  }}
                  className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#fe9a00]" />
                </button>
              </div>

              {/* 1-CLICK RARITY PROGRESSION PREVIEWER */}
              <div className="grid grid-cols-4 gap-1 w-full bg-black p-1 rounded-xl border border-zinc-800">
                {([
                  { id: 'common', label: 'Common' },
                  { id: 'rare', label: 'Rare' },
                  { id: 'ultra_rare', label: 'Ultra' },
                  { id: 'secret_foil', label: 'Chase' }
                ] as const).map(r => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRarity(r.id)}
                    className={`py-1.5 rounded-lg text-[8px] font-black uppercase cursor-pointer ${rarity === r.id ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'}`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="w-64 sm:w-72 py-2">
                <MarvelSnap3DCard
                  card={livePreviewCard}
                  interactiveDrag={previewMode === 'drag'}
                  activeDragTargetId={activeTargetId}
                  onSelectDragTarget={setActiveTargetId}
                  onDragTargetMove={handleDragTargetMove}
                />
              </div>

              <p className="text-[10px] font-bold text-zinc-400 text-center">
                {previewMode === 'drag'
                  ? '🖐️ Drag Mode: Click and drag any character/FX layer or the Nameplate directly on the card!'
                  : '✨ 3D Tilt Mode: Move your cursor across the card to test multi-layer parallax & panel break!'}
              </p>
            </div>
          </form>

          {/* SAVED CARDS VAULT */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4">
            {cards.map(c => (
              <div key={c.id} className="bg-black border border-zinc-800 rounded-2xl p-2.5 space-y-2">
                <MarvelSnap3DCard card={c} compact />
                <div className="px-1 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-black text-white truncate">{c.name}</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => loadCardForEdit(c)} className="p-1 text-zinc-400 hover:text-[#fe9a00] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={async () => { if (window.confirm('Delete card?')) { await supabase.from('trading_cards').delete().eq('id', c.id); fetchAll(); } }} className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  <span className="block text-[8px] font-bold uppercase text-zinc-500 truncate">{c.set_name || 'Saturday AM Manga Set'}</span>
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
                <Package className="w-4 h-4" /> Booster Pack Builder (USD Store / Contest Drops Only)
              </h3>
              <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Hypes Never Buy Packs • Duplicates Convert Into Vaulted Hypes
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">Booster Pack Title *</label>
                <input type="text" required value={packForm.title} onChange={e => setPackForm({ ...packForm, title: e.target.value })} className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white" />
              </div>
              <div>
                <label className="block text-[9px] font-black uppercase text-emerald-400 mb-1">Store Price ($ USD)</label>
                <input type="number" step="0.01" min={0.99} value={packForm.price_dollars} onChange={e => setPackForm({ ...packForm, price_dollars: e.target.value })} className="w-full bg-zinc-900 border border-emerald-500/50 rounded-xl px-3 py-2 text-xs font-black text-emerald-400" />
              </div>
              <div>
                <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">Cards Per Pack</label>
                <input type="number" min={1} max={10} value={packForm.cards_per_pack} onChange={e => setPackForm({ ...packForm, cards_per_pack: Number(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-black text-[#fe9a00]" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[9px] font-black uppercase text-zinc-400 mb-1">Target Card Set</label>
                <input type="text" list="pack-sets-datalist" value={packForm.set_name} onChange={e => setPackForm({ ...packForm, set_name: e.target.value })} className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white" />
                <datalist id="pack-sets-datalist">
                  {CARD_SET_PRESETS.map(s => (<option key={s} value={s} />))}
                </datalist>
              </div>
              <div>
                <label className="block text-[9px] font-black uppercase text-[#fe9a00] mb-1">Foil Wrapper Artwork</label>
                <Dropzone label="+ Upload Foil Pack Wrapper Image" height="p-2" folderPath="trading-cards" onUploadComplete={(url: string) => setPackForm({ ...packForm, wrapper_image_url: url })} />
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
                <label className="block text-[9px] font-black uppercase text-fuchsia-400 mb-1">Ultra Rare %</label>
                <input type="number" min={0} max={100} value={packForm.odds_ultra_rare} onChange={e => setPackForm({ ...packForm, odds_ultra_rare: Number(e.target.value) })} className="w-full bg-zinc-900 border border-fuchsia-500/40 rounded-lg px-3 py-2 text-xs font-black text-fuchsia-300" />
              </div>
              <div>
                <label className="block text-[9px] font-black uppercase text-yellow-300 mb-1">Chase Foil %</label>
                <input type="number" min={0} max={100} value={packForm.odds_secret_foil} onChange={e => setPackForm({ ...packForm, odds_secret_foil: Number(e.target.value) })} className="w-full bg-zinc-900 border border-yellow-400/50 rounded-lg px-3 py-2 text-xs font-black text-yellow-300" />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end pt-2 border-t border-zinc-800">
              <label className="flex items-center gap-2 text-[10px] font-black uppercase text-emerald-300 cursor-pointer pb-2">
                <input type="checkbox" checked={packForm.guarantee_rare_plus} onChange={e => setPackForm({ ...packForm, guarantee_rare_plus: e.target.checked })} className="accent-[#fe9a00]" />
                <span>1+ Rare/Pack</span>
              </label>
              <div>
                <label className="block text-[8px] font-black uppercase text-zinc-400 mb-1">Common Dupe → Hypes</label>
                <input type="number" min={1} value={packForm.dupe_hypes_common} onChange={e => setPackForm({ ...packForm, dupe_hypes_common: Number(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-yellow-300" />
              </div>
              <div>
                <label className="block text-[8px] font-black uppercase text-sky-400 mb-1">Rare Dupe → Hypes</label>
                <input type="number" min={1} value={packForm.dupe_hypes_rare} onChange={e => setPackForm({ ...packForm, dupe_hypes_rare: Number(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-yellow-300" />
              </div>
              <div>
                <label className="block text-[8px] font-black uppercase text-fuchsia-400 mb-1">Ultra Dupe → Hypes</label>
                <input type="number" min={1} value={packForm.dupe_hypes_ultra} onChange={e => setPackForm({ ...packForm, dupe_hypes_ultra: Number(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-yellow-300" />
              </div>
              <div>
                <label className="block text-[8px] font-black uppercase text-yellow-300 mb-1">Chase Dupe → Hypes</label>
                <input type="number" min={1} value={packForm.dupe_hypes_secret} onChange={e => setPackForm({ ...packForm, dupe_hypes_secret: Number(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-black text-yellow-300" />
              </div>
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
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black uppercase text-white">{pk.title}</h4>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-black">${Number(pk.price_dollars || 1.99).toFixed(2)}</span>
                    </div>
                    <p className="text-[10px] font-bold text-zinc-400">
                      {pk.cards_per_pack} Cards • {pk.set_name || 'Saturday AM Manga Set'} • Dupes: +{pk.dupe_hypes_common}/{pk.dupe_hypes_rare}/{pk.dupe_hypes_ultra}/{pk.dupe_hypes_secret ?? 8} Vaulted Hypes
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSimulatePackRip(pk)}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-white text-black font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-black" /> Test Foil Pack Rip-Open
                  </button>
                  <button
                    type="button"
                    onClick={async () => { if (window.confirm('Delete booster pack?')) { await supabase.from('trading_card_packs').delete().eq('id', pk.id); fetchAll(); } }}
                    className="p-2 text-zinc-500 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};