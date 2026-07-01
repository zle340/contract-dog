const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const PRICE_FEN = 990; // ¥9.90

exports.main = async (event) => {
  const { contractHash, contractName } = event;
  if (!contractHash) return { success: false, error: '缺少合同标识' };

  const db = cloud.database();
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  // 检查是否已购买
  try {
    const purchaseCol = db.collection('purchase_records');
    const existing = await purchaseCol.where({ openid, contractHash }).get();
    if (existing.data.length > 0) {
      return { success: true, alreadyPaid: true };
    }
  } catch (e) { /* 集合可能还不存在，继续 */ }

  // 发起微信支付
  try {
    const result = await cloud.cloudPay.unifiedOrder({
      body: `合同狗 - ${contractName || '合同风险修改建议'}`,
      outTradeNo: `CD${Date.now()}${Math.random().toString(36).slice(2, 8)}`,
      spbillCreateIp: '127.0.0.1',
      subMchId: '', // 需在微信支付商户平台配置
      totalFee: PRICE_FEN,
      envId: cloud.DYNAMIC_CURRENT_ENV,
      functionName: 'payCallback'
    });

    return {
      success: true,
      payment: result.payment,
      orderId: result.outTradeNo
    };
  } catch (e) {
    console.error('unlockReport error:', e);
    return { success: false, error: e.message || '支付发起失败' };
  }
};
