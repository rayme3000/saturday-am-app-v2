import { useState, useEffect, useMemo } from 'react';
import { X, Edit3, Check, Lock } from 'lucide-react';
import { supabase } from '../supabase';

export const AvatarMaker = ({ Dropzone, ThumbnailCropperModal }: any) => {
  const [avatars, setAvatars] = useState<any[]>([]);
  const [storeLockedUrls, setStoreLockedUrls] = useState<Set<string>>(new Set());
  const [cropSourceImage, setCropSourceImage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [vaultFilter, setVaultFilter] = useState<'all' | 'starter' | 'vault_only'>('all');

  const [formData, setFormData] = useState({
    name: '',
    imageUrl: '',
    isFreeStarter: false
  });

  const fetchAvatars = async () => {
    const [{ data }, { data: sp }, { data: tb }] = await Promise.all([
      supabase.from('avatars').select('*').order('created_at', { ascending: false }),
      supabase.from('in_app_store_products').select('avatar_urls'),
      supabase.from('themed_annual_bundles').select('avatar_urls')
    ]);
    if (data) setAvatars(data);
    const sUrls = new Set<string>();
    (sp || []).forEach((r: any) => (r.avatar_urls || []).forEach((u: string) => u && sUrls.add(u)));
    (tb || []).forEach((r: any) => (r.avatar_urls || []).forEach((u: string) => u && sUrls.add(u)));
    setStoreLockedUrls(sUrls);
  };

  useEffect(() => {
    fetchAvatars();
  }, []);

  const handleSaveAvatar = async () => {
    if (!formData.name.trim() || !formData.imageUrl) {
      return alert('Avatar Name and Image are required.');
    }
    setIsSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        tier: 'Basic',
        image_url: formData.imageUrl,
        is_free_starter: Boolean(formData.isFreeStarter),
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

      setFormData({ name: '', imageUrl: '', isFreeStarter: false });
      setEditingId(null);
      fetchAvatars();
      window.dispatchEvent(new Event('vaultUpdated'));
    } catch (e: any) {
      alert('Error saving avatar: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickToggleStarter = async (avatar: any) => {
    const nextVal = !Boolean(avatar.is_free_starter);
    if (nextVal && storeLockedUrls.has(String(avatar.image_url || ''))) {
      const ok = window.confirm(
        `"${avatar.name}" is currently attached to a Store Product/Bundle. Remove it from that Store Product first if you want it to be a Free Starter Avatar. Toggle anyway?`
      );
      if (!ok) return;
    }
    setTogglingId(String(avatar.id));
    try {
      const { error } = await supabase
        .from('avatars')
        .update({ is_free_starter: nextVal })
        .eq('id', avatar.id);
      if (error) throw error;
      setAvatars(prev =>
        prev.map(a => (a.id === avatar.id ? { ...a, is_free_starter: nextVal } : a))
      );
      if (editingId === avatar.id) {
        setFormData(prev => ({ ...prev, isFreeStarter: nextVal }));
      }
      window.dispatchEvent(new Event('vaultUpdated'));
    } catch (e: any) {
      alert('Failed to update starter status: ' + e.message);
    } finally {
      setTogglingId(null);
    }
  };

  const handleEditClick = (avatar: any) => {
    setEditingId(avatar.id);
    setFormData({
      name: avatar.name || '',
      imageUrl: avatar.image_url || '',
      isFreeStarter: Boolean(avatar.is_free_starter)
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData({ name: '', imageUrl: '', isFreeStarter: false });
  };

  const deleteAvatar = async (id: string) => {
    if (!window.confirm('Permanently delete this avatar from the Vault?')) return;
    await supabase.from('avatars').delete().eq('id', id);
    if (editingId === id) cancelEdit();
    fetchAvatars();
    window.dispatchEvent(new Event('vaultUpdated'));
  };

  const starterCount = useMemo(
    () =>
      avatars.filter(
        a => Boolean(a.is_free_starter) && !storeLockedUrls.has(String(a.image_url || ''))
      ).length,
    [avatars, storeLockedUrls]
  );

  const filteredAvatars = useMemo(() => {
    return avatars.filter(a => {
      const isStarter =
        Boolean(a.is_free_starter) && !storeLockedUrls.has(String(a.image_url || ''));
      if (vaultFilter === 'starter') return isStarter;
      if (vaultFilter === 'vault_only') return !isStarter;
      return true;
    });
  }, [avatars, storeLockedUrls, vaultFilter]);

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
              {editingId ? `Editing Avatar: ${formData.name}` : 'Create New Avatar'}
            </h3>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mt-0.5">
              Saves directly to your Avatar Vault • Leave unchecked for Store/Contest packs, or check Free Starter to unlock for all fans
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
                placeholder="e.g., Gun + bone 1 or Anil MMWOG"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-black border border-zinc-700 rounded-xl p-3.5 text-white font-bold focus:outline-none focus:border-[#fe9a00]"
              />
            </div>

            <label className="flex items-start gap-3 bg-black border border-zinc-800 hover:border-[#fe9a00]/60 rounded-xl p-3.5 cursor-pointer select-none transition-colors">
              <input
                type="checkbox"
                checked={Boolean(formData.isFreeStarter)}
                onChange={e =>
                  setFormData({ ...formData, isFreeStarter: e.target.checked })
                }
                className="w-4 h-4 mt-0.5 accent-[#fe9a00] cursor-pointer shrink-0"
              />
              <div>
                <span className="block text-xs font-black uppercase tracking-wider text-white">
                  Free Starter Avatar (Available to Free &amp; PLUS Readers)
                </span>
                <span className="block text-[10px] font-bold text-zinc-400 mt-0.5">
                  {formData.isFreeStarter
                    ? '✓ Unlocked immediately in every reader’s Profile Loadout.'
                    : '🔒 Vault-Only (Reserved for Store Bundles, Avatar Packs, or Contest Prizes).'}
                </span>
              </div>
            </label>

            <button
              onClick={handleSaveAvatar}
              disabled={isSaving || !formData.name.trim() || !formData.imageUrl}
              className={`w-full py-4 font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer ${
                isSaving || !formData.name.trim() || !formData.imageUrl
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  : 'bg-[#fe9a00] text-black hover:bg-white shadow-[0_0_15px_rgba(254,154,0,0.3)]'
              }`}
            >
              {isSaving ? 'SAVING...' : editingId ? 'UPDATE IN VAULT' : 'ADD TO VAULT'}
            </button>
          </div>
        </div>
      </div>

      {/* VAULT GALLERY WITH FILTER PILLS & 1-CLICK STARTER TOGGLE */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 border-b border-zinc-800 pb-4">
          <div>
            <h3 className="font-bold text-[#fe9a00] uppercase tracking-widest text-xs">
              Avatar Vault ({avatars.length})
            </h3>
            <p className="text-[10px] font-bold text-zinc-400 mt-0.5">
              Click the status pill under any avatar to toggle between Free Starter and Vault-Only
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-black p-1 rounded-xl border border-zinc-800">
            <button
              type="button"
              onClick={() => setVaultFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest cursor-pointer ${
                vaultFilter === 'all' ? 'bg-[#fe9a00] text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              All ({avatars.length})
            </button>
            <button
              type="button"
              onClick={() => setVaultFilter('starter')}
              className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest cursor-pointer ${
                vaultFilter === 'starter'
                  ? 'bg-emerald-400 text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Free Starters ({starterCount})
            </button>
            <button
              type="button"
              onClick={() => setVaultFilter('vault_only')}
              className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest cursor-pointer ${
                vaultFilter === 'vault_only'
                  ? 'bg-amber-400 text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Vault / Store ({avatars.length - starterCount})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {filteredAvatars.map(avatar => {
            const inStoreBundle = storeLockedUrls.has(String(avatar.image_url || ''));
            const isStarter = Boolean(avatar.is_free_starter) && !inStoreBundle;

            return (
              <div
                key={avatar.id}
                className={`bg-black border rounded-xl p-3.5 flex flex-col items-center justify-between text-center relative group transition-all ${
                  isStarter
                    ? 'border-emerald-500/40 hover:border-emerald-400'
                    : 'border-zinc-800 hover:border-[#fe9a00]'
                } ${
                  editingId === avatar.id
                    ? 'ring-2 ring-[#fe9a00] ring-offset-2 ring-offset-black'
                    : ''
                }`}
              >
                <button
                  onClick={() => deleteAvatar(avatar.id)}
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
                  <img
                    src={avatar.image_url}
                    alt={avatar.name}
                    className={`w-16 h-16 rounded-full object-cover mb-2.5 border-2 transition-colors ${
                      isStarter
                        ? 'border-emerald-500/70 group-hover:border-emerald-400'
                        : 'border-zinc-700 group-hover:border-[#fe9a00]'
                    }`}
                  />

                  <h4 className="text-[10px] font-bold text-white leading-tight line-clamp-2 mb-2">
                    {avatar.name}
                  </h4>
                </div>

                <button
                  type="button"
                  disabled={togglingId === String(avatar.id)}
                  onClick={() => handleQuickToggleStarter(avatar)}
                  className={`w-full py-1 px-2 rounded-lg text-[8px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    inStoreBundle
                      ? 'bg-amber-950/70 text-amber-300 border border-amber-500/40'
                      : isStarter
                      ? 'bg-emerald-500/20 hover:bg-emerald-400 text-emerald-300 hover:text-black border border-emerald-500/50'
                      : 'bg-zinc-900 hover:bg-[#fe9a00] text-zinc-400 hover:text-black border border-zinc-700'
                  }`}
                  title="Click to toggle Free Starter status"
                >
                  {inStoreBundle ? (
                    <>
                      <Lock className="w-2.5 h-2.5 shrink-0" /> In Store
                    </>
                  ) : isStarter ? (
                    <>
                      <Check className="w-2.5 h-2.5 shrink-0" /> Free Starter
                    </>
                  ) : (
                    <>
                      <Lock className="w-2.5 h-2.5 shrink-0" /> Vault Only
                    </>
                  )}
                </button>
              </div>
            );
          })}
          {filteredAvatars.length === 0 && (
            <p className="col-span-full text-center text-zinc-600 text-xs py-8 uppercase tracking-widest font-bold">
              No avatars in this filter.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
