import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

type Hotel = {
  id: number;
  hotel_code: string;
  name: string;
  brand: string | null;
  address: string | null;
  phone: string | null;
  description: string | null;
  status: string;
  [key: string]: unknown;
};

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');

  if (code) {
    const rows = await query<Hotel>(`SELECT * FROM bk_hotels WHERE hotel_code=? AND status='active'`, [code]);
    if (rows.length === 0) return NextResponse.json({ ok: true, hotel: null, room_types: [], coupons: [] });

    const hotel = rows[0];
    const roomTypes = await query(`SELECT * FROM bk_room_types WHERE hotel_id=? ORDER BY base_price ASC`, [hotel.id]);
    const coupons = await query(
      `SELECT id, code, name, discount_type, discount_value, min_order_amount
       FROM bk_coupons
       WHERE hotel_id=? AND is_active=1
       ORDER BY id DESC`,
      [hotel.id]
    );
    return NextResponse.json({ ok: true, hotel, room_types: roomTypes, coupons });
  }

  const rows = await query<Hotel>(`SELECT * FROM bk_hotels WHERE status='active' ORDER BY id ASC`);
  return NextResponse.json({ ok: true, hotels: rows, count: rows.length });
}
