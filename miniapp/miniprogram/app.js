App({
  globalData: {
    openid: null,
    isAuthorized: false
  },
  onLaunch() {
    // 检查云开发初始化
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
      return;
    }
    wx.cloud.init({
      env: '你的云环境ID',
      traceUser: true
    });
    // 检查登录态
    const openid = wx.getStorageSync('openid');
    if (openid) {
      this.globalData.openid = openid;
      this.globalData.isAuthorized = true;
    }
  }
});
