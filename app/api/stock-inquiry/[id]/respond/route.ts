import { NextRequest, NextResponse } from 'next/server'
import { getDb, generateId, ensureSchema } from '@/lib/db'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const inquiryId = params.id
  let body: { responder_name?: string; quantity?: string; note?: string }
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 })
  }

  const { responder_name, quantity, note } = body
  if (!responder_name?.trim()) return NextResponse.json({ error: 'กรุณาระบุชื่อผู้นับ' }, { status: 400 })
  if (!quantity?.trim()) return NextResponse.json({ error: 'กรุณาระบุจำนวนสินค้า' }, { status: 400 })

  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
  const groupId = process.env.LINE_GROUP_ID_STOCK
  if (!token || !groupId) return NextResponse.json({ error: 'LINE ยังไม่ได้ตั้งค่า' }, { status: 500 })

  await ensureSchema()
  const db = getDb()

  const inquiryRow = await db.execute({
    sql: 'SELECT * FROM stock_inquiries WHERE id=?',
    args: [inquiryId],
  })
  const inquiry = inquiryRow.rows[0]
  if (!inquiry) return NextResponse.json({ error: 'ไม่พบคำถามนี้' }, { status: 404 })

  const responseId = generateId()
  const now = new Date().toISOString()

  await db.execute({
    sql: 'INSERT INTO stock_inquiry_responses (id, inquiry_id, responder_name, quantity, note, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    args: [responseId, inquiryId, responder_name.trim(), quantity.trim(), note?.trim() || '', now],
  })

  await db.execute({
    sql: `UPDATE stock_inquiries SET status='answered' WHERE id=?`,
    args: [inquiryId],
  })

  const noteText = note?.trim() ? note.trim() : '-'
  const lineText = `✅ ตอบกลับ Stock เร่งด่วน\n📦 สินค้า: ${inquiry.product_name}\n📊 จำนวน: ${quantity.trim()}\n👤 นับโดย: ${responder_name.trim()}\n📝 หมายเหตุ: ${noteText}`

  const res = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ to: groupId, messages: [{ type: 'text', text: lineText }] }),
  })
  if (!res.ok) {
    const lineErr = await res.text()
    return NextResponse.json({ error: `ส่ง LINE ไม่สำเร็จ (${res.status}): ${lineErr}` }, { status: 502 })
  }

  return NextResponse.json({ ok: true })
}
