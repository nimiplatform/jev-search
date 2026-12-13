# Jev Search

输入问题，从 Reddit、GitHub、Hacker News、arXiv 等 12 个来源中查找相关网页。Jev Search 会选择搜索范围并按相关性排列链接。点开结果即可阅读原文。

## 第一次搜索

1. 在电脑上点钥匙图标打开 **Search settings**，保存从 [s1.dev](https://s1.dev) 获取的 Search1API 密钥。Search1API 会收到检索词，费用取决于账号套餐。
   如果已提交问题，可直接点击提示中的 **Open search settings**。保存密钥不会自动发送问题，点击 **Search again** 才会执行检索。
2. 点击窗口边缘的 **Nimi** 按钮选择决策模型。使用云端模型时，问题及待评估网页的来源、标题和摘要会发给相应服务商。
3. 试试输入“这个月 Hacker News 上有关 Rust 异步运行时的讨论”。可以改选来源、调整时间范围、按 **Newest** 查看最新结果，或展开详情查看各个来源的检索词。

点击 **Stop** 可停止搜索并保留已收到的结果。来源报错与没有匹配结果会分别显示。如果本机模型仍在启动，等它准备好后点击 **Search again**。

密钥在电脑上加密保存。经 Home 授权后，浏览器或手机可以查看密钥是否已配置并发起搜索。请保持桌面应用运行。更换密钥需在电脑上操作，刷新页面或切换账号会清空搜索历史。

需要帮助时，可向 [Jev Search 支持](https://github.com/nimiplatform/jev-search/issues) 提供错误码和筛选条件。请勿附上密钥。
