Page({
  data: {
    reason: '合同分析失败，请检查文件是否清晰可读后重试。'
  },
  onLoad(options) {
    if (options && options.reason) {
      this.setData({ reason: decodeURIComponent(options.reason) });
    }
  },
  goHome() {
    wx.redirectTo({ url: '/pages/home/home' });
  },
  retry() {
    wx.redirectTo({ url: '/pages/upload/upload' });
  }
});
