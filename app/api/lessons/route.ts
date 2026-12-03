import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema, generateId } from '@/lib/db'

export async function GET() {
  await ensureSchema()
  const db = getDb()
  const result = await db.execute(`SELECT * FROM lessons ORDER BY order_index ASC, created_at ASC`)
  return NextResponse.json(result.rows)
}

export async function POST(req: NextRequest) {
  await ensureSchema()
  const db = getDb()
  const body = await req.json()
  const { title, description = '', video_url = '', order_index = 0, is_active = 1, extra_links = [], category = '' } = body
  if (!title?.trim()) return NextResponse.json({ error: 'กรุณากรอกชื่อบทเรียน' }, { status: 400 })
  const id = generateId()
  const now = new Date().toISOString()
  await db.execute({
    sql: `INSERT INTO lessons (id, title, description, video_url, order_index, is_active, extra_links, category, created_at) VALUES (?,?,?,?,?,?,?,?,?)`,
    args: [id, title.trim(), description, video_url, order_index, is_active ? 1 : 0, JSON.stringify(extra_links), category, now],
  })
  return NextResponse.json({ id })
}
