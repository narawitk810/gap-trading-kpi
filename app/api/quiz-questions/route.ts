import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema, generateId } from '@/lib/db'

export async function GET(req: NextRequest) {
  await ensureSchema()
  const db = getDb()
  const setId = req.nextUrl.searchParams.get('set_id')
  if (setId) {
    const result = await db.execute({
      sql: `SELECT * FROM quiz_questions WHERE set_id=? ORDER BY order_index ASC, created_at ASC`,
      args: [setId],
    })
    return NextResponse.json(result.rows)
  }
  const result = await db.execute(`SELECT * FROM quiz_questions ORDER BY order_index ASC, created_at ASC`)
  return NextResponse.json(result.rows)
}

export async function POST(req: NextRequest) {
  await ensureSchema()
  const db = getDb()
  const body = await req.json()
  const { set_id, question, order_index = 0 } = body
  if (!set_id?.trim()) return NextResponse.json({ error: 'กรุณาระบุชุดข้อสอบ' }, { status: 400 })
  if (!question?.trim()) return NextResponse.json({ error: 'กรุณากรอกคำถาม' }, { status: 400 })
  const id = generateId()
  const now = new Date().toISOString()
  await db.execute({
    sql: `INSERT INTO quiz_questions (id, set_id, question, order_index, created_at) VALUES (?,?,?,?,?)`,
    args: [id, set_id.trim(), question.trim(), order_index, now],
  })
  return NextResponse.json({ id })
}
