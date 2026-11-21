# Jev Search

用自然语言跨 12 个引擎搜索网页，直接获取按相关性排序的原始链接与摘要，不生成拼接答案。Jev Search 会通过 Nimi `text.decide` 理解你的问题，自动挑选信息源、时间范围和各引擎检索词，合并去重后逐条评估相关性。

## 你能做什么

- **自然语言多引擎检索**：直接按日常表达提问（例如“Rust async runtimes on Hacker News this month”或“New papers on speculative decoding”），应用会并发检索 Google、DuckDuckGo、Yandex、Hacker News、Reddit、GitHub、X、arXiv、Wikipedia、IMDb、微信和 YouTube 中的合适来源。
- **只给排序后的真实链接**：每条结果展示来源图标、发布时间、多引擎命中提示、正文摘要与相关度百分比，支持按 **Best match（最佳匹配）** 或 **Newest（最新发布）** 排序，点击链接在系统默认浏览器中打开原网页。
- **筛选随时可改，过程全透明**：可随时手动增减信息源或调整时间范围，或点击 **let model decide** 交回模型自动决定；展开检索过程即可查看各引擎实际检索词、耗时和条数，也能随时 **Stop** 停止并保留已到达结果，或点击 **Search again** 重新检索。

## 开始使用

1. 在 Windows x64 PC 的 **Nimi Home** 中打开 **Jev Search**。
2. 点击顶部栏的 **AI settings**（或在 Nimi Home 中配置），为 `text.decide` 选择用于理解问题与评估相关性的本机或云端模型。
3. 点击右上角钥匙图标（**Search settings**），填入你在 [s1.dev](https://s1.dev) 获取的个人 Search1API 密钥并保存。
4. 输入自然语言问题或点击首页示例，按需微调来源与时间胶囊，即可浏览并打开排序后的原始链接。

## 运行宿主、模型选择与扩展边界

- **桌面宿主平台**：当前原生安装包支持在 Windows x64 上由 Nimi Home 托管运行。
- **AI 模型由你决定**：问题理解、各引擎检索词拆解与相关性评分全部经由你在 Nimi 中配置的 `text.decide` 资源执行，支持本机或云端路由。
- **本机 Integration 服务能力**：自 **0.1.3** 起，PC 端 Jev Search 同时提供两项只读 Nimi Integration 操作（`search.query` 与 `search.status`），使同一账号下获准的配套客户端可通过运行中的 PC 端发起检索（首次接入须在 Nimi Home 确认精确来源并在 **Home → 集成** 授权这两项操作）。你的 Search1API 密钥始终加密留在本机 PC，远程客户端无法读取或修改。本次原生版本未另行发布托管网页版或 Android 客户端。

## 数据去向与使用限制

- **第三方搜索服务**：网页检索由本机 PC 宿主携带你的密钥发往 Search1API（`https://s1.dev`），需要网络连接；搜索费用取决于你的 Search1API 账号额度与套餐。
- **AI 判定数据**：你的提问以及每条结果的来源、标题和摘要会送往你在 Nimi 中选择的 `text.decide` 资源；若选择云端模型，这些内容将按你的 Nimi 配置发往对应服务商，本机算力或云端费用取决于你的选择。
- **本地存储与密钥托管**：Search1API 密钥通过操作系统加密（`safeStorage`）保存在本机 Nimi 托管私有存储中，永不回传至页面或远程端；页面仅在本地保存浅色/深色外观偏好。各引擎结果仅在宿主内存中短暂缓存（最多 500 条，10 分钟至 6 小时），退出即清空，不持久化保存搜索历史。
- **时间预算与错误展示**：单次搜索总预算 30 秒（单引擎 15 秒）。本机模型冷启动时可能触及预算，待模型预热后点击 **Search again** 即可重跑；**Stop** 会保留已返回的结果。失败的来源会与“无结果”明确区分，未能完成判定的条目也会保留并显示原因码，不会被隐藏为不相关。
- **请核对原始页面**：相关度百分比属于 AI 判定而非事实核验，引用摘要前请点击打开原网页。刷新页面或切换账号会回到搜索首页。

## 帮助与支持

遇到检索或判定异常时，请查看页面上的来源提示与错误码。如需反馈问题，请前往 [github.com/nimiplatform/jev-search/issues](https://github.com/nimiplatform/jev-search/issues)，附上 App 版本、所用筛选条件与错误码，切勿附带你的 Search1API 密钥。
