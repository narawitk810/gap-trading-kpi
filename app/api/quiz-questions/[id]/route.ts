import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema } from '@/lib/db'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  await ensureSchema()
  const db = getDb()
  const body = await req.json()
  const { question, options, correct_index = 0, explanation = '', order_index = 0 } = body
  if (!question?.trim()) return NextResponse.json({ error: 'กรุณากรอกคำถาม' }, { status: 400 })
  if (!Array.isArray(options) || options.length < 2) return NextResponse.json({ error: 'กรุณากรอกตัวเลือกอย่างน้อย 2 ข้อ' }, { status: 400 })
  await db.execute({
    sql: `UPDATE quiz_questions SET question=?, options=?, correct_index=?, explanation=?, order_index=? WHERE id=?`,
    args: [question.trim(), JSON.stringify(options), correct_index, explanation, order_index, params.id],
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  await ensureSchema()
  const db = getDb()
  await db.execute({ sql: `DELETE FROM quiz_questions WHERE id=?`, args: [params.id] })
  return NextResponse.json({ ok: true })
}
