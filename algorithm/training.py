import csv
import json
import re
import sys
import time
from datetime import datetime
from pathlib import Path

import numpy as np
import scipy
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, roc_curve
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from algorithm.config import FEATURE_NAMES, IBI_OUTLIER_RATIO, PURITY_MIN, STEP_SEC, WIN_SEC
from algorithm.features import extract_subject_file
from algorithm.metrics import binary_metrics, standardized_model_payload
from algorithm.utils import log

V2_COLS = list(range(15))
V1_COLS = [0, 1, 2, 3, 4, 5, 6, 15, 16, 17, 10, 11]


def loso_binary(X, y_binary, subjects, subject_ids):
    oof = np.zeros(len(y_binary))
    fold_models = {}
    per_subject = []
    for held_out in subject_ids:
        test_mask = subjects == held_out
        train_mask = ~test_mask
        pipeline = make_pipeline(StandardScaler(), LogisticRegression(alpha=1.0, class_weight='balanced', max_iter=2000))
        pipeline.fit(X[train_mask], y_binary[train_mask])
        prob = pipeline.predict_proba(X[test_mask])[:, 1]
        oof[test_mask] = prob
        fold_models[held_out] = standardized_model_payload(pipeline)
        summary = binary_metrics(y_binary[test_mask], (prob >= 0.5).astype(int), prob)
        summary.update({'subject': held_out, 'n': int(np.sum(test_mask)), 'stressN': int(np.sum(y_binary[test_mask] == 1))})
        per_subject.append(summary)
        log(f'  {held_out}: Accuracy={summary["accuracy"]:.4f} MacroF1={summary["macroF1"]:.4f} 压力召回={summary["recall"]:.4f} AUC={summary["auc"]}')
    return oof, fold_models, per_subject


def loso_random_forest(X, y_binary, subjects, subject_ids):
    oof = np.zeros(len(y_binary))
    for held_out in subject_ids:
        test_mask = subjects == held_out
        train_mask = ~test_mask
        model = RandomForestClassifier(n_estimators=150, max_depth=8, min_samples_leaf=4, class_weight='balanced_subsample', n_jobs=-1, random_state=42)
        model.fit(X[train_mask], y_binary[train_mask])
        oof[test_mask] = model.predict_proba(X[test_mask])[:, 1]
    return oof


def loso_three_class(X, y, subjects, subject_ids):
    mask = y != 4
    X3, y3, s3 = X[mask], y[mask], subjects[mask]
    prob = np.zeros((len(y3), 3))
    for held_out in subject_ids:
        train_mask = s3 != held_out
        test_mask = s3 == held_out
        pipeline = make_pipeline(StandardScaler(), LogisticRegression(alpha=1.0, class_weight='balanced', max_iter=2000))
        pipeline.fit(X3[train_mask], y3[train_mask])
        prob[test_mask] = pipeline.predict_proba(X3[test_mask])
    pred = np.array([1, 2, 3])[np.argmax(prob, axis=1)]
    return {
        'accuracy': round(float(accuracy_score(y3, pred)), 4),
        'macroF1': round(float(f1_score(y3, pred, average='macro')), 4),
        'confusion': confusion_matrix(y3, pred, labels=[1, 2, 3]).tolist(),
        'labels': {'1': '平静', '2': '压力较高', '3': '放松'},
        'n': int(len(y3))
    }


def run(data_dir, output_dir):
    data_dir = Path(data_dir)
    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)
    total_start = time.time()
    paths = sorted(data_dir.rglob('S*.pkl'), key=lambda p: int(re.search(r'S(\d+)\.pkl$', p.name).group(1)))
    log(f'数据集目录：{data_dir}，受试者 {len(paths)} 名')
    all_x, all_rec = [], []
    for path in paths:
        x_part, rec_part = extract_subject_file(path)
        all_x.extend(x_part)
        all_rec.extend(rec_part)
    X15 = np.asarray(all_x, dtype=float)
    y = np.asarray([r['label'] for r in all_rec])
    subjects = np.asarray([r['subject'] for r in all_rec])
    subject_ids = sorted(set(subjects), key=lambda value: int(value[1:]))
    X2 = X15[:, V2_COLS]
    X1 = X15[:, V1_COLS]
    y_binary = (y == 2).astype(int)
    log(f'特征矩阵 {X15.shape}，二分类样本 {len(y_binary)}（压力 {int(y_binary.sum())} / 非压力 {int((y_binary == 0).sum())}）')
    log('留一受试者交叉验证：清洗后特征（v2 主口径）')
    oof2, fold_models, per_subject = loso_binary(X2, y_binary, subjects, subject_ids)
    lr2 = binary_metrics(y_binary, (oof2 >= 0.5).astype(int), oof2)
    log('留一受试者交叉验证：原始 HRV 特征（v1 对照）')
    oof1, _, _ = loso_binary(X1, y_binary, subjects, subject_ids)
    lr1 = binary_metrics(y_binary, (oof1 >= 0.5).astype(int), oof1)
    log('随机森林对照（清洗后特征）')
    rf_oof2 = loso_random_forest(X2, y_binary, subjects, subject_ids)
    rf2 = binary_metrics(y_binary, (rf_oof2 >= 0.5).astype(int), rf_oof2)
    three = loso_three_class(X2, y, subjects, subject_ids)
    log(f'三分类：accuracy={three["accuracy"]} macroF1={three["macroF1"]}')
    final_scaler = StandardScaler().fit(X2)
    final_clf = LogisticRegression(alpha=1.0, class_weight='balanced', max_iter=2000).fit(final_scaler.transform(X2), y_binary)
    final_model = {
        'mean': [round(float(v), 6) for v in final_scaler.mean_],
        'scale': [round(float(v), 6) for v in final_scaler.scale_],
        'coef': [round(float(v), 6) for v in final_clf.coef_[0]],
        'intercept': round(float(final_clf.intercept_[0]), 6)
    }
    rf_full = RandomForestClassifier(n_estimators=200, max_depth=8, min_samples_leaf=4, class_weight='balanced_subsample', n_jobs=-1, random_state=42).fit(X2, y_binary)
    importance = [{'name': FEATURE_NAMES[i], 'value': round(float(rf_full.feature_importances_[i]), 4)} for i in range(len(FEATURE_NAMES))]
    importance.sort(key=lambda item: -item['value'])
    fpr, tpr, _ = roc_curve(y_binary, oof2)
    pick = np.linspace(0, len(fpr) - 1, min(80, len(fpr))).astype(int)
    folds = np.array([item['accuracy'] for item in per_subject], dtype=float)
    ci_low = float(folds.mean() - 1.96 * folds.std(ddof=1) / np.sqrt(len(folds)))
    ci_high = float(folds.mean() + 1.96 * folds.std(ddof=1) / np.sqrt(len(folds)))
    windows = []
    for i, meta in enumerate(all_rec):
        windows.append({
            's': meta['subject'], 't': meta['start'], 'l': meta['label'],
            'p': round(float(oof2[i]), 4), 'rp': round(float(rf_oof2[i]), 4), 'p1': round(float(oof1[i]), 4),
            'f': [round(float(v), 5) for v in X2[i]],
            'hr': meta['hr'], 'hrv': meta['hrv'], 'sdnn': meta['sdnn'],
            'hrRaw': meta['hrRaw'], 'sdnnRaw': meta['sdnnRaw'], 'ibiKeep': meta['ibiKeep'],
            'eda': meta['eda'], 'temp': meta['temp'], 'accStd': meta['accStd'],
            'es': meta['edaSeries'], 'hs': meta['hrSeries'], 'purity': meta['purity']
        })
    keep_ratios = [meta['ibiKeep'] for meta in all_rec]
    result = {
        'dataset': {
            'name': 'WESAD', 'subjects': len(subject_ids), 'subjectIds': subject_ids,
            'windows': int(len(y)), 'stressWindows': int(y_binary.sum()), 'nonStressWindows': int((y_binary == 0).sum()),
            'labelCounts': {str(code): int(np.sum(y == code)) for code in [1, 2, 3, 4]},
            'windowSec': WIN_SEC, 'stepSec': STEP_SEC, 'purityThreshold': PURITY_MIN,
            'ibiOutlierRatio': IBI_OUTLIER_RATIO,
            'meanIbiKeep': round(float(np.mean(keep_ratios)), 4),
            'featureNames': FEATURE_NAMES, 'seed': 42, 'source': str(data_dir)
        },
        'environment': {
            'python': sys.version.split()[0], 'numpy': np.__version__, 'scipy': scipy.__version__,
            'scikitLearn': sklearn.__version__, 'generatedAt': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        },
        'lr': lr2, 'lrRaw': lr1, 'rf': rf2, 'threeClass': three,
        'foldModels': fold_models, 'finalModel': final_model, 'perSubject': per_subject,
        'featureImportance': importance,
        'foldSummary': {'mean': round(float(folds.mean()), 4), 'std': round(float(folds.std(ddof=1)), 4), 'ciLow': round(ci_low, 4), 'ciHigh': round(ci_high, 4)},
        'roc': {'fpr': [round(float(fpr[i]), 4) for i in pick], 'tpr': [round(float(tpr[i]), 4) for i in pick]},
        'windows': windows
    }
    with open(output_path / 'validation_results.json', 'w', encoding='utf-8') as handle:
        json.dump(result, handle, ensure_ascii=False, separators=(',', ':'))
    model_payload = {'featureNames': FEATURE_NAMES, 'finalModel': final_model, 'foldModels': fold_models, 'defaultThreshold': 0.5}
    with open(output_path / 'model_weights.json', 'w', encoding='utf-8') as handle:
        json.dump(model_payload, handle, ensure_ascii=False)
    with open(output_path / 'window_predictions.csv', 'w', encoding='utf-8-sig', newline='') as handle:
        writer = csv.writer(handle)
        writer.writerow(['subject', 'start_sec', 'true_label_code', 'true_binary', 'prob_lr_clean', 'prob_lr_raw', 'prob_rf', 'hr_bpm', 'sdnn_ms', 'rmssd_ms', 'ibi_keep_ratio', 'eda_us', 'temp_c', 'acc_std'])
        for i, w in enumerate(windows):
            writer.writerow([w['s'], w['t'], w['l'], int(y_binary[i] == 1), w['p'], w['p1'], w['rp'], w['hr'], w['sdnn'], w['hrv'], w['ibiKeep'], w['eda'], w['temp'], w['accStd']])
    summary = {
        'elapsedSeconds': round(time.time() - total_start, 2),
        'dataset': result['dataset'],
        'mainClean': lr2, 'controlRaw': lr1, 'randomForest': rf2, 'threeClass': three,
        'foldSummary': result['foldSummary'], 'outputDirectory': str(output_path.resolve())
    }
    with open(output_path / 'run_summary.json', 'w', encoding='utf-8') as handle:
        json.dump(summary, handle, ensure_ascii=False, indent=2)
    log('完成：' + json.dumps({k: summary[k] for k in ('elapsedSeconds', 'foldSummary')}, ensure_ascii=False))
    log('主口径：' + json.dumps(lr2, ensure_ascii=False))
    log('原始对照：' + json.dumps(lr1, ensure_ascii=False))
    return result
