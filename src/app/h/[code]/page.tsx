'use client';
import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

type Hotel = {
  id: number;
  hotel_code: string;
  name: string;
  brand: string | null;
  star_level: number;
  address: string | null;
  phone: string | null;
  check_in_time: string;
  check_out_time: string;
  airport_distance_km: string | null;
  shuttle_available: boolean;
  pet_friendly: boolean;
  parking_info: string | null;
  facilities: string[];
  cover_image: string | null;
  description: string | null;
};

type RoomType = {
  id: number;
  hotel_id: number;
  type_code: string;
  name: string;
  bed_type: string | null;
  area_sqm: string | null;
  max_guests: number;
  base_price: string;
  weekend_price: string | null;
  hourly_price: string | null;
  facilities: string[];
  cover_image: string | null;
  description: string | null;
  status: string;
};

type Coupon = {
  id: number;
  code: string;
  name: string;
  coupon_type: string;
  amount: string | null;
  percent: string | null;
  min_amount: string;
};

function fmtDate(d: Date) {
  return d.toISOString().slice(0, 10);
}
function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export default function HotelPage() {
  const params = useParams();
  const code = typeof params.code === 'string' ? params.code : '';

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const today = useMemo(() => new Date(), []);
  const [checkIn, setCheckIn] = useState(fmtDate(today));
  const [checkOut, setCheckOut] = useState(fmtDate(addDays(today, 1)));
  const [stayType, setStayType] = useState<'overnight' | 'hourly'>('overnight');

  const [selectedRoom, setSelectedRoom] = useState<RoomType | null>(null);
  const [bookingForm, setBookingForm] = useState({ guest_name: '', guest_phone: '', guest_remark: '', coupon_code: '', shuttle_required: false });
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 从URL读取分销邀请人
  const [inviter, setInviter] = useState('');

  // 拉取酒店信息
  useEffect(() => {
    if (!code) return;
    // 检查URL中是否有邀请参数
    const params = new URLSearchParams(window.location.search);
    const inv = params.get('inviter');
    if (inv) {
      setInviter(inv);
      localStorage.setItem('booking_inviter', inv);
    } else {
      const saved = localStorage.getItem('booking_inviter');
      if (saved) setInviter(saved);
    }
    fetch(`/api/booking/hotels?code=${encodeURIComponent(code)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.hotel) { setNotFound(true); setLoading(false); return; }
        setHotel(d.hotel);
        setRooms((d.room_types || []).filter((r: RoomType) => r.status === 'on_sale'));
        setCoupons(d.coupons || []);
        setLoading(false);
      })
      .catch(() => { setNotFound(true); setLoading(false); });
  }, [code]);

  const nights = useMemo(() => {
    if (stayType === 'hourly') return 0;
    const d1 = new Date(checkIn);
    const d2 = new Date(checkOut);
    return Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000));
  }, [checkIn, checkOut, stayType]);

  const estimatePrice = (rt: RoomType) => {
    if (stayType === 'hourly') return Number(rt.hourly_price || 0);
    return Number(rt.base_price) * nights;
  };

  const submitBooking = async () => {
    if (!selectedRoom || !hotel) return;
    if (!bookingForm.guest_name || !bookingForm.guest_phone) {
      setAlert({ type: 'error', text: '请填写入住人姓名和手机号' });
      return;
    }
    setSubmitting(true);
    setAlert(null);
    try {
      const resp = await fetch('/api/booking/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hotel_id: hotel.id,
          room_type_id: selectedRoom.id,
          check_in_date: checkIn,
          check_out_date: stayType === 'hourly' ? checkIn : checkOut,
          rooms_count: 1,
          stay_type: stayType,
          ...bookingForm,
          source: 'h5',
          inviter: inviter || undefined,
        }),
      });
      const data = await resp.json();
      if (data.ok) {
        // 保存手机号供积分页使用
        if (bookingForm.guest_phone) {
          localStorage.setItem('booking_phone', bookingForm.guest_phone);
        }
        // 异步发放积分（不阻塞用户操作）
        const earnPoints = Math.floor(data.pay_amount || data.total_amount || 0);
        if (earnPoints > 0 && bookingForm.guest_phone) {
          fetch('/api/points/earn', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_phone: bookingForm.guest_phone,
              points: earnPoints,
              action: 'earn_booking',
              source: `预订消费¥${data.pay_amount || data.total_amount}`,
              booking_id: data.order_no,
            }),
          }).catch(() => {});
        }
        setAlert({ type: 'success', text: `✅ 下单成功！订单号：${data.order_no}\n应付：¥${data.pay_amount}（已减券 ¥${data.coupon_amount}）\n🎁 本次消费获得 ${earnPoints} 积分\n请到「我的订单」完成支付` });
        setSelectedRoom(null);
        setBookingForm({ guest_name: '', guest_phone: '', guest_remark: '', coupon_code: '', shuttle_required: false });
      } else {
        setAlert({ type: 'error', text: '❌ 下单失败：' + (data.error || '未知错误') });
      }
    } catch (e) {
      setAlert({ type: 'error', text: '网络错误：' + (e instanceof Error ? e.message : String(e)) });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-bounce">🏨</div>
          <p className="text-gray-500">加载中...</p>
        </div>
      </div>
    );
  }

  if (notFound || !hotel) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔍</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">酒店不存在</h2>
          <p className="text-gray-500 mb-4">未找到代码为「{code}」的酒店</p>
          <Link href="/" className="text-blue-600 hover:underline">← 返回首页</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-cyan-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 via-sky-600 to-cyan-600 text-white px-4 py-5 shadow">
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-between mb-1">
            <Link href="/" className="text-sm text-white/70 hover:text-white">← 首页</Link>
            <h1 className="text-lg font-bold">{hotel.name}</h1>
            <div className="flex gap-2 text-xs">
              <Link href={`/h/${code}/orders`} className="px-3 py-1 bg-white/20 rounded-full">📦</Link>
              <Link href={`/h/${code}/transfers`} className="px-3 py-1 bg-white/20 rounded-full">🚗</Link>
              <Link href="/points" className="px-3 py-1 bg-white/20 rounded-full">🎁</Link>
              <Link href="/distribution" className="px-3 py-1 bg-white/20 rounded-full">🤝</Link>
            </div>
          </div>
          <p className="text-white/80 text-xs">{hotel.brand || ''} · {'⭐'.repeat(hotel.star_level || 3)} · 距机场 {hotel.airport_distance_km}km</p>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pt-4">
        {/* 酒店简介 */}
        <div className="bg-white rounded-2xl shadow p-4 mb-4">
          {hotel.cover_image && (
            <div className="aspect-video rounded-lg overflow-hidden mb-3 bg-gray-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hotel.cover_image} alt={hotel.name} className="w-full h-full object-cover" />
            </div>
          )}
          {hotel.description && <p className="text-sm text-gray-700 mb-3">{hotel.description}</p>}
          <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 mb-3">
            {hotel.address && <div>📍 {hotel.address}</div>}
            {hotel.phone && <div>📞 {hotel.phone}</div>}
            {hotel.airport_distance_km && <div>✈️ 距机场 {hotel.airport_distance_km}km</div>}
            {hotel.check_in_time && <div>🏷️ 入住 {hotel.check_in_time} / 退房 {hotel.check_out_time}</div>}
          </div>
          {hotel.facilities && hotel.facilities.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {hotel.facilities.map((f, i) => (
                <span key={i} className="text-xs px-2 py-0.5 bg-blue-50 text-blue-700 rounded">{f}</span>
              ))}
            </div>
          )}
        </div>

        {/* 日期选择 */}
        <div className="bg-white rounded-2xl shadow p-4 mb-4">
          <div className="grid grid-cols-3 gap-2 mb-3">
            {[{ v: 'overnight', label: '🌙 整夜' }, { v: 'hourly', label: '⏱️ 钟点房' }].map((t) => (
              <button
                key={t.v}
                onClick={() => setStayType(t.v as 'overnight' | 'hourly')}
                className={`py-2 rounded-lg text-sm border-2 transition ${stayType === t.v ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold' : 'border-gray-200 text-gray-600'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">入住日期</label>
              <input type="date" value={checkIn} min={fmtDate(today)}
                onChange={(e) => { setCheckIn(e.target.value); if (new Date(e.target.value) >= new Date(checkOut)) setCheckOut(fmtDate(addDays(new Date(e.target.value), 1))); }}
                className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            {stayType === 'overnight' && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">离店日期 · 共{nights}晚</label>
                <input type="date" value={checkOut} min={fmtDate(addDays(new Date(checkIn), 1))}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
            )}
          </div>
        </div>

        {/* 优惠券 */}
        {coupons.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
            <div className="text-xs font-semibold text-amber-800 mb-1">🎫 可用优惠券</div>
            <div className="flex gap-2 overflow-x-auto">
              {coupons.map((c) => (
                <div key={c.id} className="flex-shrink-0 bg-white border border-amber-300 rounded-lg px-3 py-1 text-xs">
                  <span className="text-amber-700 font-bold">
                    {c.coupon_type === 'amount' ? `-¥${Math.round(Number(c.amount))}` : `${c.percent}折`}
                  </span>
                  <span className="text-gray-500 ml-1">|{c.code}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 提示 */}
        {alert && (
          <div className={`rounded-xl p-4 mb-4 text-sm whitespace-pre-line ${
            alert.type === 'success' ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'
          }`}>
            {alert.text}
          </div>
        )}

        {/* 房型列表 */}
        <h2 className="text-base font-bold text-gray-800 mb-2 px-1">🛏️ 可订房型 ({rooms.length})</h2>
        <div className="space-y-3">
          {rooms.map((rt) => {
            const disabled = stayType === 'hourly' && !rt.hourly_price;
            return (
              <div key={rt.id} className={`bg-white rounded-2xl shadow overflow-hidden ${disabled ? 'opacity-50' : ''}`}>
                <div className="flex">
                  {rt.cover_image && (
                    <div className="w-28 h-28 flex-shrink-0 bg-gray-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={rt.cover_image} alt={rt.name} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 p-3 flex flex-col">
                    <div className="font-semibold text-gray-800">{rt.name}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{rt.bed_type} · {rt.area_sqm}㎡ · {rt.max_guests}人</div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {(rt.facilities || []).slice(0, 3).map((f, i) => (
                        <span key={i} className="text-[10px] px-1.5 py-0.5 bg-sky-50 text-sky-700 rounded">{f}</span>
                      ))}
                    </div>
                    <div className="flex items-end justify-between mt-auto">
                      <div>
                        <span className="text-red-500 font-bold text-lg">
                          ¥{stayType === 'hourly' ? rt.hourly_price : rt.base_price}
                        </span>
                        <span className="text-xs text-gray-500 ml-1">{stayType === 'hourly' ? '/4小时' : '/晚'}</span>
                      </div>
                      <button onClick={() => !disabled && setSelectedRoom(rt)} disabled={disabled}
                        className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-sky-600 text-white text-xs rounded-lg font-semibold disabled:bg-gray-300">
                        {disabled ? '不支持' : '立即预订'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {rooms.length === 0 && (
            <div className="text-center py-12 text-gray-400">暂无可订房型（请联系酒店添加房型）</div>
          )}
        </div>
      </div>

      {/* 下单弹层 */}
      {selectedRoom && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => !submitting && setSelectedRoom(null)}>
          <div className="bg-white w-full max-w-md mx-auto rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-bold">填写订单</h3>
              <button onClick={() => setSelectedRoom(null)} className="text-gray-400 text-2xl leading-none">×</button>
            </div>
            <div className="bg-blue-50 rounded-xl p-3 text-sm mb-4">
              <div className="font-semibold">{hotel.name} · {selectedRoom.name}</div>
              <div className="text-xs text-gray-600 mt-1">
                {stayType === 'hourly' ? `钟点房 ${checkIn} · 4小时` : `${checkIn} → ${checkOut} · ${nights}晚`}
              </div>
              <div className="text-red-500 font-bold mt-1">预计 ¥{estimatePrice(selectedRoom)}</div>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">入住人姓名 *</label>
                <input value={bookingForm.guest_name} onChange={(e) => setBookingForm({ ...bookingForm, guest_name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="请填写真实姓名" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">联系手机号 *</label>
                <input value={bookingForm.guest_phone} onChange={(e) => setBookingForm({ ...bookingForm, guest_phone: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="11位手机号" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">优惠码（选填）</label>
                <input value={bookingForm.coupon_code} onChange={(e) => setBookingForm({ ...bookingForm, coupon_code: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="如 WELCOME50" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">入住备注</label>
                <textarea value={bookingForm.guest_remark} onChange={(e) => setBookingForm({ ...bookingForm, guest_remark: e.target.value })} rows={2} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="如：晚到、加床等" />
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={bookingForm.shuttle_required} onChange={(e) => setBookingForm({ ...bookingForm, shuttle_required: e.target.checked })} />
                <span>需要预约接送机服务</span>
              </label>
            </div>
            <button onClick={submitBooking} disabled={submitting}
              className="w-full mt-5 py-3 bg-gradient-to-r from-blue-600 to-sky-600 text-white rounded-xl font-semibold disabled:opacity-50">
              {submitting ? '提交中...' : `提交订单（¥${estimatePrice(selectedRoom)}）`}
            </button>
            <p className="text-xs text-gray-400 text-center mt-2">微信支付接口已预留，资质完成后接入</p>
          </div>
        </div>
      )}
    </div>
  );
}
