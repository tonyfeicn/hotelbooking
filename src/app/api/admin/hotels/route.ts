import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const status = url.searchParams.get('status');
  const rows = await query(
    `SELECT id, hotel_code, name, brand, address, phone, status, created_at
     FROM bk_hotels
     ${status ? "WHERE status=?" : ""}
     ORDER BY created_at DESC`,
    status ? [status] : []
  );
  return NextResponse.json({ ok: true, hotels: rows });
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, id, ...updates } = body;
    if (!id) return NextResponse.json({ ok: false, error: 'id required' }, { status: 400 });

    if (action === 'approve') {
      await execute(`UPDATE bk_hotels SET status='active' WHERE id=?`, [id]);
      return NextResponse.json({ ok: true, message: '已审核通过' });
    }
    if (action === 'reject') {
      await execute(`UPDATE bk_hotels SET status='rejected' WHERE id=?`, [id]);
      return NextResponse.json({ ok: true, message: '已拒绝' });
    }
    if (action === 'suspend') {
      await execute(`UPDATE bk_hotels SET status='suspended' WHERE id=?`, [id]);
      return NextResponse.json({ ok: true, message: '已暂停' });
    }
    if (action === 'activate') {
      await execute(`UPDATE bk_hotels SET status='active' WHERE id=?`, [id]);
      return NextResponse.json({ ok: true, message: '已激活' });
    }

    const fields: string[] = [];
    const params: unknown[] = [];
    Object.entries(updates).forEach(([k, v]) => {
      if (v !== undefined) { params.push(v); fields.push(`${k}=?`); }
    });
    if (fields.length === 0) return NextResponse.json({ ok: false, error: 'no fields to update' });
    params.push(id);
    await execute(`UPDATE bk_hotels SET ${fields.join(',')} WHERE id=?`, params);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
