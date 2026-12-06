import { useState } from 'react';
import { Clock, Mail, MapPin, Navigation, Phone, Send, Siren } from 'lucide-react';
import { toast } from 'sonner';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import { Honeypot, Input, Select, Textarea } from '../components/ui/Field.jsx';
import { Spinner } from '../components/ui/States.jsx';
import { SocialIcon } from '../components/ui/Social.jsx';
import { useSite, fullAddress } from '../lib/site.jsx';
import { useT } from '../lib/i18n.jsx';
import { api } from '../lib/api.js';
import { safeEmbed, safeHref, telHref, waHref } from '../lib/format.js';
import { RX, isEmail, isMobile } from '../lib/validate.js';

const EMPTY = { name: '', phone: '', email: '', subject: '', message: '', confirm_url: '' };

/** Same rules the server applies, so mistakes show up before sending. */
function checkEnquiry(f) {
  const e = {};
  const name = f.name.trim();
  if (name.length < 2) e.name = 'Enter your name.';
  else if (!RX.personName.test(name)) e.name = 'Use letters, spaces and dots only.';
  if (!f.phone.trim() && !f.email.trim()) e.phone = 'Give a phone number or email so we can reply.';
  if (f.phone.trim() && !isMobile(f.phone)) e.phone = 'Enter a valid 10-digit mobile number.';
  if (f.email.trim() && !isEmail(f.email.trim())) e.email = 'Enter a valid email.';
  if (f.message.trim().length < 5) e.message = 'Write a short message.';
  else if ((f.message.match(/(https?:\/\/|www\.)/gi) || []).length > 2) e.message = 'Please remove the web links from your message.';
  return e;
}

export default function Contact() {
  const { t } = useT();
  const { settings } = useSite();
  const c = settings.contact;
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const setF = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const problems = checkEnquiry(form);
    setErrors(problems);
    if (Object.keys(problems).length) return toast.error('Please check the highlighted fields.');
    setSending(true);
    try {
      await api('/public/enquiries', { method: 'POST', body: form });
      setSent(true);
      setForm(EMPTY);
      toast.success('Message sent. We’ll get back to you soon.');
    } catch (err) {
      if (err.details) setErrors(err.details);
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  const cards = [
    c.emergency && { icon: Siren, title: t('bar.emergency'), lines: [c.emergency, c.ambulance && `Ambulance ${c.ambulance}`], href: telHref(c.emergency), tone: 'text-alert bg-alert-soft' },
    c.phone && { icon: Phone, title: 'Front desk', lines: [c.phone, c.phoneAlt], href: telHref(c.phone), tone: 'text-navy-700 bg-navy-50' },
    c.email && { icon: Mail, title: 'Email', lines: [c.email], href: `mailto:${c.email}`, tone: 'text-navy-700 bg-navy-50' },
    c.whatsapp && { icon: null, wa: true, title: 'WhatsApp', lines: ['Chat with the front desk'], href: waHref(c.whatsapp), tone: 'text-leaf bg-leaf-soft' },
  ].filter(Boolean);

  return (
    <>
      <Seo title="Contact us" description={`Contact ${settings.hospitalName}: address, phone, emergency number, OPD timings and directions.`} />
      <PageHero compact image="contact" title="Contact us" intro="Call, write or visit. For emergencies, please call — don’t wait for a reply to a message." />

      <section className="section !pt-6 sm:!pt-12">
        <div className="container-x">
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {cards.map((k) => (
              <a key={k.title} href={k.href} target={k.wa ? '_blank' : undefined} rel="noreferrer" className="tap flex flex-col gap-2.5 rounded-2xl border border-line p-3.5 transition-colors hover:border-navy-300 active:bg-mist sm:flex-row sm:gap-4 sm:rounded-[var(--radius-panel)] sm:p-5">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${k.tone}`}>{k.wa ? <SocialIcon name="whatsapp" className="h-5 w-5" /> : <k.icon className="h-5 w-5" />}</span>
                <span className="min-w-0">
                  <span className="block font-semibold text-navy-900">{k.title}</span>
                  {k.lines.filter(Boolean).map((l) => (
                    <span key={l} className="block break-words text-[0.85rem] text-muted sm:text-[0.95rem]">
                      {l}
                    </span>
                  ))}
                </span>
              </a>
            ))}
          </div>

          <div className="mt-10 grid gap-10 sm:mt-12 lg:grid-cols-[1fr_1fr]">
            <div>
              <h2 className="h-section">Send us a message</h2>
              <p className="mt-2 text-muted">For enquiries about services, packages, reports or billing. We usually reply within one working day.</p>
              {sent && <p className="mt-5 rounded-xl bg-leaf-soft px-4 py-3 text-leaf">Thank you — your message has reached our team. We’ll contact you soon.</p>}
              <form onSubmit={submit} noValidate className="relative mt-6 grid gap-4 sm:grid-cols-2">
                <Honeypot value={form.confirm_url} onChange={setF('confirm_url')} />
                <Input label="Your name" required maxLength={100} value={form.name} onChange={setF('name')} error={errors.name} autoComplete="name" />
                <Input label="Mobile number" type="tel" inputMode="tel" maxLength={16} value={form.phone} onChange={setF('phone')} error={errors.phone} autoComplete="tel" />
                <Input label="Email" type="email" maxLength={120} value={form.email} onChange={setF('email')} error={errors.email} autoComplete="email" />
                <Select
                  label="Subject"
                  value={form.subject}
                  onChange={setF('subject')}
                  placeholder="Choose a topic"
                  options={['Appointment', 'Health check-up packages', 'Reports', 'Insurance / cashless', 'Billing', 'Feedback', 'Other'].map((s) => ({ value: s, label: s }))}
                />
                <Textarea className="sm:col-span-2" label="Message" required rows={5} maxLength={2000} hint={`${form.message.length}/2000`} value={form.message} onChange={setF('message')} error={errors.message} />
                <div className="sm:col-span-2">
                  <button type="submit" disabled={sending} className="btn-primary">
                    {sending ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />} Send message
                  </button>
                </div>
              </form>
            </div>

            <div className="flex flex-col gap-5">
              <div className="min-h-[20rem] flex-1 overflow-hidden rounded-[var(--radius-panel)] border border-line">
                {safeEmbed(c.mapEmbedUrl) && <iframe title="Map" src={safeEmbed(c.mapEmbedUrl)} className="h-full min-h-[20rem] w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />}
              </div>
              <div className="rounded-[var(--radius-panel)] bg-mist p-6">
                <p className="flex gap-3">
                  <MapPin className="mt-1 h-5 w-5 shrink-0 text-marigold-deep" />
                  <span className="sm:text-lg">{fullAddress(c)}</span>
                </p>
                {c.workingHours && (
                  <p className="mt-3 flex gap-3 text-muted">
                    <Clock className="mt-1 h-5 w-5 shrink-0" /> {c.workingHours}
                  </p>
                )}
                {safeHref(c.mapLink) && (
                  <a href={safeHref(c.mapLink)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5">
                    <Navigation className="h-4 w-4" /> {t('cta.directions')}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
