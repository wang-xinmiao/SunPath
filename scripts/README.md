# scripts：数据处理与构建脚本

存放数据处理、训练评估、看板构建与后端启动脚本。脚本不含密钥、不写死真实用户数据，路径默认从项目根推导。

| 脚本 | 作用 | 主要参数 |
| --- | --- | --- |
| `train_wesad.py` | 读取 WESAD 目录，做留一受试者验证，输出模型权重、指标与逐窗口结果 | `--data`（默认 `WESAD`）、`--out-dir`（默认 `outputs/wesad_v2`） |
| `run_backend.py` | 统一后端入口，四种模式：`train`、`selftest`、`httptest`、`serve` | `--mode`、`--port`、`--out-dir` |
| `build_verify_page.py` | 把验证结果注入模板，生成 `demo/validation-dashboard.html` | 无 |
| `explore_features.py` | 统计特征分布，用于回看清洗阈值是否合理 | 无 |

## 常用命令

```powershell
python scripts/train_wesad.py
python scripts/run_backend.py --mode selftest
python scripts/run_backend.py --mode httptest
python scripts/run_backend.py --mode serve
python scripts/build_verify_page.py
```

脚本通过 `sys.path` 引导把项目根加入模块搜索路径，因此在任意工作目录执行均可；VSCode 可用 `.vscode/launch.json` 的四个调试配置。
