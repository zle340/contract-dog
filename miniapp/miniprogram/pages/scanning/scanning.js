const { callFunction } = require('../../utils/api');

Page({
  data: {
    progress: 0,
    statusText: '正在读取合同文本...',
    error: false
  },
  onLoad() {
    const contractText = wx.getStorageSync('contractText');
    if (!contractText || contractText.length < 20) {
      wx.redirectTo({ url: '/pages/upload/upload' });
      return;
    }
    this.startScan(contractText);
  },
  startScan(contractText) {
    const steps = [
      { pct: 15, text: '正在读取合同文本...' },
      { pct: 30, text: '识别条款结构...' },
      { pct: 50, text: 'AI 扫描风险条款...' },
      { pct: 70, text: '比对法律依据库...' },
      { pct: 85, text: '生成风险评分...' },
      { pct: 95, text: '整理扫描报告...' }
    ];

    let stepIdx = 0;
    const stepTimer = setInterval(() => {
      if (stepIdx < steps.length) {
        this.setData({ progress: steps[stepIdx].pct, statusText: steps[stepIdx].text });
        stepIdx++;
      }
    }, 600);

    callFunction('scanContract', { text: contractText }).then(res => {
      clearInterval(stepTimer);
      const scanResult = res.result;
      if (scanResult && scanResult.items && scanResult.items.length > 0) {
        wx.setStorageSync('scanResult', scanResult);
        this.setData({ progress: 100, statusText: '扫描完成' });
        setTimeout(() => {
          wx.redirectTo({ url: '/pages/report/report' });
        }, 500);
      } else {
        this.setData({ progress: 100, statusText: '扫描完成' });
        setTimeout(() => {
          wx.redirectTo({ url: '/pages/report/report' });
        }, 500);
      }
    }).catch(() => {
      clearInterval(stepTimer);
      this.setData({ error: true });
      wx.redirectTo({ url: '/pages/fail/fail' });
    });
  }
});
