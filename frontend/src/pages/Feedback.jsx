import { useRef, useState } from 'react';
import { CheckCircle2, MessageSquareHeart, Send, Star } from 'lucide-react';
import { toast } from 'sonner';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import ReviewCard, { Stars } from '../components/ui/ReviewCard.jsx';
import { Honeypot, Input, Textarea } from '../components/ui/Field.jsx';
import { CardSkeleton, Empty, ErrorState, SkeletonGrid, Spinner } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useSite } from '../lib/site.jsx';
import { api } from '../lib/api.js';
import { RX, isMobile } from '../lib/validate.js';

const WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
const EMPTY = { rating: 0, name: '', phone: '', location: '', treatment: '', message: '', consent: false, confirm_url: '' };
const MAX = 1000;

/** Same rules the server applies, so mistakes show up before sending. */
function check(f) {
  const e = {};
  const name = f.name.trim();
  if (!f.rating) e.rating = 'Choose a rating from 1 to 5 stars.';
  if (name.length < 2) e.name = 'Enter your name.';
  else if (!RX.personName.test(name)) e.name = 'Use letters, spaces and dots only.';
  if (f.phone.trim() && !isMobile(f.phone)) e.phone = 'Enter a valid 10-digit mobile number, or leave it empty.';
  if (f.message.trim().length < 10) e.message = 'Write at least a line about your experience.';
  else if (/(https?:\/\/|www\.)/i.test(f.message)) e.message = 'Please remove web links from your feedback.';
  if (!f.consent) e.consent = 'Please agree to show your feedback on the website.';
  return e;
}

function StarPicker({ value, onChange, error }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset>
      <legend className="field-label">
        Your rating<span className="text-alert"> *</span>
      </legend>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2" onMouseLeave={() => setHover(0)}>
        <div className="flex" role="radiogroup" aria-label="Rating" aria-invalid={Boolean(error) || undefined} aria-describedby={error ? 'rating-err' : undefined}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} onMouseEnter={() => setHover(n)} className="cursor-pointer rounded-lg p-1 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-1 has-[input:focus-visible]:outline-navy-600">
              <input type="radio" name="rating" value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" />
              <span className="sr-only">
                {n} star{n > 1 ? 's' : ''}, {WORDS[n]}
              </span>
              <Star aria-hidden="true" className={`h-9 w-9 transition-transform sm:h-10 sm:w-10 ${n <= shown ? 'scale-105 fill-marigold text-marigold' : 'text-navy-200'}`} strokeWidth={1.5} />
            </label>
          ))}
        </div>
        <span className={`text-base font-semibold ${shown ? 'text-navy-900' : 'text-muted'}`} aria-live="polite">
          {shown ? WORDS[shown] : 'Tap a star'}
        </span>
      </div>
      {error && (
        <p id="rating-err" className="field-error">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function FeedbackForm({ onPosted }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const setF = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const problems = check(form);
    setErrors(problems);
    if (Object.keys(problems).length) return toast.error('Please check the highlighted fields.');
    setSending(true);
    try {
      await api('/public/feedback', { method: 'POST', body: form });
      setDone(true);
      setForm(EMPTY);
      onPosted();
    } catch (err) {
      if (err.details) setErrors(err.details);
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div className="flex h-full flex-col items-start justify-center rounded-[var(--radius-panel)] border border-leaf/30 bg-leaf-soft/60 p-6 sm:p-8" role="status">
        <CheckCircle2 className="h-10 w-10 text-leaf" />
        <h2 className="mt-4 font-display text-2xl font-semibold text-navy-900">Thank you for your feedback</h2>
        <p className="mt-2 text-ink/80">Your review is now on this page. It helps other patients, and it helps us improve.</p>
        <button type="button" onClick={() => setDone(false)} className="btn-ghost mt-6">
          Write another review
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="relative rounded-[var(--radius-panel)] border border-line bg-white p-5 shadow-[0_18px_40px_-28px_rgb(22_34_107/0.45)] sm:p-8">
      <h2 className="font-display text-2xl font-semibold text-navy-900 sm:text-[1.75rem]">Share your experience</h2>
      <p className="mt-1 text-muted">How was your visit, treatment or stay with us?</p>
      <Honeypot value={form.confirm_url} onChange={setF('confirm_url')} />

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <StarPicker value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} error={errors.rating} />
        </div>
        <Input label="Your name" required maxLength={80} value={form.name} onChange={setF('name')} error={errors.name} autoComplete="name" />
        <Input label="Mobile number" type="tel" inputMode="tel" maxLength={16} value={form.phone} onChange={setF('phone')} error={errors.phone} hint="Optional. Never shown on the website." autoComplete="tel" />
        <Input label="Town or village" maxLength={80} value={form.location} onChange={setF('location')} error={errors.location} placeholder="e.g. Basti" autoComplete="address-level2" />
        <Input label="Treatment or department" maxLength={80} value={form.treatment} onChange={setF('treatment')} error={errors.treatment} placeholder="e.g. Delivery, Hernia surgery" />
        <Textarea
          className="sm:col-span-2"
          label="Your feedback"
          required
          rows={5}
          maxLength={MAX}
          value={form.message}
          onChange={setF('message')}
          error={errors.message}
          hint={`${form.message.length}/${MAX}`}
          placeholder="Tell us about the doctors, nursing staff, cleanliness, waiting time…"
        />
        <div className="sm:col-span-2">
          <label className="flex cursor-pointer items-start gap-3 text-[0.95rem] text-ink/85">
            <input
              type="checkbox"
              checked={form.consent}
              onChange={(e) => setForm((f) => ({ ...f, consent: e.target.checked }))}
              aria-invalid={Boolean(errors.consent) || undefined}
              aria-describedby={errors.consent ? 'consent-err' : undefined}
              className="mt-1 h-4 w-4 shrink-0 accent-navy-700"
            />
            <span>I agree that my name, town and feedback can be shown on this website. I have not included anyone’s medical details.</span>
          </label>
          {errors.consent && (
            <p id="consent-err" className="field-error">
              {errors.consent}
            </p>
          )}
        </div>
        <div className="sm:col-span-2">
          <button type="submit" disabled={sending} className="btn-primary w-full sm:w-auto">
            {sending ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />} Post my feedback
          </button>
        </div>
      </div>
    </form>
  );
}

function Summary({ summary }) {
  const { average, count, breakdown } = summary;
  return (
    <div className="rounded-[var(--radius-panel)] bg-navy-900 p-6 text-white sm:p-8">
      <p className="text-sm text-white/70">Average patient rating</p>
      <div className="mt-2 flex items-end gap-4">
        <span className="font-display text-6xl font-semibold leading-none tabular-nums">{count ? average.toFixed(1) : '–'}</span>
        <span className="pb-1">
          <Stars value={average} className="h-5 w-5" />
          <span className="mt-1 block text-sm text-white/70">
            from {count} review{count === 1 ? '' : 's'}
          </span>
        </span>
      </div>
      <ul className="mt-6 space-y-2" aria-label="Ratings breakdown">
        {[5, 4, 3, 2, 1].map((r) => {
          const n = breakdown[r] || 0;
          const pct = count ? Math.round((n / count) * 100) : 0;
          return (
            <li key={r} className="grid grid-cols-[3.2rem_1fr_2rem] items-center gap-3 text-sm">
              <span className="flex items-center gap-1 tabular-nums text-white/80">
                {r} <Star aria-hidden="true" className="h-3.5 w-3.5 fill-marigold text-marigold" />
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-white/15">
                <span className="block h-full rounded-full bg-marigold" style={{ width: `${pct}%` }} />
              </span>
              <span className="text-right tabular-nums text-white/70">{n}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 border-t border-white/15 pt-5 text-sm leading-relaxed text-white/70">
        Reviews appear here as soon as they are posted. Reviews with abusive language, advertising or someone’s private medical details may be removed.
      </p>
    </div>
  );
}

export default function Feedback() {
  const { settings } = useSite();
  const [page, setPage] = useState(1);
  const listRef = useRef(null);
  const { data, error, loading, reload } = useFetch('/public/feedback', { params: { page }, cacheMs: 0 });

  const go = (p) => {
    setPage(p);
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <Seo title="Patient feedback and reviews" description={`Read reviews from patients of ${settings.hospitalName}, Basti, and share your own experience of our doctors, staff and care.`} />
      <PageHero image="about" title="Patient feedback" intro="Read what patients say about their care with us, and tell us about your own visit. Every review is read by our team." />

      <section className="section !pt-8 sm:!pt-12">
        <div className="container-x grid items-start gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-10">
          <div className="lg:sticky lg:top-28">{data?.summary ? <Summary summary={data.summary} /> : <div className="h-80 animate-pulse rounded-[var(--radius-panel)] bg-mist" />}</div>
          <FeedbackForm
            onPosted={() => {
              setPage(1);
              reload();
            }}
          />
        </div>
      </section>

      <section ref={listRef} className="section scroll-mt-24 border-t border-line bg-mist" aria-labelledby="reviews">
        <div className="container-x">
          <h2 id="reviews" className="h-section">
            What our patients say
          </h2>
          {data && <p className="mt-1 text-muted">{data.total ? `${data.total} review${data.total === 1 ? '' : 's'}, newest first.` : ''}</p>}

          <div className="mt-6 sm:mt-8">
            {error && <ErrorState error={error} onRetry={reload} />}
            {loading && !data ? (
              <SkeletonGrid count={6} label="Loading reviews" className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                <CardSkeleton media="" label={false} lines={3} />
              </SkeletonGrid>
            ) : data?.items?.length === 0 ? (
              <Empty icon={MessageSquareHeart} title="No reviews yet" text="Be the first to share your experience using the form above." />
            ) : (
              <>
                <div className={`grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
                  {data?.items?.map((r) => (
                    <ReviewCard key={r._id} review={r} showDate />
                  ))}
                </div>
                {data?.pages > 1 && (
                  <nav aria-label="Review pages" className="mt-8 flex items-center justify-center gap-3">
                    <button type="button" className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => go(page - 1)}>
                      Newer
                    </button>
                    <span className="text-sm text-muted">
                      Page {data.page} of {data.pages}
                    </span>
                    <button type="button" className="btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => go(page + 1)}>
                      Older
                    </button>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
