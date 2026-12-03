import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema } from '@/lib/db'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  await ensureSchema()
  const db = getDb()
  const body = await req.json()
  const { title, description = '', order_index = 0 } = body
  if (!title?.trim()) return NextResponse.json({ error: 'กรุณากรอกชื่อชุดข้อสอบ' }, { status: 400 })
  await db.execute({
    sql: `UPDATE quiz_sets SET title=?, description=?, order_index=? WHERE id=?`,
    args: [title.trim(), description, order_index, params.id],
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  await ensureSchema()
  const db = getDb()
  await db.execute({ sql: `DELETE FROM quiz_sets WHERE id=?`, args: [params.id] })
  await db.execute({ sql: `DELETE FROM quiz_questions WHERE set_id=?`, args: [params.id] })
  return NextResponse.json({ ok: true })
}
