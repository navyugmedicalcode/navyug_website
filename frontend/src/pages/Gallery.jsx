import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import { Empty, ErrorState, Skeleton, SkeletonGroup } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { img } from '../lib/img.js';
import { youtubeId } from '../lib/format.js';

export default function Gallery() {
  const { data, error, loading, reload } = useFetch('/gallery', { params: { limit: 300 } });
  const [cat, setCat] = useState('All');
  const [open, setOpen] = useState(-1);
  const items = data?.items || [];
  const cats = useMemo(() => ['All', ...new Set(items.map((i) => i.category).filter(Boolean))], [items]);
  const list = cat === 'All' ? items : items.filter((i) => i.category === cat);
  const cur = list[open];

  const move = (d) => setOpen((o) => (o + d + list.length) % list.length);

  return (
    <>
      <Seo title="Photo & video gallery" description="Photos and videos of Navyug Medical Center: building, wards, operation theatres, labour room, diagnostics and our team." />
      <PageHero image="gallery" title="Gallery" intro="A look inside the hospital — our wards, theatres, diagnostics and the people who care for you." />
      <section className="section !pt-10">
        <div className="container-x">
          <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Gallery category">
            {cats.map((c) => (
              <button key={c} type="button" role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${cat === c ? 'bg-navy-800 text-white' : 'bg-mist text-navy-700 hover:bg-navy-50'}`}>
                {c}
              </button>
            ))}
          </div>
          {error && <ErrorState error={error} onRetry={reload} />}
          {loading && !data ? (
            <SkeletonGroup label="Loading photos" className="columns-2 gap-4 md:columns-3 [&>*]:mb-4">
              {Array.from({ length: 9 }, (_, i) => (
                <Skeleton key={i} className={`w-full break-inside-avoid rounded-2xl ${i % 3 === 0 ? 'aspect-[3/4]' : 'aspect-[4/3]'}`} />
              ))}
            </SkeletonGroup>
          ) : list.length === 0 ? (
            <Empty framed title="No photos yet" text="Photos of the hospital and events will appear here." admin={{ to: '/admin/gallery?new=1', label: 'Add photos' }} />
          ) : (
            <div className="columns-2 gap-4 md:columns-3 [&>*]:mb-4">
              {list.map((g, i) => (
                <button key={g._id} type="button" onClick={() => setOpen(i)} className="group relative block w-full break-inside-avoid overflow-hidden rounded-2xl text-left">
                  <Img src={g.type === 'video' ? g.thumbnail || (youtubeId(g.url) && `https://img.youtube.com/vi/${youtubeId(g.url)}/hqdefault.jpg`) : g.url} alt={g.title || 'Photo from Navyug Medical Center'} width={700} className={`w-full transition-transform duration-500 group-hover:scale-[1.03] ${i % 3 === 0 ? 'aspect-[3/4]' : 'aspect-[4/3]'}`} label={g.title} />
                  {g.type === 'video' && (
                    <span className="absolute inset-0 grid place-items-center bg-navy-950/25">
                      <span className="grid h-14 w-14 place-items-center rounded-full bg-white/95 text-navy-900">
                        <Play className="h-6 w-6 fill-current" />
                      </span>
                    </span>
                  )}
                  {g.title && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-950/80 to-transparent p-3 pt-10 text-sm font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{g.title}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {cur && (
        <div role="dialog" aria-modal="true" aria-label={cur.title || 'Gallery item'} className="animate-fade fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/90 p-4" onClick={() => setOpen(-1)} onKeyDown={(e) => (e.key === 'Escape' ? setOpen(-1) : e.key === 'ArrowRight' ? move(1) : e.key === 'ArrowLeft' ? move(-1) : null)} tabIndex={-1} ref={(el) => el?.focus()}>
          <button type="button" aria-label="Close" className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" onClick={() => setOpen(-1)}>
            <X className="h-6 w-6" />
          </button>
          {list.length > 1 && (
            <>
              <button type="button" aria-label="Previous" className="absolute left-3 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" onClick={(e) => (e.stopPropagation(), move(-1))}>
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button type="button" aria-label="Next" className="absolute right-3 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" onClick={(e) => (e.stopPropagation(), move(1))}>
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}
          <figure className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            {cur.type === 'video' && youtubeId(cur.url) ? (
              <iframe title={cur.title || 'Video'} src={`https://www.youtube-nocookie.com/embed/${youtubeId(cur.url)}?autoplay=1`} className="aspect-video w-[min(90vw,64rem)] rounded-xl" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
            ) : cur.type === 'video' ? (
              <video src={cur.url} controls autoPlay className="max-h-[80vh] rounded-xl" />
            ) : (
              <img src={img(cur.url, 1600, { format: 'webp' })} alt={cur.title || 'Photo from Navyug Medical Center'} className="max-h-[82vh] w-auto rounded-xl object-contain" />
            )}
            {cur.title && <figcaption className="mt-3 text-center text-white/85">{cur.title}</figcaption>}
          </figure>
        </div>
      )}
    </>
  );
}
