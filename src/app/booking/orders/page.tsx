'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

type Booking = {
  id: number;
  order_no: string;
  hotel_name: string;
  room_type_name: string;
  check_in_date: string;
  check_out_date: string;
  nights: number;
  rooms_count: number;
  guest_name: string;
  guest_phone: string;
  stay_type: string;
  total_amount: string;
  coupon_amount: string;
  pay_amount: string;
  pay_status: string;
  status: string;
  created_at: string;
};

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending: { label: '待支付', color: 'bg-amber-100 text-amber-700' },
  confirmed: { label: '已确认', color: 'bg-emerald-100 text-emerald-700' },
  checked_in: { label: '已入住', color: 'bg-blue-100 text-blue-700' },
  checked_out: { label: '已退房', color: 'bg-gray-100 text-gray-700' },
  cancelled: { label: '已取消', color: 'bg-red-100 text-red-700' },
};

export default function BookingOrdersPage() {
  const [phone, setPhone] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const search = async () => {
    if (!phone) {
      alert('请输入下单手机号');
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      const r = await fetch(`/api/booking/orders?phone=${encodeURIComponent(phone)}`);
      const d = await r.json();
      setBookings(d.bookings || []);
    } finally {
      setLoading(false);
    }
  };

  const cancelOrder = async (orderNo: string) => {
    if (!confirm('确定取消该订单？')) return;
    const r = await fetch('/api/booking/orders', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_no: orderNo, action: 'cancel' }),
    });
    const d = await r.json();
    if (d.ok) {
      alert('✅ 已取消');
      search();
    } else {
      alert('取消失败：' + (d.error || '未知错误'));
    }
  };

  const payOrder = async (orderNo: string) => {
    const r = await fetch('/api/booking/orders', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_no: orderNo, action: 'pay', pay_method: 'test' }),
    });
    const d = await r.json();
    if (d.ok) {
      alert('✅ 模拟支付成功（资质完成后对接微信支付）');
      search();
    } else {
      alert('支付失败：' + (d.error || '未知错误'));
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('booking_phone');
    if (saved) {
      setPhone(saved);
    }
  }, []);

  useEffect(() => {
    if (phone) localStorage.setItem('booking_phone', phone);
  }, [phone]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-cyan-50 pb-12">
      <div className="bg-gradient-to-r from-blue-600 via-sky-600 to-cyan-600 text-white px-4 py-5 shadow">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link href="/booking" className="text-sm">← 返回</Link>
          <h1 className="text-lg font-bold">📦 我的订单</h1>
          <Link href="/booking/transfers" className="text-sm">🚗</Link>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pt-4">
        <div className="bg-white rounded-2xl shadow p-4 mb-4">
          <label className="block text-xs text-gray-500 mb-1">下单手机号</label>
          <div className="flex gap-2">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="请输入下单时填写的手机号"
              className="flex-1 px-3 py-2 border rounded-lg text-sm"
            />
            <button
              onClick={search}
              disabled={loading}
              className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
            >
              {loading ? '查询中' : '查询'}
            </button>
          </div>
        </div>

        {searched && bookings.length === 0 && !loading && (
          <div className="text-center py-12 text-gray-400">暂无订单</div>
        )}

        <div className="space-y-3">
          {bookings.map((b) => {
            const status = STATUS_MAP[b.status] || { label: b.status, color: 'bg-gray-100 text-gray-700' };
            return (
              <div key={b.id} className="bg-white rounded-2xl shadow p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-xs text-gray-400">订单号 {b.order_no}</div>
                    <div className="font-semibold text-gray-800 mt-1">{b.hotel_name}</div>
                    <div className="text-sm text-gray-600">{b.room_type_name} × {b.rooms_count}</div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded ${status.color}`}>{status.label}</span>
                </div>

                <div className="text-xs text-gray-500 mt-2 grid grid-cols-2 gap-1">
                  <div>📅 {b.check_in_date}{b.stay_type !== 'hourly' && ` → ${b.check_out_date} · ${b.nights}晚`}</div>
                  <div>👤 {b.guest_name} · {b.guest_phone}</div>
                </div>

                <div className="flex justify-between items-center mt-3 pt-3 border-t">
                  <div>
                    <span className="text-xs text-gray-500">应付：</span>
                    <span className="text-red-500 font-bold text-lg">¥{Number(b.pay_amount).toFixed(2)}</span>
                    {Number(b.coupon_amount) > 0 && (
                      <span className="text-xs text-amber-600 ml-2">已减 ¥{Number(b.coupon_amount).toFixed(2)}</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {b.status === 'pending' && (
                      <>
                        <button onClick={() => cancelOrder(b.order_no)} className="px-3 py-1 text-xs border rounded-lg text-gray-600">取消</button>
                        <button onClick={() => payOrder(b.order_no)} className="px-3 py-1 text-xs bg-red-500 text-white rounded-lg">去支付</button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
