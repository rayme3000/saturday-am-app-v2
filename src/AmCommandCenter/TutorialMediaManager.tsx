import React, { useState, useEffect, useCallback } from 'react';
import {
  Film,
  Upload,
  Eye,
  RotateCcw,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  Loader2,
  Sparkles,
  FileText
} from 'lucide-react';
import { supabase } from '../supabase';
import { GraphicAssetLibraryPicker } from '../Components/GraphicAssetLibraryPicker';
import {
  FeatureTutorialModal,
  TUTORIAL_REGISTRY_META,
  fetchLiveTutorialsConfig,
  writeCachedTutorialsConfig,
  mergeSlidesWithOverrides,
  isVideoTutorialUrl,
  type TutorialSlideOverride,
  type TutorialsConfigMap
} from '../Components/FeatureTutorialModal';

export const TutorialMediaManager: React.FC<{
  Dropzone?: any;
  setIsDirty?: (dirty: boolean) => void;
}> = ({ Dropzone, setIsDirty }) => {
  const [selectedTutorialId, setSelectedTutorialId] = useState<string>(
    TUTORIAL_REGISTRY_META[0].id
  );
  const [configMap, setConfigMap] = useState<TutorialsConfigMap>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingSlideIdx, setUploadingSlideIdx] = useState<number | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const buildInitialSlidesForTutorial = useCallback(
    (tutId: string, loadedMap: TutorialsConfigMap): TutorialSlideOverride[] => {
      const meta =
        TUTORIAL_REGISTRY_META.find(m => m.id === tutId) || TUTORIAL_REGISTRY_META[0];
      const existing = loadedMap[tutId];
      if (Array.isArray(existing) && existing.length > 0) {
        const merged = mergeSlidesWithOverrides(meta.defaultSlides, existing);
        return merged.map(s => {
          const ov = existing.find(o => o.id === s.id);
          return {
            id: s.id,
            title: s.title,
            description: s.description,
            mediaUrl:
              ov?.mediaUrl !== undefined ? ov.mediaUrl : s.mediaUrl || '',
            hideIcons: Boolean(ov?.hideIcons)
          };
        });
      }
      return meta.defaultSlides.map(s => ({
        id: s.id,
        title: s.title,
        description: s.description,
        mediaUrl: s.mediaUrl || '',
        hideIcons: false
      }));
    },
    []
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchLiveTutorialsConfig(true).then(loaded => {
      if (!active) return;
      const hydrated: TutorialsConfigMap = {};
      TUTORIAL_REGISTRY_META.forEach(m => {
        hydrated[m.id] = buildInitialSlidesForTutorial(m.id, loaded || {});
      });
      setConfigMap(hydrated);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [buildInitialSlidesForTutorial]);

  const activeMeta =
    TUTORIAL_REGISTRY_META.find(m => m.id === selectedTutorialId) ||
    TUTORIAL_REGISTRY_META[0];

  const activeSlides: TutorialSlideOverride[] =
    configMap[selectedTutorialId] ||
    buildInitialSlidesForTutorial(selectedTutorialId, configMap);

  const updateSlideField = (
    slideIdx: number,
    patch: Partial<TutorialSlideOverride>
  ) => {
    setConfigMap(prev => {
      const currentList =
        prev[selectedTutorialId] ||
        buildInitialSlidesForTutorial(selectedTutorialId, prev);
      const nextList = currentList.map((sl, i) =>
        i === slideIdx ? { ...sl, ...patch } : sl
      );
      return { ...prev, [selectedTutorialId]: nextList };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleAddCustomSlide = () => {
    setConfigMap(prev => {
      const currentList =
        prev[selectedTutorialId] ||
        buildInitialSlidesForTutorial(selectedTutorialId, prev);
      const nextList: TutorialSlideOverride[] = [
        ...currentList,
        {
          id: `custom_${Date.now()}`,
          title: 'New Tutorial Step',
          description: 'Explain this feature step here. Add an MP4/image or leave text-only!',
          mediaUrl: '',
          hideIcons: true
        }
      ];
      return { ...prev, [selectedTutorialId]: nextList };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleRemoveSlide = (slideIdx: number) => {
    if (activeSlides.length <= 1) {
      return alert('Keep at least 1 slide in this tutorial.');
    }
    if (!window.confirm('Remove this slide from the tutorial?')) return;
    setConfigMap(prev => {
      const currentList =
        prev[selectedTutorialId] ||
        buildInitialSlidesForTutorial(selectedTutorialId, prev);
      return {
        ...prev,
        [selectedTutorialId]: currentList.filter((_, i) => i !== slideIdx)
      };
    });
    if (setIsDirty) setIsDirty(true);
  };

  const handleResetCurrentTutorial = () => {
    if (
      !window.confirm(
        `Reset "${activeMeta.label}" back to its default slides and copy?`
      )
    )
      return;
    setConfigMap(prev => ({
      ...prev,
      [selectedTutorialId]: activeMeta.defaultSlides.map(s => ({
        id: s.id,
        title: s.title,
        description: s.description,
        mediaUrl: s.mediaUrl || '',
        hideIcons: false
      }))
    }));
    if (setIsDirty) setIsDirty(true);
  };

  const handleDirectMediaUpload = async (
    file: File,
    slideIdx: number
  ) => {
    if (!file) return;
    setUploadingSlideIdx(slideIdx);
    try {
      const ext = (file.name.split('.').pop() || 'mp4')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
      const contentType =
        file.type ||
        (ext === 'mp4'
          ? 'video/mp4'
          : ext === 'webm'
          ? 'video/webm'
          : 'image/png');
      const path = `tutorials/${selectedTutorialId}_s${slideIdx + 1}_${Date.now()}.${ext}`;

      const { error } = await supabase.storage
        .from('assets')
        .upload(path, file, { upsert: true, contentType });

      if (error) throw error;

      const pubUrl =
        supabase.storage.from('assets').getPublicUrl(path).data?.publicUrl || '';
      if (!pubUrl) throw new Error('Could not resolve public URL for uploaded media.');

      updateSlideField(slideIdx, { mediaUrl: pubUrl });
    } catch (err: any) {
      alert('Media upload error: ' + (err?.message || 'Try pasting an R2 .mp4/image URL.'));
    } finally {
      setUploadingSlideIdx(null);
    }
  };

  const handleSaveAllTutorials = async () => {
    setSaving(true);
    setSavedToast(null);
    try {
      writeCachedTutorialsConfig(configMap);

      const { error } = await supabase
        .from('app_settings')
        .update({ tutorials_config: configMap })
        .eq('id', 1);

      if (error) throw error;

      if (setIsDirty) setIsDirty(false);
      setSavedToast('Saved! All tutorial slides & MP4/image media are live across the app.');
      setTimeout(() => setSavedToast(null), 4500);
    } catch (err: any) {
      alert(
        'Saved locally, but Supabase sync returned: ' +
          (err?.message || 'Run the ALTER TABLE app_settings ADD COLUMN tutorials_config jsonb SQL first.')
      );
    } finally {
      setSaving(false);
    }
  };

  const previewSlidesMerged = mergeSlidesWithOverrides(
    activeMeta.defaultSlides,
    activeSlides
  );

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl max-w-5xl space-y-6 text-white animate-fade-in">
      {previewOpen && (
        <FeatureTutorialModal
          tutorialId={`admin_preview_${selectedTutorialId}`}
          slides={previewSlidesMerged}
          forceOpen={true}
          onClose={() => setPreviewOpen(false)}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <span className="px-2.5 py-0.5 rounded bg-[#fe9a00]/20 text-[#fe9a00] border border-[#fe9a00]/40 text-[9px] font-black uppercase tracking-widest">
            🎬 DYNAMIC MP4 • IMAGE • TEXT-ONLY TUTORIAL STUDIO
          </span>
          <h2 className="text-xl font-black uppercase italic tracking-wider text-white mt-1">
            In-App Feature Tutorials &amp; Media Manager
          </h2>
          <p className="text-[11px] font-bold text-zinc-400">
            Upload an .MP4 or image for widescreen split view, or leave media blank for a clean, centered text-only card!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              writeCachedTutorialsConfig(configMap);
              setPreviewOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-amber-400/40 text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" /> Test Live Modal
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveAllTutorials}
            className="px-5 py-2.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black text-xs font-black uppercase tracking-widest flex items-center gap-2 shadow-[0_0_20px_rgba(254,154,0,0.3)] cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : 'Save All Tutorials'}</span>
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="bg-emerald-950/85 border border-emerald-500 text-emerald-200 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      {/* 5 TUTORIAL PLACEMENT PILLS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        {TUTORIAL_REGISTRY_META.map(meta => {
          const isSelected = meta.id === selectedTutorialId;
          return (
            <button
              key={meta.id}
              type="button"
              onClick={() => setSelectedTutorialId(meta.id)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-[#fe9a00] text-black border-white shadow-lg'
                  : 'bg-black text-zinc-300 border-zinc-800 hover:border-[#fe9a00]/60'
              }`}
            >
              <span className="text-[10px] font-black uppercase leading-snug">
                {meta.label}
              </span>
              <span
                className={`text-[8.5px] font-bold mt-1 ${
                  isSelected ? 'text-black/80' : 'text-zinc-500'
                }`}
              >
                {meta.locationHint}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin text-[#fe9a00]" /> Loading Tutorial Slides...
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-black border border-zinc-800 rounded-xl px-4 py-3">
            <div>
              <span className="text-xs font-black uppercase text-[#fe9a00]">
                {activeMeta.label} ({activeSlides.length}{' '}
                {activeSlides.length === 1 ? 'Slide' : 'Slides'})
              </span>
              <span className="block text-[10px] font-bold text-zinc-400">
                Trigger: {activeMeta.locationHint}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetCurrentTutorial}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[9.5px] font-black uppercase text-zinc-300 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset Default
              </button>
              <button
                type="button"
                onClick={handleAddCustomSlide}
                className="px-3 py-1.5 rounded-lg bg-[#fe9a00]/20 hover:bg-[#fe9a00] text-[#fe9a00] hover:text-black border border-[#fe9a00]/50 text-[9.5px] font-black uppercase flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Slide
              </button>
            </div>
          </div>

          {activeSlides.map((slide, idx) => {
            const baseDefault = activeMeta.defaultSlides.find(d => d.id === slide.id);
            const hasDefaultIcons = Boolean(baseDefault?.iconsList?.length);
            const mediaStr = String(slide.mediaUrl || '').trim();
            const isVid = isVideoTutorialUrl(mediaStr);
            const layoutBadge = mediaStr
              ? isVid
                ? '🎬 Widescreen MP4 Video Mode'
                : '🖼️ Widescreen Image Mode'
              : hasDefaultIcons && !slide.hideIcons
              ? '✨ Feature Icons Grid Mode'
              : '📝 Clean Text-Only Editorial Mode';

            return (
              <div
                key={slide.id}
                className="bg-black border border-zinc-800 rounded-2xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
              >
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded bg-[#fe9a00] text-black text-[9px] font-black uppercase">
                        Slide #{idx + 1}
                      </span>
                      <span className="px-2.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[9px] font-black uppercase text-amber-300">
                        {layoutBadge}
                      </span>
                    </div>

                    {activeSlides.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSlide(idx)}
                        className="text-[9.5px] font-black uppercase text-zinc-500 hover:text-red-400 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-[9px] font-black uppercase tracking-wider text-zinc-400 mb-1">
                      Slide Title
                    </label>
                    <input
                      type="text"
                      value={slide.title || ''}
                      onChange={e => updateSlideField(idx, { title: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-xs font-bold text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-black uppercase tracking-wider text-zinc-400 mb-1">
                      Slide Description
                    </label>
                    <textarea
                      rows={3}
                      value={slide.description || ''}
                      onChange={e => updateSlideField(idx, { description: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-xs font-medium text-white resize-y"
                    />
                  </div>

                  {hasDefaultIcons && !mediaStr && (
                    <label className="inline-flex items-center gap-2 text-[10px] font-black uppercase text-zinc-300 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={Boolean(slide.hideIcons)}
                        onChange={e =>
                          updateSlideField(idx, { hideIcons: e.target.checked })
                        }
                        className="accent-[#fe9a00] w-3.5 h-3.5 cursor-pointer"
                      />
                      <span>
                        Hide built-in icon cards (Render as pure Text-Only Editorial Card)
                      </span>
                    </label>
                  )}
                </div>

                <div className="lg:col-span-5 bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-black uppercase tracking-wider text-[#fe9a00] flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5" /> Optional .MP4 Video or Image
                    </span>
                    {mediaStr && (
                      <button
                        type="button"
                        onClick={() => updateSlideField(idx, { mediaUrl: '' })}
                        className="text-[9px] font-black uppercase text-red-400 hover:text-white cursor-pointer"
                      >
                        Clear Media
                      </button>
                    )}
                  </div>

                  {mediaStr ? (
                    <div className="w-full aspect-video rounded-xl overflow-hidden bg-black border border-zinc-700 relative flex items-center justify-center">
                      {isVid ? (
                        <video
                          key={mediaStr}
                          src={mediaStr}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <img
                          src={mediaStr}
                          alt={slide.title || 'Tutorial media'}
                          className="w-full h-full object-contain"
                        />
                      )}
                    </div>
                  ) : (
                    <div className="w-full py-6 px-3 rounded-xl border border-dashed border-zinc-800 bg-black/50 text-center space-y-1">
                      {hasDefaultIcons && !slide.hideIcons ? (
                        <>
                          <Sparkles className="w-5 h-5 text-[#fe9a00] mx-auto" />
                          <p className="text-[10px] font-black uppercase text-zinc-300">
                            Showing Built-In Feature Icon Grid
                          </p>
                          <p className="text-[9px] font-bold text-zinc-500">
                            Upload an .MP4 or image below to replace the icons, or check &ldquo;Hide built-in icon cards&rdquo; for Text-Only mode.
                          </p>
                        </>
                      ) : (
                        <>
                          <FileText className="w-5 h-5 text-zinc-500 mx-auto" />
                          <p className="text-[10px] font-black uppercase text-zinc-300">
                            Text-Only Editorial Card Active
                          </p>
                          <p className="text-[9px] font-bold text-zinc-500">
                            Modal centers cleanly with zero empty space until you add an .MP4 or image.
                          </p>
                        </>
                      )}
                    </div>
                  )}

                  <input
                    type="text"
                    value={slide.mediaUrl || ''}
                    onChange={e => updateSlideField(idx, { mediaUrl: e.target.value })}
                    placeholder="Paste .mp4 / .webm / image URL..."
                    className="w-full bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-white"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex-1 py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer">
                      {uploadingSlideIdx === idx ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload .MP4 or Image</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="video/mp4,video/webm,image/*"
                        disabled={uploadingSlideIdx === idx}
                        className="hidden"
                        onChange={e => {
                          const f = e.target.files?.[0];
                          if (f) handleDirectMediaUpload(f, idx);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>

                    <GraphicAssetLibraryPicker
                      defaultCategory="prize_image"
                      buttonLabel="From Library"
                      compact
                      currentUrl={slide.mediaUrl || ''}
                      onSelect={url => updateSlideField(idx, { mediaUrl: url })}
                    />
                  </div>

                  {Dropzone && (
                    <Dropzone
                      label="+ Or Drag Image Into R2 Dropzone"
                      height="p-2.5"
                      folderPath="tutorials"
                      onUploadComplete={(url: string) =>
                        updateSlideField(idx, { mediaUrl: url })
                      }
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};