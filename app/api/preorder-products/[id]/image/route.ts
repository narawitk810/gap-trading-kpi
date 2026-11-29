import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  await ensureSchema()
  const db = getDb()
  const result = await db.execute({ sql: 'SELECT image_data FROM preorder_products WHERE id=?', args: [params.id] })
  if (!result.rows[0]) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const raw = result.rows[0].image_data as string
  if (!raw) return NextResponse.json({ error: 'No image' }, { status: 404 })

  try {
    const imgs = JSON.parse(raw)
    const first = Array.isArray(imgs) ? (imgs[0] ?? '') : raw
    const base64Str: string = typeof first === 'string' ? first : (first.f ?? first.t ?? '')
    const dataStr = base64Str.replace(/^data:image\/\w+;base64,/, '')
    const buf = Buffer.from(dataStr, 'base64')
    return new NextResponse(buf, {
      headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400' },
    })
  } catch {
    return NextResponse.json({ error: 'Invalid image' }, { status: 500 })
  }
}
