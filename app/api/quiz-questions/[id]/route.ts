import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema } from '@/lib/db'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  await ensureSchema()
  const db = getDb()
  const body = await req.json()
  const { question, order_index = 0 } = body
  if (!question?.trim()) return NextResponse.json({ error: 'กรุณากรอกคำถาม' }, { status: 400 })
  await db.execute({
    sql: `UPDATE quiz_questions SET question=?, order_index=? WHERE id=?`,
    args: [question.trim(), order_index, params.id],
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  await ensureSchema()
  const db = getDb()
  await db.execute({ sql: `DELETE FROM quiz_questions WHERE id=?`, args: [params.id] })
  return NextResponse.json({ ok: true })
}
