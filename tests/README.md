# tests：测试与验证

存放算法自测、接口冒烟测试与手表端界面冒烟测试。测试按 `docs/testing/测试与验收计划.md` 的层次划分，结果记录写入 `docs/testing/测试记录.md`。

| 文件 | 层次 | 内容 |
| --- | --- | --- |
| `test_backend.py` | 算法 + 接口 | `run_selftest` 五项断言：样本压力概率过阈、线索充分时不再追问、推荐返回四个方案、反馈提升偏好、验证指标可读取且口径正确；`run_http_test` 起本地服务并逐一请求五个接口 |
| `watch-ui-smoke.cjs` | 手表端界面 | 基于 Playwright 打开 `app/preview.html`，检查四个导航与关键页面元素 |

## 运行

```powershell
python scripts/run_backend.py --mode selftest
python scripts/run_backend.py --mode httptest
node tests/watch-ui-smoke.cjs
```

界面冒烟需要先安装 Playwright 与其浏览器依赖，算法与接口测试只依赖项目 `.venv`。
