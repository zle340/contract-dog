const { isAuthorized } = require('../../utils/auth');

Page({
  data: {
    score: 100,
    summary: '',
    items: [],
    meta: { highCount: 0, mediumCount: 0, lowCount: 0, noteCount: 0 },
    scanTime: ''
  },
  onLoad() {
    if (!isAuthorized()) {
      wx.redirectTo({ url: '/pages/auth/auth' });
      return;
    }
    const result = wx.getStorageSync('scanResult');
    if (result) {
      this.setData({
        score: result.score || 100,
        summary: result.summary || '',
        items: result.items || [],
        meta: result.meta || { highCount: 0, mediumCount: 0, lowCount: 0, noteCount: 0 },
        scanTime: (result.meta && result.meta.scanTime) || ''
      });
    }
  },
  getLevelClass(level) {
    return 'level-' + level;
  },
  getLevelLabel(level) {
    const map = { high: '高风险', medium: '中风险', low: '低风险', note: '注意条款' };
    return map[level] || '';
  },
  goBack() {
    wx.redirectTo({ url: '/pages/home/home' });
  },
  rescan() {
    wx.redirectTo({ url: '/pages/upload/upload' });
  }
});
