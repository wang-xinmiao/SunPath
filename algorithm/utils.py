import math
from datetime import datetime

import numpy as np


def log(message):
    print(f'[{datetime.now().strftime("%Y-%m-%d %H:%M:%S")}] {message}', flush=True)


def predict_probability(model, features):
    values = np.asarray(features, dtype=float)
    scaled = (values - np.asarray(model['mean'])) / np.asarray(model['scale'])
    logit = float(np.dot(np.asarray(model['coef']), scaled) + model['intercept'])
    return float(1.0 / (1.0 + math.exp(-max(min(logit, 60.0), -60.0))))
