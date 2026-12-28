// src/pages/Mistakes.jsx
import React, { useState, useEffect, useMemo, useRef } from 'react'
import { useDialogKeys } from '../hooks/useShortcuts'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { addMistake, getMistakes, getPaperAttempts, resolveMistake } from '../utils/firestore'
import { subjectIdentityForName, filterToCurrentSubjectInstance } from '../utils/subjectKey'
import { summariseMistakes } from '../utils/mistakeStats'
import { lostMarks } from '../utils/paperQuestions'
import { paperTitle } from '../utils/paperLabel'
import { doc, deleteDoc } from 'firebase/firestore'
import { db } from '../firebase'
import toast from 'react-hot-toast'
import MathSymbolToolbar from '../components/MathSymbolToolbar'
import AutoFormatTextarea from '../components/AutoFormatTextarea'
import { Plus, X, CheckCircle2, Trash2 } from 'lucide-react'
import EmptyState from '../components/illustrations/EmptyState'
import SubjectTile from '../components/illustrations/SubjectTile'

// Only used where the underlying reason is actually distinguishable by the student logging
// it -- these are the categories section 17 of the brief asks for, kept optional since
// forcing a category on every quick log would add friction for no real benefit.
const MISTAKE_CATEGORIES = [
  'Knowledge gap', 'Application', 'Calculation', 'Interpretation', 'Command word',
  'Careless error', 'Exam technique', 'Misunderstanding', 'Incomplete answer',
]

const emptyForm = { subject:'', topic:'', description:'', source:'', priority:'medium', category:'', marksLost:'', paperAttemptId:'', questionNumber:'', correctiveAction:'' }
const newMistakeId = () => 'mk_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export default function Mistakes() {
  const { user, profile } = useAuth()
  const [allMistakes, setAllMistakes] = useState([])
  const [paperAttempts, setPaperAttempts] = useState([])
  const [filter, setFilter] = useState({ subject:'', resolved:false })
  const [showAdd, setShowAdd] = useState(false)
  const [selected, setSelected] = useState([])
  const [form, setForm] = useState(emptyForm)
  const descriptionRef = useRef(null)
  // One id per open form: a double click or a retry saves the SAME mistake, never a second one.
  const mistakeIdRef = useRef(null)
  const [saving, setSaving] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()

  function openAdd(prefill = {}) {
    mistakeIdRef.current = newMistakeId()
    setForm({ ...emptyForm, ...prefill })
    setShowAdd(true)
  }

  const subjects = profile?.subjects?.map(s=>s.name)||[]

  // getMistakes(uid) takes no subject filter -- it never did, despite this page previously
  // passing one -- so fetch once and filter client-side below alongside the resolved filter,
  // which is what actually needs to happen for the subject buttons above the list to work.
  useEffect(() => {
    if (!user) return
    getMistakes(user.uid).then(setAllMistakes)
    getPaperAttempts(user.uid).then(setPaperAttempts)
  }, [user])

  // Arriving from a paper's question breakdown (/mistakes?attempt=ID&q=NUM): open the form with
  // the paper, question, marks lost and topic already filled in.
  useEffect(() => {
    const attemptId = searchParams.get('attempt')
    if (!attemptId || !paperAttempts.length) return
    const attempt = paperAttempts.find(a => a.id === attemptId)
    if (attempt) {
      const q = (attempt.questionMarks || []).find(x => String(x.num) === searchParams.get('q'))
      openAdd({
        subject: attempt.subject, paperAttemptId: attempt.id,
        ...(q ? { questionNumber: String(q.num), marksLost: String(lostMarks(q)), topic: q.topic || '' } : {}),
      })
    }
    setSearchParams({}, { replace: true })
  }, [paperAttempts, searchParams]) // eslint-disable-line react-hooks/exhaustive-deps

  // Paper attempts for whichever subject is selected in the add-mistake form, newest first --
  // lets a mistake link to a specific real attempt instead of a free-text guess at which one.
  const paperOptionsForSubject = useMemo(() => {
    if (!form.subject) return []
    return paperAttempts
      .filter(a => a.subject === form.subject)
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
  }, [paperAttempts, form.subject])

  useDialogKeys(() => setShowAdd(false), {
    enabled: showAdd, enterSaves: true,
    onSave: () => (saving || !form.subject || !form.description ? false : handleAdd()),
  })

  async function handleAdd() {
    if (!form.subject||!form.description||saving) return
    const linked = paperOptionsForSubject.find(a => a.id === form.paperAttemptId)
    // board/qualification/tier/subjectKey come from the student's OWN current entry for this
    // subject (profile.subjects), not invented — identityForName returns null for a subject
    // that's since been removed from the profile, in which case the mistake is saved with
    // just its plain subject name, same as before this field existed.
    const identity = subjectIdentityForName(form.subject, profile)
    const payload = {
      subject: form.subject,
      topic: form.topic,
      description: form.description,
      source: form.source,
      priority: form.priority,
      ...(identity || {}),
    }
    if (form.category) payload.category = form.category
    if (form.questionNumber.trim()) payload.questionNumber = form.questionNumber.trim()
    if (form.correctiveAction.trim()) payload.correctiveAction = form.correctiveAction.trim()
    if (form.marksLost !== '' && !Number.isNaN(Number(form.marksLost))) payload.marksLost = Number(form.marksLost)
    if (linked) {
      payload.paperAttemptId = linked.id
      // Denormalised so the mistake list can show where this came from without a join --
      // same pattern firestore.js already uses for friend requests (fromName/fromAvatarUrl).
      payload.paperLabel = `${linked.board||''} ${linked.subject} ${paperTitle(linked)}`.replace(/\s+/g,' ').trim()
    }
    setSaving(true)
    try {
      await addMistake(user.uid, payload, { id: mistakeIdRef.current })
      await getMistakes(user.uid).then(setAllMistakes)
      setForm(emptyForm)
      setShowAdd(false)
      toast.success('Mistake logged')
    } catch (err) {
      toast.error('Could not save the mistake: ' + (err?.message || 'unknown error'))
    } finally {
      setSaving(false)
    }
  }

  async function handleResolve(id) {
    const res = await resolveMistake(user.uid, id)
    setAllMistakes(ms=>ms.map(m=>m.id===id?{...m,resolved:true}:m))
    toast(res?.alreadyResolved ? 'Already resolved' : 'Resolved')
  }

  async function handleDelete(id) {
    await deleteDoc(doc(db,'users',user.uid,'mistakes',id))
    setAllMistakes(ms=>ms.filter(m=>m.id!==id))
  }

  async function handleBulkDelete() {
    await Promise.all(selected.map(id=>deleteDoc(doc(db,'users',user.uid,'mistakes',id))))
    setAllMistakes(ms=>ms.filter(m=>!selected.includes(m.id)))
    setSelected([])
    toast.success(`Deleted ${selected.length} mistake${selected.length!==1?'s':''}`)
  }

  function toggleSelect(id) { setSelected(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]) }

  const mistakes = filterToCurrentSubjectInstance(allMistakes, profile)
  const legacyCount = allMistakes.length - mistakes.length
  const visible = mistakes.filter(m =>
    (filter.resolved ? true : !m.resolved) &&
    (!filter.subject || m.subject === filter.subject)
  )
  const stats = summariseMistakes(mistakes)
  const linkedAttempt = paperOptionsForSubject.find(a => a.id === form.paperAttemptId)
  const lostQuestions = (linkedAttempt?.questionMarks || []).filter(q => lostMarks(q) > 0)
  const pCol = p=>p==='high'?'var(--danger)':p==='medium'?'var(--warning)':'var(--info)'

  return (
    <div className="fade-in">
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:24,flexWrap:'wrap',gap:12}}>
        <div><h2>Mistake Log</h2><p>Track errors to avoid repeating them</p></div>
        <div style={{display:'flex',gap:8}}>
          {selected.length>0&&<button className="btn btn-danger btn-sm" onClick={handleBulkDelete}><Trash2 size={14}/> Delete {selected.length}</button>}
          <button className="btn btn-primary btn-sm" onClick={()=>openAdd()}><Plus size={14}/> Log mistake</button>
        </div>
      </div>

      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:16,alignItems:'center'}}>
        <button className={`btn btn-sm ${!filter.subject?'btn-primary':'btn-secondary'}`} onClick={()=>setFilter(f=>({...f,subject:''}))}>All</button>
        {subjects.map(s=><button key={s} className={`btn btn-sm ${filter.subject===s?'btn-primary':'btn-secondary'}`} onClick={()=>setFilter(f=>({...f,subject:s}))}>{s}</button>)}
        <label style={{display:'flex',alignItems:'center',gap:6,fontSize:'0.875rem',cursor:'pointer',marginLeft:'auto'}}>
          <input type="checkbox" checked={filter.resolved} onChange={e=>setFilter(f=>({...f,resolved:e.target.checked}))} style={{accentColor:'var(--accent)'}}/>
          Show resolved
        </label>
      </div>

      <div className="grid-3 stat-trio" style={{marginBottom:16}}>
        {[{l:'Total',v:mistakes.length,c:'var(--accent-light)'},{l:'Unresolved',v:mistakes.filter(m=>!m.resolved).length,c:'var(--danger)'},{l:'Resolved',v:mistakes.filter(m=>m.resolved).length,c:'var(--success)'}].map(s=>(
          <div key={s.l} className="card stat-card">
            <div style={{fontSize:'0.72rem',color:'var(--text-muted)',fontWeight:600,textTransform:'uppercase'}}>{s.l}</div>
            <div style={{fontSize:'2rem',fontWeight:800,color:s.c}}>{s.v}</div>
          </div>
        ))}
      </div>

      {legacyCount > 0 && (
        <p style={{fontSize:'0.78rem',color:'var(--text-muted)',marginBottom:16}}>
          {legacyCount} older mistake{legacyCount===1?'':'s'} from before board tracking {legacyCount===1?'isn\'t':'aren\'t'} shown here.
        </p>
      )}

      {stats.total>0&&(
        <div className="card" style={{marginBottom:16}}>
          <div style={{fontWeight:700,marginBottom:10}}>
            Patterns{stats.openMarksLost>0?` - ${stats.openMarksLost} mark${stats.openMarksLost===1?'':'s'} still to win back`:''}
          </div>
          <div className="grid-3" style={{gap:16}}>
            <div>
              <div className="label">Costing you most</div>
              {stats.byTopic.length===0
                ? <p style={{fontSize:'0.8rem',color:'var(--text-muted)'}}>No open mistakes.</p>
                : stats.byTopic.map(t=>(
                  <div key={t.subject+t.topic} style={{fontSize:'0.82rem',marginBottom:4}}>
                    {t.subject}: {t.topic} <span style={{color:'var(--text-muted)'}}>- {t.openCount} open{t.openMarksLost>0?`, ${t.openMarksLost} mark${t.openMarksLost===1?'':'s'}`:''}</span>
                  </div>
                ))}
            </div>
            <div>
              <div className="label">Why it happens</div>
              {stats.byCategory.map(c=>(
                <div key={c.category} style={{fontSize:'0.82rem',marginBottom:4}}>{c.category} <span style={{color:'var(--text-muted)'}}>- {c.count}</span></div>
              ))}
            </div>
            <div>
              <div className="label">Open by priority</div>
              {['high','medium','low'].map(p=>(
                <div key={p} style={{fontSize:'0.82rem',marginBottom:4,color:pCol(p)}}>{p.charAt(0).toUpperCase()+p.slice(1)}: <span style={{color:'var(--text-primary)'}}>{stats.byPriority[p]}</span></div>
              ))}
            </div>
          </div>
        </div>
      )}

      {visible.length===0 ? (
        <EmptyState art="emptyMistakes" title="No mistakes logged" body="Log a slip-up to turn it into targeted revision — spot it, understand it, fix it." action={<button className="btn btn-primary" onClick={()=>openAdd()}>Log first mistake</button>} />
      ) : (
        <div style={{display:'flex',flexDirection:'column',gap:8}}>
          {visible.map(m=>(
            <div key={m.id} className="card" style={{opacity:m.resolved?0.6:1,borderLeft:`3px solid ${pCol(m.priority)}`}}>
              <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:10}}>
                <div style={{display:'flex',gap:8,alignItems:'flex-start',flex:1}}>
                  <input type="checkbox" checked={selected.includes(m.id)} onChange={()=>toggleSelect(m.id)}
                    style={{width:15,height:15,accentColor:'var(--accent)',marginTop:3,flexShrink:0}}/>
                  <div style={{flex:1}}>
                    <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:5,flexWrap:'wrap'}}>
                      <SubjectTile subject={m.subject} size={28} />
                      <span style={{fontWeight:600,fontSize:'0.875rem'}}>{m.subject}</span>
                      {m.topic&&<span className="badge badge-grey">{m.topic}</span>}
                      {m.category&&<span className="badge badge-grey">{m.category}</span>}
                      <span className={`badge badge-${m.priority==='high'?'red':m.priority==='medium'?'amber':'blue'}`}>{m.priority}</span>
                      {typeof m.marksLost==='number'&&m.marksLost>0&&<span className="badge badge-red">-{m.marksLost} mark{m.marksLost!==1?'s':''}</span>}
                      {m.questionNumber&&<span className="badge badge-grey">Q{m.questionNumber}</span>}
                      {m.resolved&&<span className="badge badge-green">Resolved</span>}
                    </div>
                    <p style={{fontSize:'0.875rem',color:'var(--text-primary)',lineHeight:1.6,marginBottom:(m.source||m.paperLabel)?4:0}}>{m.description}</p>
                    {m.paperLabel&&<p style={{fontSize:'0.75rem',color:'var(--text-muted)'}}>From: {m.paperLabel}</p>}
                    {m.correctiveAction&&<p style={{fontSize:'0.8rem',color:'var(--text-secondary)',marginTop:2}}>Next time: {m.correctiveAction}</p>}
                    {m.source&&<p style={{fontSize:'0.75rem',color:'var(--text-muted)'}}>Source: {m.source}</p>}
                  </div>
                </div>
                <div style={{display:'flex',gap:6,flexShrink:0}}>
                  {!m.resolved&&<button className="btn btn-secondary btn-sm" onClick={()=>handleResolve(m.id)}><CheckCircle2 size={13}/> Resolve</button>}
                  <button className="btn btn-ghost btn-icon btn-sm" style={{color:'var(--danger)'}} onClick={()=>handleDelete(m.id)}><Trash2 size={13}/></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd&&(
        <div className="modal-overlay" onClick={()=>setShowAdd(false)}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Log a mistake</span><button className="btn btn-ghost btn-icon" onClick={()=>setShowAdd(false)}><X size={18}/></button></div>
            <div style={{display:'flex',flexDirection:'column',gap:12}}>
              <div className="grid-2" style={{gap:10}}>
                <div><label className="label">Subject</label>
                  <select className="select" value={form.subject} onChange={e=>setForm(f=>({...f,subject:e.target.value,paperAttemptId:'',questionNumber:''}))} required>
                    <option value="">Select…</option>{subjects.map(s=><option key={s} value={s}>{s}</option>)}
                  </select></div>
                <div><label className="label">Topic</label><input className="input" placeholder="e.g. Integration" value={form.topic} onChange={e=>setForm(f=>({...f,topic:e.target.value}))}/></div>
              </div>
              <div><label className="label">What went wrong?</label><AutoFormatTextarea ref={descriptionRef} className="textarea" value={form.description} onValueChange={v=>setForm(f=>({...f,description:v}))} placeholder="Describe the mistake and correct approach…" required/>
                <MathSymbolToolbar fieldRef={descriptionRef} value={form.description} onChange={val=>setForm(f=>({...f,description:val}))} />
              </div>
              <div className="grid-2" style={{gap:10}}>
                <div><label className="label">Category (optional)</label>
                  <select className="select" value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                    <option value="">Not categorised</option>{MISTAKE_CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
                  </select></div>
                <div><label className="label">Marks lost (optional)</label><input className="input" type="number" min="0" placeholder="e.g. 3" value={form.marksLost} onChange={e=>setForm(f=>({...f,marksLost:e.target.value}))}/></div>
              </div>
              {paperOptionsForSubject.length>0 && (
                <div><label className="label">Link to a past paper attempt (optional)</label>
                  <select className="select" value={form.paperAttemptId} onChange={e=>setForm(f=>({...f,paperAttemptId:e.target.value,questionNumber:''}))}>
                    <option value="">None</option>
                    {paperOptionsForSubject.map(a=>(
                      <option key={a.id} value={a.id}>{a.board} {paperTitle(a)} — {a.percentage}%</option>
                    ))}
                  </select>
                </div>
              )}
              {linkedAttempt && (
                <div>
                  <label className="label">Question (optional)</label>
                  {lostQuestions.length>0 ? (
                    <select className="select" value={form.questionNumber} onChange={e=>{
                      const q = lostQuestions.find(x=>String(x.num)===e.target.value)
                      setForm(f=>({...f,questionNumber:e.target.value,
                        ...(q ? { marksLost:String(lostMarks(q)), topic:f.topic||q.topic||'' } : {})}))
                    }}>
                      <option value="">Not specified</option>
                      {lostQuestions.map(q=><option key={q.num} value={String(q.num)}>Q{q.num} - lost {lostMarks(q)} of {q.marks} mark{q.marks===1?'':'s'}{q.topic?` (${q.topic})`:''}</option>)}
                    </select>
                  ) : (
                    <input className="input" placeholder="e.g. 5b" value={form.questionNumber} onChange={e=>setForm(f=>({...f,questionNumber:e.target.value}))}/>
                  )}
                </div>
              )}
              <div className="grid-2" style={{gap:10}}>
                <div><label className="label">Source {form.paperAttemptId?'(extra notes, optional)':''}</label><input className="input" placeholder={form.paperAttemptId?'e.g. Question 5':'e.g. AQA 2023 P2 Q5, flashcard review…'} value={form.source} onChange={e=>setForm(f=>({...f,source:e.target.value}))}/></div>
                <div><label className="label">Priority</label>
                  <select className="select" value={form.priority} onChange={e=>setForm(f=>({...f,priority:e.target.value}))}>
                    {['high','medium','low'].map(p=><option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
                  </select></div>
              </div>
              <div><label className="label">What will you do differently? (optional)</label>
                <textarea className="textarea" rows={2} placeholder="e.g. Re-read the command word before answering" value={form.correctiveAction} onChange={e=>setForm(f=>({...f,correctiveAction:e.target.value}))}/>
              </div>
              <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
                <button className="btn btn-secondary" onClick={()=>setShowAdd(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleAdd} disabled={!form.subject||!form.description||saving}>{saving?'Saving...':'Log mistake'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
