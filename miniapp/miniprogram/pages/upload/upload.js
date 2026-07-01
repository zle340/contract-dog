const { callFunction } = require('../../utils/api');
const { isAuthorized } = require('../../utils/auth');

Page({
  data: {
    file: null,
    uploading: false
  },
  onLoad() {
    if (!isAuthorized()) {
      wx.redirectTo({ url: '/pages/auth/auth' });
    }
  },
  chooseFile() {
    const that = this;
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['pdf', 'doc', 'docx'],
      success(res) {
        const file = res.tempFiles[0];
        if (file.size > 10 * 1024 * 1024) {
          wx.showToast({ title: '文件不能超过 10MB', icon: 'none' });
          return;
        }
        const ext = file.name.split('.').pop().toLowerCase();
        if (!['pdf', 'doc', 'docx'].includes(ext)) {
          wx.showToast({ title: '仅支持 PDF / Word 格式', icon: 'none' });
          return;
        }
        that.setData({ file: { ...file, ext } });
      }
    });
  },
  startScan() {
    if (!this.data.file) return;
    this.setData({ uploading: true });
    const file = this.data.file;
    wx.cloud.uploadFile({
      cloudPath: `contracts/${Date.now()}-${Math.random().toString(36).slice(2)}.${file.ext}`,
      filePath: file.path,
      success: (uploadRes) => {
        callFunction('parseContract', { fileID: uploadRes.fileID }).then(res => {
          this.setData({ uploading: false });
          const text = res.result.text;
          if (text && text.length > 20) {
            wx.setStorageSync('contractText', text);
            wx.navigateTo({ url: '/pages/scanning/scanning' });
          } else {
            wx.showToast({ title: '文件内容识别失败，请检查文件', icon: 'none' });
          }
        }).catch(() => {
          this.setData({ uploading: false });
          wx.showToast({ title: '上传失败，请重试', icon: 'none' });
        });
      },
      fail: () => {
        this.setData({ uploading: false });
        wx.showToast({ title: '上传失败，请检查网络', icon: 'none' });
      }
    });
  }
});
