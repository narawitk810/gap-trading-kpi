import { NextRequest, NextResponse } from 'next/server'
import { getDb, generateId, ensureSchema } from '@/lib/db'

const BASE_URL = 'https://gap-trading-kpi.vercel.app'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  await ensureSchema()
  const db = getDb()

  if (searchParams.get('list') === '1') {
    const nickname = searchParams.get('nickname') || ''
    const result = await db.execute({
      sql: `SELECT id, created_at FROM live_manager_reports WHERE nickname=? AND source='hr' ORDER BY created_at DESC LIMIT 50`,
      args: [nickname],
    })
    return NextResponse.json(result.rows)
  }

  const id = searchParams.get('id')
  if (!id) return new Response(null, { status: 404 })
  const row = await db.execute({ sql: 'SELECT image_data FROM live_manager_reports WHERE id=?', args: [id] })
  const dataUri = row.rows[0]?.image_data as string | undefined
  if (!dataUri) return new Response(null, { status: 404 })
  if (dataUri.startsWith('https://')) return Response.redirect(dataUri, 302)
  const [header, base64] = dataUri.split(',')
  const contentType = header.replace('data:', '').replace(';base64', '')
  return new Response(Buffer.from(base64, 'base64'), {
    headers: { 'Content-Type': contentType, 'Cache-Control': 'public, max-age=86400' },
  })
}

export async function POST(request: NextRequest) {
  let body: { images?: string[]; imageBase64?: string; nickname?: string }
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 })
  }

  const images: string[] = body.images?.length
    ? body.images
    : body.imageBase64?.startsWith('data:')
      ? [body.imageBase64]
      : []

  if (images.length === 0) return NextResponse.json({ error: 'กรุณาแนบรูปก่อน' }, { status: 400 })
  if (images.length > 4) return NextResponse.json({ error: 'แนบได้สูงสุด 4 รูป' }, { status: 400 })

  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
  const groupId = process.env.LINE_GROUP_ID_MANAGEMENT
  if (!token || !groupId) return NextResponse.json({ error: 'LINE ยังไม่ได้ตั้งค่า' }, { status: 500 })

  await ensureSchema()
  const db = getDb()
  const now = new Date().toISOString()
  const nicknameVal = body.nickname?.trim() || ''

  const imageUrls: string[] = []
  for (const imgData of images) {
    const id = generateId()
    await db.execute({
      sql: 'INSERT INTO live_manager_reports (id, image_data, nickname, source, created_at) VALUES (?, ?, ?, ?, ?)',
      args: [id, imgData, nicknameVal, 'hr', now],
    })
    imageUrls.push(`${BASE_URL}/api/hr-report?id=${id}`)
  }

  const nowDate = new Date()
  const date = nowDate.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })
  const time = nowDate.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })

  const messages: object[] = imageUrls.map((url) => ({
    type: 'image', originalContentUrl: url, previewImageUrl: url,
  }))
  messages.push({ type: 'text', text: `รายงานการสัมภาษณ์พนักงานใหม่\n📅 ${date}\n⏰ ${time}` })

  const res = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ to: groupId, messages }),
  })
  if (!res.ok) {
    const lineErr = await res.text()
    return NextResponse.json({ error: `ส่ง LINE ไม่สำเร็จ (${res.status}): ${lineErr}` }, { status: 502 })
  }
  return NextResponse.json({ ok: true })
}
