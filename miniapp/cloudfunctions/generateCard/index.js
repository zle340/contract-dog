const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { score, contractName } = event;

  const riskLevel = score >= 80 ? '低风险' : score >= 60 ? '中风险' : '高风险';
  const levelColor = score >= 80 ? '#4CAF50' : score >= 60 ? '#FF9800' : '#F44336';

  // 生成分享文案
  const shareTitle = `我的租房合同风险评分 ${score} 分`;
  const shareDesc = `${riskLevel} · 已扫描 ${contractName || '租赁合同'}`;

  return {
    score,
    riskLevel,
    levelColor,
    shareTitle,
    shareDesc,
    cardData: {
      bg: '#FFF9F0',
      logo: '🐕 合同狗',
      scoreText: `${score} 分`,
      levelText: riskLevel,
      levelColor,
      desc: shareDesc,
      cta: '你的合同安全吗？免费扫一扫'
    }
  };
};
