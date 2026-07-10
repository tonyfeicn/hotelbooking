import { NextRequest, NextResponse } from 'next/server';
import { query, execute, queryOne } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { user_phone, product_id } = await req.json();

    if (!user_phone || !product_id) {
      return NextResponse.json({ ok: false, error: 'user_phone/product_id required' }, { status: 400 });
    }

    // 查商品
    const product = await queryOne<{ id: string; name: string; points_required: number; stock: number }>(
      `SELECT * FROM bk_points_products WHERE id=?`, [product_id]
    );
    if (!product) {
      return NextResponse.json({ ok: false, error: '商品不存在' }, { status: 404 });
    }
    if (product.stock <= 0) {
      return NextResponse.json({ ok: false, error: '商品库存不足' }, { status: 400 });
    }

    // 查用户积分
    const userPoints = await queryOne<{ total_points: number; used_points: number }>(
      `SELECT * FROM bk_user_points WHERE user_phone=?`, [user_phone]
    );
    if (!userPoints) {
      return NextResponse.json({ ok: false, error: '用户暂无积分' }, { status: 400 });
    }
    const available = (userPoints.total_points || 0) - (userPoints.used_points || 0);
    if (available < product.points_required) {
      return NextResponse.json({ ok: false, error: `积分不足，需要${product.points_required}积分，当前${available}积分` }, { status: 400 });
    }

    // 扣积分
    await execute(
      `UPDATE bk_user_points SET used_points=used_points+?, updated_at=CURRENT_TIMESTAMP WHERE user_phone=?`,
      [product.points_required, user_phone]
    );

    // 减库存
    await execute(
      `UPDATE bk_points_products SET stock=stock-? WHERE id=?`,
      [1, product_id]
    );

    // 创建兑换记录
    const result = await execute(
      `INSERT INTO bk_points_redemptions (user_phone, product_id, points_spent, status)
       VALUES (?,?,?,?)`,
      [user_phone, product_id, product.points_required, 'pending']
    );

    // 插入积分流水
    await execute(
      `INSERT INTO bk_points_log (user_phone, points, action, source)
       VALUES (?,?,?,?)`,
      [user_phone, -product.points_required, 'redeem', `兑换「${product.name}」`]
    );

    return NextResponse.json({
      ok: true,
      redemption_id: result > 0 ? product_id : null,
      product_name: product.name,
      points_spent: product.points_required,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
