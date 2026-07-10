import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const phone = url.searchParams.get('phone');
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '20', 10), 100);
  const offset = parseInt(url.searchParams.get('offset') || '0', 10);

  if (!phone) {
    return NextResponse.json({ ok: false, error: 'phone required' }, { status: 400 });
  }

  const logs = await query<{
    id: string; user_phone: string; points: number;
    action: string; source: string; booking_id: string; created_at: string;
  }>(
    `SELECT * FROM bk_points_log WHERE user_phone=? ORDER BY created_at DESC LIMIT ?`,
    [phone, limit + offset]
  );

  const paged = logs.slice(offset, offset + limit);

  return NextResponse.json({
    ok: true,
    logs: paged,
    total: logs.length,
    offset,
    limit,
  });
}
