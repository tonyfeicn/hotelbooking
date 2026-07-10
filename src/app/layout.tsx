import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '酒店预订平台',
  description: '通用酒店预订 SaaS - 多酒店入驻',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
