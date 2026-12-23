# 上架到 DSH 社区目录

这份是发布者操作说明，不进入 npm 包。

## 1. 建公开 GitHub 仓库

把本目录推送到公开仓库：`https://github.com/PatientBo/dsh-token-cost-badge`。`package.json` 里的 `repository`、`homepage`、`bugs` 已经填好。

仓库需要：

- 公开
- 加 topic：`dsh-plugin`
- 仓库创建满 1 天后提交（awesome-dsh-plugin 的 CI 会检查）
- 保留根目录的 `cordis.patch.yml`、`README.md`、`LICENSE`

## 2. 给 awesome-dsh-plugin 提 PR

1. fork `awesome-dsh-plugin/awesome-dsh-plugin`
2. 新建 `data/plugins/PatientBo__dsh-token-cost-badge.yml`，内容模板：

```yaml
url: https://github.com/PatientBo/dsh-token-cost-badge
name: PatientBo/dsh-token-cost-badge
category: usage
description:
  en: "Show a completed turn's token usage and estimated CNY cost beside the chat actions."
  zh: 在每条已完成回复的操作栏显示本轮的 tokens 和按 DeepSeek 公开价估算的人民币费用。
```

3. 提 PR，说明功能、验证方式和限制

说明：

- `dsh-m` 的精选清单 `registry.json` 不接受外部投稿；社区目录是第三方插件的收录入口
- 收录后，dsh-m、dsh-market 等读取该目录的市场会同步出现
- 维护者会逐条看代码和描述；描述要客观，别写营销词

## 3. 可选：发布 npm

确认包名 `dsh-token-cost-badge` 仍可用并登录 npm 后，在本目录执行：

```sh
npm publish --access public
```

发布 npm 不是社区收录的必要条件；npm 的好处是安装线路更稳、版本更新探测更及时。

## 4. 上架前自查

- `npm test` 通过
- `package.json` 的 `dsh.bundle.patch` 指向 `./cordis.patch.yml`
- 价格表日期、DeepSeek 官方来源和“估算而非账单”的免责声明都在 README 里
- 插件无网络请求、无遥测、无个人信息、无本机绝对路径
- 若 GitHub 仓库或目录改名，更新 `package.json`、README 和提交 YAML 里的地址
