/**
 * PostgreSQL 数据库 — 使用 @vercel/postgres
 * 自动从环境变量 POSTGRES_URL 读取连接
 */
import { createPool } from '@vercel/postgres';

let db: ReturnType<typeof createPool> | null = null;

function getDb(): ReturnType<typeof createPool> {
  if (!db) {
    db = createPool();
  }
  return db;
}

// ========== 公开 API ==========

export async function query<T = Record<string, unknown>>(
  text: string, params?: unknown[]
): Promise<T[]> {
  const { rows } = await getDb().query(text, params);
  return rows as T[];
}

export async function queryOne<T = Record<string, unknown>>(
  text: string, params?: unknown[]
): Promise<T | null> {
  const { rows } = await getDb().query(text, params);
  return (rows[0] as T) || null;
}

export async function execute(text: string, params?: unknown[]): Promise<number> {
  const result = await getDb().query(text, params);
  return result.rowCount ?? 0;
}

export async function insertReturning(
  text: string, params?: unknown[]
): Promise<{ id: number } | null> {
  const { rows } = await getDb().query(text, params);
  return rows[0] ? { id: rows[0].id } : null;
}

export const queryAll = query;

// ========== 初始化 ==========

export async function initDatabase(): Promise<void> {
  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_hotels (
      id SERIAL PRIMARY KEY,
      hotel_code VARCHAR(100) UNIQUE NOT NULL,
      name VARCHAR(255) NOT NULL,
      brand VARCHAR(100),
      address TEXT,
      phone VARCHAR(50),
      description TEXT,
      latitude DOUBLE PRECISION,
      longitude DOUBLE PRECISION,
      has_airport_transfer INTEGER DEFAULT 0,
      transfer_phone VARCHAR(50),
      pet_friendly INTEGER DEFAULT 0,
      admin_name VARCHAR(100),
      admin_phone VARCHAR(50),
      admin_email VARCHAR(255),
      logo_url TEXT,
      primary_color VARCHAR(20) DEFAULT '#1890ff',
      status VARCHAR(20) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_room_types (
      id SERIAL PRIMARY KEY,
      hotel_id INTEGER NOT NULL REFERENCES bk_hotels(id),
      code VARCHAR(100) NOT NULL,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      base_price INTEGER NOT NULL,
      area_sqm INTEGER,
      bed_type VARCHAR(50),
      max_guests INTEGER DEFAULT 2,
      amenities TEXT,
      image_url TEXT,
      sort_order INTEGER DEFAULT 0
    );
  `);

  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_inventory (
      id SERIAL PRIMARY KEY,
      room_type_id INTEGER NOT NULL REFERENCES bk_room_types(id),
      date DATE NOT NULL,
      available_rooms INTEGER DEFAULT 0,
      price INTEGER,
      UNIQUE(room_type_id, date)
    );
  `);

  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_bookings (
      id SERIAL PRIMARY KEY,
      hotel_id INTEGER NOT NULL REFERENCES bk_hotels(id),
      room_type_id INTEGER NOT NULL REFERENCES bk_room_types(id),
      guest_name VARCHAR(100) NOT NULL,
      guest_phone VARCHAR(50) NOT NULL,
      guest_email VARCHAR(255),
      check_in_date DATE NOT NULL,
      check_out_date DATE NOT NULL,
      nights INTEGER DEFAULT 1,
      room_count INTEGER DEFAULT 1,
      total_price INTEGER NOT NULL,
      coupon_id INTEGER,
      discount_amount INTEGER DEFAULT 0,
      final_price INTEGER NOT NULL,
      status VARCHAR(20) DEFAULT 'confirmed',
      pay_status VARCHAR(20) DEFAULT 'unpaid',
      pay_method VARCHAR(50),
      special_requests TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_transfers (
      id SERIAL PRIMARY KEY,
      hotel_id INTEGER NOT NULL REFERENCES bk_hotels(id),
      booking_id INTEGER,
      guest_name VARCHAR(100) NOT NULL,
      guest_phone VARCHAR(50) NOT NULL,
      transfer_type VARCHAR(50) NOT NULL,
      pickup_date DATE NOT NULL,
      pickup_time VARCHAR(20) NOT NULL,
      pickup_location TEXT NOT NULL,
      drop_location TEXT NOT NULL,
      vehicle_type VARCHAR(50) DEFAULT 'sedan',
      passenger_count INTEGER DEFAULT 1,
      luggage_count INTEGER DEFAULT 1,
      flight_number VARCHAR(50),
      remarks TEXT,
      price INTEGER NOT NULL,
      status VARCHAR(20) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_coupons (
      id SERIAL PRIMARY KEY,
      hotel_id INTEGER NOT NULL REFERENCES bk_hotels(id),
      code VARCHAR(100) NOT NULL,
      name VARCHAR(255) NOT NULL,
      discount_type VARCHAR(20) DEFAULT 'fixed',
      discount_value INTEGER NOT NULL,
      min_order_amount INTEGER DEFAULT 0,
      max_discount INTEGER,
      start_date DATE,
      end_date DATE,
      total_quantity INTEGER DEFAULT 100,
      used_quantity INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    );
  `);

  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_user_coupons (
      id SERIAL PRIMARY KEY,
      coupon_id INTEGER NOT NULL REFERENCES bk_coupons(id),
      user_phone VARCHAR(50) NOT NULL,
      used INTEGER DEFAULT 0,
      used_at TIMESTAMP,
      booking_id INTEGER,
      obtained_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(coupon_id, user_phone)
    );
  `);

  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_points_log (
      id SERIAL PRIMARY KEY,
      user_phone VARCHAR(50) NOT NULL,
      points INTEGER NOT NULL,
      action VARCHAR(100) NOT NULL,
      source VARCHAR(100),
      booking_id INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_user_points (
      id SERIAL PRIMARY KEY,
      user_phone VARCHAR(50) UNIQUE NOT NULL,
      total_points INTEGER DEFAULT 0,
      used_points INTEGER DEFAULT 0,
      level INTEGER DEFAULT 1,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_points_products (
      id SERIAL PRIMARY KEY,
      hotel_id INTEGER,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      points_required INTEGER NOT NULL,
      stock INTEGER DEFAULT 0,
      image_url TEXT,
      product_type VARCHAR(50) DEFAULT 'physical',
      is_active INTEGER DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_points_redemptions (
      id SERIAL PRIMARY KEY,
      user_phone VARCHAR(50) NOT NULL,
      product_id INTEGER NOT NULL REFERENCES bk_points_products(id),
      points_spent INTEGER NOT NULL,
      status VARCHAR(20) DEFAULT 'pending',
      booking_id INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_distribution (
      id SERIAL PRIMARY KEY,
      inviter_phone VARCHAR(50) NOT NULL,
      invitee_phone VARCHAR(50) NOT NULL,
      level INTEGER DEFAULT 1,
      commission_rate DOUBLE PRECISION DEFAULT 0.05,
      status VARCHAR(20) DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await getDb().query(`
    CREATE TABLE IF NOT EXISTS bk_distribution_commission (
      id SERIAL PRIMARY KEY,
      inviter_phone VARCHAR(50) NOT NULL,
      invitee_phone VARCHAR(50) NOT NULL,
      booking_id INTEGER NOT NULL,
      order_amount INTEGER NOT NULL,
      commission_rate DOUBLE PRECISION NOT NULL,
      commission_amount INTEGER NOT NULL,
      status VARCHAR(20) DEFAULT 'pending',
      settled_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log('[Postgres] 表结构初始化完成');
}

// ========== 种子数据 ==========

export async function seedDatabase(): Promise<void> {
  const { rows } = await getDb().query('SELECT COUNT(*) as count FROM bk_hotels');
  if (rows[0]?.count > 0) {
    console.log('[Postgres] 数据已存在，跳过 seed');
    return;
  }

  // W9 酒店 + 4个房型
  const w9Result = await getDb().query(
    `INSERT INTO bk_hotels (hotel_code, name, brand, address, phone, description, has_airport_transfer, transfer_phone, pet_friendly, admin_name, admin_phone, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    ['w9', 'W9 酒店', 'W9', '上海市浦东新区机场镇', '021-12345678', '近浦东机场，24小时接送机', 1, '13800138000', 0, '张经理', '13800138000', 'active']
  );
  const w9Id = w9Result.rows[0].id;

  const w9RoomTypes = [
    { code: 'standard', name: '标准大床房', price: 299, area: 25, bed: '1.8m大床', guests: 2 },
    { code: 'twin', name: '标准双床房', price: 329, area: 28, bed: '1.2m双床', guests: 2 },
    { code: 'deluxe', name: '豪华大床房', price: 399, area: 35, bed: '1.8m大床', guests: 2 },
    { code: 'suite', name: '商务套房', price: 599, area: 50, bed: '1.8m大床+客厅', guests: 3 },
  ];
  for (const rt of w9RoomTypes) {
    await getDb().query(
      `INSERT INTO bk_room_types (hotel_id, code, name, base_price, area_sqm, bed_type, max_guests)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [w9Id, rt.code, rt.name, rt.price, rt.area, rt.bed, rt.guests]
    );
  }

  // 华美达酒店 + 4个房型
  const ramadaResult = await getDb().query(
    `INSERT INTO bk_hotels (hotel_code, name, brand, address, phone, description, has_airport_transfer, transfer_phone, pet_friendly, admin_name, admin_phone, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    ['ramada', '华美达酒店', 'Ramada', '上海市浦东新区川沙镇', '021-87654321', '国际品牌，商务首选', 1, '13900139000', 1, '李经理', '13900139000', 'active']
  );
  const ramadaId = ramadaResult.rows[0].id;

  const ramadaRoomTypes = [
    { code: 'superior', name: '高级大床房', price: 459, area: 32, bed: '1.8m大床', guests: 2 },
    { code: 'superior_twin', name: '高级双床房', price: 489, area: 35, bed: '1.2m双床', guests: 2 },
    { code: 'business', name: '商务大床房', price: 559, area: 40, bed: '1.8m大床', guests: 2 },
    { code: 'executive', name: '行政套房', price: 899, area: 65, bed: '1.8m大床+客厅', guests: 3 },
  ];
  for (const rt of ramadaRoomTypes) {
    await getDb().query(
      `INSERT INTO bk_room_types (hotel_id, code, name, base_price, area_sqm, bed_type, max_guests)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [ramadaId, rt.code, rt.name, rt.price, rt.area, rt.bed, rt.guests]
    );
  }

  // 6种积分商品
  const pointsProducts = [
    { name: '免费升级房型券', description: '免费升级至下一等级房型', points_required: 500, stock: 50, product_type: 'room_upgrade' },
    { name: '双人早餐券', description: '双人自助早餐一份', points_required: 200, stock: 100, product_type: 'coupon' },
    { name: '欢迎水果券', description: '入住欢迎水果盘', points_required: 100, stock: 200, product_type: 'service' },
    { name: '延迟退房券', description: '延迟退房至下午2点', points_required: 300, stock: 80, product_type: 'service' },
    { name: '华美达定制保温杯', description: '华美达品牌定制316不锈钢保温杯', points_required: 800, stock: 30, product_type: 'physical' },
    { name: '华美达行政酒廊体验', description: '行政酒廊畅享下午茶+欢乐时光', points_required: 600, stock: 40, product_type: 'service' },
  ];
  for (const pp of pointsProducts) {
    await getDb().query(
      `INSERT INTO bk_points_products (name, description, points_required, stock, product_type, is_active)
       VALUES ($1,$2,$3,$4,$5,1)`,
      [pp.name, pp.description, pp.points_required, pp.stock, pp.product_type]
    );
  }

  console.log('[Postgres] 测试数据已插入: W9 + 华美达 + 积分商品');
}
