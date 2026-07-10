import { NextRequest, NextResponse } from 'next/server';
import { query, execute, queryOne } from '@/lib/db';

type InvRow = {
  stay_date: string; hotel_id: number; room_type_id: number;
  total_rooms: number; sold_rooms: number; price_override: number | null;
  available: number; effective_price: number; [key: string]: unknown;
};

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const hotelId = parseInt(url.searchParams.get('hotel_id') || '0', 10);
  const roomTypeId = parseInt(url.searchParams.get('room_type_id') || '0', 10);
  const start = url.searchParams.get('start');
  const end = url.searchParams.get('end');

  if (!hotelId || !start || !end) {
    return NextResponse.json({ ok: false, error: 'hotel_id/start/end required' }, { status: 400 });
  }

  const roomTypes = await query<{ id: number; base_price: number }>(
    `SELECT id, base_price FROM bk_room_types WHERE hotel_id=? ${roomTypeId ? 'AND id=?' : ''}`,
    roomTypeId ? [hotelId, roomTypeId] : [hotelId]
  );

  const overrides = await query<{ date: string; room_type_id: number; sold_rooms: number; price_override: number | null; total_rooms: number }>(
    `SELECT date, room_type_id, sold_rooms, price_override, total_rooms
     FROM bk_inventory WHERE hotel_id=? AND date BETWEEN ? AND ? ${roomTypeId ? 'AND room_type_id=?' : ''}`,
    roomTypeId ? [hotelId, start, end, roomTypeId] : [hotelId, start, end]
  );
  const ovrMap = new Map<string, typeof overrides[0]>();
  for (const o of overrides) ovrMap.set(`${o.room_type_id}_${o.date}`, o);

  const dates: string[] = [];
  const d1 = new Date(start);
  const d2 = new Date(end);
  for (let d = new Date(d1); d <= d2; d.setDate(d.getDate() + 1)) {
    dates.push(d.toISOString().slice(0, 10));
  }

  const inventory: InvRow[] = [];
  for (const rt of roomTypes) {
    for (const date of dates) {
      const ovr = ovrMap.get(`${rt.id}_${date}`);
      const effectivePrice = ovr?.price_override ?? rt.base_price;
      const totalRooms = ovr?.total_rooms ?? 10;
      const sold = ovr?.sold_rooms ?? 0;
      const available = Math.max(0, totalRooms - sold);
      inventory.push({
        stay_date: date, hotel_id: hotelId, room_type_id: rt.id,
        total_rooms: totalRooms, sold_rooms: sold,
        price_override: ovr?.price_override ?? null,
        available, effective_price: effectivePrice,
      });
    }
  }
  return NextResponse.json({ ok: true, inventory, count: inventory.length });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const items = Array.isArray(body.items) ? body.items : [body];
  let updated = 0;
  for (const it of items) {
    const { hotel_id, room_type_id, date: stay_date, total_rooms, price_override } = it;
    if (!hotel_id || !room_type_id || !stay_date) continue;

    // SQLite UPSERT: INSERT OR REPLACE（用 total_rooms 和 price_override 替换）
    const existing = await queryOne<{ id: number }>(
      `SELECT id FROM bk_inventory WHERE room_type_id=? AND date=?`,
      [room_type_id, stay_date]
    );
    if (existing) {
      const fields = ['room_type_id=?', 'date=?']; const params: unknown[] = [hotel_id, stay_date];
      if (total_rooms !== undefined) { fields.push('available_rooms=?'); params.push(total_rooms); }
      if (price_override !== undefined) { fields.push('price=?'); params.push(price_override); }
      params.push(existing.id);
      await execute(`UPDATE bk_inventory SET ${fields.join(',')} WHERE id=?`, params);
    } else {
      await execute(
        `INSERT INTO bk_inventory (hotel_id, room_type_id, date, available_rooms, price) VALUES (?,?,?,?,?)`,
        [hotel_id, room_type_id, stay_date, total_rooms ?? 10, price_override ?? null]
      );
    }
    updated++;
  }
  return NextResponse.json({ ok: true, updated });
}
