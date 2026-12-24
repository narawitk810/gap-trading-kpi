'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'

type Entry = {
  id: string
  date: string
  description: string
  income: number
  expense: number
  has_receipt: number
  payer: string
  note: string
  created_by: string
  created_at: string
}

const QUICK_INCOME = ['รายได้จากแพลตฟอร์ม', 'รายได้จาก TikTok Shop', 'รายได้จาก Shopee', 'รายได้จาก Lazada', 'รายได้จากหน้าร้าน']
const QUICK_EXPENSE = [
  'ค่าสินค้า', 'ค่ายิง Ads', 'ค่าขนส่งมายออเดอร์', 'ค่าขนส่ง J&T', 'ค่าขนส่ง ปณ',
  'ค่ากล่องพัสดุ/กันกระแทก', 'ค่าไฟฟ้า', 'ค่าน้ำดื่ม', 'โอนคืนลูกค้า',
  'ค่าการ์ดเกรด', 'ค่าประกันสินค้า', 'สำรองจ่ายค่าน้ำมัน', 'ค่าซ่อมแซม',
  'ค่าโทรศัพท์/อินเตอร์เน็ต', 'สวัสดิการพนักงาน', 'ค่าอุปกรณ์สำนักงาน',
]

const fmt = (n: number) => n.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

function thaiDate(str: string) {
  if (!str) return ''
  const d = new Date(str + 'T00:00:00')
  return d.toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: '2-digit' })
}

export default function WorkflowPage() {
  const router = useRouter()
  const [date, setDate] = useState(todayStr())
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(false)

  // form state
  const [showForm, setShowForm] = useState(false)
  const [type, setType] = useState<'income' | 'expense'>('expense')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [hasReceipt, setHasReceipt] = useState(false)
  const [payer, setPayer] = useState<'บอส' | 'บัญชี' | ''>('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  // confirm modal
  const [confirmOpen, setConfirmOpen] = useState(false)

  // delete
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchEntries = useCallback(async (d: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/accounting?date=${d}`)
      if (res.ok) setEntries(await res.json())
    } catch { /* silent */ }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchEntries(date) }, [date, fetchEntries])

  const totalIncome = entries.reduce((s, e) => s + Number(e.income), 0)
  const totalExpense = entries.reduce((s, e) => s + Number(e.expense), 0)
  const netProfit = totalIncome - totalExpense

  function resetForm() {
    setDescription('')
    setAmount('')
    setHasReceipt(false)
    setPayer('')
    setNote('')
    setType('expense')
    setShowForm(false)
    setConfirmOpen(false)
  }

  async function handleSave() {
    setSaving(true)
    try {
      const res = await fetch('/api/accounting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          description,
          income: type === 'income' ? parseFloat(amount) || 0 : 0,
          expense: type === 'expense' ? parseFloat(amount) || 0 : 0,
          has_receipt: hasReceipt,
          payer,
          note,
        }),
      })
      if (res.ok) {
        resetForm()
        await fetchEntries(date)
      }
    } catch { /* silent */ }
    finally { setSaving(false) }
  }

  async function handleDelete(id: string) {
    setDeletingId(id)
    try {
      await fetch(`/api/accounting?id=${id}`, { method: 'DELETE' })
      setEntries((prev) => prev.filter((e) => e.id !== id))
    } catch { /* silent */ }
    finally { setDeletingId(null) }
  }

  const canSubmit = description.trim() && parseFloat(amount) > 0

  return (
    <div className="min-h-screen bg-[#F5F6F8]">
      {/* Header */}
      <div className="bg-[#1E3A5F] text-white px-4 py-5 shadow-md">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex-1">
            <h1 className="text-base font-bold">สรุป รายรับ-จ่าย รายวัน</h1>
            <p className="text-xs opacity-60 mt-0.5">บัญชี&amp;การเงิน · GAP TRADING</p>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-5 space-y-4">

        {/* Date picker */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] px-4 py-3 flex items-center gap-3">
          <span className="text-sm font-semibold text-[#374151]">📅 วันที่</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="flex-1 border border-[#E2E8F0] rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
          />
          <button
            onClick={() => setDate(todayStr())}
            className="text-xs text-[#1E3A5F] font-semibold underline"
          >
            วันนี้
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-3 text-center">
            <p className="text-[10px] text-gray-400 mb-1">รายรับ</p>
            <p className="text-sm font-bold text-[#16A34A]">{fmt(totalIncome)}</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-3 text-center">
            <p className="text-[10px] text-gray-400 mb-1">รายจ่าย</p>
            <p className="text-sm font-bold text-[#DC2626]">{fmt(totalExpense)}</p>
          </div>
          <div className={`rounded-2xl border p-3 text-center ${netProfit >= 0 ? 'bg-[#F0FDF4] border-[#BBF7D0]' : 'bg-red-50 border-red-200'}`}>
            <p className="text-[10px] text-gray-400 mb-1">กำไรสุทธิ</p>
            <p className={`text-sm font-bold ${netProfit >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>{fmt(netProfit)}</p>
          </div>
        </div>

        {/* Entries list */}
        {loading ? (
          <div className="py-10 text-center text-gray-400 text-sm">กำลังโหลด...</div>
        ) : entries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] py-10 text-center space-y-1">
            <p className="text-2xl">📋</p>
            <p className="text-sm text-gray-400">ยังไม่มีรายการวันนี้</p>
            <p className="text-xs text-gray-300">กดปุ่ม + เพิ่มรายการด้านล่าง</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
            <div className="px-4 py-2.5 bg-[#F5F6F8] border-b border-[#E2E8F0]">
              <p className="text-xs font-bold text-[#1E3A5F]">รายการ {thaiDate(date)} ({entries.length} รายการ)</p>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {entries.map((entry) => (
                <div key={entry.id} className="px-4 py-3 flex items-start gap-3">
                  <div className={`mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-sm ${Number(entry.income) > 0 ? 'bg-[#F0FDF4] text-[#16A34A]' : 'bg-red-50 text-[#DC2626]'}`}>
                    {Number(entry.income) > 0 ? '↑' : '↓'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#1E3A5F] leading-snug">{entry.description}</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className={`text-sm font-bold ${Number(entry.income) > 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                        {Number(entry.income) > 0 ? '+' : '-'}{fmt(Number(entry.income) || Number(entry.expense))}
                      </span>
                      {entry.payer && (
                        <span className="text-[10px] bg-[#1E3A5F]/10 text-[#1E3A5F] px-1.5 py-0.5 rounded-full font-semibold">{entry.payer}</span>
                      )}
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${entry.has_receipt ? 'bg-[#16A34A]/10 text-[#16A34A]' : 'bg-orange-50 text-orange-600'}`}>
                        {entry.has_receipt ? '✓ ใบเสร็จ' : '! ไม่มีใบเสร็จ'}
                      </span>
                    </div>
                    {entry.note ? <p className="text-xs text-gray-400 mt-0.5">{entry.note}</p> : null}
                  </div>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    disabled={deletingId === entry.id}
                    className="text-gray-300 hover:text-[#DC2626] transition-colors disabled:opacity-30 p-1"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add entry button */}
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="w-full flex items-center justify-center gap-2 bg-[#1E3A5F] text-white py-3.5 rounded-2xl font-semibold text-sm shadow-sm hover:bg-[#16305A] transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            เพิ่มรายการ
          </button>
        )}

        {/* Add entry form */}
        {showForm && (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
            <div className="px-4 py-3 bg-[#1E3A5F] text-white">
              <p className="text-sm font-bold">เพิ่มรายการใหม่</p>
            </div>
            <div className="p-4 space-y-4">

              {/* Type toggle */}
              <div>
                <p className="text-xs font-semibold text-[#374151] mb-2">ประเภท</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['income', 'expense'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => { setType(t); setDescription(''); setPayer('') }}
                      className={`py-2.5 rounded-xl text-sm font-bold border-2 transition-all ${type === t
                        ? t === 'income' ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-[#DC2626] text-white border-[#DC2626]'
                        : 'bg-white text-gray-400 border-[#E2E8F0]'}`}
                    >
                      {t === 'income' ? '↑ รายรับ' : '↓ รายจ่าย'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick select */}
              <div>
                <p className="text-xs font-semibold text-[#374151] mb-2">รายการด่วน</p>
                <div className="flex flex-wrap gap-1.5">
                  {(type === 'income' ? QUICK_INCOME : QUICK_EXPENSE).map((q) => (
                    <button
                      key={q}
                      onClick={() => setDescription(q)}
                      className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${description === q ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]' : 'bg-[#F5F6F8] text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'}`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">รายละเอียด <span className="text-[#DC2626]">*</span></label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="ระบุรายละเอียด..."
                  className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] focus:border-[#1E3A5F]"
                />
              </div>

              {/* Amount */}
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">จำนวนเงิน (บาท) <span className="text-[#DC2626]">*</span></label>
                <input
                  type="number"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] focus:border-[#1E3A5F]"
                />
              </div>

              {/* Receipt + Payer row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#374151] mb-2">ใบเสร็จ</p>
                  <button
                    onClick={() => setHasReceipt((p) => !p)}
                    className={`w-full py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${hasReceipt ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-gray-400 border-[#E2E8F0]'}`}
                  >
                    {hasReceipt ? '✓ มีใบเสร็จ' : 'ไม่มี'}
                  </button>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#374151] mb-2">ผู้โอนจ่าย</p>
                  <div className="grid grid-cols-2 gap-1">
                    {(['บอส', 'บัญชี'] as const).map((p) => (
                      <button
                        key={p}
                        onClick={() => setPayer((prev) => prev === p ? '' : p)}
                        className={`py-2 rounded-lg text-xs font-bold border transition-all ${payer === p ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]' : 'bg-white text-gray-400 border-[#E2E8F0]'}`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Note */}
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">หมายเหตุ</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="(ไม่จำเป็น)"
                  className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={resetForm}
                  className="flex-1 py-3 rounded-xl border border-[#E2E8F0] text-sm text-gray-500 font-semibold"
                >
                  ยกเลิก
                </button>
                <button
                  onClick={() => setConfirmOpen(true)}
                  disabled={!canSubmit}
                  className="flex-1 py-3 rounded-xl bg-[#1E3A5F] text-white text-sm font-bold disabled:opacity-40"
                >
                  ถัดไป →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Confirm modal */}
      {confirmOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="bg-[#1E3A5F] text-white px-5 py-4">
              <p className="font-bold">ยืนยันบันทึกรายการ</p>
            </div>
            <div className="p-5 space-y-3">
              <div className="bg-[#F5F6F8] rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">ประเภท</span>
                  <span className={`font-bold ${type === 'income' ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>{type === 'income' ? '↑ รายรับ' : '↓ รายจ่าย'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">รายละเอียด</span>
                  <span className="font-semibold text-right max-w-[180px] text-[#1E3A5F]">{description}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">จำนวนเงิน</span>
                  <span className={`font-bold text-lg ${type === 'income' ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>{fmt(parseFloat(amount) || 0)} ฿</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">ใบเสร็จ</span>
                  <span className={`font-semibold ${hasReceipt ? 'text-[#16A34A]' : 'text-orange-500'}`}>{hasReceipt ? 'มี' : 'ไม่มี'}</span>
                </div>
                {payer && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">ผู้โอนจ่าย</span>
                    <span className="font-semibold text-[#1E3A5F]">{payer}</span>
                  </div>
                )}
                {note && (
                  <div className="flex justify-between gap-2">
                    <span className="text-gray-500 shrink-0">หมายเหตุ</span>
                    <span className="text-right text-gray-500">{note}</span>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setConfirmOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-[#E2E8F0] text-sm text-gray-500 font-semibold"
                >
                  แก้ไข
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 py-3 rounded-xl bg-[#16A34A] text-white text-sm font-bold disabled:opacity-50"
                >
                  {saving ? 'กำลังบันทึก...' : '✓ บันทึก'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
