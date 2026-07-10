/**
 * SQLite 数据库 — 使用 sqlite3 verbose() 模式，Promise 化所有操作
 * 无需编译，不依赖本地工具
 */
import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'booking.db');

// 确保数据目录存在
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// 启用同步模式（verbose 返回同步版本）
const Database = sqlite3.verbose().Database;

let db: sqlite3.Database | null = null;

function getDb(): sqlite3.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.exec('PRAGMA journal_mode = WAL');
    console.log('[SQLite] 连接成功:', DB_PATH);
  }
  return db;
}

/** Promise 化的 all */
function dbAll<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  return new Promise((resolve, reject) => {
    getDb().all(sql, params, (err, rows) => {
      if (err) { console.error('[SQLite] all 错误:', err.message); reject(err); }
      else resolve(rows as T[]);
    });
  });
}

/** Promise 化的 get（单行） */
function dbGet<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
  return new Promise((resolve, reject) => {
    getDb().get(sql, params, (err, row) => {
      if (err) { console.error('[SQLite] get 错误:', err.message); reject(err); }
      else resolve((row as T) || null);
    });
  });
}

/** Promise 化的 run */
function dbRun(sql: string, params: unknown[] = []): Promise<{ changes: number; lastID: number }> {
  return new Promise((resolve, reject) => {
    getDb().run(sql, params, function (err) {
      if (err) { console.error('[SQLite] run 错误:', err.message); reject(err); }
      else resolve({ changes: this.changes, lastID: Number(this.lastID) });
    });
  });
}

// ========== 公开 API ==========

export async function query<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string, params?: unknown[]
): Promise<T[]> {
  return dbAll<T>(text, params);
}

export async function queryOne<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string, params?: unknown[]
): Promise<T | null> {
  return dbGet<T>(text, params);
}

export async function execute(text: string, params?: unknown[]): Promise<number> {
  const r = await dbRun(text, params);
  return r.changes;
}

export async function insertReturning(text: string, params?: unknown[]): Promise<{ id: number } | null> {
  const r = await dbRun(text, params);
  return r.lastID > 0 ? { id: r.lastID } : null;
}

export const queryAll = query;

// ========== 初始化 ==========

export function initDatabase(): void {
  const database = getDb();

  database.exec(`
    CREATE TABLE IF NOT EXISTS bk_hotels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      brand TEXT,
      address TEXT,
      phone TEXT,
      description TEXT,
      latitude REAL,
      longitude REAL,
      has_airport_transfer INTEGER DEFAULT 0,
      transfer_phone TEXT,
      pet_friendly INTEGER DEFAULT 0,
      admin_name TEXT,
      admin_phone TEXT,
      admin_email TEXT,
      logo_url TEXT,
      primary_color TEXT DEFAULT '#1890ff',
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  database.exec(`
    CREATE TABLE IF NOT EXISTS bk_room_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      base_price INTEGER NOT NULL,
      area_sqm INTEGER,
      bed_type TEXT,
      max_guests INTEGER DEFAULT 2,
      amenities TEXT,
      image_url TEXT,
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY (hotel_id) REFERENCES bk_hotels(id)
    );
  `);

  database.exec(`
    CREATE TABLE IF NOT EXISTS bk_inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_type_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      available_rooms INTEGER DEFAULT 0,
      price INTEGER,
      FOREIGN KEY (room_type_id) REFERENCES bk_room_types(id),
      UNIQUE(room_type_id, date)
    );
  `);

  database.exec(`
    CREATE TABLE IF NOT EXISTS bk_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL,
      room_type_id INTEGER NOT NULL,
      guest_name TEXT NOT NULL,
      guest_phone TEXT NOT NULL,
      guest_email TEXT,
      check_in_date TEXT NOT NULL,
      check_out_date TEXT NOT NULL,
      nights INTEGER DEFAULT 1,
      room_count INTEGER DEFAULT 1,
      total_price INTEGER NOT NULL,
      coupon_id INTEGER,
      discount_amount INTEGER DEFAULT 0,
      final_price INTEGER NOT NULL,
      status TEXT DEFAULT 'confirmed',
      pay_status TEXT DEFAULT 'unpaid',
      pay_method TEXT,
      special_requests TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (hotel_id) REFERENCES bk_hotels(id),
      FOREIGN KEY (room_type_id) REFERENCES bk_room_types(id)
    );
  `);

  database.exec(`
    CREATE TABLE IF NOT EXISTS bk_transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL,
      booking_id INTEGER,
      guest_name TEXT NOT NULL,
      guest_phone TEXT NOT NULL,
      transfer_type TEXT NOT NULL,
      pickup_date TEXT NOT NULL,
      pickup_time TEXT NOT NULL,
      pickup_location TEXT NOT NULL,
      drop_location TEXT NOT NULL,
      vehicle_type TEXT DEFAULT 'sedan',
      passenger_count INTEGER DEFAULT 1,
      luggage_count INTEGER DEFAULT 1,
      flight_number TEXT,
      remarks TEXT,
      price INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (hotel_id) REFERENCES bk_hotels(id)
    );
  `);

  database.exec(`
    CREATE TABLE IF NOT EXISTS bk_coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      discount_type TEXT DEFAULT 'fixed',
      discount_value INTEGER NOT NULL,
      min_order_amount INTEGER DEFAULT 0,
      max_discount INTEGER,
      start_date TEXT,
      end_date TEXT,
      total_quantity INTEGER DEFAULT 100,
      used_quantity INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      FOREIGN KEY (hotel_id) REFERENCES bk_hotels(id)
    );
  `);

  database.exec(`
    CREATE TABLE IF NOT EXISTS bk_user_coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      coupon_id INTEGER NOT NULL,
      user_phone TEXT NOT NULL,
      used INTEGER DEFAULT 0,
      used_at DATETIME,
      booking_id INTEGER,
      obtained_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (coupon_id) REFERENCES bk_coupons(id),
      UNIQUE(coupon_id, user_phone)
    );
  `);

  console.log('[SQLite] 表结构初始化完成');
}

export async function seedDatabase(): Promise<void> {
  const count = await queryOne<{ count: number }>('SELECT COUNT(*) as count FROM bk_hotels');
  if (count && count.count > 0) {
    console.log('[SQLite] 数据已存在，跳过 seed');
    return;
  }

  // W9 酒店
  const w9R = await dbRun(
    `INSERT INTO bk_hotels (hotel_code, name, brand, address, phone, description, has_airport_transfer, transfer_phone, pet_friendly, admin_name, admin_phone, status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    ['w9', 'W9 酒店', 'W9', '上海市浦东新区机场镇', '021-12345678', '近浦东机场，24小时接送机', 1, '13800138000', 0, '张经理', '13800138000', 'active']
  );
  const w9Id = w9R.lastID;

  const roomTypes = [
    { code: 'standard', name: '标准大床房', price: 299, area: 25, bed: '1.8m大床', guests: 2 },
    { code: 'twin', name: '标准双床房', price: 329, area: 28, bed: '1.2m双床', guests: 2 },
    { code: 'deluxe', name: '豪华大床房', price: 399, area: 35, bed: '1.8m大床', guests: 2 },
    { code: 'suite', name: '商务套房', price: 599, area: 50, bed: '1.8m大床+客厅', guests: 3 },
  ];
  for (const rt of roomTypes) {
    await dbRun(
      `INSERT INTO bk_room_types (hotel_id, code, name, base_price, area_sqm, bed_type, max_guests)
       VALUES (?,?,?,?,?,?,?)`,
      [w9Id, rt.code, rt.name, rt.price, rt.area, rt.bed, rt.guests]
    );
  }

  // 华美达酒店
  const ramadaR = await dbRun(
    `INSERT INTO bk_hotels (hotel_code, name, brand, address, phone, description, has_airport_transfer, transfer_phone, pet_friendly, admin_name, admin_phone, status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    ['ramada', '华美达酒店', 'Ramada', '上海市浦东新区川沙镇', '021-87654321', '国际品牌，商务首选', 1, '13900139000', 1, '李经理', '13900139000', 'active']
  );
  const ramadaId = ramadaR.lastID;

  const ramadaRooms = [
    { code: 'superior', name: '高级大床房', price: 459, area: 32, bed: '1.8m大床', guests: 2 },
    { code: 'superior_twin', name: '高级双床房', price: 489, area: 35, bed: '1.2m双床', guests: 2 },
    { code: 'business', name: '商务大床房', price: 559, area: 40, bed: '1.8m大床', guests: 2 },
    { code: 'executive', name: '行政套房', price: 899, area: 65, bed: '1.8m大床+客厅', guests: 3 },
  ];
  for (const rt of ramadaRooms) {
    await dbRun(
      `INSERT INTO bk_room_types (hotel_id, code, name, base_price, area_sqm, bed_type, max_guests)
       VALUES (?,?,?,?,?,?,?)`,
      [ramadaId, rt.code, rt.name, rt.price, rt.area, rt.bed, rt.guests]
    );
  }

  console.log('[SQLite] 测试数据已插入');
}
