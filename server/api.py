import json
from http.server import BaseHTTPRequestHandler

from algorithm.config import FEATURE_NAMES
from algorithm.utils import log


def make_handler(engine, results_path):
    class Handler(BaseHTTPRequestHandler):
        def send_json(self, status, payload):
            encoded = json.dumps(payload, ensure_ascii=False).encode('utf-8')
            self.send_response(status)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(encoded)))
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.end_headers()
            self.wfile.write(encoded)

        def do_OPTIONS(self):
            self.send_json(200, {'ok': True})

        def do_GET(self):
            try:
                if self.path == '/api/health':
                    self.send_json(200, {'ok': True, 'service': '心晴轨迹本地算法与推荐后端', 'modelFeatures': FEATURE_NAMES})
                elif self.path == '/api/validation':
                    self.send_json(200, engine.validation_summary(results_path))
                else:
                    self.send_json(404, {'ok': False, 'error': '未找到接口'})
            except Exception as exc:
                self.send_json(500, {'ok': False, 'error': str(exc)})

        def do_POST(self):
            try:
                length = int(self.headers.get('Content-Length', '0'))
                raw = self.rfile.read(length).decode('utf-8') if length else '{}'
                body = json.loads(raw) if raw else {}
                if self.path == '/api/predict':
                    self.send_json(200, engine.infer(body))
                elif self.path == '/api/recommend':
                    self.send_json(200, engine.recommend(body))
                elif self.path == '/api/feedback':
                    self.send_json(200, engine.feedback(body))
                else:
                    self.send_json(404, {'ok': False, 'error': '未找到接口'})
            except Exception as exc:
                self.send_json(400, {'ok': False, 'error': str(exc)})

        def log_message(self, fmt, *args):
            log('HTTP ' + (fmt % args))
    return Handler
