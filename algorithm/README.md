# algorithm：状态识别、解释支持与推荐算法

本目录已从"仅定义职责"进入实现阶段，存放生理特征工程、压力状态识别、归因候选、建议排序与偏好学习。全部模块可用公开数据集离线评估，不依赖在线服务。

## 文件与职责

| 文件 | 职责 |
| --- | --- |
| `config.py` | 特征名顺序、采样率、窗口与清洗参数、九条干预方案目录 |
| `utils.py` | 日志、逻辑回归概率计算 |
| `features.py` | WESAD 读取、窗口划分、IBI 清洗、15 维特征提取 |
| `metrics.py` | 二分类指标、模型参数序列化 |
| `training.py` | 留一受试者交叉验证、主口径与对照口径、模型权重与逐窗口结果输出 |
| `engine.py` | 推理、归因候选、澄清提问、三层建议排序、Beta 偏好更新 |
| `verify_template.html` | 数据集验证看板的模板，由 `scripts/build_verify_page.py` 注入数据 |

## 特征口径

共 15 维，顺序由 `data/schemas/feature_vector.json` 约束。

- 基础 12 维：EDA 均值、标准差、斜率、一阶差分；皮温均值、标准差、首尾差；心率均值、SDNN、RMSSD；三轴加速度强度与差分；
- 新增 3 维：pNN50、皮电反应频次（EDA 相位分量峰个数）、EDA 相位分量均值；
- 窗口 60 秒、步长 30 秒，只保留主标签占比不低于 85% 的窗口。

## 心搏清洗

EDA、皮温、加速度直接求统计量；心率与 HRV 依赖从 BVP 检测心搏间期，漏检会把长间隔误当作心率变异，使 SDNN、RMSSD 明显偏大。处理分两步：

1. 按 0.4 至 1.5 秒的生理区间筛掉不可能的间期；
2. 以窗口内间期中位数为基准，剔除偏离超过 30% 的间期；清洗后不足 8 个时退回原序列并在结果中标记。

清洗结果写入 `validation_results.json` 的 `dataset.meanIbiKeep`，全数据集平均保留 82.1% 的间期。

## 状态识别

部署模型为标准化加逻辑回归，输出压力概率；判定阈值默认 0.5，可在接口与看板中调整。验证指标一律来自留一受试者样本外预测，不使用部署模型在训练集上的表现。

## 归因与建议

`engine.infer` 输出压力概率、生理状态描述、归因候选（含置信度与依据）、线索不足时的澄清提问和非医疗声明。`engine.recommend` 按压力概率与情境标签确定主层级，再按基础分加历史偏好均值排序，返回四个方案并给出排序理由。`engine.feedback` 用采纳、星级、完成、改善四项计算奖励，按 Beta 分布更新偏好均值。

## 离线评估

```powershell
python scripts/train_wesad.py
python scripts/run_backend.py --mode selftest
```

结果写入 `outputs/wesad_v2/`，看板由 `python scripts/build_verify_page.py` 生成到 `demo/validation-dashboard.html`。
