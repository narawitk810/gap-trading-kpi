'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

type PageState = 'form' | 'confirm' | 'submitting' | 'done'

const DEPARTMENTS = ['ไลฟ์สด', 'การตลาด', 'สต๊อค&จัดซื้อ', 'Creative', 'บุคคล', 'ผู้จัดการ']

interface StaffRow {
  id: string
  name: string
  department: string
}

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
  members: string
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
  const [selectedMembers, setSelectedMembers] = useState<Record<string, string[]>>({})
  const [expandedDept, setExpandedDept] = useState<string | null>(null)
  const [staffByDept, setStaffByDept] = useState<Record<string, StaffRow[]>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState('')
  const [hasDraft, setHasDraft] = useState(false)
  const [draftSaved, setDraftSaved] = useState(false)
  const [history, setHistory] = useState<MeetingRow[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)

  const DRAFT_KEY = 'meeting_announcement_draft'

  function saveDraft() {
    const draft = { announcedBy, title, meetingDate, meetingTime, location, note, lateFine, targets, allDepts, selectedMembers }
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
      if (d.selectedMembers) setSelectedMembers(d.selectedMembers)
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
    const raw = localStorage.getItem(DRAFT_KEY)
    if (raw) setHasDraft(true)
    // Fetch all staff and group by dept
    const LINE_DEPTS = new Set(['ไลฟ์สด', 'การตลาด', 'สต๊อค&จัดซื้อ', 'Creative', 'บุคคล', 'ผู้จัดการ'])
    const DEPT_REMAP: Record<string, string> = {
      'บัญชี&การเงิน': 'ผู้จัดการ',
      'กีฬา': 'ผู้จัดการ',
    }
    fetch('/api/live-staff')
      .then((r) => r.json())
      .then(({ staff }: { staff: StaffRow[] }) => {
        const grouped: Record<string, StaffRow[]> = {}
        for (const s of staff) {
          const dept = LINE_DEPTS.has(s.department) ? s.department : (DEPT_REMAP[s.department] ?? 'บุคคล')
          if (!grouped[dept]) grouped[dept] = []
          grouped[dept].push(s)
        }
        setStaffByDept(grouped)
      })
      .catch(() => { /* staff list unavailable, still works */ })
  }, [])

  function toggleDept(dept: string) {
    setTargets((prev) =>
      prev.includes(dept) ? prev.filter((d) => d !== dept) : [...prev, dept]
    )
    // Clear expanded if deselecting
    setExpandedDept((prev) => (targets.includes(dept) && prev === dept ? null : prev))
  }

  function toggleAllDepts(checked: boolean) {
    setAllDepts(checked)
    if (checked) {
      setTargets([])
      setExpandedDept(null)
    }
  }

  function toggleMember(dept: string, name: string) {
    setSelectedMembers((prev) => {
      const current = prev[dept] || []
      const next = current.includes(name) ? current.filter((n) => n !== name) : [...current, name]
      return { ...prev, [dept]: next }
    })
  }

  function getDeptLabel(dept: string): string {
    const members = selectedMembers[dept]
    if (!members?.length) return 'ทั้งแผนก'
    return `${members.length} คน`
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
    const membersPayload: Record<string, string[]> = {}
    for (const dept of targets) {
      const m = selectedMembers[dept]
      if (m?.length) membersPayload[dept] = m
    }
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
          members: allDepts ? {} : membersPayload,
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
    setSelectedMembers({})
    setExpandedDept(null)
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
                {allDepts ? (
                  <p>แผนก: <span className="font-semibold">ทุกแผนก</span></p>
                ) : (
                  <div>
                    <p className="font-semibold mb-0.5">แผนก:</p>
                    {targets.map((dept) => {
                      const m = selectedMembers[dept]
                      return (
                        <p key={dept} className="ml-2">• {dept}: {m?.length ? m.join(', ') : 'ทั้งแผนก'}</p>
                      )
                    })}
                  </div>
                )}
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

                {/* Department + employee selection */}
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-2">แผนกที่เรียกประชุม <span className="text-red-500">*</span></label>

                  {/* All depts */}
                  <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 border-[#1E3A5F] bg-[#1E3A5F]/5 mb-2 cursor-pointer">
                    <input type="checkbox" checked={allDepts} onChange={(e) => toggleAllDepts(e.target.checked)}
                      className="w-4 h-4 accent-[#1E3A5F]" />
                    <span className="text-sm font-bold text-[#1E3A5F]">ทุกแผนก</span>
                  </label>

                  {/* Individual depts with employee expand */}
                  <div className="space-y-1">
                    {DEPARTMENTS.map((dept) => {
                      const isSelected = targets.includes(dept)
                      const deptStaff = staffByDept[dept] || []
                      const isExpanded = expandedDept === dept
                      const memberCount = selectedMembers[dept]?.length || 0

                      return (
                        <div key={dept} className={`rounded-xl border transition-colors ${
                          allDepts ? 'opacity-40 pointer-events-none border-[#E2E8F0]' :
                          isSelected ? 'border-[#1E3A5F] bg-[#1E3A5F]/5' : 'border-[#E2E8F0]'
                        }`}>
                          <div className="flex items-center px-3 py-2.5 gap-2">
                            <input type="checkbox" checked={isSelected} disabled={allDepts}
                              onChange={() => toggleDept(dept)}
                              className="w-4 h-4 accent-[#1E3A5F] shrink-0" />
                            <span className="text-sm text-[#374151] flex-1">{dept}</span>
                            {isSelected && deptStaff.length > 0 && (
                              <>
                                <span className="text-xs text-[#1E3A5F] font-semibold">
                                  {memberCount > 0 ? `${memberCount} คน` : 'ทั้งแผนก'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setExpandedDept(isExpanded ? null : dept)}
                                  className="text-[#1E3A5F] text-xs px-2 py-1 rounded-lg hover:bg-[#1E3A5F]/10 font-semibold"
                                >
                                  {isExpanded ? '▲ ซ่อน' : '▼ เลือกรายชื่อ'}
                                </button>
                              </>
                            )}
                          </div>

                          {isSelected && isExpanded && deptStaff.length > 0 && (
                            <div className="border-t border-[#E2E8F0] px-3 py-2 space-y-1 bg-white rounded-b-xl">
                              <p className="text-xs text-gray-400 mb-1.5">ติ๊กชื่อที่ต้องการ — ถ้าไม่ติ๊กใดเลย = ทั้งแผนก</p>
                              {deptStaff.map((s) => {
                                const checked = (selectedMembers[dept] || []).includes(s.name)
                                return (
                                  <label key={s.id} className={`flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer transition-colors ${
                                    checked ? 'bg-[#1E3A5F]/10' : 'hover:bg-gray-50'
                                  }`}>
                                    <input type="checkbox" checked={checked}
                                      onChange={() => toggleMember(dept, s.name)}
                                      className="w-4 h-4 accent-[#1E3A5F] shrink-0" />
                                    <span className="text-sm text-[#374151]">{s.name}</span>
                                  </label>
                                )
                              })}
                              {memberCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedMembers((prev) => ({ ...prev, [dept]: [] }))}
                                  className="text-xs text-gray-400 mt-1 underline"
                                >
                                  ล้างการเลือก (เปลี่ยนเป็นทั้งแผนก)
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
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
            const parsedMembers: Record<string, string[]> = (() => { try { return JSON.parse(row.members || '{}') } catch { return {} } })()
            return (
              <div key={row.id} className="bg-white rounded-2xl shadow-sm p-4 space-y-1.5">
                <p className="text-sm font-bold text-[#1E3A5F]">{row.title}</p>
                <p className="text-xs text-gray-500">
                  📅 {formatDate(row.meeting_date)}  ⏰ {row.meeting_time} น.
                  {row.location ? `  📍 ${row.location}` : ''}
                </p>
                <div className="text-xs text-gray-500">
                  {parsedTargets.includes('ทุกแผนก') ? (
                    <span>👥 ทุกแผนก</span>
                  ) : (
                    parsedTargets.map((dept) => {
                      const m = parsedMembers[dept]
                      return (
                        <p key={dept}>👥 {dept}: {m?.length ? m.join(', ') : 'ทั้งแผนก'}</p>
                      )
                    })
                  )}
                </div>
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
