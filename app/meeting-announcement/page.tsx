'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

type PageState = 'form' | 'confirm' | 'submitting' | 'done'

const DEPARTMENTS = ['ไลฟ์สด', 'การตลาด', 'สต๊อค&จัดซื้อ', 'Creative', 'บุคคล', 'กีฬา', 'ผู้จัดการ']

interface MeetingRow {
  id: string
  announced_by: string
  title: string
  meeting_date: string
  meeting_time: string
  location: string
  note: string
  late_fine: number
  targets: string
  created_at: string
}

function formatDate(iso: string) {
  const thaiMonths = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
  const [y, m, d] = iso.split('-')
  return `${Number(d)} ${thaiMonths[Number(m)]} ${Number(y) + 543}`
}

function formatCreatedAt(iso: string) {
  return new Date(iso).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export default function MeetingAnnouncementPage() {
  const [pageState, setPageState] = useState<PageState>('form')
  const [announcedBy, setAnnouncedBy] = useState('')
  const [title, setTitle] = useState('')
  const [meetingDate, setMeetingDate] = useState('')
  const [meetingTime, setMeetingTime] = useState('')
  const [location, setLocation] = useState('')
  const [note, setNote] = useState('')
  const [lateFine, setLateFine] = useState(false)
  const [targets, setTargets] = useState<string[]>([])
  const [allDepts, setAllDepts] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState('')
  const [hasDraft, setHasDraft] = useState(false)
  const [draftSaved, setDraftSaved] = useState(false)
  const [history, setHistory] = useState<MeetingRow[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)

  const DRAFT_KEY = 'meeting_announcement_draft'

  function saveDraft() {
    const draft = { announcedBy, title, meetingDate, meetingTime, location, note, lateFine, targets, allDepts }
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    setHasDraft(true)
    setDraftSaved(true)
    setTimeout(() => setDraftSaved(false), 2000)
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (!raw) return
      const d = JSON.parse(raw)
      if (d.announcedBy) setAnnouncedBy(d.announcedBy)
      if (d.title) setTitle(d.title)
      if (d.meetingDate) setMeetingDate(d.meetingDate)
      if (d.meetingTime) setMeetingTime(d.meetingTime)
      if (d.location) setLocation(d.location)
      if (d.note) setNote(d.note)
      setLateFine(!!d.lateFine)
      if (d.targets) setTargets(d.targets)
      if (d.allDepts) setAllDepts(d.allDepts)
    } catch { /* ignore */ }
  }

  function clearDraft() {
    localStorage.removeItem(DRAFT_KEY)
    setHasDraft(false)
  }

  async function loadHistory() {
    setHistoryLoading(true)
    try {
      const res = await fetch('/api/meeting-announcement?list=1')
      if (res.ok) setHistory(await res.json())
    } finally {
      setHistoryLoading(false)
    }
  }

  useEffect(() => {
    loadHistory()
    // ตรวจว่ามีฉบับร่างค้างไว้ไหม
    const raw = localStorage.getItem(DRAFT_KEY)
    if (raw) setHasDraft(true)
  }, [])

  function toggleDept(dept: string) {
    setTargets((prev) =>
      prev.includes(dept) ? prev.filter((d) => d !== dept) : [...prev, dept]
    )
  }

  function toggleAllDepts(checked: boolean) {
    setAllDepts(checked)
    if (checked) setTargets([])
  }

  function validate() {
    const e: Record<string, string> = {}
    if (!announcedBy.trim()) e.announcedBy = 'กรุณาระบุชื่อ'
    if (!title.trim()) e.title = 'กรุณาระบุหัวข้อ'
    if (!meetingDate) e.meetingDate = 'กรุณาระบุวันที่'
    if (!meetingTime) e.meetingTime = 'กรุณาระบุเวลา'
    if (!allDepts && targets.length === 0) e.targets = 'กรุณาเลือกแผนกอย่างน้อย 1 แผนก'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit() {
    setPageState('submitting')
    setSubmitError('')
    try {
      const res = await fetch('/api/meeting-announcement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          announced_by: announcedBy,
          title,
          meeting_date: meetingDate,
          meeting_time: meetingTime,
          location,
          note,
          late_fine: lateFine,
          targets: allDepts ? ['ทุกแผนก'] : targets,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'เกิดข้อผิดพลาด')
      clearDraft()
      setPageState('done')
      loadHistory()
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด กรุณาลองใหม่')
      setPageState('confirm')
    }
  }

  function resetForm() {
    clearDraft()
    setPageState('form')
    setAnnouncedBy('')
    setTitle('')
    setMeetingDate('')
    setMeetingTime('')
    setLocation('')
    setNote('')
    setLateFine(false)
    setTargets([])
    setAllDepts(false)
    setErrors({})
    setSubmitError('')
  }

  const resolvedTargets = allDepts ? ['ทุกแผนก'] : targets

  return (
    <div className="min-h-screen bg-[#F5F6F8] pb-10">
      <div className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center gap-3 sticky top-0 z-10">
        <Link href="/" className="text-[#1E3A5F] text-sm font-medium">← กลับ</Link>
        <h1 className="text-base font-bold text-[#1E3A5F]">📢 เรียกประชุม</h1>
      </div>

      <div className="max-w-md mx-auto px-4 pt-5 space-y-5">

        {/* Form card */}
        {pageState === 'done' ? (
          <div className="bg-white rounded-3xl shadow-sm p-6 text-center space-y-3">
            <div className="text-5xl">✅</div>
            <p className="text-base font-bold text-[#16A34A]">ส่งประกาศเรียบร้อย</p>
            <p className="text-sm text-gray-500">ระบบแจ้ง LINE กลุ่มที่เลือกทั้งหมดแล้ว</p>
            <button onClick={resetForm} className="mt-2 w-full py-3 rounded-xl bg-[#1E3A5F] text-white font-semibold text-sm">
              ประกาศอีกครั้ง
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-3xl shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#374151] uppercase tracking-wide">ประกาศใหม่</p>
              {pageState === 'form' && (
                <button onClick={saveDraft}
                  className="text-xs px-3 py-1.5 rounded-lg border border-[#1E3A5F]/30 text-[#1E3A5F] font-semibold">
                  {draftSaved ? '✓ บันทึกแล้ว' : '📝 บันทึกฉบับร่าง'}
                </button>
              )}
            </div>

            {hasDraft && pageState === 'form' && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-blue-700">มีฉบับร่างที่บันทึกไว้</p>
                  <p className="text-xs text-blue-500 mt-0.5">กดโหลดเพื่อดึงข้อมูลกลับมา</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => { loadDraft(); setHasDraft(false) }}
                    className="text-xs px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">โหลด</button>
                  <button onClick={clearDraft}
                    className="text-xs px-3 py-1.5 rounded-lg border border-blue-200 text-blue-500">ลบ</button>
                </div>
              </div>
            )}

            {pageState === 'confirm' && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1 text-sm text-amber-800">
                <p className="font-bold mb-1">ยืนยันข้อมูลก่อนส่ง</p>
                <p>ผู้เรียกประชุม: <span className="font-semibold">{announcedBy}</span></p>
                <p>หัวข้อ: <span className="font-semibold">{title}</span></p>
                <p>วันที่: {formatDate(meetingDate)}  เวลา: {meetingTime} น.</p>
                {location && <p>สถานที่: {location}</p>}
                <p>แผนก: <span className="font-semibold">{resolvedTargets.join(', ')}</span></p>
                {lateFine && <p>⚠️ มาสายปรับ 50 บาท</p>}
                {note && <p>หมายเหตุ: {note}</p>}
              </div>
            )}

            {pageState !== 'submitting' && pageState !== 'confirm' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">ชื่อผู้เรียกประชุม <span className="text-red-500">*</span></label>
                  <input type="text" value={announcedBy} onChange={(e) => setAnnouncedBy(e.target.value)}
                    placeholder="เช่น น้องเจน (HR)"
                    className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30" />
                  {errors.announcedBy && <p className="text-xs text-red-500 mt-1">{errors.announcedBy}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">หัวข้อ / เรื่องประชุม <span className="text-red-500">*</span></label>
                  <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                    placeholder="เช่น ประชุมประจำเดือน / ซ้อม Fire Drill"
                    className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30" />
                  {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">วันที่ <span className="text-red-500">*</span></label>
                    <input type="date" value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)}
                      className="w-full border border-[#E2E8F0] rounded-xl px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30" />
                    {errors.meetingDate && <p className="text-xs text-red-500 mt-1">{errors.meetingDate}</p>}
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">เวลา <span className="text-red-500">*</span></label>
                    <input type="time" value={meetingTime} onChange={(e) => setMeetingTime(e.target.value)}
                      className="w-full border border-[#E2E8F0] rounded-xl px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30" />
                    {errors.meetingTime && <p className="text-xs text-red-500 mt-1">{errors.meetingTime}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">สถานที่ <span className="text-gray-400 font-normal">(ไม่บังคับ)</span></label>
                  <input type="text" value={location} onChange={(e) => setLocation(e.target.value)}
                    placeholder="เช่น ห้องประชุมชั้น 2"
                    className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30" />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-2">แผนกที่เรียกประชุม <span className="text-red-500">*</span></label>
                  <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 border-[#1E3A5F] bg-[#1E3A5F]/5 mb-2 cursor-pointer">
                    <input type="checkbox" checked={allDepts} onChange={(e) => toggleAllDepts(e.target.checked)}
                      className="w-4 h-4 accent-[#1E3A5F]" />
                    <span className="text-sm font-bold text-[#1E3A5F]">ทุกแผนก</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {DEPARTMENTS.map((dept) => (
                      <label key={dept} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                        allDepts ? 'opacity-40 cursor-not-allowed border-[#E2E8F0]' :
                        targets.includes(dept) ? 'border-[#1E3A5F] bg-[#1E3A5F]/5' : 'border-[#E2E8F0] hover:bg-gray-50'
                      }`}>
                        <input type="checkbox" checked={targets.includes(dept)} disabled={allDepts}
                          onChange={() => toggleDept(dept)} className="w-4 h-4 accent-[#1E3A5F]" />
                        <span className="text-sm text-[#374151]">{dept}</span>
                      </label>
                    ))}
                  </div>
                  {errors.targets && <p className="text-xs text-red-500 mt-1">{errors.targets}</p>}
                </div>

                <label className="flex items-center gap-3 px-4 py-3 rounded-xl border border-[#E2E8F0] cursor-pointer hover:bg-gray-50">
                  <input type="checkbox" checked={lateFine} onChange={(e) => setLateFine(e.target.checked)}
                    className="w-4 h-4 accent-[#DC2626]" />
                  <span className="text-sm font-semibold text-[#DC2626]">⚠️ มาสายปรับ 50 บาท</span>
                </label>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">หมายเหตุ <span className="text-gray-400 font-normal">(ไม่บังคับ)</span></label>
                  <textarea value={note} onChange={(e) => setNote(e.target.value)}
                    placeholder="เช่น กรุณาเตรียมรายงานยอดขายมาด้วย"
                    rows={2}
                    className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30" />
                </div>
              </>
            )}

            {pageState === 'submitting' && (
              <p className="text-center text-sm text-gray-400 py-4">กำลังส่ง...</p>
            )}

            {submitError && <p className="text-xs text-red-500">{submitError}</p>}

            {pageState === 'confirm' ? (
              <div className="flex gap-2">
                <button onClick={() => setPageState('form')} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600">แก้ไข</button>
                <button onClick={handleSubmit} className="flex-1 py-2.5 rounded-xl bg-[#1E3A5F] text-white text-sm font-bold">ยืนยันส่ง</button>
              </div>
            ) : pageState === 'form' ? (
              <button onClick={() => { if (validate()) setPageState('confirm') }}
                className="w-full py-3 rounded-xl bg-[#1E3A5F] text-white font-semibold text-sm">
                ถัดไป
              </button>
            ) : null}
          </div>
        )}

        {/* History */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#374151] uppercase tracking-wide px-1">ประวัติการประชุม</p>
          {historyLoading && <p className="text-sm text-gray-400 text-center py-4">กำลังโหลด...</p>}
          {!historyLoading && history.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-4">ยังไม่มีประวัติ</p>
          )}
          {history.map((row) => {
            const parsedTargets: string[] = (() => { try { return JSON.parse(row.targets) } catch { return [] } })()
            return (
              <div key={row.id} className="bg-white rounded-2xl shadow-sm p-4 space-y-1.5">
                <p className="text-sm font-bold text-[#1E3A5F]">{row.title}</p>
                <p className="text-xs text-gray-500">
                  📅 {formatDate(row.meeting_date)}  ⏰ {row.meeting_time} น.
                  {row.location ? `  📍 ${row.location}` : ''}
                </p>
                <p className="text-xs text-gray-500">👥 {parsedTargets.join(', ')}</p>
                {row.late_fine ? <p className="text-xs text-red-500 font-semibold">⚠️ มาสายปรับ 50 บาท</p> : null}
                {row.note ? <p className="text-xs text-gray-400">📝 {row.note}</p> : null}
                <p className="text-xs text-gray-400">แจ้งโดย {row.announced_by} · {formatCreatedAt(row.created_at)}</p>
              </div>
            )
          })}
        </div>

      </div>
    </div>
  )
}
