-- ===================================================
-- 浦东机场酒店通用订房系统 - 数据库建表
-- 支持 W9 / 华美达 双店通用，可扩展 N 家酒店
-- ===================================================

-- 1. 酒店主数据（双店通用）
CREATE TABLE IF NOT EXISTS bk_hotels (
  id            SERIAL PRIMARY KEY,
  hotel_code    VARCHAR(40) UNIQUE NOT NULL,
  name          VARCHAR(120) NOT NULL,
  brand         VARCHAR(60),
  star_level    INT DEFAULT 4,
  address       VARCHAR(255),
  longitude     NUMERIC(10,6),
  latitude      NUMERIC(10,6),
  phone         VARCHAR(40),
  check_in_time VARCHAR(20) DEFAULT '14:00',
  check_out_time VARCHAR(20) DEFAULT '12:00',
  airport_distance_km NUMERIC(5,2),
  shuttle_available BOOLEAN DEFAULT TRUE,
  pet_friendly  BOOLEAN DEFAULT FALSE,
  parking_info  TEXT,
  facilities    JSONB DEFAULT '[]'::JSONB,
  cover_image   TEXT,
  gallery       JSONB DEFAULT '[]'::JSONB,
  description   TEXT,
  status        VARCHAR(20) DEFAULT 'active',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 房型
CREATE TABLE IF NOT EXISTS bk_room_types (
  id            SERIAL PRIMARY KEY,
  hotel_id      INT NOT NULL REFERENCES bk_hotels(id),
  type_code     VARCHAR(40) NOT NULL,
  name          VARCHAR(120) NOT NULL,
  bed_type      VARCHAR(60),
  area_sqm      NUMERIC(5,1),
  max_guests    INT DEFAULT 2,
  base_price    NUMERIC(10,2) NOT NULL,
  weekend_price NUMERIC(10,2),
  holiday_price NUMERIC(10,2),
  hourly_price  NUMERIC(10,2),
  hourly_duration_h INT DEFAULT 4,
  facilities    JSONB DEFAULT '[]'::JSONB,
  cover_image   TEXT,
  gallery       JSONB DEFAULT '[]'::JSONB,
  description   TEXT,
  total_rooms   INT DEFAULT 10,
  status        VARCHAR(20) DEFAULT 'on_sale',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 日历库存（按天分配）
CREATE TABLE IF NOT EXISTS bk_inventory (
  id            SERIAL PRIMARY KEY,
  hotel_id      INT NOT NULL,
  room_type_id  INT NOT NULL,
  stay_date     DATE NOT NULL,
  total_rooms   INT NOT NULL,
  sold_rooms    INT DEFAULT 0,
  price_override NUMERIC(10,2),
  closed        BOOLEAN DEFAULT FALSE,
  UNIQUE(hotel_id, room_type_id, stay_date)
);
CREATE INDEX IF NOT EXISTS idx_bk_inv_date ON bk_inventory(stay_date);

-- 4. 订房订单
CREATE TABLE IF NOT EXISTS bk_bookings (
  id            SERIAL PRIMARY KEY,
  order_no      VARCHAR(40) UNIQUE NOT NULL,
  user_id       UUID,
  hotel_id      INT NOT NULL,
  room_type_id  INT NOT NULL,
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  nights        INT NOT NULL,
  rooms_count   INT DEFAULT 1,
  guest_name    VARCHAR(80) NOT NULL,
  guest_phone   VARCHAR(40) NOT NULL,
  guest_id_no   VARCHAR(40),
  guest_remark  TEXT,
  stay_type     VARCHAR(20) DEFAULT 'overnight',
  total_amount  NUMERIC(10,2) NOT NULL,
  coupon_id     INT,
  coupon_amount NUMERIC(10,2) DEFAULT 0,
  pay_amount    NUMERIC(10,2) NOT NULL,
  pay_status    VARCHAR(20) DEFAULT 'pending',
  pay_method    VARCHAR(20),
  pay_time      TIMESTAMPTZ,
  status        VARCHAR(20) DEFAULT 'pending',
  shuttle_required BOOLEAN DEFAULT FALSE,
  source        VARCHAR(40) DEFAULT 'mini_program',
  ext_data      JSONB,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bk_bookings_user ON bk_bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bk_bookings_hotel ON bk_bookings(hotel_id);
CREATE INDEX IF NOT EXISTS idx_bk_bookings_status ON bk_bookings(status);

-- 5. 接送机预约
CREATE TABLE IF NOT EXISTS bk_transfers (
  id            SERIAL PRIMARY KEY,
  transfer_no   VARCHAR(40) UNIQUE NOT NULL,
  booking_id    INT,
  user_id       UUID,
  hotel_id      INT NOT NULL,
  direction     VARCHAR(20) NOT NULL,
  airport_code  VARCHAR(20) DEFAULT 'PVG',
  flight_no     VARCHAR(40),
  flight_time   TIMESTAMPTZ NOT NULL,
  passengers    INT DEFAULT 1,
  contact_name  VARCHAR(80) NOT NULL,
  contact_phone VARCHAR(40) NOT NULL,
  vehicle_type  VARCHAR(40) DEFAULT 'sedan',
  fee_amount    NUMERIC(10,2) DEFAULT 0,
  status        VARCHAR(20) DEFAULT 'pending',
  remark        TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bk_transfers_user ON bk_transfers(user_id);

-- 6. 优惠券模板
CREATE TABLE IF NOT EXISTS bk_coupons (
  id            SERIAL PRIMARY KEY,
  code          VARCHAR(40) UNIQUE NOT NULL,
  name          VARCHAR(120) NOT NULL,
  hotel_id      INT,
  coupon_type   VARCHAR(20) DEFAULT 'amount',
  amount        NUMERIC(10,2),
  percent       NUMERIC(5,2),
  min_amount    NUMERIC(10,2) DEFAULT 0,
  valid_from    DATE,
  valid_to      DATE,
  total_quantity INT DEFAULT 100,
  used_quantity INT DEFAULT 0,
  status        VARCHAR(20) DEFAULT 'active',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 7. 用户领券
CREATE TABLE IF NOT EXISTS bk_user_coupons (
  id            SERIAL PRIMARY KEY,
  user_id       UUID NOT NULL,
  coupon_id     INT NOT NULL,
  status        VARCHAR(20) DEFAULT 'unused',
  used_at       TIMESTAMPTZ,
  booking_id    INT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
