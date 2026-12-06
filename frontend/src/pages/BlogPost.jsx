import { Link, useParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import { DetailSkeleton, ErrorState } from '../components/ui/States.jsx';
import NotFound from './NotFound.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useT } from '../lib/i18n.jsx';
import { niceDate } from '../lib/format.js';

export default function BlogPost() {
  const { slug } = useParams();
  const { t } = useT();
  const { data: p, error, loading, reload } = useFetch(`/blog/${slug}`);
  if (loading && !p) return <DetailSkeleton aside={false} />;
  if (error?.status === 404) return <NotFound />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!p) return null;

  return (
    <article>
      <Seo title={p.title} description={p.excerpt} image={p.coverImage} jsonLd={{ '@context': 'https://schema.org', '@type': 'Article', headline: p.title, datePublished: p.publishedAt, author: { '@type': 'Person', name: p.author }, image: p.coverImage }} />
      <header className="container-x max-w-4xl pt-12 sm:pt-16">
        <Link to="/blog" className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:text-navy-900">
          <ChevronLeft className="h-4 w-4" /> {t('nav.blog')}
        </Link>
        <p className="mt-6 text-sm text-muted">
          <span className="font-semibold text-marigold-deep">{p.category}</span>
          <span className="mx-2 text-line">|</span>
          {niceDate(p.publishedAt, { day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
        <h1 className="h-display mt-3 !text-[clamp(2.2rem,4.5vw,3.6rem)]">{p.title}</h1>
        {p.author && <p className="mt-3 text-muted sm:mt-4 sm:text-lg">By {p.author}</p>}
      </header>
      <div className="container-x mt-10 max-w-5xl">
        <Img src={p.coverImage} alt="" width={1400} eager className="aspect-[16/8] w-full rounded-[var(--radius-panel)]" label={p.title} />
      </div>
      <div className="container-x max-w-3xl py-12 sm:py-16">
        {p.excerpt && <p className="mb-8 text-xl leading-relaxed text-navy-900">{p.excerpt}</p>}
        <div className="prose-body text-[1.1rem]">
          {(p.content || '').split(/\n+/).filter(Boolean).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
        {p.tags?.length > 0 && (
          <ul className="mt-10 flex flex-wrap gap-2 border-t border-line pt-6">
            {p.tags.map((tag) => (
              <li key={tag} className="chip bg-mist text-navy-700">
                #{tag}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-8 rounded-xl bg-mist p-4 text-sm text-muted">This article is for general awareness and is not a substitute for medical advice. Please consult a doctor about your own health.</p>
      </div>
    </article>
  );
}
