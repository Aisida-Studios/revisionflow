// src/pages/Analytics.jsx
import './Analytics.css'
import React, { useState, useEffect, useMemo } from 'react'
import Skeleton from '../components/Skeleton'
import { useAuth } from '../context/AuthContext'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { getPaperAttempts, getXpEvents, updateUserProfile } from '../utils/firestore'
import toast from 'react-hot-toast'
import { sessionMinutes } from '../utils/sessionTime'
import { toLocalDateStr, parseLocalDate } from '../utils/localDate'
import { ALL_TIME, resolveAnalyticsStart, earliestRecordDay, inAnalyticsWindow, currentOrUnstamped, analyticsRangeStart, analyticsRangeDays } from '../utils/analyticsWindow'
import { filterToCurrentSubjectInstance } from '../utils/subjectKey'
import { filterTopicsByOptions } from '../utils/courseOptions'
import { paperShort } from '../utils/paperLabel'
import { exportProgressReport } from '../utils/pdfExports'
import ExportButton from '../components/ExportButton'
import DeepAnalytics from '../components/DeepAnalytics'
import { format, subDays, eachDayOfInterval, getDay } from 'date-fns'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, AreaChart, Area,
} from 'recharts'
import { SUBJECT_COLOURS } from '../data/subjects'
import { Activity, Clock, Sprout, TrendingUp, Award, Target, BookOpen,
         Zap, Brain, Calendar, Star, AlertCircle, CheckCircle, BarChart2 } from 'lucide-react'
import EmptyState from '../components/illustrations/EmptyState'

const COLOURS = ['#0d9488','#3b82f6','#10b981','#f59e0b','#ef4444','#ec4899','#06b6d4','#84cc16','#f97316','#166534']
const HOUR_LABELS = ['12am','1am','2am','3am','4am','5am','6am','7am','8am','9am','10am','11am',
                     '12pm','1pm','2pm','3pm','4pm','5pm','6pm','7pm','8pm','9pm','10pm','11pm']
const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

function StatCard({ icon, label, val, sub, colour, loading }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '12px 6px', minWidth: 0 }}>
      <div style={{ color: colour || 'var(--accent-light)', marginBottom: 4 }}>{icon}</div>
      <div style={{ fontWeight: 800, fontSize: 'clamp(1.05rem, 0.35rem + 1.05vw, 1.35rem)', color: colour || 'var(--accent-light)', overflowWrap: 'anywhere' }}>
        {loading ? <Skeleton height={26} width={60} style={{ margin: '0 auto' }} /> : val}
      </div>
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.3 }}>
        {loading ? <Skeleton height={11} width={70} style={{ margin: '4px auto 0' }} /> : label}
      </div>
      {sub && !loading && <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

function Section({ title, icon, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="card" style={{ marginBottom: 16, padding: 0, overflow: 'hidden' }}>
      <button onClick={() => setOpen(o => !o)} style={{
        width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 18px', background: 'none', border: 'none', cursor: 'pointer',
        borderBottom: open ? '1px solid var(--border)' : 'none',
      }}>
        <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.95rem' }}>
          {icon} {title}
        </h4>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && <div style={{ padding: '14px 18px' }}>{children}</div>}
    </div>
  )
}

// Local time of a paper attempt: its date (parsed as a LOCAL date) else when it was saved.
function attemptTime(a) {
  const d = a.attemptDate ? parseLocalDate(a.attemptDate) : null
  return d ? d.getTime() : (a.createdAt?.seconds || 0) * 1000
}

export default function Analytics() {
  const { user, profile, refreshProfile } = useAuth()
  const [sessions,  setSessions]  = useState([])
  const [attempts,  setAttempts]  = useState([])
  const [topics,    setTopics]    = useState([])
  const [xpEvents,  setXpEvents]  = useState([])
  const [loading,   setLoading]   = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [dateRange, setDateRange] = useState(0) // 0 = the whole period; otherwise the last N days (never before the start day)
  const [savingStart, setSavingStart] = useState(false)
  const [gradeSub,  setGradeSub]  = useState('')
  const [activeTab, setActiveTab] = useState('overview')

  // Computed live against current subjects — used by every breakdown/chart below that's about
  // "how am I doing", so old-qualification data doesn't quietly reappear the way relying on the
  // archived flag alone did. The two lifetime stats (top bar "Papers logged", and "Papers
  // attempted"/"Topics rated" under Personal Records) deliberately keep using the raw, unfiltered
  // `attempts`/`topics` instead — those are meant to count everything, forever.
  // Every analytics figure counts activity from the day the student chose (default: the start of the
  // academic year; '' means all time). See utils/analyticsWindow.js.
  const analyticsStart  = useMemo(() => resolveAnalyticsStart(profile), [profile?.analyticsStart])
  const windowAttempts  = useMemo(() => attempts.filter(r => inAnalyticsWindow(r, analyticsStart)), [attempts, analyticsStart])
  const currentAttempts = useMemo(() => currentOrUnstamped(windowAttempts, profile), [windowAttempts, profile])

  useEffect(() => {
    if (!user) return
    Promise.all([
      getDocs(collection(db, 'users', user.uid, 'sessions')).then(s => s.docs.map(d => ({ ...d.data(), id: d.id }))),
      getPaperAttempts(user.uid, null),
      getDocs(collection(db, 'users', user.uid, 'topics')).then(s => s.docs.map(d => ({ ...d.data(), id: d.id }))),
      // Real XP awards for the last year (an XP chart that can fail must not block the page).
      getXpEvents(user.uid, toLocalDateStr(subDays(new Date(), 365))).catch(() => []),
    ]).then(([sess, atts, tops, xp]) => {
      setSessions(sess)
      setAttempts(atts)
      setTopics(tops)
      setXpEvents(xp)
      setLoading(false)
    }).catch(err => {
      setLoadError(err?.message || 'Could not load your analytics.')
      setLoading(false)
    })
  }, [user])

  const subjectList = profile?.subjects?.map(s => s.name) || []
  useEffect(() => { if (subjectList.length && !gradeSub) setGradeSub(subjectList[0]) }, [subjectList.length])

  // ── Core data ──────────────────────────────────────────────────────────────
  // Study analytics use real study sessions (not to-do tasks) from the chosen start day. Sessions for
  // a different course than the student is on now are left out; sessions that were never stamped
  // with a course are kept, because there is no way to tell them apart.
  const studySessions     = useMemo(() => sessions.filter(s => !s.isTask && inAnalyticsWindow(s, analyticsStart)), [sessions, analyticsStart])
  const currentSessions   = useMemo(() => currentOrUnstamped(studySessions, profile), [studySessions, profile])
  const completedSessions = useMemo(() => currentSessions.filter(s => s.completed), [currentSessions])
  const totalMinutes      = useMemo(() => completedSessions.reduce((sum, s) => sum + sessionMinutes(s), 0), [completedSessions])
  const earliestDay       = useMemo(() => earliestRecordDay([...studySessions, ...windowAttempts]), [studySessions, windowAttempts])
  const rangeStart        = useMemo(() => analyticsRangeStart(dateRange, { start: analyticsStart, earliestDay }), [dateRange, analyticsStart, earliestDay])
  // Day-by-day charts show at most the last 365 days, however far back the totals go.
  const chartStart        = useMemo(() => { const limit = subDays(new Date(), 365); return rangeStart > limit ? rangeStart : limit }, [rangeStart])
  const rangeDays         = useMemo(() => analyticsRangeDays(rangeStart), [rangeStart]) // days in the range, both ends counted

  const recentSessions = useMemo(() => completedSessions.filter(s => {
    const d = s.startTime ? new Date(s.startTime) : s.date ? parseLocalDate(s.date) : null
    return d && d >= rangeStart
  }), [completedSessions, rangeStart])

  const recentMinutes    = useMemo(() => recentSessions.reduce((sum, s) => sum + sessionMinutes(s), 0), [recentSessions])
  const avgDailyMinutes  = Math.round(recentMinutes / rangeDays)
  const completionRate   = currentSessions.length ? Math.round((completedSessions.length / currentSessions.length) * 100) : 0
  const avgSessionLength = completedSessions.length ? Math.round(totalMinutes / completedSessions.length) : 0

  // ── Daily study chart ─────────────────────────────────────────────────────
  const dailyData = useMemo(() => {
    const days = eachDayOfInterval({ start: chartStart, end: new Date() })
    return days.map(day => {
      const dayStr     = format(day, 'yyyy-MM-dd')
      const daySess    = recentSessions.filter(s =>
        s.date === dayStr || (s.startTime && format(new Date(s.startTime), 'yyyy-MM-dd') === dayStr)
      )
      const bySubject  = {}
      let total        = 0
      daySess.forEach(s => {
        const hrs = sessionMinutes(s) / 60
        bySubject[s.subject] = (bySubject[s.subject] || 0) + hrs
        total += hrs
      })
      return { date: format(day, rangeDays <= 14 ? 'EEE d' : 'd MMM'), total: Math.round(total * 10) / 10, sessions: daySess.length, ...bySubject }
    })
  }, [recentSessions, chartStart, rangeDays])

  // ── Weekly pattern ────────────────────────────────────────────────────────
  const weeklyPattern = useMemo(() => {
    const counts = Array(7).fill(0).map((_, i) => ({ day: DAY_NAMES[i], minutes: 0, sessions: 0 }))
    completedSessions.forEach(s => {
      const d = s.startTime ? new Date(s.startTime) : s.date ? new Date(s.date + 'T12:00:00') : null
      if (!d) return
      const dow = getDay(d)
      counts[dow].minutes  += sessionMinutes(s)
      counts[dow].sessions += 1
    })
    return counts.map(c => ({ ...c, hours: Math.round(c.minutes / 60 * 10) / 10 }))
  }, [completedSessions])

  // ── Time of day ───────────────────────────────────────────────────────────
  const timeOfDayData = useMemo(() => {
    const buckets = [
      { label: 'Early\n6–9am',  hours: [6,7,8],        sessions: 0, minutes: 0 },
      { label: 'Morning\n9–12', hours: [9,10,11],       sessions: 0, minutes: 0 },
      { label: 'Afternoon\n12–5',hours:[12,13,14,15,16], sessions: 0, minutes: 0 },
      { label: 'Evening\n5–9pm', hours: [17,18,19,20],  sessions: 0, minutes: 0 },
      { label: 'Night\n9pm+',   hours: [21,22,23,0,1],  sessions: 0, minutes: 0 },
    ]
    completedSessions.forEach(s => {
      if (!s.startTime) return
      const hr = new Date(s.startTime).getHours()
      const bucket = buckets.find(b => b.hours.includes(hr))
      if (bucket) { bucket.sessions++; bucket.minutes += sessionMinutes(s) }
    })
    return buckets.map(b => ({ ...b, hours: Math.round(b.minutes / 60 * 10) / 10 }))
  }, [completedSessions])

  // ── Subject distribution ──────────────────────────────────────────────────
  const subjectDist = useMemo(() => {
    const counts = {}
    completedSessions.forEach(s => {
      if (!s.subject) return
      counts[s.subject] = (counts[s.subject] || 0) + sessionMinutes(s)
    })
    return Object.entries(counts)
      .map(([name, minutes]) => ({
        name, minutes, hours: Math.round(minutes / 60 * 10) / 10,
        qualification: profile?.subjects?.find(s => s.name === name)?.qualification,
      }))
      .sort((a, b) => b.minutes - a.minutes)
  }, [completedSessions, profile])

  // ── Subject balance (how close to equal distribution) ────────────────────
  const subjectBalance = useMemo(() => {
    if (!subjectDist.length) return []
    const target = totalMinutes / subjectDist.length
    return subjectDist.map(s => ({
      name:  s.name.length > 14 ? s.name.slice(0, 12) + '…' : s.name,
      qualification: s.qualification,
      actual: s.hours,
      target: Math.round(target / 60 * 10) / 10,
      pct: Math.min(100, Math.round((s.minutes / Math.max(target, 1)) * 100)),
    }))
  }, [subjectDist, totalMinutes])

  // Topics from course options the student did not choose are left out of every topic figure (their ratings stay stored).
  // Subjects the student no longer takes are not affected, so the lifetime counts still include earlier courses.
  const countedTopics = useMemo(() => filterTopicsByOptions(topics, profile), [topics, profile])
  const currentTopics = useMemo(() => filterToCurrentSubjectInstance(countedTopics, profile), [countedTopics, profile])

  // ── Topic confidence breakdown ────────────────────────────────────────────
  const confidenceBreakdown = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    currentTopics.forEach(t => { if (t.confidence) counts[t.confidence] = (counts[t.confidence] || 0) + 1 })
    const labels = { 1: 'Not started', 2: 'Struggling', 3: 'Getting there', 4: 'Confident', 5: 'Mastered' }
    const colours = { 1: '#dc2626', 2: '#f97316', 3: '#eab308', 4: '#84cc16', 5: '#16a34a' }
    return Object.entries(counts).map(([k, v]) => ({ name: labels[k], value: v, colour: colours[k] })).filter(c => c.value > 0)
  }, [currentTopics])

  const weakTopics = useMemo(() =>
    currentTopics.filter(t => t.confidence > 0 && t.confidence <= 2).slice(0, 8)
      .map(t => ({ subject: t.subjectId || '–', topic: t.name || t.topicName || t.topic || t.id, confidence: t.confidence || 1 }))
  , [currentTopics])

  const strongTopics = useMemo(() =>
    currentTopics.filter(t => t.confidence >= 4).slice(0, 6)
      .map(t => ({ subject: t.subjectId || '–', topic: t.name || t.topicName || t.topic || t.id }))
  , [currentTopics])

  // ── Grade trajectory ──────────────────────────────────────────────────────
  const gradeTrajectory = useMemo(() => {
    if (!gradeSub) return []
    return currentAttempts
      .filter(a => a.subject === gradeSub && a.percentage != null)
      .sort((a, b) => attemptTime(a) - attemptTime(b))
      .map((a, i) => ({ attempt: i + 1, label: paperShort(a) || '–', percentage: Math.round(a.percentage), grade: a.grade || '' }))
  }, [currentAttempts, gradeSub])

  const gradeTrend = useMemo(() => {
    if (gradeTrajectory.length < 2) return null
    const first = gradeTrajectory[0].percentage
    const last  = gradeTrajectory[gradeTrajectory.length - 1].percentage
    return last - first
  }, [gradeTrajectory])

  // ── Session length distribution ───────────────────────────────────────────
  const sessionLengthDist = useMemo(() => {
    const buckets = [
      { label: '<15m',  min: 0,   max: 15,  count: 0 },
      { label: '15–30m',min: 15,  max: 30,  count: 0 },
      { label: '30–45m',min: 30,  max: 45,  count: 0 },
      { label: '45–60m',min: 45,  max: 60,  count: 0 },
      { label: '60–90m',min: 60,  max: 90,  count: 0 },
      { label: '90m+',  min: 90,  max: 9999,count: 0 },
    ]
    completedSessions.forEach(s => {
      const dur = sessionMinutes(s)
      if (!dur) return // no recorded length: not counted, rather than guessed
      const b = buckets.find(b => dur >= b.min && dur < b.max)
      if (b) b.count++
    })
    return buckets
  }, [completedSessions])

  // ── XP over time ──────────────────────────────────────────────────────────
  // Real XP awards per local day, read from the xpEvents recorded by awardXP(). Nothing is
  // estimated: days with no recorded award show 0, and the chart says how far back tracking goes.
  const xpHistory = useMemo(() => {
    const byDay = {}
    for (const e of xpEvents) byDay[e.day] = (byDay[e.day] || 0) + (e.amount || 0)
    return eachDayOfInterval({ start: chartStart, end: new Date() }).map(day => ({
      date: format(day, rangeDays <= 14 ? 'EEE d' : 'd MMM'),
      xp: byDay[format(day, 'yyyy-MM-dd')] || 0,
    }))
  }, [xpEvents, chartStart, rangeDays])
  const xpTrackedSince = xpEvents.length ? xpEvents[0].day : null

  // ── Personal records ──────────────────────────────────────────────────────
  const records = useMemo(() => {
    const longestSession = completedSessions.reduce((max, s) => Math.max(max, sessionMinutes(s)), 0)
    const sessionsPerDay = {}
    completedSessions.forEach(s => {
      const d = s.date || (s.startTime ? format(new Date(s.startTime), 'yyyy-MM-dd') : null)
      if (d) sessionsPerDay[d] = (sessionsPerDay[d] || 0) + 1
    })
    const mostProductiveDay = Object.entries(sessionsPerDay).sort((a, b) => b[1] - a[1])[0]
    const bestStreak = profile?.bestStreak || profile?.streak || 0
    const subjectMins = {}
    completedSessions.forEach(s => {
      if (s.subject) subjectMins[s.subject] = (subjectMins[s.subject] || 0) + sessionMinutes(s)
    })
    const topSubject = Object.entries(subjectMins).sort((a, b) => b[1] - a[1])[0]
    return { longestSession, mostProductiveDay, bestStreak, topSubject }
  }, [completedSessions, profile])

  // ── Consistency heatmap ───────────────────────────────────────────────────
  const heatmapData = useMemo(() => {
    const start = subDays(new Date(), 83)
    const days  = eachDayOfInterval({ start, end: new Date() })
    return days.map(day => {
      const dayStr = format(day, 'yyyy-MM-dd')
      const count  = completedSessions.filter(s =>
        s.date === dayStr || (s.startTime && format(new Date(s.startTime), 'yyyy-MM-dd') === dayStr)
      ).length
      return { date: day, dayStr, count, label: format(day, 'EEE d MMM') }
    })
  }, [completedSessions])

  const heatColour = (count) => {
    if (count === 0) return 'var(--bg-hover)'
    if (count === 1) return 'rgba(34,197,94,0.35)'
    if (count === 2) return 'rgba(34,197,94,0.58)'
    if (count === 3) return 'rgba(34,197,94,0.78)'
    return '#16a34a'
  }

  const fmtMins = (m) => m >= 60 ? `${Math.floor(m/60)}h ${m%60}m` : `${m}m`

  const TABS = ['overview','subjects','topics','grades','insights','readiness']

  if (loading) return (
    <div className="fade-in">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 10, marginBottom: 20 }}>
        {Array(6).fill(0).map((_, i) => <div key={i} className="card" style={{ padding: '14px 10px', textAlign: 'center' }}><Skeleton height={60} /></div>)}
      </div>
      <Skeleton height={220} style={{ marginBottom: 16, borderRadius: 12 }} />
      <Skeleton height={180} style={{ borderRadius: 12 }} />
    </div>
  )

  // The student's own start day. '' resets to the default (the start of the academic year); 'all' counts everything.
  async function saveAnalyticsStart(value) {
    if (value && value !== ALL_TIME && value > toLocalDateStr(new Date())) { toast.error('Pick a day that is not in the future'); return }
    setSavingStart(true)
    try {
      await updateUserProfile(user.uid, { analyticsStart: value })
      await refreshProfile?.()
    } catch {
      toast.error('Could not save that. Try again.')
    }
    setSavingStart(false)
  }
  const chosenStart = profile?.analyticsStart
  const startSummary = chosenStart === ALL_TIME ? 'everything you have recorded'
    : chosenStart && analyticsStart === chosenStart ? 'from ' + format(parseLocalDate(chosenStart), 'd MMM yyyy')
    : 'this academic year'

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Activity size={22} /> Study Insights</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 2 }}>Your complete revision analytics</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <select className="select" style={{ width: 'auto' }} value={dateRange} onChange={e => setDateRange(parseInt(e.target.value))}>
            <option value={0}>Whole period</option>
            {[7, 14, 30, 60, 90].map(d => <option key={d} value={d}>Last {d} days</option>)}
          </select>
          <ExportButton feature="parentReport" label="Progress report" onExport={() => exportProgressReport(user.uid, profile)} />
        </div>
      </div>

      {loadError && <p style={{ color: 'var(--danger)', marginBottom: 12 }}>{loadError}</p>}
      <div className="analytics-start">
        <label htmlFor="analytics-start" className="analytics-start-label">Count data from</label>
        <input id="analytics-start" type="date" className="input analytics-start-input"
          value={chosenStart && chosenStart !== ALL_TIME ? chosenStart : ''}
          max={toLocalDateStr(new Date())} disabled={savingStart}
          onChange={e => saveAnalyticsStart(e.target.value)} />
        <button className="btn btn-ghost btn-sm" onClick={() => saveAnalyticsStart(ALL_TIME)} disabled={savingStart || chosenStart === ALL_TIME}>All time</button>
        <button className="btn btn-ghost btn-sm" onClick={() => saveAnalyticsStart('')} disabled={savingStart || !chosenStart}>This academic year</button>
        <span className="analytics-start-note">Showing {startSummary}</span>
      </div>

      {/* ── Summary stats row ── */}
      <div className="analytics-stat-row">
        <StatCard icon={<Clock size={18}/>}    label="Total study time"    val={fmtMins(totalMinutes)}        colour="var(--accent-light)" />
        <StatCard icon={<Activity size={18}/>} label="Sessions completed"  val={completedSessions.length}     colour="var(--info)" />
        <StatCard icon={<Zap size={18}/>}      label="Avg session length"  val={`${avgSessionLength}m`}       colour="#0d9488" />
        <StatCard icon={<Sprout size={18}/>}   label="Current streak"      val={`${profile?.streak||0} days`} colour="var(--warning)" />
        <StatCard icon={<Target size={18}/>}   label="Completion rate"     val={`${completionRate}%`}         colour="var(--success)" />
        <StatCard icon={<BookOpen size={18}/>} label="Papers logged"       val={windowAttempts.length}              colour="var(--accent)" />
        <StatCard icon={<Brain size={18}/>}    label="Topics tracked"      val={countedTopics.length}                colour="#0891b2" />
        <StatCard icon={<BarChart2 size={18}/>}label="Avg daily (period)"  val={`${avgDailyMinutes}m`}        colour="var(--info)" />
      </div>

      {/* ── Tabs ── */}
      <div className="tabs" style={{ marginBottom: 20, flexWrap: 'wrap' }}>
        {TABS.map(t => (
          <button key={t} className={`tab${activeTab === t ? ' active' : ''}`} onClick={() => setActiveTab(t)}
            style={{ textTransform: 'capitalize' }}>{t}</button>
        ))}
      </div>

      {activeTab === 'readiness' && (
        <DeepAnalytics profile={profile} sessions={completedSessions} attempts={currentAttempts} topics={topics}
          rangeStart={rangeStart} dateRange={dateRange} analyticsStart={analyticsStart} />
      )}

      {/* ══ OVERVIEW TAB ══ */}
      {activeTab === 'overview' && (<>

        {/* Daily study chart */}
        <Section title="Daily Study Hours" icon={<Clock size={16}/>}>
          {dailyData.every(d => d.total === 0) ? (
            <EmptyState art="emptyAnalytics" size="sm" as="p" title="No completed sessions in this period" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={dailyData}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="h" />
                <Tooltip formatter={(v) => [`${v}h`, 'Study time']} contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8 }} />
                <Area type="monotone" dataKey="total" stroke="var(--accent)" fill="url(#areaGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Section>

        {/* Weekly pattern */}
        <Section title="Day-of-Week Pattern" icon={<Calendar size={16}/>}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 12 }}>Which days you study most — all time</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weeklyPattern}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="h" />
              <Tooltip formatter={(v) => [`${v}h`, 'Study time']} contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8 }} />
              <Bar dataKey="hours" radius={[4,4,0,0]}>
                {weeklyPattern.map((_, i) => <Cell key={i} fill={COLOURS[i % COLOURS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          {weeklyPattern.length > 0 && (() => {
            const best = [...weeklyPattern].sort((a,b) => b.hours - a.hours)[0]
            const worst = [...weeklyPattern].filter(d => d.sessions > 0).sort((a,b) => a.hours - b.hours)[0]
            return (
              <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
                <span className="badge badge-green">Most productive: {best.day} ({best.hours}h avg)</span>
                {worst && worst.day !== best.day && <span className="badge badge-grey">Lightest: {worst.day}</span>}
              </div>
            )
          })()}
        </Section>

        {/* Time of day */}
        <Section title="Time of Day" icon={<Clock size={16}/>}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 12 }}>When you tend to study — all time</p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={timeOfDayData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="h" />
              <Tooltip formatter={(v) => [`${v}h`, 'Study time']} contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8 }} />
              <Bar dataKey="hours" fill="var(--accent)" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
          {timeOfDayData.length > 0 && (() => {
            const peak = [...timeOfDayData].sort((a,b) => b.hours - a.hours)[0]
            if (!peak || peak.hours === 0) return null
            return <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 10 }}>You study most in the <strong>{peak.label.split('\n')[0]}</strong></p>
          })()}
        </Section>

        {/* Session length distribution */}
        <Section title="Session Length Distribution" icon={<BarChart2 size={16}/>}>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={sessionLengthDist}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip formatter={(v) => [v, 'Sessions']} contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8 }} />
              <Bar dataKey="count" fill="#3b82f6" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Section>

        {/* Consistency heatmap */}
        <Section title="Study Consistency (12 weeks)" icon={<Calendar size={16}/>}>
          <div style={{ overflowX: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(84,1fr)', gap: 2, minWidth: 560 }}>
              {heatmapData.map((d, i) => (
                <div key={i} title={`${d.label}: ${d.count} session${d.count !== 1 ? 's' : ''}`}
                  style={{ aspectRatio: '1', borderRadius: 2, background: heatColour(d.count), cursor: 'default' }} />
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Less
              {[0,1,2,3,4].map(n => <div key={n} style={{ width: 12, height: 12, borderRadius: 2, background: heatColour(n) }} />)}
              More
            </div>
          </div>
        </Section>

        {/* Personal records */}
        <Section title="Personal Records" icon={<Award size={16}/>}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 10 }}>
            {[
              { label: 'Longest session',    val: fmtMins(records.longestSession) || '–' },
              { label: 'Best streak',         val: `${records.bestStreak} days` },
              { label: 'Most productive day', val: records.mostProductiveDay ? `${records.mostProductiveDay[0]} (${records.mostProductiveDay[1]} sessions)` : '–' },
              { label: 'Top subject',         val: records.topSubject ? `${records.topSubject[0]} (${fmtMins(records.topSubject[1])})` : '–' },
              { label: 'Papers attempted',    val: windowAttempts.length },
              { label: 'Topics rated',        val: countedTopics.filter(t => (t.confidence || 0) > 0).length },
            ].map(r => (
              <div key={r.label} style={{ padding: '12px 14px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>{r.label}</div>
                <div style={{ fontWeight: 700, fontSize: '1rem' }}>{r.val}</div>
              </div>
            ))}
          </div>
        </Section>
      </>)}

      {/* ══ SUBJECTS TAB ══ */}
      {activeTab === 'subjects' && (<>

        <Section title="Time by Subject" icon={<BookOpen size={16}/>}>
          {subjectDist.length === 0 ? (
            <EmptyState art="emptySessions" size="sm" as="p" title="No sessions logged yet" />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={subjectDist} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="h" />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} width={90} />
                  <Tooltip formatter={(v) => [`${v}h`, 'Study time']} contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8 }} />
                  <Bar dataKey="hours" radius={[0,4,4,0]}>
                    {subjectDist.map((s, i) => <Cell key={i} fill={SUBJECT_COLOURS?.[s.name] || COLOURS[i % COLOURS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                {subjectDist.map((s, i) => (
                  <span key={s.name} className="badge" style={{ background: (SUBJECT_COLOURS?.[s.name] || COLOURS[i % COLOURS.length]) + '22', color: SUBJECT_COLOURS?.[s.name] || COLOURS[i % COLOURS.length] }}>
                    {s.name}{s.qualification && <span style={{ opacity: 0.75, fontWeight: 400 }}> ({s.qualification})</span>}: {s.hours}h
                  </span>
                ))}
              </div>
            </>
          )}
        </Section>

        <Section title="Subject Balance" icon={<Target size={16}/>}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 12 }}>How evenly you distribute your time — 100% = your fair share</p>
          {subjectBalance.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>No data yet</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {subjectBalance.map((s, i) => (
                <div key={s.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>
                      {s.name}
                      {s.qualification && <span className="badge badge-grey" style={{ marginLeft: 6, fontSize: '0.65rem' }}>{s.qualification}</span>}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: s.pct < 50 ? 'var(--danger)' : s.pct > 150 ? 'var(--warning)' : 'var(--success)', fontWeight: 600 }}>
                      {s.pct}%
                    </span>
                  </div>
                  <div style={{ height: 8, background: 'var(--bg-hover)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: Math.min(s.pct, 100) + '%', borderRadius: 4,
                      background: s.pct < 50 ? 'var(--danger)' : s.pct > 150 ? 'var(--warning)' : 'var(--success)',
                      transition: 'width 0.6s ease' }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section title="XP earned per day" icon={<Zap size={16}/>}>
          {xpHistory.every(d => d.xp === 0) ? (
            <p style={{ color: 'var(--text-muted)' }}>No XP awards recorded in this period yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={xpHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8 }} />
                <Bar dataKey="xp" name="XP" fill="var(--accent)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
          <p style={{ margin: '8px 0 0', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            Real awards only{xpTrackedSince ? `, recorded since ${xpTrackedSince}` : ''}. XP earned before daily records began, and XP from friends and referrals, is not shown.
          </p>
        </Section>
      </>)}

      {/* ══ TOPICS TAB ══ */}
      {activeTab === 'topics' && (<>

        <Section title="Confidence Breakdown" icon={<Brain size={16}/>}>
          {confidenceBreakdown.length === 0 ? (
            <EmptyState
              art="emptyAnalytics"
              size="sm"
              as="p"
              title="No confidence ratings yet"
              body="Rate topics in the Topics page to see your confidence breakdown."
            />
          ) : (
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
              <ResponsiveContainer width={200} height={200}>
                <PieChart>
                  <Pie data={confidenceBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={40}>
                    {confidenceBreakdown.map((c, i) => <Cell key={i} fill={c.colour} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {confidenceBreakdown.map(c => (
                  <div key={c.name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 12, height: 12, borderRadius: '50%', background: c.colour, flexShrink: 0 }} />
                    <span style={{ fontSize: '0.85rem', flex: 1 }}>{c.name}</span>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{c.value}</span>
                  </div>
                ))}
                <div style={{ marginTop: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {currentTopics.filter(t => (t.confidence || 0) > 0).length} topics rated total
                </div>
              </div>
            </div>
          )}
        </Section>

        <Section title="Needs Attention" icon={<AlertCircle size={16}/>}>
          {weakTopics.length === 0 ? (
            <p style={{ color: 'var(--success)', fontWeight: 600 }}>✓ No topics rated as struggling — great work!</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {weakTopics.map((t, i) => (
                <div key={i} style={{ padding: '10px 14px', background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{t.topic}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.subject}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 2 }}>
                    {[1,2,3,4,5].map(n => <Star key={n} size={14} fill="currentColor" style={{ color: 'var(--warning)', opacity: n <= t.confidence ? 1 : 0.2 }} />)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section title="Strong Topics" icon={<CheckCircle size={16}/>}>
          {strongTopics.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>Rate topics as confident (4–5 stars) and they'll appear here</p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {strongTopics.map((t, i) => (
                <div key={i} style={{ padding: '6px 12px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 20, fontSize: '0.82rem', display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: 600 }}>{t.topic}</span>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{t.subject}</span>
                </div>
              ))}
            </div>
          )}
        </Section>
      </>)}

      {/* ══ GRADES TAB ══ */}
      {activeTab === 'grades' && (<>

        <Section title="Grade Trajectory" icon={<TrendingUp size={16}/>}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14, flexWrap: 'wrap' }}>
            <select className="select" style={{ width: 'auto' }} value={gradeSub} onChange={e => setGradeSub(e.target.value)}>
              {subjectList.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            {gradeTrend !== null && (
              <span className={`badge ${gradeTrend >= 0 ? 'badge-green' : 'badge-red'}`}>
                {gradeTrend >= 0 ? '+' : ''}{gradeTrend}% since first attempt
              </span>
            )}
          </div>
          {gradeTrajectory.length < 2 ? (
            <EmptyState
              art="emptyAnalytics"
              size="sm"
              as="p"
              title="Not enough papers yet"
              body={`Log at least 2 papers for ${gradeSub} to see your trajectory.`}
            />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={gradeTrajectory}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" />
                <Tooltip formatter={(v) => [`${v}%`, 'Score']} contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8 }} />
                <Line type="monotone" dataKey="percentage" stroke="var(--accent)" strokeWidth={2.5} dot={{ fill: 'var(--accent)', r: 5 }} activeDot={{ r: 7 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Section>

        <Section title="Papers by Subject" icon={<BookOpen size={16}/>}>
          {currentAttempts.length === 0 ? (
            <EmptyState
              art="emptyPapers"
              size="sm"
              as="p"
              title="No papers logged yet"
              body="Log papers in Past Papers to see your scores here."
            />
          ) : (() => {
            const bySubject = {}
            currentAttempts.forEach(a => { bySubject[a.subject] = (bySubject[a.subject] || 0) + 1 })
            const data = Object.entries(bySubject).map(([name, count]) => ({ name, count })).sort((a,b) => b.count - a.count)
            return (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8 }} />
                  <Bar dataKey="count" fill="var(--accent)" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            )
          })()}
        </Section>

        <Section title="Score Distribution" icon={<BarChart2 size={16}/>}>
          {currentAttempts.filter(a => a.percentage).length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No percentage scores logged yet</p>
          ) : (() => {
            const buckets = [
              { label: '0–40%',  min: 0,  max: 40,  count: 0 },
              { label: '40–50%', min: 40, max: 50,  count: 0 },
              { label: '50–60%', min: 50, max: 60,  count: 0 },
              { label: '60–70%', min: 60, max: 70,  count: 0 },
              { label: '70–80%', min: 70, max: 80,  count: 0 },
              { label: '80–90%', min: 80, max: 90,  count: 0 },
              { label: '90–100%',min: 90, max: 101, count: 0 },
            ]
            currentAttempts.forEach(a => {
              if (!a.percentage) return
              const b = buckets.find(b => a.percentage >= b.min && a.percentage < b.max)
              if (b) b.count++
            })
            return (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={buckets}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8 }} />
                  <Bar dataKey="count" radius={[4,4,0,0]}>
                    {buckets.map((b, i) => <Cell key={i} fill={b.min >= 70 ? 'var(--success)' : b.min >= 50 ? 'var(--warning)' : 'var(--danger)'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )
          })()}
        </Section>
      </>)}

      {/* ══ INSIGHTS TAB ══ */}
      {activeTab === 'insights' && (<>

        <Section title="Study Summary" icon={<Star size={16}/>}>
          <AIInsights
            sessions={completedSessions}
            topics={currentTopics}
            attempts={currentAttempts}
            profile={profile}
            dateRange={rangeDays}
            recentMinutes={recentMinutes}
            avgDailyMinutes={avgDailyMinutes}
            weeklyPattern={weeklyPattern}
            weakTopics={weakTopics}
            subjectBalance={subjectBalance}
            uid={user?.uid}
          />
        </Section>

        <Section title="Study Recommendations" icon={<Target size={16}/>} defaultOpen={true}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {avgDailyMinutes < 30 && (
              <Rec colour="var(--warning)"
                title="Increase daily study time"
                desc={`You're averaging ${avgDailyMinutes}m/day this period. Aim for at least 45–60 minutes daily for consistent progress.`} />
            )}
            {weakTopics.length > 3 && (
              <Rec colour="var(--danger)"
                title={`Focus on ${weakTopics.length} weak topics`}
                desc={`Your lowest-confidence topics are: ${weakTopics.slice(0,3).map(t => t.topic).join(', ')}. Prioritise these in your next sessions.`} />
            )}
            {subjectBalance.some(s => s.pct < 40) && (
              <Rec colour="var(--info)"
                title="Rebalance your subjects"
                desc={`${subjectBalance.filter(s => s.pct < 40).map(s => s.name).join(', ')} ${subjectBalance.filter(s => s.pct < 40).length === 1 ? 'is' : 'are'} getting less than 40% of your fair share of study time.`} />
            )}
            {completionRate < 70 && currentSessions.length > 5 && (
              <Rec colour="var(--warning)"
                title="Improve session completion"
                desc={`Only ${completionRate}% of your sessions are marked complete. Try shorter sessions you can fully commit to.`} />
            )}
            {profile?.streak < 3 && (
              <Rec colour="var(--accent)"
                title="Build your streak"
                desc="Short daily sessions beat long irregular ones. Even 20 minutes every day will build momentum and improve retention." />
            )}
            {weeklyPattern.some(d => d.hours === 0 && ['Sat','Sun'].includes(d.day)) && windowAttempts.length > 0 && (
              <Rec colour="#0d9488"
                title="Use weekends for papers"
                desc="Weekends are great for timed past paper practice when you have longer uninterrupted blocks." />
            )}
            {weakTopics.length === 0 && avgDailyMinutes >= 45 && completionRate >= 80 && (
              <div style={{ padding: '14px 16px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontWeight: 700, color: 'var(--success)', marginBottom: 4 }}>You're doing great!</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Strong completion rate, good daily time, and no weak topics. Keep it up and focus on timed past papers to maximise exam performance.</div>
              </div>
            )}
          </div>
        </Section>
      </>)}
    </div>
  )
}

function Rec({ colour, title, desc }) {
  return (
    <div style={{ padding: '12px 14px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', borderLeft: `3px solid ${colour}` }}>
      <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 4 }}>{title}</div>
      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{desc}</div>
    </div>
  )
}

function AIInsights({ sessions, topics, attempts, profile, dateRange, recentMinutes, avgDailyMinutes, weeklyPattern, weakTopics, subjectBalance, uid }) {
  const [summary, setSummary] = useState('')
  const [loading, setLoading] = useState(false)
  const [generated, setGenerated] = useState(false)

  async function generate() {
    setLoading(true)
    try {
      const { callAI } = await import('../utils/ai')
      const bestDay  = [...weeklyPattern].sort((a,b) => b.hours - a.hours)[0]
      const needsWork = weakTopics.slice(0,3).map(t => t.topic).join(', ')
      const lowSubs  = subjectBalance.filter(s => s.pct < 50).map(s => s.name).join(', ')
      const prompt = `You are a GCSE/A-Level revision coach. Write a personalised 3-paragraph study summary for this student. Be encouraging but honest and specific.

Student data:
- Streak: ${profile?.streak || 0} days
- Total sessions: ${sessions.length} completed
- Avg daily study (last ${dateRange} days): ${avgDailyMinutes} minutes
- Most productive day: ${bestDay?.day} (${bestDay?.hours}h avg)
- Topics needing work: ${needsWork || 'none identified yet'}
- Underpractised subjects: ${lowSubs || 'none — good balance'}
- Papers attempted: ${attempts.length}
- Topics rated: ${topics.length}

Paragraph 1: What they're doing well (specific).
Paragraph 2: The 1-2 most important things to improve (specific, actionable).
Paragraph 3: One specific strategy or tip for the next 7 days.

Keep it under 200 words total. Address them as "you". Don't use bullet points.`

      const res = await callAI(prompt, null, 600, uid)
      if (res.error) { setSummary('Could not generate summary: ' + res.error); return }
      setSummary(res.text || '')
      setGenerated(true)
    } catch (e) {
      setSummary('Error: ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  if (!generated && !loading) return (
    <div style={{ textAlign: 'center', padding: '16px 0' }}>
      <p style={{ color: 'var(--text-muted)', marginBottom: 14, fontSize: '0.875rem' }}>
        Get a personalised summary of your study patterns and recommendations
      </p>
      <button className="btn btn-primary" onClick={generate}>Generate my study summary</button>
    </div>
  )

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Skeleton height={16} />
      <Skeleton height={16} width="90%" />
      <Skeleton height={16} width="95%" />
      <Skeleton height={16} width="80%" />
    </div>
  )

  return (
    <div>
      <p style={{ lineHeight: 1.7, color: 'var(--text-primary)', fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>{summary}</p>
      <button className="btn btn-ghost btn-sm" style={{ marginTop: 12 }} onClick={() => { setSummary(''); setGenerated(false) }}>
        ↺ Regenerate
      </button>
    </div>
  )
}
