# server：必要的服务端与模型网关

仅实现确有必要的能力：本地推理接口与模型网关。全部接口只在本机 `127.0.0.1` 监听，不上传原始生理数据与对话原文，符合 `docs/development/数据与伦理说明.md` 的边界。

## 实现

`api.py` 基于标准库 `http.server` 实现五个接口，无第三方 web 框架依赖。

| 接口 | 方法 | 请求要点 | 作用 |
| --- | --- | --- | --- |
| `/api/health` | GET | 无 | 健康检查，返回特征名顺序与版本 |
| `/api/validation` | GET | 无 | 返回 WESAD 数据集规模与留一受试者验证指标 |
| `/api/predict` | POST | `features` 15 维数组，或 `hr`/`hrv`/`eda`/`temp` 四个简化字段，另可带 `contextTags`、`weather`、`lowEnergy`、`threshold` | 计算压力概率、状态描述与归因候选 |
| `/api/recommend` | POST | `pressureProbability`、`contextTags`、`lowEnergy` | 返回主层级与四个排序方案 |
| `/api/feedback` | POST | `plan`、`accept`、`star`、`completed`、`improvement` | 更新偏好权重并返回更新前后均值 |

请求与返回结构见 `data/schemas/state_explanation.json`、`data/schemas/suggestion.json`。字段缺失时按 `E_DATA_MISSING` 语义返回可读错误，不返回堆栈。

## 启动

```powershell
python scripts/run_backend.py --mode serve
```

默认 `http://127.0.0.1:8765`。接口自检：

```powershell
python scripts/run_backend.py --mode httptest
```
