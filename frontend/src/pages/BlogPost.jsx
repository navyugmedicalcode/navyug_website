import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BadgeCheck } from 'lucide-react';
import Seo, { clip } from '../components/ui/Seo.jsx';
import Breadcrumbs from '../components/ui/Breadcrumbs.jsx';
import Img from '../components/ui/Img.jsx';
import { DetailSkeleton, ErrorState } from '../components/ui/States.jsx';
import NotFound from './NotFound.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useT } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { useSiteOrigin } from '../lib/ssr.js';
import { niceDate } from '../lib/format.js';

/** Who wrote the post: the linked doctor's credentials, or the hospital. Shown below the article. */
function AuthorBio({ doctor, hospital }) {
  if (doctor) {
    const role = [doctor.designation, doctor.specialisation || doctor.department?.name].filter(Boolean).join(', ');
    return (
      <aside aria-label="About the author" className="mt-10 flex gap-4 rounded-[var(--radius-panel)] border border-line bg-white p-5 sm:gap-5 sm:p-6">
        <Link to={`/doctors/${doctor.slug}`} className="block h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-navy-50 sm:h-24 sm:w-24" tabIndex={-1} aria-hidden="true" style={{ containerType: 'inline-size' }}>
          <Img src={doctor.photo} alt={doctor.name} width={96} sizes="96px" face fallbackName={doctor.name} className="h-full w-full object-top" />
        </Link>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-marigold-deep">
            <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Written by
          </p>
          <p className="mt-0.5 font-display text-xl font-semibold text-navy-900">
            <Link to={`/doctors/${doctor.slug}`} className="hover:underline">
              {doctor.name}
            </Link>
          </p>
          <p className="text-[0.95rem] text-navy-700">
            {[doctor.qualification, role].filter(Boolean).join(' · ')}
            {doctor.experience ? ` · ${doctor.experience} years of experience` : ''}
          </p>
          {doctor.about && <p className="mt-2 text-[0.95rem] text-muted">{clip(doctor.about, 220)}</p>}
          <Link to={`/doctors/${doctor.slug}`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:text-navy-900">
            View profile and OPD timings <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </aside>
    );
  }
  return (
    <aside aria-label="About the author" className="mt-10 rounded-[var(--radius-panel)] border border-line bg-white p-5 sm:p-6">
      <p className="text-sm font-semibold text-marigold-deep">Published by</p>
      <p className="mt-0.5 font-display text-xl font-semibold text-navy-900">{hospital.hospitalName}</p>
      <p className="mt-2 text-[0.95rem] text-muted">{clip(hospital.shortDescription, 240)}</p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
        <Link to="/about" className="inline-flex items-center gap-1 text-navy-700 hover:text-navy-900">
          About the hospital <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link to="/doctors" className="inline-flex items-center gap-1 text-navy-700 hover:text-navy-900">
          Our doctors <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}

/** The next newer and next older post, then others from the same category, then the newest: three in all. */
function relatedPosts(all, post) {
  const i = all.findIndex((x) => x.slug === post.slug);
  const picks = [all[i - 1], all[i + 1], ...all.filter((x) => x.category === post.category), ...all];
  const seen = new Set([post.slug]);
  return picks.filter((x) => x && !seen.has(x.slug) && seen.add(x.slug)).slice(0, 3);
}

export default function BlogPost() {
  const { slug } = useParams();
  const { t } = useT();
  const { settings } = useSite();
  const origin = useSiteOrigin();
  const { data: p, error, loading, reload } = useFetch(`/blog/${slug}`);
  // Other posts to read next (titles only). Each post links to its neighbours by date, so every post,
  // however old, is linked from other posts and not only from the blog list.
  const recent = useFetch('/blog', { params: { limit: 50 } });
  if (loading && !p) return <DetailSkeleton aside={false} />;
  if (error?.status === 404) return <NotFound />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!p) return null;

  const doctor = p.authorDoctor;
  const authorName = doctor?.name || p.author;
  const more = relatedPosts(recent.data?.items || [], p);
  const publisher = { '@type': 'Organization', name: settings.hospitalName, url: `${origin}/`, logo: { '@type': 'ImageObject', url: `${origin}/logo.png` } };
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: p.title,
    description: p.excerpt,
    image: p.coverImage ? [p.coverImage] : undefined,
    datePublished: p.publishedAt,
    dateModified: p.updatedAt || p.publishedAt,
    mainEntityOfPage: `${origin}/blog/${p.slug}`,
    author: doctor
      ? { '@type': 'Person', name: doctor.name, url: `${origin}/doctors/${doctor.slug}`, jobTitle: doctor.designation || doctor.specialisation, honorificSuffix: doctor.qualification, worksFor: publisher }
      : { '@type': 'Organization', name: authorName || settings.hospitalName, url: `${origin}/about` },
    publisher,
  };

  return (
    <article>
      <Seo
        title={p.title}
        description={p.excerpt}
        more={`${p.category} from ${settings.hospitalName}, Basti.`}
        image={p.coverImage}
        type="article"
        article={{
          publishedTime: p.publishedAt,
          modifiedTime: p.updatedAt,
          author: doctor ? `${origin}/doctors/${doctor.slug}` : undefined,
          section: p.category,
          tags: p.tags,
        }}
        jsonLd={article}
      />
      <header className="container-x max-w-4xl pt-8 sm:pt-12">
        <Breadcrumbs items={[{ label: t('nav.blog'), to: '/blog' }]} current={p.title} />
        <p className="mt-6 text-sm text-muted">
          <span className="font-semibold text-marigold-deep">{p.category}</span>
          <span className="mx-2 text-line">|</span>
          {niceDate(p.publishedAt, { day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
        <h1 className="h-display mt-3 !text-[clamp(2.2rem,4.5vw,3.6rem)]">{p.title}</h1>
        {authorName && (
          <p className="mt-3 text-muted sm:mt-4 sm:text-lg">
            By{' '}
            {doctor ? (
              <Link to={`/doctors/${doctor.slug}`} className="font-semibold text-navy-800 hover:underline">
                {doctor.name}
              </Link>
            ) : (
              authorName
            )}
            {doctor?.qualification && <span>, {doctor.qualification}</span>}
          </p>
        )}
      </header>
      <div className="container-x mt-10 max-w-5xl">
        <Img src={p.coverImage} alt={p.title} width={1400} eager className="aspect-[16/8] w-full rounded-[var(--radius-panel)]" label={p.title} />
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
        <AuthorBio doctor={doctor} hospital={settings} />
        <p className="mt-8 rounded-xl bg-mist p-4 text-sm text-muted">This article is for general awareness and is not a substitute for medical advice. Please consult a doctor about your own health.</p>
      </div>
      {more.length > 0 && (
        <section aria-labelledby="more-posts" className="border-t border-line bg-mist/50">
          <div className="container-x max-w-5xl py-12 sm:py-14">
            <h2 id="more-posts" className="text-2xl sm:text-3xl">
              More from the blog
            </h2>
            <ul className="mt-6 grid gap-5 sm:grid-cols-3">
              {more.map((x) => (
                <li key={x._id}>
                  <Link to={`/blog/${x.slug}`} className="group block overflow-hidden rounded-[var(--radius-panel)] border border-line bg-white">
                    <Img src={x.coverImage} alt={x.title} width={400} sizes="(max-width: 639px) 100vw, 320px" className="aspect-[16/10] w-full" label={x.title} />
                    <span className="block p-4">
                      <span className="block text-sm font-semibold text-marigold-deep">{x.category}</span>
                      <span className="mt-1 block font-display text-lg font-semibold leading-snug text-navy-900 group-hover:underline">{x.title}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </article>
  );
}
