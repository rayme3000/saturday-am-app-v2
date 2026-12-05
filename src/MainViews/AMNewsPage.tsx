import { useState, useEffect } from 'react';
import { ExternalLink, BookOpen, ArrowLeft } from 'lucide-react';
import { supabase } from '../supabase';

export const AMNewsPage = ({ onBack }: any) => {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(null);

  useEffect(() => {
    const awardNewsPoints = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const today = new Date().toDateString();
        const storageKey = `am_news_check_${user.id}`;
        if (localStorage.getItem(storageKey) === today) return;

        const { data: profile } = await supabase
          .from('profiles')
          .select('news_checks, fandom_score')
          .eq('id', user.id)
          .maybeSingle();

        if (profile) {
          await supabase
            .from('profiles')
            .update({
              news_checks: (profile.news_checks || 0) + 1,
              fandom_score: (profile.fandom_score || 0) + 2
            })
            .eq('id', user.id);

          localStorage.setItem(storageKey, today);
          window.dispatchEvent(new Event('profileUpdated'));
        }
      } catch (err) {
        console.error('Silent error awarding news points:', err);
      }
    };

    awardNewsPoints();
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchPosts = async () => {
      try {
        const res = await fetch('https://www.saturday-am.com/wp-json/wp/v2/posts?per_page=12&_embed');
        if (!res.ok) throw new Error('Failed to fetch blog feed');
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setPosts(list);
        try {
          const targetId = sessionStorage.getItem('am_target_news_post_id');
          if (targetId) {
            sessionStorage.removeItem('am_target_news_post_id');
            setHighlightedPostId(String(targetId));
            setTimeout(() => {
              document.getElementById(`am-news-post-${targetId}`)?.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
              });
            }, 180);
          }
        } catch {}
      } catch (err) {
        console.error('Error fetching blog posts:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, []);

  return (
    <div className="relative min-h-screen bg-transparent text-white pb-32">
      <div className="sticky top-0 z-50 bg-black/90 backdrop-blur-xl px-6 pt-6 pb-4 border-b border-zinc-800 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl pr-16 sm:pr-24">
        <div className="flex flex-col gap-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors font-black uppercase tracking-widest text-[10px] w-max cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </button>
          <h2 className="text-3xl md:text-4xl font-black italic uppercase tracking-wider text-white drop-shadow-md flex items-center gap-4">
            <BookOpen className="w-8 h-8 text-[#fe9a00]" /> AM News
          </h2>
        </div>
        <a
          href="https://www.saturday-am.com/blog/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-[#fe9a00] hover:text-white font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-colors bg-zinc-900 border border-zinc-800 px-5 py-2.5 rounded-full w-full sm:w-auto"
        >
          Website <ExternalLink className="w-4 h-4" />
        </a>
      </div>

      <div className="max-w-5xl mx-auto px-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4 bg-black/40 rounded-2xl border border-zinc-800">
            <div className="w-10 h-10 border-4 border-zinc-800 border-t-[#fe9a00] rounded-full animate-spin" />
            <span className="text-zinc-500 font-bold tracking-widest text-xs uppercase animate-pulse">
              Loading Transmissions...
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {posts.map(post => {
              const imageUrl =
                post._embedded?.['wp:featuredmedia']?.[0]?.source_url ||
                'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/assets/placeholder-thumb.jpg';

              return (
                <a
                  key={post.id}
                  id={`am-news-post-${post.id}`}
                  href={post.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`relative aspect-[4/3] rounded-xl overflow-hidden cursor-pointer group border transition-all shadow-lg bg-zinc-900 flex flex-col ${
                    highlightedPostId === String(post.id)
                      ? 'border-2 border-[#fe9a00] ring-2 ring-[#fe9a00]/50 shadow-[0_0_30px_rgba(254,154,0,0.45)]'
                      : 'border-zinc-800 hover:border-[#fe9a00]'
                  }`}
                >
                  {highlightedPostId === String(post.id) && (
                    <span className="absolute top-3 left-3 z-20 bg-[#fe9a00] text-black text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full shadow-lg">
                      ★ Featured Story
                    </span>
                  )}
                  <img
                    src={imageUrl}
                    alt="Blog Thumbnail"
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-60 group-hover:opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col justify-end p-5 z-10">
                    <h3
                      className="text-white font-black uppercase text-sm md:text-base leading-tight line-clamp-3 drop-shadow-md group-hover:text-[#fe9a00] transition-colors"
                      dangerouslySetInnerHTML={{ __html: post.title?.rendered }}
                    />
                    <p className="text-zinc-400 font-bold text-[10px] uppercase tracking-widest mt-3 border-t border-zinc-800/50 pt-3">
                      {new Date(post.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        )}

        {!loading && (
          <div className="mt-12 border-t border-zinc-800 pt-8">
            <button
              onClick={onBack}
              className="w-full max-w-sm mx-auto py-4 bg-zinc-900 border border-zinc-800 text-white font-black uppercase tracking-widest text-[10px] rounded-xl hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Return to App
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AMNewsPage;