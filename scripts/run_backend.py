import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import argparse
import json
from http.server import ThreadingHTTPServer

from algorithm.training import run as run_training
from algorithm.engine import XinqingBackend
from algorithm.utils import log
from server.api import make_handler
from tests.test_backend import run_http_test, run_selftest


def main():
    parser = argparse.ArgumentParser(description='心晴轨迹 WESAD 训练验证、本地推理、三层推荐与偏好学习后端')
    parser.add_argument('--mode', choices=['train', 'serve', 'selftest', 'httptest'], default='selftest')
    parser.add_argument('--data', default=str(ROOT / 'WESAD'))
    parser.add_argument('--out-dir', default=str(ROOT / 'outputs' / 'wesad_v2'))
    parser.add_argument('--model', default='')
    parser.add_argument('--results', default='')
    parser.add_argument('--state-file', default='')
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--port', type=int, default=8765)
    args = parser.parse_args()
    output_dir = Path(args.out_dir)
    model_path = args.model or str(output_dir / 'model_weights.json')
    results_path = args.results or str(output_dir / 'validation_results.json')
    state_path = args.state_file or str(output_dir / 'preference_state.json')
    if args.mode == 'train':
        run_training(args.data, output_dir)
    elif args.mode == 'selftest':
        summary = run_selftest(model_path, results_path, state_path)
        output_dir.mkdir(parents=True, exist_ok=True)
        with open(output_dir / 'algorithm_selftest.json', 'w', encoding='utf-8') as handle:
            json.dump(summary, handle, ensure_ascii=False, indent=2)
    elif args.mode == 'httptest':
        summary = run_http_test(model_path, results_path, state_path, args.port)
        output_dir.mkdir(parents=True, exist_ok=True)
        with open(output_dir / 'http_smoke_test.json', 'w', encoding='utf-8') as handle:
            json.dump(summary, handle, ensure_ascii=False, indent=2)
    else:
        if not Path(model_path).exists():
            raise FileNotFoundError(f'模型文件不存在，请先执行 train：{model_path}')
        engine = XinqingBackend(model_path, state_path)
        server = ThreadingHTTPServer((args.host, args.port), make_handler(engine, results_path))
        log(f'后端服务已启动：http://{args.host}:{args.port}（按 Ctrl+C 停止）')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            log('收到停止指令，服务关闭')
        finally:
            server.server_close()


if __name__ == '__main__':
    main()
