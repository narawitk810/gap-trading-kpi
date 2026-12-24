import { NextRequest, NextResponse } from 'next/server'
import { getDb, ensureSchema, generateId } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const date = searchParams.get('date')
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  await ensureSchema()
  const db = getDb()

  if (date) {
    const result = await db.execute({
      sql: `SELECT * FROM accounting_daily WHERE date = ? ORDER BY created_at ASC`,
      args: [date],
    })
    return NextResponse.json(result.rows)
  }

  if (from || to) {
    const result = await db.execute({
      sql: `SELECT * FROM accounting_daily WHERE date >= ? AND date <= ? ORDER BY date ASC, created_at ASC`,
      args: [from ?? '2000-01-01', to ?? '2099-12-31'],
    })
    return NextResponse.json(result.rows)
  }

  // default: last 90 days
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - 90)
  const result = await db.execute({
    sql: `SELECT * FROM accounting_daily WHERE date >= ? ORDER BY date ASC, created_at ASC`,
    args: [cutoff.toISOString().slice(0, 10)],
  })
  return NextResponse.json(result.rows)
}

export async function POST(request: NextRequest) {
  let body: {
    date?: string
    description?: string
    income?: number
    expense?: number
    has_receipt?: boolean
    payer?: string
    note?: string
    created_by?: string
  }
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 })
  }

  const { date, description, income = 0, expense = 0, has_receipt = false, payer = '', note = '', created_by = '' } = body
  if (!date || !description?.trim()) {
    return NextResponse.json({ error: 'กรุณาระบุวันที่และรายละเอียด' }, { status: 400 })
  }

  await ensureSchema()
  const db = getDb()
  const id = generateId()
  const now = new Date().toISOString()

  await db.execute({
    sql: `INSERT INTO accounting_daily (id, date, description, income, expense, has_receipt, payer, note, created_by, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [id, date, description.trim(), income, expense, has_receipt ? 1 : 0, payer, note, created_by, now],
  })
  return NextResponse.json({ ok: true, id })
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'กรุณาระบุ id' }, { status: 400 })

  await ensureSchema()
  const db = getDb()
  await db.execute({ sql: `DELETE FROM accounting_daily WHERE id = ?`, args: [id] })
  return NextResponse.json({ ok: true })
}

export async function PATCH(request: NextRequest) {
  let body: { id?: string; description?: string; income?: number; expense?: number; has_receipt?: boolean; payer?: string; note?: string }
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 })
  }
  const { id, description, income, expense, has_receipt, payer, note } = body
  if (!id) return NextResponse.json({ error: 'กรุณาระบุ id' }, { status: 400 })

  await ensureSchema()
  const db = getDb()
  await db.execute({
    sql: `UPDATE accounting_daily SET description=?, income=?, expense=?, has_receipt=?, payer=?, note=? WHERE id=?`,
    args: [description ?? '', income ?? 0, expense ?? 0, has_receipt ? 1 : 0, payer ?? '', note ?? '', id],
  })
  return NextResponse.json({ ok: true })
}
