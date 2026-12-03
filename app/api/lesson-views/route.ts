import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema, generateId } from '@/lib/db'

export async function GET(req: NextRequest) {
  await ensureSchema()
  const db = getDb()
  const viewer_name = req.nextUrl.searchParams.get('viewer_name')
  if (viewer_name) {
    const result = await db.execute({
      sql: `SELECT lesson_id FROM lesson_views WHERE viewer_name=?`,
      args: [viewer_name],
    })
    return NextResponse.json(result.rows.map((r) => r.lesson_id))
  }
  const result = await db.execute(`SELECT * FROM lesson_views ORDER BY completed_at DESC`)
  return NextResponse.json(result.rows)
}

export async function POST(req: NextRequest) {
  await ensureSchema()
  const db = getDb()
  const { lesson_id, viewer_name } = await req.json()
  if (!lesson_id || !viewer_name?.trim()) return NextResponse.json({ error: 'ข้อมูลไม่ครบ' }, { status: 400 })
  const id = generateId()
  const now = new Date().toISOString()
  await db.execute({
    sql: `INSERT OR IGNORE INTO lesson_views (id, lesson_id, viewer_name, completed_at) VALUES (?,?,?,?)`,
    args: [id, lesson_id, viewer_name.trim(), now],
  })
  return NextResponse.json({ ok: true })
}
