'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function RegisterPage() {
  const [form, setForm] = useState({
    hotel_code: '',
    name: '',
    brand: '',
    star_level: '4',
    address: '',
    phone: '',
    airport_distance_km: '',
    pet_friendly: false,
    parking_info: '',
    description: '',
    cover_image: '',
    manager_name: '',
    manager_phone: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const target = e.target;
    const value = target.type === 'checkbox' ? (target as HTMLInputElement).checked : target.value;
    setForm({ ...form, [target.name]: value });
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
    setForm({ ...form, hotel_code: v });
  };

  const submit = async () => {
    if (!form.hotel_code || !form.name || !form.address || !form.phone) {
      setMsg({ type: 'error', text: '请填写必填项：酒店代码、名称、地址、电话' });
      return;
    }
    setSubmitting(true);
    setMsg(null);
    try {
      const r = await fetch('/api/booking/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const d = await r.json();
      if (d.ok) {
        setMsg({ type: 'success', text: `✅ 入驻申请成功！\n酒店代码：${form.hotel_code}\n请等待平台审核后开通订房功能。` });
        setForm({ hotel_code: '', name: '', brand: '', star_level: '4', address: '', phone: '', airport_distance_km: '', pet_friendly: false, parking_info: '', description: '', cover_image: '', manager_name: '', manager_phone: '' });
      } else {
        setMsg({ type: 'error', text: d.error || '提交失败' });
      }
    } catch (e) {
      setMsg({ type: 'error', text: '网络错误' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 pb-16">
      <div className="max-w-2xl mx-auto px-4 pt-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🏨</div>
          <h1 className="text-2xl font-bold text-white">酒店入驻申请</h1>
          <p className="text-white/50 text-sm mt-1">填写酒店信息，申请加入平台</p>
          <Link href="/" className="inline-block mt-3 text-sm text-blue-400 hover:text-blue-300">
            ← 返回首页
          </Link>
        </div>

        {msg && (
          <div className={`rounded-xl p-4 mb-6 text-sm whitespace-pre-line ${
            msg.type === 'success' ? 'bg-green-500/20 border border-green-500/40 text-green-300' : 'bg-red-500/20 border border-red-500/40 text-red-300'
          }`}>
            {msg.text}
          </div>
        )}

        <div className="space-y-5">
          {/* 基本信息 */}
          <div className="bg-white/5 backdrop-blur rounded-2xl border border-white/10 p-5">
            <h2 className="text-white font-semibold mb-4 flex items-center gap-2">
              <span className="w-6 h-6 bg-blue-500/30 text-blue-300 rounded-full flex items-center justify-center text-xs">1</span>
              基本信息
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-white/50 mb-1">酒店代码 <span className="text-red-400">*</span></label>
                <input name="hotel_code" value={form.hotel_code} onChange={handleCodeChange} placeholder="如：w9、ramada、myhotel（小写英文+数字）"
                  className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-blue-400 outline-none" />
                <p className="text-[10px] text-white/30 mt-1">用于 URL 路径，如：yoursite.com/h/{form.hotel_code || 'hotel_code'}</p>
              </div>
              <div>
                <label className="block text-xs text-white/50 mb-1">酒店名称 <span className="text-red-400">*</span></label>
                <input name="name" value={form.name} onChange={handleChange} placeholder="如：上海浦东机场 W9 酒店"
                  className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-blue-400 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-white/50 mb-1">酒店品牌</label>
                  <input name="brand" value={form.brand} onChange={handleChange} placeholder="如：温德姆华美达"
                    className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-blue-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-white/50 mb-1">星级</label>
                  <select name="star_level" value={form.star_level} onChange={handleChange}
                    className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-blue-400 outline-none">
                    {[3, 4, 5].map(s => <option key={s} value={s}>{'⭐'.repeat(s)} {s}星</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-white/50 mb-1">酒店地址 <span className="text-red-400">*</span></label>
                <input name="address" value={form.address} onChange={handleChange} placeholder="上海市浦东新区..."
                  className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-blue-400 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-white/50 mb-1">电话 <span className="text-red-400">*</span></label>
                  <input name="phone" value={form.phone} onChange={handleChange} placeholder="021-8888-8888"
                    className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-blue-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-white/50 mb-1">距机场(km)</label>
                  <input name="airport_distance_km" value={form.airport_distance_km} onChange={handleChange} placeholder="1.5"
                    className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-blue-400 outline-none" />
                </div>
              </div>
            </div>
          </div>

          {/* 特色 */}
          <div className="bg-white/5 backdrop-blur rounded-2xl border border-white/10 p-5">
            <h2 className="text-white font-semibold mb-4 flex items-center gap-2">
              <span className="w-6 h-6 bg-blue-500/30 text-blue-300 rounded-full flex items-center justify-center text-xs">2</span>
              酒店特色
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-white/50 mb-1">酒店介绍</label>
                <textarea name="description" value={form.description} onChange={handleChange} rows={3} placeholder="描述酒店亮点、定位、适合人群..."
                  className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-blue-400 outline-none resize-none" />
              </div>
              <div>
                <label className="block text-xs text-white/50 mb-1">停车场信息</label>
                <input name="parking_info" value={form.parking_info} onChange={handleChange} placeholder="如：住客免费，非住客10元/小时"
                  className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-blue-400 outline-none" />
              </div>
              <div>
                <label className="block text-xs text-white/50 mb-1">封面图URL</label>
                <input name="cover_image" value={form.cover_image} onChange={handleChange} placeholder="https://..."
                  className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-blue-400 outline-none" />
              </div>
              <label className="flex items-center gap-3 text-sm text-white/70 cursor-pointer">
                <input type="checkbox" name="pet_friendly" checked={form.pet_friendly} onChange={handleChange}
                  className="w-4 h-4 accent-blue-500" />
                🐾 宠物友好酒店
              </label>
            </div>
          </div>

          {/* 管理员 */}
          <div className="bg-white/5 backdrop-blur rounded-2xl border border-white/10 p-5">
            <h2 className="text-white font-semibold mb-4 flex items-center gap-2">
              <span className="w-6 h-6 bg-blue-500/30 text-blue-300 rounded-full flex items-center justify-center text-xs">3</span>
              管理员信息
            </h2>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-white/50 mb-1">管理员姓名</label>
                  <input name="manager_name" value={form.manager_name} onChange={handleChange} placeholder="张三"
                    className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-blue-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-white/50 mb-1">管理员手机</label>
                  <input name="manager_phone" value={form.manager_phone} onChange={handleChange} placeholder="13800138000"
                    className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-blue-400 outline-none" />
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={submit}
            disabled={submitting}
            className="w-full py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-bold text-lg disabled:opacity-50 hover:from-blue-700 hover:to-cyan-700 transition shadow-lg shadow-blue-500/30"
          >
            {submitting ? '提交中...' : '🏨 提交入驻申请'}
          </button>
        </div>
      </div>
    </div>
  );
}
