import { NextRequest, NextResponse } from 'next/server'
import { getDb, generateId, ensureSchema } from '@/lib/db'

export async function GET() {
  await ensureSchema()
  const db = getDb()
  // ดึงสินค้า active พร้อม stock_qty + ยอด reserved รวม
  const products = await db.execute(
    `SELECT p.id, p.name, p.stock_qty,
            COALESCE(SUM(r.quantity), 0) AS reserved_qty
     FROM preorder_products p
     LEFT JOIN preorder_staff_reservations r ON r.product_id = p.id
     WHERE p.is_active = 1 AND p.stock_qty > 0
     GROUP BY p.id
     ORDER BY p.created_at DESC`
  )
  const reservations = await db.execute(
    `SELECT id, product_id, employee_name, quantity, created_at
     FROM preorder_staff_reservations
     ORDER BY created_at DESC`
  )
  return NextResponse.json({ products: products.rows, reservations: reservations.rows })
}

export async function POST(request: NextRequest) {
  let body: { product_id?: string; employee_name?: string; quantity?: number }
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 })
  }

  if (!body.product_id || !body.employee_name?.trim() || !body.quantity || body.quantity < 1) {
    return NextResponse.json({ error: 'กรุณากรอกข้อมูลให้ครบ' }, { status: 400 })
  }

  await ensureSchema()
  const db = getDb()

  // ตรวจว่า stock เหลือพอไหม
  const row = await db.execute({
    sql: `SELECT p.stock_qty, COALESCE(SUM(r.quantity), 0) AS reserved_qty
          FROM preorder_products p
          LEFT JOIN preorder_staff_reservations r ON r.product_id = p.id
          WHERE p.id = ? AND p.is_active = 1
          GROUP BY p.id`,
    args: [body.product_id],
  })
  if (row.rows.length === 0) return NextResponse.json({ error: 'ไม่พบสินค้า' }, { status: 404 })

  const r0 = row.rows[0] as unknown as { stock_qty: number; reserved_qty: number }
  const { stock_qty, reserved_qty } = r0
  const remaining = stock_qty - reserved_qty
  if (body.quantity > remaining) {
    return NextResponse.json({ error: `stock คงเหลือมีแค่ ${remaining} ชิ้น` }, { status: 400 })
  }

  const id = generateId()
  await db.execute({
    sql: 'INSERT INTO preorder_staff_reservations (id, product_id, employee_name, quantity, created_at) VALUES (?, ?, ?, ?, ?)',
    args: [id, body.product_id, body.employee_name.trim(), body.quantity, new Date().toISOString()],
  })

  return NextResponse.json({ ok: true, id })
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  await ensureSchema()
  const db = getDb()
  await db.execute({ sql: 'DELETE FROM preorder_staff_reservations WHERE id=?', args: [id] })
  return NextResponse.json({ ok: true })
}
