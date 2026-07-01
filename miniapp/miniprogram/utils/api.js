function callFunction(name, data) {
  return wx.cloud.callFunction({ name, data });
}

module.exports = { callFunction };
