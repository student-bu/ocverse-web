# OCverse · 桌面端体验走查

[返回产品首页](../../README.md)　·　[产品优化记录](../changes.md)　·　[下载交互版 HTML](OCverse-Desktop.html)

2026 年 12 月 14 日，我们用 12 位角色测试了从选人、换装、记录灵感到分享故事前整理资料的过程。本文保留 **v0.1.0 优化前** 的画面与判断。后续处理结果会写在[产品优化记录](../changes.md)中。

> 使用旧版时，请尽量在一个标签页里编辑角色，离开表单前先保存。第 01、02 项涉及内容丢失。

| 编号 | 问题 | 类型 |
| --- | --- | --- |
| 01 | [不同标签页会覆盖已保存的角色档案](#review-1) | 交互 |
| 02 | [返回时会丢失未保存的设定和灵感](#review-2) | 交互 |
| 03 | [切换角色时，主卡会短暂消失](#review-3) | 动效 |
| 04 | [超过九人时，点过的头像会挪走](#review-4) | 交互 |
| 05 | [肖像图被放大，场景也被遮住](#review-5) | 视觉 |
| 06 | [换装时镜头跳得远，场景差异主要靠调色](#review-6) | 动效 |
| 07 | [英文名和称号会同时被截断](#review-7) | 视觉 |
| 08 | [归档成功，却看不全新写入的句子](#review-8) | 交互 |
| 09 | [只有一套形象，左右箭头却会打开上传表单](#review-9) | 交互 |
| 10 | [设定图翻页和返回会丢失筛选范围](#review-10) | 交互 |
| 11 | [对话发出后，自己的上一句话立即消失](#review-11) | 动效 |
| 12 | [没有封面的新角色需要更清晰的下一步](#review-12) | 视觉 |

[![悬停主卡时前后景会相对移动](before/tilt.jpg)](before/tilt.jpg)

实测主卡视差、拖动防误触、松手回正、减少动态效果、方向键选人、角色搜索和隐藏对话后的草稿恢复都正常，建议保留。

<a id="review-1"></a>

## 01 · 不同标签页会覆盖已保存的角色档案

先打开两个标签页。在 A 把 Luna 从 19 岁改为 26 岁并保存，刷新后仍是 26。再去较早打开的 B 收藏 Kai，刷新 A，Luna 回到了 19 岁。

**建议**　按角色保存改动。若同一角色已有更新，保留两份并提示冲突。

**如何确认**　两个标签页分别编辑不同角色，刷新后两处改动都在。

<a href="before/saved.jpg"><img src="before/saved.jpg" alt="第一次刷新后 · 26 岁" width="48%"></a> <a href="before/stale.jpg"><img src="before/stale.jpg" alt="在另一页收藏 Kai 后 · 19 岁" width="48%"></a>

[第一次刷新后 · 26 岁](before/saved.jpg) → [在另一页收藏 Kai 后 · 19 岁](before/stale.jpg)

<a id="review-2"></a>

## 02 · 返回时会丢失未保存的设定和灵感

将角色经历改为「晨雾里的灯塔」，点左上角返回，再次进入编辑，原文已恢复。新建灵感填完标题再返回也会清空，离开前均无提示。

**建议**　按角色和时期暂存草稿。再次打开时允许继续或舍弃，正式档案仅在确认保存后更新。

**如何确认**　误点返回能找回内容，主动丢弃后不再恢复。

<a href="before/draft.jpg"><img src="before/draft.jpg" alt="输入草稿" width="48%"></a> <a href="before/lost.jpg"><img src="before/lost.jpg" alt="返回后重新打开" width="48%"></a>

[输入草稿](before/draft.jpg) → [返回后重新打开](before/lost.jpg)

<a id="review-3"></a>

## 03 · 切换角色时，主卡会短暂消失

点击首页右箭头，逐帧采样时旧卡已移除，新卡不透明度从 0% 开始。下方选中框先到位，主角稍后才出现。

**建议**　保留卡框和卡底，在框内交叠替换人物与文字。沿切换方向轻移 8–12 px，约 240 ms 收稳，背景沿用较慢的过渡。

**如何确认**　快速往返时始终有一张可辨识的卡面，最后停在选中的角色。

<a href="before/next.jpg"><img src="before/next.jpg" alt="Kai · 切换前" width="48%"></a> <a href="before/fade.jpg"><img src="before/fade.jpg" alt="Mira · 动画定格在 45 ms" width="48%"></a>

[Kai · 切换前](before/next.jpg) → [Mira · 动画定格在 45 ms](before/fade.jpg)

<a id="review-4"></a>

## 04 · 超过九人时，点过的头像会挪走

创建三位角色后共 12 人。点击第 8 个头像 Lucien，它自动移到第 5 位。再点同一个位置，选中的是 Yuki。只有 9 人时，重复点击同一个已选头像可以进入档案。

**建议**　固定缩略图顺序与位置，只移动选中框。选中项超出可见区域时再滚动最小距离，边缘提供翻页提示。

**如何确认**　第一次选中，第二次点击原位进入同一人档案。

<a href="before/emptyhome.jpg"><img src="before/emptyhome.jpg" alt="切换前 · 第 8 位是 Lucien" width="48%"></a> <a href="before/shift.jpg"><img src="before/shift.jpg" alt="切换后 · 第 8 位变成 Yuki" width="48%"></a>

[切换前 · 第 8 位是 Lucien](before/emptyhome.jpg) → [切换后 · 第 8 位变成 Yuki](before/shift.jpg)

<a id="review-5"></a>

## 05 · 肖像图被放大，场景也被遮住

Luna 的全身立绘和环境有明确的前后关系。切到 Aster 后头像几乎占满左半屏，画质变软，星环和港口叠在脸和衣服上。Kai 的头顶也被裁掉。

**建议**　分别为全身、半身、带背景肖像设置取景。普通肖像限制放大倍数，用带柔边的画框保留环境空间。为上传图片提供焦点预览。

**如何确认**　同一窗口切换这三人，眼睛都在舒适视区，场景仍能辨认。

<a href="before/luna.jpg"><img src="before/luna.jpg" alt="Luna · 透明全身" width="32%"></a> <a href="before/aster.jpg"><img src="before/aster.jpg" alt="Aster · 肖像" width="32%"></a> <a href="before/kai.jpg"><img src="before/kai.jpg" alt="Kai · 半身" width="32%"></a>

[Luna · 透明全身](before/luna.jpg) → [Aster · 肖像](before/aster.jpg) → [Kai · 半身](before/kai.jpg)

<a id="review-6"></a>

## 06 · 换装时镜头跳得远，场景差异主要靠调色

月港旅装切到月港近景，人物从全身变成大特写，中间帧还能看到上一套的下半身。环境已由紫转青，港口、屋顶和船的位置相同。

**建议**　同景别按眼睛或落脚点对齐。跨景别先淡出旧立绘再推近新立绘，保持背景连续。重要服装可配置独立场景，缺图时再沿用调色。

**如何确认**　全身切近景时没有明显双影，场景与主题色对应同一套形象。

<a href="before/luna.jpg"><img src="before/luna.jpg" alt="月港旅装" width="32%"></a> <a href="before/mix.jpg"><img src="before/mix.jpg" alt="切换定格在 115 ms" width="32%"></a> <a href="before/look.jpg"><img src="before/look.jpg" alt="月港近景" width="32%"></a>

[月港旅装](before/luna.jpg) → [切换定格在 115 ms](before/mix.jpg) → [月港近景](before/look.jpg)

<a id="review-7"></a>

## 07 · 英文名和称号会同时被截断

在 1280 × 720 的桌面窗口，Alexandria Nightingale 和较长的英文称号都出现省略号，性格也只露出开头。此时经历正文约 12.8 px。

**建议**　名字优先占一行，长称号移到第二行，时期选择仍放在右侧。正文最小字号建议 14 px，先收紧卡片内边距。保存提示移开底部操作区。

**如何确认**　该英文名可完整阅读，短名保留原有大标题层级，提示不遮挡编辑按钮。

<a href="before/long.jpg"><img src="before/long.jpg" alt="测试英文长名 · 1280 × 720" width="48%"></a> <a href="before/luna1280.jpg"><img src="before/luna1280.jpg" alt="短名对照 · 同一窗口" width="48%"></a>

[测试英文长名 · 1280 × 720](before/long.jpg) → [短名对照 · 同一窗口](before/luna1280.jpg)

<a id="review-8"></a>

## 08 · 归档成功，却看不全新写入的句子

将「港口最后一班渡船」归档后，详情页的经历最后一行只露出半截。归档「留给 Kai 的灯」后性格摘要只显示省略号。点卡片直接进入编辑，内容实际已保存。

**建议**　保留便当盒摘要，归档提示增加「查看写入处」。点摘要先展开阅读并标出新增段落，另留明确的编辑入口。

**如何确认**　归档后一次点击可读到完整原文，阅读过程中无需进入编辑表单。

<a href="before/ideas.jpg"><img src="before/ideas.jpg" alt="归档前 · 待归档列表" width="32%"></a> <a href="before/person.jpg"><img src="before/person.jpg" alt="归档后 · 性格与经历" width="32%"></a> <a href="before/editstory.jpg"><img src="before/editstory.jpg" alt="编辑页 · 内容已存入" width="32%"></a>

[归档前 · 待归档列表](before/ideas.jpg) → [归档后 · 性格与经历](before/person.jpg) → [编辑页 · 内容已存入](before/editstory.jpg)

<a id="review-9"></a>

## 09 · 只有一套形象，左右箭头却会打开上传表单

Kai 只有「默认形象」。点击「下一套」会打开「添加立绘」，与旁边加号的效果相同。

**建议**　单套时只显示当前名称和「＋ 添加立绘」。两套起显示切换箭头和序号，名称点开可预览所有形象。

**如何确认**　箭头只用于切换，添加入口始终可见。

<a href="before/kai.jpg"><img src="before/kai.jpg" alt="默认形象 · 左下角" width="48%"></a> <a href="before/solo.jpg"><img src="before/solo.jpg" alt="点下一套后" width="48%"></a>

[默认形象 · 左下角](before/kai.jpg) → [点下一套后](before/solo.jpg)

<a id="review-10"></a>

## 10 · 设定图翻页和返回会丢失筛选范围

筛选「服装」只剩一张，打开却显示 3 / 4，下一张是「侧颜」，返回后变为「全部」。从档案直接打开大图按 Esc，也会进入图集。

**建议**　记住打开大图时的来源、筛选和滚动位置。只在当前结果内翻页，单图隐藏方向键，关闭时原路返回。

**如何确认**　从档案来就回档案，从服装来就回服装。

<a href="before/filter.jpg"><img src="before/filter.jpg" alt="筛选后只有一张" width="32%"></a> <a href="before/filter2.jpg"><img src="before/filter2.jpg" alt="下一张进入侧颜" width="32%"></a> <a href="before/filter3.jpg"><img src="before/filter3.jpg" alt="返回后筛选重置" width="32%"></a>

[筛选后只有一张](before/filter.jpg) → [下一张进入侧颜](before/filter2.jpg) → [返回后筛选重置](before/filter3.jpg)

<a id="review-11"></a>

## 11 · 对话发出后，自己的上一句话立即消失

发送后输入框清空，角色台词先变成省略号，随后显示模拟回复。必须展开记录才能核对自己说了什么。记录抽屉滑入，关闭时下一帧就消失。

**建议**　在台词上方短暂显示一行低对比度的「我」和原句，等角色回复后收起。记录抽屉沿原路约 160 ms 滑出，并把焦点还给记录按钮。

**如何确认**　不打开历史就能核对刚发的内容，角色面部保持无遮挡，隐藏界面仍能保留草稿。

<a href="before/chat.jpg"><img src="before/chat.jpg" alt="主画面 · 只显示回复" width="48%"></a> <a href="before/hist.jpg"><img src="before/hist.jpg" alt="对话记录 · 可见双方原文" width="48%"></a>

[主画面 · 只显示回复](before/chat.jpg) → [对话记录 · 可见双方原文](before/hist.jpg)

<a id="review-12"></a>

## 12 · 没有封面的新角色需要更清晰的下一步

创建 Emily、Elliot、Elle，暂不上传封面。首页出现三个一样的 E，详情页也只用一个字母填充左半屏，右上角的小头像几乎无法区分。

**建议**　用不同的底色和星座纹样生成临时封面，保留名称。在详情左侧加「添加第一张立绘」，允许用户先写设定、稍后配图。

**如何确认**　同首字母的角色能凭外观区分，用户知道从哪里补图。

<a href="before/emptyhome.jpg"><img src="before/emptyhome.jpg" alt="首页 · 同首字母角色" width="48%"></a> <a href="before/empty.jpg"><img src="before/empty.jpg" alt="档案 · 尚未上传封面" width="48%"></a>

[首页 · 同首字母角色](before/emptyhome.jpg) → [档案 · 尚未上传封面](before/empty.jpg)

---

使用桌面 Chrome 和独立的示例数据。首页及档案覆盖 1280 × 720、1366 × 768、1440 × 900、1920 × 1080，其余流程主要使用 1440 × 900。对话采用本地模拟。动画定格用于观察构图和透明度，建议时长为设计参考。

交互版请在 GitHub 文件页面选择下载原始文件，再用浏览器打开。勾选只用于个人整理，不会提交任何数据。
