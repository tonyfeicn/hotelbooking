// 微信小程序首页逻辑
Page({
  data: {
    // 业务域名（必须在微信公众平台 → 开发 → 业务域名中配置）
    // 资质就绪后改成你的线上 H5 域名
    h5Url: 'https://your-hotel-domain.com/booking'
  },
  onMessage(e) {
    console.log('H5 ↔ 小程序消息：', e.detail.data);
  }
});
