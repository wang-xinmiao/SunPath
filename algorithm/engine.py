import json
from pathlib import Path

from algorithm.config import FEATURE_NAMES, PLAN_CATALOG
from algorithm.utils import predict_probability


class XinqingBackend:
    def __init__(self, model_path, state_path=None):
        with open(model_path, 'r', encoding='utf-8') as handle:
            payload = json.load(handle)
        self.model_payload = payload
        self.final_model = payload['finalModel']
        self.default_threshold = float(payload.get('defaultThreshold', 0.5))
        self.state_path = Path(state_path) if state_path else Path(model_path).with_name('preference_state.json')
        self.weights = self._load_weights()

    def _load_weights(self):
        if self.state_path.exists():
            with open(self.state_path, 'r', encoding='utf-8') as handle:
                return json.load(handle)
        return {item['name']: {'alpha': 2.0, 'beta': 2.0} for item in PLAN_CATALOG}

    def _save_weights(self):
        self.state_path.parent.mkdir(parents=True, exist_ok=True)
        with open(self.state_path, 'w', encoding='utf-8') as handle:
            json.dump(self.weights, handle, ensure_ascii=False, indent=2)

    def preference_score(self, plan_name):
        item = self.weights.get(plan_name, {'alpha': 2.0, 'beta': 2.0})
        return item['alpha'] / (item['alpha'] + item['beta'])

    def infer(self, data):
        threshold = float(data.get('threshold', self.default_threshold))
        provided = {}
        if isinstance(data.get('features'), list) and len(data['features']) == len(FEATURE_NAMES):
            vector = [float(value) for value in data['features']]
        else:
            vector = [float(value) for value in self.final_model['mean']]
            aliases = {'hr': 'hr_mean', 'hrv': 'hr_rmssd', 'eda': 'eda_mean', 'temp': 'temp_mean'}
            for key, feature_name in aliases.items():
                if data.get(key) is not None:
                    provided[feature_name] = float(data[key])
                    vector[FEATURE_NAMES.index(feature_name)] = float(data[key])
            for name in FEATURE_NAMES:
                if name in data and data[name] is not None:
                    vector[FEATURE_NAMES.index(name)] = float(data[name])
        probability = predict_probability(self.final_model, vector)
        is_stress = probability >= threshold
        context_tags = list(data.get('contextTags') or data.get('customScene') or [])
        weather = data.get('weather', '晴')
        low_energy = bool(data.get('lowEnergy', False)) or any(tag in context_tags for tag in ['低活力', '空虚'])
        candidates = []
        if is_stress:
            candidates.append({'cause': '近期任务负荷或急性压力唤醒', 'confidence': round(min(0.92, probability), 3), 'basis': '压力概率达到阈值'})
        for tag in context_tags[:3]:
            candidates.append({'cause': f'{tag}相关情境因素', 'confidence': 0.62 if not is_stress else 0.58, 'basis': '用户输入或场景标签线索，需结合对话确认'})
        if weather in ('雨', '阴') and low_energy:
            candidates.append({'cause': '阴雨天气叠加低活力背景', 'confidence': 0.48, 'basis': '环境与情境线索，非临床因果结论'})
        question = None if (is_stress and context_tags) else '最近是学习任务比较紧，还是人际、作息或其他事情让你不舒服？'
        return {
            'pressureProbability': round(probability, 4), 'threshold': threshold,
            'physiologicalState': '压力较高' if is_stress else '非压力（生理唤醒未越阈）',
            'lowEnergyContext': low_energy, 'contextTags': context_tags, 'attributionCandidates': candidates,
            'clarificationQuestion': question, 'modelScope': '全量数据拟合部署模型 finalModel；验证指标须读取 LOSO 交叉验证结果',
            'disclaimer': '非医疗诊断结果，仅用于日常情绪自我调节辅助'
        }

    def recommend(self, data):
        probability = float(data.get('pressureProbability', data.get('stressProb', 0.5)))
        tags = list(data.get('contextTags') or data.get('customScene') or [])
        low_energy = bool(data.get('lowEnergy', False)) or any(tag in tags for tag in ['低活力', '空虚'])
        if low_energy:
            primary_tier = 3
        elif probability >= 0.8 and any(tag in tags for tag in ['急性紧张', '焦虑', '情绪倾诉']):
            primary_tier = 1
        else:
            primary_tier = 2 if probability >= 0.4 else 1
        ranked = []
        for plan in PLAN_CATALOG:
            context_hits = sum(1 for tag in tags if tag in plan['tags']) + sum(1 for tag in tags if tag in plan['name'])
            tier_bonus = 0.14 if plan['tier'] == primary_tier else (-0.06 if abs(plan['tier'] - primary_tier) == 2 else 0.0)
            base_score = 0.48 + tier_bonus + min(0.16, context_hits * 0.06)
            preference = self.preference_score(plan['name'])
            total = base_score + preference
            reason = f'{plan["tierName"]}匹配；情境标签命中 {context_hits} 项；历史偏好均值 {preference:.3f}'
            ranked.append({'plan': plan['name'], 'tier': plan['tier'], 'tierName': plan['tierName'], 'durationMin': plan['durationMin'], 'score': round(total, 4), 'preferenceWeight': round(preference, 4), 'reason': reason})
        ranked.sort(key=lambda item: -item['score'])
        return {'primaryTier': primary_tier, 'primaryTierName': {1: '即时平复', 2: '节奏调整', 3: '积极体验探索'}[primary_tier], 'options': ranked[:4], 'selectionRule': '系统提供排序，最终选择权交给用户'}

    def feedback(self, data):
        plan_name = str(data.get('plan', '')).strip()
        valid_names = {item['name'] for item in PLAN_CATALOG}
        if plan_name not in valid_names:
            raise ValueError(f'未知干预方案：{plan_name}')
        accept = float(data.get('accept', 0.5))
        star = float(data.get('star', 3))
        completed = bool(data.get('completed', False))
        improvement = float(data.get('improvement', 0.5))
        accept = max(0.0, min(1.0, accept))
        star = max(1.0, min(5.0, star))
        improvement = max(0.0, min(1.0, improvement))
        reward = 0.40 * accept + 0.20 * (star / 5.0) + 0.20 * (1.0 if completed else 0.0) + 0.20 * improvement
        before = self.preference_score(plan_name)
        item = self.weights.get(plan_name, {'alpha': 2.0, 'beta': 2.0})
        item['alpha'] = round(item['alpha'] + reward, 4)
        item['beta'] = round(item['beta'] + (1.0 - reward), 4)
        self.weights[plan_name] = item
        self._save_weights()
        after = self.preference_score(plan_name)
        return {'plan': plan_name, 'reward': round(reward, 4), 'preferenceBefore': round(before, 4), 'preferenceAfter': round(after, 4), 'alpha': item['alpha'], 'beta': item['beta']}

    def validation_summary(self, results_path):
        if not Path(results_path).exists():
            return {'available': False, 'message': '未找到验证结果文件，请先运行 train 模式'}
        with open(results_path, 'r', encoding='utf-8') as handle:
            data = json.load(handle)
        return {'available': True, 'dataset': data['dataset'], 'logisticRegression': data['lr'], 'randomForest': data['rf'], 'threeClass': data['threeClass']}
