import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import argparse

from algorithm.training import run

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='WESAD 留一受试者验证（清洗后特征主口径 + 原始特征对照）')
    parser.add_argument('--data', default=str(ROOT / 'WESAD'))
    parser.add_argument('--out-dir', default=str(ROOT / 'outputs' / 'wesad_v2'))
    args = parser.parse_args()
    Path(args.out_dir).mkdir(parents=True, exist_ok=True)
    run(args.data, args.out_dir)
