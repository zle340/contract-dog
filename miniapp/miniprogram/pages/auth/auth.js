const { setOpenid } = require('../../utils/auth');
const { callFunction } = require('../../utils/api');

Page({
  data: {},
  onLoad() {
    const app = getApp();
    if (app.globalData.isAuthorized) {
      wx.redirectTo({ url: '/pages/home/home' });
    }
  },
  handleAuth() {
    wx.showLoading({ title: '授权中...' });
    wx.login({
      success: (res) => {
        callFunction('login', { code: res.code }).then(result => {
          wx.hideLoading();
          const openid = result.result.openid;
          if (openid) {
            setOpenid(openid);
            wx.redirectTo({ url: '/pages/home/home' });
          } else {
            wx.showToast({ title: '授权失败，请重试', icon: 'none' });
          }
        }).catch(() => {
          wx.hideLoading();
          wx.showToast({ title: '网络异常，请重试', icon: 'none' });
        });
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '登录失败', icon: 'none' });
      }
    });
  },
  handleSkip() {
    wx.redirectTo({ url: '/pages/home/home' });
  }
});
