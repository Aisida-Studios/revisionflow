// src/pages/ExamDates.jsx
import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { updateUserProfile } from '../utils/firestore'
import { countdownUrgency, daysUntilExam } from '../utils/calendar'
import { isExamDone, parseLocalDate } from '../utils/examUtils'
import { getSubjectQualification } from '../data/subjects'
import { canonicalBoard, boardLabel } from '../data/boards'
import { buildSubjectKey } from '../utils/subjectKey'
import BoardOptions from '../components/BoardOptions'
import { isTiered } from '../data/examDates2026'
import { getMergedExamDates } from '../data/overrides'
import toast from 'react-hot-toast'
import { Plus, X, Trash2, Check, Zap, Edit2 } from 'lucide-react'
import EmptyState from '../components/illustrations/EmptyState'
import SubjectTile from '../components/illustrations/SubjectTile'
import { format } from 'date-fns'
import { usePageMeta } from '../utils/pageMeta'
import './Touch.css'

export default function ExamDates() {
  const { user, profile, refreshProfile } = useAuth()
  usePageMeta({ title: 'Exam dates | RevisionFlow' })
  const [showAdd,       setShowAdd]       = useState(false)
  const [showFillAll,   setShowFillAll]   = useState(false)
  const [selected,      setSelected]      = useState([])
  const [form, setForm] = useState({ subject:'', board:'AQA', tier:'N/A', qualification:'GCSE', paper:'1', paperName:'', examDate:'' })

  // Single subject auto-fill state
  const [autoSubj,    setAutoSubj]    = useState({ name:'', board:'AQA', tier:'N/A', qualification:'' })
  const [autoMatches, setAutoMatches] = useState([])

  const subjects  = profile?.subjects || []
  const examDates = (profile?.examDates || []).sort((a,b) => parseLocalDate(a.examDate) - parseLocalDate(b.examDate))

  // Auto-lookup when subject/board/tier/level changes in single-subject panel
  useEffect(() => {
    if (!autoSubj.name) { setAutoMatches([]); return }
    const qualMap = { 'BTEC-L2': 'Level 2', 'BTEC-L3': 'Level 3', 'Both': null }
    const qual = autoSubj.qualification || profile?.qualification
    const levelMatch = qualMap[qual] !== undefined ? qualMap[qual] : qual
    let cancelled = false
    getMergedExamDates(autoSubj.name, autoSubj.board, autoSubj.tier, levelMatch, 2027).then(matches => {
      if (!cancelled) setAutoMatches(matches)
    })
    return () => { cancelled = true }
  }, [autoSubj.name, autoSubj.board, autoSubj.tier, autoSubj.qualification, profile?.qualification])

  async function handleAutoFillAdd() {
    if (!autoMatches.length) return
    const existing = profile?.examDates || []
    const newDates = autoMatches.map(m => ({
      id: `${m.board}-${m.subject}-${m.tier}-P${m.paper}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      subject: m.subject, board: canonicalBoard(m.board), tier: m.tier, qualification: m.level,
      subjectKey: buildSubjectKey({ board: m.board, qualification: m.level, subject: m.subject, tier: m.tier }),
      paper: String(m.paper), paperName: m.paperName, examDate: m.date,
    }))
    await updateUserProfile(user.uid, { examDates: [...existing, ...newDates] })
    await refreshProfile()
    setAutoSubj({ name:'', board:'AQA', tier:'N/A', qualification:'' })
    setAutoMatches([])
    toast.success(`Added ${newDates.length} exam date${newDates.length!==1?'s':''}`)
  }

  async function handleAdd(e) {
    e.preventDefault()
    const subjMeta = subjects.find(s => s.name === form.subject)
    // form.qualification is now an explicit field the user can see and change (defaults to the
    // subject's own stored qualification via the Subject select's onChange below) rather than only
    // ever being silently re-derived here — matters if the same subject name exists at two levels.
    const qualification = form.qualification || getSubjectQualification(subjMeta, profile)
    const tier = subjMeta?.tier || form.tier
    const subjectKey = buildSubjectKey({ board: form.board, qualification, subject: form.subject, tier })
    const updated = [...(profile?.examDates || []), { ...form, qualification, tier, subjectKey, id: Date.now().toString() }]
    await updateUserProfile(user.uid, { examDates: updated })
    await refreshProfile()
    setForm({ subject:'', board:'AQA', tier:'N/A', qualification:'GCSE', paper:'1', paperName:'', examDate:'' })
    setShowAdd(false)
    toast.success('Exam date added')
  }

  async function handleDelete(id) {
    const updated = (profile?.examDates || []).filter(e => e.id !== id)
    await updateUserProfile(user.uid, { examDates: updated })
    await refreshProfile()
  }

  async function handleBulkDelete() {
    const updated = (profile?.examDates || []).filter(e => !selected.includes(e.id))
    await updateUserProfile(user.uid, { examDates: updated })
    await refreshProfile()
    setSelected([])
    toast.success(`Deleted ${selected.length} exam date${selected.length!==1?'s':''}`)
  }

  function toggleSelect(id) {
    setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])
  }

  const urgStyle = u =>
    u === 'urgent' ? { background:'rgba(239,68,68,0.08)',   border:'1px solid rgba(239,68,68,0.25)' }
    : u === 'soon' ? { background:'rgba(245,158,11,0.06)',  border:'1px solid rgba(245,158,11,0.2)' }
    :                { background:'var(--bg-surface)',       border:'1px solid var(--border)' }

  return (
    <div className="fade-in touch-44">
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:24,flexWrap:'wrap',gap:12}}>
        <div><h2>Exam Dates</h2><p>Countdowns to your final exams</p></div>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          {selected.length > 0 && (
            <button className="btn btn-danger btn-sm" onClick={handleBulkDelete}>
              <Trash2 size={14}/> Delete {selected.length}
            </button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={() => setShowFillAll(true)}>
            <Zap size={14}/> Fill all subjects
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>
            <Plus size={14}/> Add manually
          </button>
        </div>
      </div>

      {/* Single subject auto-fill panel */}
      <div className="card" style={{marginBottom:20}}>
        <h4 style={{marginBottom:4}}>Auto-fill from 2027 timetable</h4>
        <p style={{fontSize:'0.82rem',marginBottom:14}}>
          Select a subject and board — matching dates appear instantly. Use <strong>Fill all subjects</strong> above to add everything at once.
        </p>
        <div className="grid-2" style={{gap:10,marginBottom:autoMatches.length?12:0}}>
          <div>
            <label className="label">Subject</label>
            <select className="select" value={autoSubj.name}
              onChange={e => {
                const name = e.target.value
                const s = subjects.find(x => x.name === name)
                const qualification = getSubjectQualification(s, profile)
                setAutoSubj({ name, board: s?.board || 'AQA', qualification, tier: (isTiered(name) && qualification === 'GCSE') ? 'Higher' : 'N/A' })
              }}>
              <option value="">Select subject…</option>
              {subjects.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Board</label>
            <select className="select" value={canonicalBoard(autoSubj.board)}
              onChange={e => setAutoSubj(s => ({...s, board:e.target.value}))}>
              <BoardOptions current={autoSubj.board} />
            </select>
          </div>
          <div>
            <label className="label">Level</label>
            <select className="select" value={autoSubj.qualification || 'GCSE'}
              onChange={e => {
                const qualification = e.target.value
                setAutoSubj(s => ({...s, qualification, tier: (isTiered(s.name) && qualification === 'GCSE') ? (s.tier==='N/A'?'Higher':s.tier) : 'N/A'}))
              }}>
              {['GCSE','AS-Level','A-Level'].map(l=><option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          {autoSubj.name && isTiered(autoSubj.name) && (autoSubj.qualification || profile?.qualification) === 'GCSE' && (
            <div>
              <label className="label">Tier</label>
              <select className="select" value={autoSubj.tier}
                onChange={e => setAutoSubj(s => ({...s, tier:e.target.value}))}>
                <option value="Higher">Higher</option>
                <option value="Foundation">Foundation</option>
              </select>
            </div>
          )}
        </div>

        {autoSubj.name && autoMatches.length === 0 && (
          <p style={{fontSize:'0.82rem',color:'var(--text-secondary)'}}>
            No 2027 dates found for {autoSubj.name} ({boardLabel(autoSubj.board)}, {autoSubj.qualification||'GCSE'}). Try a different board or add manually.
          </p>
        )}

        {autoMatches.length > 0 && (
          <>
            <div style={{display:'flex',flexDirection:'column',gap:5,marginBottom:10}}>
              {autoMatches.map(m => (
                <div key={m.paper} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'7px 12px',background:'var(--bg-surface)',borderRadius:'var(--radius-md)',border:'1px solid var(--border)',fontSize:'0.875rem'}}>
                  <span>Paper {m.paper}{m.paperName ? ` — ${m.paperName}` : ''}</span>
                  <span style={{fontWeight:600}}>{format(parseLocalDate(m.date), 'd MMM yyyy')}</span>
                </div>
              ))}
            </div>
            <button className="btn btn-primary btn-sm" onClick={handleAutoFillAdd}>
              <Check size={14}/> Add all {autoMatches.length} dates
            </button>
          </>
        )}
      </div>

      {/* Exam dates list */}
      {examDates.length === 0 ? (
        <EmptyState art="emptyExams" title="No exam dates yet" body="Add all your 2027 dates at once, or use auto-fill above."
          action={<button className="btn btn-primary btn-sm" onClick={() => setShowFillAll(true)}><Zap size={14}/> Fill all subjects</button>} />
      ) : (
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          {examDates.map(e => {
            const days    = daysUntilExam(e.examDate)
            const isDone  = isExamDone(e.examDate)
            const urgency = isDone ? 'done' : countdownUrgency(e.examDate)
            const isSel   = selected.includes(e.id)
            return (
              <div key={e.id} style={{padding:'13px 16px',borderRadius:'var(--radius-lg)',display:'flex',alignItems:'center',gap:14,...urgStyle(isDone ? 'done' : urgency),outline:isSel?'2px solid var(--accent)':'none',opacity:isDone?0.65:1}}>
                <input type="checkbox" checked={isSel} onChange={() => toggleSelect(e.id)}
                  style={{width:15,height:15,accentColor:'var(--accent)',flexShrink:0}}/>
                <div style={{flex:1}}>
                  <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:3,flexWrap:'wrap'}}>
                    <SubjectTile subject={e.subject} size={28} />
                    <span style={{fontWeight:700}}>{e.subject}</span>
                    <span className="badge badge-accent">{e.qualification||'GCSE'}</span>
                    <span className="badge badge-grey">{boardLabel(e.board)}</span>
                    {e.tier && e.tier !== 'N/A' && <span className="badge badge-accent">{e.tier}</span>}
                    <span className="badge badge-grey">Paper {e.paper}</span>
                  </div>
                  {e.paperName && <div style={{fontSize:'0.8rem',color:'var(--text-secondary)',marginBottom:2}}>{e.paperName}</div>}
                  <div style={{fontSize:'0.78rem',color:'var(--text-secondary)'}}>
                    {isDone ? 'Completed' : 'Exam on'} {format(parseLocalDate(e.examDate), 'EEEE, d MMMM yyyy')}
                  </div>
                </div>
                <div style={{display:'flex',alignItems:'center',gap:10}}>
                  <div style={{textAlign:'center',minWidth:44}}>
                    <div style={{fontSize:'1.5rem',fontWeight:800,lineHeight:1,
                      color:urgency==='urgent'?'var(--danger)':urgency==='soon'?'var(--warning)':'var(--accent-text)'}}>
                      {isDone ? '✓' : days}
                    </div>
                    <div style={{fontSize:'0.68rem',color:'var(--text-secondary)',marginTop:1}}>
                      {isDone ? 'done' : days === 0 ? 'TODAY' : days === 1 ? 'day' : 'days'}
                    </div>
                  </div>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDelete(e.id)} aria-label={'Delete ' + e.subject + ' paper ' + e.paper} style={{color:'var(--danger)',minWidth:44}}>
                    <Trash2 size={14}/>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Fill All modal */}
      {showFillAll && (
        <FillAllModal
          subjects={subjects}
          qual={profile?.qualification}
          onClose={() => setShowFillAll(false)}
          onConfirm={async (newDates) => {
            const existing = profile?.examDates || []
            await updateUserProfile(user.uid, { examDates: [...existing, ...newDates] })
            await refreshProfile()
            setShowFillAll(false)
            toast.success(`Added ${newDates.length} exam date${newDates.length!==1?'s':''}`)
          }}/>
      )}

      {/* Manual add modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add exam date manually</span>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAdd(false)} aria-label="Close" style={{minWidth:44}}><X size={18}/></button>
            </div>
            <form onSubmit={handleAdd} style={{display:'flex',flexDirection:'column',gap:12}}>
              <div className="grid-2" style={{gap:10}}>
                <div><label className="label">Subject</label>
                  <select className="select" value={form.subject}
                    onChange={e=>{
                      const name = e.target.value
                      const subjMeta = subjects.find(s => s.name === name)
                      setForm(f=>({...f, subject:name, qualification: getSubjectQualification(subjMeta, profile)}))
                    }} required>
                    <option value="">Select…</option>
                    {subjects.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                  </select></div>
                <div><label className="label">Board</label>
                  <select className="select" value={canonicalBoard(form.board)} onChange={e=>setForm(f=>({...f,board:e.target.value}))}>
                    <BoardOptions current={form.board} />
                  </select></div>
                <div><label className="label">Level</label>
                  <select className="select" value={form.qualification} onChange={e=>setForm(f=>({...f,qualification:e.target.value}))}>
                    {['GCSE','AS-Level','A-Level'].map(l=><option key={l} value={l}>{l}</option>)}
                  </select></div>
                <div><label className="label">Paper</label>
                  <select className="select" value={form.paper} onChange={e=>setForm(f=>({...f,paper:e.target.value}))}>
                    {['1','2','3','4'].map(p => <option key={p} value={p}>Paper {p}</option>)}
                  </select></div>
                <div><label className="label">Exam date</label>
                  <input className="input" type="date" value={form.examDate} onChange={e=>setForm(f=>({...f,examDate:e.target.value}))} required/></div>
              </div>
              <div><label className="label">Paper name (optional)</label>
                <input className="input" placeholder="e.g. Non-Calculator" value={form.paperName} onChange={e=>setForm(f=>({...f,paperName:e.target.value}))}/></div>
              <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Fill All Modal ────────────────────────────────────────────────────────────
function FillAllModal({ subjects, qual, onClose, onConfirm }) {
  // Build initial list: all exam dates for all user subjects, using each subject's OWN
  // qualification (falling back to the account default) rather than one qualification for all —
  // subjects can be a mix (e.g. AS-Level Further Maths alongside A-Level everything else).
  const qualMap = { 'BTEC-L2': 'Level 2', 'BTEC-L3': 'Level 3', 'Both': null }
  function levelFor(s) {
    const subjQual = s.qualification || qual
    return qualMap[subjQual] !== undefined ? qualMap[subjQual] : subjQual
  }

  const [rows, setRows] = useState([])
  const [notFound, setNotFound] = useState([])
  const [loadingRows, setLoadingRows] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoadingRows(true)
    Promise.all(subjects.map(async s => {
      const matches = await getMergedExamDates(s.name, s.board, s.tier||'N/A', levelFor(s), 2027)
      return { subject: s, matches }
    })).then(results => {
      if (cancelled) return
      const allRows = results.flatMap(({ subject: s, matches }) => matches.map(m => ({
        id:        `fill-${s.name}-P${m.paper}-${Math.random().toString(36).slice(2)}`,
        subject:   m.subject,
        board:     canonicalBoard(m.board),
        tier:      m.tier,
        qualification: m.level,
        subjectKey: buildSubjectKey({ board: m.board, qualification: m.level, subject: m.subject, tier: m.tier }),
        paper:     String(m.paper),
        paperName: m.paperName,
        examDate:  m.date,
        include:   true,
      })))
      setRows(allRows)
      setNotFound(results.filter(r => !r.matches.length).map(r => r.subject))
      setLoadingRows(false)
    })
    return () => { cancelled = true }
  }, [subjects])

  function toggleRow(id) {
    setRows(r => r.map(x => x.id === id ? {...x, include: !x.include} : x))
  }

  function updateDate(id, val) {
    setRows(r => r.map(x => x.id === id ? {...x, examDate: val} : x))
  }

  const included = rows.filter(r => r.include)

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{maxWidth:640,maxHeight:'90vh',overflowY:'auto'}} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title" style={{display:'flex',alignItems:'center',gap:8}}>
            <Zap size={16} color="var(--accent-text)"/> Fill all exam dates
          </span>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close" style={{minWidth:44}}><X size={18}/></button>
        </div>

        <p style={{fontSize:'0.875rem',marginBottom:12}}>
          All 2027 exam dates for your subjects are shown below. Edit any date, untick rows to exclude, then confirm.
        </p>

        {notFound.length > 0 && (
          <div style={{padding:'8px 12px',background:'rgba(245,158,11,0.08)',border:'1px solid rgba(245,158,11,0.25)',borderRadius:'var(--radius-md)',fontSize:'0.8rem',marginBottom:12}}>
            No 2027 dates found for: <strong>{notFound.map(s=>s.name).join(', ')}</strong>. Add these manually after confirming.
          </div>
        )}

        {loadingRows ? (
          <div className="empty-state" style={{padding:'24px 0'}}>
            <p>Loading exam dates…</p>
          </div>
        ) : rows.length === 0 ? (
          <div className="empty-state" style={{padding:'24px 0'}}>
            <p>No 2027 dates found for any of your subjects. Try adding manually.</p>
          </div>
        ) : (
          <>
            <div style={{display:'flex',gap:8,marginBottom:10}}>
              <button className="btn btn-secondary btn-sm" onClick={() => setRows(r => r.map(x=>({...x,include:true})))}>Select all</button>
              <button className="btn btn-secondary btn-sm" onClick={() => setRows(r => r.map(x=>({...x,include:false})))}>Deselect all</button>
              <span style={{fontSize:'0.78rem',color:'var(--text-secondary)',marginLeft:'auto',alignSelf:'center'}}>
                {included.length} of {rows.length} selected
              </span>
            </div>

            <div style={{maxHeight:400,overflowY:'auto',borderRadius:'var(--radius-md)',border:'1px solid var(--border)',marginBottom:16}}>
              {rows.map((r, i) => (
                <div key={r.id} style={{display:'flex',alignItems:'center',gap:10,padding:'8px 12px',borderBottom:i<rows.length-1?'1px solid var(--border)':'none',background:r.include?'var(--bg-card)':'var(--bg-surface)',opacity:r.include?1:0.5}}>
                  <input type="checkbox" checked={r.include} onChange={() => toggleRow(r.id)}
                    style={{width:15,height:15,accentColor:'var(--accent)',flexShrink:0}}/>
                  <div style={{flex:1,overflow:'hidden'}}>
                    <div style={{fontWeight:600,fontSize:'0.85rem',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>
                      {r.subject} Paper {r.paper}
                      {r.paperName ? <span style={{fontWeight:400,color:'var(--text-secondary)',fontSize:'0.78rem'}}> — {r.paperName}</span> : null}
                    </div>
                    <div style={{fontSize:'0.72rem',color:'var(--text-secondary)',display:'flex',alignItems:'center',gap:5}}>
                      <span className="badge badge-accent" style={{fontSize:'0.64rem',padding:'1px 6px'}}>{r.qualification||'GCSE'}</span>
                      {boardLabel(r.board)}{r.tier&&r.tier!=='N/A'?` · ${r.tier}`:''}
                    </div>
                  </div>
                  <input
                    type="date"
                    className="input"
                    value={r.examDate}
                    onChange={e => updateDate(r.id, e.target.value)}
                    style={{width:140,fontSize:'0.82rem',padding:'3px 8px',flexShrink:0}}/>
                  <Edit2 size={13} style={{color:'var(--text-secondary)',flexShrink:0}}/>
                </div>
              ))}
            </div>
          </>
        )}

        <div style={{display:'flex',gap:10,justifyContent:'flex-end'}}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => onConfirm(included.map(r => ({
            id:        r.id.replace('fill-','') + Date.now(),
            subject:   r.subject,
            board:     r.board,
            tier:      r.tier,
            qualification: r.qualification,
            paper:     r.paper,
            paperName: r.paperName,
            examDate:  r.examDate,
          })))} disabled={!included.length}>
            <Check size={15}/> Add {included.length} exam date{included.length!==1?'s':''}
          </button>
        </div>
      </div>
    </div>
  )
}
