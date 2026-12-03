import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema, generateId } from '@/lib/db'

export async function GET(req: NextRequest) {
  await ensureSchema()
  const db = getDb()
  const viewer_name = req.nextUrl.searchParams.get('viewer_name')
  if (viewer_name) {
    const result = await db.execute({
      sql: `SELECT * FROM quiz_attempts WHERE viewer_name=? ORDER BY completed_at DESC`,
      args: [viewer_name],
    })
    return NextResponse.json(result.rows)
  }
  const result = await db.execute(`SELECT * FROM quiz_attempts ORDER BY completed_at DESC`)
  return NextResponse.json(result.rows)
}

export async function POST(req: NextRequest) {
  await ensureSchema()
  const db = getDb()
  const { viewer_name, set_id, answers } = await req.json()
  if (!viewer_name?.trim() || !set_id?.trim() || !Array.isArray(answers)) {
    return NextResponse.json({ error: 'ข้อมูลไม่ครบ' }, { status: 400 })
  }
  const id = generateId()
  const now = new Date().toISOString()
  await db.execute({
    sql: `INSERT INTO quiz_attempts (id, viewer_name, set_id, answers, score, total, passed, completed_at) VALUES (?,?,?,?,0,0,0,?)`,
    args: [id, viewer_name.trim(), set_id.trim(), JSON.stringify(answers), now],
  })
  return NextResponse.json({ ok: true })
}
