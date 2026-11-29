import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  await ensureSchema()
  const db = getDb()
  const result = await db.execute({ sql: 'SELECT image_data FROM preorder_products WHERE id=?', args: [params.id] })
  if (!result.rows[0]) return new Response(null, { status: 404 })

  const raw = result.rows[0].image_data as string
  if (!raw) return new Response(null, { status: 404 })

  try {
    // image_data คือ JSON array ของ ImgPair: [{"t":"data:...", "f":"data:..."}]
    const imgs = JSON.parse(raw)
    const first = Array.isArray(imgs) ? imgs[0] : null
    if (!first) return new Response(null, { status: 404 })

    // ใช้รูปเต็ม (f) เหมือนตอนแสดงในระบบ
    const dataUri: string = typeof first === 'string' ? first : (first.f ?? first.t ?? '')
    if (!dataUri.startsWith('data:')) return new Response(null, { status: 404 })

    // pattern เดียวกับ hr-report / live-manager-report
    const [header, base64] = dataUri.split(',')
    const contentType = header.replace('data:', '').replace(';base64', '')
    return new Response(Buffer.from(base64, 'base64'), {
      headers: { 'Content-Type': contentType, 'Cache-Control': 'public, max-age=86400' },
    })
  } catch {
    return new Response(null, { status: 500 })
  }
}
