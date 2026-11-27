"""Leak-free NumPy ML pipeline & optional scikit-learn adapter (Starter)."""

from __future__ import annotations

import numpy as np

from splits_and_metrics import compute_binary_metrics


def make_imbalanced_classification_data(
    n_samples: int = 240,
    pos_ratio: float = 0.25,
    seed: int = 42,
) -> tuple[np.ndarray, np.ndarray, list[str]]:
    """Generate deterministic binary classification features, labels, and slice tags."""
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


class LeakFreeStandardScaler:
    """StandardScaler that strictly separates fit (train only) from transform."""

    def __init__(self, eps: float = 1e-8) -> None:
        self.eps = eps
        self.mean_: np.ndarray | None = None
        self.std_: np.ndarray | None = None
        self.fit_calls: int = 0

    def fit(self, X_train: np.ndarray) -> "LeakFreeStandardScaler":
        # TODO(5): Tính mean_ và std_ trên X_train (axis=0); nếu std < eps thì thay bằng 1.0; tăng fit_calls.
        raise NotImplementedError("TODO(5): Hoàn thiện LeakFreeStandardScaler.fit()")

    def transform(self, X: np.ndarray) -> np.ndarray:
        # TODO(6): Nếu chưa fit -> raise RuntimeError. Trả về (X - mean_) / std_.
        raise NotImplementedError("TODO(6): Hoàn thiện LeakFreeStandardScaler.transform()")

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
        # TODO(7): Huấn luyện logistic regression với hàm sigmoid ổn định số học và regularization L2.
        raise NotImplementedError("TODO(7): Hoàn thiện LogisticRegressionL2.fit()")

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        # TODO(8): Trả về xác suất lớp 1 với shape (N,).
        raise NotImplementedError("TODO(8): Hoàn thiện LogisticRegressionL2.predict_proba()")

    def predict(self, X: np.ndarray, threshold: float = 0.5) -> np.ndarray:
        return (self.predict_proba(X) >= threshold).astype(np.int64)


def run_leakfree_kfold_cv(
    X: np.ndarray,
    y: np.ndarray,
    k: int = 4,
    l2_lambda: float = 0.01,
    seed: int = 42,
) -> dict[str, object]:
    """Run K-fold cross-validation fitting scaler strictly inside each training fold."""
    # TODO(9): Chia chỉ số thành k fold (trộn với np.random.default_rng(seed)),
    # trong MỖI fold tạo scaler mới chỉ fit trên train_fold, train LogisticRegressionL2,
    # đánh giá F1 trên val_fold và trả về {"fold_f1": [...], "mean_f1": ..., "std_f1": ...}.
    raise NotImplementedError("TODO(9): Hoàn thiện run_leakfree_kfold_cv()")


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
