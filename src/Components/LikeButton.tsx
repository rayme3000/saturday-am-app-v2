import { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabase';
import { Heart } from 'lucide-react';

export const LikeButton = ({
  targetType,
  targetId,
  ownerId,
  itemType,
  userId,
  initialCount = 0,
  bonusCount = 0,
  variant = 'default',
  label,
  onRequireAuth,
  onToggle
}: any) => {
  const [isLiked, setIsLiked] = useState(false);
  const [localCount, setLocalCount] = useState(initialCount);
  const [isAnimating, setIsAnimating] = useState(false);

  const isProcessing = useRef(false);
  const isMounted = useRef(true);

  const getTableName = () => {
    if (targetType === 'series') return 'series_likes';
    if (targetType === 'character') return 'character_likes';
    if (targetType === 'creator') return 'creator_likes';
    if (targetType === 'profile') return 'profile_likes';
    if (targetType === 'haven_item') return 'haven_item_likes';
    return 'chapter_likes';
  };

  const getTargetColumn = () => {
    if (targetType === 'series') return 'series_slug';
    if (targetType === 'chapter') return 'chapter_id';
    if (targetType === 'character') return 'character_id';
    if (targetType === 'profile') return 'target_profile_id';
    if (targetType === 'haven_item') return 'item_key';
    return 'creator_id';
  };

  useEffect(() => {
    isMounted.current = true;
    fetchLikeStateAndCount();
    return () => {
      isMounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, targetId, targetType, initialCount]);

  const fetchLikeStateAndCount = async () => {
    if (!targetId) {
      setIsLiked(false);
      setLocalCount(initialCount);
      return;
    }

    const targetString = String(targetId);
    const tableName = getTableName();
    const targetColumn = getTargetColumn();

    try {
      const countPromise = supabase
        .from(tableName)
        .select('*', { count: 'exact', head: true })
        .eq(targetColumn, targetString);

      const userLikedPromise = userId
        ? supabase
            .from(tableName)
            .select('id')
            .eq('user_id', userId)
            .eq(targetColumn, targetString)
            .limit(1)
            .maybeSingle()
        : Promise.resolve({ data: null });

      const [{ count }, { data }] = await Promise.all([countPromise, userLikedPromise]);

      if (isMounted.current && !isProcessing.current) {
        setIsLiked(Boolean(data));
        if (count !== null && count !== undefined) {
          setLocalCount(Math.max(count, initialCount));
        } else {
          setLocalCount(initialCount);
        }
      }
    } catch {
      if (isMounted.current && !isProcessing.current) {
        setLocalCount(initialCount);
      }
    }
  };

  const executeLike = async (e: any) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!userId) {
      if (onRequireAuth) onRequireAuth();
      else alert('Please log in or create a Free Account to like this!');
      return;
    }

    if (!targetId || isProcessing.current) return;
    isProcessing.current = true;
    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 400);

    const targetString = String(targetId);
    const tableName = getTableName();
    const targetColumn = getTargetColumn();

    const newLikedState = !isLiked;
    setIsLiked(newLikedState);
    setLocalCount((prev: number) => (newLikedState ? prev + 1 : Math.max(0, prev - 1)));

    if (onToggle) onToggle(newLikedState);

    try {
      if (newLikedState) {
        const insertPayload: Record<string, any> = {
          user_id: userId,
          [targetColumn]: targetString
        };
        if (targetType === 'haven_item') {
          if (ownerId) insertPayload.owner_id = ownerId;
          if (itemType) insertPayload.item_type = itemType;
        }

        const { error: insertErr } = await supabase.from(tableName).insert([insertPayload]);
        if (!insertErr) {
          const { data } = await supabase
            .from('profiles')
            .select('fandom_score, creator_supports')
            .eq('id', userId)
            .maybeSingle();
          if (data) {
            await supabase
              .from('profiles')
              .update({
                fandom_score: (data.fandom_score || 0) + 1,
                ...(targetType === 'creator'
                  ? { creator_supports: (data.creator_supports || 0) + 1 }
                  : {})
              })
              .eq('id', userId);
            window.dispatchEvent(new Event('profileUpdated'));
          }
        }
      } else {
        const { error: deleteErr } = await supabase
          .from(tableName)
          .delete()
          .match({ user_id: userId, [targetColumn]: targetString });
        if (!deleteErr) {
          const { data } = await supabase
            .from('profiles')
            .select('fandom_score, creator_supports')
            .eq('id', userId)
            .maybeSingle();
          if (data) {
            await supabase
              .from('profiles')
              .update({
                fandom_score: Math.max(0, (data.fandom_score || 0) - 1),
                ...(targetType === 'creator'
                  ? { creator_supports: Math.max(0, (data.creator_supports || 0) - 1) }
                  : {})
              })
              .eq('id', userId);
            window.dispatchEvent(new Event('profileUpdated'));
          }
        }
      }
    } catch (error) {
      console.error('Error saving like to database:', error);
    }

    setTimeout(() => {
      if (isMounted.current) isProcessing.current = false;
    }, 450);
  };

  const displayCount = localCount + (bonusCount || 0);
  const formattedCount =
    displayCount >= 1000 ? (displayCount / 1000).toFixed(1) + 'K' : displayCount.toString();

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={executeLike}
        title={label || 'Like'}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-all cursor-pointer select-none ${
          isLiked
            ? 'bg-red-500/20 border-red-500/60 text-red-400 shadow-[0_0_12px_rgba(239,68,68,0.28)]'
            : 'bg-black/80 hover:bg-zinc-900 border-white/15 hover:border-red-400/50 text-zinc-300 hover:text-white'
        }`}
      >
        <Heart
          className={`w-3.5 h-3.5 transition-transform ${
            isLiked ? 'fill-red-500 text-red-500' : 'text-zinc-400'
          } ${isAnimating ? 'scale-[1.45] -rotate-6' : 'scale-100'}`}
        />
        <span className="text-[9px] font-mono font-black tracking-tight">{formattedCount}</span>
        {label && (
          <span className="text-[8.5px] font-black uppercase tracking-widest hidden sm:inline">
            {label}
          </span>
        )}
      </button>
    );
  }

  if (variant === 'icon' || variant === 'chapter-action-icon') {
    return (
      <button
        type="button"
        onClick={executeLike}
        className={`relative p-2.5 sm:p-3 rounded-full transition-all duration-300 ${
          isLiked
            ? 'bg-red-500/20 border-red-500/30'
            : 'bg-black/40 backdrop-blur-md hover:bg-black/60 border-white/5'
        } border shadow-xl flex items-center justify-center cursor-pointer`}
        title="Like"
      >
        <Heart
          className={`w-4 h-4 sm:w-5 sm:h-5 transition-colors ${
            isLiked ? 'fill-red-500 text-red-500' : 'text-zinc-500 hover:text-red-400'
          } ${isAnimating ? 'scale-[1.5] -translate-y-1 rotate-6' : 'scale-100'}`}
        />
        {variant === 'icon' && displayCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full border border-black shadow-md z-10">
            {formattedCount}
          </span>
        )}
      </button>
    );
  }

  if (variant === 'mini') {
    return (
      <button
        type="button"
        onClick={executeLike}
        className={`flex items-center gap-1 px-2 py-0.5 rounded-full transition-all border cursor-pointer ${
          isLiked
            ? 'bg-red-500/15 border-red-500/50 text-red-400 shadow-[0_0_8px_rgba(239,68,68,0.3)]'
            : 'bg-black/80 border-white/15 text-zinc-400 hover:border-red-500/50 hover:text-white'
        }`}
        title="Like"
      >
        <Heart
          className={`w-2.5 h-2.5 sm:w-3 sm:h-3 transition-colors ${
            isLiked ? 'fill-red-500 text-red-500' : 'text-zinc-400'
          } ${isAnimating ? 'scale-[1.5] -translate-y-0.5 rotate-6' : 'scale-100'}`}
        />
        {displayCount > 0 && (
          <span className="text-[8px] font-mono font-black leading-none">{formattedCount}</span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={executeLike}
      className={`flex items-center justify-center transition-all duration-300 gap-2 w-14 rounded-xl border cursor-pointer ${
        isLiked
          ? 'bg-red-500/20 border-red-500 text-red-500'
          : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-white'
      }`}
    >
      <Heart
        className={`w-5 h-5 transition-all duration-300 ${isLiked ? 'fill-red-500' : ''} ${
          isAnimating ? 'scale-[1.5] -translate-y-1 rotate-6' : 'scale-100'
        }`}
      />
    </button>
  );
};