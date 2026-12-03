import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema } from '@/lib/db'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  await ensureSchema()
  const db = getDb()
  const body = await req.json()
  const { title, description = '', video_url = '', order_index = 0, is_active = 1, extra_links = [], category = '' } = body
  if (!title?.trim()) return NextResponse.json({ error: 'กรุณากรอกชื่อบทเรียน' }, { status: 400 })
  await db.execute({
    sql: `UPDATE lessons SET title=?, description=?, video_url=?, order_index=?, is_active=?, extra_links=?, category=? WHERE id=?`,
    args: [title.trim(), description, video_url, order_index, is_active ? 1 : 0, JSON.stringify(extra_links), category, params.id],
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  await ensureSchema()
  const db = getDb()
  await db.execute({ sql: `DELETE FROM lessons WHERE id=?`, args: [params.id] })
  await db.execute({ sql: `DELETE FROM lesson_views WHERE lesson_id=?`, args: [params.id] })
  return NextResponse.json({ ok: true })
}
