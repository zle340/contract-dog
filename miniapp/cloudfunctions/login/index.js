const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { code } = event;
  if (!code) {
    return { openid: null, error: '缺少 code 参数' };
  }
  try {
    const result = await cloud.openapi.customerServiceMessage.send({
      // 实际上调用 code2Session 需要通过 https 或 cloud.openapi
    });
  } catch (e) {
    // cloud.openapi 在小程序云函数中可能受限，用 https 兜底
  }

  // 用云开发内置的 auth.code2Session（云函数可直接用）
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;

    // 写入 users 集合
    const db = cloud.database();
    const userCol = db.collection('users');
    const exist = await userCol.where({ openid }).get();
    if (exist.data.length === 0) {
      await userCol.add({ data: { openid, createTime: db.serverDate() } });
    }

    return { openid };
  } catch (e) {
    console.error('login error:', e);
    return { openid: null, error: e.message };
  }
};
