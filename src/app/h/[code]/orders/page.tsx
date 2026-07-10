'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

export default function HotelOrdersPage() {
  const params = useParams();
  const code = typeof params.code === 'string' ? params.code : '';
  const [phone, setPhone] = useState('');
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const search = async () => {
    if (!phone) return;
    setLoading(true);
    try {
      const r = await fetch(`/api/booking/orders?phone=${encodeURIComponent(phone)}`);
      const d = await r.json();
      setOrders(d.orders || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('booking_phone');
    if (saved) { setPhone(saved); }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-cyan-50 pb-12">
      <div className="bg-gradient-to-r from-blue-600 via-sky-600 to-cyan-600 text-white px-4 py-5">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link href={`/h/${code}`} className="text-sm text-white/70">← 返回</Link>
          <h1 className="text-lg font-bold">📦 我的订单</h1>
          <div className="w-10" />
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pt-4">
        <div className="bg-white rounded-2xl shadow p-4 mb-4">
          <label className="block text-xs text-gray-500 mb-1">手机号查询</label>
          <div className="flex gap-2">
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="预订时填写的手机号"
              className="flex-1 px-3 py-2 border rounded-lg text-sm"
              onKeyDown={(e) => e.key === 'Enter' && search()} />
            <button onClick={search} disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold disabled:opacity-50">
              {loading ? '查询中' : '查询'}
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="bg-white rounded-2xl shadow p-4">
              <div className="flex justify-between items-start mb-2">
                <div className="font-semibold text-gray-800">{o.hotel_name} · {o.room_type_name}</div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  o.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                  o.status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
                  o.status === 'checked_in' ? 'bg-green-100 text-green-700' :
                  o.status === 'cancelled' ? 'bg-gray-100 text-gray-500' : 'bg-gray-100 text-gray-600'
                }`}>
                  {o.status}
                </span>
              </div>
              <div className="text-xs text-gray-500 space-y-0.5">
                <div>📅 {o.check_in_date} → {o.check_out_date} · {o.nights}晚</div>
                <div>👤 {o.guest_name} · {o.guest_phone}</div>
                <div>📝 {o.created_at?.slice(0, 16).replace('T', ' ')}</div>
              </div>
              <div className="mt-2 pt-2 border-t flex justify-between items-center">
                <div className="text-red-500 font-bold">¥{o.pay_amount}
                  {Number(o.coupon_amount) > 0 && <span className="text-xs text-gray-400 ml-1">（已减¥{o.coupon_amount}）</span>}
                </div>
                <div className={`text-xs ${o.pay_status === 'paid' ? 'text-green-600' : 'text-yellow-600'}`}>
                  {o.pay_status === 'paid' ? '✅ 已支付' : '⏳ 待支付'}
                </div>
              </div>
            </div>
          ))}
          {orders.length === 0 && (
            <div className="text-center py-12 text-gray-400">暂无订单记录</div>
          )}
        </div>
      </div>
    </div>
  );
}
