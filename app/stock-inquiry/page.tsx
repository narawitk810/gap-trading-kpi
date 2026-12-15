'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'

type PageState = 'form' | 'confirm' | 'submitting' | 'done'

interface InquiryRow {
  id: string
  inquirer_nickname: string
  product_name: string
  note: string
  status: string
  image_data: string
  created_at: string
  response_count: number
  responder_name: string | null
  quantity: string | null
  response_note: string | null
}

function compressImage(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const MAX = 800
      let { width, height } = img
      if (width > MAX || height > MAX) {
        if (width > height) { height = Math.round((height * MAX) / width); width = MAX }
        else { width = Math.round((width * MAX) / height); height = MAX }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width; canvas.height = height
      canvas.getContext('2d')!.drawImage(img, 0, 0, width, height)
      resolve(canvas.toDataURL('image/jpeg', 0.7))
    }
    img.src = dataUrl
  })
}

export default function StockInquiryPage() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [pageState, setPageState] = useState<PageState>('form')
  const [nickname, setNickname] = useState('')
  const [product, setProduct] = useState('')
  const [note, setNote] = useState('')
  const [image, setImage] = useState('')
  const [error, setError] = useState('')
  const [history, setHistory] = useState<InquiryRow[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)

  async function loadHistory() {
    setHistoryLoading(true)
    try {
      const res = await fetch('/api/stock-inquiry?list=1')
      if (res.ok) setHistory(await res.json())
    } finally {
      setHistoryLoading(false)
    }
  }

  useEffect(() => { loadHistory() }, [])

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const compressed = await compressImage(ev.target?.result as string)
      setImage(compressed)
    }
    reader.readAsDataURL(file)
  }

  async function handleSubmit() {
    setPageState('submitting')
    setError('')
    try {
      const res = await fetch('/api/stock-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquirer_nickname: nickname.trim() || 'ไม่ระบุ',
          product_name: product,
          note,
          image_data: image || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'เกิดข้อผิดพลาด')
      setPageState('done')
      loadHistory()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด กรุณาลองใหม่')
      setPageState('confirm')
    }
  }

  function resetForm() {
    setPageState('form')
    setNickname('')
    setProduct('')
    setNote('')
    setImage('')
    setError('')
    if (fileRef.current) fileRef.current.value = ''
  }

  const thaiDate = (iso: string) =>
    new Date(iso).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })

  return (
    <div className="min-h-screen bg-[#F5F6F8] pb-10">
      {/* Header */}
      <div className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center gap-3 sticky top-0 z-10">
        <Link href="/" className="text-[#1E3A5F] text-sm font-medium">← กลับ</Link>
        <h1 className="text-base font-bold text-[#1E3A5F]">🔍 สอบถาม Stock เร่งด่วน</h1>
      </div>

      <div className="max-w-md mx-auto px-4 pt-5 space-y-5">

        {/* Form */}
        {pageState === 'done' ? (
          <div className="bg-white rounded-3xl shadow-sm p-6 text-center space-y-3">
            <div className="text-5xl">✅</div>
            <p className="text-base font-bold text-[#16A34A]">ส่งคำถามเรียบร้อย</p>
            <p className="text-sm text-gray-500">ระบบแจ้ง LINE กลุ่ม Stock แล้ว พนักงานจะนับและกรอกกลับมาทาง link ที่ส่งไป</p>
            <button onClick={resetForm} className="mt-2 w-full py-3 rounded-xl bg-[#1E3A5F] text-white font-semibold text-sm">
              ถามอีกครั้ง
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-3xl shadow-sm p-5 space-y-4">
            <p className="text-xs font-semibold text-[#374151] uppercase tracking-wide">ส่งคำถามใหม่</p>

            {pageState === 'confirm' && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1 text-sm text-amber-800">
                <p className="font-bold mb-1">ยืนยันข้อมูลก่อนส่ง</p>
                <p>ผู้สอบถาม: <span className="font-semibold">{nickname.trim() || 'ไม่ระบุ'}</span></p>
                <p>สินค้า: <span className="font-semibold">{product}</span></p>
                {note && <p>หมายเหตุ: {note}</p>}
                {image && <img src={image} alt="preview" className="w-full h-32 object-contain rounded-xl border border-amber-200 mt-2" />}
              </div>
            )}

            {pageState !== 'submitting' && pageState !== 'confirm' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">ชื่อผู้สอบถาม <span className="text-gray-400 font-normal">(ไม่บังคับ)</span></label>
                  <input type="text" value={nickname} onChange={(e) => setNickname(e.target.value)}
                    placeholder="เช่น น้องต้น"
                    className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30" />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">ชื่อสินค้าที่ต้องการตรวจนับ <span className="text-red-500">*</span></label>
                  <input type="text" value={product} onChange={(e) => setProduct(e.target.value)}
                    placeholder="เช่น บัตรโฟกัสพลังงาน / โปสเตอร์ไม้"
                    className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30" />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">รูปสินค้า <span className="text-gray-400 font-normal">(ไม่บังคับ)</span></label>
                  <input ref={fileRef} type="file" accept="image/*" onChange={handleImageChange}
                    className="w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#1E3A5F]/10 file:text-[#1E3A5F]" />
                  {image && (
                    <div className="relative mt-2">
                      <img src={image} alt="preview" className="w-full h-32 object-contain rounded-xl border border-[#E2E8F0]" />
                      <button onClick={() => { setImage(''); if (fileRef.current) fileRef.current.value = '' }}
                        className="absolute top-1 right-1 bg-black/50 text-white rounded-full w-5 h-5 text-xs leading-none flex items-center justify-center">✕</button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">หมายเหตุ <span className="text-gray-400 font-normal">(ไม่บังคับ)</span></label>
                  <input type="text" value={note} onChange={(e) => setNote(e.target.value)}
                    placeholder="เช่น ต้องรู้ภายใน 1 ชม."
                    className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30" />
                </div>
              </>
            )}

            {pageState === 'submitting' && (
              <p className="text-center text-sm text-gray-400 py-4">กำลังส่ง...</p>
            )}

            {error && <p className="text-xs text-red-500">{error}</p>}

            {pageState === 'confirm' ? (
              <div className="flex gap-2">
                <button onClick={() => setPageState('form')} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600">แก้ไข</button>
                <button onClick={handleSubmit} className="flex-1 py-2.5 rounded-xl bg-[#1E3A5F] text-white text-sm font-bold">ยืนยันส่ง</button>
              </div>
            ) : pageState === 'form' ? (
              <button disabled={!product.trim()} onClick={() => setPageState('confirm')}
                className="w-full py-3 rounded-xl bg-[#1E3A5F] text-white font-semibold text-sm disabled:opacity-40">
                ถัดไป
              </button>
            ) : null}
          </div>
        )}

        {/* History */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#374151] uppercase tracking-wide px-1">ประวัติการสอบถาม</p>
          {historyLoading && <p className="text-sm text-gray-400 text-center py-4">กำลังโหลด...</p>}
          {!historyLoading && history.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-4">ยังไม่มีประวัติ</p>
          )}
          {history.map((row) => (
            <div key={row.id} className="bg-white rounded-2xl shadow-sm p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#1E3A5F] truncate">{row.product_name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{row.inquirer_nickname} · {thaiDate(row.created_at)}</p>
                  {row.note ? <p className="text-xs text-gray-500 mt-0.5">หมายเหตุ: {row.note}</p> : null}
                </div>
                <span className={`shrink-0 text-xs font-semibold px-2 py-1 rounded-full ${row.status === 'answered' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                  {row.status === 'answered' ? '✅ ตอบแล้ว' : '⏳ รอตอบ'}
                </span>
              </div>
              {row.image_data && (
                <img src={`/api/stock-inquiry?id=${row.id}&img=1`} alt="สินค้า" className="w-full h-28 object-contain rounded-xl border border-[#E2E8F0]" />
              )}
              {row.status === 'answered' && row.quantity && (
                <div className="bg-green-50 border border-green-100 rounded-xl px-3 py-2 text-xs text-green-800 space-y-0.5">
                  <p>📊 จำนวน: <span className="font-semibold">{row.quantity}</span></p>
                  <p>👤 นับโดย: {row.responder_name}</p>
                  {row.response_note && <p>📝 {row.response_note}</p>}
                </div>
              )}
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}
