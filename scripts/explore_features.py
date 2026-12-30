import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import re
from pathlib import Path

import numpy as np

from algorithm.config import FEATURE_NAMES
from algorithm.features import extract_subject_file
from algorithm.utils import log

DATA_DIR = Path(r'D:\心晴轨迹竞赛项目\WESAD')
OUT_DIR = Path(r'D:\心晴轨迹竞赛项目\outputs\wesad_v2')
OUT_DIR.mkdir(parents=True, exist_ok=True)


def main():
    paths = sorted(DATA_DIR.rglob('S*.pkl'), key=lambda p: int(re.search(r'S(\d+)\.pkl$', p.name).group(1)))
    log(f'发现受试者文件 {len(paths)} 个')
    all_x, all_rec = [], []
    for path in paths:
        x_part, rec_part = extract_subject_file(path)
        all_x.extend(x_part)
        all_rec.extend(rec_part)
    X = np.asarray(all_x, dtype=float)
    y = np.asarray([r['label'] for r in all_rec])
    s = np.asarray([r['subject'] for r in all_rec])
    np.savez_compressed(OUT_DIR / 'features.npz', X=X, y=y, s=s)
    log(f'特征矩阵 {X.shape}，已保存 features.npz')
    print('== 特征分位数 ==')
    for i, name in enumerate(FEATURE_NAMES):
        q = np.percentile(X[:, i], [0, 1, 5, 50, 95, 99, 100])
        print(f'{name:12s} min={q[0]:12.3f} p1={q[1]:10.3f} p5={q[2]:10.3f} med={q[3]:10.3f} p95={q[4]:10.3f} p99={q[5]:10.3f} max={q[6]:12.3f}')
    acc = X[:, FEATURE_NAMES.index('acc_std')]
    print('acc_std 分位 50/75/90/95/97/99/99.5/max =', np.percentile(acc, [50, 75, 90, 95, 97, 99, 99.5, 100]).round(4))
    print('sdnn   分位 50/90/95/99/99.5/max =', np.percentile(X[:, FEATURE_NAMES.index('hr_sdnn')], [50, 90, 95, 99, 99.5, 100]).round(1))
    print('rmssd  分位 50/90/95/99/99.5/max =', np.percentile(X[:, FEATURE_NAMES.index('hr_rmssd')], [50, 90, 95, 99, 99.5, 100]).round(1))
    print('eda    分位 50/95/99/99.9/max =', np.percentile(X[:, FEATURE_NAMES.index('eda_mean')], [50, 95, 99, 99.9, 100]).round(3))
    print('temp   分位 0/1/50/99/100 =', np.percentile(X[:, FEATURE_NAMES.index('temp_mean')], [0, 1, 50, 99, 100]).round(2))
    for label in [1, 2, 3, 4]:
        m = y == label
        print(f'label={label} n={int(m.sum()):4d} acc_std中位={np.median(acc[m]):.4f} sdnn中位={np.median(X[m, FEATURE_NAMES.index("hr_sdnn")]):7.1f} rmssd中位={np.median(X[m, FEATURE_NAMES.index("hr_rmssd")]):7.1f}')
    print('受试者窗口数：', {k: int(v) for k, v in zip(*np.unique(s, return_counts=True))})


if __name__ == '__main__':
    main()
