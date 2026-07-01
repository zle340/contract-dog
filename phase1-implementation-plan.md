---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: 716221731e1833c4dc593d5d3f0b0be7_5970989074ab11f1986d525400d9a7a1
    ReservedCode1: +0ysdfW3+wjl4Y083P1E6e8WSS5MF3K8r+eXgMwmjD0qmUlq0UgQAaaLKKTaX1MSuWF8hrGeB4ZlD9voLYJ6TN90O9LXgHqhMfs1pyqm42Ty3DSR3/ks7Ok53fZHteVdwmxOwOensR5FmTMnV4/m5gowviEQ5I1wO0O+ySzeiGZK8y9ZN46/1L9ZqO8=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: 716221731e1833c4dc593d5d3f0b0be7_5970989074ab11f1986d525400d9a7a1
    ReservedCode2: +0ysdfW3+wjl4Y083P1E6e8WSS5MF3K8r+eXgMwmjD0qmUlq0UgQAaaLKKTaX1MSuWF8hrGeB4ZlD9voLYJ6TN90O9LXgHqhMfs1pyqm42Ty3DSR3/ks7Ok53fZHteVdwmxOwOensR5FmTMnV4/m5gowviEQ5I1wO0O+ySzeiGZK8y9ZN46/1L9ZqO8=
---

# 合同狗 Phase 1 实施计划

## 目标
上线微信小程序核心闭环：用户授权登录 → 上传 PDF/Word 合同 → AI 扫描 → 查看风险报告。验证产品核心价值。

---

## 1. 项目初始化（预计 1 天）

### 1.1 微信小程序注册与配置
- 注册微信小程序账号（个人/企业，企业方可开通微信支付）
- 开通微信云开发，创建云环境
- 配置小程序 AppID、云环境 ID
- 配置服务器域名白名单（如需调用外部 AI API）

### 1.2 项目结构搭建
```
miniapp/
├── miniprogram/               # 小程序前端
│   ├── pages/
│   │   ├── auth/              # 授权登录页
│   │   ├── home/              # 首页
│   │   ├── upload/            # 合同上传页
│   │   ├── scanning/          # 扫描中页
│   │   ├── report/            # 报告页
│   │   ├── fail/              # 扫描失败页
│   │   └── legal/             # 法律库页
│   ├── components/            # 通用组件
│   │   ├── risk-card/         # 风险卡片（低/中/高/注意）
│   │   ├── score-ring/        # 评分环形图
│   │   ├── error-banner/      # 错误横幅
│   │   └── paywall/           # 付费墙（Phase 1 锁定态占位）
│   ├── utils/
│   │   ├── api.js             # 云函数调用封装
│   │   └── auth.js            # 登录状态管理
│   ├── app.js
│   ├── app.json
│   └── app.wxss
├── cloudfunctions/            # 云函数
│   ├── login/                 # 微信登录，获取 openid
│   ├── parseContract/         # 合同解析（PDF/Word → 纯文本）
│   ├── scanRisk/              # AI 风险扫描（调用大模型）
│   └── getReport/             # 获取已保存的报告摘要
└── project.config.json
```

### 1.3 设计变量与全局样式
- 将原型中的 CSS 变量（OKLCH 色彩体系）迁移到 `app.wxss`
- 提取通用组件样式
- 字体适配：PingFang SC → 系统默认

---

## 2. 授权登录模块（预计 0.5 天）

### 2.1 页面：auth
- 与原型一致：Logo + 产品名 + 授权说明 + 微信授权按钮 + 暂不授权入口
- 调用 `wx.login()` 获取 code → 云函数 `login` 换取 openid
- 不索要手机号
- 授权后存入全局状态，路由到首页

### 2.2 云函数：login
- 接收 code，调用微信 `code2Session` 接口
- 返回 openid
- 首次登录写入 `users` 集合

### 2.3 路由守卫
- 首页 `onLoad` 检查登录态，未授权跳转 auth 页
- "暂不授权"跳过登录，但付费时需补授权

---

## 3. 首页模块（预计 0.5 天）

### 3.1 页面：home
- 按原型还原：Logo、标题、功能卡片、法律库入口、历史记录（空状态）、信任数据
- CTA 按钮跳转 upload 页
- 法律库入口跳转 legal 页
- 历史记录：Phase 1 只展示空状态引导文案，不实现真实历史列表

### 3.2 法律库页面：legal
- 静态页面，展示法规列表
- 数据写死在前端，无需云函数

---

## 4. 合同上传模块（预计 1 天）

### 4.1 页面：upload
- 文件选择：`wx.chooseMessageFile`（微信聊天）+ 通用文件选择器
- 格式校验：仅允许 .pdf / .doc / .docx
- 大小校验：上限 10MB
- 异常状态处理（全部按原型实现）：
  - 加密文件检测（后端返回后提示）
  - 文件过大（前端校验拦截）
  - 格式不支持（前端校验拦截）
  - 上传失败横幅 + 重试

### 4.2 文件上传到云存储
- 调用 `wx.cloud.uploadFile` 上传到临时目录 `temp/`
- 上传后调用云函数 `parseContract`

### 4.3 云函数：parseContract
- 下载云存储文件到本地临时路径
- PDF 解析：pdfplumber（Python）或 pdf-parse（Node.js）
- Word 解析：python-docx（Python）或 mammoth（Node.js）
- 提取纯文本，返回给前端
- 检测加密文件：无法解析时返回特定错误码
- 检测内容过短（<100字）：返回特定错误码，由前端跳转到 fail 页
- **注意**：云函数运行环境可能不支持 Python，优先用 Node.js 方案（pdf-parse + mammoth）

---

## 5. AI 扫描模块（预计 2 天）

### 5.1 页面：scanning
- 按原型还原：扫描动画、逐条条款比对列表、进度条
- 调用云函数 `scanRisk`，传入合同纯文本
- 超时处理：前端 20s 超时 → 展示超时横幅 + 重试按钮
- 失败处理：后端返回错误 → 跳转 fail 页

### 5.2 云函数：scanRisk（核心）
- **输入**：合同纯文本
- **处理流程**：
  1. 构建 prompt（法律依据库 + 合同文本 + 输出格式指令）
  2. 调用大模型 API（DeepSeek / 其他）
  3. 解析模型返回的结构化 JSON
  4. 计算风险评分
  5. 计算 contract_hash（SHA256）
  6. 写入 `scan_records` 集合（仅元数据）
  7. 删除云存储中的原始文件
  8. 返回结构化结果给前端

### 5.3 Prompt 设计关键点
```
角色：你是一位精通中国租赁法律的合同审核专家。
知识库：[嵌入法律依据库 — 8大维度对应法条]
任务：分析以下租房合同，逐条识别风险。
输出格式：
{
  "total_score": 82,
  "risk_level": "低风险",
  "total_clauses": 12,
  "risks": [
    {
      "title": "押金条款",
      "level": "high",
      "explanation": "大白话解释...",
      "original_text": "原文摘录...",
      "legal_basis": "《商品房屋租赁管理办法》第X条",
      "suggestion": "建议修改为..." // Phase 1 生成但不展示，Phase 2 付费后展示
    }
  ]
}
约束：
- 仅基于提供的法律依据判定，不做法律依据之外的推断
- 不违法的条款但"对租客不利"标记为 level: "note"
- 加粗关键词，避免法律术语
```

### 5.4 错误处理
- 模型返回格式不符 → 重试 1 次，仍失败则降级为通用错误提示
- API 超时/不可用 → 返回超时错误码
- 非合同内容 → 返回识别失败错误码

---

## 6. 报告模块（预计 2 天）

### 6.1 页面：report
- 按原型还原全部 UI：
  - 评分环形图（SVG 动画）
  - 法律依据标签
  - 风险卡片列表（低/中/高/注意四种样式）
  - 原文展开/收起
  - 修改建议占位（锁定态，集成付费墙）
  - 付费墙组件（Phase 1 仅展示不实现支付）
  - 分享入口（Phase 1 仅占位）
  - 重新扫描入口
  - 免责声明

### 6.2 风险卡片组件：risk-card
- 四种 level 对应四种左边框颜色
- "注意条款"使用蓝色（--risk-note），标签显示"注意条款"
- 每条携带法律来源标签（如"民法典"）
- 原文默认折叠，点击展开/收起

### 6.3 评分算法
```
扣分合计 = 高风险数 × 15 + 中风险数 × 8 + 低风险数 × 3
总分 = max(0, 100 - 扣分合计)

等级：
  80-100 → 低风险（绿色）
  60-79  → 中风险（黄色）
  0-59   → 高风险（红色）

注意条款（note）：不扣分，不参与评分
```

### 6.4 付费墙组件：paywall
- Phase 1 展示锁定态：锁图标 + 标题 + 描述 + 按钮
- 按钮点击暂用 alert 提示"即将上线"，不做真实支付
- 样式完全按原型实现

---

## 7. 失败页（预计 0.5 天）

### 7.1 页面：fail
- 按原型实现：失败图标 + 标题 + 描述 + 重新选择按钮
- 支持传递失败原因参数，动态切换文案：
  - 内容过短：提示"文件内容过短或不属于租赁合同格式"
  - 非合同内容
  - 解析失败

---

## 8. 测试计划（预计 1 天）

### 8.1 功能测试
- 授权登录：首次授权 / 已授权 / 跳过授权
- 上传：PDF 正常 / Word 正常 / 加密 / 超 10MB / 非支持格式
- 扫描：正常流程 / 超时 / 非合同内容
- 报告：评分正确 / 四种风险卡片正确渲染 / 原文展开收起
- 路由：各页面跳转正确，返回不丢失状态

### 8.2 真机测试
- iOS / Android 微信客户端
- 不同屏幕尺寸适配
- 弱网 / 断网情况

---

## 9. 时间排期

| 模块 | 工期 |
|------|------|
| 项目初始化 | 1 天 |
| 授权登录 | 0.5 天 |
| 首页 + 法律库 | 0.5 天 |
| 合同上传 + 解析 | 1 天 |
| AI 扫描（核心） | 2 天 |
| 报告页 | 2 天 |
| 失败页 + 错误处理 | 0.5 天 |
| 测试 | 1 天 |
| **合计** | **8.5 天** |

---

## 10. 依赖与风险

| 依赖/风险 | 说明 | 应对 |
|-----------|------|------|
| 小程序账号 | 个人号不支持微信支付（影响 Phase 2） | Phase 1 不影响，可先个人号，Phase 2 前升级企业号 |
| 云函数 Python 环境 | 云函数默认 Node.js | 优先用 Node.js 方案（pdf-parse / mammoth） |
| 大模型 API 稳定性 | DeepSeek API 可能限流或波动 | 设置重试+超时，预留备用模型接入点 |
| 模型输出格式稳定性 | AI 可能不遵循 JSON schema | 加 schema 校验 + 1 次重试 + 降级兜底 |
| 法律准确度 | AI 可能误判 | prompt 内嵌法条约束，每条风险标注法律依据便于用户复核 |
*（内容由AI生成，仅供参考）*
