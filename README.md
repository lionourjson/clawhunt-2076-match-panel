# 匹配推荐面板

React、TypeScript、TDesign、Vite、MSW 与 Vitest 实现工作台路由 `/match/sd/:id/candidates`。数据全部为明确虚构的演示资料；没有客户名称、真实个人/企业资料或外部数据服务。

## 覆盖范围

| 要求 | 实现 | 验证 |
| --- | --- | --- |
| 需求摘要与「AI 建议 · 需人工确认」 | `src/pages/CandidatesPage.tsx` | 页面测试与 `candidate-list.png` |
| 得分排序、分档、因子得分条、惩罚说明 | `src/pages/CandidatesPage.tsx` | 页面测试与候选列表截图 |
| 最多四条可展开理由与字段、值、来源、更新时间 | `src/pages/CandidatesPage.tsx` | 展开证据测试与 `evidence-expanded.png` |
| 采纳并跟进、不合适、稍后 | `src/pages/CandidatesPage.tsx` | MSW POST `/api/matches/:id/actions`；采纳移除测试 |
| 不合适必须选原因；「其他」须补充说明 | `src/pages/CandidatesPage.tsx` | `canSubmitRejection` 与必填测试 |
| 分档筛选、空态和重跑进度 | `src/pages/CandidatesPage.tsx` | 筛选测试；空态及重新匹配按钮；状态 `?state=rerunning` |
| MSW mock 与四态截图 | `src/mocks/handlers.ts`、`scripts/shots.mjs` | `npm run shots` |

## 本地运行

需要 Node.js 20+、npm 和 Chrome 或 Edge（截图使用已安装的浏览器，不下载浏览器）。

```bash
npm ci
npm test
npm run build
npm run shots
npm run dev
```

打开 `/match/sd/SD-2048/candidates`。截图脚本输出四个文件到 `docs/screenshots/`。截图脚本会先等待对应状态元素；展开证据截图还等待字段名、来源与更新时间出现。

Mock GET `/api/matches/:id/candidates` 支持正常、空、错误和慢响应；POST `/api/matches/:id/actions` 校验操作类型及不合适原因。通过 `?mock=empty` 显示空态、`?mock=slow` 显示加载过程，`?state=evidence` 展开证据，`?state=reject` 打开原因弹窗，`?state=rerunning` 展示重跑进度。

## 对接说明

匹配算法、后端推荐服务和采纳后的商机写库流程不在本工单范围。真实集成时，将 `src/mocks/browser.ts` 的 MSW 启动替换为受信任的同域 API 客户端，并保持需求 ID、候选 ID、动作及校验错误响应约定。API 基址 `VITE_API_BASE_URL` 和慢响应演示时长 `VITE_MOCK_SLOW_DELAY_MS` 均从环境变量读取，默认 API 基址为 `/api`。没有数据库连接串、密码或生产凭据。

所有候选档案、需求摘要、字段取值与证据均为虚构测试数据。前端不包含金额写库逻辑。
