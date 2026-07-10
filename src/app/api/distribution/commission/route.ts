import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const phone = url.searchParams.get('phone');

  if (!phone) {
    return NextResponse.json({ ok: false, error: 'phone required' }, { status: 400 });
  }

  const records = await query<{
    id: string; inviter_phone: string; invitee_phone: string;
    booking_id: string; order_amount: number; commission_rate: number;
    commission_amount: number; status: string; created_at: string;
  }>(
    `SELECT * FROM bk_distribution_commission WHERE inviter_phone=? ORDER BY created_at DESC`,
    [phone]
  );

  const pending = records.filter(r => r.status === 'pending')
    .reduce((sum, r) => sum + (r.commission_amount || 0), 0);
  const settled = records.filter(r => r.status === 'settled')
    .reduce((sum, r) => sum + (r.commission_amount || 0), 0);
  const total = pending + settled;

  return NextResponse.json({
    ok: true,
    pending,
    settled,
    total,
    records,
    count: records.length,
  });
}
