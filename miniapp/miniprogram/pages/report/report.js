const { isAuthorized } = require('../../utils/auth');
const { callFunction } = require('../../utils/api');

Page({
  data: {
    score: 100,
    summary: '',
    items: [],
    meta: { highCount: 0, mediumCount: 0, lowCount: 0, noteCount: 0 },
    scanTime: '',
    unlocked: false,
    suggestions: {},
    paying: false,
    contractHash: '',
    showShare: false,
    shareCard: null
  },
  onLoad() {
    if (!isAuthorized()) {
      wx.redirectTo({ url: '/pages/auth/auth' });
      return;
    }
    const result = wx.getStorageSync('scanResult');
    if (result) {
      this.setData({
        score: result.score != null ? result.score : 100,
        summary: result.summary || '',
        items: result.items || [],
        meta: result.meta || { highCount: 0, mediumCount: 0, lowCount: 0, noteCount: 0 },
        scanTime: (result.meta && result.meta.scanTime) || ''
      });
    }
    this.calculateHash();
    this.checkUnlockStatus();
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
  },

  calculateHash() {
    const text = wx.getStorageSync('contractText');
    if (!text) return;
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    const contractHash = 'cd_' + Math.abs(hash).toString(16);
    this.setData({ contractHash });
  },

  checkUnlockStatus() {
    if (!this.data.contractHash) return;
    const app = getApp();
    callFunction('getReport', {
      openid: app.globalData.openid,
      contractHash: this.data.contractHash
    }).then(res => {
      this.setData({
        unlocked: res.result.unlocked,
        suggestions: res.result.suggestions || {}
      });
    });
  },

  unlockReport() {
    this.setData({ paying: true });
    callFunction('unlockReport', {
      contractHash: this.data.contractHash,
      contractName: '租赁合同'
    }).then(res => {
      this.setData({ paying: false });
      if (!res.result.success) {
        wx.showToast({ title: res.result.error || '支付失败', icon: 'none' });
        return;
      }
      if (res.result.alreadyPaid) {
        this.setData({ unlocked: true });
        this.checkUnlockStatus();
        return;
      }
      // 调起微信支付
      const payment = res.result.payment;
      wx.requestPayment({
        timeStamp: payment.timeStamp,
        nonceStr: payment.nonceStr,
        package: payment.package,
        signType: 'MD5',
        paySign: payment.paySign,
        success: () => {
          this.setData({ unlocked: true });
          wx.showToast({ title: '解锁成功', icon: 'success' });
          this.checkUnlockStatus();
        },
        fail: () => {
          wx.showToast({ title: '支付取消或失败', icon: 'none' });
        }
      });
    }).catch(() => {
      this.setData({ paying: false });
      wx.showToast({ title: '网络异常，请重试', icon: 'none' });
    });
  },

  showShareCard() {
    if (this.data.shareCard) {
      this.setData({ showShare: true });
      return;
    }
    callFunction('generateCard', {
      score: this.data.score,
      contractName: '租赁合同'
    }).then(res => {
      this.setData({ shareCard: res.result, showShare: true });
    });
  },

  hideShareCard() {
    this.setData({ showShare: false });
  },

  onShareAppMessage() {
    const card = this.data.shareCard || {};
    return {
      title: card.shareTitle || '合同狗 - 租房合同风险扫描',
      path: '/pages/auth/auth',
      imageUrl: card.imageUrl || ''
    };
  }
});
