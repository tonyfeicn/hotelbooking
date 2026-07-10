import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const phone = url.searchParams.get('phone');

  if (!phone) {
    return NextResponse.json({ ok: false, error: 'phone required' }, { status: 400 });
  }

  // 邀请人数
  const invitees = await query<{ id: string }>(
    `SELECT * FROM bk_distribution WHERE inviter_phone=?`,
    [phone]
  );

  // 佣金统计
  const commissions = await query<{ commission_amount: number; status: string }>(
    `SELECT * FROM bk_distribution_commission WHERE inviter_phone=?`,
    [phone]
  );

  const totalCommission = commissions.reduce((sum, r) => sum + (r.commission_amount || 0), 0);
  const settledCommission = commissions.filter(r => r.status === 'settled')
    .reduce((sum, r) => sum + (r.commission_amount || 0), 0);
  const pendingCommission = commissions.filter(r => r.status === 'pending')
    .reduce((sum, r) => sum + (r.commission_amount || 0), 0);

  return NextResponse.json({
    ok: true,
    invitee_count: invitees.length,
    total_commission: totalCommission,
    settled_commission: settledCommission,
    pending_commission: pendingCommission,
  });
}
