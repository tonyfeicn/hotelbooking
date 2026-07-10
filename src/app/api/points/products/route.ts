import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  const products = await query<{
    id: string; hotel_id: string; name: string; description: string;
    points_required: number; stock: number; image_url: string;
    product_type: string; is_active: number;
  }>(
    `SELECT * FROM bk_points_products WHERE is_active=1 ORDER BY points_required ASC`
  );

  return NextResponse.json({
    ok: true,
    products,
  });
}
