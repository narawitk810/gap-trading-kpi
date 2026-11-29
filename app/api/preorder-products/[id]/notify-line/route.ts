import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema } from '@/lib/db'

function fmt(d: string) {
  if (!d) return ''
  if (d === '~2m') return 'ไม่แน่นอน รอประมาณ 2 เดือน'
  if (d === '~3m') return 'ไม่แน่นอน รอประมาณ 3 เดือน'
  if (d === '~4m') return 'ไม่แน่นอน รอประมาณ 4 เดือน'
  return new Date(d).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })
}

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  await ensureSchema()
  const db = getDb()
  const result = await db.execute({ sql: 'SELECT * FROM preorder_products WHERE id=?', args: [params.id] })
  if (!result.rows[0]) return NextResponse.json({ error: 'ไม่พบสินค้า' }, { status: 404 })

  const p = result.rows[0] as unknown as {
    name: string; price: number; close_date: string; release_date: string
    image_data: string; description: string; stock_qty: number
  }

  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
  const groupId = process.env.LINE_GROUP_ID_LIVE
  if (!token || !groupId) return NextResponse.json({ error: 'LINE config missing' }, { status: 500 })

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || `https://${process.env.VERCEL_URL || 'gap-trading-kpi.vercel.app'}`
  const imageUrl = `${baseUrl}/api/preorder-products/${params.id}/image`

  const lines = [
    '🛍️ เปิด Pre-Order แล้ว!',
    '',
    `📦 ${p.name}`,
    `💰 ราคา: ฿${Number(p.price).toLocaleString('th-TH')}`,
    `⏰ ปิดรับออเดอร์: ${fmt(p.close_date)}`,
    p.release_date ? `📅 วางจำหน่าย: ${fmt(p.release_date)}` : '',
    p.description ? `\n📝 ${p.description}` : '',
    '',
    '👉 สั่งจองได้ที่ระบบ KPI → Pre-Order',
  ].filter(Boolean).join('\n')

  const messages = p.image_data
    ? [
        { type: 'image', originalContentUrl: imageUrl, previewImageUrl: imageUrl },
        { type: 'text', text: lines },
      ]
    : [{ type: 'text', text: lines }]

  const res = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ to: groupId, messages }),
  })

  if (!res.ok) {
    const err = await res.text()
    return NextResponse.json({ error: `LINE error: ${err}` }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
