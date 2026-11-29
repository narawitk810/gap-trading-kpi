'use client'
import { useState, useEffect, useCallback, Suspense } from 'react'

const ADMIN_KEY = 'GAPtrading2024admin'
const PAGE_PASSWORD = 'admin12345'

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

interface Order {
  id: string
  product_id: string
  nickname: string
  quantity: number
  phone: string
  note: string
  status: string
  created_at: string
}

interface ProductForm {
  name: string
  description: string
  price: string
  close_date: string
  release_date: string
  sku: string
  max_qty: string
  stock_qty: string
}

const emptyForm: ProductForm = { name: '', description: '', price: '', close_date: '', release_date: '', sku: '', max_qty: '0', stock_qty: '0' }

type ImgPair = { t: string; f: string }

function parseImages(raw: string): ImgPair[] {
  if (!raw) return []
  try {
    const p = JSON.parse(raw)
    if (!Array.isArray(p)) return [{ t: raw, f: raw }]
    return p.map((item) => (typeof item === 'string' ? { t: item, f: item } : (item as ImgPair)))
  } catch { return raw ? [{ t: raw, f: raw }] : [] }
}

function AdminContent() {
  const [authed, setAuthed] = useState(false)
  const [passwordInput, setPasswordInput] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const [tab, setTab] = useState<'products' | 'orders'>('products')
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filterProductId, setFilterProductId] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<ProductForm>(emptyForm)
  const [formErrors, setFormErrors] = useState<Partial<ProductForm>>({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [images, setImages] = useState<ImgPair[]>([])
  const [fileKey, setFileKey] = useState(0)
  const [compressing, setCompressing] = useState(false)

  function handleLogin() {
    if (passwordInput === PAGE_PASSWORD) {
      setAuthed(true)
    } else {
      setPasswordError('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่')
    }
  }

  const loadProducts = useCallback(async () => {
    const res = await fetch(`/api/preorder-products?key=${ADMIN_KEY}`)
    if (res.ok) setProducts(await res.json())
  }, [])

  const loadOrders = useCallback(async () => {
    const url = filterProductId
      ? `/api/preorder-orders?key=${ADMIN_KEY}&product_id=${filterProductId}`
      : `/api/preorder-orders?key=${ADMIN_KEY}`
    const res = await fetch(url)
    if (res.ok) setOrders(await res.json())
  }, [filterProductId])

  useEffect(() => {
    if (!authed) return
    Promise.all([loadProducts(), loadOrders()]).finally(() => setLoading(false))
  }, [authed, loadProducts, loadOrders])

  useEffect(() => {
    if (!authed) return
    loadOrders()
  }, [filterProductId, authed, loadOrders])

  function compressToDataURL(img: HTMLImageElement, maxPx: number, quality: number): string {
    let { width, height } = img
    if (width > maxPx || height > maxPx) {
      if (width > height) { height = Math.round((height * maxPx) / width); width = maxPx }
      else { width = Math.round((width * maxPx) / height); height = maxPx }
    }
    const canvas = document.createElement('canvas')
    canvas.width = width; canvas.height = height
    canvas.getContext('2d')!.drawImage(img, 0, 0, width, height)
    return canvas.toDataURL('image/jpeg', quality)
  }

  function compressImage(file: File): Promise<ImgPair> {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = (ev) => {
        const img = new Image()
        img.onload = () => {
          resolve({
            f: compressToDataURL(img, 1200, 0.78),
            t: compressToDataURL(img, 40, 0.5),
          })
        }
        img.src = ev.target?.result as string
      }
      reader.readAsDataURL(file)
    })
  }

  async function handleAddImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setCompressing(true)
    try {
      const pair = await compressImage(file)
      setImages((prev) => [...prev, pair].slice(0, 10))
    } finally {
      setCompressing(false)
      setFileKey((k) => k + 1)
    }
  }

  function openAdd() {
    setForm(emptyForm)
    setImages([])
    setFileKey(0)
    setEditingId(null)
    setFormErrors({})
    setSaveError('')
    setShowForm(true)
  }

  function openEdit(p: Product) {
    setForm({
      name: p.name,
      description: p.description,
      price: String(p.price),
      close_date: p.close_date,
      release_date: p.release_date || '',
      sku: p.sku || '',
      max_qty: String(p.max_qty),
      stock_qty: String(p.stock_qty ?? 0),
    })
    setImages(parseImages(p.image_data))
    setFileKey(0)
    setEditingId(p.id)
    setFormErrors({})
    setSaveError('')
    setShowForm(true)
    fetch(`/api/preorder-products/${p.id}`)
      .then((r) => r.json())
      .then((full: Product) => setImages(parseImages(full.image_data)))
      .catch(() => {})
  }

  function validateForm(): boolean {
    const e: Partial<ProductForm> = {}
    if (!form.name.trim()) e.name = 'กรุณากรอกชื่อสินค้า'
    if (!form.close_date.trim()) e.close_date = 'กรุณาระบุวันปิดรับ'
    if (!form.price.trim() || isNaN(Number(form.price))) e.price = 'กรุณากรอกราคา'
    setFormErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSave() {
    if (!validateForm()) return
    setSaving(true)
    setSaveError('')
    try {
      const body = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        close_date: form.close_date,
        release_date: form.release_date.trim(),
        sku: form.sku.trim(),
        max_qty: Number(form.max_qty) || 0,
        stock_qty: Number(form.stock_qty) || 0,
        image_data: images.length > 0 ? JSON.stringify(images) : '',
      }
      const url = editingId
        ? `/api/preorder-products/${editingId}?key=${ADMIN_KEY}`
        : `/api/preorder-products?key=${ADMIN_KEY}`
      const res = await fetch(url, {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { setSaveError(data.error || 'เกิดข้อผิดพลาด'); return }
      setShowForm(false)
      await loadProducts()
    } catch {
      setSaveError('เกิดข้อผิดพลาด กรุณาลองใหม่')
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(p: Product) {
    await fetch(`/api/preorder-products/${p.id}?key=${ADMIN_KEY}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: p.is_active ? 0 : 1 }),
    })
    await loadProducts()
  }

  async function deleteProduct(p: Product) {
    if (!confirm(`ลบ "${p.name}" และออเดอร์ทั้งหมดของสินค้านี้?`)) return
    await fetch(`/api/preorder-products/${p.id}?key=${ADMIN_KEY}`, { method: 'DELETE' })
    await loadProducts()
    await loadOrders()
  }

  function formatDate(d: string) {
    return new Date(d).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  function formatDateTime(d: string) {
    return new Date(d).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  }

  function getProductName(id: string) {
    return products.find((p) => p.id === id)?.name || id
  }

  function orderSummary() {
    const filtered = filterProductId ? orders.filter((o) => o.product_id === filterProductId) : orders
    const byProduct: Record<string, number> = {}
    filtered.forEach((o) => {
      if (o.status !== 'cancelled') byProduct[o.product_id] = (byProduct[o.product_id] || 0) + o.quantity
    })
    return byProduct
  }

  // หน้าใส่รหัสผ่าน
  if (!authed) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl p-8 shadow-sm max-w-sm w-full space-y-4">
          <p className="text-4xl text-center">🔒</p>
          <p className="font-bold text-[#1E3A5F] text-lg text-center">Pre-Order Admin</p>
          <p className="text-sm text-gray-400 text-center">กรุณาใส่รหัสผ่านเพื่อเข้าใช้งาน</p>
          <div>
            <input
              type="password"
              placeholder="ใส่รหัสผ่าน"
              value={passwordInput}
              onChange={(e) => { setPasswordInput(e.target.value); setPasswordError('') }}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              className={`w-full border rounded-xl px-3 py-3 text-sm outline-none focus:border-[#1E3A5F] transition-colors ${passwordError ? 'border-[#DC2626]' : 'border-[#E2E8F0]'}`}
            />
            {passwordError && <p className="text-xs text-[#DC2626] mt-1.5">{passwordError}</p>}
          </div>
          <button
            onClick={handleLogin}
            className="w-full bg-[#1E3A5F] text-white font-bold py-3 rounded-xl active:opacity-80 transition-opacity"
          >
            เข้าสู่ระบบ
          </button>
        </div>
      </div>
    )
  }

  if (loading) {
    return <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center text-gray-400">กำลังโหลด...</div>
  }

  const summary = orderSummary()

  return (
    <div className="min-h-screen bg-[#F5F6F8]">
      {/* Header */}
      <div className="bg-[#1E3A5F] text-white px-4 pt-10 pb-5">
        <p className="text-xs opacity-60 mb-1">GAP TRADING · Admin</p>
        <h1 className="text-xl font-bold">จัดการ Pre-Order</h1>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-[#E2E8F0] px-4">
        <div className="flex gap-0 max-w-lg mx-auto">
          {(['products', 'orders'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors ${tab === t ? 'border-[#1E3A5F] text-[#1E3A5F]' : 'border-transparent text-gray-400'}`}
            >
              {t === 'products' ? `สินค้า (${products.length})` : `ออเดอร์ (${orders.filter((o) => o.status !== 'cancelled').length})`}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 max-w-4xl mx-auto">
        {/* Products Tab */}
        {tab === 'products' && (
          <div className="space-y-3">
            <button
              onClick={openAdd}
              className="w-full bg-[#1E3A5F] text-white font-bold py-3 rounded-2xl flex items-center justify-center gap-2 active:opacity-80"
            >
              <span className="text-lg">+</span> เพิ่มสินค้า Pre-Order
            </button>

            {products.length === 0 && (
              <div className="bg-white rounded-2xl p-8 text-center text-gray-400 shadow-sm">
                <p className="text-3xl mb-2">📦</p>
                <p>ยังไม่มีสินค้า</p>
              </div>
            )}

            {products.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm min-w-[680px]">
                    <thead>
                      <tr className="bg-[#F5F6F8] text-xs text-gray-500 font-semibold">
                        <th className="text-left px-3 py-3 w-14">ภาพ</th>
                        <th className="text-left px-3 py-3">ชื่อสินค้า / SKU</th>
                        <th className="text-right px-3 py-3">ราคา</th>
                        <th className="text-center px-3 py-3">ปิดรับ</th>
                        <th className="text-center px-3 py-3">วางจำหน่าย</th>
                        <th className="text-center px-3 py-3">สั่งแล้ว</th>
                        <th className="text-center px-3 py-3">สถานะ</th>
                        <th className="text-center px-3 py-3">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((p, idx) => (
                        <tr key={p.id} className={`border-t border-[#E2E8F0] ${!p.is_active ? 'opacity-50' : ''} ${idx % 2 === 1 ? 'bg-[#FAFBFC]' : 'bg-white'}`}>
                          <td className="px-3 py-2.5 w-14">
                            {parseImages(p.image_data)[0]
                              ? <img src={parseImages(p.image_data)[0].f} alt={p.name} className="w-11 h-11 object-cover rounded-xl" />
                              : <div className="w-11 h-11 bg-[#F5F6F8] rounded-xl flex items-center justify-center text-lg">🛍️</div>
                            }
                          </td>
                          <td className="px-3 py-2.5 max-w-[200px]">
                            <p className="font-bold text-[#1E3A5F] text-sm leading-tight truncate">{p.name}</p>
                            {p.sku && <p className="text-xs font-mono text-[#1E3A5F]/50 mt-0.5 truncate">SKU: {p.sku}</p>}
                            {p.max_qty > 0 && <p className="text-xs text-gray-400 mt-0.5">จำกัด {p.max_qty} ชิ้น</p>}
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold text-[#374151] whitespace-nowrap">
                            ฿{p.price.toLocaleString('th-TH')}
                          </td>
                          <td className="px-3 py-2.5 text-center text-xs text-gray-500 whitespace-nowrap">
                            {formatDate(p.close_date)}
                          </td>
                          <td className="px-3 py-2.5 text-center text-xs text-gray-500 whitespace-nowrap">
                            {p.release_date ? formatDate(p.release_date) : <span className="text-gray-300">-</span>}
                          </td>
                          <td className="px-3 py-2.5 text-center text-xs font-semibold text-amber-600">
                            {summary[p.id] ? `${summary[p.id]} ชิ้น` : <span className="text-gray-300">-</span>}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                              {p.is_active ? 'เปิด' : 'ปิด'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => openEdit(p)} className="text-xs font-semibold text-[#1E3A5F] px-2.5 py-1 rounded-lg hover:bg-[#1E3A5F]/5 transition-colors">
                                แก้ไข
                              </button>
                              <button onClick={() => toggleActive(p)} className={`text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors ${p.is_active ? 'text-amber-600 hover:bg-amber-50' : 'text-[#16A34A] hover:bg-green-50'}`}>
                                {p.is_active ? 'ปิดรับ' : 'เปิดรับ'}
                              </button>
                              <button onClick={() => deleteProduct(p)} className="text-xs font-semibold text-[#DC2626] px-2.5 py-1 rounded-lg hover:bg-[#DC2626]/5 transition-colors">
                                ลบ
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Orders Tab */}
        {tab === 'orders' && (
          <div className="space-y-3">
            {/* Summary */}
            {Object.keys(summary).length > 0 && (
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <p className="text-xs font-bold text-[#374151] mb-2">สรุปออเดอร์</p>
                <div className="space-y-1">
                  {Object.entries(summary).map(([pid, qty]) => (
                    <div key={pid} className="flex justify-between text-sm">
                      <span className="text-gray-600">{getProductName(pid)}</span>
                      <span className="font-bold text-[#1E3A5F]">{qty} ชิ้น</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Filter */}
            <div>
              <select
                value={filterProductId}
                onChange={(e) => setFilterProductId(e.target.value)}
                className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm bg-white outline-none focus:border-[#1E3A5F]"
              >
                <option value="">ทุกสินค้า</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {orders.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-gray-400 shadow-sm">
                <p className="text-3xl mb-2">📋</p>
                <p>ยังไม่มีออเดอร์</p>
              </div>
            ) : (
              orders.map((o) => (
                <div key={o.id} className={`bg-white rounded-2xl p-4 shadow-sm ${o.status === 'cancelled' ? 'opacity-50' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#1E3A5F] text-sm">{o.nickname}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{getProductName(o.product_id)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-[#1E3A5F] text-sm">{o.quantity} ชิ้น</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${o.status === 'cancelled' ? 'bg-gray-100 text-gray-500' : o.status === 'confirmed' ? 'bg-green-100 text-green-700' : 'bg-amber-50 text-amber-700'}`}>
                        {o.status === 'cancelled' ? 'ยกเลิก' : o.status === 'confirmed' ? 'ยืนยัน' : 'รอดำเนินการ'}
                      </span>
                    </div>
                  </div>
                  {(o.phone || o.note) && (
                    <div className="mt-2 pt-2 border-t border-[#E2E8F0] text-xs text-gray-500 space-y-0.5">
                      {o.phone && <p>📞 {o.phone}</p>}
                      {o.note && <p>📝 {o.note}</p>}
                    </div>
                  )}
                  <p className="text-xs text-gray-400 mt-2">{formatDateTime(o.created_at)}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Product Form — full screen */}
      {showForm && (
        <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain" style={{ WebkitOverflowScrolling: 'touch' }}>
          <div className="min-h-full bg-[#F5F6F8]">
          <div className="bg-[#1E3A5F] text-white px-4 pt-10 pb-4 flex items-center justify-between">
            <p className="font-bold text-lg">{editingId ? 'แก้ไขสินค้า' : 'เพิ่มสินค้าใหม่'}</p>
            <button onClick={() => setShowForm(false)} className="text-white/70 hover:text-white p-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="max-w-md mx-auto">

            <div className="p-4 space-y-3">
              {saveError && (
                <div className="bg-[#DC2626]/10 text-[#DC2626] text-sm px-3 py-2 rounded-xl">{saveError}</div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">ชื่อสินค้า <span className="text-[#DC2626]">*</span></label>
                <input type="text" value={form.name} onChange={(e) => { setForm((p) => ({ ...p, name: e.target.value })); setFormErrors((p) => ({ ...p, name: '' })) }}
                  className={`w-full border rounded-xl px-3 py-2 text-sm outline-none focus:border-[#1E3A5F] ${formErrors.name ? 'border-[#DC2626]' : 'border-[#E2E8F0]'}`} placeholder="ชื่อสินค้า" />
                {formErrors.name && <p className="text-xs text-[#DC2626] mt-1">{formErrors.name}</p>}
              </div>

              <div className="bg-[#1E3A5F] rounded-2xl p-3">
                <label className="block text-sm font-bold text-white mb-2">📦 จำนวน stock ที่เปิดพรี <span className="text-xs font-normal text-white/70">(สำหรับพนักงานจอง)</span></label>
                <input type="number" min="0" value={form.stock_qty} onChange={(e) => setForm((p) => ({ ...p, stock_qty: e.target.value }))}
                  className="w-full border border-white/30 bg-white rounded-xl px-3 py-2.5 text-sm outline-none focus:border-white" placeholder="0" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">รหัส SKU <span className="text-gray-400 font-normal">(สำหรับตัด stock)</span></label>
                <input type="text" value={form.sku} onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                  className="w-full border border-[#E2E8F0] bg-white rounded-xl px-3 py-2 text-sm outline-none focus:border-[#1E3A5F]" placeholder="เช่น SKU-001, BK-XL-RED" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">ราคา (บาท) <span className="text-[#DC2626]">*</span></label>
                <input type="number" min="0" value={form.price} onChange={(e) => { setForm((p) => ({ ...p, price: e.target.value })); setFormErrors((p) => ({ ...p, price: '' })) }}
                  className={`w-full border rounded-xl px-3 py-2 text-sm outline-none focus:border-[#1E3A5F] ${formErrors.price ? 'border-[#DC2626]' : 'border-[#E2E8F0]'}`} placeholder="0" />
                {formErrors.price && <p className="text-xs text-[#DC2626] mt-1">{formErrors.price}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">วันปิดรับออเดอร์ <span className="text-[#DC2626]">*</span></label>
                <input type="date" value={form.close_date} onChange={(e) => { setForm((p) => ({ ...p, close_date: e.target.value })); setFormErrors((p) => ({ ...p, close_date: '' })) }}
                  className={`w-full border rounded-xl px-3 py-2 text-sm outline-none focus:border-[#1E3A5F] ${formErrors.close_date ? 'border-[#DC2626]' : 'border-[#E2E8F0]'}`} />
                {formErrors.close_date && <p className="text-xs text-[#DC2626] mt-1">{formErrors.close_date}</p>}
              </div>

              <div className="bg-[#1E3A5F]/8 border border-[#1E3A5F]/20 rounded-2xl p-3">
                <label className="block text-sm font-bold text-[#1E3A5F] mb-2">📅 วันวางจำหน่าย</label>
                {!['~2m','~3m','~4m'].includes(form.release_date) && (
                  <input type="date" value={form.release_date} onChange={(e) => setForm((p) => ({ ...p, release_date: e.target.value }))}
                    className="w-full border border-[#1E3A5F]/30 bg-white rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#1E3A5F] mb-2" />
                )}
                <div className="space-y-1.5 mt-1">
                  {(['~2m','~3m','~4m'] as const).map((val) => {
                    const lbl = val === '~2m' ? 'ไม่แน่นอน รอประมาณ 2 เดือน' : val === '~3m' ? 'ไม่แน่นอน รอประมาณ 3 เดือน' : 'ไม่แน่นอน รอประมาณ 4 เดือน'
                    return (
                      <label key={val} className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={form.release_date === val}
                          onChange={() => setForm((p) => ({ ...p, release_date: p.release_date === val ? '' : val }))}
                          className="w-4 h-4 accent-[#1E3A5F]" />
                        <span className="text-xs text-[#374151]">{lbl}</span>
                      </label>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">จำกัดจำนวน (0=ไม่จำกัด)</label>
                <input type="number" min="0" value={form.max_qty} onChange={(e) => setForm((p) => ({ ...p, max_qty: e.target.value }))}
                  className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2 text-sm outline-none focus:border-[#1E3A5F]" placeholder="0" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">รายละเอียด</label>
                <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  rows={2} className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2 text-sm outline-none focus:border-[#1E3A5F] resize-none" placeholder="รายละเอียดเพิ่มเติม" />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#374151]">รูปสินค้า</label>
                  <span className="text-[10px] text-gray-400">{images.length}/10 รูป</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {images.map((pair, i) => (
                    <div key={i} className="relative aspect-square">
                      <img src={pair.f} alt={`รูป ${i + 1}`} className="w-full h-full object-cover rounded-xl" />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 w-5 h-5 bg-white/90 text-[#DC2626] text-xs font-bold rounded-full shadow flex items-center justify-center"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  {images.length < 10 && (
                    <label className={`aspect-square border-2 border-dashed border-[#E2E8F0] rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${compressing ? 'opacity-50' : 'text-gray-400 hover:border-[#1E3A5F]/30'}`}>
                      <input key={fileKey} type="file" accept="image/*" onChange={handleAddImage} className="hidden" disabled={compressing} />
                      <span className="text-xl leading-none">{compressing ? '⏳' : '+'}</span>
                      <span className="text-[10px]">{compressing ? 'กำลังบีบ...' : 'เพิ่มรูป'}</span>
                    </label>
                  )}
                </div>
              </div>

              <button onClick={handleSave} disabled={saving}
                className="w-full bg-[#1E3A5F] text-white font-bold py-3 rounded-xl disabled:opacity-60 active:opacity-80">
                {saving ? 'กำลังบันทึก...' : editingId ? 'บันทึกการแก้ไข' : 'เพิ่มสินค้า'}
              </button>
              <div className="pb-8" />
            </div>
          </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function PreorderAdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center text-gray-400">กำลังโหลด...</div>}>
      <AdminContent />
    </Suspense>
  )
}
