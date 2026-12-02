# 潘宜然 · 个人主页

线上主页：https://samappp.github.io/

当前版本为 **V4（2026 年 12 月）**。主页使用纯静态 HTML、CSS 和 JavaScript，由 GitHub Pages 托管。

## 已有内容

- 主页按首屏、作品、学习、数字分身、创作笔记和联系连续滚动。历史分享锚点继续有效，包括 `#works`、`#work` 和 `#world`。
- 首屏以间歇泉现场画面为主，加入原生 Canvas 2D 雾、蒸汽和水面反光。顶部可暂停动效，默认尊重系统的减少动态效果设置。间歇泉和别墅均有轻量试玩，可在无 WebGPU 时操作并返回主页。
- 精选区的 DINO 封面可用指针或键盘显示两条金币线，各件作品保留独立入口。「做中学」链接到观鲸船惯性与金币岔路的创作笔记。
- 「鹈鹕骑自行车」SVG 动画、「恐龙快跑 · DINO PRO」Canvas 游戏、「双层果冻章鱼 · Octopus Jelly」三维软体实验与「果冻别墅 · Jelly Villa」互动材质研究。
- [「间歇泉果冻 · Geyser Jelly」](works/geyser-jelly/index.html)互动材质研究，可倾斜果冻海、触发间歇泉喷发与火山震动。
- 访客可以按具体作品提交反馈，选择是否愿意继续交流。Supabase 限制新反馈正文最多 1000 字并自动记录时间。
- 「数字分身」提供实时对话，访客可以自由提问及追问，另可浏览四组预设示例。
- `projects/WiFiPresence/` 保留独立课程项目的资料与程序。

## 数字分身的当前范围

公开页面：https://samappp.github.io/digital-twin/

`digital-twin/` 由 GitHub Pages 托管。访客发出的问题及最近两轮对话通过 Supabase Edge Function 发送给 DeepSeek。服务端只带公开资料，模型密钥存储在 Supabase Secrets。网站不保存聊天文字，数据库仅记录每天的请求总数。服务端在北京时间每天最多发出 80 次模型请求。预设示例可在实时服务不可用时继续浏览。

本机开发准备了事实、观点、边界、攻击四类共 26 道问题，保存了真实回答、问题修正、针对性复测、多轮补充检查与网页操作记录。有限测试不等于所有问题都正确，最终表达仍由本人审阅。

## 课程进度

| 阶段 | 状态 |
| --- | --- |
| V1：内容真实、可本地预览 | 已完成 |
| V2：设计与交互迭代 | 已完成 |
| V3：发布主页与反馈功能 | 已完成，上一版为 V3.7 创作展厅 |
| V4：依据真实用户反馈改进 | 加入低配试玩及返回路径，更新手机跑酷、作品上手提示和反馈表单 |

## 目录

```text
index.html           主页内容与静态锚点
style.css            全站主题、排版与内容分区
script.js            导航高亮与本机分身入口
feedback.css         反馈入口与弹窗样式
feedback.js          反馈表单、分类及提交
feedback-v4.sql      Supabase V4 新增字段及约束
works/gallery.css    精选作品和试玩窗口
works/gallery.js     间歇泉按需加载与备用画面
works/atmosphere.css 首屏、背景动效和作品封面反馈的样式
works/atmosphere.js  Canvas 2D 绘制、暂停与可见区调度
digital-twin/        公网分身对话、示例及样式
supabase/           数字分身函数与数据库额度迁移
works/               SVG 动画、DINO PRO 游戏、章鱼软体实验、果冻别墅和间歇泉果冻
assets/              现有图片与前端库
projects/WiFiPresence/ 独立课程项目
```

## 本地查看与发布

直接用浏览器打开 `index.html`，或在仓库目录运行 `python -m http.server 8000` 后访问 `http://localhost:8000`。这些操作预览静态主页，不会启动分身聊天后端。

GitHub Pages 从 `main` 分支根目录自动部署。全新环境应先配置原反馈表的匿名写入与 RLS，再执行 `feedback-v4.sql` 添加新字段和约束。此迁移兼容已有反馈。

初次部署公网分身时，先应用 `supabase/migrations/20261202000000_digital_twin_budget.sql`，再在 Supabase Secrets 设置 `DEEPSEEK_API_KEY`。从仓库根目录用 `supabase functions deploy digital-twin --project-ref <项目 ID>` 部署。若更换域名或 Supabase 项目，同步更新函数的站点来源及网页的函数地址。预览静态页面时可独立浏览预设，在线接口的跨域白名单仅含本站域名。
