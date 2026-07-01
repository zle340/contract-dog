const AUTH_KEY = 'openid';

function getOpenid() {
  return wx.getStorageSync(AUTH_KEY) || null;
}

function setOpenid(openid) {
  wx.setStorageSync(AUTH_KEY, openid);
  const app = getApp();
  app.globalData.openid = openid;
  app.globalData.isAuthorized = true;
}

function isAuthorized() {
  return !!getOpenid();
}

module.exports = { getOpenid, setOpenid, isAuthorized };
