# SunPath / 心晴轨迹

> 面向 OPPO 手表的大学生情绪调节与积极体验探索系统
> 预计成果：可安装、可演示、可测试的智能手表软件

## 当前进度

项目已经从文档方案进入“手表端交互原型”阶段。源码位于 [`app/`](app/README.md)，可以直接打开 [`app/preview.html`](app/preview.html) 查看和操作实际界面。

当前原型包含：

- 心率、HRV、血氧、压力、睡眠、生理周期等生理数据总览；
- 异常生理数据自动提示、可能状态和改进意见；
- 语音倾诉、情境摘要、情绪记录与个性化分析；
- 跑步、唱歌、冥想等用户偏好和登录信息；
- 三个分层调节方案；
- 呼吸、散步等放松计时；
- 本周轨迹和简短复盘；
- 状态、对话、轨迹、我的四项手表导航；
- 42 mm、46 mm、圆表和深浅主题适配。

## 在 GitHub 上在线预览

GitHub 的文件页面只能查看源码，不能直接运行软件。启用 GitHub Pages 后，可使用浏览器在线打开：

[https://wang-xinmiao.github.io/SunPath/](https://wang-xinmiao.github.io/SunPath/)

首次启用方法：

1. 打开 [Settings → Pages](https://github.com/wang-xinmiao/SunPath/settings/pages)；
2. Build and deployment 选择 **Deploy from a branch**；
3. Branch 选择 `main`，目录选择 `/ (root)`；
4. 点击 Save；
5. 等待约一分钟，再打开上面的预览链接。

GitHub Pages 是公开网页，任何人都可以通过链接查看此交互原型。

## 手表端软件

预览入口：[`app/preview.html`](app/preview.html)
源代码：[`app/watch/index.html`](app/watch/index.html)
适配说明：[`docs/design/OPPO手表端适配说明.md`](docs/design/OPPO手表端适配说明.md)

OPPO 不同代手表系统不同，最终原生安装包需要在确认具体型号、系统版本和传感器接口后落地。当前原型用于冻结页面逻辑、信息优先级和交互流程。

## 项目要解决什么

大学生的情绪困扰往往不是单一事件造成的。SunPath 将三类信息放进同一条闭环：

1. 智能手表数据描述心率、HRV、睡眠和活动趋势；
2. AI 对话获取近期事件、日程和偏好；
3. 用户对建议的采纳、完成和评价形成反馈；
4. 系统据此解释状态、推荐具体行动，并持续优化个人偏好。

系统定位为日常情绪觉察与自我管理辅助软件，不提供心理诊断、治疗或紧急救援服务。

## 核心文档

| 文档 | 用途 |
| --- | --- |
| [项目申报书](docs/项目申报书.md) | 项目背景、创新点、技术方案、成果与计划 |
| [OPPO 手表端适配说明](docs/design/OPPO手表端适配说明.md) | 设备适配、页面原则和原生落地路径 |
| [需求规格说明](docs/需求规格说明.md) | 用户需求、功能范围和验收口径 |
| [系统设计说明](docs/design/系统设计说明.md) | 总体架构、模块边界和数据流 |
| [测试与验收计划](docs/testing/测试与验收计划.md) | 测试策略、指标和风险验证 |
| [数据与伦理说明](docs/development/数据与伦理说明.md) | 隐私、同意、非医疗边界和数据原则 |
| [最终成果清单](docs/deliverables/最终成果清单.md) | 软件及配套材料的交付标准 |

## 团队

申报团队：闫竞文、王馨淼、周一、朱鑫悦
指导教师：宋原
