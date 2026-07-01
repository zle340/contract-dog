const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// 修改建议库：基于风险维度的具体修改文案
const SUGGESTIONS = {
  deposit: {
    modify: '建议明确押金退还条件、时限和扣除标准。押金金额一般不超过1-2个月租金，退还期限通常为退租后7-15个工作日。',
    negotiate: '与出租方协商将押金金额降至不超过2个月租金，并要求合同注明退还期限。',
    reference: '参考《商品房屋租赁管理办法》相关规定。'
  },
  penalty: {
    modify: '建议违约金不超过实际损失的30%，或约定为1-2个月租金的固定金额。避免设置过高或不合理的违约惩罚。',
    negotiate: '要求将违约金修改为等价于1个月租金的合理金额，并明确违约责任的具体情形。',
    reference: '依据《民法典》第585条，违约金过高可请求适当减少。'
  },
  repair: {
    modify: '建议明确区分自然损耗与人为损坏的维修责任。房屋主体结构、管道电路等重大维修应由出租方承担。',
    negotiate: '要求将"承租人承担所有维修"修改为出租人承担房屋主体及设施自然损耗维修。',
    reference: '依据《民法典》第712条，出租人应履行租赁物维修义务。'
  },
  term: {
    modify: '建议租赁期限不超过20年，明确续租条件、优先续租权和租金调整机制。提前解约的通知期限建议为30天。',
    negotiate: '要求明确续租时的租金涨幅上限和优先续租权。',
    reference: '依据《民法典》第705条，租赁期限不得超过20年。'
  },
  sublet: {
    modify: '建议明确转租的条件和程序。如需转租应取得出租人书面同意，同时保障承租人合理的转租权利。',
    negotiate: '可将"禁止转租"改为"转租需经出租人书面同意，出租人无正当理由不得拒绝"。',
    reference: '依据《民法典》第716条，未经同意转租的，出租人可解除合同。'
  },
  fee: {
    modify: '建议逐项列明所有费用（物业、水电、燃气、暖气、网络等），明确各项费用的承担方和支付周期。',
    negotiate: '要求合同附费用明细表，确认物业费已包含在租金中或单独列明金额。',
    reference: '依据《民法典》第709条，承租人应按约定方法使用租赁物。'
  },
  cancel: {
    modify: '建议明确双方解除合同的条件和程序。承租人提前退租的违约责任不应过重，建议设置合理的缓冲期。',
    negotiate: '要求删除"随时解除"条款，修改为双方协商一致或法定情形方可解除。',
    reference: '依据《民法典》第711条，承租人未按约定使用租赁物致损时，出租人可解除合同。'
  },
  dispute: {
    modify: '建议约定争议解决方式为租赁物所在地法院管辖或当地仲裁委员会仲裁，避免约定异地管辖增加维权成本。',
    negotiate: '要求将管辖法院修改为房屋所在地的人民法院。',
    reference: '依据《民法典》第470条，合同内容由当事人约定。'
  }
};

exports.main = async (event) => {
  const { openid, contractHash } = event;
  if (!openid || !contractHash) return { unlocked: false, items: [], suggestions: {} };

  const db = cloud.database();
  let unlocked = false;

  // 查询购买记录
  try {
    const purchaseCol = db.collection('purchase_records');
    const purchase = await purchaseCol.where({ openid, contractHash }).get();
    unlocked = purchase.data.length > 0;
  } catch (e) {
    /* 集合可能还不存在 */
  }

  // 按维度返回修改建议（已购才返回具体内容，否则仅维度名）
  const suggestionResult = {};
  Object.keys(SUGGESTIONS).forEach(key => {
    if (unlocked) {
      suggestionResult[key] = SUGGESTIONS[key];
    } else {
      suggestionResult[key] = { locked: true, hint: '付费 ¥9.9 解锁详细修改建议' };
    }
  });

  return { unlocked, suggestions: suggestionResult };
};
