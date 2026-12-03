'use client'

import { useState, useEffect } from 'react'

interface Lesson {
  id: string
  title: string
  description: string
  video_url: string
  order_index: number
  is_active: number
  created_at: string
}

interface QuizQuestion {
  id: string
  question: string
  options: string
  correct_index: number
  explanation: string
  order_index: number
  created_at: string
}

interface AttemptSummary {
  viewer_name: string
  attempt_count: number
  best_score: number
  total: number
  passed: number
  last_at: string
}

interface LessonView {
  lesson_id: string
  viewer_name: string
  completed_at: string
}

type Tab = 'lessons' | 'quiz' | 'results'

const defaultLessonForm = { title: '', description: '', video_url: '', order_index: 0, is_active: true, category: '' }
const defaultQForm = { question: '', options: ['', '', '', ''], correct_index: 0, explanation: '', order_index: 0 }

function getYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&?/\s]{11})/)
  return m ? m[1] : null
}

function VideoPreview({ url }: { url: string }) {
  const ytId = getYouTubeId(url)
  if (!url) return null
  if (ytId) {
    return (
      <div className="relative w-full mt-2" style={{ paddingBottom: '56.25%' }}>
        <iframe
          className="absolute inset-0 w-full h-full rounded-xl"
          src={`https://www.youtube.com/embed/${ytId}?rel=0`}
          allowFullScreen
        />
      </div>
    )
  }
  return <p className="text-xs text-gray-400 mt-1">ลิงก์ไม่ใช่ YouTube — จะแสดงเป็นปุ่มเปิดลิงก์</p>
}

export default function LiveLessonsAdminPage() {
  const [tab, setTab] = useState<Tab>('lessons')
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [attempts, setAttempts] = useState<AttemptSummary[]>([])
  const [allViews, setAllViews] = useState<LessonView[]>([])
  const [registeredViewers, setRegisteredViewers] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  // lesson form
  const [lessonForm, setLessonForm] = useState(defaultLessonForm)
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null)
  const [showLessonForm, setShowLessonForm] = useState(false)
  const [savingLesson, setSavingLesson] = useState(false)

  // quiz form
  const [qForm, setQForm] = useState(defaultQForm)
  const [editingQ, setEditingQ] = useState<QuizQuestion | null>(null)
  const [showQForm, setShowQForm] = useState(false)
  const [savingQ, setSavingQ] = useState(false)

  const [filterName, setFilterName] = useState('')

  async function fetchAll() {
    setLoading(true)
    try {
      const [lRes, qRes, aRes, vRes, rRes] = await Promise.all([
        fetch('/api/lessons'),
        fetch('/api/quiz-questions'),
        fetch('/api/quiz-attempts'),
        fetch('/api/lesson-views'),
        fetch('/api/viewers'),
      ])
      setLessons(await lRes.json())
      setQuestions(await qRes.json())
      setAttempts(await aRes.json())
      setAllViews(await vRes.json())
      const rv: { name: string }[] = await rRes.json()
      setRegisteredViewers(rv.map((r) => r.name))
    } catch {
      /* ไม่ block UI ถ้า fetch ล้มเหลว */
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [])

  // ---- Lesson CRUD ----
  async function saveLesson() {
    setSavingLesson(true)
    const method = editingLesson ? 'PUT' : 'POST'
    const url = editingLesson ? `/api/lessons/${editingLesson.id}` : '/api/lessons'
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lessonForm) })
    await fetchAll()
    setShowLessonForm(false)
    setEditingLesson(null)
    setLessonForm(defaultLessonForm)
    setSavingLesson(false)
  }

  async function deleteLesson(id: string) {
    if (!confirm('ลบบทเรียนนี้?')) return
    await fetch(`/api/lessons/${id}`, { method: 'DELETE' })
    await fetchAll()
  }

  function openEditLesson(l: Lesson) {
    setEditingLesson(l)
    setLessonForm({ title: l.title, description: l.description, video_url: l.video_url, order_index: l.order_index, is_active: l.is_active === 1, category: (l as unknown as { category?: string }).category || '' })
    setShowLessonForm(true)
  }

  // ---- Quiz CRUD ----
  async function saveQuestion() {
    setSavingQ(true)
    const method = editingQ ? 'PUT' : 'POST'
    const url = editingQ ? `/api/quiz-questions/${editingQ.id}` : '/api/quiz-questions'
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...qForm, options: qForm.options.filter(Boolean) }) })
    await fetchAll()
    setShowQForm(false)
    setEditingQ(null)
    setQForm(defaultQForm)
    setSavingQ(false)
  }

  async function deleteQuestion(id: string) {
    if (!confirm('ลบคำถามนี้?')) return
    await fetch(`/api/quiz-questions/${id}`, { method: 'DELETE' })
    await fetchAll()
  }

  function openEditQ(q: QuizQuestion) {
    const opts: string[] = JSON.parse(q.options || '[]')
    while (opts.length < 4) opts.push('')
    setEditingQ(q)
    setQForm({ question: q.question, options: opts, correct_index: q.correct_index, explanation: q.explanation, order_index: q.order_index })
    setShowQForm(true)
  }

  const totalLessons = lessons.filter((l) => l.is_active).length

  // รวมทุกคนที่เคยกรอกชื่อ, ดูบทเรียน, หรือทำข้อสอบ
  const allViewerNames = Array.from(new Set([
    ...registeredViewers,
    ...allViews.map((v) => v.viewer_name),
    ...attempts.map((a) => a.viewer_name),
  ]))

  const viewerStats = allViewerNames.map((name) => {
    const watchedSet = new Set(allViews.filter((v) => v.viewer_name === name).map((v) => v.lesson_id))
    const attempt = attempts.find((a) => a.viewer_name === name) || null
    return { name, watchedCount: watchedSet.size, attempt }
  }).sort((a, b) => b.watchedCount - a.watchedCount || a.name.localeCompare(b.name, 'th'))

  const filteredViewerStats = filterName.trim()
    ? viewerStats.filter((s) => s.name.toLowerCase().includes(filterName.toLowerCase()))
    : viewerStats

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center">
        <p className="text-gray-400 text-sm">กำลังโหลด...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F5F6F8] pb-10">
      {/* Header */}
      <div className="bg-[#1E3A5F] px-4 pt-10 pb-5">
        <h1 className="text-white font-bold text-lg">จัดการบทเรียน + ข้อสอบ</h1>
        <p className="text-white/60 text-xs mt-0.5">Admin — ไลฟ์สด GAP TRADING</p>
        <div className="flex gap-1.5 mt-4">
          {(['lessons', 'quiz', 'results'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${tab === t ? 'bg-white text-[#1E3A5F]' : 'bg-white/15 text-white'}`}
            >
              {t === 'lessons' ? `📚 บทเรียน (${lessons.length})` : t === 'quiz' ? `📝 ข้อสอบ (${questions.length})` : `📊 ผลการเรียน`}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 mt-4">

        {/* ===== TAB: LESSONS ===== */}
        {tab === 'lessons' && (
          <div className="space-y-3">
            <button
              onClick={() => { setEditingLesson(null); setLessonForm(defaultLessonForm); setShowLessonForm(true) }}
              className="w-full py-3 rounded-xl bg-[#1E3A5F] text-white font-bold text-sm"
            >
              + เพิ่มบทเรียนใหม่
            </button>

            {showLessonForm && (
              <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
                <p className="font-bold text-[#374151] text-sm">{editingLesson ? 'แก้ไขบทเรียน' : 'เพิ่มบทเรียนใหม่'}</p>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">ชื่อบทเรียน *</label>
                  <input
                    value={lessonForm.title}
                    onChange={(e) => setLessonForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="เช่น บทที่ 1 — เทคนิคการไลฟ์สด"
                    className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">คำอธิบาย</label>
                  <textarea
                    value={lessonForm.description}
                    onChange={(e) => setLessonForm((p) => ({ ...p, description: e.target.value }))}
                    rows={3}
                    placeholder="สรุปสิ่งที่จะได้เรียนในบทนี้"
                    className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30 resize-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">หมวดหมู่</label>
                  <input
                    value={lessonForm.category}
                    onChange={(e) => setLessonForm((p) => ({ ...p, category: e.target.value }))}
                    placeholder="เช่น ปูพื้นฐานไลฟ์สด, เทคนิคขั้นสูง"
                    className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">URL คลิปวิดีโอ (YouTube / TikTok)</label>
                  <input
                    value={lessonForm.video_url}
                    onChange={(e) => setLessonForm((p) => ({ ...p, video_url: e.target.value }))}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
                  />
                  <VideoPreview url={lessonForm.video_url} />
                </div>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">ลำดับ</label>
                    <input
                      type="number"
                      value={lessonForm.order_index}
                      onChange={(e) => setLessonForm((p) => ({ ...p, order_index: Number(e.target.value) }))}
                      className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:outline-none"
                    />
                  </div>
                  <div className="flex-1 flex flex-col">
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">สถานะ</label>
                    <label className="flex items-center gap-2 mt-2">
                      <input
                        type="checkbox"
                        checked={lessonForm.is_active}
                        onChange={(e) => setLessonForm((p) => ({ ...p, is_active: e.target.checked }))}
                        className="w-5 h-5 accent-[#1E3A5F]"
                      />
                      <span className="text-sm text-[#374151]">เปิดใช้งาน</span>
                    </label>
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => { setShowLessonForm(false); setEditingLesson(null); setLessonForm(defaultLessonForm) }}
                    className="flex-1 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-gray-500"
                  >
                    ยกเลิก
                  </button>
                  <button
                    onClick={saveLesson}
                    disabled={savingLesson || !lessonForm.title.trim()}
                    className="flex-1 py-2.5 rounded-xl bg-[#1E3A5F] text-white font-bold text-sm disabled:opacity-40"
                  >
                    {savingLesson ? 'กำลังบันทึก...' : 'บันทึก'}
                  </button>
                </div>
              </div>
            )}

            {lessons.length === 0 && !showLessonForm && (
              <div className="text-center py-10 text-gray-400 text-sm">ยังไม่มีบทเรียน</div>
            )}
            {lessons.map((l) => (
              <div key={l.id} className="bg-white rounded-2xl p-4 shadow-sm flex items-start gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${l.is_active ? 'bg-[#1E3A5F] text-white' : 'bg-gray-200 text-gray-500'}`}>
                  {l.order_index}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-[#374151]">{l.title}</p>
                  {l.description && <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{l.description}</p>}
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${l.is_active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {l.is_active ? 'เปิด' : 'ปิด'}
                    </span>
                    {l.video_url && <span className="text-xs text-[#1E3A5F]">▶ มีวิดีโอ</span>}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <button onClick={() => openEditLesson(l)} className="text-xs text-[#1E3A5F] font-semibold px-2 py-1 rounded-lg bg-[#1E3A5F]/5">แก้ไข</button>
                  <button onClick={() => deleteLesson(l.id)} className="text-xs text-[#DC2626] font-semibold px-2 py-1 rounded-lg bg-red-50">ลบ</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ===== TAB: QUIZ ===== */}
        {tab === 'quiz' && (
          <div className="space-y-3">
            <button
              onClick={() => { setEditingQ(null); setQForm(defaultQForm); setShowQForm(true) }}
              className="w-full py-3 rounded-xl bg-[#1E3A5F] text-white font-bold text-sm"
            >
              + เพิ่มคำถามใหม่
            </button>

            {showQForm && (
              <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
                <p className="font-bold text-[#374151] text-sm">{editingQ ? 'แก้ไขคำถาม' : 'เพิ่มคำถามใหม่'}</p>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">คำถาม *</label>
                  <textarea
                    value={qForm.question}
                    onChange={(e) => setQForm((p) => ({ ...p, question: e.target.value }))}
                    rows={3}
                    placeholder="กรอกคำถาม"
                    className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30 resize-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">ตัวเลือก (ใส่อย่างน้อย 2 ข้อ)</label>
                  <div className="space-y-2">
                    {qForm.options.map((opt, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <button
                          onClick={() => setQForm((p) => ({ ...p, correct_index: i }))}
                          className={`w-7 h-7 rounded-full text-xs font-bold flex-shrink-0 transition-all ${qForm.correct_index === i ? 'bg-[#16A34A] text-white' : 'bg-gray-100 text-gray-500'}`}
                          title="เลือกเป็นเฉลย"
                        >
                          {String.fromCharCode(65 + i)}
                        </button>
                        <input
                          value={opt}
                          onChange={(e) => setQForm((p) => { const o = [...p.options]; o[i] = e.target.value; return { ...p, options: o } })}
                          placeholder={`ตัวเลือก ${String.fromCharCode(65 + i)}`}
                          className="flex-1 border border-[#E2E8F0] rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
                        />
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400 mt-1">กดตัวอักษรสีเขียว = เฉลยที่ถูกต้อง</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">คำอธิบายเฉลย (ไม่บังคับ)</label>
                  <textarea
                    value={qForm.explanation}
                    onChange={(e) => setQForm((p) => ({ ...p, explanation: e.target.value }))}
                    rows={2}
                    placeholder="อธิบายว่าทำไมคำตอบนี้ถึงถูก"
                    className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:outline-none resize-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">ลำดับ</label>
                  <input
                    type="number"
                    value={qForm.order_index}
                    onChange={(e) => setQForm((p) => ({ ...p, order_index: Number(e.target.value) }))}
                    className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:outline-none"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => { setShowQForm(false); setEditingQ(null); setQForm(defaultQForm) }}
                    className="flex-1 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-gray-500"
                  >
                    ยกเลิก
                  </button>
                  <button
                    onClick={saveQuestion}
                    disabled={savingQ || !qForm.question.trim() || qForm.options.filter(Boolean).length < 2}
                    className="flex-1 py-2.5 rounded-xl bg-[#1E3A5F] text-white font-bold text-sm disabled:opacity-40"
                  >
                    {savingQ ? 'กำลังบันทึก...' : 'บันทึก'}
                  </button>
                </div>
              </div>
            )}

            {questions.length === 0 && !showQForm && (
              <div className="text-center py-10 text-gray-400 text-sm">ยังไม่มีคำถาม</div>
            )}
            {questions.map((q, i) => {
              const opts: string[] = JSON.parse(q.options || '[]')
              return (
                <div key={q.id} className="bg-white rounded-2xl p-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-[#1E3A5F]/10 text-[#1E3A5F] text-xs font-bold flex items-center justify-center flex-shrink-0">{q.order_index || i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#374151] leading-snug">{q.question}</p>
                      <div className="mt-2 space-y-1">
                        {opts.map((opt, j) => (
                          <p key={j} className={`text-xs ${j === q.correct_index ? 'text-[#16A34A] font-bold' : 'text-gray-400'}`}>
                            {String.fromCharCode(65 + j)}. {opt} {j === q.correct_index && '✓'}
                          </p>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <button onClick={() => openEditQ(q)} className="text-xs text-[#1E3A5F] font-semibold px-2 py-1 rounded-lg bg-[#1E3A5F]/5">แก้ไข</button>
                      <button onClick={() => deleteQuestion(q.id)} className="text-xs text-[#DC2626] font-semibold px-2 py-1 rounded-lg bg-red-50">ลบ</button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* ===== TAB: RESULTS ===== */}
        {tab === 'results' && (
          <div className="space-y-3">
            <input
              type="text"
              value={filterName}
              onChange={(e) => setFilterName(e.target.value)}
              placeholder="ค้นหาชื่อพนักงาน..."
              className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
            />

            {/* Summary stats */}
            <div className="grid grid-cols-4 gap-2">
              <div className="bg-white rounded-2xl p-3 text-center shadow-sm">
                <p className="text-xl font-bold text-[#1E3A5F]">{allViewerNames.length}</p>
                <p className="text-xs text-gray-400">ผู้เรียน</p>
              </div>
              <div className="bg-white rounded-2xl p-3 text-center shadow-sm">
                <p className="text-xl font-bold text-[#1E3A5F]">{totalLessons}</p>
                <p className="text-xs text-gray-400">บทเรียน</p>
              </div>
              <div className="bg-white rounded-2xl p-3 text-center shadow-sm">
                <p className="text-xl font-bold text-[#374151]">{viewerStats.filter((s) => totalLessons > 0 && s.watchedCount >= totalLessons).length}</p>
                <p className="text-xs text-gray-400">ดูครบ</p>
              </div>
              <div className="bg-white rounded-2xl p-3 text-center shadow-sm">
                <p className="text-xl font-bold text-[#16A34A]">{attempts.filter((a) => a.passed).length}</p>
                <p className="text-xs text-gray-400">สอบผ่าน</p>
              </div>
            </div>

            {filteredViewerStats.length === 0 && (
              <div className="text-center py-10 text-gray-400 text-sm">ยังไม่มีผู้เรียน</div>
            )}
            {filteredViewerStats.map((s, idx) => {
              const lessonPct = totalLessons > 0 ? Math.round((s.watchedCount / totalLessons) * 100) : 0
              const quizPct = s.attempt && s.attempt.total > 0
                ? Math.round((s.attempt.best_score / s.attempt.total) * 100)
                : 0
              const lessonDone = totalLessons > 0 && s.watchedCount >= totalLessons
              return (
                <div key={s.name} className="bg-white rounded-2xl p-4 shadow-sm">
                  {/* Header row */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-[#1E3A5F]/10 text-[#1E3A5F] text-xs font-bold flex items-center justify-center flex-shrink-0">{idx + 1}</span>
                      <p className="font-bold text-[#374151] text-sm">{s.name}</p>
                    </div>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                      s.attempt?.passed ? 'bg-green-50 text-green-700'
                      : s.attempt ? 'bg-red-50 text-red-700'
                      : lessonDone ? 'bg-blue-50 text-blue-700'
                      : 'bg-gray-100 text-gray-500'
                    }`}>
                      {s.attempt?.passed ? '✅ สอบผ่าน'
                        : s.attempt ? '❌ สอบไม่ผ่าน'
                        : lessonDone ? '📝 รอสอบ'
                        : '⏳ กำลังเรียน'}
                    </span>
                  </div>

                  {/* Lesson progress */}
                  <div className="mb-2">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-500 font-medium">บทเรียน</span>
                      <span className={`font-bold ${lessonDone ? 'text-[#16A34A]' : 'text-[#1E3A5F]'}`}>{s.watchedCount}/{totalLessons} บท ({lessonPct}%)</span>
                    </div>
                    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${lessonPct}%`, backgroundColor: lessonDone ? '#16A34A' : '#1E3A5F' }}
                      />
                    </div>
                  </div>

                  {/* Quiz results (if attempted) */}
                  {s.attempt ? (
                    <div className="mt-3 pt-3 border-t border-[#E2E8F0]">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-500 font-medium">ข้อสอบ (ทำ {s.attempt.attempt_count} ครั้ง)</span>
                        <span className={`font-bold ${quizPct >= 70 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>{s.attempt.best_score}/{s.attempt.total} ({quizPct}%)</span>
                      </div>
                      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${quizPct}%`, backgroundColor: quizPct >= 70 ? '#16A34A' : '#DC2626' }}
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 mt-2">{lessonDone ? 'ยังไม่ได้ทำข้อสอบ' : 'ยังไม่ครบทุกบทเรียน'}</p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
