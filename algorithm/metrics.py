from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score, roc_auc_score


def binary_metrics(y_true, y_pred, probabilities=None):
    result = {
        'accuracy': round(float(accuracy_score(y_true, y_pred)), 4),
        'macroF1': round(float(f1_score(y_true, y_pred, average='macro', zero_division=0)), 4),
        'precision': round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        'recall': round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        'stressF1': round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        'auc': round(float(roc_auc_score(y_true, probabilities)), 4) if probabilities is not None else None,
        'confusion': confusion_matrix(y_true, y_pred, labels=[0, 1]).tolist()
    }
    return result


def standardized_model_payload(pipeline):
    scaler = pipeline.named_steps['standardscaler']
    classifier = pipeline.named_steps['logisticregression']
    return {
        'mean': [round(float(v), 6) for v in scaler.mean_],
        'scale': [round(float(v), 6) for v in scaler.scale_],
        'coef': [round(float(v), 6) for v in classifier.coef_[0]],
        'intercept': round(float(classifier.intercept_[0]), 6)
    }
