# FishingMate — 产品与技术设计

> 面向 Claude Code 的实现规格。项目名、技术栈和服务商是建议默认值，可在开始开发前调整；除非用户另行决定，本文作为产品行为和数据权限的事实来源。

## 1. 产品概述

FishingMate 是一款 Mobile-first 的奥克兰钓鱼社交 H5 应用。它帮助本地钓鱼爱好者发现钓点、组织活动、邀请好友，并协作准备出行。

### 核心闭环

1. 用户发现或创建一个钓点，查看鱼类、装备建议和潮汐预测。
2. 用户以该钓点创建钓鱼活动，填写时间和准备事项。
3. 用户邀请好友，或把活动发布到公共活动列表供其他人加入。
4. 参加者在活动页查看成员和待办，并通过好友私聊沟通。

### 目标用户

- 想找钓友或组织短途钓鱼活动的奥克兰本地钓鱼爱好者。
- 对当地钓点、目标鱼种、常用装备和潮汐时间感兴趣的用户。

### 产品原则

- 移动浏览器优先，重要操作适合单手完成。
- 第一期只服务奥克兰；数据模型保留新西兰其他地区的扩展空间。
- 公开活动和公开钓点由用户贡献，提供举报和隐藏机制。
- 第三方地图和潮汐能力通过适配层接入，避免业务代码依赖单一供应商。
- 潮汐和天气信息仅供计划出行参考，不构成航海或安全建议。

## 2. MVP 范围

### P0：第一版必须完成

- 邮箱登录、退出、个人资料和公开用户名。
- 好友搜索、好友申请、接受或拒绝、好友列表、解除好友、屏蔽用户。
- 好友之间的一对一文字聊天，支持消息分页和实时新消息。
- 奥克兰钓点地图和列表；新建、编辑、查看钓点。
- 钓点字段：名称、坐标、区域、描述、目标鱼种、装备推荐、访问/安全说明、公开状态。
- 钓点详情展示潮汐预测；显示数据来源、时区、datum 和更新时间。
- 创建活动时必须选择一个已有钓点；填写名称、开始/结束时间、说明、公开范围和人数上限。
- 公共活动列表、活动详情、加入、退出、房主邀请好友、房主移除成员和取消活动。
- 活动准备事项清单：新增、完成/取消完成、排序、删除，可选认领人。
- 站内通知：好友申请、好友申请结果、活动邀请、加入/退出、活动取消和待办变更。
- 基本的举报流程、用户屏蔽、活动/钓点隐藏管理方式。
- 响应式 H5 布局、加载/空/错误状态和基础可访问性。

### P1：MVP 稳定后

- 活动群聊、图片上传、浏览器推送通知。
- 鱼获/出行记录、钓点评论和用户评分。
- 更完整的天气、风浪、日出日落信息。
- 管理后台、自动内容审核、举报队列和维护钓点的合并/去重工具。
- 邮箱以外的 OAuth 登录、PWA 安装体验。

### 暂不纳入

- 交易、订阅付费、广告、赛事排名、导航路线、船只追踪。
- 以“鱼获保证”或未经来源验证的鱼情作为产品承诺。
- 复杂的微服务、独立移动端原生应用和离线地图包。

## 3. 关键用户流程

### 3.1 首次使用

1. 打开首页，浏览公开钓点和活动。
2. 注册/登录后创建用户名和显示名称。
3. 用户可先浏览；创建活动、发起好友申请、发送消息时要求登录。

### 3.2 创建钓点

1. 进入地图，搜索地图位置或拖动地图选点。
2. 填写名称、坐标、区域、描述、鱼种和装备建议。
3. 选择 `Private` 或 `Public`。公开钓点会向其他用户展示；发布前确认坐标精度和访问说明。
4. 保存为草稿或发布。活动只能选择可访问的钓点。

### 3.3 创建活动并加入

1. 用户选择已有钓点，填写活动信息、时间、可加入人数和可见范围。
2. 设置公开活动或仅好友/受邀用户可见。
3. 创建者自动成为 `Host`。房主邀请好友；公开活动可由登录用户直接加入，人数满时拒绝并说明原因。
4. 参加者查看活动待办并认领任务；房主可更新活动或取消。

### 3.4 好友聊天

1. 搜索用户名，查看有限的公开资料并发送好友申请。
2. 对方接受后，双方可互相打开 DM 并发送文字消息。
3. 任一方屏蔽另一方后，双方不能再发起好友申请或发送消息。

## 4. UI 与 UX

### 4.1 导航和页面

底部固定导航建议为：

| UI label | 页面职责 |
|---|---|
| `Discover` | 钓点地图、钓点列表、公共活动入口和搜索筛选 |
| `Activities` | 公共活动、我的活动、创建活动 |
| `Messages` | 好友列表、DM 会话和未读标记 |
| `Profile` | 个人资料、好友申请、通知、设置和帮助 |

主要页面：`Sign in`、`Discover Map`、`Spot Details`、`Create Spot`、`Activity Feed`、`Activity Details`、`Create Activity`、`Friends`、`Conversation`、`Notifications`、`Profile & Settings`。

### 4.2 交互约定

- 地图和列表可切换；列表卡片至少显示名称、区域、鱼种标签和距离/潮汐入口。
- 地图标记点击后先显示简洁预览，再进入完整 `Spot Details`。
- 创建活动使用分步表单：`Choose a spot` → `Date & time` → `Details` → `Review`。
- 日期时间按 `Pacific/Auckland` 展示和解释；API 与数据库以 UTC 时间戳存储。
- `Join`、`Leave`、`Cancel activity` 等操作有明确的成功提示；取消和移除成员需要确认。
- 活动达到上限时隐藏或禁用 `Join`，显示 `Full`；已加入用户显示 `Leave`。
- 所有异步页面提供 `Loading`、`Empty`、`Error`、`Retry` 状态；网络中断时保留未发送消息草稿。
- 文案默认英文，技术文档和维护说明可用中文；将来通过 i18n 文件增加简体中文。
- 地图需提供 `List view` 作为低带宽/WebGL 不可用时的替代入口。

### 4.3 信息可见性

- 未登录访客可查看公开活动摘要和公开钓点。
- 活动公开摘要显示活动名称、时间、区域、房主公开资料和剩余名额。
- 活动使用私有钓点或坐标设置为模糊时，未加入者只看到大致区域；加入者才看到精确坐标和访问说明。
- 公开钓点的精确坐标是否公开由创建者明确选择。默认创建状态为 `Private`/草稿。
- 私聊内容仅会话成员可见；活动成员列表按活动可见范围控制。

## 5. 技术架构

### 5.1 建议技术栈

| 层 | 默认方案 | 用途 |
|---|---|---|
| Web | React + TypeScript + Vite | Mobile-first H5 前端；先做可安装性以外的标准响应式网页 |
| Routing / data | React Router、TanStack Query | 页面路由、缓存、分页和请求状态 |
| UI | Tailwind CSS 或项目已有组件方案 | 统一布局、表单和移动端交互 |
| Backend | Supabase Auth、Postgres、Realtime、Edge Functions | 登录、关系数据、实时消息、受控外部 API 调用 |
| Geo | PostgreSQL PostGIS | 坐标约束、地图范围查询和距离排序 |
| Map | MapLibre GL JS + 单独选择的 tile/style 服务 | 浏览器地图渲染；MapLibre 本身不提供底图数据 |
| Hosting | 静态前端托管 + Supabase 项目 | 保持第一版基础设施简单；依据上线区域和成本选择具体供应商 |
| Tests | Vitest、React Testing Library、Playwright | 单元、组件、API/数据库集成和关键浏览器流程 |

MapLibre GL JS 是浏览器端 TypeScript 地图渲染库，需要另外配置地图 style/tile 数据源。[MapLibre 文档](https://maplibre.org/maplibre-gl-js/docs/)

### 5.2 架构图

```mermaid
flowchart LR
  U[Mobile browser] --> FE[React H5]
  FE --> AUTH[Supabase Auth]
  FE --> DB[Postgres + PostGIS\nRLS protected]
  FE <-->|Realtime| RT[Supabase Realtime]
  FE --> EF[Edge Functions]
  EF --> TIDE[NIWA Tide API]
  FE --> MAP[MapLibre GL JS]
  MAP --> TILE[Map style / tile provider]
  EF --> NOTIFY[In-app notification records]
```

### 5.3 边界和约束

- 按业务域拆分前端模块：`auth`、`profiles`、`friends`、`messages`、`spots`、`activities`、`notifications`。
- 页面组件不直接拼第三方 URL；统一使用 `services/` 层封装 Supabase 请求。
- 客户端可以使用匿名公开 key；`service_role`、NIWA API key 和其他私钥只能存在服务端 Secret。
- 数据权限以 Postgres Row Level Security (RLS) 为最终保障，前端隐藏按钮不算授权。
- 涉及名额竞争、加入/退出、消息发送和通知写入时使用数据库 transaction/RPC 或 Edge Function 保证原子性。
- 外部潮汐接口通过 `TideProvider` adapter 封装；地图样式和 tile 地址通过环境配置注入。
- 禁止在前端暴露服务端凭据，禁止把用户输入直接拼入 SQL。

### 5.4 推荐目录

```text
FishingMate/
├── CLAUDE.md
├── README.md
├── docs/
│   ├── DESIGN.md
│   ├── DATABASE.md
│   └── IMPLEMENTATION_PLAN.md
├── src/
│   ├── app/                 # router, providers, layout
│   ├── features/            # auth, spots, activities, friends, messages
│   ├── components/          # shared UI
│   ├── services/            # Supabase client and domain API wrappers
│   ├── lib/                 # validation, dates, map utilities
│   └── types/
├── supabase/
│   ├── migrations/
│   ├── functions/           # tide, spot search, notification jobs
│   └── seed.sql
└── tests/
    ├── unit/
    ├── integration/
    └── e2e/
```

## 6. 数据库设计

使用 UUID 主键、`timestamptz` 时间戳、外键和 `created_at`/`updated_at`。启用 PostGIS；经纬度存 `geography(Point, 4326)`，地图输入和 GeoJSON 使用 `[longitude, latitude]` 次序。枚举可以实现为 Postgres enum 或受约束的 text；数据库迁移必须可重复检查且有回滚说明。

### 6.1 核心表

| 表 | 关键字段与规则 |
|---|---|
| `profiles` | `user_id PK -> auth.users.id`, `username UNIQUE`, `display_name`, `avatar_url`, `bio`, `region_code`, `created_at`, `updated_at`。仅暴露允许公开的资料字段。 |
| `friend_requests` | `id`, `sender_id`, `receiver_id`, `status: pending/accepted/declined/cancelled`, timestamps；禁止自己加自己；同一对用户同时只能有一个待处理申请。 |
| `user_blocks` | `(blocker_id, blocked_id) PK`, `created_at`；禁止自屏蔽。屏蔽必须同时限制搜索、申请、消息和活动邀请。 |
| `conversations` | `id`, `kind: direct/activity`, nullable `activity_id`, `direct_key UNIQUE`（仅 direct 有值）, timestamps。 |
| `conversation_members` | `(conversation_id, user_id) PK`, `joined_at`, `last_read_at`; 仅成员可读取会话。 |
| `messages` | `id`, `conversation_id`, `sender_id`, `body`, `created_at`, nullable `edited_at`, nullable `deleted_at`；限制正文长度，保留软删除/审核所需元数据。 |
| `regions` | `code PK`（MVP: `NZ-AUK`）, `name`, `country_code`, `bounds`；供区域筛选和后续扩展。 |
| `spots` | `id`, `created_by`, `region_code`, `name`, `description`, `location geography(Point,4326)`, `location_visibility: exact/approximate`, `access_notes`, `safety_notes`, `visibility: private/public`, `status: draft/published/hidden`, `created_at`, `updated_at`. |
| `fish_species` | `id`, `common_name`, `scientific_name nullable`, `region_code nullable`, `active`。使用种子数据维护，不硬编码在页面组件。 |
| `spot_species` | `(spot_id, species_id) PK`, `season_note nullable`, `source_note nullable`, `created_by`。标签来自用户贡献，避免承诺当前鱼情。 |
| `spot_gear_recommendations` | `id`, `spot_id`, `category`, `name`, `description nullable`, `created_by`, `status`; 记录钓具类别和推荐内容。 |
| `activities` | `id`, `host_user_id`, `spot_id NOT NULL`, `title`, `description`, `starts_at`, `ends_at`, `visibility: public/friends/invite_only`, `status: scheduled/cancelled/completed`, `max_participants nullable`, timestamps。`ends_at > starts_at`。 |
| `activity_members` | `(activity_id, user_id) PK`, `role: host/member`, `status: invited/joined/left/removed`, `joined_at`, `invited_by`; 房主必须是已加入成员。 |
| `activity_todos` | `id`, `activity_id`, `title`, `sort_order`, `assigned_to nullable`, `completed_at nullable`, `completed_by nullable`, `created_by`, timestamps。 |
| `notifications` | `id`, `user_id`, `type`, `payload jsonb`, `read_at nullable`, `created_at`; payload 不包含私聊正文或私密坐标。 |
| `reports` | `id`, `reporter_id`, `target_type`, `target_id`, `reason`, `details nullable`, `status: open/reviewed/actioned/closed`, timestamps。限制只有管理员可读取全量举报。 |
| `tide_cache` | `cache_key PK`, `provider`, `query_location`, `datum`, `requested_at`, `expires_at`, `payload jsonb`; 只缓存短期预测响应，不当作长期权威数据存储。 |

### 6.2 必要索引和约束

- `spots`: GiST(`location`)、(`region_code`, `visibility`, `status`)；公开列表只检索已发布记录。
- `activities`: (`visibility`, `status`, `starts_at`)、(`host_user_id`, `starts_at`)；为未来列表分页准备复合索引。
- `activity_members`: (`user_id`, `status`) 和唯一 `(activity_id, user_id)`。
- `messages`: (`conversation_id`, `created_at DESC`)；按 cursor 分页，不全量加载。
- `notifications`: (`user_id`, `read_at`, `created_at DESC`)。
- 加好友和私聊检查屏蔽关系；重复提交由唯一约束和幂等处理兜底。
- 公开内容可软隐藏，保留审计字段；用户删除按隐私与保留策略执行匿名化或删除。

## 7. 授权与数据隐私

### 7.1 角色

- `Anonymous`: 浏览公开活动摘要和公开钓点。
- `Authenticated user`: 创建个人资料、好友申请、钓点和活动；加入公开活动。
- `Friend`: 与好友互发 DM；查看对好友开放的资料/活动。
- `Activity member`: 查看活动完整详情、成员、任务和仅成员可见的精确钓点坐标。
- `Host`: 编辑/取消活动、邀请好友、管理成员和待办。
- `Moderator`: 处理举报、隐藏内容；只授予可信管理员账号。

### 7.2 RLS 规则

- `profiles`: 用户修改自己的资料；公开查询仅返回公开字段；搜索接口按用户名精确或前缀匹配并限速。
- `friend_requests`: 仅发送者/接收者可读；接收者可接受/拒绝；不能伪造 sender。
- `messages`: 必须是会话成员且对方未屏蔽当前用户；发件人必须为当前用户。
- `spots`: 创建者管理自己的草稿/私有钓点；公开查询只返回 `public + published`；私有精确坐标仅创建者和有权限的活动成员可读。
- `activities`: 房主、成员按角色读写；公共列表只显示 `public + scheduled`；非成员不可访问 invite-only 活动。
- `activity_members`: 加入通过安全 RPC 检查公开状态、容量和封禁；不能由客户端任意把自己写成 host。
- `activity_todos`: 仅房主和已加入成员可读；房主可管理全部项目，成员仅可完成/认领权限范围内的项目。
- `notifications`: 仅接收者能读、标记已读；由受信任数据库函数或 Edge Function 写入。
- `reports`: 举报人可提交及查看自己的报告；管理员拥有审核权限。

安全验收应使用两个普通账号验证跨用户读写拒绝，不只检查 SQL policy 文本。

## 8. API 设计

### 8.1 通用约定

- 前端使用 `src/services/` 封装 Supabase REST/RPC 与 Edge Functions；UI 不直接绑定数据库生成的复杂查询。
- 列表接口支持 `limit` 和 cursor；默认最多 20 条，服务端设置上限。
- 请求体在客户端与服务端验证；边界输入返回结构化错误。
- 所有时间传 RFC 3339 UTC 字符串；业务展示转换为 `Pacific/Auckland`。
- 错误格式：`{ "error": { "code": "ACTIVITY_FULL", "message": "This activity is full.", "details": {} } }`。
- 重试可能造成重复写入的操作使用业务唯一键或 `Idempotency-Key`。

### 8.2 主要操作

| 操作 | 方法/路径建议 | 授权与行为 |
|---|---|---|
| 搜索公开钓点 | `GET /spots?bbox=&species=&cursor=` | 匿名可用；返回可公开字段；使用 bbox 限定地图视窗。 |
| 建立/更新钓点 | `POST /spots`, `PATCH /spots/{id}` | 登录；坐标合法；草稿默认私有。 |
| 查询潮汐 | `GET /spots/{id}/tides?date=YYYY-MM-DD` | Edge Function；核对钓点读取权，调用 provider 并缓存。 |
| 浏览公共活动 | `GET /activities?scope=public&from=&to=&cursor=` | 匿名可查看摘要；只返回未来且未取消活动。 |
| 建立/更新活动 | `POST /activities`, `PATCH /activities/{id}` | 登录；必须提供可访问的 `spot_id`；仅房主修改。 |
| 加入/退出活动 | `POST /activities/{id}/join`, `POST /activities/{id}/leave` | 登录；事务性检查状态、容量和屏蔽关系。 |
| 邀请好友 | `POST /activities/{id}/invites` | 仅房主；目标必须符合好友关系与活动可见性规则。 |
| 维护待办 | `POST /activities/{id}/todos`, `PATCH /todos/{id}`, `DELETE /todos/{id}` | 房主/已加入成员按各自权限操作。 |
| 发起好友申请 | `POST /friend-requests` | 登录；拒绝重复待处理关系和被屏蔽用户。 |
| 接受/拒绝申请 | `POST /friend-requests/{id}/accept` 或 `/decline` | 仅接收者。 |
| 建立/读取 DM | `POST /conversations/direct`, `GET /conversations/{id}/messages?cursor=` | 必须是已接受好友且未屏蔽；同一好友对只有一个 direct conversation。 |
| 发送消息 | `POST /conversations/{id}/messages` | 仅会话成员；限制长度、速率和空白内容。实时订阅仅推送该会话成员。 |
| 通知 | `GET /notifications?cursor=`, `POST /notifications/{id}/read` | 仅接收者。 |
| 举报 | `POST /reports` | 登录用户；对同一目标做频率限制。 |

实际采用 Supabase 时，普通读写可由 PostgREST + RLS 承载；`join`、潮汐代理等操作使用数据库 RPC 或 Edge Functions。上表是稳定的应用级 API 契约，不要求为每个方法都新增独立服务器。

## 9. 潮汐与地图集成

### 9.1 潮汐提供方

- 首选评估 Earth Sciences New Zealand/NIWA Tide Forecasting API。公开 API 文档给出 `lat`、`long`、`numberOfDays`（1–31）、`startDate`、`datum`（`LAT`/`MSL`）和 `interval` 参数，并要求 API key；凭据只能由 Edge Function 持有。[Tide API 文档](https://developer.niwa.co.nz/docs/tide-api/latest/routes/data/get)
- 该模型适用于广泛海岸海域；NIWA 说明它不覆盖大多数港湾和河口内部，但包含 Waitematā。界面需显示这是模型预测，并允许用户报告明显不匹配。[NIWA 潮汐说明](https://niwa.co.nz/coasts/tides-0)；[Tide Forecaster 范围说明](https://tides-test-azure.niwa.co.nz/)
- LINZ 提供按地点的年度 CSV/PDF 高低潮预测表及次级港潮时/潮高修正资料。上线前核对再分发条件和数据更新时间；不应依赖解析 PDF 页面。[LINZ 潮汐预测](https://www.linz.govt.nz/products-services/tides-and-tidal-streams/tide-predictions)；[LINZ 列表（含 Auckland）](https://www.linz.govt.nz/products-services/tides-and-tidal-streams/tide-predictions/tide-predictions-list-view)
- MVP 先采用 NIWA API adapter；若某些具体钓点的模型覆盖/结果不足，再加入经验证的 LINZ 站点/CSV 数据源。不同来源不得混用 datum 或把港口站预测冒充精确钓点实测值。

### 9.2 潮汐 UX 和数据流程

1. 用户打开钓点详情，前端请求 `GET /spots/{id}/tides?date=...`。
2. 服务端验证钓点权限、查询日期和请求频率；将经纬度按合理网格精度生成 cache key。
3. `TideProvider` 调用 NIWA，标准化事件为 `time_utc`, `height_m`, `event_type`, `datum`, `source`, `estimated`。
4. 如 provider 返回时间序列，由 adapter 按局部极值识别 high/low；阈值和边界规则需有单元测试。不得仅凭相邻少量采样误报多个极值。
5. 缓存短时预测，建议初始 TTL 为 6 小时；provider 失败时可返回未过期缓存并标明 `Last updated`，没有缓存则显示 `Tide information is temporarily unavailable`。
6. 界面显示当天下一次高潮/低潮、潮高和单位、日期、`Pacific/Auckland` 本地时间、datum、来源链接和免责声明。

LINZ 页面说明其网站预测表时间会按新西兰夏令时调整，并提醒气象条件会影响实际潮位；UI 必须避免把天文预测描述为实时水位。[LINZ 预测说明](https://www.linz.govt.nz/products-services/tides-and-tidal-streams/tide-predictions)

### 9.3 地图

- 使用 MapLibre GL JS 渲染；地图 style/tile provider 单独配置，确认服务商配额、归属标注、缓存政策和生产使用许可。
- 查询只返回当前 bbox 内的钓点；对聚集标记做 cluster，避免一次加载全部数据。
- 经纬度写入前验证 WGS84 合法范围；默认地图中心为 Auckland，可按浏览器定位授权调整。
- 定位失败或用户拒绝授权时提供手动搜索和拖动选点。
- 公共底图和应用贡献内容分层展示；公开地图标记必须可在无 WebGL 时由列表替代。

## 10. 测试策略

以下是实现要求；每个阶段完成时按对应范围补充测试。

### 单元测试

- 日期时区转换、活动开始/结束验证、容量规则。
- 潮汐响应解析、datum 转换、极值检测、缓存过期和 provider 错误映射。
- API payload schema、消息长度和用户名校验。

### 集成测试

- RLS：匿名用户、普通用户、好友、活动成员、房主、管理员权限矩阵。
- 好友申请接受/拒绝、屏蔽后不能聊天或邀请。
- 两个用户同时加入最后一个名额，只能有一个成功。
- 待办变更、通知写入与接收者可见性。
- Tide Edge Function：成功、限流、超时、无缓存失败、过期/未过期缓存。

### E2E 冒烟流程

1. 注册并完成资料；建立一个公开钓点并查看详情。
2. 用第二个账号搜索该钓点，建立公开活动；第一个账号加入。
3. 房主创建待办；成员完成任务。
4. 两个账号互加好友并互发一条消息。
5. 未加入的第三个账号无法读取私有坐标或 invite-only 活动。

### 非功能验证

- iOS Safari 与 Android Chrome 常见手机视口；键盘弹出后表单可滚动。
- 键盘可达、可见焦点、表单错误有文本标签、颜色不是唯一状态提示。
- 活动/消息列表分页；地图只查当前视窗；慢网络下有明确反馈。
- 检查服务日志不输出密码、API key、私聊正文或精确私有坐标。

## 11. Claude Code 分阶段实施

不要一次性要求 Claude Code 完成整个应用。每阶段先让它阅读 `CLAUDE.md` 和本文件，给出计划和涉及文件，再按小步实现；完工后检查变更、执行该阶段的验证并更新本文件或 `IMPLEMENTATION_PLAN.md`。

| 阶段 | 交付内容 | 完成条件 |
|---|---|---|
| 0. 项目定稿 | 初始化仓库；确认部署区域、预算、域名、Supabase 项目、地图 tile 服务和 NIWA API key；写 `CLAUDE.md` 与环境变量样例。 | 所有 secret 未进入仓库；本地启动和部署方式写清；未确定的服务选择有记录。 |
| 1. 骨架与认证 | React/Vite/TypeScript、路由、移动端布局、Supabase client、邮箱认证、profile。 | 用户可以注册/登录/退出；未登录写操作被挡住；资料只允许本人编辑。 |
| 2. 钓点与地图 | PostGIS migration、种子鱼种、地图/list、钓点 CRUD、公开/私有和位置精度。 | 创建者可保存点位；公开点位可搜索；匿名用户无法获取私有精确坐标；列表可替代地图。 |
| 3. 活动与待办 | 活动 CRUD、公开列表、邀请好友入口、加入/退出、人数上限、待办。 | 用户必须先选可见钓点；并发加入不超额；房主/成员权限正确；取消活动有通知。 |
| 4. 好友与私聊 | 好友申请、接受/拒绝、屏蔽、一对一 DM、Realtime、消息分页。 | 仅接受好友能互相私聊；屏蔽立即生效；会话以成员权限保护；消息可游标分页。 |
| 5. 潮汐与通知 | TideProvider、NIWA Edge Function、缓存、站内通知、错误状态。 | API key 不暴露；显示来源/datum/本地时间/更新时间；provider 中断时降级；关键事件能收到站内通知。 |
| 6. 发布准备 | 举报/隐藏流程、隐私检查、响应式和浏览器验证、日志与备份计划。 | 下方验收清单通过；安全权限经多账号验证；完成部署说明和已知限制列表。 |
| 7. 后续增强 | 活动群聊、天气、图片、推送、鱼获记录、管理后台等。 | 每项增强有独立需求、权限规则和验收标准，不阻塞 MVP 上线。 |

### Claude Code 单阶段提示模板

```text
先阅读 CLAUDE.md、docs/DESIGN.md 和当前数据库迁移。
本次只实现阶段 N：<阶段名称>。
先列出方案、会修改的文件、数据库/RLS 变更和验证方式，等待我审阅后再开始。
遵守现有架构；不顺手扩展其他阶段功能；不要把服务端密钥放进前端。
完成后总结行为变化、风险/未完成项和实际运行的验证命令。
```

## 12. MVP 验收标准

### 产品验收

- 用户能完成注册、登录、建立 profile 和退出登录。
- 用户能创建公开/私有钓点，维护鱼种和装备建议；公开钓点在地图和列表均可找到。
- 用户能查看钓点的潮汐结果或可理解的服务不可用状态，结果含来源、datum、本地时间和更新时间。
- 创建活动必须关联已有钓点；房主可邀请好友；公共活动可加入；成员可退出；人数上限有效。
- 房主和成员能按权限协作维护待办；活动关键状态变化会产生站内通知。
- 已接受好友可互相发送 DM；未接受好友或被屏蔽用户不能发送。
- 关键页面适配常见手机宽度，具有 loading/empty/error/retry 状态。

### 安全与数据验收

- RLS 从数据库层阻止未授权读取和写入；多账号测试覆盖匿名、非成员、成员和房主。
- 私聊只有会话双方可读；精确私有坐标只对创建者和获准活动成员可见。
- 客户端 bundle 和日志无服务端密钥；API key 放在 Supabase Secret。
- 容量限制使用事务/RPC，不能被并发请求绕过；重复请求不会生成重复成员或会话。
- 举报内容有处理入口，用户可屏蔽账号；敏感钓点坐标可以模糊展示。

### 发布验收

- 本地、预览和生产环境变量分离；有数据库迁移和最小 seed 数据。
- 核心 e2e 流程可在目标浏览器跑通；错误日志能定位潮汐 provider 和 realtime 故障。
- 地图 tile 来源、使用条款、归属标注和配额已核对。
- 备份/恢复和账号删除流程有负责人及说明。
- `README.md` 包含启动、部署、迁移、测试和故障排查步骤。

## 13. 风险与待定决策

1. **潮汐精度与数据许可**：每个钓点不一定等同于预测站。MVP 先展示来源和预测性质，避免描述成实时测量；上线前确认 API key 申请、配额、商业使用和再分发条件。
2. **钓点隐私和安全**：用户公开位置可能带来隐私、岸线通行和拥挤问题。创建时默认私有，公开前明确说明位置可见范围，支持模糊坐标和举报。
3. **地图成本**：渲染库开源不代表 tiles 免费。选择 provider 前检查配额、缓存和许可；加入请求节流及地图列表回退。
4. **用户生成内容**：准备举报、屏蔽、隐藏和账号删除流程；不要只依赖客户端审核。
5. **消息边界**：MVP 只承诺好友 DM；活动群聊安排到后续阶段，避免过早扩大 realtime、通知和权限复杂度。

## 14. 参考资料

- [NIWA Tide Forecasting API — 请求参数与认证](https://developer.niwa.co.nz/docs/tide-api/latest/routes/data/get)
- [Earth Sciences New Zealand / NIWA — 潮汐模型范围与用途](https://niwa.co.nz/coasts/tides-0)
- [NIWA Tide Forecaster — 模型覆盖范围说明](https://tides-test-azure.niwa.co.nz/)
- [LINZ — Tide predictions](https://www.linz.govt.nz/products-services/tides-and-tidal-streams/tide-predictions)
- [LINZ — Tide predictions list view（含 Auckland CSV/PDF）](https://www.linz.govt.nz/products-services/tides-and-tidal-streams/tide-predictions/tide-predictions-list-view)
- [MapLibre GL JS 文档](https://maplibre.org/maplibre-gl-js/docs/)

