'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

type Hotel = { id: number; name: string };

export default function BookingTransfersPage() {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [form, setForm] = useState({
    hotel_id: 0,
    direction: 'pickup' as 'pickup' | 'dropoff',
    airport_code: 'PVG',
    flight_no: '',
    flight_time: '',
    passengers: 1,
    contact_name: '',
    contact_phone: '',
    vehicle_type: 'sedan' as 'sedan' | 'suv' | 'van',
    remark: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [myList, setMyList] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    fetch('/api/booking/hotels').then((r) => r.json()).then((d) => {
      const list: Hotel[] = d.hotels || [];
      setHotels(list);
      if (list.length > 0) setForm((f) => ({ ...f, hotel_id: list[0].id }));
    });
  }, []);

  const loadMyList = async (phone: string) => {
    if (!phone) return;
    const r = await fetch(`/api/booking/transfers?phone=${encodeURIComponent(phone)}`);
    const d = await r.json();
    setMyList(d.transfers || []);
  };

  useEffect(() => {
    const saved = localStorage.getItem('booking_phone');
    if (saved) {
      setForm((f) => ({ ...f, contact_phone: saved }));
      loadMyList(saved);
    }
  }, []);

  const submit = async () => {
    if (!form.flight_no || !form.flight_time || !form.contact_name || !form.contact_phone) {
      alert('请填写完整信息');
      return;
    }
    setSubmitting(true);
    try {
      const r = await fetch('/api/booking/transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const d = await r.json();
      if (d.ok) {
        alert(`✅ 预约成功！\n预约号：${d.transfer_no}\n车费：¥${d.fee_amount}（到店结算）`);
        setForm((f) => ({ ...f, flight_no: '', flight_time: '', remark: '' }));
        loadMyList(form.contact_phone);
      } else {
        alert('预约失败：' + (d.error || '未知错误'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-cyan-50 pb-12">
      <div className="bg-gradient-to-r from-blue-600 via-sky-600 to-cyan-600 text-white px-4 py-5 shadow">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link href="/booking" className="text-sm">← 返回</Link>
          <h1 className="text-lg font-bold">🚗 接送机预约</h1>
          <Link href="/booking/orders" className="text-sm">📦</Link>
        </div>
        <p className="text-white/80 text-xs mt-1 max-w-md mx-auto">浦东 / 虹桥机场 24 小时接送，住客可享专属优惠</p>
      </div>

      <div className="max-w-md mx-auto px-4 pt-4">
        <div className="bg-white rounded-2xl shadow p-4 space-y-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">入住酒店</label>
            <select value={form.hotel_id} onChange={(e) => setForm({ ...form, hotel_id: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm">
              {hotels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">方向</label>
              <select value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value as 'pickup' | 'dropoff' })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="pickup">接机（机场→酒店）</option>
                <option value="dropoff">送机（酒店→机场）</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">机场</label>
              <select value={form.airport_code} onChange={(e) => setForm({ ...form, airport_code: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="PVG">浦东 PVG</option>
                <option value="SHA">虹桥 SHA</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">航班号 *</label>
              <input value={form.flight_no} onChange={(e) => setForm({ ...form, flight_no: e.target.value.toUpperCase() })} placeholder="如 CA1832" className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">航班时间 *</label>
              <input type="datetime-local" value={form.flight_time} onChange={(e) => setForm({ ...form, flight_time: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">乘客人数</label>
              <input type="number" min={1} max={9} value={form.passengers} onChange={(e) => setForm({ ...form, passengers: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">车型</label>
              <select value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value as 'sedan' | 'suv' | 'van' })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="sedan">轿车（80元）</option>
                <option value="suv">SUV（120元）</option>
                <option value="van">商务车（180元）</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">联系人 *</label>
              <input value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">手机号 *</label>
              <input type="tel" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">备注</label>
            <textarea value={form.remark} onChange={(e) => setForm({ ...form, remark: e.target.value })} rows={2} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="如：行李较多、儿童安全座椅、加 1 站等" />
          </div>

          <button onClick={submit} disabled={submitting} className="w-full py-3 bg-gradient-to-r from-blue-600 to-sky-600 text-white rounded-xl font-semibold disabled:opacity-50">
            {submitting ? '提交中...' : '提交预约'}
          </button>
        </div>

        {myList.length > 0 && (
          <div className="mt-6">
            <h2 className="text-base font-bold text-gray-800 mb-2">我的预约</h2>
            <div className="space-y-3">
              {myList.map((t, i) => (
                <div key={i} className="bg-white rounded-2xl shadow p-4 text-sm">
                  <div className="flex justify-between">
                    <div>
                      <div className="font-semibold">{String(t.airport_code)} · {t.direction === 'pickup' ? '✈️→🏨 接机' : '🏨→✈️ 送机'}</div>
                      <div className="text-xs text-gray-500 mt-1">{String(t.flight_no)} · {String(t.flight_time).replace('T', ' ').slice(0, 16)}</div>
                      <div className="text-xs text-gray-500">{String(t.contact_name)} · {String(t.contact_phone)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-red-500 font-bold">¥{String(t.fee_amount)}</div>
                      <div className="text-xs text-gray-500 mt-1">{String(t.status)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
