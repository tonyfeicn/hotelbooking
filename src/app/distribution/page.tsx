'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

type CommissionStat = {
  invitee_count: number;
  total_commission: number;
  settled_commission: number;
  pending_commission: number;
};

type CommissionRecord = {
  id: string;
  invitee_phone: string;
  booking_id: string;
  order_amount: number;
  commission_amount: number;
  status: string;
  created_at: string;
};

export default function DistributionPage() {
  const [phone, setPhone] = useState('');
  const [stats, setStats] = useState<CommissionStat | null>(null);
  const [records, setRecords] = useState<CommissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('booking_phone');
    if (saved) setPhone(saved);
  }, []);

  useEffect(() => {
    if (!phone) { setLoading(false); return; }
    Promise.all([
      fetch(`/api/distribution/stats?phone=${encodeURIComponent(phone)}`).then(r => r.json()),
      fetch(`/api/distribution/commission?phone=${encodeURIComponent(phone)}`).then(r => r.json()),
    ]).then(([s, c]) => {
      setStats(s);
      setRecords(c.records || []);
      setLoading(false);
    });
  }, [phone]);

  const inviteLink = phone ? `${window.location.origin}/?inviter=${phone}` : '';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const input = document.createElement('input');
      input.value = inviteLink;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const fmtTime = (t: string) => {
    const d = new Date(t);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 pb-24">
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white px-4 py-5 shadow">
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-between mb-1">
            <Link href="/" className="text-sm text-white/70 hover:text-white">← 首页</Link>
            <h1 className="text-lg font-bold">🤝 分销中心</h1>
            <div className="w-10" />
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pt-4">
        {/* 手机号输入 */}
        {!phone && (
          <div className="bg-white rounded-2xl shadow p-4 mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">输入手机号查看分销数据</label>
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
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold"
              >
                确认
              </button>
            </div>
          </div>
        )}

        {/* 收益概览 */}
        {stats && (
          <>
            <div className="bg-white rounded-2xl shadow p-5 mb-4">
              <div className="text-center mb-4">
                <div className="text-xs text-gray-500 mb-1">累计收益</div>
                <div className="text-3xl font-bold text-emerald-600">¥{stats.total_commission}</div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-emerald-50 rounded-xl p-3 text-center">
                  <div className="text-lg font-bold text-emerald-600">{stats.invitee_count}</div>
                  <div className="text-xs text-gray-500">已邀请</div>
                </div>
                <div className="bg-amber-50 rounded-xl p-3 text-center">
                  <div className="text-lg font-bold text-amber-600">¥{stats.pending_commission}</div>
                  <div className="text-xs text-gray-500">待结算</div>
                </div>
              </div>
            </div>

            {/* 邀请分享 */}
            <div className="bg-white rounded-2xl shadow p-5 mb-4">
              <h3 className="font-semibold text-gray-800 mb-2">📤 邀请好友</h3>
              <p className="text-xs text-gray-500 mb-3">好友通过你的邀请链接下单，你可获得 5% 佣金奖励</p>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={inviteLink}
                  className="flex-1 px-3 py-2 border rounded-lg text-sm bg-gray-50 text-gray-600"
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                />
                <button
                  onClick={handleCopyLink}
                  className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg text-sm font-semibold whitespace-nowrap"
                >
                  {copied ? '✅ 已复制' : '复制链接'}
                </button>
              </div>
            </div>

            {/* 佣金记录 */}
            <h2 className="text-base font-bold text-gray-800 mb-3 px-1">💰 佣金记录 ({records.length})</h2>
            <div className="space-y-2">
              {records.map((r) => (
                <div key={r.id} className="bg-white rounded-xl shadow-sm p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-gray-800">
                        来自 {r.invitee_phone.slice(0, 3)}****{r.invitee_phone.slice(-4)}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        订单金额 ¥{r.order_amount} · {fmtTime(r.created_at)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-emerald-600">+¥{r.commission_amount}</div>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        r.status === 'settled' ? 'bg-green-50 text-green-600' :
                        r.status === 'withdrawn' ? 'bg-blue-50 text-blue-600' :
                        'bg-amber-50 text-amber-600'
                      }`}>
                        {r.status === 'settled' ? '已结算' : r.status === 'withdrawn' ? '已提现' : '待结算'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              {records.length === 0 && (
                <div className="text-center py-8 text-gray-400">暂无佣金记录</div>
              )}
            </div>
          </>
        )}

        {loading && (
          <div className="text-center py-12 text-gray-400">加载中...</div>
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
              <span className="text-xs text-gray-500">积分记录</span>
            </Link>
            <Link href="/distribution" className="flex flex-col items-center gap-0.5">
              <span className="text-lg">🤝</span>
              <span className="text-xs font-medium text-emerald-600">分销中心</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
