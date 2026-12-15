import { NextRequest, NextResponse } from 'next/server'
import { getDb, generateId, ensureSchema } from '@/lib/db'

const BASE_URL = 'https://gap-trading-kpi.vercel.app'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  await ensureSchema()
  const db = getDb()

  if (searchParams.get('list') === '1') {
    const rows = await db.execute(
      `SELECT i.id, i.inquirer_nickname, i.product_name, i.note, i.status, i.image_data, i.created_at,
              COUNT(r.id) AS response_count,
              MAX(r.responder_name) AS responder_name,
              MAX(r.quantity) AS quantity,
              MAX(r.note) AS response_note
       FROM stock_inquiries i
       LEFT JOIN stock_inquiry_responses r ON r.inquiry_id = i.id
       GROUP BY i.id
       ORDER BY i.created_at DESC LIMIT 30`
    )
    return NextResponse.json(rows.rows)
  }

  const id = searchParams.get('id')
  if (!id) return new Response(null, { status: 404 })

  const inquiryRow = await db.execute({
    sql: 'SELECT * FROM stock_inquiries WHERE id=?',
    args: [id],
  })
  if (!inquiryRow.rows[0]) return new Response(null, { status: 404 })

  // serve image bytes when ?img=1
  if (searchParams.get('img') === '1') {
    const dataUri = inquiryRow.rows[0].image_data as string | undefined
    if (!dataUri) return new Response(null, { status: 404 })
    const [header, base64] = dataUri.split(',')
    const contentType = header.replace('data:', '').replace(';base64', '')
    return new Response(Buffer.from(base64, 'base64'), {
      headers: { 'Content-Type': contentType, 'Cache-Control': 'public, max-age=86400' },
    })
  }

  const responsesRow = await db.execute({
    sql: 'SELECT * FROM stock_inquiry_responses WHERE inquiry_id=? ORDER BY created_at ASC',
    args: [id],
  })

  return NextResponse.json({ inquiry: inquiryRow.rows[0], responses: responsesRow.rows })
}

export async function POST(request: NextRequest) {
  let body: { inquirer_nickname?: string; product_name?: string; note?: string; image_data?: string }
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 })
  }

  const { inquirer_nickname, product_name, note, image_data } = body
  if (!inquirer_nickname?.trim()) return NextResponse.json({ error: 'กรุณาระบุชื่อผู้สอบถาม' }, { status: 400 })
  if (!product_name?.trim()) return NextResponse.json({ error: 'กรุณาระบุชื่อสินค้า' }, { status: 400 })

  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
  const groupId = process.env.LINE_GROUP_ID_STOCK
  if (!token || !groupId) return NextResponse.json({ error: 'LINE ยังไม่ได้ตั้งค่า' }, { status: 500 })

  await ensureSchema()
  const db = getDb()
  const id = generateId()
  const now = new Date().toISOString()

  await db.execute({
    sql: 'INSERT INTO stock_inquiries (id, inquirer_nickname, product_name, note, status, image_data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    args: [id, inquirer_nickname.trim(), product_name.trim(), note?.trim() || '', 'pending', image_data || '', now],
  })

  const noteText = note?.trim() ? note.trim() : '-'
  const responseUrl = `${BASE_URL}/stock-response/${id}`
  const lineText = `🔍 สอบถาม Stock เร่งด่วน\n📦 สินค้า: ${product_name.trim()}\n👤 ผู้สอบถาม: ${inquirer_nickname.trim()}\n📝 หมายเหตุ: ${noteText}\n\n📲 กรอกจำนวนได้ที่:\n${responseUrl}`

  const messages: object[] = []
  if (image_data?.startsWith('data:')) {
    const imgUrl = `${BASE_URL}/api/stock-inquiry?id=${id}&img=1`
    messages.push({ type: 'image', originalContentUrl: imgUrl, previewImageUrl: imgUrl })
  }
  messages.push({ type: 'text', text: lineText })

  const res = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ to: groupId, messages }),
  })
  if (!res.ok) {
    const lineErr = await res.text()
    return NextResponse.json({ error: `ส่ง LINE ไม่สำเร็จ (${res.status}): ${lineErr}` }, { status: 502 })
  }

  return NextResponse.json({ ok: true, id })
}
