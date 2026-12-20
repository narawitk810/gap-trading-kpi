import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema } from '@/lib/db'

export async function POST(request: NextRequest) {
  let body: { id?: string }
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 })
  }

  const { id } = body
  if (!id) return NextResponse.json({ error: 'กรุณาระบุ id' }, { status: 400 })

  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
  const groupId = process.env.LINE_GROUP_ID_LIVE
  if (!token || !groupId) return NextResponse.json({ error: 'LINE ยังไม่ได้ตั้งค่า' }, { status: 500 })

  await ensureSchema()
  const db = getDb()
  const row = await db.execute({
    sql: 'SELECT product_name, urgent_promo, image_data FROM stock_arrivals WHERE id = ?',
    args: [id],
  })

  const r = row.rows[0]
  if (!r) return NextResponse.json({ error: 'ไม่พบสินค้า' }, { status: 404 })

  const productName = r.product_name as string
  const urgentPromo = r.urgent_promo as string
  const imageData = r.image_data as string | null

  if (!urgentPromo?.trim()) return NextResponse.json({ error: 'ยังไม่มีโปรเร่งด่วน' }, { status: 400 })

  // Build image URL
  let imageUrl: string | null = null
  if (imageData) {
    if (imageData.startsWith('https://')) {
      imageUrl = imageData
    } else {
      const host = request.headers.get('host') ?? ''
      const proto = host.includes('localhost') ? 'http' : 'https'
      imageUrl = `${proto}://${host}/api/stock-arrival?image_id=${id}`
    }
  }

  const lineText = `🔥 โปรเร่งด่วน!\n📦 สินค้า: ${productName}\n──────────────\n${urgentPromo.trim()}`

  const messages: object[] = []
  if (imageUrl) {
    messages.push({ type: 'image', originalContentUrl: imageUrl, previewImageUrl: imageUrl })
  }
  messages.push({ type: 'text', text: lineText })

  const res = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ to: groupId, messages }),
  })

  if (!res.ok) {
    const err = await res.text()
    return NextResponse.json({ error: `ส่ง LINE ไม่สำเร็จ: ${err}` }, { status: 502 })
  }

  return NextResponse.json({ ok: true })
}
