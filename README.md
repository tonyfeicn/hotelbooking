# 酒店预订 SaaS 平台

通用酒店预订平台 - 多酒店入驻 SaaS，支持日历选房、接送机、优惠券。

## 快速开始

### 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 访问 http://localhost:5000
```

### 初始化数据库

首次运行时访问：
```
http://localhost:5000/api/init
```

## 项目结构

```
src/
├── app/
│   ├── api/           # API 路由
│   │   ├── admin/     # 管理后台 API
│   │   ├── booking/   # 预订相关 API
│   │   └── init/      # 数据库初始化
│   ├── admin/         # 管理后台页面
│   ├── booking/       # 预订相关页面
│   ├── h/             # 酒店专属页面
│   ├── page.tsx       # 平台首页
│   └── layout.tsx     # 根布局
├── lib/
│   ├── db.ts          # 数据库入口
│   └── db-sqlite.ts   # SQLite 实现
└── ...
```

## 功能特性

- [x] 多酒店入驻管理
- [x] 日历选房预订
- [x] 优惠券系统
- [x] 接送机预约
- [x] 订单管理
- [x] 管理后台

## 技术栈

- Next.js 16
- React 19
- TypeScript
- SQLite (better-sqlite3)

## 部署

支持 Vercel 一键部署，详见 DEPLOY.md
