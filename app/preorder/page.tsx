'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Product {
  id: string
  name: string
  description: string
  price: number
  close_date: string
  release_date: string
  sku: string
  max_qty: number
  stock_qty: number
  image_data: string
  is_active: number
}

interface StockProduct {
  id: string
  name: string
  stock_qty: number
  reserved_qty: number
}

interface StaffReservation {
  id: string
  product_id: string
  employee_name: string
  quantity: number
  created_at: string
}

export default function PreorderPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Product | null>(null)
  const [selectedFull, setSelectedFull] = useState<Product | null>(null)
  const [copiedSku, setCopiedSku] = useState(false)
  const [skuInput, setSkuInput] = useState('')

  // Staff reservation
  const [stockProducts, setStockProducts] = useState<StockProduct[]>([])
  const [reservations, setReservations] = useState<StaffReservation[]>([])
  const [resForm, setResForm] = useState({ product_id: '', employee_name: '', quantity: '1' })
  const [resError, setResError] = useState('')
  const [resSubmitting, setResSubmitting] = useState(false)
  const [resSuccess, setResSuccess] = useState(false)

  function loadReservations() {
    fetch('/api/preorder-staff-reservation')
      .then((r) => r.json())
      .then((data) => {
        if (data.products) setStockProducts(data.products)
        if (data.reservations) setReservations(data.reservations)
      })
      .catch(() => {})
  }

  async function submitReservation() {
    if (!resForm.product_id) return setResError('กรุณาเลือกสินค้า')
    if (!resForm.employee_name.trim()) return setResError('กรุณากรอกชื่อ')
    if (!resForm.quantity || Number(resForm.quantity) < 1) return setResError('กรุณาระบุจำนวน')
    setResError('')
    setResSubmitting(true)
    try {
      const res = await fetch('/api/preorder-staff-reservation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: resForm.product_id, employee_name: resForm.employee_name.trim(), quantity: Number(resForm.quantity) }),
      })
      const data = await res.json()
      if (!res.ok) return setResError(data.error || 'เกิดข้อผิดพลาด')
      setResSuccess(true)
      setResForm({ product_id: '', employee_name: '', quantity: '1' })
      loadReservations()
      setTimeout(() => setResSuccess(false), 3000)
    } catch { setResError('เกิดข้อผิดพลาด กรุณาลองใหม่')
    } finally { setResSubmitting(false) }
  }

  function copySku(sku: string) {
    navigator.clipboard.writeText(sku).catch(() => {})
    setCopiedSku(true)
    setTimeout(() => setCopiedSku(false), 2000)
  }

  function downloadImage(src: string, name: string, index: number) {
    const [header, data] = src.split(',')
    const mime = header.match(/:(.*?);/)?.[1] || 'image/jpeg'
    const bytes = atob(data)
    const ab = new ArrayBuffer(bytes.length)
    const ia = new Uint8Array(ab)
    for (let i = 0; i < bytes.length; i++) ia[i] = bytes.charCodeAt(i)
    const blob = new Blob([ab], { type: mime })
    const url = URL.createObjectURL(blob)
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent)
    if (isIOS) {
      window.open(url, '_blank')
    } else {
      const a = document.createElement('a')
      a.href = url
      a.download = `${name}-${index + 1}.jpg`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    }
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }

  function openDetail(product: Product) {
    setSelected(product)
    setSelectedFull(null)
    setCopiedSku(false)
    setSkuInput(product.sku || '')
    fetch(`/api/preorder-products/${product.id}`)
      .then((r) => r.json())
      .then((full: Product) => setSelectedFull(full))
      .catch(() => setSelectedFull(product))
  }

  useEffect(() => {
    fetch('/api/preorder-products?active=1')
      .then((r) => r.json())
      .then((data: Product[]) => {
        const today = new Date().toISOString().slice(0, 10)
        setProducts(data.filter((p) => p.close_date >= today))
        setLoading(false)
      })
      .catch(() => setLoading(false))
    loadReservations()
  }, [])

  type ImgPair = { t: string; f: string }

  function parseImages(raw: string): ImgPair[] {
    if (!raw) return []
    try {
      const p = JSON.parse(raw)
      if (!Array.isArray(p)) return [{ t: raw, f: raw }]
      return p.map((item) => (typeof item === 'string' ? { t: item, f: item } : (item as ImgPair)))
    } catch { return raw ? [{ t: raw, f: raw }] : [] }
  }

  function formatPrice(price: number) {
    return price.toLocaleString('th-TH', { minimumFractionDigits: 0 })
  }

  function daysLeft(closeDate: string) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const close = new Date(closeDate)
    close.setHours(0, 0, 0, 0)
    const diff = Math.round((close.getTime() - today.getTime()) / 86400000)
    if (diff === 0) return 'ปิดรับวันนี้'
    if (diff === 1) return 'เหลือ 1 วัน'
    return `เหลือ ${diff} วัน`
  }

  function formatDate(dateStr: string) {
    const d = new Date(dateStr)
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  function formatReleaseDate(dateStr: string) {
    if (dateStr === '~2m') return 'ไม่แน่นอน รอประมาณ 2 เดือน'
    if (dateStr === '~3m') return 'ไม่แน่นอน รอประมาณ 3 เดือน'
    if (dateStr === '~4m') return 'ไม่แน่นอน รอประมาณ 4 เดือน'
    return formatDate(dateStr)
  }

  function isUrgentDate(closeDate: string) {
    return closeDate === new Date().toISOString().slice(0, 10)
  }

  const selectedImgs = selectedFull ? parseImages(selectedFull.image_data) : (selected ? parseImages(selected.image_data) : [])

  return (
    <div className="min-h-screen bg-[#F5F6F8]">
      {/* Header */}
      <div className="bg-[#1E3A5F] text-white px-4 pt-10 pb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-white/70 hover:text-white text-sm mb-3 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          กลับหน้าหลัก
        </Link>
        <p className="text-xs opacity-60 mb-1">GAP TRADING</p>
        <h1 className="text-2xl font-bold">Pre-Order</h1>
        <p className="text-sm opacity-70 mt-1">แคตตาล็อกสินค้า · กดดูรายละเอียด</p>
      </div>

      <div className="max-w-lg mx-auto">

        {/* Staff Stock Reservation Section */}
        {stockProducts.length > 0 && (
          <div className="mx-4 mt-5">
            <h2 className="text-sm font-bold text-[#1E3A5F] mb-3">📋 แจ้งจำนวนจองสินค้า (สำหรับพนักงาน)</h2>
            <div className="space-y-2 mb-4">
              {stockProducts.map((sp) => {
                const remaining = sp.stock_qty - Number(sp.reserved_qty)
                return (
                  <div key={sp.id} className="bg-white rounded-xl px-4 py-3 shadow-sm flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[#374151] truncate">{sp.name}</p>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-gray-400">คงเหลือ</p>
                      <p className={`text-base font-bold ${remaining <= 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'}`}>
                        {remaining <= 0 ? 'หมด' : remaining}
                      </p>
                      <p className="text-[10px] text-gray-300">จาก {sp.stock_qty}</p>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
              <p className="text-xs font-semibold text-[#374151]">แจ้งจำนวน</p>
              <select
                value={resForm.product_id}
                onChange={(e) => { setResForm((p) => ({ ...p, product_id: e.target.value })); setResError('') }}
                className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#1E3A5F] bg-white"
              >
                <option value="">เลือกสินค้า</option>
                {stockProducts.filter((sp) => sp.stock_qty - Number(sp.reserved_qty) > 0).map((sp) => (
                  <option key={sp.id} value={sp.id}>{sp.name} (เหลือ {sp.stock_qty - Number(sp.reserved_qty)})</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="ชื่อพนักงาน"
                value={resForm.employee_name}
                onChange={(e) => { setResForm((p) => ({ ...p, employee_name: e.target.value })); setResError('') }}
                className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
              />
              <input
                type="number"
                min="1"
                placeholder="จำนวน"
                value={resForm.quantity}
                onChange={(e) => { setResForm((p) => ({ ...p, quantity: e.target.value })); setResError('') }}
                className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
              />
              {resError && <p className="text-xs text-[#DC2626]">{resError}</p>}
              {resSuccess && <p className="text-xs text-[#16A34A] font-semibold">✓ บันทึกการจองเรียบร้อยแล้ว</p>}
              <button
                onClick={submitReservation}
                disabled={resSubmitting}
                className="w-full py-2.5 bg-[#1E3A5F] text-white rounded-xl text-sm font-semibold disabled:opacity-50"
              >
                {resSubmitting ? 'กำลังบันทึก...' : 'ยืนยันการจอง'}
              </button>
            </div>

            {reservations.length > 0 && (
              <div className="mt-3 bg-white rounded-2xl shadow-sm overflow-hidden">
                <p className="px-4 pt-3 pb-2 text-xs font-semibold text-[#374151]">รายการจองล่าสุด</p>
                <div className="divide-y divide-[#E2E8F0]">
                  {reservations.slice(0, 10).map((r) => {
                    const prod = stockProducts.find((sp) => sp.id === r.product_id)
                    return (
                      <div key={r.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[#374151]">{r.employee_name}</p>
                          <p className="text-[10px] text-gray-400">{prod?.name || r.product_id}</p>
                        </div>
                        <span className="text-sm font-bold text-[#1E3A5F]">{r.quantity} ชิ้น</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
            <div className="border-t border-[#E2E8F0] my-5" />
          </div>
        )}

        {loading ? (
          <div className="text-center py-16 text-gray-400">กำลังโหลด...</div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-2xl mx-4 mt-5 p-8 text-center shadow-sm">
            <p className="text-4xl mb-3">📦</p>
            <p className="text-gray-500 font-semibold">ยังไม่มีสินค้า Pre-Order ขณะนี้</p>
            <p className="text-xs text-gray-400 mt-1">ติดตามได้ทาง LINE ของทีมไลฟ์สด</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 p-4">
            {products.map((product) => {
              const imgs = parseImages(product.image_data)
              const firstImg = imgs[0]?.t
              const urgent = isUrgentDate(product.close_date)
              return (
                <button
                  key={product.id}
                  onClick={() => openDetail(product)}
                  className="bg-white rounded-2xl shadow-sm overflow-hidden text-left active:scale-95 transition-transform"
                >
                  {firstImg ? (
                    <img
                      src={firstImg}
                      alt={product.name}
                      className="w-full aspect-square object-cover"
                    />
                  ) : (
                    <div className="w-full aspect-square bg-[#F5F6F8] flex items-center justify-center text-4xl">
                      🛍️
                    </div>
                  )}
                  <div className="p-2.5 space-y-1">
                    <p className="text-xs font-bold text-[#1E3A5F] leading-tight line-clamp-2">{product.name}</p>
                    <span className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${urgent ? 'bg-[#DC2626]/10 text-[#DC2626]' : 'bg-amber-50 text-amber-700'}`}>
                      {daysLeft(product.close_date)}
                    </span>
                    {product.release_date && (
                      <p className="text-[10px] text-[#1E3A5F]/60">วางจำหน่าย {formatReleaseDate(product.release_date)}</p>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Detail Modal (bottom sheet) */}
      {selected && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSelected(null)} />
          <div className="relative bg-white rounded-t-3xl max-h-[88vh] overflow-y-auto">
            {/* ปุ่มปิด */}
            <button
              onClick={() => setSelected(null)}
              className="absolute top-3 right-3 z-10 w-8 h-8 bg-black/10 text-[#374151] text-sm font-bold rounded-full flex items-center justify-center"
            >
              ✕
            </button>

            {/* รูป carousel */}
            {selectedImgs.length > 0 && (
              <div className="relative">
                <div
                  className="flex overflow-x-auto snap-x snap-mandatory"
                  style={{ scrollbarWidth: 'none' }}
                >
                  {selectedImgs.map((pair, i) => (
                    <div key={i} className="relative w-full shrink-0 snap-start overflow-hidden">
                      <img
                        src={pair.t}
                        alt={`${selected.name} ${i + 1}`}
                        className="w-full h-64 object-cover"
                        style={{ filter: 'blur(5px) brightness(0.92)', transform: 'scale(1.08)' }}
                      />
                      <button
                        onClick={() => downloadImage(pair.f, selected.name, i)}
                        className="absolute bottom-2 left-2 bg-black/50 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg backdrop-blur-sm flex items-center gap-1.5"
                      >
                        ⬇ บันทึกรูป
                      </button>
                    </div>
                  ))}
                </div>
                {selectedImgs.length > 1 && (
                  <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                    {selectedImgs.length} รูป
                  </div>
                )}
              </div>
            )}

            <div className="p-4 space-y-3">
              {/* ชื่อ + badge */}
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-bold text-[#1E3A5F] leading-tight">{selected.name}</h2>
                <span className={`shrink-0 text-xs font-semibold px-2 py-1 rounded-full ${isUrgentDate(selected.close_date) ? 'bg-[#DC2626]/10 text-[#DC2626]' : 'bg-amber-50 text-amber-700'}`}>
                  {daysLeft(selected.close_date)}
                </span>
              </div>

              {/* ราคา + วันปิดรับ + วันวางจำหน่าย */}
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-[#F5F6F8] rounded-xl p-3">
                  <p className="text-xs text-gray-500 mb-0.5">ราคา</p>
                  <p className="text-xl font-bold text-[#1E3A5F]">฿{formatPrice(selected.price)}</p>
                </div>
                <div className="bg-[#F5F6F8] rounded-xl p-3">
                  <p className="text-xs text-gray-500 mb-0.5">ปิดรับออเดอร์</p>
                  <p className="text-sm font-semibold text-[#374151]">{formatDate(selected.close_date)}</p>
                </div>
              </div>
              {selected.release_date && (
                <div className="bg-[#1E3A5F]/5 rounded-xl p-3">
                  <p className="text-xs text-gray-500 mb-0.5">วันวางจำหน่าย</p>
                  <p className="text-sm font-semibold text-[#1E3A5F]">{formatReleaseDate(selected.release_date)}</p>
                </div>
              )}
              <div className="bg-[#F5F6F8] rounded-xl px-3 py-2">
                <p className="text-xs text-gray-500 mb-1">รหัส SKU (ตัด stock)</p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={skuInput}
                    onChange={(e) => setSkuInput(e.target.value)}
                    placeholder="กรอกรหัส SKU"
                    className="flex-1 text-sm font-mono font-semibold text-[#374151] bg-transparent outline-none"
                  />
                  {skuInput && (
                    <button
                      onClick={() => copySku(skuInput)}
                      className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors ${copiedSku ? 'bg-[#16A34A]/10 text-[#16A34A]' : 'bg-[#1E3A5F]/10 text-[#1E3A5F]'}`}
                    >
                      {copiedSku ? '✓ คัดลอก' : 'คัดลอก'}
                    </button>
                  )}
                </div>
              </div>

              {/* รายละเอียด */}
              {selected.description && (
                <div className="bg-[#F5F6F8] rounded-xl p-3">
                  <p className="text-xs font-semibold text-gray-500 mb-1">รายละเอียด</p>
                  <p className="text-sm text-[#374151] whitespace-pre-wrap">{selected.description}</p>
                </div>
              )}

              {/* จำนวนจำกัด */}
              {selected.max_qty > 0 && (
                <div className="bg-amber-50 rounded-xl px-3 py-2">
                  <p className="text-xs font-semibold text-amber-700">จำกัด {selected.max_qty} กล่อง (ต่อพนักงาน 1 ท่าน)</p>
                </div>
              )}

              <div className="pb-2" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
