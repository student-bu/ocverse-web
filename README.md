<p align="center">
  <img src="docs/images/cover.jpg" width="100%" alt="OCverse · 你的原创角色，和他们的故事。月相守望者 Luna 站在月港的夜色里。">
</p>

<p align="center">
  <b>简体中文</b>　·　<a href="README.en.md">English</a>　　✦　　<a href="#start">在本机体验</a>　·　<a href="docs/changes.md">产品优化记录</a>　·　<a href="#privacy">数据与隐私</a>
</p>

**OCverse 是为原创角色（OC）创作者设计的私人工作室。** 你可以把散落的立绘、服装参考和故事片段收进同一份角色档案，保留角色在不同时期的模样，再挑出合适的内容交给画师或分享给朋友。

> **桌面版 v0.1.2**　写到一半可以回来接着写，换角色时头像留在原位，灵感归档后能直接读到新段落。[查看 12 项优化和前后对比](docs/changes.md)

## 今晚，谁是故事的主角？

从下方的缩略图选一位角色。移动鼠标，卡片上的人物和远景会轻轻错开。点开主卡，就能进入这个角色的世界。角色多了，也可以按 `⌘ K` 或 `Ctrl K` 搜索名字、称号或世界观。

[![OCverse 角色首页，Luna 的主卡下方排列着九位角色的缩略图](docs/images/collection.jpg)](docs/images/collection.jpg)

## 同一个 Luna，两个时期

十五岁时，Luna 穿着宽大的紫色卫衣，第一次在潮汐塔独自守夜。十九岁时，她披上月纹斗篷，沿海岸寻找失踪的信使。

在档案里切换**少年期**和**成年期**，就能分别查看和修改两段经历。每个时期有自己的文字版本记录。试着点立绘左下角的箭头换装，或用 `＋` 为新造型配上背景和主题色。

[![Luna 成年期的角色档案，左侧为月港旅装立绘，右侧展示性格、经历和设定图](docs/images/profile.jpg)](docs/images/profile.jpg)

## 从一句灵感开始

> 嘴上说着「麻烦」，却已经替 Kai 留了灯。

这句话可以是性格设定，也可以是一段故事的开头。先存进 Luna 的**灵感库**，想好以后再归类。只有点下「确认归档」，内容才会写入当前时期。想听听她会怎么说，可以进入全屏对话，隐藏界面，看看她所在的月港。

| [![灵感库中的待归档素材](docs/images/inspiration.jpg)](docs/images/inspiration.jpg) | [![Luna 在月港的全屏对话场景](docs/images/conversation.jpg)](docs/images/conversation.jpg) |
|:---:|:---:|
| **灵感库** · 先收下，再决定写在哪里 | **全屏对话** · `Esc` 恢复隐藏的界面 |

## 把想给对方看的那一版交出去

- **约稿给画师**　选「画师约稿」，把外貌、配色和设定图整理到一起。
- **介绍给朋友**　逐项勾选可见内容，检查访客预览，再下载可独立打开的 HTML 分享页。
- **一起写故事**　选「同人写作」，带上当前时期的经历与角色关系。可通过浏览器打印为 PDF，或导出 JSON。

<a id="start"></a>

## 在本机体验

当前版本 **v0.1.2** 提供中文界面和九位示例角色。无需注册或配置 API 密钥。对话使用本地模拟回复，灵感分类和设定检查使用简单规则，尚未接入在线模型。

安装 Node.js 22.12 或更高版本，在终端中运行以下命令。克隆此私有仓库需要访问权限。

```sh
git clone https://github.com/student-bu/ocverse-web.git
cd ocverse-web
npm ci
npm run dev
```

打开 [OCverse 首页](http://127.0.0.1:5186/)，点击 Luna，试试「灵感库 → 留给 Kai 的灯 → 确认归档」。回到「修改历史」，就能看到这句话为角色带来的变化。

<details>
<summary>启动方式与开发说明</summary>

- 已下载源码的用户在项目根目录执行 `npm ci` 和 `npm run dev` 即可。macOS 首次安装依赖后也可双击 `启动 OCverse.command`。
- 封面、背景和设定图支持 PNG、JPEG、WebP、AVIF，单张最大 8 MB。角色立绘请使用背景透明的 PNG、WebP 或 AVIF。带背景的封面可照常用于角色卡，人物层与场景独立显示。
- 技术栈为 React 19、Vite 7 和 IndexedDB。运行 `npm test` 测试，`npm run build` 构建，`npm run preview` 预览构建结果。开发与预览共用 5186 端口。
- [Figma 交互地图](https://www.figma.com/design/Uzz9JIYLbSwL9NMXLPUFIl/OC?node-id=72-1383) 需要相应的设计文件权限。

</details>

<a id="privacy"></a>

## 数据与隐私

**角色数据只保存在当前浏览器。** 使用相同的浏览器、地址和端口才能打开同一份资料。当前版本没有云同步，清除站点数据会删除本地记录。在同一标签页返回或刷新后可以恢复设定和灵感草稿，关闭前请正式保存。并行修改同一项资料时，系统会保留冲突副本。重要内容请及时导出。用途导出不包含灵感草稿、对话和版本历史，不能用于完整还原角色库。

本机预览链接只在当前浏览器有效。下载的 HTML 分享页则可以离线打开，发出后无法撤回。分享前请检查其中的文字和图片。
