# dsh-token-cost-badge

源码仓库：<https://github.com/PatientBo/dsh-token-cost-badge>

一个给 DeepSeek Harness（DSH）使用的轻量界面插件：在每条**已完成的助手回复**底部操作栏显示本轮消耗的 tokens 和估算人民币费用。

`12,345 tokens · ≈ ¥0.03`

鼠标悬停在标签上可以查看计价模型、高峰/空闲时段、输入、缓存命中/写入、输出和推理 token 明细。

## 功能

- 在回复操作栏（复制、赞、踩等图标的同一排）增加一个圆角信息标签
- 显示本轮总 tokens；金额使用 DeepSeek 官方公开 API 价目表估算，单位为人民币
- 自动判断高峰/空闲时段
- 无用量记录（旧版本、中断或加载不完整）时不显示
- 未识别的模型只显示 tokens，不猜测金额
- 全本地计算：不联网、不上传数据、不写入会话日志
- 支持中文和英文界面；使用 DSH 主题色，适配浅色/深色主题

## 兼容性

- 在 DSH **0.3.0-rc.4** Desktop（Windows 11，Web 客户端）上开发并验证
- 依赖 DSH 的 Chat 客户端插槽 `conversation.chat.assistant-actions`
- 需要带 Chat 界面的 Web/Desktop 客户端；不适用于只有终端的场景

## 安装

上架到社区目录后可以直接在 dsh-m 中搜索 **dsh-token-cost-badge** 或“Token 与估算费用”安装。

从 GitHub 安装时，把仓库地址 `https://github.com/PatientBo/dsh-token-cost-badge` 或本地目录交给 DSH 的插件管理入口（Plugins → Add plugin）即可。本插件没有构建步骤，也没有运行时 npm 依赖。

## 计价口径

按 DeepSeek 官方公开价（人民币 / 百万 tokens，**2026-12-22** 查询）：

| 模型 | 时段 | 缓存命中输入 | 缓存未命中输入 | 输出 |
|---|---|---:|---:|---:|
| deepseek-flash | 高峰 | 0.04 元 | 2 元 | 8 元 |
| deepseek-flash | 空闲 | 0.02 元 | 1 元 | 4 元 |
| deepseek-v4-pro | 高峰 | 0.30 元 | 9 元 | 27 元 |
| deepseek-v4-pro | 空闲 | 0.15 元 | 4.5 元 | 13.5 元 |

来源：<https://api-docs.deepseek.com/zh-cn/quick_start/pricing/>

计算方式：

```text
估算费用 =（缓存未命中输入 + 缓存写入输入）× 未命中单价
         + 缓存命中输入 × 命中单价
         + 输出 tokens × 输出单价
```

- 高峰时段：北京时间周一至周五 9:00–12:00、14:00–18:00；其余为空闲
- 用该轮结束时间判断峰谷，边界时刻可能有少量误差
- 输出已经包含推理 token，不重复计费

## 注意（请先读）

- 这是**估算**，不是实际账单。免费额度、赠送余额、折扣、账号套餐和计费细则可能让实际扣费不同，以账户账单为准。
- 仅计算模型 token；**不包含**搜索、文件解析、OCR、语音等其他费用。
- 没有内置中国法定节假日日历：法定节假日按工作日处理，金额可能偏高。
- 这是**整轮**的用量（包含这一轮的所有步骤和工具调用），不是单条消息或单次工具调用的用量。
- 内置价目表针对 DeepSeek 模型；其他提供商或其他模型可能只显示 tokens。当前版本没有设置界面，DeepSeek 调价或新增模型时需要更新包内 `PRICES` 并发版。
- 会话没有记录模型归属时按 `deepseek-flash` 估算，可能不适用于第三方路由。
- 如果 DSH 系统的“性能和用量详情”设为“详细”，系统会另外显示一个本轮用量入口；本插件仍会显示自己的 tokens + 估算金额标签。

## 开发与测试

需要 Node.js ≥ 22.19。没有安装依赖，也不用构建：

```sh
npm test
```

目录结构：

```text
package.json        插件清单与导出
cordis.patch.yml    Bundle 插入的 Host 行
index.js            Host 空入口（渲染在 client.js）
client.js           客户端插槽、用量读取、计价与显示
locale/             插件管理页的中文 / 英文名称与描述
icon.svg            插件图标
test/               Node 内置测试
PUBLISHING.md       面向发布者的上架步骤（不进 npm 包）
```

## 隐私

插件只读取当前页面已经加载的会话用量快照，所有计算在本地完成，不发送任何网络请求，也不收集遥测数据。

## License

[MIT](LICENSE)
