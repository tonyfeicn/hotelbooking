import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const hotelId = url.searchParams.get('hotel_id');
  const start = url.searchParams.get('start') || new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const end = url.searchParams.get('end') || new Date().toISOString().slice(0, 10);

  const hotelFilter = hotelId ? `AND hotel_id=?` : '';
  const params: unknown[] = [start, end];
  if (hotelId) params.push(parseInt(hotelId, 10));

  // 订单统计
  const overview = await query<{ total_orders: string; paid_orders: string; total_revenue: string }>(
    `SELECT
      COUNT(*) AS total_orders,
      SUM(CASE WHEN pay_status='paid' THEN 1 ELSE 0 END) AS paid_orders,
      COALESCE(SUM(CASE WHEN pay_status='paid' THEN final_price ELSE 0 END),0) AS total_revenue
     FROM bk_bookings WHERE date(created_at) BETWEEN ? AND ? ${hotelFilter}`,
    params
  );

  // 按酒店分组
  const byHotel = await query<{ hotel_id: number; hotel_name: string; orders: string; revenue: string }>(
    `SELECT b.hotel_id, h.name AS hotel_name,
      COUNT(*) AS orders,
      COALESCE(SUM(CASE WHEN b.pay_status='paid' THEN b.final_price ELSE 0 END),0) AS revenue
     FROM bk_bookings b JOIN bk_hotels h ON b.hotel_id=h.id
     WHERE date(b.created_at) BETWEEN ? AND ? ${hotelFilter}
     GROUP BY b.hotel_id, h.name ORDER BY revenue DESC`,
    params
  );

  // 接送机统计
  const transferParams: unknown[] = [start, end];
  if (hotelId) transferParams.push(parseInt(hotelId, 10));
  const transfers = await query<{ total: string; pending: string }>(
    `SELECT COUNT(*) AS total,
      SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending
     FROM bk_transfers WHERE date(created_at) BETWEEN ? AND ? ${hotelFilter}`,
    transferParams
  );

  return NextResponse.json({
    ok: true,
    period: { start, end },
    overview: overview[0] || {},
    by_hotel: byHotel,
    transfers: transfers[0] || {},
  });
}
