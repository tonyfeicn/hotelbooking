'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

type Hotel = {
  id: number;
  hotel_code: string;
  name: string;
  brand: string | null;
  star_level: number;
  address: string | null;
  phone: string | null;
  airport_distance_km: string | null;
  pet_friendly: boolean;
  facilities: string[];
  cover_image: string | null;
  description: string | null;
};

export default function HomePage() {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/booking/hotels').then((r) => r.json()).then((d) => {
      setHotels(d.hotels || []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-cyan-600/20" />
        <div className="relative max-w-5xl mx-auto px-4 py-16 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur rounded-full px-4 py-1.5 text-sm text-white/70 mb-6">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            通用酒店预订平台 · 多店入驻
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            🏨 智能酒店预订平台
          </h1>
          <p className="text-lg text-white/60 max-w-2xl mx-auto mb-8">
            一套系统 N 家酒店入驻 · 日历选房 · 接送机配套 · 优惠券营销
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link
              href="/register"
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-cyan-600 transition shadow-lg shadow-blue-500/30"
            >
              🏢 酒店入驻申请
            </Link>
            <Link
              href="/admin/hotels"
              className="px-6 py-3 bg-white/10 backdrop-blur text-white rounded-xl font-semibold hover:bg-white/20 transition border border-white/20"
            >
              ⚙️ 平台管理
            </Link>
          </div>
        </div>
      </div>

      {/* 酒店列表 */}
      <div className="max-w-5xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">
            已入驻酒店 <span className="text-blue-400">({hotels.length})</span>
          </h2>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white/5 backdrop-blur rounded-2xl border border-white/10 overflow-hidden animate-pulse">
                <div className="aspect-video bg-white/10" />
                <div className="p-5 space-y-3">
                  <div className="h-6 bg-white/10 rounded w-3/4" />
                  <div className="h-4 bg-white/10 rounded w-1/2" />
                  <div className="h-10 bg-white/10 rounded-xl mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : hotels.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🏨</div>
            <h3 className="text-xl font-semibold text-white mb-2">暂无入驻酒店</h3>
            <p className="text-white/50 mb-6">成为第一个入驻的酒店，开启智能预订新时代</p>
            <Link
              href="/register"
              className="inline-block px-8 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl font-semibold"
            >
              立即入驻
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {hotels.map((h) => (
              <Link
                key={h.id}
                href={`/h/${h.hotel_code}`}
                className="group bg-white/5 backdrop-blur rounded-2xl border border-white/10 overflow-hidden hover:border-blue-400/50 hover:bg-white/10 transition-all duration-300 hover:-translate-y-1"
              >
                {h.cover_image ? (
                  <div className="aspect-video overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={h.cover_image}
                      alt={h.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                ) : (
                  <div className="aspect-video bg-gradient-to-br from-blue-600/30 to-cyan-600/30 flex items-center justify-center text-6xl">
                    🏨
                  </div>
                )}
                <div className="p-5">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="text-lg font-bold text-white group-hover:text-blue-300 transition">
                        {h.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-amber-400">{'⭐'.repeat(h.star_level || 3)}</span>
                        {h.brand && (
                          <span className="text-xs text-white/40">{h.brand}</span>
                        )}
                      </div>
                    </div>
                    {h.pet_friendly && (
                      <span className="text-xs bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full">🐾宠物友好</span>
                    )}
                  </div>

                  {h.address && (
                    <div className="text-xs text-white/40 mb-2 flex items-center gap-1">
                      📍 {h.address}
                    </div>
                  )}

                  {h.airport_distance_km && (
                    <div className="text-xs text-white/40 mb-3">
                      ✈️ 距机场 {h.airport_distance_km}km
                    </div>
                  )}

                  {h.facilities && h.facilities.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {h.facilities.slice(0, 4).map((f, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 bg-white/10 text-white/50 rounded">
                          {f}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 py-2.5 bg-gradient-to-r from-blue-600/30 to-cyan-600/30 rounded-xl text-center text-sm font-semibold text-blue-300 group-hover:from-blue-500/50 group-hover:to-cyan-500/50 transition">
                    查看详情 & 预订 →
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* 平台说明 */}
        <div className="mt-16 grid md:grid-cols-3 gap-6">
          {[
            { icon: '📅', title: '日历选房', desc: '可视化日历，实时库存，支持整夜/钟点房灵活选择' },
            { icon: '🚗', title: '接送配套', desc: '接机送机无缝衔接，轿车/SUV/商务车多车型' },
            { icon: '🎫', title: '优惠券营销', desc: '满减折扣全支持，新客礼/复购礼激活订单' },
          ].map((f, i) => (
            <div key={i} className="bg-white/5 backdrop-blur rounded-2xl border border-white/10 p-6 text-center">
              <div className="text-4xl mb-3">{f.icon}</div>
              <h3 className="text-white font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-white/40">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-16 text-center text-white/30 text-xs">
          <p>通用酒店预订平台 · 支持多酒店入驻 · Next.js + PostgreSQL</p>
        </div>
      </div>
    </div>
  );
}
