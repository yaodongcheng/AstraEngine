"""A tiny synthetic skin, independent of the local character library."""
from math import pi
from unittest import TestCase

from jaw_binding import jaw_mask, lip_gap


class JawBindingTests(TestCase):
    def test_lower_lip_follows_helpers_even_when_jaw_has_no_direct_weight(self):
        # Shuffled palette, non-contiguous IDs and an unskinned helper (7).
        parents = {0: -1, 15: 0, 7: 15, 3: 7, 16: 0, 90: 15}
        mask = jaw_mask(parents, 15, [3, 16, 15, 0, 90], root=-1)
        self.assertEqual(mask, (True, False, True, False, True))
        upper, lower, pivot = (100, 1), (100, 2), (0, 12)
        def gap(angle, lower_mask):
            return lip_gap(upper, lower, pivot, angle, mask[1], lower_mask)
        self.assertEqual(gap(0, mask[0]), -1)
        self.assertEqual(gap(-.1, 0), -1)  # original failure, only the teeth move
        self.assertAlmostEqual(gap(-.1, mask[0]), 8.933383, places=5)
        self.assertLess(gap(.1, mask[0]), 0)

    def test_pivot_and_partial_influences_on_both_lips(self):
        # A quarter turn lowers each point by 8 in unweighted space.
        self.assertAlmostEqual(lip_gap((11, 9), (11, 9), (3, 9), -pi/2, .25, .75), 4)
        self.assertEqual(jaw_mask({'head': None, 'jaw': 'head'}, 'jaw', ['head','jaw']), (False, True))

    def test_invalid_binding_fails_before_export(self):
        for parents in ({1: None}, {2: 3}, {2: 1, 1: 2}, {2: None, 1: 1}):
            with self.subTest(parents=parents), self.assertRaises(ValueError):
                jaw_mask(parents, 2, [1, 2])
        for weight in (-.1, 1.1, float('nan')):
            with self.assertRaises(ValueError):
                lip_gap((0, 0), (1, 0), (0, 0), -.1, 0, weight)
