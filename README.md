# SunPath / 心晴轨迹

> 面向 OPPO 手表的大学生情绪调节与积极体验探索系统
> 当前成果：可演示的手表端交互原型 + 可在公开数据集上离线复现的状态识别算法

本项目以团队仓库 SunPath 为主体。手表端软件、文档体系与目录约定由团队共同维护；算法与数据集验证部分（`algorithm/`、`server/`、`scripts/`、`tests/`）在 WESAD 公开数据集上完成了实现与实测。

## 当前进度

项目已经从文档方案进入"手表端交互原型加算法验证"阶段。

- 手表端源码位于 [`app/`](app/README.md)，可直接打开 [`app/preview.html`](app/preview.html) 查看和操作；
- 算法实现位于 [`algorithm/`](algorithm/README.md)，已完成 WESAD 留一受试者验证，结果见 [`docs/testing/测试记录.md`](docs/testing/测试记录.md)；
- 验证看板位于 [`demo/validation-dashboard.html`](demo/validation-dashboard.html)，单文件离线，双击即开。
- 在线直接浏览（推荐，仓库代码视图打不开大文件）：<https://wang-xinmiao.github.io/SunPath/demo/validation-dashboard.html>

当前原型包含：

- 注册、登录和首次使用引导；
- 心率、HRV、血氧、压力、睡眠、呼吸、生理周期等生理数据总览，并根据性别显示周期数据；
- 异常生理数据自动提示、可能状态和改进意见；
- 语音倾诉、情境摘要、情绪记录与个性化分析；
- 跑步、唱歌、冥想等用户偏好和登录信息；
- 用户匿名分享有效缓解方法并进入推荐数据；
- 三个分层调节方案和自定义倒计时时长；
- 呼吸、散步等放松计时；
- 呼吸圆环节律、文字提示和焦虑事件文字/语音输入；
- 本周轨迹和简短复盘；
- 状态、对话、轨迹、我的四项手表导航；
- 42 mm、46 mm、圆表和深浅主题适配。

## 算法与数据集验证

### 做了什么

从 WESAD 腕部原始信号出发，完成"信号到压力概率"的完整链路，并用手表端与接口共用同一套特征顺序和判定逻辑。

```
WESAD pkl
  → 窗口划分（60 秒窗 / 30 秒步长 / 标签纯度不低于 85%）
  → 心搏间期清洗（0.4 至 1.5 秒生理区间 + 偏离中位数 30% 剔除）
  → 15 维特征（皮电、皮温、心率、心率变异性、体动）
  → 留一受试者交叉验证
  → 压力概率、归因候选、三层建议排序、偏好更新
```

### 实测结果

15 名受试者、1323 个有效窗口（压力 295 / 非压力 1028），全部指标来自留一受试者样本外预测。

| 口径 | 准确率 | 宏平均 F1 | 压力精确率 | 压力召回率 | ROC-AUC | 压力漏报 |
| --- | --- | --- | --- | --- | --- | --- |
| 逻辑回归 · 心搏清洗后（主口径） | 91.99% | 0.8901 | 77.88% | 89.49% | 0.9675 | 31 |
| 逻辑回归 · 原始 HRV 特征（对照） | 91.84% | 0.8901 | 76.19% | 92.20% | 0.9701 | 23 |
| 随机森林 · 清洗后特征（对照） | 90.40% | 0.8639 | 77.10% | 81.02% | 0.9425 | 56 |

其他结果：逐受试者准确率均值 91.96%，标准差 8.15%，95% 区间 87.84% 至 96.09%；三分类（平静/压力较高/放松）准确率 69.08%，宏 F1 0.6529。

### 怎么复现

```powershell
python scripts/train_wesad.py
python scripts/run_backend.py --mode selftest
python scripts/run_backend.py --mode httptest
python scripts/build_verify_page.py
```

整套流程在本机约 45 秒完成，结果写入 `outputs/wesad_v2/`。数据集需自行获取，见 [`data/datasets/WESAD.md`](data/datasets/WESAD.md)。

### 结论口径

- 指标证明"腕部生理信号区分压力与非压力"这条链路可用，不证明临床诊断能力；
- 实验室压力（公开演讲、心算）与大学生日常学业压力不等价，落地后仍需校园数据做域适配与个人基线校准；
- 三分类精度不足以支撑细粒度情绪判断，产品中仅作为对话澄清的辅助线索；
- 部署模型与验证指标严格分开：接口返回的是全量数据拟合的部署模型概率，指标来自交叉验证，两者不可混用。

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

## 目录结构

```text
SunPath/
├── app/          手表端软件与交互预览
├── algorithm/    生理特征、状态识别、归因与推荐算法
├── server/       本地推理接口与模型网关
├── data/         字段约束（schemas）与数据集说明
├── scripts/      训练、构建与服务启动脚本
├── tests/        算法自测、接口冒烟与界面冒烟
├── demo/         数据集验证看板与演示材料
├── docs/         申报、需求、设计、伦理、测试与交付文档
├── assets/       品牌与说明图片
├── outputs/      训练与测试结果（不进入 Git）
├── legacy/       历史版本归档（不进入 Git，见 legacy/README.md）
│   ├── 第一代_单文件版/
│   ├── 第二代_后端包/
│   ├── 旧训练脚本/
│   └── 旧结果_v1/
├── WESAD/        原始数据集（不进入 Git）
├── index.html    Pages 入口，跳转到手表端预览
└── requirements.txt
```

## 核心文档

| 文档 | 用途 |
| --- | --- |
| [项目申报书](docs/项目申报书.md) | 项目背景、创新点、技术方案、成果与计划 |
| [需求规格说明](docs/需求规格说明.md) | 用户需求、功能范围和验收口径 |
| [系统设计说明](docs/design/系统设计说明.md) | 总体架构、模块边界和数据流 |
| [数据字典](docs/design/数据字典.md) | 字段类型与枚举约定 |
| [接口设计](docs/design/接口设计.md) | 模块边界、接口草案与错误码 |
| [测试与验收计划](docs/testing/测试与验收计划.md) | 测试策略、指标和风险验证 |
| [测试记录](docs/testing/测试记录.md) | 本轮算法与接口实测用例、问题与边界 |
| [数据与伦理说明](docs/development/数据与伦理说明.md) | 隐私、同意、非医疗边界和数据原则 |
| [最终成果清单](docs/deliverables/最终成果清单.md) | 软件及配套材料的交付标准 |
| [WESAD 数据集说明](data/datasets/WESAD.md) | 来源、标签、采样率与本地存放约定 |
| [算法说明](algorithm/README.md) | 特征口径、清洗规则、模型与推荐逻辑 |

## 竞赛配套材料

| 文件 | 内容 |
| --- | --- |
| [`docs/deliverables/心晴轨迹_WESAD验证与功能测评报告.docx`](docs/deliverables/) | 数据集验证、指标对照、功能测评与问题清单 |
| `demo/validation-dashboard.html` | 现场展示用的验证看板 |
| [`legacy/README.md`](legacy/README.md) | 历史版本对照表，说明每份归档被现在哪个模块取代 |

## 团队

申报团队：闫竞文、王馨淼、周一、朱鑫悦
指导教师：宋原
