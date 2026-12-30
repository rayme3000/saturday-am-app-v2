import { useState, useEffect, useMemo } from 'react';
import { MessageSquare, X, Flag, User, Shield, AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { supabase } from '../supabase';
import { cleanText } from '../profanityFilter';
import { APP_ICONS } from '../appIcons';

const SMART_COMMENTS = ['🔥🔥🔥', '😱😱😱', '🤯🤯🤯', '🐐🐐🐐', '👀👀👀', '👏👏👏', '😭😭😭', '💯💯💯'];

export const useQuickReacts = (
  chapterId: string,
  currentPage: number,
  currentUser: any,
  onRequireAuth?: () => void
) => {
  const [localComments, setLocalComments] = useState<any[]>([]);
  const [reportedReacts, setReportedReacts] = useState<number[]>([]);
  const [showAllReacts, setShowAllReacts] = useState(false);
  const [isReactInputOpen, setIsReactInputOpen] = useState(false);
  const [reactText, setReactText] = useState('');
  const [activeCommentIndex, setActiveCommentIndex] = useState(0);

  const [toastConfig, setToastConfig] = useState<{
    message: string;
    type: 'error' | 'success';
  } | null>(null);

  useEffect(() => {
    if (!chapterId) return;
    const fetchReacts = async () => {
      const { data } = await supabase
        .from('page_reacts')
        .select('*')
        .eq('chapter_id', chapterId)
        .order('created_at', { ascending: true });
      if (data) {
        setLocalComments(
          data.map((r: any) => ({
            id: r.id,
            pageIndex: r.page_index,
            userId: r.user_id || null,
            user: r.user_name || 'Reader',
            avatar: r.avatar_url || '',
            text: r.text
          }))
        );
      }
    };
    fetchReacts();
  }, [chapterId]);

  const visibleComments = useMemo(
    () => localComments.filter(c => c.pageIndex === currentPage),
    [localComments, currentPage]
  );

  useEffect(() => {
    if (visibleComments.length <= 1) return;
    const interval = setInterval(() => {
      setActiveCommentIndex(prev => (prev + 1) % visibleComments.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [visibleComments.length, currentPage]);

  useEffect(() => {
    setActiveCommentIndex(visibleComments.length > 0 ? visibleComments.length - 1 : 0);
  }, [currentPage, localComments.length, visibleComments.length]);

  useEffect(() => {
    if (toastConfig) {
      const timer = setTimeout(() => setToastConfig(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastConfig]);

  const submitReact = async (overrideText?: string) => {
    if (!currentUser || !currentUser.id) {
      if (onRequireAuth) onRequireAuth();
      return;
    }

    const textToSubmit = overrideText || reactText.trim();
    if (!textToSubmit || !chapterId) return;

    const safeText = cleanText(textToSubmit);
    const newReactPayload = {
      chapter_id: chapterId,
      page_index: currentPage,
      user_id: currentUser.id,
      user_name: currentUser.name,
      avatar_url: currentUser.avatar,
      text: safeText
    };
    const tempId = Date.now();

    setLocalComments(prev => [
      ...prev,
      {
        id: tempId,
        pageIndex: currentPage,
        userId: currentUser.id,
        user: currentUser.name,
        avatar: currentUser.avatar,
        text: safeText
      }
    ]);
    setReactText('');
    setIsReactInputOpen(false);

    try {
      const { data, error: insertErr } = await supabase
        .from('page_reacts')
        .insert([newReactPayload])
        .select()
        .single();
      if (insertErr) throw insertErr;
      if (data) {
        setLocalComments(prev => prev.map(c => (c.id === tempId ? { ...c, id: data.id } : c)));
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('quick_reacts, fandom_score')
        .eq('id', currentUser.id)
        .maybeSingle();

      if (profile) {
        await supabase
          .from('profiles')
          .update({
            quick_reacts: (profile.quick_reacts || 0) + 1,
            fandom_score: (profile.fandom_score || 0) + 2
          })
          .eq('id', currentUser.id);
        window.dispatchEvent(new Event('profileUpdated'));
      }
    } catch (err) {
      console.error('Failed to save Smart Comment:', err);
    }
  };

  const reportReact = async (reactId: any) => {
    if (!currentUser) {
      alert('Please log in to report content.');
      return;
    }

    const numId = Number(reactId);
    if (reportedReacts.includes(numId)) return;

    setReportedReacts(prev => [...prev, numId]);

    try {
      const { error } = await supabase.rpc('submit_quick_react_report', {
        target_react_id: numId
      });
      if (error) throw error;
      setToastConfig({ message: 'Report submitted successfully.', type: 'success' });
    } catch (err: any) {
      setReportedReacts(prev => prev.filter(id => id !== numId));
      setToastConfig({ message: `Failed: ${err.message || 'Error'}`, type: 'error' });
    }
  };

  return {
    localComments,
    reportedReacts,
    showAllReacts,
    setShowAllReacts,
    isReactInputOpen,
    setIsReactInputOpen,
    reactText,
    setReactText,
    submitReact,
    reportReact,
    activeCommentIndex,
    visibleComments,
    toastConfig
  };
};

export const QuickReactToast = ({ toastConfig }: any) => {
  if (!toastConfig) return null;
  return (
    <div className="fixed bottom-24 sm:bottom-28 left-1/2 -translate-x-1/2 z-[6000] bg-black border border-zinc-700 text-white px-6 py-3 rounded-full shadow-[0_10px_40px_rgba(0,0,0,0.8)] flex items-center gap-3 animate-fade-in pointer-events-none">
      {toastConfig.type === 'error' ? (
        <AlertCircle className="w-4 h-4 text-red-500" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-green-500" />
      )}
      <span className="text-[10px] font-black uppercase tracking-widest">
        {toastConfig.message}
      </span>
    </div>
  );
};

export const QuickReactTimeline = ({
  mode,
  localComments,
  maxPage,
  currentPage,
  activeCommentIndex,
  onOpenDrawer,
  onUserClick
}: any) => {
  const timelineComments = useMemo(() => localComments.slice(-25), [localComments]);
  const visibleComments = useMemo(
    () => localComments.filter((c: any) => c.pageIndex === currentPage),
    [localComments, currentPage]
  );
  const activeComment = visibleComments[activeCommentIndex];

  const percent = maxPage > 0 ? (currentPage / maxPage) * 100 : 0;
  const shift = 50 - percent;

  return (
    <>
      {timelineComments.map((comment: any) => (
        <div
          key={comment.id}
          onClick={e => {
            e.stopPropagation();
            if (onUserClick && (comment.userId || comment.user)) {
              onUserClick({ userId: comment.userId, username: comment.user });
            } else {
              onOpenDrawer();
            }
          }}
          title={comment.user ? `View ${comment.user}'s Hype Haven` : 'View Smart Comments'}
          className="absolute pointer-events-auto cursor-pointer transition-transform hover:scale-125 drop-shadow-md z-[100]"
          style={
            mode === 'vertical'
              ? {
                  top: `${(comment.pageIndex / maxPage) * 100}%`,
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  zIndex: comment.pageIndex === currentPage ? 100 : 5
                }
              : {
                  left: `${(comment.pageIndex / maxPage) * 100}%`,
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  zIndex: comment.pageIndex === currentPage ? 100 : 5
                }
          }
        >
          {comment.avatar && !comment.avatar.includes('pravatar') ? (
            <img
              src={comment.avatar}
              className={`w-4 h-4 sm:w-6 sm:h-6 rounded-full object-cover shadow-lg transition-all ${
                comment.pageIndex === currentPage
                  ? 'border-2 border-[#fe9a00] scale-125 opacity-100'
                  : 'opacity-50 grayscale-[50%]'
              }`}
              alt=""
            />
          ) : (
            <div
              className={`w-4 h-4 sm:w-6 sm:h-6 rounded-full bg-zinc-800/90 flex items-center justify-center shadow-lg transition-all ${
                comment.pageIndex === currentPage
                  ? 'border-2 border-[#fe9a00] scale-125 opacity-100'
                  : 'opacity-50 grayscale-[50%]'
              }`}
            >
              <User className="w-2 h-2 sm:w-3 sm:h-3 text-zinc-400" />
            </div>
          )}
        </div>
      ))}

      {activeComment && (
        <div
          key={`active_${activeComment.id}`}
          onClick={e => {
            e.stopPropagation();
            if (onUserClick && (activeComment.userId || activeComment.user)) {
              onUserClick({ userId: activeComment.userId, username: activeComment.user });
            } else {
              onOpenDrawer();
            }
          }}
          className={`absolute pointer-events-auto cursor-pointer z-[110] ${
            mode === 'vertical' ? 'left-full ml-3 sm:ml-4' : 'bottom-full mb-3 sm:mb-4'
          }`}
          style={
            mode === 'vertical'
              ? { top: `${percent}%`, transform: 'translateY(-50%)' }
              : { left: `${percent}%`, transform: 'translateX(-50%)' }
          }
        >
          <div
            className={`animate-slide-${
              mode === 'vertical' ? 'right' : 'up'
            }-fade flex ${mode === 'vertical' ? 'items-center' : 'flex-col items-center'}`}
          >
            {mode === 'vertical' && (
              <div className="w-0 h-0 border-t-[5px] border-t-transparent border-b-[5px] border-b-transparent border-r-[5px] border-r-black/70 -mr-[1px]" />
            )}

            <div
              className="bg-black/70 backdrop-blur-md text-white px-3 py-2 rounded-lg shadow-2xl max-w-[180px] sm:max-w-[250px] border border-white/5 flex flex-col items-start hover:border-[#fe9a00]/50 transition-colors"
              style={
                mode === 'vertical'
                  ? { transform: `translateY(${shift}%)` }
                  : { transform: `translateX(${shift}%)` }
              }
            >
              <span className="text-[#fe9a00] font-semibold uppercase text-[8px] mb-0.5 w-full truncate hover:underline">
                {activeComment.user.length > 15
                  ? `${activeComment.user.slice(0, 15)}...`
                  : activeComment.user}
              </span>
              <span className="text-[10px] sm:text-[11px] leading-tight break-words text-left whitespace-normal">
                {activeComment.text}
              </span>
            </div>

            {mode === 'horizontal' && (
              <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[5px] border-t-black/70 -mt-[1px]" />
            )}
          </div>
        </div>
      )}
    </>
  );
};

export const QuickReactDrawer = ({
  showAllReacts,
  setShowAllReacts,
  localComments,
  setCurrentPage,
  handleReportReact,
  reportedReacts,
  onUserClick
}: any) => {
  if (!showAllReacts) return null;
  return (
    <div
      className="fixed inset-0 z-[5000] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-6 animate-fade-in pointer-events-auto"
      onClick={() => setShowAllReacts(false)}
    >
      <div
        className="bg-zinc-900 border border-zinc-800 w-full sm:max-w-md h-[70vh] sm:h-[80vh] rounded-t-2xl sm:rounded-2xl flex flex-col shadow-2xl overflow-hidden relative"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center p-5 border-b border-zinc-800 bg-black/50">
          <h3 className="text-white font-black uppercase tracking-widest text-sm flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#fe9a00]" /> All Quick Reacts
          </h3>
          <button
            onClick={() => setShowAllReacts(false)}
            className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar pb-12">
          {localComments.length === 0 ? (
            <div className="flex flex-col items-center justify-center mt-20 text-center">
              <MessageSquare className="w-10 h-10 text-zinc-700 mb-3" />
              <p className="text-zinc-500 font-bold text-xs uppercase tracking-widest">
                No reacts on this chapter yet.
              </p>
            </div>
          ) : (
            localComments.map((react: any) => {
              const canOpenProfile = Boolean(onUserClick && (react.userId || react.user));
              return (
                <div
                  key={react.id}
                  className="bg-black border border-zinc-800 hover:border-zinc-700 rounded-xl p-4 flex gap-3 transition-colors"
                >
                  <div
                    onClick={() => {
                      if (canOpenProfile) {
                        setShowAllReacts(false);
                        onUserClick({ userId: react.userId, username: react.user });
                      }
                    }}
                    title={canOpenProfile ? `View ${react.user}'s Hype Haven` : undefined}
                    className={`shrink-0 ${canOpenProfile ? 'cursor-pointer hover:scale-105 transition-transform' : ''}`}
                  >
                    {react.avatar && !react.avatar.includes('pravatar') ? (
                      <img
                        src={react.avatar}
                        alt="avatar"
                        className="w-10 h-10 rounded-full object-cover border border-[#fe9a00]/50 shadow-md"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-zinc-800 border border-[#fe9a00]/40 flex items-center justify-center shadow-md">
                        <User className="w-4 h-4 text-[#fe9a00]" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-2">
                      <span
                        onClick={() => {
                          if (canOpenProfile) {
                            setShowAllReacts(false);
                            onUserClick({ userId: react.userId, username: react.user });
                          }
                        }}
                        className={`text-[#fe9a00] text-[10px] font-black uppercase tracking-widest truncate pr-2 ${
                          canOpenProfile ? 'cursor-pointer hover:underline' : ''
                        }`}
                      >
                        {react.user}
                      </span>
                      <button
                        onClick={() => {
                          setCurrentPage(react.pageIndex);
                          setShowAllReacts(false);
                        }}
                        className="text-zinc-400 hover:text-white text-[9px] font-black tracking-widest uppercase whitespace-nowrap bg-zinc-800 px-2 py-1 rounded transition-colors cursor-pointer"
                      >
                        Pg {react.pageIndex + 1}
                      </button>
                    </div>
                    <p className="text-zinc-300 text-xs break-words leading-relaxed">
                      {react.text}
                    </p>
                    <div className="flex justify-end mt-3">
                      <button
                        onClick={() => handleReportReact(react.id)}
                        disabled={reportedReacts.includes(Number(react.id))}
                        className={`text-[9px] font-black uppercase tracking-widest flex items-center gap-1 transition-colors cursor-pointer ${
                          reportedReacts.includes(Number(react.id))
                            ? 'text-red-500/50'
                            : 'text-zinc-500 hover:text-red-500'
                        }`}
                      >
                        <Flag className="w-3 h-3" />{' '}
                        {reportedReacts.includes(Number(react.id)) ? 'Reported' : 'Report'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export const QuickReactToggleButton = ({ isReactInputOpen, setIsReactInputOpen }: any) => (
  <button
    onClick={() => setIsReactInputOpen(!isReactInputOpen)}
    className={`p-2.5 sm:p-3 flex items-center justify-center rounded-full transition-colors shadow-xl border border-white/5 cursor-pointer ${
      isReactInputOpen ? 'bg-zinc-800' : 'bg-black/40 backdrop-blur-md hover:bg-black/60'
    }`}
    title="Add React"
  >
    <img
      src={APP_ICONS.QUICK_REACT}
      alt="Quick React"
      className="w-5 h-5 sm:w-6 sm:h-6 object-contain drop-shadow-md"
    />
  </button>
);

export const QuickReactViewAllButton = ({ setShowAllReacts }: any) => (
  <button
    onClick={() => setShowAllReacts(true)}
    className="p-2 sm:p-2.5 bg-black/40 backdrop-blur-md border border-white/5 shadow-lg rounded-full transition-colors text-white/70 hover:text-white hover:bg-black/60 cursor-pointer"
    title="View All Reacts"
  >
    <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4" />
  </button>
);

export const QuickReactInputOverlay = ({
  isReactInputOpen,
  setIsReactInputOpen,
  reactText,
  setReactText,
  submitReact,
  isPremium,
  currentUser,
  onRequireAuth,
  onRequirePremium
}: any) => {
  if (!isReactInputOpen) return null;

  const isLoggedIn = Boolean(currentUser && currentUser.id);

  const handleEmojiClick = (emoji: string) => {
    if (!isLoggedIn) {
      setIsReactInputOpen(false);
      if (onRequireAuth) onRequireAuth();
      return;
    }
    submitReact(emoji);
  };

  const handleCustomTextSend = () => {
    if (!isLoggedIn) {
      setIsReactInputOpen(false);
      if (onRequireAuth) onRequireAuth();
      return;
    }
    if (!isPremium) {
      setIsReactInputOpen(false);
      if (onRequirePremium) onRequirePremium();
      return;
    }
    submitReact();
  };

  return (
    <div className="w-full bg-black/80 backdrop-blur-xl border border-white/10 p-3 rounded-2xl shadow-2xl animate-fade-in pointer-events-auto flex flex-col gap-2.5">
      <div className="flex justify-between items-center px-1 border-b border-white/10 pb-2">
        <div className="flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-[#fe9a00]" />
          <span className="text-[10px] font-black text-[#fe9a00] uppercase tracking-widest">
            Smart Comments
          </span>
        </div>
        <button
          onClick={() => setIsReactInputOpen(false)}
          className="text-white/50 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
        {SMART_COMMENTS.map(c => (
          <button
            key={c}
            onClick={() => handleEmojiClick(c)}
            className="bg-zinc-800/80 hover:bg-[#fe9a00] py-2 sm:py-2.5 rounded-xl text-base sm:text-xl transition-all border border-zinc-700/60 hover:border-[#fe9a00] flex items-center justify-center leading-none cursor-pointer hover:scale-105 active:scale-95"
            title={isLoggedIn ? `React ${c}` : 'Sign up to react'}
          >
            {c}
          </button>
        ))}
      </div>

      {isPremium ? (
        <div className="flex items-center gap-2 pt-1 border-t border-white/10">
          <input
            autoFocus
            type="text"
            maxLength={30}
            value={reactText}
            onChange={e => setReactText(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleCustomTextSend();
            }}
            placeholder="Type custom reaction..."
            className="bg-black/60 border border-zinc-700 text-white text-[11px] sm:text-xs px-3 py-2 rounded-xl flex-1 focus:outline-none focus:border-[#fe9a00] font-medium"
          />
          <button
            onClick={handleCustomTextSend}
            disabled={!reactText.trim()}
            className="bg-[#fe9a00] text-black px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white disabled:opacity-40 transition-colors cursor-pointer"
          >
            Send
          </button>
        </div>
      ) : !isLoggedIn ? (
        <button
          onClick={() => {
            setIsReactInputOpen(false);
            if (onRequireAuth) onRequireAuth();
          }}
          className="w-full bg-[#fe9a00] text-black py-2.5 rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-white transition-colors mt-0.5 shadow-[0_0_15px_rgba(254,154,0,0.3)] cursor-pointer"
        >
          Sign Up Free to Drop Comments
        </button>
      ) : (
        <button
          onClick={() => {
            setIsReactInputOpen(false);
            if (onRequirePremium) onRequirePremium();
          }}
          className="w-full bg-zinc-900 border border-zinc-700 hover:border-[#fe9a00] text-zinc-300 hover:text-white py-2.5 rounded-xl font-black uppercase text-[9px] sm:text-[10px] tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer group"
        >
          <Lock className="w-3.5 h-3.5 text-[#fe9a00] group-hover:scale-110 transition-transform" />
          <span>
            Type Custom Comment • <strong className="text-[#fe9a00]">Pro Only ($1.99)</strong>
          </span>
        </button>
      )}
    </div>
  );
};