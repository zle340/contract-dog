const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { fileID } = event;
  if (!fileID) {
    return { text: '', error: '缺少 fileID 参数' };
  }

  try {
    // 1. 下载文件到云函数临时空间
    const downloadResult = await cloud.downloadFile({ fileID });
    const buffer = downloadResult.fileContent;

    // 2. 根据文件类型解析
    let text = '';
    const fileName = (fileID.split('/').pop() || '').toLowerCase();

    if (fileName.endsWith('.pdf')) {
      // PDF 解析
      text = await parsePDF(buffer);
    } else if (fileName.endsWith('.docx')) {
      // DOCX 解析
      text = await parseDOCX(buffer);
    } else if (fileName.endsWith('.doc')) {
      // .doc 格式不支持，提示用户转换
      return { text: '', error: '暂不支持 .doc 格式，请转换为 .docx 后重试' };
    } else {
      return { text: '', error: '不支持的文件格式' };
    }

    // 3. 清理云存储临时文件（零存储承诺）
    try { await cloud.deleteFile({ fileList: [fileID] }); } catch (e) { /* 忽略删除失败 */ }

    // 4. 返回文本
    return {
      text: text.slice(0, 100000), // 限制 10 万字符
      length: text.length,
      fileName
    };
  } catch (e) {
    console.error('parseContract error:', e);
    // 尽量清理
    try { await cloud.deleteFile({ fileList: [fileID] }); } catch (_) {}
    return { text: '', error: e.message || '文件解析失败' };
  }
};

// PDF 解析：使用 pdf-parse
async function parsePDF(buffer) {
  const pdfParse = require('pdf-parse');
  const data = await pdfParse(buffer);
  return data.text || '';
}

// DOCX 解析：使用 mammoth
async function parseDOCX(buffer) {
  const mammoth = require('mammoth');
  const result = await mammoth.extractRawText({ buffer });
  return result.value || '';
}
