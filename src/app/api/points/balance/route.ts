import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const phone = url.searchParams.get('phone');

  if (!phone) {
    return NextResponse.json({ ok: false, error: 'phone required' }, { status: 400 });
  }

  const up = await queryOne<{ total_points: number; used_points: number; level: number }>(
    `SELECT * FROM bk_user_points WHERE user_phone=?`, [phone]
  );

  if (!up) {
    return NextResponse.json({
      ok: true,
      total_points: 0,
      used_points: 0,
      available_points: 0,
      level: 1,
    });
  }

  return NextResponse.json({
    ok: true,
    total_points: up.total_points || 0,
    used_points: up.used_points || 0,
    available_points: (up.total_points || 0) - (up.used_points || 0),
    level: up.level || 1,
  });
}
