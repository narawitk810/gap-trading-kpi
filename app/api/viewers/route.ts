import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema } from '@/lib/db'

export async function GET() {
  await ensureSchema()
  const db = getDb()
  const result = await db.execute(`SELECT name, registered_at FROM viewers ORDER BY registered_at DESC`)
  return NextResponse.json(result.rows)
}

export async function POST(req: NextRequest) {
  await ensureSchema()
  const db = getDb()
  const { name } = await req.json()
  if (!name?.trim()) return NextResponse.json({ error: 'ไม่มีชื่อ' }, { status: 400 })
  const now = new Date().toISOString()
  await db.execute({
    sql: `INSERT OR IGNORE INTO viewers (name, registered_at) VALUES (?,?)`,
    args: [name.trim(), now],
  })
  return NextResponse.json({ ok: true })
}
