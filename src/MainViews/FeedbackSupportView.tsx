import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  MessageSquare,
  Upload,
  X,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Send
} from 'lucide-react';
import { supabase } from '../supabase';

const MAX_SCREENSHOTS = 3;
const MAX_SCREENSHOT_MB = 5;
const MAX_SCREENSHOT_BYTES = MAX_SCREENSHOT_MB * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif'
]);

interface PendingScreenshot {
  id: string;
  file: File;
  previewUrl: string;
  sizeMb: string;
}

export const FeedbackSupportView: React.FC<{
  currentUser?: any;
  userTier?: string;
  onBack: () => void;
}> = ({ currentUser, userTier = 'visitor', onBack }) => {
  const [category, setCategory] = useState<string>('Bug / Technical Issue');
  const [name, setName] = useState<string>(
    currentUser?.username ||
      `${currentUser?.first_name || ''} ${currentUser?.last_name || ''}`.trim() ||
      ''
  );
  const [email, setEmail] = useState<string>(currentUser?.email || '');
  const [subject, setSubject] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [screenshots, setScreenshots] = useState<PendingScreenshot[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedSuccess, setSubmittedSuccess] = useState<boolean>(false);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: true }));
    return () => {
      window.dispatchEvent(new CustomEvent('appOverlayActive', { detail: false }));
    };
  }, []);

  useEffect(() => {
    if (!email || !name) {
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) {
          if (!email && user.email) setEmail(user.email);
          if (!name && user.user_metadata?.username) setName(user.user_metadata.username);
        }
      });
    }
  }, [email, name]);

  const handleScreenshotSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    if (screenshots.length + files.length > MAX_SCREENSHOTS) {
      setErrorMsg(`You can attach up to ${MAX_SCREENSHOTS} screenshots per ticket.`);
      return;
    }

    const accepted: PendingScreenshot[] = [];
    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
        setErrorMsg(`"${file.name}" is not a supported image (use PNG, JPG, WEBP, or GIF).`);
        return;
      }
      if (file.size > MAX_SCREENSHOT_BYTES) {
        setErrorMsg(
          `"${file.name}" is ${(file.size / (1024 * 1024)).toFixed(
            1
          )} MB. Each screenshot must be ${MAX_SCREENSHOT_MB} MB or smaller.`
        );
        return;
      }
      accepted.push({
        id: `sc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        sizeMb: (file.size / (1024 * 1024)).toFixed(2)
      });
    }

    setScreenshots(prev => [...prev, ...accepted]);
  };

  const removeScreenshot = (idToRemove: string) => {
    setScreenshots(prev => {
      const target = prev.find(s => s.id === idToRemove);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter(s => s.id !== idToRemove);
    });
  };

  const uploadSingleScreenshot = async (file: File): Promise<string> => {
    const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
    const safeExt = ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext) ? ext : 'png';
    const filePath = `tickets/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

    const { error: primaryErr } = await supabase.storage
      .from('support-attachments')
      .upload(filePath, file, { upsert: false, contentType: file.type || 'image/png' });

    if (!primaryErr) {
      const { data } = supabase.storage.from('support-attachments').getPublicUrl(filePath);
      if (data?.publicUrl) return data.publicUrl;
    }

    const fallbackPath = `support-tickets/${filePath}`;
    const { error: fallbackErr } = await supabase.storage
      .from('assets')
      .upload(fallbackPath, file, { upsert: false, contentType: file.type || 'image/png' });

    if (!fallbackErr) {
      const { data } = supabase.storage.from('assets').getPublicUrl(fallbackPath);
      if (data?.publicUrl) return data.publicUrl;
    }

    throw new Error(
      primaryErr?.message || fallbackErr?.message || 'Unable to upload screenshot.'
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address so our team can reply to you.');
      return;
    }
    if (!subject.trim()) {
      setErrorMsg('Please enter a brief subject line.');
      return;
    }
    if (!message.trim()) {
      setErrorMsg('Please describe your feedback, bug report, or support question.');
      return;
    }

    setSubmitting(true);
    try {
      const uploadedUrls: string[] = [];
      for (const sc of screenshots) {
        const publicUrl = await uploadSingleScreenshot(sc.file);
        uploadedUrls.push(publicUrl);
      }

      const { data, error } = await supabase.functions.invoke('submit-support-ticket', {
        body: {
          category,
          name: name.trim(),
          username: currentUser?.username || '',
          email: cleanEmail,
          userId: currentUser?.id || null,
          userTier,
          subject: subject.trim(),
          message: message.trim(),
          screenshotUrls: uploadedUrls,
          pageUrl: typeof window !== 'undefined' ? window.location.href : '',
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : ''
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setSubmittedSuccess(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not submit ticket right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[300] bg-black text-white overflow-y-auto pb-24 animate-fade-in">
      <div className="sticky top-0 z-50 bg-black/95 backdrop-blur-xl border-b border-zinc-900 p-6 flex items-center gap-4">
        <button
          type="button"
          onClick={onBack}
          className="p-3 bg-zinc-900 hover:bg-zinc-800 rounded-full transition-colors shadow-lg cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <div>
          <h1 className="text-2xl font-black uppercase italic tracking-widest text-[#fe9a00]">
            Feedback &amp; Support
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
            Direct Support Desk &amp; App Feedback
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8">
        {submittedSuccess ? (
          <div className="bg-zinc-950 border-2 border-emerald-500 rounded-3xl p-8 text-center space-y-5 shadow-[0_0_40px_rgba(16,185,129,0.2)]">
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/50 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9 text-emerald-400" />
            </div>
            <h2 className="text-2xl font-black italic uppercase tracking-tight text-white">
              Ticket Received!
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 font-bold leading-relaxed max-w-md mx-auto">
              Thank you! Your message has been sent directly to the Saturday AM team. If a reply is needed, we&apos;ll follow up at <span className="text-[#fe9a00]">{email}</span>.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSubject('');
                  setMessage('');
                  setScreenshots([]);
                  setSubmittedSuccess(false);
                }}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-xs font-black uppercase tracking-widest cursor-pointer"
              >
                Send Another Message
              </button>
              <button
                type="button"
                onClick={onBack}
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#fe9a00] hover:bg-white text-black text-xs font-black uppercase tracking-widest cursor-pointer"
              >
                Return to App
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-zinc-950/90 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl"
          >
            <div className="flex items-start gap-3 border-b border-zinc-800 pb-4">
              <div className="p-2.5 rounded-xl bg-[#fe9a00]/15 border border-[#fe9a00]/40 text-[#fe9a00] shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black uppercase italic tracking-wider text-white">
                  How Can We Help?
                </h2>
                <p className="text-xs text-zinc-400 font-bold mt-0.5 leading-relaxed">
                  Spot a bug, have a question about a purchase, or want to suggest a feature? Send us a note below and attach optional screenshots.
                </p>
              </div>
            </div>

            {errorMsg && (
              <div className="bg-red-950/60 border border-red-500/50 rounded-xl p-3.5 flex items-start gap-2.5 text-red-200 text-xs font-bold">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                  Topic / Category *
                </label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full bg-black border border-zinc-700 rounded-xl px-3.5 py-3 text-xs font-bold text-white cursor-pointer focus:outline-none focus:border-[#fe9a00]"
                >
                  <option value="Bug / Technical Issue">Bug / Technical Issue</option>
                  <option value="Billing & Store Purchase">Billing &amp; Store Purchase</option>
                  <option value="Account & Login Help">Account &amp; Login Help</option>
                  <option value="Feature Request">Feature Request</option>
                  <option value="General Feedback">General Feedback</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                  Your Name / Username
                </label>
                <input
                  type="text"
                  placeholder="e.g. MangaFan99"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-black border border-zinc-700 rounded-xl px-3.5 py-3 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                Your Email Address (For Replies) *
              </label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-black border border-zinc-700 rounded-xl px-3.5 py-3 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                Subject *
              </label>
              <input
                type="text"
                required
                maxLength={160}
                placeholder="Brief summary of your issue or feedback..."
                value={subject}
                onChange={e => setSubject(e.target.value)}
                className="w-full bg-black border border-zinc-700 rounded-xl px-3.5 py-3 text-xs font-bold text-white focus:outline-none focus:border-[#fe9a00]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                Details / Message *
              </label>
              <textarea
                rows={5}
                required
                maxLength={4000}
                placeholder="Tell us what happened, which series/page you were on, or what you'd love to see..."
                value={message}
                onChange={e => setMessage(e.target.value)}
                className="w-full bg-black border border-zinc-700 rounded-xl px-3.5 py-3 text-xs font-bold text-white leading-relaxed focus:outline-none focus:border-[#fe9a00]"
              />
            </div>

            {/* SCREENSHOT UPLOADER (MAX 5 MB PER FILE, UP TO 3 IMAGES) */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                  Attach Screenshots (Optional • Up to {MAX_SCREENSHOTS} Images, {MAX_SCREENSHOT_MB} MB Max Each)
                </label>
                <span className="text-[10px] font-black text-[#fe9a00]">
                  {screenshots.length} / {MAX_SCREENSHOTS}
                </span>
              </div>

              {screenshots.length < MAX_SCREENSHOTS && (
                <label className="w-full border-2 border-dashed border-zinc-700 hover:border-[#fe9a00] bg-black/70 rounded-2xl p-4 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors text-center">
                  <Upload className="w-5 h-5 text-[#fe9a00]" />
                  <span className="text-xs font-black uppercase tracking-wider text-white">
                    Click to Add Screenshot
                  </span>
                  <span className="text-[10px] font-bold text-zinc-500">
                    PNG, JPG, WEBP, or GIF • Max {MAX_SCREENSHOT_MB} MB per file
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    onChange={handleScreenshotSelect}
                    className="hidden"
                  />
                </label>
              )}

              {screenshots.length > 0 && (
                <div className="grid grid-cols-3 gap-3">
                  {screenshots.map(sc => (
                    <div
                      key={sc.id}
                      className="relative rounded-xl overflow-hidden border border-zinc-700 bg-black aspect-video group"
                    >
                      <img
                        src={sc.previewUrl}
                        alt="Screenshot preview"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/80 text-[8px] font-black text-zinc-300">
                        {sc.sizeMb} MB
                      </span>
                      <button
                        type="button"
                        onClick={() => removeScreenshot(sc.id)}
                        className="absolute top-1 right-1 p-1 rounded-full bg-black/85 text-zinc-300 hover:text-red-400 border border-zinc-700 cursor-pointer"
                        title="Remove Screenshot"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-[#fe9a00] via-amber-400 to-[#fe9a00] hover:from-white hover:to-white text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(254,154,0,0.4)] transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Sending Support Ticket...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Submit Ticket
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
