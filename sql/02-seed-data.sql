-- ===================================================
-- 双酒店预置数据 + 房型 + 优惠券
-- ===================================================

INSERT INTO bk_hotels (hotel_code, name, brand, star_level, address, longitude, latitude, phone, airport_distance_km, pet_friendly, parking_info, facilities, description, cover_image)
VALUES
('w9', '浦东机场 W9 酒店', 'W9 商务', 4, '上海市浦东新区机场大道 W9 号', 121.815, 31.143, '021-8888-W900', 1.5, TRUE, 'W9 商务长效免费停车（住客72小时免费，非住客10元/小时）', '["免费WiFi","24小时前台","商务中心","健身房","行李寄存","接送机","宠物友好","长效停车"]'::JSONB, '浦东机场 W9 酒店，距 PVG T2 航站楼仅 1.5 公里，5 分钟接驳车。商务定位，长住特惠+宠物友好+长效免费停车，机场转机、航司机组、跨国商旅首选。', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'),
('ramada', '浦东机场华美达酒店', '温德姆华美达', 4, '上海市浦东新区机场迎宾大道 1601 号', 121.804, 31.148, '021-6888-8888', 2.0, FALSE, '免费停车（住客）', '["免费WiFi","24小时前台","中西餐厅","商务中心","会议室","健身房","接送机","行李寄存"]'::JSONB, '浦东机场华美达酒店，国际品牌背书，距 PVG 机场 2 公里，免费 24 小时机场接送。配套餐房套餐、亲子家庭房、商务会议厅，国际差旅、入境商旅、家庭出游首选。', 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800')
ON CONFLICT (hotel_code) DO UPDATE SET
    name = EXCLUDED.name,
    brand = EXCLUDED.brand,
    star_level = EXCLUDED.star_level,
    address = EXCLUDED.address,
    phone = EXCLUDED.phone,
    airport_distance_km = EXCLUDED.airport_distance_km,
    pet_friendly = EXCLUDED.pet_friendly,
    parking_info = EXCLUDED.parking_info,
    facilities = EXCLUDED.facilities,
    cover_image = EXCLUDED.cover_image,
    description = EXCLUDED.description,
    status = 'active';

-- W9 房型
INSERT INTO bk_room_types (hotel_id, type_code, name, bed_type, area_sqm, max_guests, base_price, weekend_price, hourly_price, hourly_duration_h, facilities, description, total_rooms, cover_image) VALUES
((SELECT id FROM bk_hotels WHERE hotel_code='w9'), 'w9_std', '商务大床房', '1.8m 大床', 28, 2, 399, 459, 199, 4, '["32寸电视","独立卫浴","商务办公桌","免费宽带","品牌洗漱"]'::JSONB, '商务定位标准房型，28 平米大床，免费机场接驳。', 30, 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600'),
((SELECT id FROM bk_hotels WHERE hotel_code='w9'), 'w9_twin', '商务双床房', '2x1.2m 双床', 30, 2, 429, 489, 219, 4, '["32寸电视","独立卫浴","商务办公桌","免费宽带"]'::JSONB, '商务双床房，适合同事/朋友出差。', 20, 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600'),
((SELECT id FROM bk_hotels WHERE hotel_code='w9'), 'w9_pet', '宠物友好套房', '1.5m 大床+宠物床', 35, 2, 599, 699, NULL, NULL, '["宠物专用床","宠物碗具","驱虫毯","43寸电视","独立卫浴"]'::JSONB, '宠物友好套房，配备宠物专用床+食盆+毛毯，押金 500 元入住时收取。', 8, 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=600'),
((SELECT id FROM bk_hotels WHERE hotel_code='w9'), 'w9_long', '长住公寓房', '1.8m 大床+小厨房', 45, 2, 7999, NULL, NULL, NULL, '["独立厨房","洗衣机","43寸电视","沙发会客区","商务办公桌"]'::JSONB, '长住公寓房（月租价 ¥7999/月），含独立小厨房、洗衣机，适合 W9 物业长期商务客。', 5, 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600');

-- 华美达房型
INSERT INTO bk_room_types (hotel_id, type_code, name, bed_type, area_sqm, max_guests, base_price, weekend_price, hourly_price, hourly_duration_h, facilities, description, total_rooms, cover_image) VALUES
((SELECT id FROM bk_hotels WHERE hotel_code='ramada'), 'r_std', '高级大床房', '1.8m 大床', 32, 2, 459, 559, NULL, NULL, '["43寸电视","独立卫浴","品牌洗漱","保险柜","迷你吧"]'::JSONB, '华美达国际品牌标配大床房，含双早。', 40, 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600'),
((SELECT id FROM bk_hotels WHERE hotel_code='ramada'), 'r_twin', '高级双床房', '2x1.2m 双床', 32, 2, 479, 579, NULL, NULL, '["43寸电视","独立卫浴","保险柜","迷你吧"]'::JSONB, '华美达双床房，商务差旅+亲子均可。', 30, 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600'),
((SELECT id FROM bk_hotels WHERE hotel_code='ramada'), 'r_family', '家庭亲子房', '1.8m+1.2m', 45, 4, 699, 799, NULL, NULL, '["儿童洗漱","儿童拖鞋","43寸电视","保险柜","沙发"]'::JSONB, '亲子家庭房，4 人入住，含 2 大早餐+儿童布草。', 15, 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600'),
((SELECT id FROM bk_hotels WHERE hotel_code='ramada'), 'r_suite', '行政套房', '1.8m 大床+客厅', 55, 2, 999, 1199, NULL, NULL, '["55寸电视","独立客厅","行政酒廊","商务办公桌"]'::JSONB, '行政套房，含行政酒廊使用权，适合高端商旅。', 6, 'https://images.unsplash.com/photo-1591088398332-8a7791972843?w=600');

-- 优惠券
INSERT INTO bk_coupons (code, name, hotel_id, coupon_type, amount, min_amount, valid_from, valid_to, total_quantity) VALUES
('WELCOME50', '新人立减 50', NULL, 'amount', 50, 200, CURRENT_DATE, CURRENT_DATE + INTERVAL '90 days', 500),
('AIRPORT100', '机场客户立减 100', NULL, 'amount', 100, 400, CURRENT_DATE, CURRENT_DATE + INTERVAL '60 days', 200),
('W9PET80', 'W9 宠物友好房专享 80 元', (SELECT id FROM bk_hotels WHERE hotel_code='w9'), 'amount', 80, 500, CURRENT_DATE, CURRENT_DATE + INTERVAL '90 days', 100),
('RAMADA10P', '华美达 9 折', (SELECT id FROM bk_hotels WHERE hotel_code='ramada'), 'percent', NULL, 300, CURRENT_DATE, CURRENT_DATE + INTERVAL '60 days', 300);
