'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

type Stat = {
  overview: { total_orders?: string; paid_orders?: string; total_revenue?: string; total_nights?: string };
  by_hotel: Array<{ hotel_id: number; hotel_name: string; orders: string; revenue: string }>;
  by_room_type: Array<{ room_type_id: number; room_type_name: string; orders: string; revenue: string }>;
  transfers: { total?: string; pending?: string };
  coupon_usage: { used_count?: string; discount_total?: string };
};

type Booking = {
  id: number;
  order_no: string;
  hotel_name: string;
  room_type_name: string;
  check_in_date: string;
  check_out_date: string;
  nights: number;
  guest_name: string;
  guest_phone: string;
  pay_amount: string;
  pay_status: string;
  status: string;
  created_at: string;
};

type RoomType = {
  id: number;
  hotel_id: number;
  name: string;
  base_price: string;
  total_rooms: number;
  status: string;
};

export default function AdminBookingPage() {
  const [tab, setTab] = useState<'dashboard' | 'orders' | 'rooms'>('dashboard');
  const [stat, setStat] = useState<Stat | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [rooms, setRooms] = useState<RoomType[]>([]);

  const loadStat = () => {
    fetch('/api/booking/stats').then((r) => r.json()).then(setStat);
  };

  const loadBookings = () => {
    fetch('/api/booking/orders?admin=1&limit=50').then((r) => r.json()).then((d) => setBookings(d.bookings || []));
  };

  const loadRooms = () => {
    fetch('/api/booking/rooms?admin=1').then((r) => r.json()).then((d) => setRooms(d.room_types || []));
  };

  useEffect(() => {
    if (tab === 'dashboard') loadStat();
    else if (tab === 'orders') loadBookings();
    else if (tab === 'rooms') loadRooms();
  }, [tab]);

  const confirmOrder = async (orderNo: string) => {
    const r = await fetch('/api/booking/orders', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_no: orderNo, action: 'confirm' }),
    });
    const d = await r.json();
    if (d.ok) loadBookings();
    else alert(d.error || '操作失败');
  };

  const checkIn = async (orderNo: string) => {
    const r = await fetch('/api/booking/orders', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_no: orderNo, action: 'check_in' }),
    });
    const d = await r.json();
    if (d.ok) loadBookings();
    else alert(d.error || '操作失败');
  };

  const toggleRoom = async (id: number, status: string) => {
    const r = await fetch('/api/booking/rooms', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: status === 'on_sale' ? 'off_sale' : 'on_sale' }),
    });
    const d = await r.json();
    if (d.ok) loadRooms();
    else alert(d.error || '操作失败');
  };

  const ov = stat?.overview || {};
  const occRate = ov.total_nights && ov.paid_orders ? '-' : '-';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-slate-800 to-slate-700 text-white px-6 py-4 shadow">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold">🛏️ 订房系统管理后台</h1>
          <div className="flex gap-2 text-sm">
            <Link href="/booking" className="px-3 py-1 bg-white/20 rounded">🏠 用户端</Link>
            <Link href="/dashboard" className="px-3 py-1 bg-white/20 rounded">📊 主控台</Link>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="flex gap-2 mb-4">
          {[
            { v: 'dashboard', label: '📊 数据看板' },
            { v: 'orders', label: '📦 订单管理' },
            { v: 'rooms', label: '🛏️ 房态管理' },
          ].map((t) => (
            <button
              key={t.v}
              onClick={() => setTab(t.v as 'dashboard' | 'orders' | 'rooms')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${tab === t.v ? 'bg-blue-600 text-white' : 'bg-white border'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 数据看板 */}
        {tab === 'dashboard' && stat && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Card label="总订单" value={ov.total_orders || '0'} unit="单" color="blue" />
              <Card label="已支付" value={ov.paid_orders || '0'} unit="单" color="emerald" />
              <Card label="总营收" value={Number(ov.total_revenue || 0).toLocaleString()} unit="元" color="red" />
              <Card label="总间夜" value={ov.total_nights || '0'} unit="间夜" color="purple" />
              <Card label="接送机预约" value={stat.transfers.total || '0'} unit="单" color="amber" />
              <Card label="待确认接送" value={stat.transfers.pending || '0'} unit="单" color="orange" />
              <Card label="优惠券使用" value={stat.coupon_usage.used_count || '0'} unit="次" color="pink" />
              <Card label="优惠总额" value={Number(stat.coupon_usage.discount_total || 0).toLocaleString()} unit="元" color="cyan" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl shadow p-4">
                <h3 className="font-bold mb-3">🏨 各酒店营收</h3>
                {stat.by_hotel.length === 0 ? <div className="text-gray-400 text-sm">暂无数据</div> : (
                  <table className="w-full text-sm">
                    <thead><tr className="text-gray-500 text-xs"><th className="text-left">酒店</th><th>订单</th><th className="text-right">营收</th></tr></thead>
                    <tbody>
                      {stat.by_hotel.map((h) => (
                        <tr key={h.hotel_id} className="border-t"><td className="py-2">{h.hotel_name}</td><td className="text-center">{h.orders}</td><td className="text-right text-red-500 font-semibold">¥{Number(h.revenue).toLocaleString()}</td></tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              <div className="bg-white rounded-xl shadow p-4">
                <h3 className="font-bold mb-3">🛏️ 房型热销 TOP5</h3>
                {stat.by_room_type.length === 0 ? <div className="text-gray-400 text-sm">暂无数据</div> : (
                  <table className="w-full text-sm">
                    <thead><tr className="text-gray-500 text-xs"><th className="text-left">房型</th><th>订单</th><th className="text-right">营收</th></tr></thead>
                    <tbody>
                      {stat.by_room_type.map((r) => (
                        <tr key={r.room_type_id} className="border-t"><td className="py-2">{r.room_type_name}</td><td className="text-center">{r.orders}</td><td className="text-right text-red-500 font-semibold">¥{Number(r.revenue).toLocaleString()}</td></tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
              <strong>📌 出租率：</strong>{occRate} （需对接当日库存才能精确计算，当前显示总间夜数）
            </div>
          </div>
        )}

        {/* 订单管理 */}
        {tab === 'orders' && (
          <div className="bg-white rounded-xl shadow overflow-x-auto">
            <table className="w-full text-sm min-w-[900px]">
              <thead className="bg-gray-50 text-gray-600 text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">订单号</th>
                  <th className="px-3 py-2 text-left">酒店</th>
                  <th className="px-3 py-2 text-left">房型</th>
                  <th className="px-3 py-2 text-left">入离</th>
                  <th className="px-3 py-2 text-left">客人</th>
                  <th className="px-3 py-2 text-right">金额</th>
                  <th className="px-3 py-2">状态</th>
                  <th className="px-3 py-2">操作</th>
                </tr>
              </thead>
              <tbody>
                {bookings.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-8 text-gray-400">暂无订单</td></tr>
                ) : bookings.map((b) => (
                  <tr key={b.id} className="border-t">
                    <td className="px-3 py-2 text-xs text-gray-500">{b.order_no}</td>
                    <td className="px-3 py-2">{b.hotel_name}</td>
                    <td className="px-3 py-2">{b.room_type_name}</td>
                    <td className="px-3 py-2 text-xs">{b.check_in_date} ~ {b.check_out_date}</td>
                    <td className="px-3 py-2">{b.guest_name}<br /><span className="text-xs text-gray-400">{b.guest_phone}</span></td>
                    <td className="px-3 py-2 text-right text-red-500 font-semibold">¥{Number(b.pay_amount).toFixed(2)}</td>
                    <td className="px-3 py-2 text-center"><span className="text-xs px-2 py-0.5 bg-blue-50 text-blue-700 rounded">{b.status}</span></td>
                    <td className="px-3 py-2">
                      <div className="flex gap-1">
                        {b.status === 'pending' && b.pay_status === 'paid' && <button onClick={() => confirmOrder(b.order_no)} className="px-2 py-1 text-xs bg-emerald-500 text-white rounded">确认</button>}
                        {b.status === 'confirmed' && <button onClick={() => checkIn(b.order_no)} className="px-2 py-1 text-xs bg-blue-500 text-white rounded">入住</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 房态管理 */}
        {tab === 'rooms' && (
          <div className="bg-white rounded-xl shadow overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600 text-xs">
                <tr><th className="px-3 py-2 text-left">ID</th><th className="px-3 py-2 text-left">酒店</th><th className="px-3 py-2 text-left">房型</th><th className="px-3 py-2 text-right">基础房价</th><th className="px-3 py-2 text-center">总房量</th><th className="px-3 py-2 text-center">状态</th><th className="px-3 py-2">操作</th></tr>
              </thead>
              <tbody>
                {rooms.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="px-3 py-2">{r.id}</td>
                    <td className="px-3 py-2">#{r.hotel_id}</td>
                    <td className="px-3 py-2 font-semibold">{r.name}</td>
                    <td className="px-3 py-2 text-right text-red-500">¥{r.base_price}</td>
                    <td className="px-3 py-2 text-center">{r.total_rooms}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded ${r.status === 'on_sale' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                        {r.status === 'on_sale' ? '✅ 在售' : '⏸️ 停售'}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <button onClick={() => toggleRoom(r.id, r.status)} className="px-2 py-1 text-xs border rounded">
                        {r.status === 'on_sale' ? '下架' : '上架'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Card({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    red: 'bg-red-50 text-red-700',
    purple: 'bg-purple-50 text-purple-700',
    amber: 'bg-amber-50 text-amber-700',
    orange: 'bg-orange-50 text-orange-700',
    pink: 'bg-pink-50 text-pink-700',
    cyan: 'bg-cyan-50 text-cyan-700',
  };
  return (
    <div className={`rounded-xl p-3 ${colorMap[color]}`}>
      <div className="text-xs">{label}</div>
      <div className="text-xl font-bold mt-1">{value}<span className="text-xs ml-1 font-normal">{unit}</span></div>
    </div>
  );
}
