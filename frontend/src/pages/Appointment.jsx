import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarCheck2, CalendarClock, Check, ChevronLeft, Moon, Phone, Search, Siren, Sun, Sunrise, UserRound, X } from 'lucide-react';
import { toast } from 'sonner';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import { Honeypot, Input, Select, Textarea } from '../components/ui/Field.jsx';
import { RX, isEmail, isMobile } from '../lib/validate.js';
import { Empty, Skeleton, SkeletonGroup, Spinner } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useSite } from '../lib/site.jsx';
import { api } from '../lib/api.js';
import { DAYS, istToday, niceDate, telHref, time12, weekdayOf } from '../lib/format.js';
import { nextOpd, onLeaveOn, opdLine } from '../lib/opd.js';

const STEPS = ['Doctor', 'Date & time', 'Your details'];
const WEEK = [1, 2, 3, 4, 5, 6, 0]; // Monday first, as on an Indian wall calendar

function Steps({ step, onJump }) {
  return (
    <ol className="flex items-center gap-1.5 sm:gap-2" aria-label="Booking steps">
      {STEPS.map((s, i) => {
        const done = i < step;
        const inner = (
          <>
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-semibold ${done ? 'bg-leaf text-white' : i === step ? 'bg-navy-800 text-white' : 'bg-mist text-muted'}`}>
              {done ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span className={`text-sm ${i === step ? 'font-semibold text-navy-900' : 'text-muted'} ${i === step ? '' : 'hidden sm:inline'}`}>{s}</span>
          </>
        );
        return (
          <li key={s} className="flex items-center gap-1.5 sm:gap-2" aria-current={i === step ? 'step' : undefined}>
            {done ? (
              <button type="button" onClick={() => onJump(i)} className="flex items-center gap-2 rounded-full hover:underline" aria-label={`Back to ${s}`}>
                {inner}
              </button>
            ) : (
              <span className="flex items-center gap-2">{inner}</span>
            )}
            {i < STEPS.length - 1 && <span className="mx-0.5 h-px w-5 bg-line sm:w-8" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}

function DoctorRow({ d, selected, onPick }) {
  const next = nextOpd(d);
  const days = new Set((d.schedule || []).map((s) => s.day));
  return (
    <li>
      <button
        type="button"
        onClick={() => onPick(d._id)}
        aria-pressed={selected}
        className={`relative flex h-full w-full flex-col rounded-2xl border p-4 text-left transition-colors ${selected ? 'border-navy-800 bg-navy-50 ring-1 ring-navy-800' : 'border-line bg-white hover:border-navy-300'}`}
      >
        <span className="flex items-start gap-3.5 pr-7">
          <span className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-navy-50" style={{ containerType: 'inline-size' }}>
            <Img src={d.photo} width={160} fallbackName={d.name} className="h-full w-full object-top" />
          </span>
          <span className="min-w-0">
            <span className="block font-semibold leading-snug text-navy-900">{d.name}</span>
            {d.department?.name && <span className="mt-0.5 block text-sm font-semibold text-marigold-deep">{d.department.name}</span>}
            {d.designation && <span className="block text-sm text-muted">{d.designation}</span>}
          </span>
        </span>
        <span className={`absolute right-4 top-4 grid h-6 w-6 place-items-center rounded-full border-2 ${selected ? 'border-navy-800 bg-navy-800 text-white' : 'border-line bg-white'}`} aria-hidden="true">
          {selected && <Check className="h-3.5 w-3.5" />}
        </span>
        <span className="mt-auto block pt-4">
          <span className="block border-t border-line pt-3">
            {next && (
              <span className={`flex items-center gap-1.5 text-sm font-semibold ${next.state === 'in' ? 'text-leaf' : next.state === 'leave' || next.state === 'off' ? 'text-alert' : 'text-navy-700'}`}>
                <CalendarClock className="h-4 w-4 shrink-0" /> {opdLine(next)}
              </span>
            )}
            {days.size > 0 && (
              <span className="mt-2.5 flex gap-1" aria-label={`OPD days: ${WEEK.filter((x) => days.has(x)).map((x) => DAYS[x]).join(', ')}`}>
                {WEEK.map((x) => (
                  <span key={x} className={`grid h-5 flex-1 place-items-center rounded text-[0.6rem] font-semibold ${days.has(x) ? 'bg-navy-800 text-white' : 'bg-mist text-navy-200'}`} aria-hidden="true">
                    {DAYS[x].slice(0, 2)}
                  </span>
                ))}
              </span>
            )}
          </span>
        </span>
      </button>
    </li>
  );
}

/** Three weeks laid out Monday to Sunday; only days the doctor sits (and isn't on leave) can be picked. */
function Calendar({ doctor, value, onChange }) {
  const today = istToday();
  const cells = useMemo(() => {
    const lead = WEEK.indexOf(weekdayOf(today));
    const out = Array.from({ length: lead }, (_, i) => ({ blank: true, key: `b${i}` }));
    for (let i = 0; i < 21; i++) {
      const ds = istToday(i);
      const wd = weekdayOf(ds);
      const sits = doctor ? doctor.schedule?.some((s) => s.day === wd) : wd !== 0;
      const leave = doctor ? onLeaveOn(doctor, ds) || doctor.available === false : false;
      out.push({ key: ds, ds, wd, open: sits && !leave, leave: sits && leave });
    }
    return out;
  }, [doctor, today]);
  const months = [...new Set(cells.filter((c) => c.ds).map((c) => niceDate(c.ds, { month: 'long', year: 'numeric' })))];

  return (
    <div>
      <p className="mb-3 font-semibold text-navy-900">{months.join(' – ')}</p>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2" role="grid" aria-label="Choose a date">
        {WEEK.map((d) => (
          <span key={d} className="pb-1 text-center text-xs font-semibold text-muted" aria-hidden="true">
            {DAYS[d]}
          </span>
        ))}
        {cells.map((c) =>
          c.blank ? (
            <span key={c.key} aria-hidden="true" />
          ) : (
            <button
              key={c.key}
              type="button"
              disabled={!c.open}
              onClick={() => onChange(c.ds)}
              aria-pressed={value === c.ds}
              aria-label={`${niceDate(c.ds, { weekday: 'long', day: 'numeric', month: 'long' })}${c.open ? '' : c.leave ? ', doctor on leave' : ', no OPD'}`}
              className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border text-sm transition-colors sm:aspect-[1.25] ${
                value === c.ds
                  ? 'border-navy-800 bg-navy-800 text-white'
                  : c.open
                    ? 'border-line bg-white font-semibold text-navy-900 hover:border-navy-400'
                    : 'cursor-not-allowed border-transparent bg-mist/70 text-navy-200'
              }`}
            >
              <span className="font-display text-lg leading-none sm:text-xl">{Number(c.ds.slice(8))}</span>
              {c.ds === today && <span className={`mt-1 text-[0.65rem] font-semibold ${value === c.ds ? 'text-white/80' : 'text-marigold-deep'}`}>Today</span>}
              {c.leave && <span className="mt-1 text-[0.65rem] font-semibold text-alert/70">Leave</span>}
            </button>
          )
        )}
      </div>
      <p className="mt-3 text-xs text-muted">Greyed-out days have no OPD for this doctor.</p>
    </div>
  );
}

const PARTS = [
  { k: 'Morning', icon: Sunrise, test: (t) => t < '12:00' },
  { k: 'Afternoon', icon: Sun, test: (t) => t >= '12:00' && t < '17:00' },
  { k: 'Evening', icon: Moon, test: (t) => t >= '17:00' },
];

function Slots({ slots, value, onChange }) {
  return (
    <div className="space-y-5">
      {PARTS.map((p) => {
        const list = slots.filter((s) => p.test(s.time));
        if (!list.length) return null;
        const free = list.filter((s) => s.available).length;
        return (
          <div key={p.k}>
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-navy-900">
              <p.icon className="h-4 w-4 text-marigold-deep" /> {p.k}
              <span className="font-normal text-muted">{free ? `${free} free` : 'Full'}</span>
            </p>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-2">
              {list.map((s) => (
                <button
                  key={s.time}
                  type="button"
                  disabled={!s.available}
                  onClick={() => onChange(s.time)}
                  aria-pressed={value === s.time}
                  className={`whitespace-nowrap rounded-xl border px-2 py-2.5 text-sm font-semibold tabular-nums transition-colors disabled:cursor-not-allowed disabled:border-transparent disabled:bg-mist disabled:font-normal disabled:text-navy-200 disabled:line-through ${value === s.time ? 'border-marigold bg-marigold text-navy-950' : 'border-line bg-white text-navy-800 hover:border-navy-400'}`}
                >
                  {time12(s.time)}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The booking so far. On desktop it sits beside the form; on phones above it. */
function Summary({ doctor, deptName, date, slot, onChange, compact }) {
  const rows = [
    ['Doctor', doctor ? doctor.name : deptName ? `Any doctor in ${deptName}` : null, 0],
    ['Date', date ? niceDate(date, { weekday: 'short', day: 'numeric', month: 'short' }) : null, 1],
    ['Time', slot ? time12(slot) : date && !doctor ? 'Front desk will call' : null, 1],
  ];
  if (compact) {
    const bits = rows.filter(([, v]) => v).map(([, v]) => v);
    if (!bits.length) return null;
    return (
      <div className="mb-6 flex items-center gap-3 rounded-2xl bg-mist px-4 py-3 text-sm lg:hidden">
        <CalendarCheck2 className="h-5 w-5 shrink-0 text-navy-500" />
        <span className="min-w-0 flex-1 font-semibold text-navy-900">{bits.join(', ')}</span>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-[var(--radius-panel)] border border-line bg-white">
      <div className="flex items-center gap-4 border-b border-line p-5">
        <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-navy-50" style={{ containerType: 'inline-size' }}>
          {doctor ? <Img src={doctor.photo} width={160} fallbackName={doctor.name} className="h-full w-full object-top" /> : <span className="grid h-full w-full place-items-center text-navy-300"><UserRound className="h-6 w-6" /></span>}
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold leading-tight">Your appointment</h2>
          <p className="truncate text-sm text-muted">{doctor ? doctor.department?.name || doctor.specialisation : 'Nothing chosen yet'}</p>
        </div>
      </div>
      <dl className="divide-y divide-line">
        {rows.map(([k, v, step]) => (
          <div key={k} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
            <dt className="text-muted">{k}</dt>
            <dd className="flex min-w-0 items-center gap-2 text-right">
              {v ? <span className="truncate font-semibold text-navy-900">{v}</span> : <span className="text-navy-200">Not chosen</span>}
              {v && onChange && (
                <button type="button" onClick={() => onChange(step)} className="text-xs font-semibold text-navy-600 hover:underline">
                  Change
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {doctor?.consultationFee ? <p className="border-t border-line bg-mist px-5 py-3 text-sm text-muted">Consultation fee ₹{doctor.consultationFee}, paid at the hospital.</p> : null}
    </div>
  );
}

export default function Appointment() {
  const { settings } = useSite();
  const [params] = useSearchParams();
  const docs = useFetch('/doctors', { params: { limit: 300 } });
  const depts = useFetch('/departments', { params: { limit: 100 } });
  const panel = useRef(null);

  const [step, setStep] = useState(0);
  const [department, setDepartment] = useState(params.get('department') || '');
  const [doctorId, setDoctorId] = useState(params.get('doctor') || '');
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('');
  const [slots, setSlots] = useState(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [form, setForm] = useState({ patientName: '', phone: '', email: '', age: '', gender: '', message: '', confirm_url: '' });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);

  const doctors = useMemo(() => docs.data?.items || [], [docs.data]);
  const doctor = doctors.find((d) => d._id === doctorId);
  const deptList = (depts.data?.items || []).filter((d) => doctors.some((doc) => doc.department?._id === d._id));
  const deptName = deptList.find((d) => d._id === department)?.name;

  // Coming from a doctor's "Book appointment" button: skip straight to the calendar.
  useEffect(() => {
    if (doctor && !department && doctor.department?._id) setDepartment(doctor.department._id);
    if (doctor && params.get('doctor') && step === 0) setStep(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctor]);

  const q = query.trim().toLowerCase();
  const shown = doctors.filter(
    (d) =>
      (!department || d.department?._id === department) &&
      (!q || [d.name, d.specialisation, d.department?.name, d.designation].some((v) => v?.toLowerCase().includes(q)))
  );

  useEffect(() => {
    setSlot('');
    setSlots(null);
    if (!doctor || !date) return undefined;
    const ctrl = new AbortController();
    setSlotsLoading(true);
    api(`/public/doctors/${doctor._id}/slots`, { params: { date }, signal: ctrl.signal })
      .then(setSlots)
      .catch((e) => {
        if (e.name === 'AbortError') return;
        toast.error(e.message);
        setSlots({ slots: [], note: 'Free times could not be loaded. Pick the date again, or call the front desk to book.' });
      })
      // A cancelled request (date changed, or React re-running the effect) must not end the loading state.
      .finally(() => !ctrl.signal.aborted && setSlotsLoading(false));
    return () => ctrl.abort();
  }, [doctor, date]);

  // Keep the step's start in view when moving between steps.
  const go = (s) => {
    setStep(s);
    requestAnimationFrame(() => {
      const top = panel.current?.getBoundingClientRect().top;
      if (top !== undefined && top < 80) window.scrollBy({ top: top - 110, behavior: 'smooth' });
    });
  };

  const pickDoctor = (id) => {
    setDoctorId(id);
    setDate('');
    go(1);
  };

  const setF = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const canNext1 = Boolean(date && (!doctor || slot));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    const name = form.patientName.trim();
    if (name.length < 2) errs.patientName = 'Enter the patient’s full name.';
    else if (!RX.personName.test(name)) errs.patientName = 'Use letters, spaces and dots only.';
    if (!isMobile(form.phone)) errs.phone = 'Enter a 10-digit mobile number, e.g. 98765 43210.';
    if (form.email.trim() && !isEmail(form.email.trim())) errs.email = 'Check the email address, or leave it blank.';
    if (form.age !== '' && (!Number.isInteger(Number(form.age)) || Number(form.age) < 0 || Number(form.age) > 120)) errs.age = 'Enter age in years (0–120).';
    if ((form.message.match(/(https?:\/\/|www\.)/gi) || []).length > 1) errs.message = 'Please remove the web links from your message.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      // Take the patient to the first field that needs fixing.
      const formEl = e.currentTarget;
      requestAnimationFrame(() => {
        const bad = formEl.querySelector('[aria-invalid="true"]');
        bad?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        bad?.focus({ preventScroll: true });
      });
      return;
    }
    setSending(true);
    try {
      const res = await api('/public/appointments', { method: 'POST', body: { ...form, department, doctor: doctorId, date, slot } });
      setDone(res);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err.details) {
        setErrors(err.details);
        if (err.details.slot || err.details.date) go(1);
      }
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <>
        <Seo title="Appointment requested" noindex />
        <section className="section">
          <div className="container-x max-w-2xl text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-leaf-soft text-leaf">
              <CalendarCheck2 className="h-8 w-8" />
            </span>
            <h1 className="h-section mt-6">Appointment request sent</h1>
            <p className="lede mx-auto mt-3">Our front desk will call you on {form.phone} to confirm. Keep your reference number handy.</p>
            <dl className="mx-auto mt-8 max-w-md divide-y divide-line rounded-[var(--radius-panel)] border border-line text-left">
              {[
                ['Reference number', done.refNo],
                ['Doctor', done.doctor],
                ['Department', done.department],
                ['Date', niceDate(done.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })],
                ['Time', done.slot ? time12(done.slot) : 'Front desk will confirm'],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-5 py-3">
                    <dt className="text-muted">{k}</dt>
                    <dd className={`text-right font-semibold text-navy-900 ${k === 'Reference number' ? 'font-display text-lg tracking-wide' : ''}`}>{v}</dd>
                  </div>
                ))}
            </dl>
            <p className="mx-auto mt-6 max-w-md text-sm text-muted">Please arrive 15 minutes early with a photo ID and any old reports or prescriptions.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/" className="btn-primary">
                Back to home
              </Link>
              <button type="button" className="btn-ghost" onClick={() => window.print()}>
                Print this page
              </button>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <Seo title="Book an appointment" description="Book an OPD appointment at Navyug Medical Center online: choose a department, doctor, date and time slot." />
      <PageHero crumb="Book appointment" image="appointment" compact title="Book an appointment" intro="Three short steps. We call you to confirm before your visit." />

      <section className="section !pt-8">
        <div className="container-x grid gap-8 lg:grid-cols-[1fr_21rem] lg:gap-10">
          <div ref={panel} className="min-w-0 rounded-[var(--radius-panel)] border border-line bg-white p-5 sm:p-8">
            <Steps step={step} onJump={go} />
            <div className="mt-8">
              <Summary compact doctor={doctor} deptName={deptName} date={step > 0 ? date : ''} slot={step > 1 ? slot : ''} />
            </div>

            {step === 0 && (
              <div>
                <h2 className="text-2xl">Who would you like to see?</h2>
                <p className="mt-1 text-muted">Not sure which doctor? Choose the speciality and the front desk will suggest one.</p>

                <div className="relative mt-6">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-navy-300" aria-hidden="true" />
                  <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by doctor name or problem area" aria-label="Search doctors" className="input !py-3 pl-11 pr-10" />
                  {query && (
                    <button type="button" onClick={() => setQuery('')} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-mist" aria-label="Clear search">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {deptList.length > 1 && (
                  <div role="group" aria-label="Speciality" className="scrollbar-none -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-wrap lg:px-0">
                    {[{ _id: '', name: 'All' }, ...deptList].map((d) => (
                      <button
                        key={d._id || 'all'}
                        type="button"
                        aria-pressed={department === d._id}
                        onClick={() => {
                          setDepartment(d._id);
                          if (doctor && d._id && doctor.department?._id !== d._id) setDoctorId('');
                        }}
                        className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors ${department === d._id ? 'border-navy-800 bg-navy-800 text-white' : 'border-line bg-white text-navy-800 hover:border-navy-300'}`}
                      >
                        {d.name}
                      </button>
                    ))}
                  </div>
                )}

                {docs.loading && !docs.data ? (
                  <SkeletonGroup as="ul" label="Loading doctors" className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-4">
                    {Array.from({ length: 6 }, (_, i) => (
                      <li key={i} className="rounded-2xl border border-line bg-white p-4">
                        <div className="flex items-start gap-3.5">
                          <Skeleton className="h-16 w-16 shrink-0" />
                          <div className="flex-1 space-y-2 pt-1">
                            <Skeleton className="h-4 w-3/4 rounded-md" />
                            <Skeleton className="h-3 w-1/2 rounded-md" />
                            <Skeleton className="h-3 w-2/5 rounded-md" />
                          </div>
                        </div>
                        <div className="mt-4 border-t border-line pt-3">
                          <Skeleton className="h-3.5 w-2/5 rounded-md" />
                          <div className="mt-2.5 flex gap-1">
                            {Array.from({ length: 7 }, (_, d) => (
                              <Skeleton key={d} className="h-5 flex-1 rounded" />
                            ))}
                          </div>
                        </div>
                      </li>
                    ))}
                  </SkeletonGroup>
                ) : (
                  <ul className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-4" aria-label="Doctors">
                    {shown.map((d) => (
                      <DoctorRow key={d._id} d={d} selected={doctorId === d._id} onPick={pickDoctor} />
                    ))}
                        {!shown.length && (
                      <li className="sm:col-span-2">
                        {doctors.length === 0 ? (
                          <Empty
                            framed
                            className="py-10"
                            title="No doctors are listed for online booking yet"
                            text="Call the front desk and they will book your appointment."
                            action={settings.contact.phone && <a href={telHref(settings.contact.phone)} className="btn-book"><Phone className="h-4 w-4" /> Call {settings.contact.phone}</a>}
                            admin={{ to: '/admin/doctors?new=1', label: 'Add a doctor' }}
                          />
                        ) : (
                          <p className="rounded-2xl bg-mist px-5 py-4 text-muted">No doctor matches {query ? `“${query}”` : 'this speciality'}. Try a speciality instead, or call us and we will help.</p>
                        )}
                      </li>
                    )}
                  </ul>
                )}

                {department && (
                  <button
                    type="button"
                    onClick={() => {
                      setDoctorId('');
                      setDate('');
                      go(1);
                    }}
                    className="mt-3 flex w-full items-center gap-4 rounded-2xl border border-dashed border-navy-200 p-4 text-left hover:border-navy-400"
                  >
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-mist text-navy-400">
                      <UserRound className="h-6 w-6" />
                    </span>
                    <span>
                      <span className="block font-semibold text-navy-900">Any available doctor in {deptName}</span>
                      <span className="block text-sm text-muted">Pick a day; the front desk assigns the doctor and calls you with the time.</span>
                    </span>
                  </button>
                )}
              </div>
            )}

            {step === 1 && (
              <div>
                <h2 className="text-2xl">{doctor ? `When would you like to see ${doctor.name}?` : 'Which day suits you?'}</h2>
                {doctor?.onLeave && doctor.leaveNote && <p className="mt-3 rounded-xl bg-alert-soft px-4 py-2.5 text-sm text-alert">{doctor.leaveNote}</p>}

                <div className="mt-6 grid gap-8 xl:grid-cols-[minmax(0,22rem)_1fr]">
                  <Calendar doctor={doctor} value={date} onChange={setDate} />

                  <div aria-live="polite">
                    {!date ? (
                      <div className="grid h-full min-h-40 place-items-center rounded-2xl border border-dashed border-line p-6 text-center text-muted">Pick a date to see free times.</div>
                    ) : !doctor ? (
                      <p className="rounded-2xl bg-mist px-5 py-4 text-muted">
                        {niceDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}. The front desk will assign the first available {deptName ? `${deptName} ` : ''}doctor and call you with the time.
                      </p>
                    ) : slotsLoading || !slots ? (
                      <SkeletonGroup label="Checking free times">
                        <Skeleton className="mb-4 h-4 w-48 rounded-md" />
                        {[6, 4].map((n, g) => (
                          <div key={g} className="mb-5">
                            <Skeleton className="mb-2 h-3.5 w-28 rounded-md" />
                            <div className="grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-2">
                              {Array.from({ length: n }, (_, i) => (
                                <Skeleton key={i} className="h-11" />
                              ))}
                            </div>
                          </div>
                        ))}
                      </SkeletonGroup>
                    ) : slots?.slots?.some((s) => s.available) ? (
                      <>
                        <p className="mb-4 font-semibold text-navy-900">{niceDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                        <Slots slots={slots.slots} value={slot} onChange={setSlot} />
                      </>
                    ) : (
                      <p className="rounded-2xl bg-mist px-5 py-4 text-muted">{slots?.note || 'All times on this day are booked. Please choose another date.'}</p>
                    )}
                    {errors.slot && <p className="field-error">{errors.slot}</p>}
                    {errors.date && <p className="field-error">{errors.date}</p>}
                  </div>
                </div>

                <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-6">
                  <button type="button" onClick={() => go(0)} className="btn-ghost">
                    <ChevronLeft className="h-4 w-4" /> Back
                  </button>
                  <div className="flex items-center gap-3">
                    {!canNext1 && <span className="hidden text-sm text-muted sm:inline">{date ? 'Choose a time' : 'Choose a date'}</span>}
                    <button type="button" disabled={!canNext1} onClick={() => go(2)} className="btn-primary disabled:!bg-navy-100 disabled:!text-navy-400 disabled:!opacity-100">
                      Continue
                    </button>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <form onSubmit={submit} noValidate className="relative">
                <Honeypot value={form.confirm_url} onChange={setF('confirm_url')} />
                <h2 className="text-2xl">Patient details</h2>
                <p className="mt-1 text-muted">We use these only to confirm this appointment.</p>
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <Input label="Patient’s full name" required maxLength={100} value={form.patientName} onChange={setF('patientName')} error={errors.patientName} autoComplete="name" />
                  <Input label="Mobile number" required type="tel" inputMode="tel" maxLength={16} value={form.phone} onChange={setF('phone')} error={errors.phone} autoComplete="tel" placeholder="98765 43210" hint="We call this number to confirm" />
                  <div className="grid grid-cols-2 gap-4">
                    <Input label="Age" type="number" inputMode="numeric" min="0" max="120" step="1" value={form.age} onChange={setF('age')} error={errors.age} />
                    <Select
                      label="Gender"
                      value={form.gender}
                      onChange={setF('gender')}
                      placeholder="Select"
                      options={[
                        { value: 'female', label: 'Female' },
                        { value: 'male', label: 'Male' },
                        { value: 'other', label: 'Other' },
                      ]}
                    />
                  </div>
                  <Input label="Email" type="email" maxLength={120} value={form.email} onChange={setF('email')} error={errors.email} hint="Optional, for a copy of the request" autoComplete="email" />
                  <Textarea className="sm:col-span-2" label="Reason for visit" rows={3} maxLength={1000} value={form.message} onChange={setF('message')} error={errors.message} placeholder="For example: fever for three days, follow-up after surgery (optional)" />
                </div>
                <p className="mt-5 text-sm text-muted">
                  By requesting an appointment you agree to be contacted about it. Read our{' '}
                  <Link to="/privacy-policy" className="link">
                    privacy policy
                  </Link>
                  .
                </p>
                <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-6">
                  <button type="button" onClick={() => go(1)} className="btn-ghost">
                    <ChevronLeft className="h-4 w-4" /> Back
                  </button>
                  <button type="submit" disabled={sending} className="btn-book px-6">
                    {sending ? <Spinner className="h-4 w-4" /> : <CalendarCheck2 className="h-5 w-5" />} Request appointment
                  </button>
                </div>
              </form>
            )}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="hidden lg:block">
              <Summary doctor={doctor} deptName={deptName} date={date} slot={slot} onChange={step > 0 ? go : null} />
            </div>
            <div className="rounded-[var(--radius-panel)] bg-mist p-5">
              <h2 className="font-display text-lg font-semibold">Prefer to call?</h2>
              <p className="mt-1 text-sm text-muted">The front desk can book for you during OPD hours.</p>
              {settings.contact.phone && (
                <a href={telHref(settings.contact.phone)} className="btn-ghost mt-4 w-full">
                  <Phone className="h-4 w-4" /> {settings.contact.phone}
                </a>
              )}
              {(settings.opdTimings || []).length > 0 && (
                <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
                  {settings.opdTimings.map((o) => (
                    <div key={o.label}>
                      <dt className="font-semibold text-navy-900">{o.label}</dt>
                      <dd className="text-muted">{o.time}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
            {settings.contact.emergency && (
              <a href={telHref(settings.contact.emergency)} className="flex items-center gap-3 rounded-[var(--radius-panel)] border border-alert/20 bg-alert-soft p-4 text-alert hover:bg-alert hover:text-white">
                <Siren className="h-6 w-6 shrink-0" />
                <span>
                  <span className="block text-sm">Emergency? Don’t book, call now</span>
                  <span className="block text-lg font-bold tabular-nums">{settings.contact.emergency}</span>
                </span>
              </a>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
