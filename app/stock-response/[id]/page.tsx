'use client'

import { useState, useEffect } from 'react'

type PageState = 'loading' | 'form' | 'confirm' | 'submitting' | 'success' | 'error'

interface Inquiry {
  id: string
  inquirer_nickname: string
  product_name: string
  note: string
  status: string
  created_at: string
}

export default function StockResponsePage({ params }: { params: { id: string } }) {
  const [pageState, setPageState] = useState<PageState>('loading')
  const [inquiry, setInquiry] = useState<Inquiry | null>(null)
  const [responderName, setResponderName] = useState('')
  const [quantity, setQuantity] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [fetchError, setFetchError] = useState('')

  useEffect(() => {
    fetch(`/api/stock-inquiry?id=${params.id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        setInquiry(data.inquiry as Inquiry)
        setPageState('form')
      })
      .catch(() => {
        setFetchError('ไม่พบคำถาม stock นี้ หรือลิงก์อาจหมดอายุแล้ว')
        setPageState('error')
      })
  }, [params.id])

  function validate() {
    const e: Record<string, string> = {}
    if (!responderName.trim()) e.responderName = 'กรุณาระบุชื่อผู้นับ'
    if (!quantity.trim()) e.quantity = 'กรุณาระบุจำนวนสินค้า'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit() {
    setPageState('submitting')
    const res = await fetch(`/api/stock-inquiry/${params.id}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ responder_name: responderName, quantity, note }),
    })
    if (res.ok) {
      setPageState('success')
    } else {
      const data = await res.json().catch(() => ({}))
      setFetchError(data.error || 'เกิดข้อผิดพลาด กรุณาลองใหม่')
      setPageState('error')
    }
  }

  const thaiDate = inquiry
    ? new Date(inquiry.created_at).toLocaleString('th-TH', {
        day: 'numeric', month: 'short', year: '2-digit',
        hour: '2-digit', minute: '2-digit',
      })
    : ''

  return (
    <div className="min-h-screen bg-[#F5F6F8] flex flex-col items-center px-4 py-8">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-sm p-6 space-y-5">
        <div className="text-center">
          <div className="text-4xl mb-2">🔍</div>
          <h1 className="text-xl font-bold text-[#1E3A5F]">กรอกจำนวน Stock</h1>
          <p className="text-sm text-gray-500 mt-1">แจ้งผลการนับกลับมายังระบบ</p>
        </div>

        {pageState === 'loading' && (
          <div className="text-center py-8 text-gray-400">กำลังโหลด...</div>
        )}

        {pageState === 'error' && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-center">
            <p className="text-sm font-bold text-red-700">เกิดข้อผิดพลาด</p>
            <p className="text-sm text-red-600 mt-1">{fetchError}</p>
          </div>
        )}

        {(pageState === 'form' || pageState === 'confirm') && inquiry && (
          <>
            <div className="bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 space-y-1">
              <p className="text-xs text-gray-500">สินค้าที่สอบถาม</p>
              <p className="text-base font-bold text-[#1E3A5F]">{inquiry.product_name}</p>
              <p className="text-xs text-gray-400">ถามโดย {inquiry.inquirer_nickname} · {thaiDate}</p>
              {inquiry.note && (
                <p className="text-xs text-gray-500 mt-1">หมายเหตุ: {inquiry.note}</p>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-[#374151] block mb-1">ชื่อพนักงานที่นับ <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={responderName}
                  onChange={(e) => setResponderName(e.target.value)}
                  placeholder="เช่น น้องต้น"
                  className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
                />
                {errors.responderName && <p className="text-xs text-red-500 mt-1">{errors.responderName}</p>}
              </div>

              <div>
                <label className="text-sm font-semibold text-[#374151] block mb-1">จำนวนสินค้า <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="เช่น 15 กล่อง / 120 ซอง"
                  className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
                />
                {errors.quantity && <p className="text-xs text-red-500 mt-1">{errors.quantity}</p>}
              </div>

              <div>
                <label className="text-sm font-semibold text-[#374151] block mb-1">หมายเหตุ <span className="text-gray-400 font-normal">(ไม่บังคับ)</span></label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="เช่น นับเมื่อ 15:00 น. / ของบางส่วนอยู่ในโกดังหลัง"
                  rows={2}
                  className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
                />
              </div>
            </div>

            {pageState === 'confirm' ? (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
                <p className="text-sm font-bold text-amber-800">ยืนยันข้อมูลก่อนส่ง</p>
                <div className="text-sm text-amber-700 space-y-1">
                  <p>ชื่อ: <span className="font-semibold">{responderName}</span></p>
                  <p>จำนวน: <span className="font-semibold">{quantity}</span></p>
                  {note && <p>หมายเหตุ: {note}</p>}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPageState('form')}
                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600"
                  >
                    แก้ไข
                  </button>
                  <button
                    onClick={handleSubmit}
                    className="flex-1 py-2.5 rounded-xl bg-[#1E3A5F] text-white text-sm font-bold"
                  >
                    ยืนยันส่ง
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => { if (validate()) setPageState('confirm') }}
                className="w-full py-3.5 rounded-2xl bg-[#1E3A5F] text-white font-bold text-sm"
              >
                ส่งผลการนับ
              </button>
            )}
          </>
        )}

        {pageState === 'submitting' && (
          <div className="text-center py-8 text-gray-400">กำลังส่งข้อมูล...</div>
        )}

        {pageState === 'success' && (
          <div className="text-center space-y-3 py-4">
            <div className="text-5xl">✅</div>
            <p className="text-lg font-bold text-[#16A34A]">ส่งผลเรียบร้อย</p>
            <p className="text-sm text-gray-500">ระบบแจ้งกลับไปยังกลุ่ม LINE Stock แล้ว ขอบคุณที่ช่วยนับ!</p>
          </div>
        )}
      </div>
    </div>
  )
}
