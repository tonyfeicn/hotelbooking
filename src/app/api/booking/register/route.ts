import { NextRequest, NextResponse } from 'next/server';
import { queryOne, execute } from '@/lib/db';

/**
 * POST /api/booking/register — 酒店入驻申请
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      hotel_code, name, brand, address, phone, description,
      admin_name, admin_phone, admin_email,
    } = body;

    if (!hotel_code || !name || !address || !phone) {
      return NextResponse.json(
        { ok: false, error: 'hotel_code / name / address / phone 为必填项' },
        { status: 400 }
      );
    }

    const existing = await queryOne<{ id: number }>(
      'SELECT id FROM bk_hotels WHERE hotel_code=?',
      [String(hotel_code).toLowerCase()]
    );
    if (existing) {
      return NextResponse.json(
        { ok: false, error: `酒店代码「${hotel_code}」已被占用，请换一个` },
        { status: 409 }
      );
    }

    await execute(
      `INSERT INTO bk_hotels (hotel_code, name, brand, address, phone, description, admin_name, admin_phone, admin_email, status)
       VALUES (?,?,?,?,?,?,?,?,?,'pending')`,
      [
        String(hotel_code).toLowerCase(), name,
        brand || null, address, phone,
        description || null,
        admin_name || null, admin_phone || null, admin_email || null,
      ]
    );

    const newHotel = await queryOne<{ id: number; hotel_code: string }>(
      'SELECT id, hotel_code FROM bk_hotels WHERE hotel_code=?',
      [String(hotel_code).toLowerCase()]
    );

    return NextResponse.json({
      ok: true, id: newHotel?.id, hotel_code: newHotel?.hotel_code,
      message: '入驻申请已提交，请等待平台审核',
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('[register]', msg);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
