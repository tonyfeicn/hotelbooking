'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

export default function HotelTransfersPage() {
  const params = useParams();
  const code = typeof params.code === 'string' ? params.code : '';
  const [hotels, setHotels] = useState<any[]>([]);
  const [form, setForm] = useState({ hotel_id: 0, direction: 'pickup', airport_code: 'PVG', flight_no: '', flight_time: '', passengers: 1, contact_name: '', contact_phone: '', vehicle_type: 'sedan', remark: '' });
  const [submitting, setSubmitting] = useState(false);
  const [myList, setMyList] = useState<any[]>([]);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/booking/hotels').then((r) => r.json()).then((d) => {
      const list = d.hotels || [];
      setHotels(list);
      const target = list.find((h: any) => h.hotel_code === code);
      if (target) setForm((f) => ({ ...f, hotel_id: target.id }));
      else if (list.length > 0) setForm((f) => ({ ...f, hotel_id: list[0].id }));
    });
  }, [code]);

  const loadMyList = async (phone: string) => {
    const r = await fetch(`/api/booking/transfers?phone=${encodeURIComponent(phone)}`);
    const d = await r.json();
    setMyList(d.transfers || []);
  };

  useEffect(() => {
    const saved = localStorage.getItem('booking_phone');
    if (saved) { setForm((f) => ({ ...f, contact_phone: saved })); loadMyList(saved); }
  }, []);

  const submit = async () => {
    if (!form.flight_no || !form.flight_time || !form.contact_name || !form.contact_phone) {
      setMsg({ type: 'error', text: '请填写必填项' }); return;
    }
    setSubmitting(true); setMsg(null);
    try {
      const r = await fetch('/api/booking/transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const d = await r.json();
      if (d.ok) {
        setMsg({ type: 'success', text: `✅ 预约成功！预约号：${d.transfer_no}\n车费：¥${d.fee_amount}（到店结算）` });
        setForm((f) => ({ ...f, flight_no: '', flight_time: '', remark: '' }));
        loadMyList(form.contact_phone);
      } else {
        setMsg({ type: 'error', text: d.error || '预约失败' });
      }
    } finally { setSubmitting(false); }
  };

  const vehiclePrices: Record<string, string> = { sedan: '80元', suv: '120元', van: '180元' };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-cyan-50 pb-12">
      <div className="bg-gradient-to-r from-blue-600 via-sky-600 to-cyan-600 text-white px-4 py-5">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link href={`/h/${code}`} className="text-sm text-white/70">← 返回</Link>
          <h1 className="text-lg font-bold">🚗 接送机预约</h1>
          <div className="w-10" />
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pt-4">
        {msg && (
          <div className={`rounded-xl p-4 mb-4 text-sm whitespace-pre-line ${
            msg.type === 'success' ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'
          }`}>{msg.text}</div>
        )}

        <div className="bg-white rounded-2xl shadow p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">方向</label>
              <select value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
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
              <label className="block text-xs text-gray-500 mb-1">车型（到店结算）</label>
              <select value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="sedan">轿车（{vehiclePrices.sedan}）</option>
                <option value="suv">SUV（{vehiclePrices.suv}）</option>
                <option value="van">商务车（{vehiclePrices.van}）</option>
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
            <textarea value={form.remark} onChange={(e) => setForm({ ...form, remark: e.target.value })} rows={2} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="行李较多、需儿童座椅等" />
          </div>
          <button onClick={submit} disabled={submitting}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-sky-600 text-white rounded-xl font-semibold disabled:opacity-50">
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
