// src/pages/Leaderboard.jsx
import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  getLeaderboard, getGlobalLeaderboard,
  updateUserProfile, checkAndAwardBadge,
} from '../utils/firestore'
import ProfileIcon from '../components/ProfileIcon'
import toast from 'react-hot-toast'
import { Trophy, Users, Globe, Lock, Crown } from 'lucide-react'
import EmptyState from '../components/illustrations/EmptyState'
import './AccountPages.css'
import { usePageMeta } from '../utils/pageMeta'
import './Touch.css'

const PERIODS = [
  { key: 'week',    label: 'This week' },
  { key: 'month',   label: 'This month' },
  { key: 'allTime', label: 'All time' },
]
const XP_FIELD = { week: 'xpThisWeek', month: 'xpThisMonth', allTime: 'xp' }

function Avatar({ icon, name, avatarUrl }) {
  const [imgError, setImgError] = useState(false)
  const letter = (name || 'A')[0].toUpperCase()
  if (avatarUrl && !imgError) {
    return <div className="ap-avatar ap-avatar--md"><img src={avatarUrl} alt="" onError={() => setImgError(true)} /></div>
  }
  return (
    <div className="ap-avatar ap-avatar--md">
      {icon ? <ProfileIcon id={icon} size={22} /> : letter}
    </div>
  )
}

function RankBadge({ rank }) {
  const cls = rank === 0 ? 'ap-rank ap-rank--1' : rank === 1 ? 'ap-rank ap-rank--2' : rank === 2 ? 'ap-rank ap-rank--3' : 'ap-rank'
  return <span className={cls}>{rank + 1}</span>
}

function BoardRow({ entry, rank, isMe, xp }) {
  const name = entry.hideNameFromLeaderboard ? 'Anonymous' : (entry.displayName || 'Anonymous')
  return (
    <div className={`ap-person-row${isMe ? ' ap-row--me' : ''}`}>
      <RankBadge rank={rank} />
      <Avatar icon={entry.profileIcon} name={name} avatarUrl={entry.hideNameFromLeaderboard ? '' : entry.avatarUrl} />
      <div className="ap-person-main">
        <div className="ap-person-name" style={{ fontWeight: isMe ? 800 : 700 }}>
          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span> {isMe && <span style={{ fontSize: '0.7rem', color: 'var(--accent-text)', fontWeight: 700, flexShrink: 0 }}>(you)</span>}
        </div>
        <div className="ap-person-meta">{entry.streak || 0} day streak</div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--accent-text)' }}>
          {(xp || 0).toLocaleString()}
        </div>
        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>XP</div>
      </div>
    </div>
  )
}

export default function Leaderboard() {
  const { user, profile, refreshProfile } = useAuth()
  usePageMeta({ title: 'Leaderboard | RevisionFlow' })
  const [tab,          setTab]          = useState('friends')
  const [period,       setPeriod]       = useState('allTime')
  const [friendsBoard, setFriendsBoard] = useState([])
  // Global board is a separate Firestore query per period (not just a re-sort), so it's cached
  // per period key to avoid re-fetching every time someone flips back and forth.
  const [globalCache,  setGlobalCache]  = useState({})
  const [loadingF,     setLoadingF]     = useState(true)
  const [loadingG,     setLoadingG]     = useState(false)
  const [errorF,       setErrorF]       = useState(false)
  const [errorG,       setErrorG]       = useState(false)
  const [attempt,      setAttempt]      = useState(0)

  // Guard: profile.friends may be a number (from increment()) not an array
  const friendUids = Array.isArray(profile?.friends) ? profile.friends : []

  useEffect(() => {
    if (!user || !profile) return
    setLoadingF(true)
    setErrorF(false)
    // Fetched once — getLeaderboard returns xp/xpThisWeek/xpThisMonth together, so switching
    // the period tab below just re-sorts this same data instead of re-fetching.
    getLeaderboard(friendUids, user.uid)
      .then(d => { setFriendsBoard(d || []); setLoadingF(false) })
      .catch(() => { setErrorF(true); setLoadingF(false) })
  }, [user, profile, attempt])

  useEffect(() => {
    if (tab !== 'global' || globalCache[period]) return
    setLoadingG(true)
    setErrorG(false)
    getGlobalLeaderboard(100, period)
      .then(d => {
        setGlobalCache(c => ({ ...c, [period]: d || [] }))
        setLoadingG(false)
        // Check top_three badge (all-time board only — that's the one meant to matter for this)
        if (period === 'allTime') {
          const rank = (d || []).findIndex(u => u.uid === user?.uid)
          if (rank >= 0 && rank < 3) checkAndAwardBadge(user.uid, 'top_three').catch(() => {})
        }
      })
      .catch(() => { setErrorG(true); setLoadingG(false) })
  }, [tab, period, attempt])

  async function toggleHideName() {
    const newVal = !(profile?.hideNameFromLeaderboard)
    await updateUserProfile(user.uid, { hideNameFromLeaderboard: newVal })
    await refreshProfile()
    setGlobalCache({}) // force reload of every period
    toast.success(newVal ? 'You now appear as "Anonymous" on the global board' : 'Your name is visible again')
  }

  const xpField  = XP_FIELD[period]
  const board    = tab === 'friends'
    ? [...friendsBoard].sort((a, b) => (b[xpField] || 0) - (a[xpField] || 0))
    : (globalCache[period] || [])
  const loading      = tab === 'friends' ? loadingF : loadingG
  const loadFailed   = tab === 'friends' ? errorF : errorG
  const myRank        = board.findIndex(u => u.uid === user?.uid)
  const myEntry       = board[myRank]
  const topBoard      = board.slice(0, 100)
  const isHidden      = profile?.hideNameFromLeaderboard
  const myRankColour  = myRank === 0 ? 'var(--gold)' : myRank === 1 ? 'var(--text-secondary)' : myRank === 2 ? 'var(--warning)' : 'var(--text-primary)'
  const periodLabel   = PERIODS.find(p => p.key === period)?.label.toLowerCase() || 'all time'

  return (
    <div className="fade-in ap-page ap-page--md touch-44">
      <div className="ap-page-head">
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={22} color="var(--warning)" /> Leaderboard
          </h2>
          <p className="ap-page-sub">Compete with friends and the RevisionFlow community</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={toggleHideName} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {isHidden ? <Globe size={14} /> : <Lock size={14} />}
          {isHidden ? 'Show my name' : 'Hide my name'}
        </button>
      </div>

      {/* Your rank card */}
      {myRank >= 0 && myEntry && (
        <div className="card accent-card" style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: myRankColour, minWidth: 44, textAlign: 'center' }}>
            #{myRank + 1}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700 }}>Your rank on the {tab === 'friends' ? 'friends' : 'global'} board</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {(myEntry[xpField] || 0).toLocaleString()} XP {periodLabel !== 'all time' ? `(${periodLabel})` : ''} · {myEntry.streak || 0} day streak
            </div>
          </div>
          {myRank === 0 && <Crown size={22} color="var(--gold)" />}
        </div>
      )}

      {/* Scope: Friends / Global */}
      <div className="tabs" style={{ marginBottom: 10 }}>
        <button className={'tab' + (tab === 'friends' ? ' active' : '')} onClick={() => setTab('friends')}>
          <Users size={14} /> Friends
        </button>
        <button className={'tab' + (tab === 'global' ? ' active' : '')} onClick={() => setTab('global')}>
          <Globe size={14} /> Global
        </button>
      </div>

      {/* Period: This week / This month / All time — secondary to the scope tabs above */}
      <div className="tabs" style={{ marginBottom: 16, padding: 3, background: 'transparent', border: 'none' }}>
        {PERIODS.map(p => (
          <button
            key={p.key}
            className={'tab' + (period === p.key ? ' active' : '')}
            onClick={() => setPeriod(p.key)}
            style={{ padding: '6px 14px', fontSize: '0.78rem' }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Board */}
      {loading ? (
        <div className="card" style={{ padding: '4px 16px' }}>
          <div className="ap-person-list">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="ap-person-row">
                <div className="skeleton-pulse" style={{ width: 30, height: 30, borderRadius: '50%' }} />
                <div className="skeleton-pulse" style={{ width: 44, height: 44, borderRadius: '50%' }} />
                <div style={{ flex: 1 }}>
                  <div className="skeleton-pulse" style={{ width: '40%', height: 14, borderRadius: 4, marginBottom: 6 }} />
                  <div className="skeleton-pulse" style={{ width: '25%', height: 11, borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : loadFailed && topBoard.length === 0 ? (
        <EmptyState
          art="notFound"
          title="Could not load the board"
          body="Check your connection and try again."
          action={<button className="btn btn-primary btn-sm" onClick={() => setAttempt(a => a + 1)}>Try again</button>}
        />
      ) : topBoard.length === 0 ? (
        <EmptyState
          art={tab === 'friends' ? 'friends' : 'leaderboard'}
          title={tab === 'friends'
            ? (period === 'allTime' ? 'No friends yet' : `No friend XP logged ${periodLabel} yet`)
            : (period === 'allTime' ? 'No one is on the global board yet' : `No one has earned XP ${periodLabel} yet`)}
          body={tab === 'friends'
            ? (period === 'allTime' ? 'Add friends to see them here.' : 'XP shows up here when you or your friends study.')
            : 'Earn XP by revising and you will appear here.'}
          action={tab === 'friends' && period === 'allTime'
            ? <Link to="/friends" className="btn btn-primary btn-sm">Find friends</Link>
            : <Link to="/study" className="btn btn-primary btn-sm">Start revising</Link>}
        />
      ) : (
        <div className="card" style={{ padding: '4px 16px' }}>
          <div className="ap-person-list">
            {topBoard.map((entry, idx) => (
              <BoardRow
                key={entry.uid}
                entry={entry}
                rank={idx}
                isMe={entry.uid === user?.uid}
                xp={entry[xpField]}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
