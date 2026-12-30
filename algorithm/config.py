FEATURE_NAMES = ['eda_mean', 'eda_std', 'eda_slope', 'eda_diff', 'temp_mean', 'temp_std', 'temp_delta', 'hr_mean', 'hr_sdnn', 'hr_rmssd', 'acc_std', 'acc_diff', 'hr_pnn50', 'eda_scr_rate', 'eda_phasic_mean']
LABEL_NAMES = {1: '平静', 2: '压力较高', 3: '放松', 4: '平静'}
FS_LABEL = 700
FS_EDA = 4
FS_TEMP = 4
FS_ACC = 32
FS_BVP = 64
WIN_SEC = 60
STEP_SEC = 30
PURITY_MIN = 0.85
IBI_MIN_COUNT = 12
IBI_MIN_COUNT_CLEAN = 8
IBI_OUTLIER_RATIO = 0.30

PLAN_CATALOG = [
    {'name': '4-7-8呼吸法', 'tier': 1, 'tierName': '即时平复', 'durationMin': 4, 'tags': ['急性紧张', '情绪倾诉', '人际', '家庭']},
    {'name': '感官接地练习', 'tier': 1, 'tierName': '即时平复', 'durationMin': 5, 'tags': ['急性紧张', '情绪倾诉', '焦虑']},
    {'name': '短时静坐', 'tier': 1, 'tierName': '即时平复', 'durationMin': 5, 'tags': ['情绪倾诉', '放松']},
    {'name': '番茄散步', 'tier': 2, 'tierName': '节奏调整', 'durationMin': 15, 'tags': ['学业', '备考', '久坐', '人际']},
    {'name': '拉伸并离开屏幕', 'tier': 2, 'tierName': '节奏调整', 'durationMin': 10, 'tags': ['学业', '久坐', '疲劳']},
    {'name': '音乐放松', 'tier': 2, 'tierName': '节奏调整', 'durationMin': 15, 'tags': ['学业', '情绪倾诉', '家庭']},
    {'name': '整理桌面一角', 'tier': 3, 'tierName': '积极体验探索', 'durationMin': 10, 'tags': ['低活力', '空虚', '疲劳']},
    {'name': '十五分钟随手记录', 'tier': 3, 'tierName': '积极体验探索', 'durationMin': 15, 'tags': ['低活力', '空虚', '情绪倾诉']},
    {'name': '兴趣微体验', 'tier': 3, 'tierName': '积极体验探索', 'durationMin': 15, 'tags': ['低活力', '兴趣', '放松']}
]
