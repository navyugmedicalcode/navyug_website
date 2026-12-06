import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DAYS, DAYS_FULL, scheduleByDay, time12 } from '../../lib/format.js';

const WEEK = [1, 2, 3, 4, 5, 6, 0];

const sessionText = (list) => list.map((s) => `${time12(s.start)} – ${time12(s.end)}`);

/** Phones, one doctor: the week as a list of days. */
function WeekList({ doctor, todayDay }) {
  const by = scheduleByDay(doctor.schedule);
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-panel)] border border-line bg-white sm:hidden">
      {WEEK.map((d) => (
        <li key={d} className={`flex items-start justify-between gap-4 px-4 py-3 ${d === todayDay ? 'bg-marigold-soft/70' : ''}`}>
          <span className="font-semibold text-navy-900">
            {DAYS_FULL[d]}
            {d === todayDay && <span className="ml-2 rounded-full bg-marigold px-2 py-0.5 text-[0.7rem] font-bold text-navy-950">Today</span>}
          </span>
          <span className="text-right text-[0.95rem] tabular-nums">
            {by[d] ? (
              sessionText(by[d]).map((txt) => (
                <span key={txt} className="block font-medium text-navy-800">
                  {txt}
                </span>
              ))
            ) : (
              <span className="text-muted">No OPD</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Phones, many doctors: pick a day, see who sits that day. */
function DayPicker({ doctors, todayDay }) {
  const [day, setDay] = useState(todayDay ?? 1);
  const sitting = doctors.map((doc) => ({ doc, sessions: scheduleByDay(doc.schedule)[day] })).filter((r) => r.sessions);
  return (
    <div className="sm:hidden">
      <div role="tablist" aria-label="OPD day" className="grid grid-cols-7 gap-1 rounded-2xl bg-white p-1 ring-1 ring-line">
        {WEEK.map((d) => (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={d === day}
            aria-label={DAYS_FULL[d]}
            onClick={() => setDay(d)}
            className={`tap relative rounded-xl py-2 text-[0.8rem] font-semibold ${d === day ? 'bg-navy-800 text-white' : 'text-navy-700'}`}
          >
            {DAYS[d].slice(0, 3)}
            {d === todayDay && <span className={`absolute left-1/2 top-1 h-1 w-1 -translate-x-1/2 rounded-full ${d === day ? 'bg-marigold' : 'bg-marigold-deep'}`} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted" aria-live="polite">
        {DAYS_FULL[day]}
        {day === todayDay ? ' (today)' : ''}: {sitting.length} doctor{sitting.length === 1 ? '' : 's'} in OPD
      </p>
      {sitting.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-line bg-white px-4 py-6 text-center text-muted">No regular OPD on this day. Emergency is open 24×7.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[var(--radius-panel)] border border-line bg-white">
          {sitting.map(({ doc, sessions }) => (
            <li key={doc._id}>
              <Link to={`/doctors/${doc.slug}`} className="flex items-start justify-between gap-3 px-4 py-3 active:bg-mist">
                <span className="min-w-0">
                  <span className="block font-semibold text-navy-900">{doc.name}</span>
                  <span className="block text-sm text-muted">{doc.department?.name || doc.specialisation}</span>
                  {doc.onLeave && <span className="chip mt-1 bg-alert-soft text-alert">On leave</span>}
                </span>
                <span className="shrink-0 text-right text-sm font-medium tabular-nums text-navy-800">
                  {sessionText(sessions).map((txt) => (
                    <span key={txt} className="block">
                      {txt}
                    </span>
                  ))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Weekly OPD table. One row per doctor, one column per day. Phones get a list instead. */
export default function Timetable({ doctors = [], todayDay, single }) {
  return (
    <>
      {single ? <WeekList doctor={doctors[0]} todayDay={todayDay} /> : <DayPicker doctors={doctors} todayDay={todayDay} />}
      <TableView doctors={doctors} todayDay={todayDay} single={single} />
    </>
  );
}

function TableView({ doctors, todayDay, single }) {
  return (
    <div className="hidden overflow-x-auto rounded-[var(--radius-panel)] border border-line bg-white sm:block">
      <table className="w-full min-w-[46rem] border-collapse text-sm">
        <caption className="sr-only">Weekly OPD timings</caption>
        <thead>
          <tr className="bg-navy-800 text-left text-white">
            {!single && <th scope="col" className="sticky left-0 z-10 bg-navy-800 px-4 py-3 font-semibold">Doctor</th>}
            {WEEK.map((d) => (
              <th key={d} scope="col" className={`px-3 py-3 text-center font-semibold ${d === todayDay ? 'bg-marigold text-navy-950' : ''}`}>
                {DAYS[d]}
                {d === todayDay && <span className="block text-[0.7rem] font-medium">Today</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {doctors.map((doc) => {
            const by = scheduleByDay(doc.schedule);
            return (
              <tr key={doc._id} className="align-top">
                {!single && (
                  <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3 text-left font-normal">
                    <Link to={`/doctors/${doc.slug}`} className="font-semibold text-navy-900 hover:text-navy-600">
                      {doc.name}
                    </Link>
                    <span className="block text-xs text-muted">{doc.department?.name || doc.specialisation}</span>
                    {doc.onLeave && <span className="chip mt-1 bg-alert-soft text-alert">On leave</span>}
                  </th>
                )}
                {WEEK.map((d) => (
                  <td key={d} className={`px-3 py-3 text-center ${d === todayDay ? 'bg-marigold-soft/60' : ''}`}>
                    {by[d] ? (
                      by[d].map((s) => (
                        <span key={s.start} className="block whitespace-nowrap font-medium tabular-nums text-navy-800">
                          {time12(s.start)}
                          <span className="block text-xs font-normal text-muted">to {time12(s.end)}</span>
                        </span>
                      ))
                    ) : (
                      <span className="text-navy-200" aria-label="No OPD">
                        —
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
