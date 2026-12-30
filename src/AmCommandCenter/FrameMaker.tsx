import { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { Trash2, User, Crown, Gift, Check, Sparkles, X } from 'lucide-react';

export type FrameAccessTier = 'Basic' | 'Premium' | 'Exclusive';

// --- UNIFIED SHARED ANIMATION + CUSTOM ANIMATED ART OVERLAY RENDERER ---
export const RenderFrameAnimations = ({
  anim,
  color,
  imageUrl,
  frameScale = 132
}: {
  anim?: string;
  color?: string;
  imageUrl?: string | null;
  frameScale?: number;
}) => {
  const safeColor = color || '#fe9a00';
  const safeScale = Math.max(100, Math.min(200, Number(frameScale || 132)));

  return (
    <>
      {anim && anim !== 'none' && (
        <>
          {anim === 'orbit' && (
            <div
              className="absolute rounded-full border-2 border-transparent pointer-events-none animate-[spin_3s_linear_infinite]"
              style={{
                width: '130%',
                height: '130%',
                borderTopColor: safeColor,
                borderRightColor: safeColor
              }}
            />
          )}
          {anim === 'pulse' && (
            <div
              className="absolute rounded-full pointer-events-none animate-ping opacity-20"
              style={{ width: '100%', height: '100%', backgroundColor: safeColor }}
            />
          )}
          {anim === 'spin' && (
            <div
              className="absolute rounded-full pointer-events-none animate-[spin_4s_linear_infinite]"
              style={{ width: '115%', height: '115%', border: `2px dashed ${safeColor}` }}
            />
          )}
          {anim === 'aura-burst' && (
            <>
              <div
                className="absolute rounded-full border-[3px] opacity-60 animate-[ping_0.8s_ease-out_infinite] pointer-events-none"
                style={{ width: '120%', height: '120%', borderColor: safeColor }}
              />
              <div
                className="absolute rounded-full border-[6px] blur-[2px] animate-[pulse_1s_ease-in-out_infinite] pointer-events-none"
                style={{ width: '130%', height: '130%', borderColor: safeColor }}
              />
            </>
          )}
          {anim === 'evil-aura' && (
            <>
              <div
                className="absolute rounded-full border-[8px] blur-md animate-[spin_3s_linear_infinite_reverse] opacity-70 pointer-events-none"
                style={{
                  width: '140%',
                  height: '140%',
                  borderColor: safeColor,
                  borderTopColor: 'transparent'
                }}
              />
              <div
                className="absolute rounded-full border-[4px] blur-sm animate-[pulse_2s_ease-in-out_infinite] opacity-80 pointer-events-none"
                style={{
                  width: '120%',
                  height: '120%',
                  borderColor: '#000000',
                  borderBottomColor: safeColor
                }}
              />
            </>
          )}
          {anim === 'blade-slash' && (
            <div
              className="absolute rounded-full border-transparent animate-[spin_0.5s_cubic-bezier(0.1,0.8,0.1,1)_infinite] pointer-events-none"
              style={{
                width: '150%',
                height: '150%',
                borderTopColor: safeColor,
                borderRightColor: '#ffffff',
                borderWidth: '2px 0 0 0'
              }}
            />
          )}
          {anim === 'chakra' && (
            <>
              <div
                className="absolute rounded-full border-transparent animate-[spin_1.5s_linear_infinite] pointer-events-none"
                style={{
                  width: '120%',
                  height: '120%',
                  borderTopColor: safeColor,
                  borderBottomColor: safeColor,
                  borderWidth: '4px',
                  filter: 'blur(2px)'
                }}
              />
              <div
                className="absolute rounded-full border-transparent animate-[spin_1s_linear_infinite_reverse] pointer-events-none"
                style={{
                  width: '135%',
                  height: '135%',
                  borderLeftColor: safeColor,
                  borderRightColor: safeColor,
                  borderWidth: '2px',
                  borderStyle: 'dashed'
                }}
              />
            </>
          )}
          {anim === 'spirit-bomb' && (
            <div
              className="absolute rounded-full bg-white/20 animate-[pulse_2s_ease-in-out_infinite] pointer-events-none"
              style={{
                width: '150%',
                height: '150%',
                boxShadow: `0 0 20px 5px ${safeColor}, inset 0 0 15px 5px ${safeColor}`,
                filter: 'blur(4px)'
              }}
            />
          )}
          {anim === 'limit-breaker' && (
            <>
              <div
                className="absolute rounded-full border-transparent animate-[spin_0.5s_linear_infinite] pointer-events-none"
                style={{
                  width: '140%',
                  height: '140%',
                  borderTopColor: safeColor,
                  borderBottomColor: safeColor,
                  borderStyle: 'dashed',
                  borderWidth: '4px',
                  filter: `drop-shadow(0 0 10px ${safeColor})`
                }}
              />
              <div
                className="absolute rounded-full animate-[ping_1s_ease-out_infinite] opacity-40 pointer-events-none"
                style={{ width: '110%', height: '110%', backgroundColor: safeColor }}
              />
            </>
          )}
          {anim === 'hollow' && (
            <div
              className="absolute rounded-full border-transparent animate-[spin_2s_linear_infinite_reverse] pointer-events-none"
              style={{
                width: '125%',
                height: '125%',
                borderTopColor: safeColor,
                borderBottomColor: '#000000',
                borderWidth: '6px',
                borderStyle: 'dotted',
                filter: `drop-shadow(0 0 5px ${safeColor})`
              }}
            />
          )}
        </>
      )}

      {/* Custom Uploaded Animated Frame Ring (Transparent Animated WebP / APNG / GIF / PNG) */}
      {imageUrl && (
        <img
          src={imageUrl}
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{
            width: `${safeScale}%`,
            height: `${safeScale}%`
          }}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 object-contain pointer-events-none select-none z-20"
        />
      )}
    </>
  );
};

export const FrameMaker = ({ Dropzone }: { Dropzone?: any }) => {
  const [frames, setFrames] = useState<any[]>([]);
  const [equippedByFrameId, setEquippedByFrameId] = useState<Record<string, number>>({});
  const [filterTier, setFilterTier] = useState<'all' | FrameAccessTier>('all');
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    id: '',
    name: '',
    tier: 'Premium' as FrameAccessTier,
    borderColor: '#fe9a00',
    glowColor: 'transparent',
    animationStyle: 'none',
    imageUrl: '',
    frameScale: 132
  });

  const fetchFrames = async () => {
    const [{ data }, { data: profRows }] = await Promise.all([
      supabase.from('avatar_frames').select('*').order('created_at', { ascending: false }),
      supabase
        .from('profiles')
        .select('avatar_frame_id')
        .not('avatar_frame_id', 'is', null)
    ]);
    if (data) setFrames(data);

    const eqCounts: Record<string, number> = {};
    (profRows || []).forEach((p: any) => {
      const fid = String(p?.avatar_frame_id || '').trim();
      if (fid) eqCounts[fid] = (eqCounts[fid] || 0) + 1;
    });
    setEquippedByFrameId(eqCounts);
  };

  useEffect(() => {
    fetchFrames();
  }, []);

  const resetForm = () => {
    setFormData({
      id: '',
      name: '',
      tier: 'Premium',
      borderColor: '#fe9a00',
      glowColor: 'transparent',
      animationStyle: 'none',
      imageUrl: '',
      frameScale: 132
    });
  };

  const handleSave = async () => {
    if (!formData.name.trim()) return alert('Frame needs a name!');
    setIsSaving(true);

    const payload: Record<string, any> = {
      name: formData.name.trim(),
      tier: formData.tier,
      border_color: formData.borderColor,
      glow_color: formData.glowColor,
      animation_style: formData.animationStyle,
      image_url: formData.imageUrl.trim() || null,
      frame_scale: Number(formData.frameScale) || 132,
      is_active: true
    };

    try {
      if (formData.id) {
        let { error } = await supabase
          .from('avatar_frames')
          .update(payload)
          .eq('id', formData.id);
        if (error && String(error.message || '').includes('image_url')) {
          const { image_url: _i, frame_scale: _s, ...legacyPayload } = payload;
          const retry = await supabase
            .from('avatar_frames')
            .update(legacyPayload)
            .eq('id', formData.id);
          error = retry.error;
        }
        if (error) throw error;
      } else {
        let { error } = await supabase.from('avatar_frames').insert([payload]);
        if (error && String(error.message || '').includes('image_url')) {
          const { image_url: _i, frame_scale: _s, ...legacyPayload } = payload;
          const retry = await supabase.from('avatar_frames').insert([legacyPayload]);
          error = retry.error;
        }
        if (error) throw error;
      }

      resetForm();
      fetchFrames();
      window.dispatchEvent(new Event('vaultUpdated'));
      alert('Border Frame saved to Vault!');
    } catch (e: any) {
      alert('Database Error: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickCycleTier = async (frame: any) => {
    const cur: FrameAccessTier =
      frame.tier === 'Premium'
        ? 'Premium'
        : frame.tier === 'Exclusive'
        ? 'Exclusive'
        : 'Basic';
    const next: FrameAccessTier =
      cur === 'Basic' ? 'Premium' : cur === 'Premium' ? 'Exclusive' : 'Basic';

    const { error } = await supabase
      .from('avatar_frames')
      .update({ tier: next })
      .eq('id', frame.id);
    if (!error) {
      setFrames(prev => prev.map(f => (f.id === frame.id ? { ...f, tier: next } : f)));
      window.dispatchEvent(new Event('vaultUpdated'));
    }
  };

  const deleteFrame = async (f: any) => {
    const eqCount = equippedByFrameId[String(f.id)] || 0;
    if (eqCount > 0) {
      const confirmTxt = window.prompt(
        `WARNING: "${f.name}" is currently equipped by ${eqCount} live user(s)!\n\nType "DELETE" only if you are sure you want to remove it:`
      );
      if (confirmTxt?.trim().toUpperCase() !== 'DELETE') return;
    } else if (!window.confirm(`Delete "${f.name}" permanently from the Frame Vault?`)) {
      return;
    }
    await supabase.from('avatar_frames').delete().eq('id', f.id);
    fetchFrames();
    window.dispatchEvent(new Event('vaultUpdated'));
  };

  const editFrame = (f: any) => {
    setFormData({
      id: f.id,
      name: f.name,
      tier:
        f.tier === 'Premium' || f.tier === 'Exclusive' ? f.tier : 'Basic',
      borderColor: f.border_color || '#fe9a00',
      glowColor: f.glow_color || 'transparent',
      animationStyle: f.animation_style || 'none',
      imageUrl: f.image_url || '',
      frameScale: Number(f.frame_scale || 132)
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visibleFrames = frames.filter(f => {
    if (filterTier === 'all') return true;
    const normTier: FrameAccessTier =
      f.tier === 'Premium' || f.tier === 'Exclusive' ? f.tier : 'Basic';
    return normTier === filterTier;
  });

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="bg-zinc-900 border border-[#fe9a00] p-6 rounded-xl shadow-md">
        <div className="flex justify-between items-center mb-6 border-b border-zinc-800 pb-4">
          <div>
            <h3 className="font-bold text-[#fe9a00] uppercase tracking-widest text-xs">
              {formData.id ? `Edit Frame: ${formData.name}` : 'Create Border Frame (CSS Aura or Custom Animated Art)'}
            </h3>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mt-0.5">
              Supports Built-In CSS FX, Custom Transparent Animated WebP / APNG / GIF Rings, &amp; Free / PLUS / Hype Box Tiers
            </p>
          </div>
          {formData.id && (
            <button
              onClick={resetForm}
              className="text-[10px] font-black text-red-500 hover:text-white uppercase tracking-widest bg-red-900/20 px-3 py-1.5 rounded cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-zinc-800 pb-6 md:pb-0 md:pr-4">
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mb-8">
              Live Avatar + Pill Nav Preview
            </span>
            <div className="relative flex items-center justify-center w-28 h-28 flex-shrink-0">
              <div
                className="rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center z-10 w-full h-full transition-all"
                style={{
                  border: formData.imageUrl ? 'none' : `2px solid ${formData.borderColor}`,
                  boxShadow:
                    formData.glowColor !== 'transparent'
                      ? `0 0 16px ${formData.glowColor}`
                      : 'none'
                }}
              >
                <User className="text-zinc-500 w-11 h-11" />
              </div>
              <RenderFrameAnimations
                anim={formData.animationStyle}
                color={formData.borderColor}
                imageUrl={formData.imageUrl}
                frameScale={formData.frameScale}
              />
            </div>
          </div>

          <div className="md:col-span-2 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                  Frame Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-black border border-zinc-700 rounded-xl p-3 text-white text-xs font-bold focus:outline-none focus:border-[#fe9a00]"
                  placeholder="e.g. Limit Breaker or Clock Striker Gears"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#fe9a00] uppercase tracking-widest mb-2">
                  Access Tier
                </label>
                <select
                  value={formData.tier}
                  onChange={e =>
                    setFormData({ ...formData, tier: e.target.value as FrameAccessTier })
                  }
                  className="w-full bg-black border border-zinc-700 rounded-xl p-3 text-white text-xs font-bold focus:outline-none focus:border-[#fe9a00] cursor-pointer"
                >
                  <option value="Basic">🟢 Basic (Free for All Readers)</option>
                  <option value="Premium">👑 PLUS Member Perk (Subscribers)</option>
                  <option value="Exclusive">🎁 Exclusive Drop (Hype Box / Contest)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                  Ring / Aura Color
                </label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={formData.borderColor}
                    onChange={e => setFormData({ ...formData, borderColor: e.target.value })}
                    className="w-10 h-10 rounded cursor-pointer bg-transparent border-0 p-0"
                  />
                  <input
                    type="text"
                    value={formData.borderColor}
                    onChange={e => setFormData({ ...formData, borderColor: e.target.value })}
                    className="w-full bg-black border border-zinc-700 rounded px-2 text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                  Inner Glow Color
                </label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={formData.glowColor === 'transparent' ? '#000000' : formData.glowColor}
                    onChange={e => setFormData({ ...formData, glowColor: e.target.value })}
                    className="w-10 h-10 rounded cursor-pointer bg-transparent border-0 p-0"
                  />
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, glowColor: 'transparent' })}
                    className="bg-zinc-800 text-zinc-400 px-3 rounded text-[9px] font-black uppercase hover:text-white transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                  CSS Aura Animation
                </label>
                <select
                  value={formData.animationStyle}
                  onChange={e => setFormData({ ...formData, animationStyle: e.target.value })}
                  className="w-full bg-black border border-zinc-700 rounded p-3 text-white text-xs font-bold focus:outline-none focus:border-[#fe9a00] cursor-pointer"
                >
                  <option value="none">None (Static or Custom Art Only)</option>
                  <option value="orbit">Standard Orbit</option>
                  <option value="pulse">Standard Pulse</option>
                  <option value="spin">Standard Spin</option>
                  <option value="aura-burst">Super Energy Aura</option>
                  <option value="evil-aura">Dark/Evil Aura</option>
                  <option value="blade-slash">Blade Slash</option>
                  <option value="chakra">Chakra Swirl</option>
                  <option value="spirit-bomb">Spirit Bomb Glow</option>
                  <option value="limit-breaker">Limit Breaker</option>
                  <option value="hollow">Hollow Mask</option>
                </select>
              </div>
            </div>

            {/* OPTIONAL CUSTOM ANIMATED ART OVERLAY (READY FOR ANIMATED WEBP / APNG / GIF / PNG!) */}
            <div className="bg-black border border-zinc-800 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#fe9a00]" /> Custom Animated Frame Artwork (Optional Transparent WebP / APNG / GIF / PNG)
                </span>
                {formData.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, imageUrl: '' }))}
                    className="text-[9px] font-black uppercase text-red-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" /> Clear Art
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                {Dropzone ? (
                  <Dropzone
                    label={
                      formData.imageUrl
                        ? '✓ Custom Frame Art Set (Replace)'
                        : '+ Upload Transparent Frame Ring'
                    }
                    height="p-2.5"
                    folderPath="avatar-frames"
                    onUploadComplete={(url: string) =>
                      setFormData(prev => ({ ...prev, imageUrl: url }))
                    }
                  />
                ) : (
                  <input
                    type="text"
                    placeholder="Paste transparent animated WebP / GIF / PNG URL..."
                    value={formData.imageUrl}
                    onChange={e => setFormData(prev => ({ ...prev, imageUrl: e.target.value }))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-white"
                  />
                )}

                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-black uppercase text-zinc-400 shrink-0">
                    Overlay Scale ({formData.frameScale}%)
                  </span>
                  <input
                    type="range"
                    min={105}
                    max={185}
                    value={formData.frameScale}
                    onChange={e =>
                      setFormData(prev => ({ ...prev, frameScale: Number(e.target.value) }))
                    }
                    className="flex-1 accent-[#fe9a00]"
                  />
                </div>
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={isSaving || !formData.name.trim()}
              className="w-full py-4 mt-2 font-black uppercase tracking-widest rounded-xl transition-all bg-[#fe9a00] text-black hover:bg-white disabled:opacity-50 cursor-pointer"
            >
              {isSaving
                ? 'Saving...'
                : formData.id
                ? 'Update Frame in Vault'
                : 'Add Frame to Vault'}
            </button>
          </div>
        </div>
      </div>

      {/* UNIFIED FRAME VAULT GALLERY */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl shadow-md space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h3 className="font-bold text-[#fe9a00] uppercase tracking-widest text-xs">
              Border Frame Vault ({frames.length})
            </h3>
            <p className="text-[10px] font-bold text-zinc-400 mt-0.5">
              Click the bottom tier pill on any frame to cycle between Basic (Free), PLUS Perk, and Exclusive Drop
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-black p-1 rounded-xl border border-zinc-800">
            {(
              [
                { id: 'all', label: `All (${frames.length})` },
                {
                  id: 'Basic',
                  label: `🟢 Basic (${
                    frames.filter(f => f.tier !== 'Premium' && f.tier !== 'Exclusive').length
                  })`
                },
                {
                  id: 'Premium',
                  label: `👑 PLUS (${frames.filter(f => f.tier === 'Premium').length})`
                },
                {
                  id: 'Exclusive',
                  label: `🎁 Exclusive (${frames.filter(f => f.tier === 'Exclusive').length})`
                }
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTier(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider cursor-pointer ${
                  filterTier === tab.id
                    ? 'bg-[#fe9a00] text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {visibleFrames.map(f => {
            const normTier: FrameAccessTier =
              f.tier === 'Premium' || f.tier === 'Exclusive' ? f.tier : 'Basic';
            const eqCount = equippedByFrameId[String(f.id)] || 0;

            return (
              <div
                key={f.id}
                className="bg-black border border-zinc-800 hover:border-[#fe9a00] rounded-xl p-3.5 flex flex-col items-center justify-between group relative overflow-hidden transition-colors"
              >
                <button
                  onClick={() => deleteFrame(f)}
                  className="absolute top-1.5 right-1.5 p-1 bg-black/80 text-zinc-500 hover:text-red-500 rounded opacity-0 group-hover:opacity-100 z-30 cursor-pointer"
                  title="Delete Frame"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => editFrame(f)}
                  className="absolute top-1.5 left-1.5 px-2 py-0.5 bg-black/80 text-zinc-300 hover:text-[#fe9a00] text-[8px] font-black uppercase rounded opacity-0 group-hover:opacity-100 z-30 border border-zinc-700 cursor-pointer"
                >
                  Edit
                </button>

                <div className="relative flex items-center justify-center w-12 h-12 flex-shrink-0 mb-3 mt-3">
                  <div
                    className="rounded-full overflow-hidden bg-zinc-800 flex items-center justify-center z-10 w-full h-full"
                    style={{
                      border: f.image_url ? 'none' : `2px solid ${f.border_color}`,
                      boxShadow:
                        f.glow_color && f.glow_color !== 'transparent'
                          ? `0 0 10px ${f.glow_color}`
                          : 'none'
                    }}
                  />
                  <RenderFrameAnimations
                    anim={f.animation_style}
                    color={f.border_color}
                    imageUrl={f.image_url}
                    frameScale={f.frame_scale}
                  />
                </div>

                <div className="w-full text-center space-y-1.5 z-20">
                  <span className="block text-[10px] font-black text-white uppercase leading-tight truncate">
                    {f.name}
                  </span>

                  {eqCount > 0 && (
                    <span className="inline-block px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[7.5px] font-mono font-bold text-zinc-400">
                      👤 {eqCount} Equipped
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleQuickCycleTier(f)}
                    className={`w-full py-1 px-2 rounded-lg text-[8px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer ${
                      normTier === 'Basic'
                        ? 'bg-emerald-500/20 hover:bg-emerald-400 text-emerald-300 hover:text-black border border-emerald-500/40'
                        : normTier === 'Premium'
                        ? 'bg-purple-500/20 hover:bg-purple-400 text-purple-200 hover:text-black border border-purple-400/50'
                        : 'bg-amber-950/70 hover:bg-yellow-300 text-yellow-200 hover:text-black border border-yellow-400/40'
                    }`}
                    title="Click to cycle tier"
                  >
                    {normTier === 'Basic' ? (
                      <>
                        <Check className="w-2.5 h-2.5" /> Free Basic
                      </>
                    ) : normTier === 'Premium' ? (
                      <>
                        <Crown className="w-2.5 h-2.5" /> PLUS Perk
                      </>
                    ) : (
                      <>
                        <Gift className="w-2.5 h-2.5" /> Exclusive
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
          {visibleFrames.length === 0 && (
            <p className="col-span-full text-center text-zinc-600 text-xs py-8 uppercase tracking-widest font-bold">
              No frames in this tier.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};