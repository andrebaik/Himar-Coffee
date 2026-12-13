"""Klasifikasi intent dari tim DS: TF-IDF + LinearSVC terkalibrasi (model terbaik di notebook
training/train_intent.ipynb, dataset training/intent_dataset.csv, 12 intent termasuk tanya_promo)."""
from pathlib import Path

import joblib
import numpy as np

from .preprocessing import clean_text

MODELS = Path(__file__).resolve().parent.parent / "models"
CONFIDENCE_THRESHOLD = 0.50


class IntentPredictor:
    def __init__(self, model_path: str | Path = MODELS / "tfidf_svm.pkl", threshold: float = CONFIDENCE_THRESHOLD):
        self.model_path = str(model_path)
        self.threshold = threshold
        if not Path(self.model_path).exists():
            raise FileNotFoundError(f"Model file tidak ditemukan di: {self.model_path}")
        self.model = joblib.load(self.model_path)

    def predict(self, text: str) -> dict:
        cleaned = clean_text(text)
        if not cleaned:
            return {"intent": "fallback", "raw_intent": "fallback", "confidence": 0.0,
                    "is_fallback": True, "clean_text": cleaned}
        probs = self.model.predict_proba([cleaned])[0]
        idx = int(np.argmax(probs))
        raw = str(self.model.classes_[idx])
        conf = float(probs[idx])
        is_fallback = conf < self.threshold
        return {"intent": "fallback" if is_fallback else raw, "raw_intent": raw,
                "confidence": round(conf, 4), "is_fallback": is_fallback, "clean_text": cleaned}


_predictor: IntentPredictor | None = None


def get_predictor() -> IntentPredictor:
    global _predictor
    if _predictor is None:
        _predictor = IntentPredictor()
    return _predictor
