import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema, generateId } from '@/lib/db'

export async function GET() {
  await ensureSchema()
  const db = getDb()
  const result = await db.execute(`SELECT * FROM quiz_sets ORDER BY order_index ASC, created_at ASC`)
  return NextResponse.json(result.rows)
}

export async function POST(req: NextRequest) {
  await ensureSchema()
  const db = getDb()
  const body = await req.json()
  const { title, description = '', order_index = 0 } = body
  if (!title?.trim()) return NextResponse.json({ error: 'กรุณากรอกชื่อชุดข้อสอบ' }, { status: 400 })
  const id = generateId()
  const now = new Date().toISOString()
  await db.execute({
    sql: `INSERT INTO quiz_sets (id, title, description, order_index, created_at) VALUES (?,?,?,?,?)`,
    args: [id, title.trim(), description, order_index, now],
  })
  return NextResponse.json({ id })
}
