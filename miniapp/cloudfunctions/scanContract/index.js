const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// 法律依据库
const LEGAL_BASES = {
  deposit: { law: '《中华人民共和国民法典》第七百零三条', note: '租赁合同是出租人将租赁物交付承租人使用、收益，承租人支付租金的合同' },
  penalty: { law: '《中华人民共和国民法典》第五百八十五条', note: '违约金过高的，当事人可以请求予以适当减少。一般不超过实际损失的30%' },
  repair: { law: '《中华人民共和国民法典》第七百一十二条', note: '出租人应当履行租赁物的维修义务，但当事人另有约定的除外' },
  term: { law: '《中华人民共和国民法典》第七百零五条', note: '租赁期限不得超过二十年。超过二十年的，超过部分无效' },
  sublet: { law: '《中华人民共和国民法典》第七百一十六条', note: '承租人未经出租人同意转租的，出租人可以解除合同' },
  fee: { law: '《中华人民共和国民法典》第七百零九条', note: '承租人应按照约定的方法使用租赁物' },
  cancel: { law: '《中华人民共和国民法典》第七百一十一条', note: '承租人未按照约定的方法使用租赁物，致使租赁物受到损失的，出租人可以解除合同' },
  dispute: { law: '《中华人民共和国民法典》第四百七十条', note: '合同的内容由当事人约定' }
};

// 评分算法
function calculateScore(items) {
  let deduction = 0;
  items.forEach(item => {
    if (item.level === 'high') deduction += 15;
    else if (item.level === 'medium') deduction += 8;
    else if (item.level === 'low') deduction += 3;
    // 注意条款(note)不扣分
  });
  const score = Math.max(0, 100 - deduction);
  return score;
}

// 提取合同文本中的关键条款
function extractClauses(text) {
  const clauses = [];
  const lines = text.split(/[\n\r]+/).filter(l => l.trim().length > 0);
  let currentClause = '';
  lines.forEach(line => {
    const trimmed = line.trim();
    if (/^(第[一二三四五六七八九十百千]+[条章节]|[一二三四五六七八九十]+[、.．])/.test(trimmed)) {
      if (currentClause) clauses.push(currentClause.trim());
      currentClause = trimmed;
    } else {
      currentClause += '\n' + trimmed;
    }
  });
  if (currentClause) clauses.push(currentClause.trim());
  return clauses;
}

// 针对单个条款进行风险评估
function assessClauseRisk(clause) {
  const lowerClause = clause.toLowerCase();
  const checks = [
    {
      dimension: '押金条款',
      type: 'deposit',
      keywords: ['押金', '保证金', '定金', '预付款'],
      riskPatterns: [
        { pattern: /超过.*[23]个月.*租金/, level: 'high', desc: '押金金额过高，可能超过法定合理范围' },
        { pattern: /不退.*押金|押金.*不退/, level: 'high', desc: '条款可能不合理剥夺承租人押金退还权利' },
        { pattern: /无息|利息/, level: 'note', desc: '押金通常不计利息，属行业惯例' }
      ]
    },
    {
      dimension: '违约金条款',
      type: 'penalty',
      keywords: ['违约', '违约金', '赔偿', '罚款'],
      riskPatterns: [
        { pattern: /违约金.*超过.*(30%|30％)/, level: 'high', desc: '违约金比例可能超过法定30%上限' },
        { pattern: /倍.*违约金|违约.*倍/, level: 'high', desc: '违约金倍数表述可能存在不合理加重' },
        { pattern: /按月.*(50%|50％|100%|100％)/, level: 'medium', desc: '月度违约金比例偏高，建议核实' }
      ]
    },
    {
      dimension: '维修责任',
      type: 'repair',
      keywords: ['维修', '修缮', '损坏', '毁损', '维护'],
      riskPatterns: [
        { pattern: /承租.*负责.*维修|承租.*承担.*维修/, level: 'high', desc: '维修责任全部转嫁承租人，可能违反民法典第712条' },
        { pattern: /出租.*不负责.*维修|出租.*免除.*维修/, level: 'high', desc: '出租人免除法定维修义务，可能属于无效条款' },
        { pattern: /自然损耗/, level: 'note', desc: '自然损耗的维修责任归属需明确约定' }
      ]
    },
    {
      dimension: '合同期限',
      type: 'term',
      keywords: ['期限', '续租', '到期', '租期', '起租'],
      riskPatterns: [
        { pattern: /超过.*20.*年|二十年.*以上/, level: 'high', desc: '租赁期限超过法定20年上限，超出部分无效' },
        { pattern: /自动续租|自动续期/, level: 'medium', desc: '自动续租条款需关注续租条件和租金调整方式' },
        { pattern: /到期.*(提前|提早)/, level: 'note', desc: '关注合同到期前的通知时限约定' }
      ]
    },
    {
      dimension: '转租条款',
      type: 'sublet',
      keywords: ['转租', '转借', '转让他人', '第三方', '分租'],
      riskPatterns: [
        { pattern: /禁止.*转租|不得.*转租/, level: 'note', desc: '禁止转租属于出租人合法权利' },
        { pattern: /未经.*同意.*转租.*(罚|赔|违约)/, level: 'medium', desc: '擅自转租的违约责任需明确，避免过重处罚' },
        { pattern: /转租.*需.*书面/, level: 'note', desc: '转租需书面同意属常规约定' }
      ]
    },
    {
      dimension: '附加费用',
      type: 'fee',
      keywords: ['物业费', '水电', '燃气', '暖气', '宽带', '卫生费', '管理费', '服务费'],
      riskPatterns: [
        { pattern: /(物业|管理|服务)费.*承租.*承担/, level: 'medium', desc: '物业费等附加费用承担方需在合同中明确' },
        { pattern: /押金.*抵扣.*(物业|水电|煤气)/, level: 'medium', desc: '押金抵扣范围过宽，可能影响退还' },
        { pattern: /费用.*调整.*(提前|通知)/, level: 'note', desc: '关注费用调整的通知机制' }
      ]
    },
    {
      dimension: '合同解除条件',
      type: 'cancel',
      keywords: ['解除', '终止', '取消', '作废', '提前.*退'],
      riskPatterns: [
        { pattern: /(随时|任意).*解除/, level: 'high', desc: '单方随时解除权可能导致承租人权益受损' },
        { pattern: /解除.*不退.*(租金|押金)/, level: 'high', desc: '解除合同后不退还剩余租金，条款可能显失公平' },
        { pattern: /提前.*[123]个月.*通知/, level: 'note', desc: '提前通知解除属行业惯例，关注通知时限' }
      ]
    },
    {
      dimension: '争议解决',
      type: 'dispute',
      keywords: ['争议', '仲裁', '诉讼', '法院', '管辖', '协商'],
      riskPatterns: [
        { pattern: /(仲裁|管辖).*(变更|约定|指定)/, level: 'medium', desc: '约定异地管辖可能增加争议解决成本' },
        { pattern: /放弃.*(诉讼|权利)/, level: 'high', desc: '放弃诉讼权利条款可能无效' },
        { pattern: /协商.*不成.*仲裁/, level: 'note', desc: '仲裁条款需双方明确同意，关注仲裁机构指定' }
      ]
    }
  ];

  const findings = [];
  checks.forEach(check => {
    const hasKeyword = check.keywords.some(kw => lowerClause.includes(kw));
    if (!hasKeyword) return;

    check.riskPatterns.forEach(pattern => {
      if (pattern.pattern.test(lowerClause)) {
        findings.push({
          dimension: check.dimension,
          level: pattern.level,
          description: pattern.desc,
          excerpt: clause.slice(0, 200),
          legalBasis: LEGAL_BASES[check.type]
        });
      }
    });

    // 如果没有匹配到具体风险模式但有关键词，添加为注意条款
    if (findings.filter(f => f.dimension === check.dimension).length === 0) {
      findings.push({
        dimension: check.dimension,
        level: 'note',
        description: `涉及${check.dimension}相关约定，请仔细阅读`,
        excerpt: clause.slice(0, 200),
        legalBasis: LEGAL_BASES[check.type]
      });
    }
  });

  return findings;
}

// 主函数
exports.main = async (event) => {
  const { text } = event;
  if (!text) {
    return { error: '缺少合同文本', items: [], score: 100 };
  }

  try {
    // 1. 提取条款
    const clauses = extractClauses(text);

    // 2. 逐条风险评估
    let allFindings = [];
    clauses.forEach(clause => {
      const findings = assessClauseRisk(clause);
      allFindings = allFindings.concat(findings);
    });

    // 3. 如果本地规则没有发现风险，尝试用 DeepSeek API 做深度分析
    if (allFindings.length === 0) {
      // 备选：DeepSeek API 调用（需要配置 DEEPSEEK_API_KEY 环境变量）
      try {
        const deepSeekResult = await callDeepSeek(text);
        if (deepSeekResult && deepSeekResult.length > 0) {
          allFindings = deepSeekResult;
        }
      } catch (e) {
        console.log('DeepSeek API 不可用，使用本地规则结果');
      }
    }

    // 4. 去重（同一维度只保留最高风险等级）
    const dimensionMap = {};
    allFindings.forEach(f => {
      const existing = dimensionMap[f.dimension];
      const levelWeight = { high: 3, medium: 2, low: 1, note: 0 };
      if (!existing || levelWeight[f.level] > levelWeight[existing.level]) {
        dimensionMap[f.dimension] = f;
      }
    });

    const items = Object.values(dimensionMap);

    // 5. 计算评分
    const score = calculateScore(items);

    // 6. 评估总结
    let summary = '';
    const highCount = items.filter(i => i.level === 'high').length;
    const mediumCount = items.filter(i => i.level === 'medium').length;
    const lowCount = items.filter(i => i.level === 'low').length;

    if (highCount >= 3) {
      summary = `检测到 ${highCount} 项高风险条款，建议慎重考虑或寻求专业法律意见后再签署。`;
    } else if (highCount >= 1) {
      summary = `检测到 ${highCount} 项高风险条款，${mediumCount} 项中风险条款，建议与出租方协商修改。`;
    } else if (mediumCount >= 2) {
      summary = `检测到 ${mediumCount} 项中风险条款，建议关注其中可能存在的隐患。`;
    } else if (lowCount > 0 || items.length > 0) {
      summary = `整体风险较低，合同条款相对合理。建议仔细阅读所有条款后再签署。`;
    } else {
      summary = '未检测到明显风险，但建议仔细阅读合同全文。';
    }

    return {
      items,
      score,
      summary,
      meta: {
        highCount,
        mediumCount,
        lowCount,
        noteCount: items.filter(i => i.level === 'note').length,
        scanTime: new Date().toISOString()
      }
    };
  } catch (e) {
    console.error('scanContract error:', e);
    return { error: e.message, items: [], score: 100 };
  }
};

// DeepSeek API 调用
async function callDeepSeek(contractText) {
  const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
  if (!DEEPSEEK_API_KEY) return null;

  const prompt = `你是一名专业的租房合同审查律师。请分析以下租房合同文本，识别其中的风险条款。

分析要求：
1. 从以下 8 个维度审查：押金条款、违约金条款、维修责任、合同期限、转租条款、附加费用、合同解除条件、争议解决
2. 每个发现的风险按严重程度分级：high（高风险）、medium（中风险）、low（低风险）、note（注意条款）
3. 提供具体的条款摘录和风险评估说明

返回严格的 JSON 数组格式（不要包含 markdown 标记）：
[{"dimension":"维度名","level":"high/medium/low/note","description":"风险说明","excerpt":"原文摘录"}]

合同文本：
${contractText.slice(0, 8000)}`;

  const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 4000
    })
  });

  if (!response.ok) return null;
  const data = await response.json();
  const content = data.choices[0].message.content;
  // 清理可能的 markdown 标记
  const cleanContent = content.replace(/```json|```/g, '').trim();
  return JSON.parse(cleanContent);
}
