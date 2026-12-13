import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import { Empty, ErrorState, ListSkeleton } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useSite } from '../lib/site.jsx';
import { telHref } from '../lib/format.js';

export default function Faq() {
  const { settings } = useSite();
  const faqs = useFetch('/public/faqs');
  const groups = {};
  for (const f of faqs.data || []) (groups[f.category] ||= []).push(f);

  return (
    <>
      <Seo
        title="FAQ, insurance & TPA"
        description="Answers to common questions about appointments, emergency, cashless insurance, TPA, billing and visiting hours at Navyug Medical Center."
        jsonLd={faqs.data && { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.data.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) }}
      />
      <PageHero crumb="FAQ" image="faq" title="Frequently asked questions" intro="Answers to what patients ask us most, and how cashless treatment works at our hospital." />

      <section className="section !pt-12">
        <div className="container-x grid gap-10 sm:gap-12 lg:grid-cols-[1fr_22rem]">
          <div>
            {faqs.error && <ErrorState error={faqs.error} onRetry={faqs.reload} />}
            {!faqs.loading && !faqs.error && faqs.data && Object.keys(groups).length === 0 && (
              <Empty framed title="No questions published yet" text="Call the front desk and we will answer your question." admin={{ to: '/admin/faqs?new=1', label: 'Add a question' }} />
            )}
            {faqs.loading && !faqs.data && (
              <div className="space-y-10">
                {[5, 4].map((rows, i) => (
                  <div key={i}>
                    <div className="mb-4 h-7 w-40 shimmer rounded-md" aria-hidden="true" />
                    <ListSkeleton rows={rows} />
                  </div>
                ))}
              </div>
            )}
            {Object.entries(groups).map(([cat, list]) => (
              <div key={cat} className="mb-10">
                <h2 className="text-2xl">{cat}</h2>
                <div className="mt-4 divide-y divide-line border-y border-line">
                  {list.map((f) => (
                    <details key={f._id} className="group">
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 text-base font-semibold text-navy-900 sm:text-lg [&::-webkit-details-marker]:hidden">
                        {f.question}
                        <ChevronDown className="mt-1 h-5 w-5 shrink-0 text-navy-400 transition-transform group-open:rotate-180" />
                      </summary>
                      <p className="max-w-[68ch] pb-5 text-ink/85">{f.answer}</p>
                    </details>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-[var(--radius-panel)] bg-navy-800 p-6 text-white">
              <h2 className="font-display text-xl font-semibold !text-white">Cashless admission in three steps</h2>
              <ol className="mt-5 space-y-4">
                {[
                  'Bring your policy card and photo ID to the insurance desk.',
                  'We send the pre-authorisation form to your insurer or TPA.',
                  'Once approved, treatment proceeds without upfront payment for covered costs.',
                ].map((text, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-marigold font-semibold text-navy-950">{i + 1}</span>
                    <span className="pt-0.5 text-white/85">{text}</span>
                  </li>
                ))}
              </ol>
              {settings.contact.phone && (
                <a href={telHref(settings.contact.phone)} className="btn-on-dark mt-6 w-full">
                  Call the insurance desk
                </a>
              )}
            </div>
            <Link to="/insurance" className="block rounded-[var(--radius-panel)] border border-line p-5 hover:border-navy-300">
              <span className="font-semibold text-navy-900">Is my insurance accepted?</span>
              <span className="mt-1 block text-sm text-muted">Search our list of insurance companies, TPAs and government schemes.</span>
            </Link>
            <Link to="/contact" className="block rounded-[var(--radius-panel)] border border-line p-5 hover:border-navy-300">
              <span className="font-semibold text-navy-900">Didn’t find your answer?</span>
              <span className="mt-1 block text-sm text-muted">Send us a message and we’ll reply within one working day.</span>
            </Link>
          </aside>
        </div>
      </section>

    </>
  );
}
