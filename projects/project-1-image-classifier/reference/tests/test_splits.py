"""Data-leakage prevention and transform boundary tests for Portfolio Project 1."""

from __future__ import annotations

import unittest

from src.dataset import (
    ImageSampleRecord,
    assert_no_split_leakage,
    build_split_transform_config,
    make_synthetic_image_records,
    split_records_by_group,
)


class TestSplitLeakagePrevention(unittest.TestCase):
    def test_no_split_leakage(self) -> None:
        records = make_synthetic_image_records(samples_per_class=12, group_size=2)
        tr, va, te = split_records_by_group(records, val_ratio=0.2, test_ratio=0.2, seed=42)

        self.assertGreater(len(tr), 0)
        self.assertGreater(len(va), 0)
        self.assertGreater(len(te), 0)
        self.assertEqual(len(tr) + len(va) + len(te), len(records))
        assert_no_split_leakage(tr, va, te)

        tr_groups = {r.group_id for r in tr}
        va_groups = {r.group_id for r in va}
        te_groups = {r.group_id for r in te}
        self.assertTrue(tr_groups.isdisjoint(va_groups))
        self.assertTrue(tr_groups.isdisjoint(te_groups))
        self.assertTrue(va_groups.isdisjoint(te_groups))

    def test_detects_group_or_sample_leakage(self) -> None:
        a = ImageSampleRecord("id_1", "grp_shared", 0, "horizontal_bars")
        b = ImageSampleRecord("id_2", "grp_shared", 0, "horizontal_bars")
        c = ImageSampleRecord("id_3", "grp_other", 1, "vertical_bars")
        with self.assertRaises(ValueError):
            assert_no_split_leakage([a], [b], [c])
        with self.assertRaises(ValueError):
            assert_no_split_leakage([a], [c], [a])

    def test_augmentation_only_on_train_split(self) -> None:
        tr_cfg = build_split_transform_config("train")
        va_cfg = build_split_transform_config("val")
        te_cfg = build_split_transform_config("test")
        self.assertTrue(tr_cfg["random_horizontal_flip"])
        self.assertFalse(va_cfg["random_horizontal_flip"])
        self.assertFalse(te_cfg["random_horizontal_flip"])
        with self.assertRaises(ValueError):
            build_split_transform_config("production")


if __name__ == "__main__":
    unittest.main()
