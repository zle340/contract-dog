Page({
  goHome() {
    wx.redirectTo({ url: '/pages/home/home' });
  },
  retry() {
    wx.redirectTo({ url: '/pages/upload/upload' });
  }
});
