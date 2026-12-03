import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema, generateId } from '@/lib/db'

export async function GET() {
  await ensureSchema()
  const db = getDb()
  const result = await db.execute(`SELECT * FROM quiz_questions ORDER BY order_index ASC, created_at ASC`)
  return NextResponse.json(result.rows)
}

export async function POST(req: NextRequest) {
  await ensureSchema()
  const db = getDb()
  const body = await req.json()
  const { question, options, correct_index = 0, explanation = '', order_index = 0 } = body
  if (!question?.trim()) return NextResponse.json({ error: 'กรุณากรอกคำถาม' }, { status: 400 })
  if (!Array.isArray(options) || options.length < 2) return NextResponse.json({ error: 'กรุณากรอกตัวเลือกอย่างน้อย 2 ข้อ' }, { status: 400 })
  const id = generateId()
  const now = new Date().toISOString()
  await db.execute({
    sql: `INSERT INTO quiz_questions (id, question, options, correct_index, explanation, order_index, created_at) VALUES (?,?,?,?,?,?,?)`,
    args: [id, question.trim(), JSON.stringify(options), correct_index, explanation, order_index, now],
  })
  return NextResponse.json({ id })
}
