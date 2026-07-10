# 酒店预订 SaaS 平台 - 部署指南

## 方案A：Vercel 部署（推荐）

### 1. 准备工作
- GitHub 账号
- Vercel 账号（可用 GitHub 登录）

### 2. 创建 GitHub 仓库
```bash
cd C:\Users\Surface\booking-mp\booking-mp-export
git init
git add -A
git commit -m "Initial commit"
```

在 GitHub 创建新仓库，然后：
```bash
git remote add origin https://github.com/你的用户名/booking-saas.git
git push -u origin main
```

### 3. Vercel 部署
1. 打开 https://vercel.com/new
2. 选择 GitHub 仓库
3. 框架选择 **Next.js**
4. 点击 **Deploy**

### 4. 初始化数据库
部署完成后，访问：
```
https://你的域名/api/init
```
返回 `{"ok":true}` 表示数据库初始化成功。

---

## 方案B：本地运行

### 1. 安装依赖
```bash
cd C:\Users\Surface\booking-mp\booking-mp-export
npm install
```

### 2. 启动服务
双击桌面上的 **启动酒店预订平台.bat** 文件

或手动运行：
```bash
npm run dev
```

### 3. 初始化数据库
首次访问时自动初始化，或手动访问：
```
http://localhost:5000/api/init
```

---

## 功能清单

### 平台端
- [x] 酒店列表（首页）
- [x] 酒店搜索
- [x] 酒店入驻申请

### 酒店端
- [x] 酒店专属预订页（日历选房）
- [x] 房型展示与预订
- [x] 优惠券领取与使用
- [x] 接送机预约
- [x] 订单查询

### 管理后台
- [x] 待审核酒店列表
- [x] 已上线酒店管理
- [x] 酒店状态变更（审核/拒绝/暂停/激活）

---

## 预置测试数据

| 酒店代码 | 名称 | 状态 |
|---------|------|------|
| w9 | W9 酒店 | 已上线 |
| ramada | 华美达酒店 | 已上线 |

---

## 技术栈

- **框架**: Next.js 16 + React 19
- **数据库**: SQLite (better-sqlite3)
- **语言**: TypeScript
- **部署**: Vercel / 本地

---

## 注意事项

1. **SQLite 限制**: Vercel 是无状态环境，每次部署后数据会重置。如需持久化，请改用 PostgreSQL（设置 `USE_POSTGRES=1` 环境变量）。

2. **图片上传**: 当前版本使用外部图片链接，如需本地上传需额外配置存储服务。

3. **支付功能**: 当前为演示版本，支付流程需接入微信支付/支付宝等真实支付接口。
