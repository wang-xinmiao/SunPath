import json
import threading
import urllib.request
from http.server import ThreadingHTTPServer

from algorithm.engine import XinqingBackend
from server.api import make_handler
from algorithm.utils import log


def run_selftest(model_path, results_path, state_path):
    engine = XinqingBackend(model_path, state_path)
    with open(results_path, 'r', encoding='utf-8') as handle:
        results = json.load(handle)
    sample = next(item for item in results['windows'] if item['s'] == 'S2' and item['l'] == 2)
    inference = engine.infer({'features': sample['f'], 'contextTags': ['学业', '备考'], 'weather': '雨'})
    before_rec = engine.recommend({'pressureProbability': inference['pressureProbability'], 'contextTags': ['低活力', '疲劳'], 'lowEnergy': True})
    target_plan = before_rec['options'][-1]['plan']
    fb = engine.feedback({'plan': target_plan, 'accept': 1, 'star': 5, 'completed': True, 'improvement': 0.9})
    after_rec = engine.recommend({'pressureProbability': inference['pressureProbability'], 'contextTags': ['低活力', '疲劳'], 'lowEnergy': True})
    checks = {
        'stressSampleProbabilityAboveThreshold': inference['pressureProbability'] >= inference['threshold'],
        'contextClarificationSuppressedWhenCluesSufficient': inference['clarificationQuestion'] is None,
        'recommendReturnsFourOptions': len(after_rec['options']) == 4,
        'feedbackIncreasesPositivePreference': fb['preferenceAfter'] > fb['preferenceBefore'],
        'validationMetricsAvailable': results['dataset']['windows'] == 1323 and abs(results['lrRaw']['accuracy'] - 0.9184) < 1e-9 and results['lr']['accuracy'] > 0.85
    }
    summary = {'passed': all(checks.values()), 'checks': checks, 'sampleInference': inference, 'feedback': fb, 'topRecommendationAfterFeedback': after_rec['options'][0]}
    log('后端自测逐项结果：')
    for name, passed in checks.items():
        log(f'  {name}: {"PASS" if passed else "FAIL"}')
    log(f'样本压力概率：{inference["pressureProbability"]:.4f}，推理状态：{inference["physiologicalState"]}')
    log(f'偏好反馈前后：{fb["preferenceBefore"]:.4f} -> {fb["preferenceAfter"]:.4f}（方案：{fb["plan"]}）')
    log(f'后端自测总结果：{"ALL PASSED" if summary["passed"] else "FAILED"}')
    if not summary['passed']:
        raise RuntimeError('后端自测未全部通过')
    return summary


def run_http_test(model_path, results_path, state_path, port):
    engine = XinqingBackend(model_path, state_path)
    server = ThreadingHTTPServer(('127.0.0.1', port), make_handler(engine, results_path))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f'http://127.0.0.1:{port}'
    responses = {}
    try:
        with urllib.request.urlopen(base + '/api/health', timeout=5) as response:
            responses['health'] = {'status': response.status, 'body': json.loads(response.read().decode('utf-8'))}
        request = urllib.request.Request(base + '/api/predict', data=json.dumps({'hr': 102, 'hrv': 24, 'eda': 1.8, 'temp': 34.1, 'contextTags': ['备考']}).encode('utf-8'), headers={'Content-Type': 'application/json'}, method='POST')
        with urllib.request.urlopen(request, timeout=5) as response:
            responses['predict'] = {'status': response.status, 'body': json.loads(response.read().decode('utf-8'))}
        request = urllib.request.Request(base + '/api/recommend', data=json.dumps({'pressureProbability': 0.91, 'contextTags': ['学业', '备考']}).encode('utf-8'), headers={'Content-Type': 'application/json'}, method='POST')
        with urllib.request.urlopen(request, timeout=5) as response:
            responses['recommend'] = {'status': response.status, 'body': json.loads(response.read().decode('utf-8'))}
        request = urllib.request.Request(base + '/api/feedback', data=json.dumps({'plan': '番茄散步', 'accept': 1, 'star': 5, 'completed': True, 'improvement': 0.8}).encode('utf-8'), headers={'Content-Type': 'application/json'}, method='POST')
        with urllib.request.urlopen(request, timeout=5) as response:
            responses['feedback'] = {'status': response.status, 'body': json.loads(response.read().decode('utf-8'))}
        with urllib.request.urlopen(base + '/api/validation', timeout=5) as response:
            body = json.loads(response.read().decode('utf-8'))
            responses['validation'] = {'status': response.status, 'windows': body['dataset']['windows'], 'accuracy': body['logisticRegression']['accuracy']}
    finally:
        server.shutdown()
        server.server_close()
    summary = {'httpSmokePassed': all(value['status'] == 200 for value in responses.values()), 'responses': responses}
    log('HTTP 接口冒烟测试逐项结果：')
    for name, value in responses.items():
        log(f'  {name}: HTTP {value["status"]} PASS')
    log(f'推理接口压力概率：{responses["predict"]["body"]["pressureProbability"]}，状态：{responses["predict"]["body"]["physiologicalState"]}')
    log(f'推荐接口前两项：{responses["recommend"]["body"]["options"][0]["plan"]}、{responses["recommend"]["body"]["options"][1]["plan"]}')
    fb = responses['feedback']['body']
    log(f'反馈接口真实权重更新：{fb["preferenceBefore"]:.4f} -> {fb["preferenceAfter"]:.4f}')
    log(f'验证结果接口：有效窗口 {responses["validation"]["windows"]}，LOSO 准确率 {responses["validation"]["accuracy"]:.4f}')
    log(f'HTTP 冒烟测试总结果：{"ALL PASSED" if summary["httpSmokePassed"] else "FAILED"}')
    return summary
