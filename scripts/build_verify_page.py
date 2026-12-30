import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import json
import re

TEMPLATE = ROOT / 'algorithm' / 'verify_template.html'
DATA_FILE = ROOT / 'outputs' / 'wesad_v2' / 'validation_results.json'
OUT = ROOT / 'demo' / 'validation-dashboard.html'
PER_SUBJECT = 16
KEEP = ('s', 't', 'l', 'p', 'hr', 'hrv', 'sdnn', 'hrRaw', 'sdnnRaw', 'ibiKeep', 'eda', 'temp', 'accStd', 'purity', 'f', 'es', 'hs')


def spread(rows, count):
    if len(rows) <= count:
        return list(rows)
    step = len(rows) / count
    return [rows[int(i * step)] for i in range(count)]


def sample_windows(windows):
    groups = defaultdict(list)
    for item in windows:
        groups[item['s']].append(item)
    picked = []
    half = PER_SUBJECT // 2
    for subject in sorted(groups, key=lambda value: int(value[1:])):
        rows = sorted(groups[subject], key=lambda item: item['t'])
        picked.extend(spread([item for item in rows if item['l'] == 2], half))
        picked.extend(spread([item for item in rows if item['l'] != 2], half))
    picked.sort(key=lambda item: (int(item['s'][1:]), item['t']))
    return picked


def build_payload(result):
    out = {k: v for k, v in result.items() if k != 'foldModels'}
    source = result['windows']
    out['windows'] = [
        {'s': w['s'], 't': w['t'], 'l': w['l'], 'p': round(float(w['p']), 4),
         'p1': round(float(w['p1']), 4), 'rp': round(float(w['rp']), 4)}
        for w in source
    ]
    replay = []
    for w in sample_windows(source):
        row = {k: w[k] for k in KEEP}
        row['f'] = [round(float(v), 3) for v in w['f']]
        row['es'] = [round(float(v), 2) for v in w['es']]
        row['hs'] = [round(float(v), 1) for v in w['hs']]
        replay.append(row)
    out['replay'] = replay
    out['replaySample'] = {
        'count': len(replay),
        'perSubject': PER_SUBJECT,
        'rule': '每名受试者按时间等间隔抽取压力 8 个、非压力 8 个用于回放，全部指标仍按 1323 个窗口全量计算',
    }
    return out


payload_obj = build_payload(json.loads(DATA_FILE.read_text(encoding='utf-8')))
payload = json.dumps(payload_obj, ensure_ascii=False, separators=(',', ':'))
payload = re.sub(r'\},\{', '},\n{', payload)
template = TEMPLATE.read_text(encoding='utf-8')
if '__EMBED_DATA__' not in template:
    raise SystemExit('模板缺少占位符 __EMBED_DATA__')
html = template.replace('__EMBED_DATA__', payload)
OUT.write_text(html, encoding='utf-8')
longest = max(len(line) for line in html.splitlines())
print(str(OUT), OUT.stat().st_size, 'bytes', 'payload', len(payload), 'fullWindows', len(payload_obj['windows']), 'replay', len(payload_obj['replay']), 'maxLine', longest, 'lines', html.count('\n') + 1)
