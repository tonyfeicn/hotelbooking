import { NextRequest, NextResponse } from 'next/server';
import { query, execute, queryOne } from '@/lib/db';

type RoomType = {
  id: number; hotel_id: number; code: string; name: string;
  bed_type: string | null; area_sqm: number | null; max_guests: number;
  base_price: number; amenities: string | null; description: string | null;
  image_url: string | null; sort_order: number; [key: string]: unknown;
};

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const admin = url.searchParams.get('admin') === '1';
  const hotelId = parseInt(url.searchParams.get('hotel_id') || '0', 10);
  const hotelCode = url.searchParams.get('hotel_code');

  if (admin) {
    const rows = await query<RoomType>(`SELECT * FROM bk_room_types ORDER BY hotel_id ASC, base_price ASC`);
    return NextResponse.json({ ok: true, room_types: rows, count: rows.length });
  }

  let actualHotelId = hotelId;
  if (!actualHotelId && hotelCode) {
    const h = await query<{ id: number }>(`SELECT id FROM bk_hotels WHERE hotel_code=?`, [hotelCode]);
    actualHotelId = h[0]?.id || 0;
  }
  if (!actualHotelId) {
    return NextResponse.json({ ok: false, error: 'hotel_id or hotel_code required' }, { status: 400 });
  }

  const rows = await query<RoomType>(
    `SELECT * FROM bk_room_types WHERE hotel_id=? ORDER BY base_price ASC`,
    [actualHotelId]
  );
  return NextResponse.json({ ok: true, room_types: rows, count: rows.length });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { hotel_id, code, name, base_price, bed_type, area_sqm, max_guests, amenities, description, image_url, sort_order } = body;
  if (!hotel_id || !code || !name || !base_price) {
    return NextResponse.json({ ok: false, error: 'hotel_id/code/name/base_price required' }, { status: 400 });
  }
  await execute(
    `INSERT INTO bk_room_types (hotel_id, code, name, bed_type, area_sqm, max_guests, base_price, amenities, description, image_url, sort_order)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [hotel_id, code, name, bed_type || null, area_sqm || null, max_guests || 2, base_price, amenities || null, description || null, image_url || null, sort_order || 0]
  );
  const result = await queryOne<{ id: number }>(`SELECT last_insert_rowid() as id`);
  return NextResponse.json({ ok: true, id: result?.id });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, name, base_price, bed_type, area_sqm, max_guests, description, sort_order } = body;
  if (!id) return NextResponse.json({ ok: false, error: 'id required' }, { status: 400 });
  const fields: string[] = []; const params: unknown[] = [];
  if (name !== undefined) { fields.push('name=?'); params.push(name); }
  if (base_price !== undefined) { fields.push('base_price=?'); params.push(base_price); }
  if (bed_type !== undefined) { fields.push('bed_type=?'); params.push(bed_type); }
  if (area_sqm !== undefined) { fields.push('area_sqm=?'); params.push(area_sqm); }
  if (max_guests !== undefined) { fields.push('max_guests=?'); params.push(max_guests); }
  if (description !== undefined) { fields.push('description=?'); params.push(description); }
  if (sort_order !== undefined) { fields.push('sort_order=?'); params.push(sort_order); }
  if (fields.length === 0) return NextResponse.json({ ok: false, error: 'no fields to update' });
  params.push(id);
  await execute(`UPDATE bk_room_types SET ${fields.join(',')} WHERE id=?`, params);
  return NextResponse.json({ ok: true });
}
