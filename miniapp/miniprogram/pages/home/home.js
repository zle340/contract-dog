const { isAuthorized } = require('../../utils/auth');

Page({
  data: {
    scanCount: 12358
  },
  onLoad() {
    if (!isAuthorized()) {
      wx.redirectTo({ url: '/pages/auth/auth' });
    }
  },
  goUpload() {
    wx.navigateTo({ url: '/pages/upload/upload' });
  },
  goLegal() {
    wx.navigateTo({ url: '/pages/legal/legal' });
  }
});
