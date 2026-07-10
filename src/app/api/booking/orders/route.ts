import { NextRequest, NextResponse } from 'next/server';
import { query, execute, queryOne } from '@/lib/db';

type Booking = {
  id: number; order_no: string; hotel_id: number; room_type_id: number;
  check_in_date: string; check_out_date: string; nights: number; rooms_count: number;
  guest_name: string; guest_phone: string; guest_email: string | null;
  total_price: number; coupon_id: number | null; discount_amount: number;
  final_price: number; status: string; special_requests: string | null;
  created_at: string; hotel_name?: string; room_type_name?: string;
  [key: string]: unknown;
};

function genOrderNo() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const t = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `BK${t}${Math.floor(Math.random() * 9000 + 1000)}`;
}

function genNumericId() {
  return Date.now() + Math.floor(Math.random() * 9000 + 1000);
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const phone = url.searchParams.get('phone');
  const status = url.searchParams.get('status');
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '50', 10), 200);
  const where: string[] = []; const params: unknown[] = [];
  if (phone) { params.push(phone); where.push(`b.guest_phone=?`); }
  if (status) { params.push(status); where.push(`b.status=?`); }

  const rows = await query<Booking>(
    `SELECT b.*, h.name AS hotel_name, rt.name AS room_type_name
     FROM bk_bookings b
     JOIN bk_hotels h ON b.hotel_id=h.id
     JOIN bk_room_types rt ON b.room_type_id=rt.id
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
     ORDER BY b.created_at DESC LIMIT ?`,
    [...params, limit]
  );
  return NextResponse.json({ ok: true, orders: rows, bookings: rows, count: rows.length });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    hotel_id, room_type_id, check_in_date, check_out_date,
    rooms_count = 1, guest_name, guest_phone, guest_email,
    total_price, coupon_id, discount_amount = 0, final_price,
    special_requests, status = 'confirmed',
    source, inviter, // 来源和邀请人手机号（分销用）
  } = body;

  if (!hotel_id || !room_type_id || !check_in_date || !check_out_date || !guest_name || !guest_phone) {
    return NextResponse.json({ ok: false, error: 'hotel_id/room_type_id/check_in_date/check_out_date/guest_name/guest_phone required' }, { status: 400 });
  }

  // 计算夜数
  const d1 = new Date(check_in_date);
  const d2 = new Date(check_out_date);
  const nights = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000));

  // 定价：使用传入价格或按天计算
  let totalAmount = total_price || 0;
  if (!total_price) {
    const rt = await queryOne<{ base_price: number; hotel_id: number }>(
      `SELECT base_price, hotel_id FROM bk_room_types WHERE id=?`, [room_type_id]
    );
    if (!rt) return NextResponse.json({ ok: false, error: 'room_type not found' }, { status: 404 });
    const basePrice = rt.base_price || 300;
    totalAmount = basePrice * nights * rooms_count;
  }

  const orderNo = genOrderNo();
  const payAmount = final_price ?? Math.max(0, totalAmount - discount_amount);

  const insertId = genNumericId();

  await execute(
    `INSERT INTO bk_bookings (hotel_id, room_type_id, guest_name, guest_phone, guest_email, check_in_date, check_out_date, nights, room_count, total_price, coupon_id, discount_amount, final_price, status, special_requests)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [hotel_id, room_type_id, guest_name, guest_phone, guest_email || null,
     check_in_date, check_out_date, nights, rooms_count,
     totalAmount, coupon_id || null, discount_amount, payAmount, status, special_requests || null]
  );

  // === 分销佣金处理：如果是分销邀请来的用户 ===
  if (inviter) {
    // 检查是否已有分销关系
    const distRel = await queryOne<{ id: string; inviter_phone: string; commission_rate: number }>(
      `SELECT * FROM bk_distribution WHERE invitee_phone=? AND status='active'`,
      [guest_phone]
    );
    const effectiveInviter = distRel?.id ? distRel.inviter_phone : inviter;
    const commissionRate = distRel?.commission_rate || 0.05;

    // 创建佣金记录
    const commissionAmount = Math.round(payAmount * commissionRate);
    if (commissionAmount > 0) {
      await execute(
        `INSERT INTO bk_distribution_commission (inviter_phone, invitee_phone, booking_id, order_amount, commission_rate, commission_amount, status)
         VALUES (?,?,?,?,?,?,?)`,
        [effectiveInviter, guest_phone, orderNo, payAmount, commissionRate, commissionAmount, 'pending']
      );
    }
  }

  // === 自动发放消费积分（¥1 = 1积分）===
  const earnPoints = Math.floor(payAmount);
  if (earnPoints > 0) {
    // 插入积分流水
    await execute(
      `INSERT INTO bk_points_log (user_phone, points, action, source, booking_id)
       VALUES (?,?,?,?,?)`,
      [guest_phone, earnPoints, 'earn_booking', `预订消费¥${payAmount}`, orderNo]
    );

    // 更新/创建用户积分
    const existing = await queryOne<{ id: string }>(
      `SELECT * FROM bk_user_points WHERE user_phone=?`, [guest_phone]
    );
    if (existing) {
      await execute(
        `UPDATE bk_user_points SET total_points=total_points+?, updated_at=CURRENT_TIMESTAMP WHERE user_phone=?`,
        [earnPoints, guest_phone]
      );
    } else {
      await execute(
        `INSERT INTO bk_user_points (user_phone, total_points, used_points, level)
         VALUES (?,?,?,?)`,
        [guest_phone, earnPoints, 0, 1]
      );
    }
  }

  const result = await queryOne<{ id: number }>(`SELECT last_insert_rowid() as id`);
  return NextResponse.json({
    ok: true, id: result?.id, order_no: orderNo,
    total_amount: totalAmount, pay_amount: payAmount,
    coupon_amount: discount_amount,
    nights,
    earn_points: earnPoints || 0,
  });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, status, pay_status, pay_method } = body;
  if (!id) return NextResponse.json({ ok: false, error: 'id required' }, { status: 400 });

  const fields: string[] = []; const params: unknown[] = [];
  if (status) { fields.push('status=?'); params.push(status); }
  if (pay_status) { fields.push('pay_status=?'); params.push(pay_status); }
  if (pay_method) { fields.push('pay_method=?'); params.push(pay_method); }
  if (fields.length === 0) return NextResponse.json({ ok: false, error: 'nothing to update' }, { status: 400 });

  params.push(id);
  await execute(`UPDATE bk_bookings SET ${fields.join(',')} WHERE id=?`, params);
  return NextResponse.json({ ok: true });
}
