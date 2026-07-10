import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

type Coupon = {
  id: number; hotel_id: number; code: string; name: string;
  discount_type: string; discount_value: number; min_order_amount: number;
  start_date: string | null; end_date: string | null;
  total_quantity: number; used_quantity: number; is_active: number;
  [key: string]: unknown;
};

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const hotelId = url.searchParams.get('hotel_id');
  const today = new Date().toISOString().slice(0, 10);
  const where: string[] = [`is_active=1`, `total_quantity > used_quantity`, `(end_date IS NULL OR end_date>=?)`];
  const params: unknown[] = [today];
  if (hotelId) {
    params.push(parseInt(hotelId, 10));
    where.push(`(hotel_id IS NULL OR hotel_id=?)`);
  }
  const rows = await query<Coupon>(
    `SELECT * FROM bk_coupons WHERE ${where.join(' AND ')} ORDER BY id ASC`,
    params
  );
  return NextResponse.json({ ok: true, coupons: rows, count: rows.length });
}
