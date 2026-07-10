import { NextRequest, NextResponse } from 'next/server';
import { query, execute, queryOne } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { inviter_phone, invitee_phone } = await req.json();

    if (!inviter_phone || !invitee_phone) {
      return NextResponse.json({ ok: false, error: 'inviter_phone/invitee_phone required' }, { status: 400 });
    }

    if (inviter_phone === invitee_phone) {
      return NextResponse.json({ ok: false, error: '不能邀请自己' }, { status: 400 });
    }

    // 检查是否已被邀请
    const existing = await queryOne<{ id: string }>(
      `SELECT * FROM bk_distribution WHERE invitee_phone=?`, [invitee_phone]
    );
    if (existing) {
      return NextResponse.json({ ok: false, error: '该用户已被邀请' }, { status: 400 });
    }

    // 绑定分销关系
    await execute(
      `INSERT INTO bk_distribution (inviter_phone, invitee_phone, level, commission_rate, status)
       VALUES (?,?,?,?,?)`,
      [inviter_phone, invitee_phone, 1, 0.05, 'active']
    );

    // 给邀请人加邀请积分（奖励）
    const inviterPoints = await queryOne<{ id: string }>(
      `SELECT * FROM bk_user_points WHERE user_phone=?`, [inviter_phone]
    );
    if (inviterPoints) {
      await execute(
        `UPDATE bk_user_points SET total_points=total_points+?, updated_at=CURRENT_TIMESTAMP WHERE user_phone=?`,
        [50, inviter_phone] // 邀请奖励50积分
      );
    } else {
      await execute(
        `INSERT INTO bk_user_points (user_phone, total_points, used_points, level)
         VALUES (?,?,?,?)`,
        [inviter_phone, 50, 0, 1]
      );
    }

    // 邀请积分流水
    await execute(
      `INSERT INTO bk_points_log (user_phone, points, action, source)
       VALUES (?,?,?,?)`,
      [inviter_phone, 50, 'earn_invite', `邀请好友注册(${invitee_phone})`]
    );

    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
