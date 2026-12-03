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
  // admin: all attempts with best score per person
  const result = await db.execute(`
    SELECT viewer_name,
           COUNT(*) as attempt_count,
           MAX(score) as best_score,
           MAX(total) as total,
           MAX(passed) as passed,
           MAX(completed_at) as last_at
    FROM quiz_attempts
    GROUP BY viewer_name
    ORDER BY last_at DESC
  `)
  return NextResponse.json(result.rows)
}

export async function POST(req: NextRequest) {
  await ensureSchema()
  const db = getDb()
  const { viewer_name, answers } = await req.json()
  if (!viewer_name?.trim() || !Array.isArray(answers)) return NextResponse.json({ error: 'ข้อมูลไม่ครบ' }, { status: 400 })

  const questionsResult = await db.execute(`SELECT * FROM quiz_questions ORDER BY order_index ASC, created_at ASC`)
  const questions = questionsResult.rows as unknown as { id: string; correct_index: number; explanation: string; question: string; options: string }[]

  let score = 0
  const details = questions.map((q, i) => {
    const selected = answers[i] ?? -1
    const correct = Number(q.correct_index)
    const isCorrect = selected === correct
    if (isCorrect) score++
    return { question: q.question, options: JSON.parse(q.options || '[]'), selected, correct, isCorrect, explanation: q.explanation }
  })

  const total = questions.length
  const passed = total > 0 && score / total >= 0.7 ? 1 : 0
  const id = generateId()
  const now = new Date().toISOString()

  await db.execute({
    sql: `INSERT INTO quiz_attempts (id, viewer_name, answers, score, total, passed, completed_at) VALUES (?,?,?,?,?,?,?)`,
    args: [id, viewer_name.trim(), JSON.stringify(answers), score, total, passed, now],
  })

  return NextResponse.json({ score, total, passed: passed === 1, details })
}
