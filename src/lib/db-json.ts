/**
 * 纯 JSON 文件数据库 — 无需任何外部依赖，无需编译
 * 数据存储在 data/booking.json，每次写入自动持久化
 */
import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'booking.json');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// ========== 内存中的数据 ==========
interface Hotel {
  id: string; hotel_code: string; name: string; brand?: string;
  address?: string; phone?: string; description?: string;
  latitude?: number; longitude?: number;
  has_airport_transfer: number; transfer_phone?: string;
  pet_friendly: number; admin_name?: string; admin_phone?: string;
  admin_email?: string; logo_url?: string; primary_color: string;
  status: string; created_at: string; updated_at: string;
}
interface RoomType {
  id: string; hotel_id: string; code: string; name: string;
  description?: string; base_price: number; area_sqm?: number;
  bed_type?: string; max_guests: number; amenities?: string;
  image_url?: string; sort_order: number;
}
interface Inventory {
  id: string; room_type_id: string; date: string;
  available_rooms: number; price?: number;
}
interface Booking {
  id: string; hotel_id: string; room_type_id: string;
  guest_name: string; guest_phone: string; guest_email?: string;
  check_in_date: string; check_out_date: string; nights: number;
  room_count: number; total_price: number; coupon_id?: string;
  discount_amount: number; final_price: number; status: string;
  pay_status: string; pay_method?: string; special_requests?: string;
  created_at: string;
}
interface Transfer {
  id: string; hotel_id: string; booking_id?: string;
  guest_name: string; guest_phone: string; transfer_type: string;
  pickup_date: string; pickup_time: string; pickup_location: string;
  drop_location: string; vehicle_type: string; passenger_count: number;
  luggage_count: number; flight_number?: string; remarks?: string;
  price: number; status: string; created_at: string;
}
interface Coupon {
  id: string; hotel_id: string; code: string; name: string;
  discount_type: string; discount_value: number; min_order_amount: number;
  max_discount?: number; start_date?: string; end_date?: string;
  total_quantity: number; used_quantity: number; is_active: number;
}
interface UserCoupon {
  id: string; coupon_id: string; user_phone: string;
  used: number; used_at?: string; booking_id?: string; obtained_at: string;
}
interface PointsLog {
  id: string; user_phone: string; points: number;
  action: string; source?: string; booking_id?: string; created_at: string;
}
interface UserPoints {
  id: string; user_phone: string; total_points: number;
  used_points: number; level: number; updated_at: string;
}
interface PointsProduct {
  id: string; hotel_id?: string; name: string; description?: string;
  points_required: number; stock: number; image_url?: string;
  product_type: string; is_active: number; created_at: string;
}
interface PointsRedemption {
  id: string; user_phone: string; product_id: string;
  points_spent: number; status: string; booking_id?: string; created_at: string;
}
interface Distribution {
  id: string; inviter_phone: string; invitee_phone: string;
  level: number; commission_rate: number; status: string; created_at: string;
}
interface DistributionCommission {
  id: string; inviter_phone: string; invitee_phone: string;
  booking_id: string; order_amount: number; commission_rate: number;
  commission_amount: number; status: string; settled_at?: string; created_at: string;
}

interface Database {
  hotels: Hotel[];
  room_types: RoomType[];
  inventory: Inventory[];
  bookings: Booking[];
  transfers: Transfer[];
  coupons: Coupon[];
  user_coupons: UserCoupon[];
  points_logs: PointsLog[];
  user_points: UserPoints[];
  points_products: PointsProduct[];
  points_redemptions: PointsRedemption[];
  distributions: Distribution[];
  distribution_commissions: DistributionCommission[];
}

let data: Database = { hotels: [], room_types: [], inventory: [], bookings: [], transfers: [], coupons: [], user_coupons: [], points_logs: [], user_points: [], points_products: [], points_redemptions: [], distributions: [], distribution_commissions: [] };
let dirty = false;

function loadDb(): void {
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      data = JSON.parse(raw);
    } catch {
      data = { hotels: [], room_types: [], inventory: [], bookings: [], transfers: [], coupons: [], user_coupons: [], points_logs: [], user_points: [], points_products: [], points_redemptions: [], distributions: [], distribution_commissions: [] };
    }
  }
}

function saveDb(): void {
  if (!dirty) return;
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  dirty = false;
}

// 自动定期保存
let saveTimer: ReturnType<typeof setInterval> | null = null;
function startAutoSave(): void {
  if (saveTimer) return;
  saveTimer = setInterval(() => { if (dirty) saveDb(); }, 2000);
}

loadDb();
startAutoSave();

// ========== 查询函数 ==========

export async function query<T extends Record<string, unknown> = Record<string, unknown>>(
  sql: string, params?: unknown[]
): Promise<T[]> {
  dirty = true; // 标记为脏，下次自动保存
  return runSelect<T>(sql, params);
}

export async function queryOne<T extends Record<string, unknown> = Record<string, unknown>>(
  sql: string, params?: unknown[]
): Promise<T | null> {
  dirty = true;
  const rows = runSelect<T>(sql, params);
  return rows[0] || null;
}

export async function execute(sql: string, params?: unknown[]): Promise<number> {
  dirty = true;
  const result = runMutate(sql, params);
  saveDb();
  return result.changes;
}

export async function insertReturning(sql: string, params?: unknown[]): Promise<{ id: string } | null> {
  dirty = true;
  const result = runMutate(sql, params);
  saveDb();
  return result.lastId ? { id: result.lastId } : null;
}

export const queryAll = query;

// ========== SQL 解析 & 执行 ==========

function runSelect<T>(sql: string, params?: unknown[]): T[] {
  const ql = sql.trim().toLowerCase();
  const p = params || [];

  if (ql.startsWith('select')) {
    if (ql.includes('from bk_hotels')) return selectHotels<T>(ql, p);
    if (ql.includes('from bk_room_types')) return selectRoomTypes<T>(ql, p);
    if (ql.includes('from bk_bookings')) return selectBookings<T>(ql, p);
    if (ql.includes('from bk_transfers')) return selectTransfers<T>(ql, p);
    if (ql.includes('from bk_coupons')) return selectCoupons<T>(ql, p);
    if (ql.includes('from bk_inventory')) return selectInventory<T>(ql, p);
    if (ql.includes('from bk_user_coupons')) return selectUserCoupons<T>(ql, p);
    if (ql.includes('from bk_points_log')) return selectPointsLogs<T>(ql, p);
    if (ql.includes('from bk_user_points')) return selectUserPoints<T>(ql, p);
    if (ql.includes('from bk_points_products')) return selectPointsProducts<T>(ql, p);
    if (ql.includes('from bk_points_redemptions')) return selectPointsRedemptions<T>(ql, p);
    if (ql.includes('from bk_distribution')) return selectDistributions<T>(ql, p);
    if (ql.includes('from bk_distribution_commission')) return selectDistributionCommissions<T>(ql, p);
    if (ql.includes('count(*)')) return selectCount<T>(ql, p);
  }

  console.warn('[JSON-DB] Unknown SELECT:', sql.substring(0, 60));
  return [];
}

function runMutate(sql: string, params?: unknown[]): { changes: number; lastId: string } {
  const ql = sql.trim().toLowerCase();
  const p = params || [];
  let changes = 0;
  let lastId = '';
  const now = new Date().toISOString();

  if (ql.startsWith('insert into bk_hotels')) {
    const hotel: Hotel = {
      id: randomUUID().slice(0, 8), hotel_code: String(p[0]), name: String(p[1]),
      brand: String(p[2] ?? ''), address: String(p[3] ?? ''), phone: String(p[4] ?? ''),
      description: String(p[5] ?? ''), has_airport_transfer: Number(p[6] ?? 0),
      transfer_phone: String(p[7] ?? ''), pet_friendly: Number(p[8] ?? 0),
      admin_name: String(p[9] ?? ''), admin_phone: String(p[10] ?? ''),
      status: String(p[11] ?? 'pending'),
      primary_color: '#1890ff', created_at: now, updated_at: now,
    };
    data.hotels.push(hotel);
    lastId = hotel.id; changes = 1;
  } else if (ql.startsWith('insert into bk_room_types')) {
    const rt: RoomType = {
      id: randomUUID().slice(0, 8), hotel_id: String(p[0]), code: String(p[1]),
      name: String(p[2]), base_price: Number(p[3]), area_sqm: Number(p[4] ?? null),
      bed_type: String(p[5] ?? ''), max_guests: Number(p[6] ?? 2),
      sort_order: 0,
    };
    data.room_types.push(rt);
    lastId = rt.id; changes = 1;
  } else if (ql.startsWith('insert into bk_bookings')) {
    const b: Booking = {
      id: randomUUID().slice(0, 8), hotel_id: String(p[0]), room_type_id: String(p[1]),
      guest_name: String(p[2]), guest_phone: String(p[3]),
      guest_email: String(p[4] ?? ''), check_in_date: String(p[5]),
      check_out_date: String(p[6]), nights: Number(p[7] ?? 1),
      room_count: Number(p[8] ?? 1), total_price: Number(p[9]),
      coupon_id: String(p[10] ?? ''), discount_amount: Number(p[11] ?? 0),
      final_price: Number(p[12]), status: String(p[13] ?? 'confirmed'),
      pay_status: 'unpaid', special_requests: String(p[14] ?? ''),
      created_at: now,
    };
    data.bookings.push(b);
    lastId = b.id; changes = 1;
  } else if (ql.startsWith('insert into bk_transfers')) {
    const t: Transfer = {
      id: randomUUID().slice(0, 8), hotel_id: String(p[0]),
      guest_name: String(p[1]), guest_phone: String(p[2]),
      transfer_type: String(p[3]), pickup_date: String(p[4]),
      pickup_time: String(p[5]), pickup_location: String(p[6]),
      drop_location: String(p[7]), vehicle_type: String(p[8] ?? 'sedan'),
      passenger_count: Number(p[9] ?? 1), luggage_count: Number(p[10] ?? 1),
      flight_number: String(p[11] ?? ''), remarks: String(p[12] ?? ''),
      price: Number(p[13]), status: 'pending', created_at: now,
    };
    data.transfers.push(t);
    lastId = t.id; changes = 1;
  } else if (ql.startsWith('insert into bk_coupons')) {
    const c: Coupon = {
      id: randomUUID().slice(0, 8), hotel_id: String(p[0]), code: String(p[1]),
      name: String(p[2]), discount_type: String(p[3] ?? 'fixed'),
      discount_value: Number(p[4]), min_order_amount: Number(p[5] ?? 0),
      start_date: String(p[6] ?? ''), end_date: String(p[7] ?? ''),
      total_quantity: Number(p[8] ?? 100), used_quantity: 0, is_active: 1,
    };
    data.coupons.push(c);
    lastId = c.id; changes = 1;
  } else if (ql.startsWith('insert into bk_inventory')) {
    const inv: Inventory = {
      id: randomUUID().slice(0, 8), room_type_id: String(p[0]),
      date: String(p[1]), available_rooms: Number(p[2] ?? 10),
      price: Number(p[3] ?? null),
    };
    data.inventory.push(inv);
    lastId = inv.id; changes = 1;
  } else if (ql.startsWith('insert into bk_points_log')) {
    const pl: PointsLog = {
      id: randomUUID().slice(0, 8), user_phone: String(p[0]),
      points: Number(p[1]), action: String(p[2]),
      source: String(p[3] ?? ''), booking_id: String(p[4] ?? ''),
      created_at: now,
    };
    data.points_logs.push(pl);
    lastId = pl.id; changes = 1;
  } else if (ql.startsWith('insert into bk_user_points')) {
    const up: UserPoints = {
      id: randomUUID().slice(0, 8), user_phone: String(p[0]),
      total_points: Number(p[1] ?? 0), used_points: Number(p[2] ?? 0),
      level: Number(p[3] ?? 1), updated_at: now,
    };
    data.user_points.push(up);
    lastId = up.id; changes = 1;
  } else if (ql.startsWith('insert into bk_points_products')) {
    const pp: PointsProduct = {
      id: randomUUID().slice(0, 8), hotel_id: String(p[0] ?? ''),
      name: String(p[1]), description: String(p[2] ?? ''),
      points_required: Number(p[3]), stock: Number(p[4] ?? 0),
      image_url: String(p[5] ?? ''), product_type: String(p[6] ?? 'physical'),
      is_active: Number(p[7] ?? 1), created_at: now,
    };
    data.points_products.push(pp);
    lastId = pp.id; changes = 1;
  } else if (ql.startsWith('insert into bk_points_redemptions')) {
    const pr: PointsRedemption = {
      id: randomUUID().slice(0, 8), user_phone: String(p[0]),
      product_id: String(p[1]), points_spent: Number(p[2]),
      status: String(p[3] ?? 'pending'), booking_id: String(p[4] ?? ''),
      created_at: now,
    };
    data.points_redemptions.push(pr);
    lastId = pr.id; changes = 1;
  } else if (ql.startsWith('insert into bk_distribution')) {
    const d: Distribution = {
      id: randomUUID().slice(0, 8), inviter_phone: String(p[0]),
      invitee_phone: String(p[1]), level: Number(p[2] ?? 1),
      commission_rate: Number(p[3] ?? 0.05), status: String(p[4] ?? 'active'),
      created_at: now,
    };
    data.distributions.push(d);
    lastId = d.id; changes = 1;
  } else if (ql.startsWith('insert into bk_distribution_commission')) {
    const dc: DistributionCommission = {
      id: randomUUID().slice(0, 8), inviter_phone: String(p[0]),
      invitee_phone: String(p[1]), booking_id: String(p[2]),
      order_amount: Number(p[3]), commission_rate: Number(p[4]),
      commission_amount: Number(p[5]), status: String(p[6] ?? 'pending'),
      created_at: now,
    };
    data.distribution_commissions.push(dc);
    lastId = dc.id; changes = 1;
  } else if (ql.startsWith('update bk_hotels')) {
    const id = String(p[p.length - 1]);
    const hotel = data.hotels.find(h => h.id === id);
    if (hotel) {
      if (ql.includes('status=')) {
        const statusVal = p[0];
        hotel.status = String(statusVal);
        changes = 1;
      } else {
        // 通用字段更新
        const fields = (ql.match(/(\w+)= /g) || []) as string[];
        fields.forEach((f, i) => {
          const field = f.replace('=', '').trim();
          if (field in hotel && p[i] !== undefined) {
            (hotel as unknown as Record<string, unknown>)[field] = p[i];
          }
        });
        hotel.updated_at = now;
        changes = 1;
      }
    }
  } else if (ql.startsWith('update bk_bookings')) {
    const id = String(p[p.length - 1]);
    const booking = data.bookings.find(b => b.id === id);
    if (booking) {
      if (ql.includes('status=')) booking.status = String(p[0]);
      if (ql.includes('pay_status=')) booking.pay_status = String(p[0]);
      changes = 1;
    }
  } else if (ql.startsWith('update bk_transfers')) {
    const id = String(p[p.length - 1]);
    const t = data.transfers.find(x => x.id === id);
    if (t) { t.status = String(p[0]); changes = 1; }
  } else if (ql.startsWith('update bk_user_points')) {
    const phone = String(p[p.length - 1]);
    const up = data.user_points.find(x => x.user_phone === phone);
    if (up) {
      if (ql.includes('total_points=total_points+')) up.total_points = up.total_points + Math.abs(Number(p[0]));
      else if (ql.includes('total_points=total_points-')) up.total_points = Math.max(0, up.total_points - Math.abs(Number(p[0])));
      else if (ql.includes('total_points=?')) up.total_points = Number(p[0]);
      if (ql.includes('used_points=?')) up.used_points = Number(p[1] ?? 0);
      if (ql.includes('level=?')) up.level = Number(p[p.length > 1 ? 1 : 0] ?? 1);
      up.updated_at = now;
      changes = 1;
    }
  } else if (ql.startsWith('update bk_points_products')) {
    const id = String(p[p.length - 1]);
    const pp = data.points_products.find(x => x.id === id);
    if (pp && ql.includes('stock=stock-')) {
      pp.stock = Math.max(0, pp.stock - Math.abs(Number(p[0])));
      changes = 1;
    }
  } else if (ql.startsWith('update bk_distribution_commission')) {
    const id = String(p[p.length - 1]);
    const dc = data.distribution_commissions.find(x => x.id === id);
    if (dc) {
      if (ql.includes('status=?')) dc.status = String(p[0]);
      if (ql.includes('settled_at=?')) dc.settled_at = String(p[0]);
      changes = 1;
    }
  } else if (ql.startsWith('update bk_inventory')) {
    const roomTypeId = String(p[0]);
    const date = String(p[1]);
    const inv = data.inventory.find(i => i.room_type_id === roomTypeId && i.date === date);
    if (inv) {
      if (p[2] !== undefined) inv.available_rooms = Number(p[2]);
      if (p[3] !== undefined) inv.price = Number(p[3]);
      changes = 1;
    }
  } else if (ql.startsWith('last_insert_rowid()')) {
    lastId = data.hotels[data.hotels.length - 1]?.id || '';
    changes = 1;
  } else {
    console.warn('[JSON-DB] Unknown mutate:', sql.substring(0, 60));
  }

  return { changes, lastId };
}

// ========== SELECT 解析 ==========

function selectHotels<T>(ql: string, p: unknown[]): T[] {
  let rows = [...data.hotels];

  if (ql.includes("hotel_code='")) {
    const code = ql.match(/hotel_code='([^']+)'/)?.[1];
    if (code) rows = rows.filter(h => h.hotel_code === code);
  }
  if (ql.includes("status='active'")) rows = rows.filter(h => h.status === 'active');
  if (ql.includes("status='")) {
    const m = ql.match(/status='([^']+)'/);
    if (m) rows = rows.filter(h => h.status === m[1]);
  }
  if (ql.includes('?')) {
    // 动态过滤（admin Hotels API）
    if (ql.includes('WHERE status=?')) {
      rows = rows.filter(h => h.status === String(p[0]));
    }
  }
  if (ql.includes('ORDER BY created_at DESC')) rows.reverse();
  return rows as T[];
}

function selectRoomTypes<T>(ql: string, p: unknown[]): T[] {
  let rows = [...data.room_types];
  if (ql.includes('hotel_id=?')) rows = rows.filter(r => r.hotel_id === String(p[0]));
  if (ql.includes('ORDER BY base_price')) rows.sort((a, b) => a.base_price - b.base_price);
  return rows as T[];
}

function selectBookings<T>(ql: string, p: unknown[]): T[] {
  let rows = [...data.bookings];
  if (ql.includes('guest_phone=?')) rows = rows.filter(b => b.guest_phone === String(p[0]));
  if (ql.includes('ORDER BY created_at DESC')) rows.reverse();
  if (ql.includes('LIMIT')) {
    const n = parseInt(String(p[p.length - 1]), 10);
    rows = rows.slice(0, n);
  }
  return rows as T[];
}

function selectTransfers<T>(ql: string, p: unknown[]): T[] {
  let rows = [...data.transfers];
  if (ql.includes('guest_phone=?')) rows = rows.filter(t => t.guest_phone === String(p[0]));
  if (ql.includes('ORDER BY created_at DESC')) rows.reverse();
  if (ql.includes('LIMIT')) rows = rows.slice(0, 100);
  return rows as T[];
}

function selectCoupons<T>(ql: string, p: unknown[]): T[] {
  let rows = [...data.coupons];
  rows = rows.filter(c => c.is_active === 1 && c.used_quantity < c.total_quantity);
  if (ql.includes('hotel_id=?')) rows = rows.filter(c => c.hotel_id === String(p[p.length - 1]));
  if (ql.includes('ORDER BY id DESC')) rows.reverse();
  return rows as T[];
}

function selectInventory<T>(_ql: string, _p: unknown[]): T[] {
  return [...data.inventory] as T[];
}

function selectUserCoupons<T>(_ql: string, _p: unknown[]): T[] {
  return [...data.user_coupons] as T[];
}

function selectPointsLogs<T>(ql: string, p: unknown[]): T[] {
  let rows = [...data.points_logs];
  if (ql.includes('user_phone=?')) rows = rows.filter(r => r.user_phone === String(p[0]));
  if (ql.includes('ORDER BY created_at DESC')) rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (ql.includes('LIMIT')) {
    const n = parseInt(String(p[p.length - 1]), 10);
    rows = rows.slice(0, n);
  }
  return rows as T[];
}

function selectUserPoints<T>(ql: string, p: unknown[]): T[] {
  let rows = [...data.user_points];
  if (ql.includes('user_phone=?')) rows = rows.filter(r => r.user_phone === String(p[0]));
  return rows as T[];
}

function selectPointsProducts<T>(_ql: string, _p: unknown[]): T[] {
  let rows = [...data.points_products];
  rows = rows.filter(r => r.is_active === 1);
  return rows as T[];
}

function selectPointsRedemptions<T>(ql: string, p: unknown[]): T[] {
  let rows = [...data.points_redemptions];
  if (ql.includes('user_phone=?')) rows = rows.filter(r => r.user_phone === String(p[0]));
  if (ql.includes('ORDER BY created_at DESC')) rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return rows as T[];
}

function selectDistributions<T>(ql: string, p: unknown[]): T[] {
  let rows = [...data.distributions];
  if (ql.includes('inviter_phone=?')) rows = rows.filter(r => r.inviter_phone === String(p[0]));
  if (ql.includes('invitee_phone=?')) rows = rows.filter(r => r.invitee_phone === String(p[0]));
  if (ql.includes('status=?')) rows = rows.filter(r => r.status === String(ql.indexOf('invitee_phone=?') >= 0 ? p[1] : p[0]));
  if (ql.includes('ORDER BY created_at DESC')) rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return rows as T[];
}

function selectDistributionCommissions<T>(ql: string, p: unknown[]): T[] {
  let rows = [...data.distribution_commissions];
  if (ql.includes('inviter_phone=?')) rows = rows.filter(r => r.inviter_phone === String(p[0]));
  if (ql.includes('status=?')) rows = rows.filter(r => r.status === String(p[p.length - 1]));
  if (ql.includes('ORDER BY created_at DESC')) rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return rows as T[];
}

function selectCount<T>(ql: string, _p: unknown[]): T[] {
  if (ql.includes('from bk_hotels')) return [{ count: data.hotels.length }] as T[];
  if (ql.includes('from bk_points_log')) return [{ count: data.points_logs.length }] as T[];
  if (ql.includes('from bk_distribution')) return [{ count: data.distributions.length }] as T[];
  return [{ count: 0 }] as T[];
}

// ========== 初始化 ==========

export function initDatabase(): void {
  loadDb();
  console.log('[JSON-DB] 数据库就绪:', DB_PATH);
}

export async function seedDatabase(): Promise<void> {
  loadDb();
  if (data.hotels.length > 0) {
    console.log('[JSON-DB] 数据已存在，跳过 seed');
    return;
  }

  const now = new Date().toISOString();

  // ── 积分商品种子数据（先于酒店数据检查，因为要确保每次init都有） ──
  const products: PointsProduct[] = [
    { id: randomUUID().slice(0, 8), name: '免费升级房型券', description: '免费升级至下一等级房型', points_required: 500, stock: 50, product_type: 'room_upgrade', is_active: 1, created_at: now },
    { id: randomUUID().slice(0, 8), name: '双人早餐券', description: '双人自助早餐一份', points_required: 200, stock: 100, product_type: 'coupon', is_active: 1, created_at: now },
    { id: randomUUID().slice(0, 8), name: '欢迎水果券', description: '入住欢迎水果盘', points_required: 100, stock: 200, product_type: 'service', is_active: 1, created_at: now },
    { id: randomUUID().slice(0, 8), name: '延迟退房券', description: '延迟退房至下午2点', points_required: 300, stock: 80, product_type: 'service', is_active: 1, created_at: now },
    { id: randomUUID().slice(0, 8), name: '华美达定制保温杯', description: '华美达品牌定制316不锈钢保温杯', points_required: 800, stock: 30, product_type: 'physical', is_active: 1, created_at: now },
    { id: randomUUID().slice(0, 8), hotel_id: 'ramada-hotel', name: '华美达行政酒廊体验', description: '行政酒廊畅享下午茶+欢乐时光', points_required: 600, stock: 40, product_type: 'service', is_active: 1, created_at: now },
  ];
  for (const pp of products) {
    const exists = data.points_products.find(x => x.name === pp.name);
    if (!exists) data.points_products.push(pp);
  }
  dirty = true;

  // W9 酒店
  const w9: Hotel = {
    id: 'w9-hotel', hotel_code: 'w9', name: 'W9 酒店', brand: 'W9',
    address: '上海市浦东新区机场镇', phone: '021-12345678',
    description: '近浦东机场，24小时接送机',
    has_airport_transfer: 1, transfer_phone: '13800138000', pet_friendly: 0,
    admin_name: '张经理', admin_phone: '13800138000',
    status: 'active', primary_color: '#1890ff', created_at: now, updated_at: now,
  };
  data.hotels.push(w9);

  const w9Rooms: RoomType[] = [
    { id: 'w9-rt1', hotel_id: w9.id, code: 'standard', name: '标准大床房', base_price: 299, area_sqm: 25, bed_type: '1.8m大床', max_guests: 2, sort_order: 0 },
    { id: 'w9-rt2', hotel_id: w9.id, code: 'twin', name: '标准双床房', base_price: 329, area_sqm: 28, bed_type: '1.2m双床', max_guests: 2, sort_order: 1 },
    { id: 'w9-rt3', hotel_id: w9.id, code: 'deluxe', name: '豪华大床房', base_price: 399, area_sqm: 35, bed_type: '1.8m大床', max_guests: 2, sort_order: 2 },
    { id: 'w9-rt4', hotel_id: w9.id, code: 'suite', name: '商务套房', base_price: 599, area_sqm: 50, bed_type: '1.8m大床+客厅', max_guests: 3, sort_order: 3 },
  ];
  data.room_types.push(...w9Rooms);

  // 华美达
  const ramada: Hotel = {
    id: 'ramada-hotel', hotel_code: 'ramada', name: '华美达酒店', brand: 'Ramada',
    address: '上海市浦东新区川沙镇', phone: '021-87654321',
    description: '国际品牌，商务首选',
    has_airport_transfer: 1, transfer_phone: '13900139000', pet_friendly: 1,
    admin_name: '李经理', admin_phone: '13900139000',
    status: 'active', primary_color: '#52c41a', created_at: now, updated_at: now,
  };
  data.hotels.push(ramada);

  const ramadaRooms: RoomType[] = [
    { id: 'ramada-rt1', hotel_id: ramada.id, code: 'superior', name: '高级大床房', base_price: 459, area_sqm: 32, bed_type: '1.8m大床', max_guests: 2, sort_order: 0 },
    { id: 'ramada-rt2', hotel_id: ramada.id, code: 'superior_twin', name: '高级双床房', base_price: 489, area_sqm: 35, bed_type: '1.2m双床', max_guests: 2, sort_order: 1 },
    { id: 'ramada-rt3', hotel_id: ramada.id, code: 'business', name: '商务大床房', base_price: 559, area_sqm: 40, bed_type: '1.8m大床', max_guests: 2, sort_order: 2 },
    { id: 'ramada-rt4', hotel_id: ramada.id, code: 'executive', name: '行政套房', base_price: 899, area_sqm: 65, bed_type: '1.8m大床+客厅', max_guests: 3, sort_order: 3 },
  ];
  data.room_types.push(...ramadaRooms);

  dirty = true;
  saveDb();
  console.log('[JSON-DB] 测试数据已插入: W9 + 华美达');
}
