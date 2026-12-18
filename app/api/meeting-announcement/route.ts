import { NextRequest, NextResponse } from 'next/server'
import { getDb, generateId, ensureSchema } from '@/lib/db'

const DEPT_TO_GROUP: Record<string, string> = {
  'ไลฟ์สด':        'LINE_GROUP_ID_LIVE',
  'การตลาด':       'LINE_GROUP_ID_MARKETING',
  'สต๊อค&จัดซื้อ': 'LINE_GROUP_ID_STOCK',
  'Creative':      'LINE_GROUP_ID_CREATIVE',
  'บุคคล':         'LINE_GROUP_ID_HR',
  'กีฬา':          'LINE_GROUP_ID_TOURNAMENT',
  'ผู้จัดการ':      'LINE_GROUP_ID_MANAGEMENT',
}

const ALL_GROUP_VARS = Object.values(DEPT_TO_GROUP)

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  if (searchParams.get('list') !== '1') return new Response(null, { status: 404 })

  await ensureSchema()
  const db = getDb()
  const rows = await db.execute(
    `SELECT id, announced_by, title, meeting_date, meeting_time, location, note, late_fine, targets, members, created_at
     FROM meeting_announcements ORDER BY created_at DESC LIMIT 30`
  )
  return NextResponse.json(rows.rows)
}

export async function POST(request: NextRequest) {
  let body: {
    announced_by?: string
    title?: string
    meeting_date?: string
    meeting_time?: string
    location?: string
    note?: string
    late_fine?: boolean
    targets?: string[]
    members?: Record<string, string[]>
  }
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 })
  }

  const { announced_by, title, meeting_date, meeting_time, location, note, late_fine, targets, members } = body
  if (!announced_by?.trim()) return NextResponse.json({ error: 'กรุณาระบุชื่อผู้เรียกประชุม' }, { status: 400 })
  if (!title?.trim()) return NextResponse.json({ error: 'กรุณาระบุหัวข้อประชุม' }, { status: 400 })
  if (!meeting_date?.trim()) return NextResponse.json({ error: 'กรุณาระบุวันที่ประชุม' }, { status: 400 })
  if (!meeting_time?.trim()) return NextResponse.json({ error: 'กรุณาระบุเวลาประชุม' }, { status: 400 })
  if (!targets?.length) return NextResponse.json({ error: 'กรุณาเลือกแผนกที่ต้องการแจ้ง' }, { status: 400 })

  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
  if (!token) return NextResponse.json({ error: 'LINE ยังไม่ได้ตั้งค่า' }, { status: 500 })

  await ensureSchema()
  const db = getDb()
  const id = generateId()
  const now = new Date().toISOString()
  const membersJson = JSON.stringify(members || {})

  await db.execute({
    sql: `INSERT INTO meeting_announcements
          (id, announced_by, title, meeting_date, meeting_time, location, note, late_fine, targets, members, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      announced_by.trim(),
      title.trim(),
      meeting_date.trim(),
      meeting_time.trim(),
      location?.trim() || '',
      note?.trim() || '',
      late_fine ? 1 : 0,
      JSON.stringify(targets),
      membersJson,
      now,
    ],
  })

  // Resolve LINE group IDs
  let groupVars: string[]
  if (targets.includes('ทุกแผนก')) {
    groupVars = ALL_GROUP_VARS
  } else {
    groupVars = targets.map((t) => DEPT_TO_GROUP[t]).filter(Boolean)
  }

  // Format Thai date
  const [y, m, d] = meeting_date.trim().split('-')
  const thaiMonths = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
  const dateStr = `${Number(d)} ${thaiMonths[Number(m)]} ${Number(y) + 543}`

  const locationText = location?.trim() || 'ไม่ระบุ'

  // Build target label with member names
  let targetsLabel: string
  if (targets.includes('ทุกแผนก')) {
    targetsLabel = 'ทุกแผนก'
  } else {
    targetsLabel = targets.map((dept) => {
      const deptMembers = members?.[dept]
      if (deptMembers?.length) return `${dept} (${deptMembers.join(', ')})`
      return `${dept} (ทั้งแผนก)`
    }).join('\n       ')
  }

  let lineText = `📢 เรียกประชุม!\n📋 หัวข้อ: ${title.trim()}\n👥 ผู้ที่เรียก: ${targetsLabel}\n📅 วันที่: ${dateStr}  ⏰ เวลา: ${meeting_time.trim()} น.\n📍 สถานที่: ${locationText}`
  if (late_fine) lineText += `\n⚠️ มาสายปรับ 50 บาท`
  if (note?.trim()) lineText += `\n📝 หมายเหตุ: ${note.trim()}`
  lineText += `\n\nแจ้งโดย: ${announced_by.trim()}`

  const errors: string[] = []
  for (const varName of groupVars) {
    const groupId = process.env[varName]
    if (!groupId) continue
    const res = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ to: groupId, messages: [{ type: 'text', text: lineText }] }),
    })
    if (!res.ok) {
      const err = await res.text()
      errors.push(`${varName}: ${res.status} ${err}`)
    }
  }

  if (errors.length > 0 && errors.length === groupVars.length) {
    return NextResponse.json({ error: `ส่ง LINE ไม่สำเร็จ: ${errors[0]}` }, { status: 502 })
  }

  return NextResponse.json({ ok: true })
}
