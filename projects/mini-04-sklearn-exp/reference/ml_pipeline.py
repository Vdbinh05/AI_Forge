"""Reference leak-free NumPy ML pipeline & optional scikit-learn adapter."""

from __future__ import annotations

import numpy as np

from splits_and_metrics import compute_binary_metrics


def make_imbalanced_classification_data(
    n_samples: int = 240,
    pos_ratio: float = 0.25,
    seed: int = 42,
) -> tuple[np.ndarray, np.ndarray, list[str]]:
    rng = np.random.default_rng(seed)
    n_pos = int(round(n_samples * pos_ratio))
    n_neg = n_samples - n_pos
    X_neg = rng.normal(loc=[-1.2, -0.8, 0.2], scale=1.0, size=(n_neg, 3))
    X_pos = rng.normal(loc=[1.3, 1.0, -0.3], scale=1.0, size=(n_pos, 3))
    X = np.vstack([X_neg, X_pos]).astype(np.float64)
    y = np.array([0] * n_neg + [1] * n_pos, dtype=np.int64)
    slices = ["day" if i % 3 != 0 else "night" for i in range(n_samples)]
    perm = rng.permutation(n_samples)
    return X[perm], y[perm], [slices[i] for i in perm]


def _sigmoid(z: np.ndarray) -> np.ndarray:
    clipped = np.clip(z, -40.0, 40.0)
    return 1.0 / (1.0 + np.exp(-clipped))


class LeakFreeStandardScaler:
    """StandardScaler that strictly separates fit (train only) from transform."""

    def __init__(self, eps: float = 1e-8) -> None:
        self.eps = eps
        self.mean_: np.ndarray | None = None
        self.std_: np.ndarray | None = None
        self.fit_calls: int = 0

    def fit(self, X_train: np.ndarray) -> "LeakFreeStandardScaler":
        arr = np.asarray(X_train, dtype=np.float64)
        if arr.ndim != 2 or arr.shape[0] == 0:
            raise ValueError("X_train phải là mảng 2D không rỗng.")
        self.mean_ = np.mean(arr, axis=0)
        std = np.std(arr, axis=0)
        self.std_ = np.where(std >= self.eps, std, 1.0)
        self.fit_calls += 1
        return self

    def transform(self, X: np.ndarray) -> np.ndarray:
        if self.mean_ is None or self.std_ is None:
            raise RuntimeError("Phải gọi fit(X_train) trước khi gọi transform().")
        arr = np.asarray(X, dtype=np.float64)
        return (arr - self.mean_) / self.std_

    def fit_transform(self, X_train: np.ndarray) -> np.ndarray:
        return self.fit(X_train).transform(X_train)


class LogisticRegressionL2:
    """Binary Logistic Regression trained with L2 regularization via NumPy gradient descent."""

    def __init__(self, lr: float = 0.2, steps: int = 250, l2_lambda: float = 0.01) -> None:
        self.lr = lr
        self.steps = steps
        self.l2_lambda = l2_lambda
        self.w: np.ndarray | None = None
        self.b: float = 0.0

    def fit(self, X_train: np.ndarray, y_train: np.ndarray) -> "LogisticRegressionL2":
        X_arr = np.asarray(X_train, dtype=np.float64)
        y_arr = np.asarray(y_train, dtype=np.float64)
        n, d = X_arr.shape
        self.w = np.zeros(d, dtype=np.float64)
        self.b = 0.0
        for _ in range(self.steps):
            probs = _sigmoid(X_arr @ self.w + self.b)
            err = probs - y_arr
            grad_w = (X_arr.T @ err) / n + 2.0 * self.l2_lambda * self.w
            grad_b = float(np.mean(err))
            self.w -= self.lr * grad_w
            self.b -= self.lr * grad_b
        return self

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        if self.w is None:
            raise RuntimeError("Mô hình chưa được huấn luyện.")
        X_arr = np.asarray(X, dtype=np.float64)
        return _sigmoid(X_arr @ self.w + self.b)

    def predict(self, X: np.ndarray, threshold: float = 0.5) -> np.ndarray:
        return (self.predict_proba(X) >= threshold).astype(np.int64)


def run_leakfree_kfold_cv(
    X: np.ndarray,
    y: np.ndarray,
    k: int = 4,
    l2_lambda: float = 0.01,
    seed: int = 42,
) -> dict[str, object]:
    if k < 2:
        raise ValueError("k phải >= 2.")
    X_arr = np.asarray(X, dtype=np.float64)
    y_arr = np.asarray(y, dtype=np.int64)
    n = X_arr.shape[0]
    rng = np.random.default_rng(seed)
    perm = rng.permutation(n)
    folds = np.array_split(perm, k)

    fold_f1: list[float] = []
    for val_idx in folds:
        val_set = set(val_idx.tolist())
        train_idx = np.array([idx for idx in perm.tolist() if idx not in val_set], dtype=np.int64)

        scaler = LeakFreeStandardScaler()
        X_tr_scaled = scaler.fit_transform(X_arr[train_idx])
        X_va_scaled = scaler.transform(X_arr[val_idx])
        assert scaler.fit_calls == 1

        clf = LogisticRegressionL2(l2_lambda=l2_lambda)
        clf.fit(X_tr_scaled, y_arr[train_idx])
        preds = clf.predict(X_va_scaled)
        metrics = compute_binary_metrics(y_arr[val_idx].tolist(), preds.tolist())
        fold_f1.append(metrics["f1"])

    return {
        "fold_f1": fold_f1,
        "mean_f1": round(float(np.mean(fold_f1)), 4),
        "std_f1": round(float(np.std(fold_f1)), 4),
    }


def build_sklearn_pipeline(l2_c: float = 1.0):
    """Build real scikit-learn leak-free Pipeline when scikit-learn is installed."""
    from sklearn.linear_model import LogisticRegression
    from sklearn.pipeline import Pipeline
    from sklearn.preprocessing import StandardScaler

    return Pipeline(
        [
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(C=l2_c, max_iter=500, random_state=42)),
        ]
    )
