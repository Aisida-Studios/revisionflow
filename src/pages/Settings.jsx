// src/pages/Settings.jsx
import React, { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { updateUserProfile, archiveSupersededAttempts, deleteSubjectAttempts, MAX_DISPLAY_NAME, MAX_USERNAME } from '../utils/firestore'
import { detectQualificationSwitches } from '../utils/qualificationSwitch'
import { scheduleDailyReminder, clearDailyReminder } from '../utils/notifications'
import { SUPPORTED_QUALIFICATIONS, getGradeOptions, getSubjectQualification, isTiered } from '../data/subjects'
import { canonicalBoard, boardLabel } from '../data/boards'
import { getSupportedSubjects } from '../data/curriculumSupport'
import { isValidTargetGrade } from '../utils/gradeTargets'
import { dropOptionsWhenCourseChanges, isSavedCourse } from '../utils/subjectEdits'
import { hasOptions, needsOptionChoice, optionsSummary, saveSubjectOptions, withSubjectOptions } from '../utils/courseOptions'
import BoardOptions from '../components/BoardOptions'
import CourseOptionsModal from '../components/CourseOptionsModal'
import DeleteAccountDialog from '../components/DeleteAccountDialog'
import { returnedFromGoogleConfirmation } from '../utils/accountDeletion'
import { PWAInstallCard } from '../components/PWAInstallBanner'
import SignInMethods from '../components/SignInMethods'
import SubjectTile from '../components/illustrations/SubjectTile'
import { AVAILABLE_YEARS, getBoundaries } from '../data/paperDatabase'
import { gradeColour } from '../utils/calendar'
import ThemeSelector from '../components/ThemeSelector'
import toast from 'react-hot-toast'
import { useIsPro } from '../components/ProGate'
import { auth, getAppCheckHeader } from '../firebase'
import {
  Sun, Moon, Plus, X, Trash2, Crown, User, BookOpen, Palette,
  Shield, Bell, BarChart2, FileText, LogOut
} from 'lucide-react'
import './AccountPages.css'

const TAB_DEFS = [
  { key: 'profile',       label: 'Profile',       icon: User },
  { key: 'subjects',      label: 'Subjects',      icon: BookOpen },
  { key: 'appearance',    label: 'Appearance',    icon: Palette },
  { key: 'privacy',       label: 'Privacy',       icon: Shield },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'boundaries',    label: 'Boundaries',    icon: BarChart2 },
]

function PortalButton({ uid }) {
  const [loading, setLoading] = React.useState(false)
  async function open() {
    if (!uid) return
    setLoading(true)
    try {
      const idToken = await auth.currentUser?.getIdToken()
      const res  = await fetch('/api/stripe', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (idToken || ''), ...(await getAppCheckHeader()) }, body: JSON.stringify({ action: 'create-portal', uid }) })
      const data = await res.json()
      if (data.url) window.location.href = data.url
      else throw new Error(data.error || 'Could not open portal')
    } catch(e) { toast.error(e.message) }
    setLoading(false)
  }
  return (
    <button onClick={open} disabled={loading} className="btn btn-secondary btn-sm" style={{ flexShrink: 0 }}>
      {loading ? 'Opening…' : 'Manage subscription'}
    </button>
  )
}

export default function Settings() {
  const { user, profile, refreshProfile, logout } = useAuth()
  const { isPro, isBeta } = useIsPro()
  const { theme, toggle } = useTheme()
  const [saving,       setSaving]       = useState(false)
  // The delete-account dialog (components/DeleteAccountDialog.jsx). It opens by itself when the installed app has just come back
  // from Google after the student confirmed it is them, so they can finish what they started.
  const [showDelete,   setShowDelete]   = useState(() => returnedFromGoogleConfirmation())
  // Subjects that just switched qualification, awaiting the student's keep/remove choice —
  // see detectAndOfferSwitchChoice below. Null when there's nothing pending.
  const [pendingSwitches, setPendingSwitches] = useState(null)
  const [searchParams]                    = useSearchParams()
  const [tab,          setTab]          = useState(() => {
    const t = searchParams.get('tab')
    const VALID = TAB_DEFS.map(d => d.key)
    return VALID.includes(t) ? t : 'profile'
  })
  const [displayName,  setDisplayName]  = useState(profile?.displayName || '')
  const [username,     setUsername]     = useState(profile?.username || '')
  const [privacy,      setPrivacy]      = useState({
    profilePublic:         profile?.settings?.profilePublic         ?? true,
    friendsCanSeeGrades:   profile?.settings?.friendsCanSeeGrades   ?? true,
  })
  const [subjects,     setSubjects]     = useState(profile?.subjects || [])
  const [newSubj,      setNewSubj]      = useState({ name: '', board: 'AQA', tier: 'N/A', currentGrade: '', targetGrade: '' })
  const [newSubjLevel, setNewSubjLevel] = useState(null)
  const [newQualFlow,  setNewQualFlow]  = useState(null)
  // Subjects waiting for the course-options chooser (a subject just added, or the subjects a qualification switch created).
  // The first is shown; saving or skipping moves on to the next.
  const [optionsQueue, setOptionsQueue] = useState([])
  const [optionsSaving, setOptionsSaving] = useState(false)
  const optionsFor = optionsQueue[0] || null
  const [qual,         setQual]         = useState(profile?.qualification || 'GCSE')

  React.useEffect(() => {
    if (profile?.qualification) setQual(profile.qualification)
  }, [profile?.qualification])

  // A profile still on a legacy, no-longer-offered qualification (BTEC) starts the add form on GCSE.
  const addSubjQual = newSubjLevel || (SUPPORTED_QUALIFICATIONS.includes(qual) ? qual : 'GCSE')
  // Only subjects this board + level actually has curriculum content for.
  const addSubjList = getSupportedSubjects(newSubj.board, addSubjQual)

  // Called after subjects are saved, with the subjects array from just before the save. Finds
  // any subject whose board, qualification OR tier changed (directly, or a same-named subject
  // swapped in at a different instance) — an AQA->OCR board switch is caught here just as much
  // as a GCSE->A-Level qualification switch. Exam dates for that subject are cleared straight
  // away — a new instance means a new specification, so the old dates aren't useful to keep
  // either way and the student adds fresh ones in Exam Dates. Past Papers/quiz history is
  // different: it's worth asking about, so this puts up the keep/remove choice instead of
  // deciding silently.
  async function detectAndOfferSwitchChoice(oldSubjects, newSubjects, currentExamDates) {
    const switches = detectQualificationSwitches(oldSubjects, newSubjects, profile)
    if (!switches.length) return

    const switchedNames = new Set(switches.map(sw => sw.subjectName))
    const keptExamDates = (currentExamDates || []).filter(e => !switchedNames.has(e.subject))
    if (keptExamDates.length !== (currentExamDates || []).length) {
      try { await updateUserProfile(user.uid, { examDates: keptExamDates }) } catch (e) { console.error('[examDates cleanup]', e) }
    }

    setPendingSwitches(switches)
  }

  // The student's answer to the keep/remove dialog. Archiving hides the old history but keeps
  // it (still counts toward lifetime stats); removing deletes it outright and can't be undone.
  async function resolvePendingSwitches(keep) {
    const switches = pendingSwitches
    setPendingSwitches(null)
    for (const sw of switches) {
      try {
        if (keep) {
          await archiveSupersededAttempts(user.uid, sw.subjectName, sw.new)
        } else {
          await deleteSubjectAttempts(user.uid, sw.subjectName, sw.new)
        }
      } catch (e) {
        console.error('[resolvePendingSwitches]', sw.subjectName, e)
      }
    }
    toast.success(keep ? 'Old history kept, hidden from your current view' : 'Old history removed')
  }

  async function saveProfile() {
    setSaving(true)
    try {
      // The name and username are shown to other students and firestore.rules bounds them, so they are clamped to the same
      // sizes here: an over-long entry is shortened rather than refused by the database.
      await updateUserProfile(user.uid, {
        displayName: displayName.trim().slice(0, MAX_DISPLAY_NAME),
        username: username.toLowerCase().replace(/\s/g, '').slice(0, MAX_USERNAME),
        qualification: qual,
        settings: { ...profile?.settings, ...privacy },
      })
      await refreshProfile()
      toast.success('Settings saved')
    } catch (e) {
      console.error('[saveProfile]', e)
      toast.error('Could not save your settings. Please try again.')
    }
    setSaving(false)
  }

  async function saveSubjects() {
    setSaving(true)
    // Captured before the write — AuthContext keeps `profile` live via onSnapshot, so it can
    // update mid-function once the write below lands. Reading it now, not after, is what makes
    // this a reliable "before" snapshot to diff against.
    const oldSubjects = profile?.subjects || []
    // Course options belong to one board and qualification: if a subject's board or qualification changed, its options are cleared.
    const cleanedSubjects = dropOptionsWhenCourseChanges(subjects, oldSubjects)
    await updateUserProfile(user.uid, { subjects: cleanedSubjects })
    await refreshProfile()
    await detectAndOfferSwitchChoice(oldSubjects, subjects, profile?.examDates)
    toast.success('Subjects updated')
    setSaving(false)
  }

  // A subject's course options (the optional papers or topics the student studies). The choice is always written into the
  // subject list on this page, so a later "Save subjects" cannot overwrite it. A subject that is already saved is also
  // written straight away; one that was only just added is saved with the rest when "Save subjects" is pressed.
  async function handleSaveOptions(options) {
    const target = optionsFor
    if (!target || optionsSaving) return
    setOptionsSaving(true)
    try {
      const saved = isSavedCourse(profile?.subjects, target, profile)
      // Written first: if that fails nothing changes on this page and the chooser stays open to try again.
      if (saved) await saveSubjectOptions(user.uid, profile, target, options)
      // Keep this page's own subject list in step, so a later "Save subjects" cannot overwrite the choice.
      setSubjects(ss => withSubjectOptions(ss, target, options, profile))
      if (saved) {
        toast.success('Options saved')
        refreshProfile().catch(() => {})   // the live profile listener delivers it too; this just hurries it along
      } else {
        toast.success('Options chosen. Press Save subjects to keep them.')
      }
      setOptionsQueue(q => q.slice(1))
    } catch (e) {
      console.error('[saveSubjectOptions]', e)
      toast.error('Could not save your options. Please try again.')
    }
    setOptionsSaving(false)
  }

  function addSubj() {
    if (!newSubj.name) return
    const gradeOpts = getGradeOptions(newSubj.name, addSubjQual, newSubj.tier)
    const targetGrade = gradeOpts.includes(newSubj.targetGrade) ? newSubj.targetGrade : ''   // left unset stays unset
    const entry = { ...newSubj, qualification: addSubjQual, targetGrade, id: Date.now().toString() }
    setSubjects(s => [...s, entry])
    setNewSubj({ name: '', board: 'AQA', tier: 'N/A', currentGrade: '', targetGrade: '' })
    // A subject with optional papers or topics asks for the choice straight away.
    if (hasOptions(entry, profile)) setOptionsQueue(q => [...q, entry])
  }

  // Question sounds while studying: profile.studySounds, on unless it is false (the Study page also has a speaker button)
  async function saveStudySounds(on) {
    try { await updateUserProfile(user.uid, { studySounds: on }) }
    catch (e) { console.error('[settings] could not save the sound setting', e?.code, e?.message); toast.error('Could not save that setting. Try again.') }
  }

  // Deleting the account is handled by components/DeleteAccountDialog.jsx, which calls /api/account (the old button here only
  // removed the sign-in record and left the profile data and any Stripe subscription in place).

  return (
    <div className="fade-in ap-page ap-page--narrow">
      <h2 style={{ marginBottom: 24 }}>Settings</h2>

      <div className="tabs tabs--scroll" style={{ marginBottom: 20 }}>
        {TAB_DEFS.map(({ key, label, icon: Icon }) => (
          <button key={key} className={`tab${tab === key ? ' active' : ''}`} onClick={() => setTab(key)}>
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      {/* ── Profile ── */}
      {tab === 'profile' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h4 className="card-eyebrow" style={{ margin: 0 }}>Profile settings</h4>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="label">Display name</label>
            <input className="input" value={displayName} maxLength={MAX_DISPLAY_NAME} onChange={e => setDisplayName(e.target.value)} />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="label">Username</label>
            <input className="input" value={username} maxLength={MAX_USERNAME} onChange={e => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))} placeholder="your-username" />
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
              Profile URL: {window.location.origin}/u/{username || 'yourname'}
            </span>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="label">Email</label>
            <input className="input" value={user?.email || ''} disabled style={{ opacity: 0.6 }} />
            <SignInMethods />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="label">Qualification</label>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="badge badge-accent">{profile?.qualification || 'GCSE'}</span>
              {SUPPORTED_QUALIFICATIONS.filter(q => q !== (profile?.qualification || 'GCSE')).map(q => (
                <button key={q} className="btn btn-secondary btn-sm" onClick={() => setNewQualFlow(q)}>
                  Switch to {q} →
                </button>
              ))}
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 8 }}>
              Switching qualifications opens a setup flow to pick your new subjects.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button className="btn btn-primary" onClick={saveProfile} disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </div>
      )}

      {/* ── Subjects ── */}
      {tab === 'subjects' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h4 className="card-eyebrow" style={{ margin: 0 }}>Your subjects</h4>

          {subjects.length > 0 && (
            <div className="ap-settings-group">
              {subjects.map((s, i) => {
                const subjQual = getSubjectQualification(s, profile)
                return (
                <div key={s.id || i} className="ap-subject-row">
                  <div className="ap-subject-row-id">
                    <SubjectTile subject={s.name} size={32} />
                    <span className="ap-subject-row-name">{s.name}</span>
                    <span className="badge badge-grey">{boardLabel(s.board)}</span>
                    {subjQual !== (profile?.qualification || 'GCSE') && <span className="badge badge-grey">{subjQual}</span>}
                    {s.tier && s.tier !== 'N/A' && <span className="badge badge-grey">{s.tier}</span>}
                  </div>
                  <div className="ap-subject-row-grades">
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Grade:</span>
                    <select className="select" style={{ padding: '4px 8px', fontSize: '0.82rem', width: 'auto' }}
                      value={s.currentGrade}
                      onChange={e => setSubjects(ss => ss.map((x, j) => j === i ? { ...x, currentGrade: e.target.value } : x))}>
                      {getGradeOptions(s.name, subjQual, s.tier).map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <span style={{ color: 'var(--text-muted)' }}>→</span>
                    <select className="select" style={{ padding: '4px 8px', fontSize: '0.82rem', width: 'auto' }}
                      value={isValidTargetGrade(s, profile, s.targetGrade) ? s.targetGrade : ''}
                      onChange={e => setSubjects(ss => ss.map((x, j) => j === i ? { ...x, targetGrade: e.target.value } : x))}>
                      {!isValidTargetGrade(s, profile, s.targetGrade) && <option value="">Not set</option>}
                      {getGradeOptions(s.name, subjQual, s.tier).map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)' }} onClick={() => setSubjects(ss => ss.filter((_, j) => j !== i))} aria-label={`Remove ${s.name}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                  {hasOptions(s, profile) && (
                    <div style={{ flex: '1 1 100%', minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', minWidth: 0, overflowWrap: 'anywhere' }}>
                        {needsOptionChoice(s, profile) ? 'Course options not chosen yet' : 'Options: ' + optionsSummary(s, profile)}
                      </span>
                      <button className="btn btn-secondary btn-sm" style={{ minHeight: 44 }} onClick={() => setOptionsQueue(q => [s, ...q.filter(x => x !== s)])}>
                        {needsOptionChoice(s, profile) ? 'Choose options' : 'Change options'}
                      </button>
                    </div>
                  )}
                </div>
                )
              })}
            </div>
          )}

          {/* Add subject form */}
          <div style={{ paddingTop: subjects.length ? 4 : 0, borderTop: subjects.length ? '1.5px solid var(--border)' : 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Level:</span>
              {[
                { v: 'GCSE', label: 'GCSE' },
                { v: 'AS-Level', label: 'AS-Level' },
                { v: 'A-Level', label: 'A-Level' },
              ].map(({ v, label }) => (
                <button key={v} onClick={() => { setNewSubjLevel(v); setNewSubj(s => getSupportedSubjects(s.board, v).includes(s.name) ? s : { ...s, name: '', tier: 'N/A' }) }}
                  style={{ padding: '3px 10px', borderRadius: 'var(--r-sm)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', border: `1.5px solid ${(newSubjLevel || qual) === v ? 'var(--accent)' : 'var(--border)'}`, background: (newSubjLevel || qual) === v ? 'var(--accent-pale)' : 'transparent', color: (newSubjLevel || qual) === v ? 'var(--accent-light)' : 'var(--text-muted)' }}>
                  {label}
                </button>
              ))}
            </div>
            <div className="grid-2" style={{ gap: 8 }}>
              <select className="select" aria-label="Exam board" value={canonicalBoard(newSubj.board)}
                onChange={e => {
                  const board = e.target.value
                  setNewSubj(s => getSupportedSubjects(board, addSubjQual).includes(s.name)
                    ? { ...s, board }
                    : { ...s, board, name: '', tier: 'N/A' })
                }}>
                <BoardOptions current={newSubj.board} />
              </select>
              <select className="select" aria-label="Subject" value={newSubj.name}
                onChange={e => {
                  const name = e.target.value
                  setNewSubj(s => ({ ...s, name, tier: (isTiered(name) && addSubjQual === 'GCSE') ? 'Higher' : 'N/A' }))
                }}>
                <option value="">Subject…</option>
                {addSubjList.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              {newSubj.name && isTiered(newSubj.name) && addSubjQual === 'GCSE' && (
                <select className="select" value={newSubj.tier} onChange={e => setNewSubj(s => ({ ...s, tier: e.target.value }))}>
                  <option value="Higher">Higher</option>
                  <option value="Foundation">Foundation</option>
                </select>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Current:</label>
              <select className="select" style={{ flex: 1, minWidth: 90 }} value={newSubj.currentGrade} onChange={e => setNewSubj(s => ({ ...s, currentGrade: e.target.value }))}>
                <option value="">--</option>
                {getGradeOptions(newSubj.name, addSubjQual, newSubj.tier).map(g => <option key={g} value={g}>{g}</option>)}
              </select>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Target:</label>
              <select className="select" style={{ flex: 1, minWidth: 90 }} value={newSubj.targetGrade} onChange={e => setNewSubj(s => ({ ...s, targetGrade: e.target.value }))} aria-label="Target grade">
                <option value="">Target: not set</option>
                {getGradeOptions(newSubj.name, addSubjQual, newSubj.tier).map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={addSubj} disabled={!newSubj.name}>
              <Plus size={14} /> Add subject
            </button>
          </div>
          <button className="btn btn-primary" onClick={saveSubjects} disabled={saving}>
            {saving ? 'Saving…' : 'Save subjects'}
          </button>
        </div>
      )}

      {/* ── Appearance — dark/light + ThemeSelector ── */}
      {tab === 'appearance' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Dark / light toggle */}
          <div className="card">
            <h4 className="card-eyebrow" style={{ margin: 0 }}>Display mode</h4>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{theme === 'dark' ? 'Dark mode' : 'Light mode'}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Switch between dark and light themes</div>
                </div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={toggle}>Toggle</button>
            </div>
          </div>

          {/* Theme and icon selector */}
          <div className="card">
            <ThemeSelector />
          </div>

          {/* Question sounds while studying */}
          <div className="card">
            <h4 className="card-eyebrow" style={{ margin: 0 }}>Question sounds</h4>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 6 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Play a sound after each answer</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>A short tone when you get a question right or wrong while you study</div>
              </div>
              <Toggle val={profile?.studySounds !== false} onChange={saveStudySounds} />
            </div>
          </div>
        </div>
      )}

      {/* ── Grade Boundaries viewer ── */}
      {tab === 'boundaries' && <BoundaryViewer profile={profile} />}

      {/* ── Notifications ── */}
      {tab === 'notifications' && (
        <>
          <PWAInstallCard style={{ marginBottom: 16 }} />
          <NotificationsSettings profile={profile} user={user} onSave={async (settings) => {
            await updateUserProfile(user.uid, { notificationSettings: settings })
            if (settings.dailyReminder && settings.reminderTime) {
              if (Notification.permission === 'granted') {
                scheduleDailyReminder(settings.reminderTime, () => 0)
              } else {
                Notification.requestPermission().then(p => {
                  if (p === 'granted') scheduleDailyReminder(settings.reminderTime, () => 0)
                })
              }
            } else {
              clearDailyReminder()
            }
          }} />
        </>
      )}

      {/* ── Privacy ── */}
      {tab === 'privacy' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h4 className="card-eyebrow" style={{ margin: 0 }}>Privacy settings</h4>
          <div className="ap-settings-group">
            {[
              { key: 'profilePublic',       label: 'Public profile',           desc: 'Anyone can view your profile at your public URL' },
              { key: 'friendsCanSeeGrades', label: 'Show my subjects',   desc: 'Others can see which subjects you take. Grades are never shared.' },
            ].map(setting => (
              <div key={setting.key} className="ap-settings-row">
                <div className="ap-settings-row-main">
                  <div className="ap-settings-row-title">{setting.label}</div>
                  <div className="ap-settings-row-desc">{setting.desc}</div>
                </div>
                <label className="ap-toggle">
                  <input type="checkbox" checked={privacy[setting.key]} onChange={e => setPrivacy(p => ({ ...p, [setting.key]: e.target.checked }))} />
                  <span className="ap-toggle-track" />
                </label>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={saveProfile} disabled={saving}>
              {saving ? 'Saving…' : 'Save privacy settings'}
            </button>
            <a href="/privacy" target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}>
              <FileText size={14} /> Privacy Policy
            </a>
          </div>

          {/* Subscription */}
          <div className="ap-settings-section-label">Subscription</div>
          {isBeta ? (
            <div className="card gold-card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Crown size={20} color="var(--gold)" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  Pro — Lifetime Access
                  <span className="badge badge-gold" style={{ fontSize: '0.68rem' }}>BETA</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>All Pro features unlocked forever — thank you for being an early supporter</div>
              </div>
            </div>
          ) : isPro ? (
            <div className="card gold-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Crown size={18} color="var(--gold)" style={{ flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>Pro — Active</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {profile?.stripePlan === 'annual' ? '£29.99/year' : '£3.99/month'}
                    {profile?.stripeCurrentPeriodEnd ? ' · renews ' + new Date(profile.stripeCurrentPeriodEnd * 1000).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' }) : ''}
                  </div>
                </div>
              </div>
              <PortalButton uid={user?.uid} />
            </div>
          ) : (
            <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.88rem', marginBottom: 2 }}>Free plan</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Upgrade for higher AI limits, more Tutor and quiz use, and predicted grades for every subject</div>
              </div>
              <Link to="/pro" className="btn btn-primary btn-sm"><Crown size={13} /> Upgrade to Pro</Link>
            </div>
          )}

          {/* Danger zone */}
          <div className="ap-settings-section-label">Danger zone</div>
          <div className="ap-danger-zone" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 650, fontSize: '0.88rem' }}>Delete account</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Permanently deletes your account and your study data. Cannot be undone.</div>
              </div>
              <button className="btn btn-danger btn-sm" onClick={() => setShowDelete(true)} style={{ flexShrink: 0 }}>
                <Trash2 size={13} /> Delete account
              </button>
            </div>
          </div>
          <button className="btn btn-secondary" onClick={logout} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4 }}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      )}

      {showDelete && <DeleteAccountDialog onClose={() => setShowDelete(false)} />}

      {/* Qualification change modal */}
      {newQualFlow && (
        <QualChangeModal
          user={user}
          profile={profile}
          newQual={newQualFlow}
          onClose={() => setNewQualFlow(null)}
          onComplete={async (newSubjects) => {
            setSaving(true)
            // Captured before the write, same reasoning as saveSubjects() above.
            const oldSubjects = profile?.subjects || []
            await updateUserProfile(user.uid, { qualification: newQualFlow, subjects: newSubjects, examDates: [] })
            await refreshProfile()
            await detectAndOfferSwitchChoice(oldSubjects, newSubjects, [])
            setQual(newQualFlow)
            setSubjects(newSubjects)
            // The new subjects start without options. Ask for them one subject at a time.
            setOptionsQueue(newSubjects.filter(s => hasOptions(s, { ...profile, qualification: newQualFlow })))
            setNewQualFlow(null)
            setTab('subjects')
            toast.success(`Switched to ${newQualFlow}`)
            setSaving(false)
          }}
        />
      )}

      {/* Course options chooser, one subject at a time. Held back while the keep/remove history question is open. */}
      {optionsFor && !pendingSwitches && !newQualFlow && (
        <CourseOptionsModal
          key={[optionsFor.id, optionsFor.name, optionsFor.board, optionsFor.qualification].join('|')}
          subject={optionsFor}
          profile={profile}
          saving={optionsSaving}
          onSave={handleSaveOptions}
          onClose={() => { if (!optionsSaving) setOptionsQueue(q => q.slice(1)) }}
        />
      )}

      {/* Old-qualification history: keep (hidden) or remove choice */}
      {pendingSwitches && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 440 }}>
            <div style={{ marginBottom: 14 }}>
              <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>Keep your old history?</span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '4px 0 16px' }}>
              {pendingSwitches.map(sw => sw.subjectName).join(', ')} {pendingSwitches.length === 1 ? "isn't" : "aren't"} part of your current subjects anymore.
              Either way, {pendingSwitches.length === 1 ? 'it' : 'they'} won't show up anywhere in your account from here on —
              the only choice is whether the old Past Papers and quiz history is kept somewhere hidden, or removed for good.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => resolvePendingSwitches(false)}>
                Remove it
              </button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => resolvePendingSwitches(true)}>
                Keep it, hidden
              </button>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 10 }}>
              "Remove it" can't be undone.
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Qualification Change Modal ────────────────────────────────────────────────
function QualChangeModal({ user, profile, newQual, onClose, onComplete }) {
  const [step,    setStep]    = useState(1)
  const [subjects, setSubjects] = useState([])
  // Switching into sixth form (AS-Level or A-Level) lets each subject be tagged AS-Level or
  // A-Level independently — e.g. A-Level Maths alongside AS-Level Further Maths is a normal
  // combination. For a GCSE target there's no sibling to choose between.
  const isSixthForm = newQual === 'AS-Level' || newQual === 'A-Level'
  const [newSubj,  setNewSubj]  = useState({ name: '', board: 'AQA', tier: 'N/A', currentGrade: '', targetGrade: '', qualification: newQual })
  // Only subjects this board + qualification actually has curriculum content for.
  const subjectList = getSupportedSubjects(newSubj.board, newSubj.qualification || newQual)

  function addSubj() {
    if (!newSubj.name) return
    const qual = newSubj.qualification || newQual
    // The target must be a real grade on this qualification's scale (A to E at AS-Level, A* to E at
    // A-Level, 9 to 1 at GCSE). This modal has no target picker, so new subjects used to be saved
    // with a hard-coded 9, which does not exist at AS-Level.
    const opts = getGradeOptions(newSubj.name, qual, newSubj.tier)
    const targetGrade = opts.includes(newSubj.targetGrade) ? newSubj.targetGrade : ''   // left unset stays unset
    setSubjects(s => [...s, { ...newSubj, qualification: qual, targetGrade, id: Date.now().toString() }])
    setNewSubj({ name: '', board: 'AQA', tier: 'N/A', currentGrade: '', targetGrade: '', qualification: newQual })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 600 }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>Switch to {newQual}</span>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        {step === 1 && (
          <div>
            <p style={{ marginBottom: 16 }}>You are switching your qualification to <strong>{newQual}</strong>.</p>
            <div className="ap-danger-zone" style={{ marginBottom: 16 }}>
              <p style={{ color: 'var(--danger)', fontWeight: 600, fontSize: '0.9rem', marginBottom: 4 }}>Action required</p>
              <p style={{ fontSize: '0.85rem' }}>
                Your current subjects and exam dates will be replaced. You need to pick your new {newQual} subjects to continue.
                {isSixthForm && ' You can set each subject to AS-Level or A-Level individually — they\'re kept completely separate (own topics, exam dates and past papers), so this is safe to mix.'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary" onClick={() => setStep(2)}>Continue</button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <p style={{ fontSize: '0.85rem', marginBottom: 16 }}>Select your new subjects for {newQual}.</p>
            {subjects.length > 0 && (
              <div className="ap-settings-group" style={{ marginBottom: 16 }}>
                {subjects.map((s, i) => (
                  <div key={s.id} className="ap-subject-row">
                    <div className="ap-subject-row-id">
                      <span className="ap-subject-row-name">{s.name}</span>
                      <span className="badge badge-grey">{boardLabel(s.board)}</span>
                      {isSixthForm && <span className="badge badge-grey">{s.qualification}</span>}
                    </div>
                    <div className="ap-subject-row-grades">
                      <select className="select" style={{ padding: '4px 8px', fontSize: '0.82rem', width: 'auto' }}
                        value={s.targetGrade || ''} aria-label={`Target grade for ${s.name}`}
                        onChange={e => setSubjects(ss => ss.map((x, j) => j === i ? { ...x, targetGrade: e.target.value } : x))}>
                        <option value="">Not set</option>
                        {getGradeOptions(s.name, s.qualification || newQual, s.tier).map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                      <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)' }} onClick={() => setSubjects(ss => ss.filter((_, j) => j !== i))}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16, paddingTop: subjects.length ? 4 : 0, borderTop: subjects.length ? '1.5px solid var(--border)' : 'none' }}>
              {isSixthForm && (
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>This subject:</span>
                  {['AS-Level', 'A-Level'].map(v => (
                    <button key={v} onClick={() => setNewSubj(s => ({ ...s, qualification: v, name: '' }))}
                      style={{ padding: '3px 10px', borderRadius: 'var(--r-sm)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', border: `1.5px solid ${(newSubj.qualification||newQual) === v ? 'var(--accent)' : 'var(--border)'}`, background: (newSubj.qualification||newQual) === v ? 'var(--accent-pale)' : 'transparent', color: (newSubj.qualification||newQual) === v ? 'var(--accent-light)' : 'var(--text-muted)' }}>
                      {v}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid-2" style={{ gap: 8 }}>
                <select className="select" aria-label="Exam board" value={canonicalBoard(newSubj.board)}
                  onChange={e => {
                    const board = e.target.value
                    const effQual = newSubj.qualification || newQual
                    setNewSubj(s => getSupportedSubjects(board, effQual).includes(s.name)
                      ? { ...s, board }
                      : { ...s, board, name: '', tier: 'N/A' })
                  }}><BoardOptions current={newSubj.board} /></select>
                <select className="select" aria-label="Subject" value={newSubj.name}
                  onChange={e => {
                    const name = e.target.value
                    const effQual = newSubj.qualification || newQual
                    setNewSubj(s => ({ ...s, name, tier: (isTiered(name) && effQual === 'GCSE') ? 'Higher' : 'N/A' }))
                  }}><option value="">Subject…</option>{subjectList.map(s => <option key={s} value={s}>{s}</option>)}</select>
                {newSubj.name && isTiered(newSubj.name) && (newSubj.qualification || newQual) === 'GCSE' && (
                  <select className="select" value={newSubj.tier} onChange={e => setNewSubj(s => ({ ...s, tier: e.target.value }))}>
                    <option value="Higher">Higher</option><option value="Foundation">Foundation</option>
                  </select>
                )}
              </div>
              <button className="btn btn-secondary btn-sm" onClick={addSubj} disabled={!newSubj.name}><Plus size={14} /> Add subject</button>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setStep(1)}>Back</button>
              <button className="btn btn-primary" onClick={() => onComplete(subjects)} disabled={subjects.length === 0}>Complete setup</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Grade Boundary Viewer ─────────────────────────────────────────────────────
function BoundaryViewer({ profile }) {
  const subjects  = profile?.subjects || []
  const [selSubj,  setSelSubj]  = useState(subjects[0]?.name  || '')
  const [selBoard, setSelBoard] = useState(subjects[0]?.board || 'AQA')
  const [selTier,  setSelTier]  = useState(subjects[0]?.tier  || 'N/A')
  const [selQual,  setSelQual]  = useState(subjects[0] ? getSubjectQualification(subjects[0], profile) : (profile?.qualification || 'GCSE'))
  const [selYear,  setSelYear]  = useState(2024)

  const bounds = getBoundaries(selBoard, selSubj, selTier, selYear, selQual)
  const grades  = bounds?.grades || ['9', '8', '7', '6', '5', '4', '3', '2', '1']

  function onSubject(name) {
    setSelSubj(name)
    const s = subjects.find(x => x.name === name)
    if (s) { setSelBoard(s.board); setSelTier(s.tier || 'N/A'); setSelQual(getSubjectQualification(s, profile)) }
  }

  return (
    <div className="card">
      <h4 className="card-eyebrow" style={{ marginBottom: 2 }}>Grade Boundaries Reference</h4>
      <p className="card-sub-line">Per-paper boundaries from real published results.</p>
      <div className="grid-2" style={{ gap: 10, marginBottom: 16 }}>
        <div>
          <label className="label">Subject</label>
          <select className="select" value={selSubj} onChange={e => onSubject(e.target.value)}>
            <option value="">Select…</option>
            {subjects.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Year</label>
          <select className="select" value={selYear} onChange={e => setSelYear(parseInt(e.target.value))}>
            {AVAILABLE_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>
      {bounds ? (
        <div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 10 }}>
            {boardLabel(selBoard)} · {selSubj} · {selQual} · {selTier && selTier !== 'N/A' ? selTier + ' · ' : ''}{selYear} · Max marks: {bounds.maxMarks}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(80px,1fr))', gap: 8, marginBottom: 12 }}>
            {grades.map((g, i) => {
              const marks = bounds.boundaries[i]
              if (marks === null || marks === undefined) return null
              const pct = Math.round((marks / bounds.maxMarks) * 100)
              const label = /^[0-9]+$/.test(String(g)) ? `G${g}` : g
              return (
                <div key={g} style={{ padding: '10px 8px', background: 'var(--bg-hover)', borderRadius: 'var(--r-md)', textAlign: 'center' }}>
                  <div style={{ fontWeight: 800, fontSize: '1.2rem', color: gradeColour(g) }}>{label}</div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', marginTop: 2 }}>{marks}/{bounds.maxMarks}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 1 }}>{pct}%</div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="empty-state" style={{ padding: '20px 0' }}>
          <p>No boundary data for this combination. Select a subject to see its boundaries.</p>
        </div>
      )}
    </div>
  )
}

// ── Notifications Settings ─────────────────────────────────────────────────────
function Toggle({ val, onChange }) {
  return (
    <label className="ap-toggle">
      <input type="checkbox" checked={val} onChange={e => onChange(e.target.checked)} />
      <span className="ap-toggle-track" />
    </label>
  )
}

function NotificationsSettings({ profile, user, onSave }) {
  const saved = profile?.notificationSettings || {}
  const [dailyReminder,   setDailyReminder]   = useState(saved.dailyReminder   ?? true)
  const [reminderTime,    setReminderTime]     = useState(saved.reminderTime    || '17:00')
  const [sessionAlerts,   setSessionAlerts]    = useState(saved.sessionAlerts   ?? true)
  const [examReminders,   setExamReminders]    = useState(saved.examReminders   ?? true)
  const [streakReminders, setStreakReminders]  = useState(saved.streakReminders ?? true)
  const [saving,          setSaving]           = useState(false)
  const [subscribing,     setSubscribing]      = useState(false)
  const [testSending,     setTestSending]      = useState(false)
  const [permission,      setPermission]       = useState('Notification' in window ? Notification.permission : 'unsupported')
  // Persist enabled state via profile.pushEnabled (written to Firestore on enable)
  const [pushSubscribed,  setPushSubscribed]   = useState(!!(profile?.pushEnabled || profile?.pushSubscription))

  // Sync with Firestore profile in realtime (onSnapshot keeps profile fresh)
  useEffect(() => {
    if (profile?.pushEnabled) setPushSubscribed(true)
  }, [profile?.pushEnabled])

  useEffect(() => {
    // Also check the actual browser subscription state on mount
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      Promise.race([
        navigator.serviceWorker.ready,
        new Promise(resolve => setTimeout(resolve, 2000)),
      ]).then(sw => {
        if (sw && sw.pushManager) {
          sw.pushManager.getSubscription().then(sub => {
            if (sub) setPushSubscribed(true)
          }).catch(() => {})
        }
      }).catch(() => {})
    }
  }, [])

  async function enablePush() {
    setSubscribing(true)
    try {
      // Step 1: request permission — this is the only truly required step
      const permResult = await Notification.requestPermission()
      setPermission(permResult)

      if (permResult !== 'granted') {
        toast.error('Permission denied — allow notifications in your browser settings')
        return
      }

      // Step 2: try Web Push subscription with a hard 5-second timeout
      // navigator.serviceWorker.ready can hang forever if SW failed to install
      let webPushOk = false
      try {
        const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY
        if (VAPID && 'serviceWorker' in navigator && 'PushManager' in window) {
          const swReady = await Promise.race([
            navigator.serviceWorker.ready,
            new Promise((_, reject) => setTimeout(() => reject(new Error('SW timeout')), 5000)),
          ])

          // Check for existing subscription first
          let sub = await swReady.pushManager.getSubscription()
          if (!sub) {
            const padding = '='.repeat((4 - VAPID.length % 4) % 4)
            const base64  = (VAPID + padding).replace(/-/g, '+').replace(/_/g, '/')
            const raw     = window.atob(base64)
            const key     = new Uint8Array(raw.length)
            for (let i = 0; i < raw.length; i++) key[i] = raw.charCodeAt(i)
            sub = await swReady.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
          }

          // Save to Firestore
          try {
            const { updateDoc, doc: fsDoc } = await import('firebase/firestore')
            const { db: fsDb } = await import('../firebase')
            await updateDoc(fsDoc(fsDb, 'users', user.uid), {
              pushSubscription: sub.toJSON(),
              pushEnabled: true,
            })
          } catch(dbErr) {
            console.warn('[Push] Firestore save failed:', dbErr.message)
          }

          webPushOk = true
          toast.success('Push notifications enabled! Works even when app is closed.')
        }
      } catch(swErr) {
        console.warn('[Push] Web Push failed, using local only:', swErr.message)
      }

      // Step 3: regardless of Web Push, enable local notifications
      // Always persist the enabled state to Firestore so it survives page reload
      try {
        const { updateDoc, doc: fsDoc } = await import('firebase/firestore')
        const { db: fsDb } = await import('../firebase')
        await updateDoc(fsDoc(fsDb, 'users', user.uid), { pushEnabled: true })
      } catch(dbErr) {
        console.warn('[Push] Could not persist pushEnabled:', dbErr.message)
      }

      if (!webPushOk) {
        toast.success('Notifications enabled (works while app is open)')
      }

      setPushSubscribed(true)

      // Send an immediate test notification so user sees it working
      if (Notification.permission === 'granted') {
        setTimeout(() => {
          new Notification('RevisionFlow', {
            body: 'Notifications are active! You will get exam and streak reminders.',
            icon: '/favicon.svg',
            tag:  'push-enabled',
          })
        }, 600)
      }

    } catch(e) {
      console.error('[Push] enablePush error:', e)
      toast.error('Could not enable notifications: ' + e.message)
    } finally {
      setSubscribing(false)
    }
  }

  async function disablePush() {
    try {
      const { unsubscribeFromPush } = await import('../utils/notifications')
      await unsubscribeFromPush()
      const { updateDoc, doc: fsDoc } = await import('firebase/firestore')
      const { db: fsDb } = await import('../firebase')
      await updateDoc(fsDoc(fsDb, 'users', user.uid), { pushEnabled: false, pushSubscription: null })
      setPushSubscribed(false)
      toast.success('Push notifications disabled')
    } catch(e) { toast.error(e.message) }
  }

  async function sendTest() {
    setTestSending(true)
    try {
      if (Notification.permission !== 'granted') {
        toast.error('Notifications not enabled — click Enable first')
        return
      }

      // Try Web Push server first (works in background)
      let sentViaServer = false
      try {
        const sw = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
        ])
        const sub = await sw.pushManager.getSubscription()
        if (sub) {
          const idToken = await auth.currentUser?.getIdToken()
          const res = await fetch('/api/notify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (idToken || ''), ...(await getAppCheckHeader()) },
            body: JSON.stringify({
              subscription: sub.toJSON(),
              title: 'RevisionFlow test',
              message: 'Push notifications working! Exam reminders will appear here.',
              url: '/dashboard',
            }),
          })
          const data = await res.json()
          if (data.ok) { sentViaServer = true; toast.success('Test sent via Web Push!') }
        }
      } catch(e) {
        console.warn('[Push] server test failed:', e.message)
      }

      // Always show a local notification as confirmation
      if (!sentViaServer) {
        new Notification('RevisionFlow test', {
          body: 'Notifications working! You will get exam and streak reminders.',
          icon: '/favicon.svg',
          tag:  'push-test',
          requireInteraction: true,
        })
        toast.success('Test notification sent!')
      }
    } catch(e) {
      toast.error('Test failed: ' + e.message)
    } finally {
      setTestSending(false)
    }
  }

  async function save() {
    setSaving(true)
    await onSave({ dailyReminder, reminderTime, sessionAlerts, examReminders, streakReminders })
    setSaving(false)
    toast.success('Notification settings saved')
  }

  const SETTINGS = [
    { key: 'dailyReminder',   label: 'Daily revision reminder',  desc: 'Reminded at your chosen time each day',  val: dailyReminder,   set: setDailyReminder   },
    { key: 'examReminders',   label: 'Exam countdown alerts',    desc: 'Night before and morning of each exam',  val: examReminders,   set: setExamReminders   },
    { key: 'sessionAlerts',   label: 'Session start alerts',     desc: '5 minutes before a scheduled session',   val: sessionAlerts,   set: setSessionAlerts   },
    { key: 'streakReminders', label: 'Streak at-risk warning',   desc: 'Reminded if no study logged by 8pm',     val: streakReminders, set: setStreakReminders },
  ]

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h4 className="card-eyebrow" style={{ margin: 0 }}>Notifications</h4>

      <div style={{ padding: '14px 16px', borderRadius: 'var(--r-lg)', border: '1.5px solid var(--border)', background: 'var(--bg-hover)' }}>
        <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 6 }}>Push notifications</div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 12, lineHeight: 1.5 }}>
          Push notifications work even when the app is closed.
          You will get exam reminders, streak warnings and daily nudges directly on your device.
        </div>
        {permission === 'denied' ? (
          <div style={{ padding: '9px 12px', borderRadius: 'var(--r-md)', background: 'var(--danger-pale)', border: '1.5px solid var(--danger-border)', color: 'var(--danger)', fontSize: '0.82rem', fontWeight: 500, lineHeight: 1.5 }}>
            Notifications are blocked. Go to your browser settings and allow notifications for this site.
          </div>
        ) : pushSubscribed ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--success)', fontWeight: 600 }}>Push notifications active</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-secondary btn-sm" onClick={sendTest} disabled={testSending}>
                {testSending ? 'Sending...' : 'Send test'}
              </button>
              <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={disablePush}>Disable</button>
            </div>
          </div>
        ) : (
          <button className="btn btn-primary" onClick={enablePush} disabled={subscribing}>
            {subscribing ? 'Enabling...' : 'Enable push notifications'}
          </button>
        )}
      </div>

      <div className="ap-settings-group">
        {SETTINGS.map(s => (
          <div key={s.key} className="ap-settings-row">
            <div className="ap-settings-row-main">
              <div className="ap-settings-row-title">{s.label}</div>
              <div className="ap-settings-row-desc">{s.desc}</div>
            </div>
            <Toggle val={s.val} onChange={s.set} />
          </div>
        ))}
      </div>

      {dailyReminder && (
        <div>
          <label className="label">Daily reminder time</label>
          <input className="input" type="time" value={reminderTime} onChange={e => setReminderTime(e.target.value)} style={{ maxWidth: 160 }} />
        </div>
      )}

      <button className="btn btn-primary" onClick={save} disabled={saving}>
        {saving ? 'Saving...' : 'Save notification settings'}
      </button>

      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
        Push notifications require browser support for the Web Push API.
        iOS Safari 16.4+ requires the app to be installed as a PWA first.
      </div>
    </div>
  )
}
