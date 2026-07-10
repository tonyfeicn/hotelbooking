'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

type PointsBalance = {
  total_points: number;
  used_points: number;
  available_points: number;
  level: number;
};

type Product = {
  id: string;
  name: string;
  description: string;
  points_required: number;
  stock: number;
  product_type: string;
};

export default function PointsPage() {
  const [phone, setPhone] = useState('');
  const [balance, setBalance] = useState<PointsBalance | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [redeeming, setRedeeming] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('booking_phone');
    if (saved) setPhone(saved);
    // 商品列表始终加载
    fetch('/api/points/products')
      .then(r => r.json()).then(d => { setProducts(d.products || []); setLoading(false); });
  }, []);

  useEffect(() => {
    if (!phone) { setLoading(false); return; }
    fetch(`/api/points/balance?phone=${encodeURIComponent(phone)}`)
      .then(r => r.json()).then(d => { setBalance(d); });
    fetch('/api/points/products')
      .then(r => r.json()).then(d => { setProducts(d.products || []); setLoading(false); });
  }, [phone]);

  const handleRedeem = async (productId: string) => {
    const savedPhone = localStorage.getItem('booking_phone') || phone;
    if (!savedPhone) {
      setAlert({ type: 'error', text: '请先在酒店页面输入手机号' });
      return;
    }
    setRedeeming(true);
    setAlert(null);
    try {
      const resp = await fetch('/api/points/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_phone: savedPhone, product_id: productId }),
      });
      const data = await resp.json();
      if (data.ok) {
        setAlert({ type: 'success', text: `✅ 兑换成功！消耗 ${data.points_spent} 积分兑换「${data.product_name}」` });
        // Refresh
        const b = await fetch(`/api/points/balance?phone=${encodeURIComponent(savedPhone)}`).then(r => r.json());
        setBalance(b);
        const p = await fetch('/api/points/products').then(r => r.json());
        setProducts(p.products || []);
      } else {
        setAlert({ type: 'error', text: '❌ ' + (data.error || '兑换失败') });
      }
    } catch (e) {
      setAlert({ type: 'error', text: '网络错误：' + (e instanceof Error ? e.message : String(e)) });
    } finally {
      setRedeeming(false);
    }
  };

  const levelStars = (level: number) => '⭐'.repeat(Math.min(level, 5));

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 text-white px-4 py-5 shadow">
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-between mb-1">
            <Link href="/" className="text-sm text-white/70 hover:text-white">← 首页</Link>
            <h1 className="text-lg font-bold">🎁 积分商城</h1>
            <div className="text-sm text-white/70">|</div>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pt-4">
        {/* 手机号输入 */}
        {!phone && (
          <div className="bg-white rounded-2xl shadow p-4 mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">输入手机号查看积分</label>
            <div className="flex gap-2">
              <input
                type="tel"
                placeholder="11位手机号"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-lg text-sm"
              />
              <button
                onClick={() => { localStorage.setItem('booking_phone', phone); setPhone(''); setTimeout(() => setPhone(phone), 50); }}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold"
              >
                确认
              </button>
            </div>
          </div>
        )}

        {/* 积分余额 */}
        {balance && (
          <div className="bg-white rounded-2xl shadow p-5 mb-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-xs text-gray-500 mb-1">当前积分</div>
                <div className="text-3xl font-bold text-purple-600">{balance.available_points}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-gray-500 mb-1">会员等级</div>
                <div className="text-lg">{levelStars(balance.level)}</div>
              </div>
            </div>
            <div className="flex gap-4 text-xs text-gray-500">
              <span>总积分 {balance.total_points}</span>
              <span>已用 {balance.used_points}</span>
            </div>
          </div>
        )}

        {/* 提示 */}
        {alert && (
          <div className={`rounded-xl p-3 mb-4 text-sm ${
            alert.type === 'success' ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'
          }`}>
            {alert.text}
          </div>
        )}

        {/* 积分商品列表 */}
        <h2 className="text-base font-bold text-gray-800 mb-3 px-1">🛍️ 可兑换商品 ({products.length})</h2>
        <div className="space-y-3">
          {products.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl shadow p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800">{p.name}</h3>
                  {p.description && (
                    <p className="text-xs text-gray-500 mt-0.5">{p.description}</p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs text-purple-500">
                      🏷️ {p.product_type === 'physical' ? '实物' : p.product_type === 'coupon' ? '优惠券' : p.product_type === 'room_upgrade' ? '房型升级' : '服务'}
                    </span>
                    <span className="text-xs text-gray-400">库存 {p.stock}</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 ml-3">
                  <div className="text-lg font-bold text-pink-500">{p.points_required}</div>
                  <div className="text-xs text-gray-400">积分</div>
                  <button
                    onClick={() => handleRedeem(p.id)}
                    disabled={redeeming || p.stock <= 0}
                    className={`mt-2 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      p.stock <= 0
                        ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                    }`}
                  >
                    {p.stock <= 0 ? '已售罄' : redeeming ? '兑换中...' : '立即兑换'}
                  </button>
                </div>
              </div>
            </div>
          ))}
          {products.length === 0 && !loading && (
            <div className="text-center py-12 text-gray-400">暂无积分商品</div>
          )}
          {loading && (
            <div className="text-center py-12 text-gray-400">加载中...</div>
          )}
        </div>

        {/* 底部导航 */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-3">
          <div className="max-w-md mx-auto flex justify-around">
            <Link href="/points" className="flex flex-col items-center gap-0.5">
              <span className="text-lg">🎁</span>
              <span className="text-xs font-medium text-purple-600">积分商城</span>
            </Link>
            <Link href="/points/history" className="flex flex-col items-center gap-0.5">
              <span className="text-lg">📋</span>
              <span className="text-xs text-gray-500">积分记录</span>
            </Link>
            <Link href="/distribution" className="flex flex-col items-center gap-0.5">
              <span className="text-lg">🤝</span>
              <span className="text-xs text-gray-500">分销中心</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
