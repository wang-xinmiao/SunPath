import gc
import pickle
import time
from pathlib import Path

import numpy as np
from scipy.signal import butter, find_peaks, sosfiltfilt

from algorithm.config import FS_ACC, FS_BVP, FS_EDA, FS_LABEL, FS_TEMP, IBI_OUTLIER_RATIO, IBI_MIN_COUNT, IBI_MIN_COUNT_CLEAN, PURITY_MIN, STEP_SEC, WIN_SEC
from algorithm.utils import log

RAW_HR_OFFSET = 12
FEATURE_NAMES_V2 = ['eda_mean', 'eda_std', 'eda_slope', 'eda_diff', 'temp_mean', 'temp_std', 'temp_delta',
                    'hr_mean', 'hr_sdnn', 'hr_rmssd', 'acc_std', 'acc_diff',
                    'hr_pnn50', 'eda_scr_rate', 'eda_phasic_mean',
                    'hr_mean_raw', 'hr_sdnn_raw', 'hr_rmssd_raw']


def extract_subject(zf, member_name):
    with zf.open(member_name) as stream:
        payload = pickle.load(stream, encoding='latin1')
    return extract_from_payload(payload, member_name.split('/')[-2])


def extract_subject_file(path):
    path = Path(path)
    with open(path, 'rb') as handle:
        payload = pickle.load(handle, encoding='latin1')
    return extract_from_payload(payload, path.parent.name)


def clean_ibi(ibi):
    if len(ibi) < 5:
        return ibi, 1.0
    median = float(np.median(ibi))
    keep = np.abs(ibi - median) / median <= IBI_OUTLIER_RATIO
    cleaned = ibi[keep]
    ratio = float(keep.mean())
    if len(cleaned) < IBI_MIN_COUNT_CLEAN:
        return ibi, ratio
    return cleaned, ratio


def hr_stats(ibi):
    mean_ibi = float(np.mean(ibi))
    hr = 60.0 / mean_ibi
    sdnn = float(np.std(ibi) * 1000.0)
    rmssd = float(np.sqrt(np.mean(np.diff(ibi) ** 2)) * 1000.0) if len(ibi) > 1 else 0.0
    return hr, sdnn, rmssd


def extract_from_payload(payload, subject):
    started = time.time()
    labels = payload['label']
    wrist = payload['signal']['wrist']
    eda = wrist['EDA'].ravel().astype(np.float64)
    temp = wrist['TEMP'].ravel().astype(np.float64)
    acc = wrist['ACC'].astype(np.float64) / 64.0
    bvp = wrist['BVP'].ravel().astype(np.float64)
    sos = butter(3, [0.6, 4.0], btype='bandpass', fs=FS_BVP, output='sos')
    filtered_bvp = sosfiltfilt(sos, bvp)
    peaks, _ = find_peaks(filtered_bvp, distance=int(0.35 * FS_BVP), prominence=max(np.std(filtered_bvp) * 0.45, 1e-6))
    peak_times = peaks / FS_BVP
    sos_hp = butter(2, 0.05, btype='highpass', fs=FS_EDA, output='sos')
    eda_phasic = sosfiltfilt(sos_hp, eda)
    duration = min(len(labels) / FS_LABEL, len(eda) / FS_EDA, len(bvp) / FS_BVP)
    window_count = int((duration - WIN_SEC) // STEP_SEC) + 1
    features_list = []
    records = []
    time_axis = np.arange(WIN_SEC * FS_EDA) / FS_EDA
    for index in range(window_count):
        start_sec = index * STEP_SEC
        end_sec = start_sec + WIN_SEC
        segment_labels = labels[int(start_sec * FS_LABEL):int(end_sec * FS_LABEL)]
        counts = np.bincount(segment_labels.astype(int), minlength=8)
        dominant_label = int(np.argmax(counts))
        purity = float(counts[dominant_label] / len(segment_labels))
        if dominant_label not in (1, 2, 3, 4) or purity < PURITY_MIN:
            continue
        x_eda = eda[int(start_sec * FS_EDA):int(end_sec * FS_EDA)]
        x_temp = temp[int(start_sec * FS_TEMP):int(end_sec * FS_TEMP)]
        x_acc = acc[int(start_sec * FS_ACC):int(end_sec * FS_ACC)]
        if len(x_eda) < 200 or len(x_temp) < 200 or len(x_acc) < 1500:
            continue
        in_window = (peak_times >= start_sec) & (peak_times < end_sec)
        local_peaks = peak_times[in_window]
        ibi_raw = np.diff(local_peaks)
        ibi_raw = ibi_raw[(ibi_raw >= 0.4) & (ibi_raw <= 1.5)]
        if len(ibi_raw) < IBI_MIN_COUNT:
            continue
        hr_raw, sdnn_raw, rmssd_raw = hr_stats(ibi_raw)
        if hr_raw < 40 or hr_raw > 180:
            continue
        ibi_clean, keep_ratio = clean_ibi(ibi_raw)
        hr_mean, sdnn, rmssd = hr_stats(ibi_clean)
        pnn50 = float(np.mean(np.abs(np.diff(ibi_clean)) > 0.05) * 100.0) if len(ibi_clean) > 1 else 0.0
        x_ph = eda_phasic[int(start_sec * FS_EDA):int(end_sec * FS_EDA)]
        scr_peaks, _ = find_peaks(x_ph, prominence=0.02, distance=int(0.5 * FS_EDA))
        scr_rate = float(len(scr_peaks))
        phasic_mean = float(np.mean(x_ph))
        eda_slope = float(np.polyfit(time_axis, x_eda, 1)[0])
        acc_std = float(np.mean(np.std(x_acc, axis=0)))
        acc_diff = float(np.mean(np.abs(np.diff(x_acc, axis=0))))
        feature_vector = [
            float(np.mean(x_eda)), float(np.std(x_eda)), eda_slope, float(np.mean(np.abs(np.diff(x_eda)))),
            float(np.mean(x_temp)), float(np.std(x_temp)), float(x_temp[-1] - x_temp[0]),
            hr_mean, sdnn, rmssd, acc_std, acc_diff,
            pnn50, scr_rate, phasic_mean,
            hr_raw, sdnn_raw, rmssd_raw
        ]
        if not np.all(np.isfinite(feature_vector)):
            continue
        interval_values = np.diff(local_peaks)
        midpoints = (local_peaks[:-1] + local_peaks[1:]) / 2
        hr_series = []
        for part in range(12):
            selected = (midpoints >= start_sec + part * 5) & (midpoints < start_sec + (part + 1) * 5) & (interval_values >= 0.4) & (interval_values <= 1.5)
            value = 60.0 / float(np.mean(interval_values[selected])) if np.sum(selected) > 0 else hr_mean
            hr_series.append(round(value, 1))
        features_list.append(feature_vector)
        records.append({
            'subject': subject,
            'start': int(start_sec),
            'label': dominant_label,
            'purity': round(purity, 3),
            'hr': round(hr_mean, 1),
            'hrv': round(rmssd, 1),
            'sdnn': round(sdnn, 1),
            'hrRaw': round(hr_raw, 1),
            'sdnnRaw': round(sdnn_raw, 1),
            'ibiKeep': round(keep_ratio, 3),
            'pnn50': round(pnn50, 1),
            'scr': int(scr_rate),
            'eda': round(feature_vector[0], 4),
            'temp': round(feature_vector[4], 2),
            'accStd': round(acc_std, 4),
            'edaSeries': [round(float(np.mean(chunk)), 4) for chunk in np.array_split(x_eda, 12)],
            'hrSeries': hr_series
        })
    log(f'{subject} 特征提取完成：有效窗口 {len(features_list)} 个，耗时 {time.time() - started:.1f} 秒')
    del payload, labels, wrist, eda, temp, acc, bvp, filtered_bvp
    gc.collect()
    return features_list, records
