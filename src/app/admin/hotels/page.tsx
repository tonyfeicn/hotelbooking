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
  status: string;
  created_at: string;
};

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  pending: { label: '待审核', color: 'text-yellow-700', bg: 'bg-yellow-100' },
  active: { label: '已上线', color: 'text-green-700', bg: 'bg-green-100' },
  rejected: { label: '已拒绝', color: 'text-red-700', bg: 'bg-red-100' },
  suspended: { label: '已暂停', color: 'text-gray-700', bg: 'bg-gray-100' },
};

export default function AdminHotelsPage() {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/admin/hotels${filter !== 'all' ? `?status=${filter}` : ''}`);
      const d = await r.json();
      setHotels(d.hotels || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filter]);

  const updateHotel = async (id: number, action: string) => {
    const r = await fetch('/api/admin/hotels', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action }),
    });
    const d = await r.json();
    setMsg(d.message || d.error);
    load();
    setTimeout(() => setMsg(null), 3000);
  };

  return (
    <div className="min-h-screen bg-gray-100 pb-12">
      {/* Header */}
      <div className="bg-white border-b px-4 py-4 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-gray-500 text-sm hover:text-gray-800">← 首页</Link>
            <h1 className="text-xl font-bold text-gray-900">⚙️ 平台管理</h1>
          </div>
          <div className="text-sm text-gray-500">酒店入驻审核</div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 pt-6">
        {msg && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-4 text-sm text-blue-700">{msg}</div>
        )}

        {/* 统计 */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          {(['all', 'pending', 'active', 'suspended'] as const).map((s) => {
            const count = s === 'all' ? hotels.length : hotels.filter((h) => h.status === s).length;
            return (
              <button key={s} onClick={() => setFilter(s)}
                className={`rounded-xl p-4 text-center transition ${filter === s ? 'bg-blue-600 text-white shadow' : 'bg-white shadow hover:bg-blue-50'}`}>
                <div className={`text-2xl font-bold ${filter === s ? 'text-white' : 'text-blue-600'}`}>{count}</div>
                <div className={`text-xs mt-1 ${filter === s ? 'text-blue-200' : 'text-gray-500'}`}>
                  {s === 'all' ? '全部' : s === 'pending' ? '待审核' : s === 'active' ? '已上线' : '已暂停'}
                </div>
              </button>
            );
          })}
        </div>

        {/* 列表 */}
        <div className="bg-white rounded-2xl shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">酒店</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">代码</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">联系方式</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">状态</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">入驻时间</th>
                <th className="text-center px-4 py-3 text-gray-600 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">加载中...</td></tr>
              ) : hotels.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">暂无数据</td></tr>
              ) : hotels.map((h) => {
                const cfg = STATUS_CONFIG[h.status] || STATUS_CONFIG.pending;
                return (
                  <tr key={h.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-gray-900">{h.name}</div>
                      <div className="text-xs text-gray-400">{h.brand || ''} · {'⭐'.repeat(h.star_level || 3)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <code className="text-xs bg-gray-100 px-2 py-0.5 rounded">{h.hotel_code}</code>
                      <div className="mt-1">
                        <Link href={`/h/${h.hotel_code}`} target="_blank" className="text-xs text-blue-600 hover:underline">
                          预览 →
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      <div>{h.address || '-'}</div>
                      <div className="text-xs text-gray-400">{h.phone || '-'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cfg.color} ${cfg.bg}`}>
                        {cfg.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">
                      {h.created_at?.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex gap-1 justify-center flex-wrap">
                        {h.status === 'pending' && (
                          <>
                            <button onClick={() => updateHotel(h.id, 'approve')}
                              className="text-xs px-2 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700">通过</button>
                            <button onClick={() => updateHotel(h.id, 'reject')}
                              className="text-xs px-2 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700">拒绝</button>
                          </>
                        )}
                        {h.status === 'active' && (
                          <button onClick={() => updateHotel(h.id, 'suspend')}
                            className="text-xs px-2 py-1 bg-gray-500 text-white rounded-lg hover:bg-gray-600">暂停</button>
                        )}
                        {(h.status === 'suspended' || h.status === 'rejected') && (
                          <button onClick={() => updateHotel(h.id, 'activate')}
                            className="text-xs px-2 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700">激活</button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 text-center text-xs text-gray-400">
          共 {hotels.length} 家酒店 · <Link href="/register" className="text-blue-500 hover:underline">去入驻申请页</Link>
        </div>
      </div>
    </div>
  );
}
