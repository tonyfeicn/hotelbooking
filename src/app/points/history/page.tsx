'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

type PointsLog = {
  id: string;
  points: number;
  action: string;
  source: string;
  created_at: string;
};

const actionLabels: Record<string, { label: string; color: string }> = {
  earn_booking: { label: '消费积分', color: 'text-green-600 bg-green-50' },
  earn_register: { label: '注册奖励', color: 'text-green-600 bg-green-50' },
  earn_invite: { label: '邀请奖励', color: 'text-green-600 bg-green-50' },
  redeem: { label: '积分兑换', color: 'text-red-600 bg-red-50' },
  expire: { label: '积分过期', color: 'text-gray-600 bg-gray-50' },
  admin: { label: '管理员调整', color: 'text-orange-600 bg-orange-50' },
};

export default function PointsHistoryPage() {
  const [phone, setPhone] = useState('');
  const [logs, setLogs] = useState<PointsLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('booking_phone');
    if (saved) setPhone(saved);
  }, []);

  useEffect(() => {
    if (!phone) { setLoading(false); return; }
    fetch(`/api/points/history?phone=${encodeURIComponent(phone)}&limit=50`)
      .then(r => r.json()).then(d => {
        setLogs(d.logs || []);
        setLoading(false);
      });
  }, [phone]);

  const fmtTime = (t: string) => {
    const d = new Date(t);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 pb-24">
      <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 text-white px-4 py-5 shadow">
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-between mb-1">
            <Link href="/points" className="text-sm text-white/70 hover:text-white">← 积分商城</Link>
            <h1 className="text-lg font-bold">📋 积分记录</h1>
            <div className="w-10" />
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pt-4">
        {!phone && (
          <div className="bg-white rounded-2xl shadow p-4 mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">输入手机号查看记录</label>
            <div className="flex gap-2">
              <input
                type="tel"
                placeholder="11位手机号"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-lg text-sm"
              />
              <button
                onClick={() => localStorage.setItem('booking_phone', phone)}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold"
              >
                确认
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-gray-400">加载中...</div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12 text-gray-400">暂无积分记录</div>
        ) : (
          <div className="space-y-2">
            {logs.map((log) => {
              const info = actionLabels[log.action] || { label: log.action, color: 'text-gray-600 bg-gray-50' };
              const isPositive = log.points > 0;
              return (
                <div key={log.id} className="bg-white rounded-xl shadow-sm p-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${info.color}`}>{info.label}</span>
                      <span className="text-xs text-gray-400">{fmtTime(log.created_at)}</span>
                    </div>
                    {log.source && <p className="text-xs text-gray-500 mt-0.5">{log.source}</p>}
                  </div>
                  <div className={`text-sm font-bold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                    {isPositive ? '+' : ''}{log.points}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 底部导航 */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-3">
          <div className="max-w-md mx-auto flex justify-around">
            <Link href="/points" className="flex flex-col items-center gap-0.5">
              <span className="text-lg">🎁</span>
              <span className="text-xs text-gray-500">积分商城</span>
            </Link>
            <Link href="/points/history" className="flex flex-col items-center gap-0.5">
              <span className="text-lg">📋</span>
              <span className="text-xs font-medium text-purple-600">积分记录</span>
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
