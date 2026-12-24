// src/components/DeepAnalytics.jsx
// The "Readiness" tab on Analytics (Pro): where each subject stands, and how study and paper scores are changing.
// The period comes from the page's own time range and "Count data from" date.
import './DeepAnalytics.css'
import { useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { useIsPro } from './ProGate'
import UpgradeNotice from './UpgradeNotice'
import { entitlementMessage } from '../utils/entitlementsCore'
import { buildReadiness } from '../utils/readiness'
import { buildTrend, comparePeriods } from '../utils/progressTrend'
import { toLocalDateStr, addLocalDays, diffLocalDays } from '../utils/localDate'
import { subjectColour } from '../data/subjects'

const TOOLTIP = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.8rem', color: 'var(--text-primary)' }
const TICK = { fontSize: 11, fill: 'var(--text-muted)' }
const time = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`)
const changed = (now, before, show) => (now === before ? 'same as before' : `${now > before ? 'up' : 'down'} ${show(Math.abs(now - before))}`)

function Toggle({ label, value, options, onChange }) {
  return (
    <div className="deep-toggle" role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button key={id} type="button" className={`btn btn-sm ${value === id ? 'btn-primary' : 'btn-secondary'}`} aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>
      ))}
    </div>
  )
}

export default function DeepAnalytics({ profile, sessions, attempts, topics, rangeStart, dateRange, analyticsStart }) {
  const { isPro } = useIsPro()
  const [measure, setMeasure] = useState('study')
  const [unit, setUnit] = useState('') // '' follows the length of the period
  const [subject, setSubject] = useState('')

  if (!isPro) {
    return (
      <section className="card deep">
        <h4 className="deep-title">Exam readiness</h4>
        <p className="deep-note">Where each subject stands against your target, and how your study time and paper scores are changing.</p>
        <UpgradeNotice message={entitlementMessage('PRO_REQUIRED', 'deepAnalytics')} />
      </section>
    )
  }

  const today = toLocalDateStr(new Date())
  const from = toLocalDateStr(rangeStart)
  const grouping = unit || (diffLocalDays(from, today) < 100 ? 'week' : 'month')
  const readiness = buildReadiness({ profile, topics, attempts, sessions })
  const names = readiness.map((r) => r.name)
  const trend = buildTrend({ sessions, attempts, from, to: today, unit: grouping, subject })
  const series = measure === 'study' ? trend.studySubjects : trend.paperSubjects
  const { current, previous, previousFrom } = comparePeriods({ sessions, attempts, from, to: today, subject })
  // only a full period before this one, inside the days being counted, is a fair comparison
  const fair = dateRange > 0 && from === toLocalDateStr(addLocalDays(today, -dateRange)) && (!analyticsStart || previousFrom >= analyticsStart)
  const figures = [
    ['Study time', time(current.minutes), fair && changed(current.minutes, previous.minutes, time)],
    ['Sessions', current.sessions, fair && changed(current.sessions, previous.sessions, String)],
    ['Days studied', current.days, fair && changed(current.days, previous.days, String)],
    ['Paper average', current.average == null ? '-' : `${current.average}%`,
      fair && current.average != null && previous.average != null && changed(current.average, previous.average, (n) => `${n} points`)],
  ]

  return (
    <>
      <section className="card deep">
        <h4 className="deep-title">Where each subject stands</h4>
        <p className="deep-note">From your recent papers against your target, the topics you have rated, days to the exam and study in the last two weeks. A guide, not a prediction.</p>
        {readiness.length === 0 && <p className="deep-note">Add your subjects to see this.</p>}
        <ul className="deep-list">
          {readiness.map((r) => (
            <li key={r.key} className="deep-subject">
              <div className="deep-head">
                <span className="deep-name">{names.indexOf(r.name) === names.lastIndexOf(r.name) ? r.name : `${r.name} (${r.qualification})`}</span>
                <span className={`deep-status deep-${r.tone}`}>{r.label}</span>
              </div>
              <ul className="deep-reasons">{r.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
              <p className="deep-next">Next: {r.next}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card deep">
        <h4 className="deep-title">How things are changing</h4>
        <p className="deep-note">
          {fair ? 'Compared with the same number of days before.'
            : dateRange > 0 ? 'No comparison: the time before this is outside the days being counted.'
              : 'Choose “Last 7 days” to “Last 90 days” at the top to compare with the time before.'}
        </p>
        <div className="deep-controls">
          <Toggle label="What to chart" value={measure} onChange={setMeasure} options={[['study', 'Study time'], ['papers', 'Paper scores']]} />
          <Toggle label="Group by" value={grouping} onChange={setUnit} options={[['week', 'By week'], ['month', 'By month']]} />
          <select className="select" aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">All subjects</option>
            {[...new Set(names)].sort().map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
        <div className="deep-figures">
          {figures.map(([label, value, change]) => (
            <div key={label} className="deep-figure">
              <span className="deep-figure-value">{value}</span>
              <span className="deep-figure-label">{label}</span>
              {change && <span className="deep-figure-change">{change}</span>}
            </div>
          ))}
        </div>
        {series.length === 0
          ? <p className="deep-note">{measure === 'study' ? 'No study logged in this period.' : 'No paper scores in this period.'}</p>
          : (
            <div className="deep-chart">
              <ResponsiveContainer width="100%" height={260}>
                {measure === 'study' ? (
                  <BarChart data={trend.study}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" tick={TICK} />
                    <YAxis tick={TICK} unit=" h" width={44} />
                    <Tooltip contentStyle={TOOLTIP} />
                    <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
                    {series.map((name) => <Bar key={name} dataKey={name} stackId="time" fill={subjectColour(name)} />)}
                  </BarChart>
                ) : (
                  <LineChart data={trend.papers}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" tick={TICK} />
                    <YAxis tick={TICK} unit="%" width={44} domain={[0, 100]} />
                    <Tooltip contentStyle={TOOLTIP} />
                    <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
                    {series.map((name) => <Line key={name} dataKey={name} stroke={subjectColour(name)} strokeWidth={2} connectNulls dot={{ r: 3 }} />)}
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
      </section>
    </>
  )
}
