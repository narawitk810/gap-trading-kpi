'use client'

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'

interface Lesson {
  id: string
  title: string
  description: string
  video_url: string
  order_index: number
  is_active: number
  extra_links: string
  category: string
}
interface QuizQuestion {
  id: string
  question: string
  options: string
  correct_index: number
  explanation: string
  order_index: number
}
interface QuizDetail {
  question: string
  options: string[]
  selected: number
  correct: number
  isCorrect: boolean
  explanation: string
}
interface YTPlayerInstance {
  getCurrentTime(): number
  getDuration(): number
  seekTo(s: number, allowSeekAhead: boolean): void
  destroy(): void
}

type Screen = 'name' | 'lessons' | 'lesson-view' | 'quiz' | 'result'

function getYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&?/\s]{11})/)
  return m ? m[1] : null
}
function getTikTokId(url: string): string | null {
  const m = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/)
  return m ? m[1] : null
}

/* ------------------------------------------------------------------ */
/* YouTubeWatchGuard                                                   */
/* Tracks real watched seconds, prevents skip, unlocks at 90%        */
/* ------------------------------------------------------------------ */
function YouTubeWatchGuard({ ytId, onUnlock }: { ytId: string; onUnlock: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YTPlayerInstance | null>(null)
  const maxWatchedRef = useRef(0)
  const durationRef = useRef(0)
  const unlockedRef = useRef(false)
  const tickRef = useRef<ReturnType<typeof setInterval>>()
  const [progress, setProgress] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  const tryUnlock = useCallback(() => {
    if (unlockedRef.current) return
    unlockedRef.current = true
    setProgress(100)
    onUnlock()
  }, [onUnlock])

  const initPlayer = useCallback(() => {
    const win = window as any
    if (!containerRef.current || !win.YT?.Player) return
    playerRef.current = new win.YT.Player(containerRef.current, {
      videoId: ytId,
      playerVars: { rel: 0, modestbranding: 1, fs: 1 },
      events: {
        onReady: (e: any) => { durationRef.current = e.target.getDuration() },
        onStateChange: (e: any) => {
          const S = win.YT.PlayerState
          if (e.data === S.PLAYING) {
            setIsPlaying(true)
            clearInterval(tickRef.current)
            tickRef.current = setInterval(() => {
              const p = playerRef.current
              if (!p) return
              const dur = p.getDuration()
              if (dur > 0) durationRef.current = dur
              const cur = p.getCurrentTime()
              // Anti-skip: jumped > 3s ahead of furthest point → snap back
              if (cur > maxWatchedRef.current + 3) {
                p.seekTo(maxWatchedRef.current, true)
                return
              }
              if (cur > maxWatchedRef.current) maxWatchedRef.current = cur
              const pct = durationRef.current > 0
                ? Math.min(100, Math.round((maxWatchedRef.current / durationRef.current) * 100))
                : 0
              setProgress(pct)
              if (pct >= 100) tryUnlock()
            }, 500)
          } else {
            clearInterval(tickRef.current)
            setIsPlaying(false)
            if (e.data === S.ENDED) tryUnlock()
          }
        },
      },
    })
  }, [ytId, tryUnlock])

  useEffect(() => {
    maxWatchedRef.current = 0
    unlockedRef.current = false
    durationRef.current = 0
    setProgress(0)
    setIsPlaying(false)
    clearInterval(tickRef.current)
    playerRef.current?.destroy()
    playerRef.current = null

    const win = window as any
    if (win.YT?.Player) {
      initPlayer()
    } else {
      if (!document.getElementById('yt-iframe-api')) {
        const tag = document.createElement('script')
        tag.id = 'yt-iframe-api'
        tag.src = 'https://www.youtube.com/iframe_api'
        document.head.appendChild(tag)
      }
      win.onYouTubeIframeAPIReady = initPlayer
    }
    return () => {
      clearInterval(tickRef.current)
      playerRef.current?.destroy()
      playerRef.current = null
    }
  }, [ytId, initPlayer])

  const barColor = progress >= 100 ? '#16A34A' : progress >= 50 ? '#1E3A5F' : '#374151'

  return (
    <div className="space-y-3">
      <div className="relative w-full rounded-xl overflow-hidden bg-black" style={{ paddingBottom: '56.25%' }}>
        <div ref={containerRef} className="absolute inset-0 w-full h-full" />
      </div>
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-semibold text-[#374151]">ความคืบหน้าการดู</span>
          <span className="text-sm font-bold" style={{ color: barColor }}>{progress}%</span>
        </div>
        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progress}%`, backgroundColor: barColor }} />
        </div>
        <p className="text-xs text-gray-400 mt-2">
          {progress < 100
            ? '⚠️ ต้องดูให้ครบ 100% — ห้ามกด Seek กระโดดข้าม'
            : '✅ ดูครบแล้ว! กำลังบันทึก...'}
        </p>
        {isPlaying && progress < 90 && <p className="text-xs text-[#1E3A5F] mt-1 font-medium">▶ กำลังดูอยู่...</p>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* TimerWatchGuard (non-YouTube: 90s countdown)                       */
/* ------------------------------------------------------------------ */
function TimerWatchGuard({ url, onUnlock }: { url: string; onUnlock: () => void }) {
  const WAIT = 90
  const [remaining, setRemaining] = useState(WAIT)
  const [started, setStarted] = useState(false)
  const unlockedRef = useRef(false)
  const ttId = getTikTokId(url)

  useEffect(() => {
    if (!started) return
    const t = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(t)
          if (!unlockedRef.current) { unlockedRef.current = true; onUnlock() }
          return 0
        }
        return r - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [started, onUnlock])

  return (
    <div className="space-y-3">
      {ttId ? (
        <div className="relative w-full rounded-xl overflow-hidden" style={{ paddingBottom: '100%', maxHeight: 480 }}>
          <iframe className="absolute inset-0 w-full h-full" src={`https://www.tiktok.com/embed/v2/${ttId}`} allow="encrypted-media" allowFullScreen onLoad={() => setStarted(true)} />
        </div>
      ) : (
        <a href={url} target="_blank" rel="noopener noreferrer" onClick={() => setStarted(true)}
          className="flex items-center justify-center gap-2 w-full py-4 rounded-xl bg-[#1E3A5F] text-white font-semibold text-sm">
          ▶ เปิดดูคลิปวิดีโอ
        </a>
      )}
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        {!started
          ? <p className="text-xs text-gray-400 text-center">เปิดวิดีโอก่อนแล้วระบบจะเริ่มนับเวลา</p>
          : remaining > 0
            ? (
              <>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-semibold text-[#374151]">เวลาบนหน้านี้</span>
                  <span className="text-sm font-bold text-[#1E3A5F]">รออีก {remaining} วิ</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#1E3A5F] rounded-full transition-all" style={{ width: `${((WAIT - remaining) / WAIT) * 100}%` }} />
                </div>
                <p className="text-xs text-gray-400 mt-2">⚠️ อยู่บนหน้านี้จนครบ 90 วินาที</p>
              </>
            )
            : <p className="text-xs text-[#16A34A] font-semibold text-center">✅ ครบเวลาแล้ว! กดบันทึกได้เลย</p>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* localStorage name persistence (24h)                                */
/* ------------------------------------------------------------------ */
const LS_KEY = 'live_lessons_viewer'
const TTL_MS = 24 * 60 * 60 * 1000

function getSavedName(): string {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return ''
    const { name, savedAt } = JSON.parse(raw)
    if (Date.now() - savedAt > TTL_MS) { localStorage.removeItem(LS_KEY); return '' }
    return name || ''
  } catch { return '' }
}
function saveName(name: string) {
  try { localStorage.setItem(LS_KEY, JSON.stringify({ name, savedAt: Date.now() })) } catch { /* */ }
}

/* ------------------------------------------------------------------ */
/* Main Page                                                           */
/* ------------------------------------------------------------------ */
export default function LiveLessonsPage() {
  const [screen, setScreen] = useState<Screen>('name')
  const [nameInput, setNameInput] = useState('')
  const [viewerName, setViewerName] = useState('')
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [watchedIds, setWatchedIds] = useState<Set<string>>(new Set<string>())
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null)
  const [marking, setMarking] = useState(false)
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [quizAnswers, setQuizAnswers] = useState<number[]>([])
  const [quizStep, setQuizStep] = useState(0)
  const [quizResult, setQuizResult] = useState<{ score: number; total: number; passed: boolean; details: QuizDetail[] } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [myAttempts, setMyAttempts] = useState<{ score: number; total: number; passed: number; completed_at: string }[]>([])
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const saved = getSavedName()
    if (saved) {
      setViewerName(saved); loadData(saved); setScreen('lessons')
      fetch('/api/viewers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: saved }) })
    } else nameRef.current?.focus()
  }, [])

  useEffect(() => { if (screen === 'name') nameRef.current?.focus() }, [screen])

  async function loadData(name: string) {
    const [lRes, vRes, aRes] = await Promise.all([
      fetch('/api/lessons'),
      fetch(`/api/lesson-views?viewer_name=${encodeURIComponent(name)}`),
      fetch(`/api/quiz-attempts?viewer_name=${encodeURIComponent(name)}`),
    ])
    const allLessons: Lesson[] = await lRes.json()
    const watched: string[] = await vRes.json()
    setLessons(allLessons.filter((l) => l.is_active === 1))
    setWatchedIds(new Set<string>(watched))
    setMyAttempts(await aRes.json())
  }

  async function loadQuestions() {
    const res = await fetch('/api/quiz-questions')
    const qs: QuizQuestion[] = await res.json()
    setQuestions(qs); setQuizAnswers(new Array(qs.length).fill(-1)); setQuizStep(0)
  }

  function handleNameSubmit() {
    const name = nameInput.trim()
    if (!name) return
    setViewerName(name); saveName(name); loadData(name); setScreen('lessons')
    fetch('/api/viewers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) })
  }

  async function markWatched(lesson: Lesson) {
    setMarking(true)
    await fetch('/api/lesson-views', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lesson_id: lesson.id, viewer_name: viewerName }) })
    setWatchedIds((prev) => new Set<string>([...Array.from(prev), lesson.id]))
    setMarking(false)
  }

  async function startQuiz() { await loadQuestions(); setQuizResult(null); setScreen('quiz') }

  async function submitQuiz() {
    setSubmitting(true)
    const res = await fetch('/api/quiz-attempts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ viewer_name: viewerName, answers: quizAnswers }) })
    const data = await res.json()
    setQuizResult(data)
    setMyAttempts((prev) => [{ score: data.score, total: data.total, passed: data.passed ? 1 : 0, completed_at: new Date().toISOString() }, ...prev])
    setScreen('result'); setSubmitting(false)
  }

  const activeLessons = lessons
  const watchedCount = activeLessons.filter((l) => watchedIds.has(l.id)).length
  const allWatched = activeLessons.length > 0 && watchedCount === activeLessons.length
  const bestAttempt = myAttempts.length > 0 ? myAttempts.reduce((a, b) => (a.score >= b.score ? a : b)) : null

  /* ---- Name ---- */
  if (screen === 'name') return (
    <div className="min-h-screen bg-[#F5F6F8] flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm p-6">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">📚</div>
          <h1 className="text-xl font-bold text-[#1E3A5F]">บทเรียนออนไลน์</h1>
          <p className="text-sm text-gray-500 mt-1">แผนกไลฟ์สด — GAP TRADING</p>
        </div>
        <label className="block text-sm font-semibold text-[#374151] mb-1.5">
          ชื่อเล่นของคุณ <span className="text-xs font-normal text-gray-400">(กรอกเหมือนเดิมทุกครั้ง พิมพ์เล็ก/ใหญ่ มีผล)</span>
        </label>
        <input ref={nameRef} type="text" value={nameInput} onChange={(e) => setNameInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleNameSubmit()} placeholder="กรอกชื่อเล่น"
          className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30 mb-4" />
        <button onClick={handleNameSubmit} disabled={!nameInput.trim()} className="w-full py-3 rounded-xl bg-[#1E3A5F] text-white font-bold text-sm disabled:opacity-40">เข้าสู่บทเรียน →</button>
        <div className="text-center mt-4">
          <Link href="/live-lessons/admin" className="text-xs text-gray-400 underline underline-offset-2">สำหรับ Admin — จัดการบทเรียน/ข้อสอบ</Link>
        </div>
      </div>
    </div>
  )

  /* ---- Lessons list ---- */
  if (screen === 'lessons') return (
    <div className="min-h-screen bg-[#F5F6F8] pb-10">
      <div className="bg-[#1E3A5F] px-4 pt-10 pb-6">
        <button onClick={() => { try { localStorage.removeItem(LS_KEY) } catch { /* */ } setScreen('name') }} className="text-white/60 text-xs mb-3">← เปลี่ยนชื่อ</button>
        <h1 className="text-white text-xl font-bold">บทเรียนออนไลน์</h1>
        <p className="text-white/70 text-sm mt-0.5">สวัสดี {viewerName} 👋</p>
        <div className="mt-4 bg-white/10 rounded-xl p-3">
          <div className="flex justify-between text-xs text-white/80 mb-1.5">
            <span>ความคืบหน้า</span><span>{watchedCount}/{activeLessons.length} บทเรียน</span>
          </div>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div className="h-full bg-[#16A34A] rounded-full transition-all" style={{ width: activeLessons.length > 0 ? `${(watchedCount / activeLessons.length) * 100}%` : '0%' }} />
          </div>
          {bestAttempt && (
            <div className="mt-2 text-xs text-white/80">
              ผลข้อสอบล่าสุด: {bestAttempt.score}/{bestAttempt.total} คะแนน
              <span className={`ml-1.5 font-bold ${bestAttempt.passed ? 'text-green-300' : 'text-red-300'}`}>{bestAttempt.passed ? '✅ ผ่าน' : '❌ ไม่ผ่าน'}</span>
            </div>
          )}
        </div>
      </div>
      <div className="px-4 mt-4 space-y-1">
        {activeLessons.length === 0 && <div className="text-center py-12 text-gray-400 text-sm">ยังไม่มีบทเรียน</div>}
        {(() => {
          // จัดกลุ่มตาม category
          const cats: string[] = []
          const grouped: Record<string, Lesson[]> = {}
          activeLessons.forEach((l) => {
            const cat = l.category?.trim() || 'ทั่วไป'
            if (!grouped[cat]) { grouped[cat] = []; cats.push(cat) }
            grouped[cat].push(l)
          })
          let globalIdx = 0
          return cats.map((cat) => {
            const catLessons = grouped[cat]
            const catWatched = catLessons.filter((l) => watchedIds.has(l.id)).length
            const catDone = catWatched === catLessons.length
            return (
              <div key={cat} className="mb-4">
                {/* Category header */}
                <div className="flex items-center justify-between mb-2 mt-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[#1E3A5F] font-bold text-sm">📂 {cat}</span>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${catDone ? 'bg-green-50 text-green-700' : 'bg-[#1E3A5F]/8 text-[#1E3A5F]'}`}>
                    {catWatched}/{catLessons.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {catLessons.map((lesson) => {
                    const watched = watchedIds.has(lesson.id)
                    const idx = globalIdx++
                    return (
                      <button key={lesson.id} onClick={() => { setSelectedLesson(lesson); setScreen('lesson-view') }}
                        className="w-full text-left bg-white rounded-2xl p-4 shadow-sm flex items-start gap-3">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${watched ? 'bg-[#16A34A] text-white' : 'bg-[#1E3A5F]/10 text-[#1E3A5F]'}`}>{watched ? '✓' : idx + 1}</div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-[#374151] text-sm leading-snug">{lesson.title}</p>
                          {lesson.description && <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{lesson.description}</p>}
                          <p className={`text-xs mt-1 font-medium ${watched ? 'text-[#16A34A]' : 'text-gray-400'}`}>{watched ? '✅ ดูแล้ว' : '⏳ ยังไม่ได้ดู'}</p>
                        </div>
                        <svg className="w-4 h-4 text-gray-300 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })
        })()}
        {activeLessons.length > 0 && (
          <div className={`rounded-2xl p-4 ${allWatched ? 'bg-[#1E3A5F]' : 'bg-gray-100'}`}>
            <p className={`text-sm font-semibold mb-1 ${allWatched ? 'text-white' : 'text-gray-400'}`}>📝 ข้อสอบ</p>
            {!allWatched && <p className="text-xs text-gray-400">ดูให้ครบทุกบทเรียนก่อน ({watchedCount}/{activeLessons.length})</p>}
            {allWatched && (
              <>
                <p className="text-xs text-white/70 mb-3">ดูบทเรียนครบแล้ว! พร้อมทำข้อสอบ</p>
                <button onClick={startQuiz} className="w-full py-2.5 rounded-xl bg-white text-[#1E3A5F] font-bold text-sm">เข้าทำข้อสอบ →</button>
                {myAttempts.length > 0 && <p className="text-xs text-white/60 text-center mt-2">ทำแล้ว {myAttempts.length} ครั้ง</p>}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )

  /* ---- Lesson view ---- */
  if (screen === 'lesson-view' && selectedLesson) {
    const alreadyWatched = watchedIds.has(selectedLesson.id)
    const ytId = getYouTubeId(selectedLesson.video_url)
    const hasVideo = !!selectedLesson.video_url

    return (
      <div className="min-h-screen bg-[#F5F6F8] pb-10">
        <div className="bg-[#1E3A5F] px-4 pt-10 pb-5 flex items-center gap-3">
          <button onClick={() => setScreen('lessons')} className="text-white/80 text-sm flex-shrink-0">← กลับ</button>
          <h1 className="text-white font-bold text-base flex-1 leading-snug">{selectedLesson.title}</h1>
        </div>
        <div className="px-4 mt-5 space-y-4">
          {!hasVideo && <div className="bg-gray-100 rounded-xl py-10 text-center text-gray-400 text-sm">ยังไม่มีวิดีโอในบทเรียนนี้</div>}

          {/* Already watched → show freely */}
          {hasVideo && alreadyWatched && (
            ytId
              ? <div className="relative w-full rounded-xl overflow-hidden" style={{ paddingBottom: '56.25%' }}>
                  <iframe className="absolute inset-0 w-full h-full" src={`https://www.youtube.com/embed/${ytId}?rel=0`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                </div>
              : <a href={selectedLesson.video_url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full py-4 rounded-xl bg-[#1E3A5F] text-white font-semibold text-sm">▶ เปิดดูคลิปวิดีโอ</a>
          )}

          {/* Not yet watched → watch guard (auto-marks on complete) */}
          {hasVideo && !alreadyWatched && ytId && (
            <YouTubeWatchGuard ytId={ytId} onUnlock={() => markWatched(selectedLesson)} />
          )}
          {hasVideo && !alreadyWatched && !ytId && (
            <TimerWatchGuard url={selectedLesson.video_url} onUnlock={() => markWatched(selectedLesson)} />
          )}

          {selectedLesson.description && (
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <p className="text-sm font-semibold text-[#374151] mb-1">รายละเอียด</p>
              <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{selectedLesson.description}</p>
            </div>
          )}

          {(() => {
            const links: { label: string; url: string }[] = JSON.parse(selectedLesson.extra_links || '[]')
            if (!links.length) return null
            return (
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <p className="text-sm font-semibold text-[#374151] mb-3">🔗 ลิงก์ที่เกี่ยวข้อง</p>
                <div className="space-y-2">
                  {links.map((lk, i) => (
                    <a key={i} href={lk.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center justify-between w-full px-4 py-3 rounded-xl bg-[#1E3A5F]/5 border border-[#1E3A5F]/10 text-sm font-medium text-[#1E3A5F]">
                      <span>{lk.label || lk.url}</span>
                      <svg className="w-4 h-4 flex-shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                    </a>
                  ))}
                </div>
              </div>
            )
          })()}

          {alreadyWatched
            ? <div className="bg-[#F0FDF4] border border-[#16A34A]/30 rounded-2xl p-4 text-center">
                <p className="text-[#16A34A] font-bold text-sm">✅ คุณดูบทเรียนนี้แล้ว</p>
              </div>
            : marking
              ? <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 text-center">
                  <p className="text-[#1E3A5F] text-sm font-semibold">⏳ กำลังบันทึก...</p>
                </div>
              : !hasVideo
                ? <button onClick={() => markWatched(selectedLesson)}
                    className="w-full py-3.5 rounded-2xl font-bold text-sm shadow-sm bg-[#16A34A] text-white">
                    ✅ บันทึกว่าดูแล้ว
                  </button>
                : null}
        </div>
      </div>
    )
  }

  /* ---- Quiz ---- */
  if (screen === 'quiz') {
    if (questions.length === 0) return (
      <div className="min-h-screen bg-[#F5F6F8] flex flex-col items-center justify-center px-4">
        <div className="bg-white rounded-2xl p-6 text-center max-w-sm w-full shadow-sm">
          <p className="text-gray-500 text-sm">ยังไม่มีคำถามในข้อสอบ</p>
          <button onClick={() => setScreen('lessons')} className="mt-4 text-[#1E3A5F] text-sm font-semibold">← กลับ</button>
        </div>
      </div>
    )
    const q = questions[quizStep]
    const opts: string[] = JSON.parse(q.options || '[]')
    const answered = quizAnswers[quizStep] !== -1
    const isLast = quizStep === questions.length - 1
    const allAnswered = quizAnswers.every((a) => a !== -1)
    return (
      <div className="min-h-screen bg-[#F5F6F8] pb-10">
        <div className="bg-[#1E3A5F] px-4 pt-10 pb-5">
          <button onClick={() => setScreen('lessons')} className="text-white/60 text-xs mb-3">← กลับ</button>
          <div className="flex items-center justify-between">
            <h1 className="text-white font-bold text-base">ข้อสอบ</h1>
            <span className="text-white/70 text-sm">{quizStep + 1}/{questions.length}</span>
          </div>
          <div className="mt-3 h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div className="h-full bg-white rounded-full transition-all" style={{ width: `${((quizStep + 1) / questions.length) * 100}%` }} />
          </div>
        </div>
        <div className="px-4 mt-5">
          <div className="bg-white rounded-2xl p-5 shadow-sm mb-4">
            <p className="text-xs text-[#1E3A5F] font-semibold mb-2">ข้อที่ {quizStep + 1}</p>
            <p className="text-[#374151] font-semibold text-base leading-snug">{q.question}</p>
          </div>
          <div className="space-y-2.5">
            {opts.map((opt, i) => {
              const selected = quizAnswers[quizStep] === i
              return (
                <button key={i} onClick={() => setQuizAnswers((prev) => { const a = [...prev]; a[quizStep] = i; return a })}
                  className={`w-full text-left p-4 rounded-2xl border-2 text-sm font-medium transition-all ${selected ? 'border-[#1E3A5F] bg-[#1E3A5F]/5 text-[#1E3A5F]' : 'border-[#E2E8F0] bg-white text-[#374151]'}`}>
                  <span className={`inline-flex w-6 h-6 rounded-full items-center justify-center text-xs font-bold mr-2 ${selected ? 'bg-[#1E3A5F] text-white' : 'bg-gray-100 text-gray-500'}`}>{String.fromCharCode(65 + i)}</span>
                  {opt}
                </button>
              )
            })}
          </div>
          <div className="flex gap-2 mt-5">
            {quizStep > 0 && <button onClick={() => setQuizStep((s) => s - 1)} className="flex-1 py-3 rounded-xl border border-[#E2E8F0] bg-white text-[#374151] font-semibold text-sm">← ก่อนหน้า</button>}
            {!isLast && <button onClick={() => setQuizStep((s) => s + 1)} disabled={!answered} className="flex-1 py-3 rounded-xl bg-[#1E3A5F] text-white font-bold text-sm disabled:opacity-40">ถัดไป →</button>}
            {isLast && <button onClick={submitQuiz} disabled={!allAnswered || submitting} className="flex-1 py-3 rounded-xl bg-[#16A34A] text-white font-bold text-sm disabled:opacity-40">{submitting ? 'กำลังส่ง...' : '📤 ส่งคำตอบ'}</button>}
          </div>
          <div className="flex justify-center gap-1.5 mt-4 flex-wrap">
            {questions.map((_, i) => (
              <button key={i} onClick={() => setQuizStep(i)} className={`w-7 h-7 rounded-full text-xs font-semibold transition-all ${i === quizStep ? 'bg-[#1E3A5F] text-white' : quizAnswers[i] !== -1 ? 'bg-[#16A34A] text-white' : 'bg-gray-200 text-gray-500'}`}>{i + 1}</button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  /* ---- Result ---- */
  if (screen === 'result' && quizResult) {
    const { score, total, passed, details } = quizResult
    const pct = total > 0 ? Math.round((score / total) * 100) : 0
    return (
      <div className="min-h-screen bg-[#F5F6F8] pb-10">
        <div className={`px-4 pt-10 pb-6 ${passed ? 'bg-[#16A34A]' : 'bg-[#DC2626]'}`}>
          <h1 className="text-white text-xl font-bold text-center">{passed ? '🎉 ผ่านแล้ว!' : '📖 ลองใหม่อีกครั้ง'}</h1>
          <div className="text-center mt-3">
            <span className="text-5xl font-bold text-white">{score}</span>
            <span className="text-white/70 text-lg">/{total}</span>
          </div>
          <p className="text-center text-white/80 text-sm mt-1">{pct}% — เกณฑ์ผ่าน 70%</p>
        </div>
        <div className="px-4 mt-4 space-y-3">
          {details.map((d, i) => (
            <div key={i} className={`bg-white rounded-2xl p-4 shadow-sm border-l-4 ${d.isCorrect ? 'border-[#16A34A]' : 'border-[#DC2626]'}`}>
              <p className="text-xs font-semibold text-gray-400 mb-1">ข้อที่ {i + 1} {d.isCorrect ? '✅' : '❌'}</p>
              <p className="text-sm font-semibold text-[#374151] mb-2">{d.question}</p>
              <div className="space-y-1">
                {d.options.map((opt, j) => {
                  let cls = 'text-gray-500'
                  if (d.correct === j) cls = 'text-[#16A34A] font-bold'
                  else if (d.selected === j && d.correct !== j) cls = 'text-[#DC2626] line-through'
                  return <p key={j} className={`text-xs ${cls}`}>{String.fromCharCode(65 + j)}. {opt}{d.correct === j ? ' ← เฉลย' : ''}</p>
                })}
              </div>
              {d.explanation && <p className="text-xs text-[#1E3A5F] mt-2 bg-blue-50 rounded-lg px-3 py-2">{d.explanation}</p>}
            </div>
          ))}
          <button onClick={() => setScreen('lessons')} className="w-full py-3 rounded-xl bg-[#1E3A5F] text-white font-bold text-sm">← กลับหน้าบทเรียน</button>
          {!passed && <button onClick={startQuiz} className="w-full py-3 rounded-xl border-2 border-[#1E3A5F] text-[#1E3A5F] font-bold text-sm">ทำข้อสอบใหม่อีกครั้ง</button>}
        </div>
      </div>
    )
  }

  return null
}
