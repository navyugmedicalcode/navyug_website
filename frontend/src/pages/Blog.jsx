import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import { Empty, ErrorState, Skeleton, SkeletonGrid, SkeletonText } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { niceDate } from '../lib/format.js';

export default function Blog() {
  const { data, error, loading, reload } = useFetch('/blog', { params: { limit: 100 } });
  const [cat, setCat] = useState('All');
  const items = data?.items || [];
  const cats = useMemo(() => ['All', ...new Set(items.map((p) => p.category).filter(Boolean))], [items]);
  const list = cat === 'All' ? items : items.filter((p) => p.category === cat);

  return (
    <>
      <Seo title="Health blog, news & announcements" description="Health tips from Navyug Medical Center doctors, hospital news and announcements." />
      <PageHero crumb="Health blog" compact image="blog" title="Health tips and news" intro="Practical advice from our doctors, and the latest news from the hospital." />
      <section className="section !pt-6 sm:!pt-10">
        <div className="container-x">
          <div className="scrollbar-none -mx-5 mb-6 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:mb-10 sm:flex-wrap sm:px-0">
            {cats.map((c) => (
              <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${cat === c ? 'bg-navy-800 text-white' : 'bg-mist text-navy-700 hover:bg-navy-50'}`}>
                {c}
              </button>
            ))}
          </div>
          {error && <ErrorState error={error} onRetry={reload} />}
          {loading && !data ? (
            <SkeletonGrid count={6} label="Loading articles" className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="aspect-[16/10] w-full rounded-[var(--radius-panel)]" />
              <Skeleton className="mt-4 h-3 w-40 rounded-md" />
              <Skeleton className="mt-3 h-6 w-4/5 rounded-md" />
              <SkeletonText lines={2} className="mt-3" />
            </SkeletonGrid>
          ) : list.length === 0 ? (
            <Empty framed title="No articles yet" text="Health tips and hospital news will appear here." admin={{ to: '/admin/blog?new=1', label: 'Write an article' }} />
          ) : (
            <div className="grid gap-x-8 gap-y-6 sm:gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {list.map((p, i) => (
                // Phones: the newest post gets a full-width photo, the rest are compact rows.
                <article key={p._id} className={i === 0 ? '' : 'grid grid-cols-[6.5rem_1fr] items-start gap-4 border-t border-line pt-6 sm:block sm:border-0 sm:pt-0'}>
                  <Link to={`/blog/${p.slug}`} className={`block overflow-hidden ${i === 0 ? 'rounded-[var(--radius-panel)]' : 'row-span-3 rounded-xl sm:rounded-[var(--radius-panel)]'}`}>
                    <Img src={p.coverImage} width={700} className={`w-full transition-transform duration-500 hover:scale-[1.02] ${i === 0 ? 'aspect-[16/10]' : 'aspect-square sm:aspect-[16/10]'}`} label={p.title} />
                  </Link>
                  <p className={`text-[0.8rem] text-muted sm:mt-4 sm:text-sm ${i === 0 ? 'mt-4' : ''}`}>
                    <span className="font-semibold text-marigold-deep">{p.category}</span>
                    <span className="mx-2 text-line">|</span>
                    {niceDate(p.publishedAt)}
                  </p>
                  <h2 className={`mt-1 sm:mt-2 sm:text-2xl ${i === 0 ? 'text-2xl' : 'text-[1.1rem] leading-snug'}`}>
                    <Link to={`/blog/${p.slug}`} className="hover:text-navy-600">
                      {p.title}
                    </Link>
                  </h2>
                  <p className={`mt-2 text-muted ${i === 0 ? '' : 'hidden sm:block'}`}>{p.excerpt}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
