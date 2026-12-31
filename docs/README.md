# FashMaker 商品内容创作原型文档

本目录记录最新原型的页面字段、任务状态、历史、资产归档与开发交付。表格中的 Demo 链接指向 GitHub Pages 在线演示；文档链接仍指向 GitHub 仓库内的 Markdown。最近更新：2026-12-04。

当前 HTML 为静态交互演示，使用本机浏览器存储，不调用真实 AI 服务。开发文档中的正式服务目标不代表已上线。

| 功能 | 最新开发 / 流程文档 | 在线 Demo |
| --- | --- | --- |
| 商品详情长图 | [detail-page-flow.md](detail-page-flow.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/index.html) |
| 商品套图 | [product-suite-flow.md](product-suite-flow.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/product-suite.html) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/product-suite.html) |
| 图片复刻 | [操作流程](image-remix-flow.md) · [字段契约](developer-field-contract.md#图片复刻) · [后台提示词](image-remix-prompt.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/image-remix.html) · [查看源码](../image-remix.html) |
| AI 换装 / 改姿势 / 多模特 / 多商品 | [ai-tryon-flow.md](ai-tryon-flow.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/ai-tryon.html) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/ai-tryon.html) |
| 穿搭分离 | [outfit-separation-flow.md](outfit-separation-flow.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/outfit-separation.html) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/outfit-separation.html) |
| 图文笔记 Agent | [graphic-notes-flow.md](graphic-notes-flow.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/graphic-notes.html) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/graphic-notes.html) |
| 选品助手 Agent | [快捷条件、研究工作台与经营交接](sourcing-workbench-flow.md) · [场景标签、自动调用与验收](sourcing-assistant-flow.md) · [字段契约](developer-field-contract.md#选品助手-agent) · [后台提示词](sourcing-assistant-prompt.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/sourcing-assistant.html) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/sourcing-assistant.html) |
| 数字人口播 | [digital-human-flow.md](digital-human-flow.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/digital-human.html) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/digital-human.html) |
| 商品生视频 | [product-video-flow.md](product-video-flow.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/product-video.html) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/product-video.html) |
| 爆款复刻 · 结构复刻 / 完全复刻 | [双模式流程](viral-remix-flow.md) · [完全复刻字段](developer-field-contract.md#完全复刻) · [后台提示词](viral-remix-prompt.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/viral-remix.html) · [直接体验完全复刻](https://aa312557272-bot.github.io/fashmaker-prototype/viral-remix.html?mode=full) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/viral-remix.html) |
| 批量生图 | [batch-flow.md](batch-flow.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/batch.html) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/batch.html) |
| 店铺管理 · 小红书导入与回写演示 | [shop-management-flow.md](shop-management-flow.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/shop-management.html) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/shop-management.html) |
| 资产库与商品库 | [asset-library-flow.md](asset-library-flow.md) | [打开 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/asset-library.html) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/asset-library.html) |
| 商品详情 · 从商品库进入 | [product-detail-flow.md](product-detail-flow.md) | [打开商品库 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/asset-library.html?tab=products) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/product-detail.html) |
| 总后台 · Agent 管理 | [Agent 配置与分场景执行](admin-agent-flow.md#agent-配置) · [配置 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/total-admin.html#agent-config) · [参考附件](admin-agent-flow.md#skill-参考附件) · [ZIP 导入](admin-agent-flow.md#导入-skill-压缩包) · [示例包](../skill-import-example.zip) · [Skill 分类搜索、编辑与可见性](admin-agent-flow.md#skill-分类与可见性) · [Skill 启停、工具箱计费与追加确认、调用统计](admin-agent-flow.md) · [公共能力与读取限制](admin-agent-flow.md#公共能力与读取限制) · [工具箱重复引用、变量与编写示例](skill-competitor-example.md) · [字段契约](developer-field-contract.md#总后台-agent-管理) · [通用 Skill 预填正文](sourcing-assistant-prompt.md#新增-skill-的通用正文) · [全局提示词](agent-global-prompt.md) · [默认选品助手](sourcing-assistant-prompt.md#默认选品助手) | [Demo](https://aa312557272-bot.github.io/fashmaker-prototype/total-admin.html#agent-skills) · [查看源码](../total-admin.html) · [Skill 分类管理](https://aa312557272-bot.github.io/fashmaker-prototype/total-admin.html#agent-categories) · [Agent 模型管理](https://aa312557272-bot.github.io/fashmaker-prototype/total-admin.html#agent-models) · [公共与专业工具箱](https://aa312557272-bot.github.io/fashmaker-prototype/total-admin.html#agent-tools) · [调用日志](https://aa312557272-bot.github.io/fashmaker-prototype/total-admin.html#agent-logs) |
| 总后台 · 用户积分 | [total-admin-flow.md](total-admin-flow.md)、[用户积分与注册配置流程](admin-points-flow.md) · [用户列表字段](developer-field-contract.md#总后台用户积分) | [总后台总览](https://aa312557272-bot.github.io/fashmaker-prototype/total-admin.html) · [用户积分](https://aa312557272-bot.github.io/fashmaker-prototype/admin-points.html) |
| 账户中心 · 积分 / 订单 / 多团队成员 | [account-center-flow.md](account-center-flow.md) | [打开账户中心 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/account-center.html?tab=credits) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/account-center.html) |
| 代理推广、积分与现金结算 | [产品需求](promotion-prd.md) · [原型流程](promotion-flow.md) | [账户中心 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/account-center.html?tab=promotion) · [总后台配置 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/total-admin.html#promotion-settings) |
| 自定义图片 / 视频 / 文案模型 | [custom-models-development.md](custom-models-development.md) | [打开模型管理 Demo](https://aa312557272-bot.github.io/fashmaker-prototype/model-management.html) · [查看源码](https://github.com/aa312557272-bot/fashmaker-prototype/blob/main/model-management.html) |

自定义模型的[配置流程](custom-models-flow.md)、[完整字段与接口规格](custom-models-development.md)及[JSON Schema](contracts/custom-model-config.schema.json)为同一交付，完整规格包含 30 条验收用例。图片、视频、文案分别可设平台或某个自配模型为默认；有选择框使用本次选择，无选择框采用该类型默认。

[开发字段字典与结果归档规则](developer-field-contract.md)是全功能字段枚举、默认值、条件显示与商品结果关联的统一入口。自定义模型正式服务以完整规格为准；本机测试 Key、格式检查和演示选择不等于真实模型接入。

## 价格体系与个人菜单独立交付（2026-11-13）

| 独立文档 | 交付范围 |
| --- | --- |
| [价格体系与套餐权益](pricing-system.md) | 月付/年付/积分包三Tab、会员价格、赠送积分与积分包 |
| [个人菜单与账户中心](personal-menu-flow.md) | 菜单入口、多团队切换、积分/订单/成员、派送积分及记录 |

[旧混合文档](account-membership-flow.md)仅保留兼容导航，不再作为重复口径来源。[账户中心实现说明](account-center-flow.md)及[字段契约](developer-field-contract.md)继续保留精确数据定义。

## 共同交互原则

1. 工作台桌面端使用统一 216px 侧栏，窄屏使用同源折叠功能导航。总后台从工作台品牌区的「总后台」入口进入，用户积分为总后台子模块；前后台积分演示采用各自的本地数据。批量生图从详情长图或商品套图进入，商品详情从商品库进入。
2. 模型选择统一位于设置末尾、生成操作之前。保存的图片/视频配置全部加入对应类型功能下拉，文案默认用于没有选择框的写作与分析入口；当前原型只按类型演示，正式服务还需能力校验和服务端鉴权。
3. 当前任务占据右侧工作区；历史通过「历史」抽屉查看。新建清空本次输入与商品关联；历史再次生成复制为新任务，不覆盖旧记录。
4. 历史保存完整输入、素材、生成内容与结果。图文笔记例外：仅保存结果版本、必要模型元信息、关联和发布状态，不保存对话或输入快照。
5. 已引用商品的结果通过稳定 productId 同时进入资产库「AI生成」和该商品详情；纯上传只进入「AI生成」。
6. 详情长图输出一张完整长图；商品套图逐张输出；穿搭分离输出一张完整平铺合集图。批量至少三个商品任务，二次确认后直接生图。
7. 页面使用预设文字、图片或本地素材演示；不宣称真实模型调用、云端持久化或真实发布。穿搭分离可以下载完整 PNG 示例，图文笔记可以下载结果 JSON。

## 数据归属与存储

| 数据 | 展示位置 | 当前演示存储 |
| --- | --- | --- |
| 当前输入与未提交草稿 | 各创作设置区 | 页面内状态 |
| 单品任务、图文笔记结果 | 对应功能历史抽屉 | 本机 IndexedDB，部分功能本地存储回退 |
| 批次与子任务 | 批量生图历史 | 本机 localStorage |
| 选品对话、参考图与货源分析 | 选品助手历史对话 | 本机 IndexedDB |
| 生成图片 / 视频演示项 | 资产库「AI生成」与关联商品详情 | 本机 localStorage |
| 商品信息与关联素材 | 资产库「商品」 | 本机 localStorage |
| 账户空间 / 积分流水 / 订单 / 成员与邀请 | 账户中心与头像菜单 | 本机 localStorage `fashmaker-account-center-v1`，仅演示 |
| 自定义模型元数据 / 测试 Key | 模型配置 | localStorage / 当前标签页 sessionStorage；仅测试，不用于生产密钥 |

正式服务需要后端任务、对象存储、密钥加密和空间权限，完整接入规范见自定义模型开发文档。

## 后台提示词与专项交付

- [数字人口播提示词 v1.2](digital-human-prompt.md)：商品文字、口播三方案、人物与内容包装；[完整历史与原文件](digital-human-flow.md#8-完整历史详情与原文件本次修订)。
- [穿搭分离提示词](outfit-separation-prompt.md)：可复制提示词、输入输出、版本与效果验收。
- [图文笔记提示词 v1.0](graphic-notes-prompt.md)：文字与配图要求；历史仅保存结果的规则见[流程](graphic-notes-flow.md)。
- [自定义模型 JSON Schema](contracts/custom-model-config.schema.json)：类型与字段校验；跨字段、安全、能力及租户规则仍由服务端校验。

基于用户素材和后台预设提示词的图片/视频功能，规则变更须同步对应 `*-prompt.md`。自定义模型接入沿用业务提示词，不单独改变生成内容规则。

## 店铺发布接入研究（2026-11-11）

[微信小店整套文档阅读与 FashMaker 接入结论](wechat-shop-integration-research.md)及[逐页阅读索引](wechat-shop-docs-index.json)记录官方能力、服务商准入、素材处理、动态类目规则、草稿与线上版本、发布状态及未核实边界。本次为研究交付，未接入真实发布，未改变现有生成规则。

[小红书店铺全目录阅读与 FashMaker 接入研究](xiaohongshu-integration-research.md)及[逐页来源索引](xiaohongshu-docs-index.json)：对照旧大学文档、用户提供的Apifox目录和当前电商开放平台，记录新版接口、授权类目、素材、SKU状态及版本差异。仅研究交付，无真实发布。

### 小红书单平台上架开发规格

[小红书店铺发布接入：流程、字段与开发规格](xiaohongshu-publishing-development.md)独立说明服务商准入、商家授权、多店铺、官方接口、字段映射、发布/更新流程、五张流程图及32条验收。属于待开发方案，当前HTML无真实发布能力。

小红书规格已更新至 **v1.1**：新增授权店铺选品/全店导入、来源素材及SKU映射、刷新冲突和原商品回写，第9节给出同步全流程。仍为待开发方案，无真实同步。

## 店铺管理 Demo 已接入（2026-11-11）

[当前交互流程](shop-management-flow.md)覆盖模拟连接、选品/全店导入、来源筛选、标题描述差异、图片新品发布/原商品回写与记录；[正式开发规格](xiaohongshu-publishing-development.md)仍描述待接入的真实服务目标。当前以本机示例链接和单规格模拟，不调用小红书接口、不下载真实商品原文件。全站管理区域新增店铺管理，窄屏通过统一功能导航进入。

## 商品详情独立页（2026-11-11）
商品库点击直接进入 [product-detail.html](https://aa312557272-bot.github.io/fashmaker-prototype/product-detail.html)（需携带 product ID，通常从商品库进入）；新增商品资料、SKU、履约、发布按钮及状态历史。交互与实现边界见 [product-detail-flow.md](product-detail-flow.md)，统一字段见字段字典末节。平台类目及物流仍为本地示例配置。

商品列表已补充发布状态列、卡片状态、发布/更新/重发操作及发布状态筛选，详见 [资产库流程](asset-library-flow.md)。所有状态均为本地模拟记录。


## 模型管理页面（2026-11-12）

[模型管理原型](https://aa312557272-bot.github.io/fashmaker-prototype/model-management.html)已补齐图片/视频/文案页签、平台/自定义列表、搜索及筛选、详情、默认模型、启停、添加/编辑/删除、检查及试生成流程。[交互与本地字段](model-management-flow.md)、[试生成提示词与边界](model-management-prompt.md)和[正式开发规格](custom-models-development.md)分别说明已实现演示与待接入服务。文案已支持自配模型和独立默认设置。

## 模型厂商管理（2026-11-24）

模型管理新增「厂商管理」视图，可创建和编辑厂商共享协议、接口地址及会话Key，并对厂商整体启停。模型关联所属厂商；修改共享参数同步影响其下全部模型，停用厂商使子模型不可用，重新启用恢复模型自身启停状态。旧版模型自动迁移到兼容厂商。详见[模型管理流程](model-management-flow.md#厂商统一管理2026-11-24)和[字段契约](developer-field-contract.md#模型厂商管理扩展2026-11-24)。 页面现采用账户中心式左侧「厂商管理 / 模型管理」导航，厂商为模型父级；可按厂商名称搜索，并以列表查看状态、模型数量和接口信息。详见[左侧层级导航修订](model-management-flow.md#左侧层级导航修订2026-11-24)及[厂商搜索与列表](model-management-flow.md#厂商名称搜索与列表展示2026-11-24)。

## 个人菜单与会员充值（2026-11-12）

全站头像展开个人菜单，充值打开三版本会员弹窗，新增「自定义模型版」：免费、创作功能开放、不含团队管理、不赠送积分，点击「去配置模型」进入现有模型管理页。[交互与验收](account-membership-flow.md)说明套餐示例、窄屏、键盘和静态演示边界。

## 模型默认选择 v1.1（2026-11-12）

模型管理顶部三类默认卡片可选平台或某个已启用自配模型，生成选择框保留全部同类型配置；无选择框的文案、分析、脚本、AI 参考图自动取对应默认。启停、删除与已有草稿规则见[模型管理流程](model-management-flow.md)和[字段契约](developer-field-contract.md)。[本地三类模型与默认路由 Schema](contracts/local-model-routing.schema.json)仅用于演示存储，正式接入边界见[开发规格 v1.1](custom-models-development.md#v11-三类默认与文案接入扩展2026-11-12)。

## 套餐精简（2026-11-13）

充值弹窗保留免费自定义模型版，付费改为OCP版 ¥999/年和团队版 ¥1999/年。团队版比OCP版多团队管理与更多积分，其他权益一致；积分数量待定，不沿用旧额度和折扣。详见[套餐与交互 v1.1](account-membership-flow.md)。

套餐卡片列出9项创作功能与店铺管理，单列团队管理差异；不展示首页、资产库、创作记录、设置和模型管理。见[套餐清单 v1.3](account-membership-flow.md)。

套餐已按补充截图增加4项独家功能和2项其他权益（1v1专属客服、去除品牌水印），保留核心功能清单，OCP版仍不含团队管理。见[权益 v1.4](account-membership-flow.md)。

套餐 v1.5 已移除创作工具「魅力画布」条目，保留独家功能「无限画布全部组件」，其他权益不变。

## 购买方式Tab（2026-11-13）

充值弹窗包含按月、按年、充值积分包三个 Tab，默认按年。月费、年费、赠送积分及四档充值包见[价格体系](pricing-system.md)。年付积分一次性发放，自发放起有效 1 年。

## 账户中心与多团队（2026-11-13）

头像菜单新增积分明细，充值记录更名订单明细，打开独立[账户中心](https://aa312557272-bot.github.io/fashmaker-prototype/account-center.html?tab=credits)的积分、订单、成员三个页签。当前团队支持个人及多个团队切换、创建和成员管理；每团队可创建待加入邀请，显式模拟接受，不发送真实邮件。积分流水同时展示消费、退款、充值、赠送和邀请好友奖励，新增成员字段。完整[交互、数据和验收](account-center-flow.md)。

共享本地存储fashmaker-account-center-v1，首次提供个人及两个团队示例；菜单余额改由当前空间流水计算，替代旧固定0。当前创建的团队为团队版演示空间，个人和自定义套餐仍不含团队管理；没有真实付款、奖励或会员开通。原有商品、资产和模型配置尚未因切换实现团队租户隔离。

账户中心已补充个人向团队「派送积分」及「派送记录」：个人支出与团队收入按同一派送单号关联，仅本机模拟，两侧余额同步；不产生付款订单。见[派送流程 v1.1](account-center-flow.md#8-个人向团队派送积分v112026-11-13)。

账户中心操作已收敛：充值/升级、派送记录、派送积分仅保留在积分明细页；成员管理和订单明细移除相关入口。

头像菜单当前团队行已改为右侧「切换」文案，点击直接进入成员管理页，在页面顶部选择框切换团队。

模型管理页新增右下角可关闭的悬浮官方套餐宣传海报示范，点击「查看套餐优惠」调起原有三Tab价格弹窗；布局和边界见[模型管理流程](model-management-flow.md)与[价格体系](pricing-system.md)。
