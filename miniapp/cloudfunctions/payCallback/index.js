const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { outTradeNo, transactionId, totalFee } = event;
  if (!outTradeNo) return { code: -1, errmsg: '缺少订单号' };

  const db = cloud.database();

  try {
    // 查找对应的扫描记录（通过 orderId 关联）
    const scanCol = db.collection('scan_records');
    const scanRecord = await scanCol.where({ orderId: outTradeNo }).get();

    if (scanRecord.data.length > 0) {
      // 写入购买记录
      await db.collection('purchase_records').add({
        data: {
          openid: scanRecord.data[0].openid,
          contractHash: scanRecord.data[0].contractHash,
          orderId: outTradeNo,
          transactionId: transactionId || '',
          totalFee: totalFee || 990,
          createTime: db.serverDate()
        }
      });
    }

    return { code: 0, errmsg: 'ok' };
  } catch (e) {
    console.error('payCallback error:', e);
    return { code: -1, errmsg: e.message };
  }
};
