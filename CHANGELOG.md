# 更新记录

> 本文件追溯「浪漫一点的事情」从一段启发到当前形态的完整演进。
>
> **写法**：顶部速查表按轮次列出脉络，下方逐轮展开细节（主题 / 做了什么 / 为什么 / 关键决策 / 涉及文件 / 验证）。
> **来源**：全部 7 轮依据项目工作日志（`.workbuddy/memory/2026-11-27.md`）、各轮 README 与现存文件重建核对，未编造。第 0 轮缘起引自 `/Users/sunfei/Documents/思考中/海狸月/海狸月的启发.md`。
> **范围**：只记录本项目发生的变化；可复用 skill 的封装作为其中一轮收录，安装包不随本文件分发。

## 速查表

| 轮次 | 日期 | 主题 | 一句话 | 关键产物 |
|---|---|---|---|---|
| 0 | 2026-11-27 | 缘起 | 海狸月观察中提炼出「浪漫是关系性的、是情感锚点」 | 启发原文 |
| 1 | 2026-11-27 | 核心内核 | 把任意日期翻译成有出处的浪漫叙事 | `engine/`、`data/` |
| 2 | 2026-11-27 | 信息流 + 知识库 | 8 条流采集规整，知识库定义每天 | `flows/`、`knowledge/` |
| 3 | 2026-11-27 | 三部分解耦 | 收集 / 定义 / 提醒各自独立、单向流动 | `notify/` |
| 4 | 2026-11-27 | 文档扩充 | 8 条流逐条详解，补齐参数说明 | `README.md` |
| 5 | 2026-11-27 | 三出口重构 | 一个内核三种出口：网页 / 订阅 / 自媒体 | `site/`、`content/` |
| 6 | 2026-11-27 | 封装 skill | 按标准打包为可复用能力 | `~/.workbuddy/skills/romance-day/` |
| 7 | 2026-11-27 | 定义物化 | 定义算一次落盘、命中零重算、按需重生成 | `definition-store.js` |
| 8 | 2026-11-27 | 日历主页 + 参数化 | 首页改月视图日历；用户开关决定哪些事算特并自动重算 | `params.js`、`site/`、`apply-params.mjs` |

---

## 第 0 轮 · 缘起（2026-11-27）

**主题**：从一次真实的海狸月观察中提炼产品判断。

**做了什么**：读 `海狸月的启发.md`，拆出三个比「每日提醒」更值钱的东西：

- 「奇观就在头顶，却没人抬头」——稀缺的不是天文数据，是被人温柔地拽回当下的那一下；
- 「我举起手机，大家才注意到」——浪漫会传染，一个人抬头能把一群人的注意力拉回天空；
- 「女儿出生那天，长庚转启明」——浪漫与人生重要时刻绑定，是情感锚点。

**关键决策**：不往「信息工具」走（红海），往「体验 / 关系 / 情感锚点」走（有护城河）。定义内核为「把任意日子翻译成有出处的浪漫叙事」。

---

## 第一轮 · 核心内核（2026-11-27）

**主题**：落地 `date → romance` 内核。

**做了什么**：

- `data/romance-events.json`：21 个天象 / 节气事件 + 2 个通用叙事模板，每条带出处、诗词、观测指南、分享文案。核实「长庚 / 启明」出处为《诗经·小雅·大东》与《史记·天官书》。
- `engine/romance-engine.js`：纯函数内核，无 DOM / 网络依赖，数据构造注入；含月相算法、跨天事件、普通日子 fallback、预告 / 邀约 / 档案 / 月历 / 搜索 / 数据源扩展。
- `app/`：五个视图（今日、邀约、人生时刻、月历、知识库），零依赖静态页面。
- `start.py`：一键启动，默认端口 8765。

**为什么**：用户明确不要做需求验证 / MVP，直接落地核心能力，再围绕它做外围延展。

**关键决策**：每条叙事必须带出处（provenance）——这是护城河，不可省；引擎数据注入式，将来可换 API / DB / LLM，业务代码不改。

**验证**：`engine/smoke-test.mjs` 19 项全过。

---

## 第二轮 · 信息流 + 知识库（2026-11-27）

**主题**：把「浪漫」工业化——每类浪漫一条采集—规整—入库管道，知识库负责定义每天。

**做了什么**：

- `flows/base.js`：统一协议 `RomanceRecord`（必填出处）+ `RomanceFlow` 基类（`collect → normalize → validate → run`）。
- 8 条流：天象、节气、物候、典籍（前四条 active）、潮汐、城市花讯、气象、个人时刻（后四条 seed / 按需）。
- `knowledge/knowledge-base.js`：汇聚所有流，`define(date)` 输出主定义 + 各层定义 + 同日其他 + 背景层 + 覆盖度；另有 stats / search / upcoming。
- 界面新增「每日定义」「信息流」两视图，今日视图改由知识库定义驱动。

**为什么**：用户要的不是多加几个数据源，而是每条浪漫都有独立的采集—规整管道，最终汇入知识库统一定义「今天浪漫在哪」。

**关键决策**：

- 没有出处的记录被 `validate()` 拒绝入库——硬约束。
- 个人流权重设为 10 但 `recurrence: annual`，不抢当天主定义。
- 版图取舍：先做天象 / 节气 / 物候 / 典籍；潮汐 / 城市 / 气象建好管道等数据源；节假日 / 黄历 / 气温只作背景层；梦境 / 气味 / 偶遇不做（无法结构化）。

**验证**：`knowledge/pipeline-test.mjs` 20 项全过（8 流 / 57 条记录入库）。

---

## 第三轮 · 三部分解耦（2026-11-27）

**主题**：把功能解耦为①信息收集 ②每天的浪漫定义 ③如何提醒用户。

**做了什么**：

- `notify/base.js`：`Reminder` 统一结构 + `TimingStrategy` / `ReminderChannel` 两个可替换接口。
- `notify/timing.js`：5 种时机（黎明前、日落时分、事件时刻、每日概览、自定义），从观测指南解析时刻，平静日子不触发特殊时机。
- `notify/channels.js`：5 个渠道（应用内、浏览器通知、分享卡、日历订阅 .ics、邮件预留）。
- `notify/reminder-engine.js`：排期、文案、静默时段、每日上限、去重、批量排期。
- 界面新增第 8 个视图「提醒」。

**为什么**：提醒此前散落在界面里，未成为独立能力；抽出来后三部分通过统一数据结构对接、各自可替换。

**关键决策**：提醒引擎只消费 `DailyDefinition`、不反向依赖知识库——测试用手写的假定义对象喂它仍能工作，证明解耦成立。

**修复**：静默时段判断写反（8:00 / 17:00 被误过滤）；黎明时机没读 `peakTime` 导致流星雨不触发。

**验证**：`notify/pipeline-test.mjs` 24 项全过；三套测试 19 / 20 / 24 全绿；README 更新到 266 行。

---

## 第四轮 · 文档扩充（2026-11-27）

**主题**：把 README 里过粗的「8 条流」写成逐条详解。

**做了什么**：

- 新增 8 条流总览表：回答的问题 / 层级 / 状态 / 记录数 / 时间规则。
- 每条流独立小节：是什么、做什么（字段映射逻辑）、来源与状态、覆盖范围、扩展或点亮方式。
- 新增「怎么读这些参数」：`active` vs `seed`、6 种 recurrence、layer 归属、weight 竞争规则。

**为什么**：用户反馈「8 条工作流，每条是什么、做什么」写得太简单。

**关键决策**：数字用真实数据跑过核对（天象 21 / 节气 9 / 物候 9 / 典籍 7 / 潮汐 3 / 城市 4 / 气象 4 / 个人按需，合计 57），不抄旧文档。

**验证**：README 从 266 行扩到 356 行，8 个小节齐全、无英文残留。

---

## 第五轮 · 三出口重构（2026-11-27）

**主题**：功能重新定义为三件事——①网页呈现今天 + 未来 3 个月 ②订阅（邮件 / 日历 / agent 定时）③自媒体每天讲「今天为什么是好日子」。

**做了什么**：

- `site/`：零依赖单页，今天的定义 + 出处 + 观测、未来 90 天时间轴（点选切换整页）、订阅三入口、自媒体文案一键复制。
- `content/daily-post.js`：文案生成——3 个标题候选、六段结构、金句取自 `shareLine`、标签、按 layer 给配图建议、平静日独立模板；`buildPostBatch()` 批量排期。
- `content/daily-brief.mjs`：agent 可执行脚本，输出纯文本简报，支持 `--date=YYYY-MM-DD`。
- `notify/subscriptions.js`：邮件（主题 + text + html）、日历（90 天完整 .ics）、agent 指令三种投递物，都只消费 `DailyDefinition`。

**为什么**：用户重新定义了产品形态。关键判断——这三件事不是三个功能，是同一个 `define(date)` 的三种出口。

**关键决策**：内核不动，只新增出口层；旧 `app/` 八视图降级为内部控制台，`site/` 成为主入口；`start.py` 改打开新页面。

**验证**：`content/pipeline-test.mjs` 9 项全过；四套测试 19 / 20 / 24 / 9 全绿；README 重写为三出口架构（365 行）。

**边界**：邮件只生成内容不发送；日历是静态 .ics 非自动订阅链接；agent 定时需用户自己配置，项目不常驻后台。

---

## 第六轮 · 封装 skill（2026-11-27）

**主题**：按官方标准把产品做成可复用能力。

**做了什么**：

- 用 skill-creator 的 `init_skill.py` 创建用户级 skill `~/.workbuddy/skills/romance-day/`。
- **自包含**：整套产品原样复制到 `assets/romance-app/`，不引用外部项目路径；脚本从 skill 自身 assets 加载。
- `scripts/`：共用加载器 `_loader.mjs` + 入口 `daily-brief.mjs` / `daily-post.mjs` / `subscribe.mjs` / `serve.mjs`。
- `references/`：`data-contract.md`（字段、层级、recurrence、8 流）、`workflows.md`（扩展步骤与边界）。
- `SKILL.md`：frontmatter 含 `name` / `description` / `agent_created`，任务型结构、精简并按需引用参考文档。

**为什么**：用户要求整成可复用的 skill，按标准做。

**关键决策**：给 skill 副本的 `buildAgentPrompt` 增加 `command` 选项，让生成的 agent 指令指向 skill 自身脚本的绝对路径。

**踩坑**：`package_skill.py` 的 quick_validate 用正则只读 `description:` 第一行，YAML 折叠符 `>` 被误判为尖括号——description 必须写成单行且不含 `<` `>`。

**验证**：官方打包校验通过，产出 `dist/romance-day.zip`（74K）；从 `/tmp` 和解压后的 zip 内运行脚本均成功；包内四套测试 19 / 20 / 24 / 9 全过；`serve.mjs` 四个资源均返回 200。

---

## 第七轮 · 定义物化（2026-11-27）

**主题**：把每天的浪漫定义按固定字段落盘成库，减少重复计算与 token 消耗，保留用户指定重新生成的能力。

**做了什么**：

- `knowledge/definition-store.js`：13 个固定字段 `SCHEMA_FIELDS` + 主记录裁剪到 16 字段；命中零重算、`regenerate` 强制覆盖、`sourceHash`（数据文件 SHA-256 前 12 位）自动失效、原子写（.tmp + rename）、`invalidate` / `stats` / `resolveRange`。
- `knowledge/store-loader.mjs` + `loadStoreWithRoot()`：统一加载器，skill 传 root 指向 assets；`--regenerate` / `--preloadDays`。
- `knowledge/definition-browser.js`：浏览器只读适配器，不碰 fs / crypto，页面从 `definitions.json` 注入。
- `content/build-definitions.mjs`（预生成 N 天）、`content/regenerate.mjs`（重算某天输出 JSON）。

**为什么**：`define(date)` 是确定性计算，但每次调用都重跑 8 条流、遍历 57 条记录、排序；定时提醒 / 自媒体排期 / 网页浏览反复重算，是重复消耗而无新信息。

**关键决策**：定义为物化视图——算一次落盘，日常只读；只有用户明确要求、数据变更、怀疑陈旧才重新生成。预生成 90 天后日常全部零重算。

**改造**：`daily-brief.mjs` / `subscribe.mjs` / `daily-post.mjs`（含 skill 版）全部走 store；`daily-post.js` 加 `options.definition` 注入；`site/app.js` 的 `getDefinition()` 优先读库、失败回退实时算，加「重新生成」按钮与状态条；`start.py` 和 skill `serve.mjs` 加 `POST /api/regenerate?date=` 端点。

**修复**：`coverage.streams` 是 Set 时 compact 未转数字；测试用 `toISOString()` 导致时区偏差一天，改本地 `keyOf`。

**验证**：五套测试全绿（19 / 20 / 24 / 9 / 8）；`ROMANCE_DEBUG=1` 确认默认 hit=1、regen=0，`--regenerate` 才 regen=1；服务端 API 与 skill 从 `/tmp` 全入口跑通；重打包 110K，解压 zip 内五套测试全过、定义库 90 天 schema v2。

---

## 第八轮 · 日历主页 + 参数化（2026-11-27）

**主题**：页面改为日历形态；特殊日比例太低，让用户自定义参数决定"哪些事算特"。

**做了什么**：

- `knowledge/params.js`：参数 schema——8 条信息流开关 + 3 种派生浪漫开关（月相节点 / 临近奇观 / 背景氛围）；纯函数，浏览器与 Node 通用；`hashParams()` 用纯 JS 哈希。
- `knowledge/knowledge-base.js`：`define(date, params)` 参数化。过滤启用流；月相节点（满/新/上弦/下弦）与临近奇观（±1 天前夜/余韵）生成带出处的虚拟记录；背景层可提升为主定义。
- `data/params.json`：默认参数（8 流全开、派生全关），与历史行为一致。
- 参数指纹 `paramsHash` 并入 `definition-store.js` / `definition-browser.js` 的失效判断；`store-loader.mjs` 读参数并传给 `defineFn`。
- `content/apply-params.mjs`：保存参数 + 全量重算 90 天；`start.py` 和 skill `serve.mjs` 加 `GET/POST /api/params`。
- `site/` 重写为两视图：月视图日历（默认今天、翻月、点亮格子显示短标题）+ 点格子整页进详情（含「返回日历」保持原月份）；删除旧的「未来 90 天」时间轴；加参数面板，改动自动重算。
- `knowledge/params-test.mjs` 14 项测试。

**为什么**：用户指出"特殊日比例低"（实测 90 天仅 8 天 = 9%），且日历形态需要每天有二元点亮状态。两个问题同一解法——把"特殊"从二元判定改为参数化命中，用户决定哪些来源算数。先做开关而非权重滑块：实测全年 53 个特殊日里 42 天只有 1 条记录（79%），不存在多事件竞争权重的场景。

**关键决策**：

- 二元点亮（命中/留白），不做色阶。
- 派生浪漫也带出处，遵守"没有出处不入库"硬约束。
- 参数变化通过 `paramsHash` 自动失效定义库，零重算收益不丢。
- 默认参数保持历史行为（8 天），避免改变既有出口输出。

**验证**：实测默认 8 天、+月相节点 29 天、+临近 19 天、两者都开 39 天、全关 0 天；浏览器静态检查（DOM 引用、语法、CSS 括号）通过；原项目与 skill 两侧服务端 API 均通；六套测试全绿（19/20/24/9/8/14）。

**修复**：`DefinitionStore.save()` 写回的是 `load()` 带进来的旧 `meta.paramsHash`，而不是本次运行的 `this.paramsHash`——导致参数变更后指纹写回旧值、下次误判陈旧反复重算。改为写 `this.paramsHash` / `this.sourceHash`，并补测试锁定。

---

## 第九轮 · 背景开关 + 参数抽屉（2026-11-27）

**主题**：背景氛围从「永远只提升第一条长庚转启明」改成 6 条独立开关；参数入口从日历页底部面板改成两个视图共用的顶部齿轮抽屉。

**做了什么**：

- `knowledge/params.js`：新增 `AMBIENT_OPTIONS`（classic:venus / classic:moon-poem / tide:moon-pull / city:night-market / weather:blue-hour / weather:rainbow），默认全亮；`ambientOptions` 纳入 `normalizeParams` / `canonicalParams` / `hashParams` / `describeParams`。原全局 `ambient` 布尔开关退出，旧参数缺该字段按全亮处理。
- `knowledge/knowledge-base.js`：`ambientFor(date, params)` 只取点亮且所属信息流启用的背景，顺序固定按 `AMBIENT_OPTIONS`；`define()` 在无其他命中时按日期序号对点亮列表取模轮换一条作为主定义，被提升项从余项剔除，全灭走 `_quietDefinition`。
- `data/params.json` / `data/definitions.json`：加 `ambientOptions` 默认字段；按新参数指纹全量重算 90 天。
- `site/`：日历与详情顶栏各加齿轮按钮；页底新增遮罩 + 右侧滑入抽屉，容纳 8 流 / 2 派生 / 6 背景三组开关、当前点亮数量提示、恢复默认、关闭按钮；齿轮 / 遮罩 / Esc 均可关闭，两个视图共用同一抽屉。
- 测试：`params-test.mjs` 补 6 项背景开关测试（轮换、余项过滤、单条固定、向后兼容、指纹变化、出处）；`knowledge` / `content` pipeline 测试的平静日断言显式关闭背景以保留原意。

**为什么**：原 `ambient.slice(0, 1)` 让 6 条背景只有第一条能被提升，其余 5 条永远不出现且用户无法调节；参数面板固定在日历页底部，详情页无法触达。

**关键决策**：

- 6 条背景各自独立开关，取代原全局 `ambient` 布尔；默认全亮，普通日子也会按日期轮换一条背景，日历随之点亮。
- 轮换用 `Date.UTC(...) / 86400000` 取模：同一天恒定、跨天轮换，不引入随机数。
- 背景同时遵守所属信息流开关，流关闭时其背景一起隐藏。
- 抽屉在 DOM 里只放一份，两个视图的齿轮共用，避免重复渲染与状态分叉。

**验证**：六套测试全绿（19 / 20 / 24 / 8 / 20 / 9）；`apply-params` 重算 90 天、新指纹写入 `definitions.json`；页面 DOM id 与 `app.js` 的 `$()` 引用零缺失；本地服务返回 200。

---

## 第十轮 · 消费端只读库 + 七十二候平日志（2026-11-27）

**主题**：前端彻底改成"查库、不重算"；修掉第九轮引入的"背景氛围把普通日子也点亮"的 bug；七十二候作为有出处的平日志进入每一天，但绝不点亮日历。

**做了什么**：

- `site/app.js`：删除 `flows/index.js` / `knowledge-base.js` 的 import，不再 `new KnowledgeBase` / `registerFlows` / `ingest`，页面不加载引擎；`getDefinition()` 只读 `state.store`，库里没有或已陈旧时返回明确的"该日期未生成"占位（不再静默实时算）；页脚与状态条改报库信息：物化天数 / 参数指纹 / 更新日期；「重新生成」与改参数仍走服务端重算，前端只重新拉库。
- `notify/subscriptions.js`：`buildCalendar()` 接受"取定义函数"作为源，`null` 跳过；网页端用只读 store 函数源，服务端仍可用 `kb`。
- `flows/pentads-72-data.js`（七十二候完整 72 条，出自《月令七十二候集解》）+ `flows/phenology.js`：转成 RomanceRecord，`role: 'ordinary'`、`recurrence: 'annual'`、2026 年日期；`flows/base.js` 的 `makeRecord()` 保留 `role` 与候名 `name`。
- `knowledge/knowledge-base.js`：新增 `ordinaryFor(date, params)`（按 annual 只比对月日，跨 2027 仍命中；只受 `params.pentads` 控制）；`define()` 改造——有特殊记录时 `isSpecial: true`、primary 为特殊事件、当天的候进 `ordinary`；无特殊记录时 `isSpecial: false`、`primary: null`、当天候进 `ordinary`、背景只进 `ambient`；都没有时走 `_quietDefinition`；每种定义都带 `ordinary` 字段。
- `knowledge/definition-store.js`：`SCHEMA_FIELDS` 加 `ordinary`，`compactDefinition()` 对候做同主记录的字段裁剪（出处、诗句保留，raw/weight 等中间态丢弃）。
- `knowledge/params.js`：`EXTRA_OPTIONS` 加七十二候开关，默认开；`normalizeParams` / `canonicalParams` / `hashParams` / `describeParams` 全覆盖；旧参数缺字段按开处理。`data/params.json` 加 `pentads: true`。
- `content/daily-post.js`、`daily-brief.mjs`、`notify/subscriptions.js`：平日志文案/简报/邮件/agent 指令保留候的出处与诗句，不会输出空内容。
- `content/build-definitions.mjs` / `apply-params.mjs`：`--days` 默认 90 → 365；定义库重新物化 365 天。
- 测试：`params-test` 改用"背景永不提升"的断言并补七十二候测试；`store-test` 锁 `ordinary` 落盘裁剪；`content/pipeline-test` 校验平日志文案带出处；六套测试全绿。

**为什么**：

第九轮让背景氛围在无命中时按日期轮换一条提升为主定义，结果默认参数下几乎每天都被点亮——日历失去意义。背景应当是"今天可以留意"的氛围，不是"今天为什么是好日子"的理由。同时，消费端反复加载引擎、在浏览器里重算定义，既浪费又容易与服务端参数漂移。

**关键决策**：

- 点亮只由 `isSpecial` 决定，`isSpecial` 只由真实事件 / 月相节点 / 临近奇观决定；背景氛围与七十二候一律不参与。
- 七十二候用独立 `role: 'ordinary'` 标记，在 `define()` 入口就从特殊候选里排除，而不是靠低权重——从结构上杜绝误点亮。
- 平日志"有内容但不点亮"：定义区显示候的 hook，叙事区显示候的 narrative + 出处 + 诗句，月相退为辅助信息。
- 浏览器零重算是硬约束：宁可显示"该日期未生成"，也不静默用浏览器里的引擎算出一条可能和库不一致的定义。

**修复**：`makeRecord()` 原本丢弃 `role` 与 `name` 字段，七十二候会被当成特殊候选且候名丢失；已在记录协议层保留。`buildCalendar()` 原本只接受 `kb`，网页去掉 kb 后会报错；已改为兼容定义函数源。

**体积控制**：`ordinary` 裁剪到 `id / shortTitle / hook / narrative / provenance / poetry / emotion / shareLine`；本轮收尾再把 `ambient` 从全量记录裁到 `id / hook / provenance`——365 天 × 6 条背景原本重复落盘同一批叙事，占约 1.94 MB，而消费方（自媒体文案）只用 `hook`，网页已不渲染背景详情，出处作为硬约束随 hook 保留。`definitions.json` 从 3,559,369 字节降到 **1,332,504 字节（约 1.27 MB）**。

**验证**：六套测试全绿（19 / 20 / 24 / 8 / 22 / 9）；最终参数锁定为 8 流全开、月相节点开、临近奇观关、七十二候与 6 条背景全开（指纹 `d4c5f5e2`）；365 天定义库重新物化，103 天点亮（28.2%，只来自真实事件与月相节点，背景贡献为 0）、72 天有候；`definitions.json` 1,332,504 字节，ambient 只含 3 个字段且出处零缺失。跨年命中已验证：库覆盖到 2027 年，冬至三候 2027-01-01「水泉动」、小寒一候 2027-01-05「雁北乡」均按 annual 正确命中并保留《月令七十二候集解》出处；特殊日（如 2027-01-01 下弦月）同时带 primary 与 ordinary。skill 镜像 flows / knowledge / data / site / content / notify 与源目录一致；页面与数据 HTTP 200；HTML id 与 `app.js` 的 `$()` 引用一致。

---

## 第十一轮 · 参数面板回到日历上方（2026-11-27）

**主题**：抽屉藏起来后不好用，改回日历上方的可展开面板，点击筛选时直接看到日历变化。

**做了什么**：

- `site/index.html`：顶部齿轮按钮改为「定义参数 ▾/▴」文字开关（带 `aria-expanded`）；参数面板从页底抽屉移到日历上方（`paramInline`），默认收起，展开后三组 chip 与状态提示内联呈现；详情页的齿轮改为「返回日历调参数」，点击后回日历并自动展开面板；删除页底抽屉及遮罩。
- `site/app.js`：`openParamDrawer/closeParamDrawer` 换成 `toggleParamPanel(force)`；参数变化防抖从 350ms 缩到 120ms；修复连续勾选时 `state.applying` 丢弃后续改动的竞态——改用 `paramApplying` + `paramPending`，重算结束后自动补算最新参数。
- `site/styles.css`：删除抽屉/遮罩/侧滑动画样式，改为内联面板样式（浅色卡片、展开淡入、chip 悬浮反馈），清理重复的旧样式块与媒体查询残留。

**为什么**：服务端的参数重算只要 0.1 秒，抽屉造成的"看不见日历"才是真瓶颈。把面板放回日历上方，勾选时日历就在眼前，配合 120ms 防抖和即时状态提示，调整与反馈在同一视野内完成。

**验证**：浏览器实测——展开面板后 8 条信息流/2 条派生/6 条背景开关齐全；取消勾选「天象」后参数指纹从 `d4c5f5e2` 变为 `e721315f`，状态条即时显示「99 天被点亮」，日历同步重绘，参数文件写入正确；随后恢复锁定参数并重新物化。HTML 38 个 id 与 JS 37 个 `$()` 引用零缺失，`node --check` 通过，四个资源 HTTP 200，skill 镜像已同步。

## 第十二轮 · 修正余韵文案与参数交互（2026-11-27）

**主题**：修掉"闭塞而成冬的余韵"这种看不懂的定义；删掉两个多余模块；修参数点击闪烁与悬停说明。

**做了什么**：

- `knowledge/knowledge-base.js`：新增 `_isNearable()`——只有真正"发生在一刻"的事件（流星雨、食、合相、初雪等）才生成前夜/余韵，状态型记录（七十二候、节气、花信）被挡掉；`_nearbyRecord()` 重写文案，补上缺失的句号，把"昨天是X。Y浪漫有时…"改成"昨夜是X。Y。浪漫有时…"。实测开启 nearby 时 12/1 不再出现"闭塞而成冬的余韵"，nearby 点亮从 22 天降到 6 天（只剩初雪、双子座流星雨等真事件）。
- `site/index.html`：删掉"今天可以发什么"整块；删掉顶部"定义库已物化 365 天 · 参数指纹…"说明条。
- `site/app.js`：删掉 `buildDailyPost` import、`renderPost()`、`updateStoreStatus()` 及所有引用；参数面板重写——`renderParams()` 只建一次 DOM，勾选走 `syncParamChips()` 只切 class 不重建，解决点击闪烁/点不上；事件委托改 `onchange` 属性绑定；状态区改为悬停说明（显示每个选项的 hint），不再输出那串统计文字；竞态处理简化为请求序号 `paramSeq`，避免 flag 卡死导致参数改不动。
- `site/styles.css`：删掉 post-card / store-status 废弃样式，清理重复的媒体查询块。

**修复**：浏览器实测发现点击开关后参数文件不更新——根因是重写时漏掉了 `readParamChips()` 函数，导致 `onParamChange` 抛 `ReferenceError`、POST 从未发出。已补回该函数。修复后实测：取消勾选「天象」→ 参数文件 `astronomy: false`、日历同步重算、状态区恢复提示语。

**验证**：浏览器实测悬停「天象」显示"月相、流星雨、日月食、行星合相"；点击开关后参数正确写入；页面不再出现定义库说明与文案模块。六套测试全绿（19/20/24/8/22/9），skill 镜像同步，锁定参数恢复并重新物化 365 天。

## 第十三轮 · 文案质量整改（2026-11-27）

**主题**：用户批评"七十二候介绍完全看不懂，其它也有很多无病呻吟感""今天没有奇观没必要标记"。全量重写文案。

**三条硬规则**：先讲清楚这个候是什么、今天发生了什么变化；古文考证移到 provenance 字段；删掉所有"你有没有过""人也是这样"式套路反问和强行升华。

**做了什么**：

- `flows/pentads-72-data.js`：72 候逐条重写 hook / narrative / shareLine，其它字段不动。样板：「东风解冻」从"东方属木，木是火之母…你大概也有过这样的经验"改成"立春第一候。河面的冰从边缘开始化开，风里刺骨的冷劲儿淡了。古人把这个变化记下来：东风一吹，冻了一冬的水就松了口。"套路句式（你有没有/吴澄引/鲍氏讲）从 35 处降到 0；narrative 从 113-147 字压到 73-110 字。
- `flows/classic.js`：长庚转启明去掉"只为在天亮时再和你见一面""有些告别只是换了个方向的重逢"；七夕去掉"中国人把异地恋讲成了宇宙尺度"；中秋精简。
- `flows/phenology.js` / `city.js` / `tide.js` / `weather.js` / `solar-term.js`：清掉抒情尾巴（"自然界的每一件事都在互相打招呼""这是一场持续了四十亿年的无声对话""你今天路过草地时…刚刚决定醒来"等）。
- `knowledge/knowledge-base.js`：删掉"今天没有奇观。"前缀（平日志直接用候的 hook 作定义）；`_quietDefinition` 重写为"今夜X，照亮 Y%"；主定义不再加"天上/地上有一件事值得你知道"前缀；删掉不再使用的 `LAYER_WORDS`。
- `engine/romance-engine.js`：安静日文案同样去掉"今天没有奇观"和"浪漫不一定发生在被标记的日子"。
- `content/daily-post.js`：quiet 文案标题与开头改为候本身，不加否定式前缀。
- 测试断言更新：`pipeline-test` 定义句断言改为"等于主定义 hook"，`params-test` 平静日叙事长度阈值下调以适配精简文案。

**验证**：六套测试全绿（19/20/24/8/22/9）；365 天库重新物化；套路句式 grep 零命中；抽样 7 条候文案符合样板语感；skill 镜像全同步。

## 第十四轮 · 订阅商业化闭环（2026-11-27）

**主题**：邮件 + agent 两个渠道落地，Freemium + 年付结构落位，收款交给付费 skill。

**关键决策**：邮件发信身份用 `270396358@qq.com`；年付只做占位，不接支付；云服务确认框被关掉，按本地实现继续，不伪造云端环境。

**做了什么**：

- `notify/local_store.py`（新）：本地订阅库。邮箱、套餐、渠道、投递整点、状态、退订凭证、投递日志全部落 `data/*.json`；退订 token 只在创建时返回，库内只存 hash + 本机 0600 凭证；写入走临时文件 + `os.replace` 原子替换。提供 `--mark` 子命令给投递脚本写日志。
- `start.py`：新增 `POST /api/subscriptions`、`POST /api/subscriptions/unsubscribe`、`GET /api/subscriptions/me`、`GET /api/subscriptions/stats`、`GET /api/subscriptions`。退订后的凭证查询返回 404。
- `site/index.html` / `site/app.js` / `site/styles.css`：详情页订阅区加订阅表单（邮箱、整点、邮件/agent 渠道）、年付占位按钮、订阅状态条、退订管理条；localStorage 保存凭证；邮件末尾退订链接打开后自动退订。
- `notify/send-mail.py`（新）：零依赖 SMTP 发信器，QQ 邮箱 `smtp.qq.com:465`，授权码从 `ROMANCE_SMTP_PASS` 或 `data/mail-config.json` 读取。没有授权码时写 `data/outbox/*.json` 并标记 `dryRun`，不假装发送成功。
- `notify/deliver.mjs`（新）：每日投递编排。读当天定义 + 活跃订阅，邮件渠道调用发信器，agent 渠道写 `data/agent-briefs/`，两条渠道都写投递日志。支持 `--slot=HH:MM` 按订阅者选择的整点过滤。
- 新增每小时定时任务「浪漫每日投递」，按当前整点调用投递脚本。
- `README.md`：新增「订阅闭环（本地实现）」章节，写明授权码配置、dry-run 语义、年付占位和当前边界。

**为什么**：订阅闭环缺的不是内容，是身份、状态、投递和退订四件事。云服务未启用时用本机文件承接这四件事，链路可真实跑通；收款按用户决定交给付费 skill，不在这里做假入口。

**验证**：订阅创建、状态查询、时段过滤、投递、退订全链路实测通过；投递脚本在无授权码下正确进入 dryRun，日志分别记录邮件与 agent 渠道；无订阅者时投递脚本正常返回空摘要；修复 `spawnSync` 超时单位误用（60ms → 60000ms）与退订后凭证仍返回 200 的问题。验收产生的测试订阅、邮件、简报和日志已清理。

## 第十五轮 · 奇观日历 · 商业化部署形态（2026-12-01）

**主题**：产品改名「奇观日历 / 预测和展示奇观」，页面顶部三个行动按钮（订阅邮箱、订阅 agent、赞赏），投递时间固定每天早上 7:00，开源到 GitHub。

**做了什么**：

- `site/index.html`：title/h1 改「奇观日历」，副标题改「预测和展示奇观」；顶部新增 `.action-bar` 三按钮与两个信息面板（`#agentPanel` 安装指令 + 点星、`#sponsorPanel` 双收款码）；订阅表单投递时间改静态「每天早上 7:00」，去掉时间输入框；agent 卡片文案改「每天早 7 点」。
- `site/app.js`：新增 `AGENT_INSTALL_LINE` 安装话术（指向 GitHub 仓库）、`renderActions()`、`toggleInfoPanel()`（只开一个、Esc 与点外部关闭）、`focusEmailSubscribe()`；订阅提交时间固定 `07:00`；按钮文案统一「订阅到邮箱」。
- `site/styles.css`：新增 `.action-bar/.action-btn/.info-panel/.install-line/.qr-grid/.qr-card/.field-static`，600px 以下行动栏单列。
- `site/assets/`：复制微信、支付宝收款码（ASCII 文件名），只在本机网页展示，不进公开仓库。
- `notify/subscriptions.js`：日历 PRODID/CALNAME/CALDESC、事件 SUMMARY 改奇观；邮件主题特殊日用「今天的奇观」、平静日用「今天的天空」，绝不使用「没有奇观」否定式；落款改奇观日历 + 07:00；agent 播报员改名奇观日历、默认 07:00。
- `notify/local_store.py`：订阅时间强制 `07:00`，忽略客户端传值，消除"选了别的时间但任务只在 7 点跑"的矛盾。
- `notify/deliver.mjs`：时间默认值 `08:00` → `07:00`。
- `content/pipeline-test.mjs`：新增平静日邮件主题断言与「无没有奇观」断言，agent 时间断言改 07:00，测试 9 → 10 项。
- `README.md` / `CHANGELOG.md`：产品名、投递时间、三按钮与开源安装说明更新；params-test 项数 14 → 22。
- `.gitignore`（新）：排除 `data/mail-config.json`、订阅/投递/发件箱/简报、`site/assets/`、`.workbuddy/`、缓存。
- GitHub：新建公开仓库 `hisunfei/romance-wonder-calendar` 并推送源码 + 物化定义库 + skill 包。
- 定时任务「浪漫每日投递」改名「奇观日历 · 每日 7 点投递」，触发改为 `FREQ=DAILY;BYHOUR=7;BYMINUTE=0`。
- `data/mail-config.json`（本机，0600）：写入 QQ 邮箱 SMTP 授权码，不进 git/zip/日志/回复。

**为什么**：从"能跑的闭环"推进到"可交付的产品形态"——品牌、行动入口、固定投递节奏、可分享的安装路径与开源背书一次补齐。收款码与授权码按用户要求分别处理：收款码公开到网页，授权码只留本机。

**关键决策**：投递时间固定 7:00 不做用户配置；收款码不进公开仓库（只在本机网页展示）；授权码只写本机 0600 文件，绝不入库/入包/回显；年付仍由付费 skill 承接。

**验证**：`content/pipeline-test.mjs` 10/10 通过；真实 SMTP 发信测试返回 `dryRun:false`（授权码有效，邮件已发出）；定时任务 nextRunAt 落在 07:00；推送前复核 git 索引无敏感文件。

## 第十六轮 · 三按钮就地展开 + 缓存根因修复（2026-12-01）

**主题**：修复「三个功能点了没反应、只有粗糙按钮」，把三个按钮改成就地展开的完整功能卡片。

**根因**：浏览器缓存了旧版 `app.js`——HTML 是新版（有按钮），脚本却被 `SimpleHTTPRequestHandler` 的启发式缓存留成旧版（无事件绑定），所以点了没反应。实测强制加 `?v=` 刷新后按钮正常、控制台无错。

**做了什么**：
- `start.py`：`QuietHandler` override `end_headers()`，统一发 `Cache-Control: no-store`，覆盖全部静态资源与 API；skill 镜像 `serve.mjs` 的 `writeHead` 同步加该头。改完前端普通刷新即生效。
- `site/index.html`：新增 `#emailPanel`，把详情页 `#subForm` / `#subManage` 整块搬入（id 全保留，订阅逻辑零改动），附 `.ics` 下载；`#agentPanel` 补三步安装步骤；`#sponsorPanel` 收款码加 `onerror` 降级（skill 包不含收款码）；**删除**详情页整个旧订阅区（两套邮箱表单 / 两套 agent 指令是混乱源）。
- `site/app.js`：新增 `INFO_PANELS` / `PANEL_TRIGGERS`，`toggleInfoPanel()` 纳入三面板互斥；`focusEmailSubscribe()` 改为 `openEmailPanel()` 就地展开不切视图（消除滚动竞争）；删 `renderSubscribe()` 与闲置 import；退订链接分支改为就地展开邮箱卡；agent 按钮不再自动复制（反馈原本打在面板内另一按钮上），只留卡内按钮点谁谁变。
- `site/styles.css`：`.info-panel` 加紫色顶边、淡阴影与展开动画，`.action-btn[aria-expanded="true"]` 选中高亮，新增 `.install-steps` / `.panel-extra`，移动端面板 padding 收窄。

**为什么**：功能在后端是通的，缺的是"能被看到、能被感知"——缓存让脚本失效，薄交互让按钮像摆设。先修缓存根因，再把每个按钮做成真正可用的卡片，删掉重复入口。

**关键决策**：缓存用 `no-store` 而非 URL 版本号（一处覆盖全部资源、今后改前端不用 bump）；邮箱卡直接复用现有表单 id，订阅四函数零改动；详情页旧订阅区整体删除，仅保留 `.ics` 下载到邮箱卡。

**验证**：六套测试全绿（19/20/24/10/8/22）；浏览器实测（普通刷新不加 query）三按钮均正常响应——邮箱卡展开+输入框聚焦+提交+状态回显+刷新保持+退订、agent 卡三步+复制反馈落在被点按钮、赞赏卡双收款码加载、三卡互斥与 Esc 关闭、详情页无旧订阅区、控制台无错；`curl -I` 确认 `Cache-Control: no-store`。

## 待续

下一轮的变化追加在本文件末尾，格式沿用「轮次标题 + 主题 / 做了什么 / 为什么 / 关键决策 / 修复 / 验证」。
