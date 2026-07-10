import { NextResponse } from 'next/server';
import { initDatabase, seedDatabase } from '@/lib/db';

export async function GET() {
  try {
    initDatabase();
    await seedDatabase();
    return NextResponse.json({ ok: true, message: '数据库初始化完成' });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
