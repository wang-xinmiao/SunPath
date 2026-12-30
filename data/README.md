# data：数据结构、样例与数据集说明

仓库只提交数据字典、字段约束、合成样例、脱敏样例、处理流程和公开数据集获取说明。不得提交未经授权的个人健康数据、对话原文、密钥或身份信息。原始数据集与训练输出均不进入 Git。

## 结构

```text
data/
├── schemas/                 字段与格式约束
│   ├── feature_vector.json  15 维生理特征顺序、单位与含义
│   ├── state_explanation.json  状态解释输出结构与非医疗边界
│   └── suggestion.json      建议排序与反馈更新的结构
└── datasets/
    └── WESAD.md             公开数据集的来源、口径与本地存放约定
```

## 与数据字典的关系

`docs/design/数据字典.md` 描述产品层面的记录结构（生理时序、情绪记录、情境记忆、状态解释、建议反馈）。`data/schemas/` 描述算法层与接口层的机器可校验结构，两者保持一致：状态枚举沿用 `high_arousal/fatigue/low_energy/stable/unknown`，建议类别沿用 `calm/restructure/explore`，情境类型沿用 `study/relation/family/health/schedule/other`。
