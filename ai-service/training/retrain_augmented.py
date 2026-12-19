"""Latih ulang model intent dengan data augmentasi tim AI.

Pembagian latih/uji sama persis dengan notebook DS (test_size=0.20, random_state=42,
stratify) dan HANYA dilakukan pada dataset DS. Data augmentasi (intent_augment_ai.csv)
hanya ditambahkan ke data latih, sehingga metrik uji tetap sebanding dengan versi DS.

Jalankan dari folder ai-service:  .venv/bin/python -m training.retrain_augmented [--save]
"""
import csv
import sys
from pathlib import Path

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, precision_recall_fscore_support
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline

from src.preprocessing import clean_text

ROOT = Path(__file__).resolve().parent.parent

# Kalimat uji tambahan yang TIDAK ada di data latih mana pun (diambil dari percakapan nyata
# dan uji manual). Dipakai untuk mengukur pengaruh augmentasi pada keluhan fasilitas/saran.
PROBE = [
    ("dihimar jendelannya buka tutup sendiri, jadi berisik suara nya", "keluhan"),
    ("kemarin aku ke Himar, eh malah nyasar. masukan dariku mending Himar pasang apa gitu dipinggir jalan agar kelihatan", "keluhan"),
    ("dihimar kurang ada colokan nya min", "keluhan"),
    ("kursinya goyang mau patah", "keluhan"),
    ("pintunya susah dibuka", "keluhan"),
    ("saran aja min, tambah menu non kopi dong", "keluhan"),
    ("musiknya terlalu kencang", "keluhan"),
    ("parkirannya sempit susah parkir", "keluhan"),
    ("toiletnya kotor banget", "keluhan"),
    ("wifi nya lemot parah", "keluhan"),
    # kalimat bukan keluhan: memastikan augmentasi tidak membuat model terlalu mudah menuduh keluhan
    ("rekomendasi kopi yang ga terlalu manis apa?", "tanya_menu_favorit"),
    ("jam berapa himar buka hari ini?", "tanya_jam_buka"),
    ("berapa harga americano?", "tanya_harga"),
    ("alamat himar di mana?", "tanya_lokasi"),
    ("ada event apa minggu ini?", "tanya_event"),
    ("cara pesan delivery gimana?", "tanya_pemesanan"),
    ("menu kopi apa aja yang ada?", "tanya_menu"),
    ("halo min", "sapaan"),
]


def load(path):
    with open(path, newline="", encoding="utf-8") as f:
        rows = [(r["text"], r["intent"]) for r in csv.DictReader(f) if r.get("text") and r.get("intent")]
    seen, out = set(), []
    for r in rows:  # sama dengan dropna().drop_duplicates() di notebook
        if r not in seen:
            seen.add(r)
            out.append(r)
    return out


def tuned(X, y):
    grid = GridSearchCV(
        Pipeline([
            ("tfidf", TfidfVectorizer(sublinear_tf=True)),
            ("clf", LogisticRegression(max_iter=2000, class_weight="balanced", random_state=42)),
        ]),
        {"tfidf__ngram_range": [(1, 1), (1, 2)], "clf__C": [0.5, 1, 5, 10, 20]},
        cv=StratifiedKFold(n_splits=5, shuffle=True, random_state=42), scoring="f1_macro", n_jobs=-1)
    grid.fit(X, y)
    return grid


def metrics(model, X, y):
    pred = model.predict(X)
    p, r, f, _ = precision_recall_fscore_support(y, pred, average="macro", zero_division=0)
    return accuracy_score(y, pred), p, r, f


def probe(model):
    X = [clean_text(t) for t, _ in PROBE]
    pred = model.predict(X)
    return sum(p == want for p, (_, want) in zip(pred, PROBE)), pred


def main(save: bool):
    ds = load(ROOT / "training" / "intent_dataset.csv")
    aug = load(ROOT / "training" / "intent_augment_ai.csv")
    X = [clean_text(t) for t, _ in ds]
    y = [i for _, i in ds]
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.20, random_state=42, stratify=y)
    X_aug = X_tr + [clean_text(t) for t, _ in aug]
    y_aug = y_tr + [i for _, i in aug]
    print(f"Dataset DS {len(ds)} | latih {len(X_tr)} | uji {len(X_te)} | augmentasi +{len(aug)}")

    hasil = {}
    for nama, (Xt, yt) in {"Tanpa augmentasi": (X_tr, y_tr), "Dengan augmentasi": (X_aug, y_aug)}.items():
        g = tuned(Xt, yt)
        acc, p, r, f = metrics(g.best_estimator_, X_te, y_te)
        benar, pred = probe(g.best_estimator_)
        hasil[nama] = g.best_estimator_
        print(f"\n{nama}: {g.best_params_} CV F1 {g.best_score_:.4f}")
        print(f"  uji DS  acc {acc:.4f}  P {p:.4f}  R {r:.4f}  macroF1 {f:.4f}")
        print(f"  probe   {benar}/{len(PROBE)} benar")
        for (t, want), got in zip(PROBE, pred):
            if got != want:
                print(f"    salah: {t[:60]!r} -> {got} (seharusnya {want})")

    if save:
        joblib.dump(hasil["Dengan augmentasi"], ROOT / "models" / "tfidf_logreg.pkl")
        print("\nTersimpan: models/tfidf_logreg.pkl (dengan augmentasi)")


if __name__ == "__main__":
    main("--save" in sys.argv)
