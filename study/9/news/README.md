# 大九班快报 · 南渝中学秋季田径运动会特刊

南渝中学初二（9）班 **伍仁组** 新闻专题网页版
伍仁社 · 大九班快报 第 1 期 · 2026/10/18

## 本地预览

双击打开 `index.html` 即可（推荐 Chrome / Edge / Safari）。

> 本地双击打开时，留言板的"读取"可以正常工作（能看到已有留言），
> 但"发布"需要联网访问 GitHub API。想完整测试发留言流程，
> 请先部署到 GitHub Pages，或本地起一个临时服务器：
> `python3 -m http.server 8000`，再访问 `http://localhost:8000`。

## 目录结构

```
nanyu-sports/
├── index.html         # 页面结构（报头 + 4 个栏目 + 结语 + 页脚）
├── photos.html        # 图片页：完整报纸原图 + 全部现场照片
├── style.css          # 报纸风格样式（含留言板、图片页入口样式）
├── app.js             # 互动：精彩瞬间画廊 + 灯箱
├── guestbook.js       # 留言板：读取与发布
└── images/
    ├── lead.jpg       # 头条大图：开幕式舞龙
    ├── parade.jpg     # 入场式方阵
    ├── dance.jpg      # 特色舞蹈
    ├── obstacle.jpg   # 趣味绕杆项目
    ├── track1.jpg     # 男子1000米直击
    ├── sprint.jpg     # 百米集体冲刺 / 掉棒瞬间
    ├── paper.jpg      # 完整报纸原图（4200×2970，可放大看小字）
    └── gallery/       # 精彩瞬间画廊（g01.jpg ~ g06.jpg）
```

## 图片页 photos.html

主网页通过**导航栏右侧「原报 / 图片 ↗」**和 **03 精彩瞬间里的入口按钮**链接到图片页，
图片页顶部和底部都有「返回大九班快报」的链接，两边互通。

图片页包含两块内容：
- **完整报纸原图**：点开后进入大图查看器，再点一次图片可切换到原始尺寸（4200×2970），
  拖动滚动条就能看清报纸上的小字。按 Esc 或点「关闭 ×」退出。
- **运动会现场照片**：7 张照片网格，点任意一张放大。

> 换报纸原图时，把新图覆盖到 `images/paper.jpg` 即可，页面无需改动。

## 栏目一览

| 栏目 | 内容 |
|---|---|
| 报头 | 伍仁社 · 第1期 · 2026/10/18 · 分工署名 |
| 头条 | 开幕式舞龙与特色舞蹈（记者 黄诗情） |
| 焦点 | 迎面穿梭接力力挽狂澜斩获年级第六（记者 王未） |
| 01 赛场直击 | 蒋泓宇1000米 / 黄楷宸200米 / 看台上的我们 |
| 02 现场声音 | 张竞元100米决赛专访（记者 王未） |
| 03 精彩瞬间 | 现场照片九宫格，点开可放大 |
| 04 读者留言 | 全班共享留言板（见下方说明） |
| 结语 | "跑道有尽，热爱无疆；并肩逐光，何惧风霜！" |

## 留言板启用（必须做，否则只能看不能发）

留言存在 GitHub 上，所以全班、换手机、换设备都能看见同一条留言。
配置只需三步，5 分钟：

### 第 1 步：建一个"留言板" Issue

进入你的仓库 `cxf54188/cxf54188.github.io`，
点 **Issues → New issue**，标题填 `大九班快报 · 留言板`，内容随便写一句，
比如"这里是九班同学的留言区"。记下它编号，一般是 `1`。

### 第 2 步：生成一个 GitHub 令牌（PAT）

1. 打开 https://github.com/settings/tokens?type=beta
   （或旧版 https://github.com/settings/tokens/new ）
2. Token name 随便填，比如 `djb-guestbook`
3. Expiration 建议选 90 天或更长
4. 权限只勾 **Repository access → All repositories**
   （或只选你那个 `cxf54188.github.io` 仓库），并勾选 **Contents: Read and write**
5. 点 Generate token，**把那串 `github_pat_xxx` 复制下来**，只显示这一次

### 第 3 步：填进 guestbook.js

用记事本打开 `guestbook.js`，找到文件顶部这一段：

```js
var REPO_OWNER = 'cxf54188';
var REPO_NAME  = 'cxf54188.github.io';
var GUESTBOOK_ISSUE = 1;              // 改成第 1 步记下的编号
var GUESTBOOK_TOKEN = '';             // 把第 2 步的令牌粘进来
```

把 `GUESTBOOK_ISSUE` 改成你的 Issue 编号，`GUESTBOOK_TOKEN` 粘进令牌。
**务必把这串令牌当作密码保管，不要发到群里或截图给别人。**

填好后重新部署即可。此后任何人打开页面都能：
- 直接看到全班已发的所有留言
- 填名字 + 内容 → 点"张贴留言"发布，刷新、换设备都还在

> 第一次点"张贴留言"时如果令牌没填，会弹窗提示输入；
> 也可以留空，那样访客每次发留言都要自己贴一次令牌。
> 为保证班级页面整洁，每条留言最多 300 字，至少 2 字。

## 换照片 / 换内容

- **改文字**：直接用记事本 / VS Code 打开 `index.html`，找到对应栏目修改即可。
- **换照片**：把新照片命名成同名文件（如 `lead.jpg`）覆盖到 `images/`，格式用 JPG/PNG。
- **增删画廊照片**：编辑 `app.js` 顶部 `GALLERY` 数组，新增一项即可，图片放 `images/gallery/`。

## 部署到 cxf54188.github.io（GitHub Pages）

1. 注册/登录 GitHub，进入仓库 `cxf54188/cxf54188.github.io`（没有就新建，仓库名必须完全一致）。
2. 把本目录里的 4 个文件 + `images/` 整个目录上传到仓库根目录。
3. 仓库 → Settings → Pages → Source 选 `main` 分支、目录选 `/ (root)` → Save。
4. 约 1 分钟后访问 `https://cxf54188.github.io` 即可。

> 注意：GitHub Pages 只托管静态文件。如果你的域名是用户主页（`cxf54188.github.io`），
> 仓库必须叫 `cxf54188.github.io`；若是普通仓库，访问地址会是 `https://cxf54188.github.io/仓库名/`。
