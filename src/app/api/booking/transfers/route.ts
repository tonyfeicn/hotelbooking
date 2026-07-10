import { NextRequest, NextResponse } from 'next/server';
import { query, execute, queryOne } from '@/lib/db';

type Transfer = {
  id: number; hotel_id: number; transfer_type: string; pickup_date: string;
  pickup_time: string; pickup_location: string; drop_location: string;
  vehicle_type: string; passenger_count: number; guest_name: string;
  guest_phone: string; price: number; status: string; created_at: string;
  hotel_name?: string; [key: string]: unknown;
};

const VEHICLE_FEE: Record<string, number> = { sedan: 80, suv: 120, business: 180 };

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const phone = url.searchParams.get('phone');
  const hotelId = url.searchParams.get('hotel_id');
  const where: string[] = []; const params: unknown[] = [];
  if (phone) { where.push('t.guest_phone=?'); params.push(phone); }
  if (hotelId) { where.push('t.hotel_id=?'); params.push(hotelId); }
  const rows = await query<Transfer>(
    `SELECT t.*, h.name AS hotel_name FROM bk_transfers t JOIN bk_hotels h ON t.hotel_id=h.id
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
     ORDER BY t.created_at DESC LIMIT 100`,
    params
  );
  return NextResponse.json({ ok: true, transfers: rows, count: rows.length });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    hotel_id, transfer_type, pickup_date, pickup_time, guest_name, guest_phone,
    pickup_location, drop_location, vehicle_type = 'sedan',
    passenger_count = 1, luggage_count = 1, flight_number, remarks,
  } = body;

  if (!hotel_id || !transfer_type || !pickup_date || !pickup_time || !guest_name || !guest_phone) {
    return NextResponse.json({ ok: false, error: 'hotel_id/transfer_type/pickup_date/pickup_time/guest_name/guest_phone required' }, { status: 400 });
  }

  const price = VEHICLE_FEE[vehicle_type] ?? 80;
  await execute(
    `INSERT INTO bk_transfers (hotel_id, transfer_type, pickup_date, pickup_time, pickup_location, drop_location, vehicle_type, passenger_count, luggage_count, guest_name, guest_phone, flight_number, remarks, price)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [hotel_id, transfer_type, pickup_date, pickup_time, pickup_location, drop_location, vehicle_type, passenger_count, luggage_count, guest_name, guest_phone, flight_number || null, remarks || null, price]
  );
  const newTransfer = await queryOne<{ id: number }>('SELECT id FROM bk_transfers ORDER BY id DESC LIMIT 1');
  return NextResponse.json({ ok: true, id: newTransfer?.id, price });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, status } = body;
  if (!id || !status) return NextResponse.json({ ok: false, error: 'id/status required' }, { status: 400 });
  await execute(`UPDATE bk_transfers SET status=? WHERE id=?`, [status, id]);
  return NextResponse.json({ ok: true });
}
