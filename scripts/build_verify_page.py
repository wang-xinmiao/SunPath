import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import json

TEMPLATE = ROOT / 'algorithm' / 'verify_template.html'
DATA_FILE = ROOT / 'outputs' / 'wesad_v2' / 'validation_results.json'
OUT = ROOT / 'demo' / '数据集验证看板.html'

result = json.loads(DATA_FILE.read_text(encoding='utf-8'))
payload = json.dumps(result, ensure_ascii=False, separators=(',', ':'))
template = TEMPLATE.read_text(encoding='utf-8')
if '__EMBED_DATA__' not in template:
    raise SystemExit('模板缺少占位符 __EMBED_DATA__')
html = template.replace('__EMBED_DATA__', payload)
OUT.write_text(html, encoding='utf-8')
print(str(OUT), OUT.stat().st_size, 'bytes', 'payload', len(payload))
