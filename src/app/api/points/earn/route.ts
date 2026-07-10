import { NextRequest, NextResponse } from 'next/server';
import { query, execute, queryOne } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { user_phone, action, source, points, booking_id } = await req.json();

    if (!user_phone || !action || points == null) {
      return NextResponse.json({ ok: false, error: 'user_phone/action/points required' }, { status: 400 });
    }

    // 插入积分流水
    await execute(
      `INSERT INTO bk_points_log (user_phone, points, action, source, booking_id)
       VALUES (?,?,?,?,?)`,
      [user_phone, Math.abs(points), action, source || '', booking_id || '']
    );

    // 更新/创建用户积分
    const existing = await queryOne<{ id: string; total_points: number; used_points: number; level: number }>(
      `SELECT * FROM bk_user_points WHERE user_phone=?`, [user_phone]
    );

    if (existing) {
      await execute(
        `UPDATE bk_user_points SET total_points=total_points+?, updated_at=CURRENT_TIMESTAMP WHERE user_phone=?`,
        [Math.abs(points), user_phone]
      );
    } else {
      await execute(
        `INSERT INTO bk_user_points (user_phone, total_points, used_points, level)
         VALUES (?,?,?,?)`,
        [user_phone, Math.abs(points), 0, 1]
      );
    }

    const up = await queryOne<{ total_points: number; used_points: number; available_points: number; level: number }>(
      `SELECT * FROM bk_user_points WHERE user_phone=?`, [user_phone]
    );

    return NextResponse.json({
      ok: true,
      earned_points: Math.abs(points),
      available_points: up ? up.total_points - up.used_points : 0,
      level: up?.level || 1,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
