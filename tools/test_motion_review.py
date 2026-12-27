import unittest
import numpy as np
from motion_review import tracked_regions

class MotionReview(unittest.TestCase):
    def test_dense_tracks_keep_points_beyond_two_remap_chunks(self):
        a=np.zeros((3,4),dtype=np.uint8)
        b=a.copy()
        b[1,2]=200
        xy=np.zeros((2,65535,2),dtype=np.float32)
        xy[:,[32765,32766,65534]]=[2,1]
        stats=tracked_regions([a,b],{'samples':xy})['samples']
        self.assertEqual(stats['coverage'],1)
        self.assertAlmostEqual(stats['delta'],600/65535)

    def test_local_flicker_is_not_hidden_by_a_stable_neighbour(self):
        a=np.zeros((5,7),dtype=np.uint8)
        a[1:3,1:3]=123
        b=np.roll(a,1,axis=1)
        b[1,2]=13
        tracks={'edge':[[[1,1]],[[2,1]]],'adjacent':[[[1,2]],[[2,2]]],
                'object':[[[1,1],[1,2],[5,2]],[[2,1],[2,2],[6,2]]]}
        stats=tracked_regions([a,b],tracks)
        self.assertEqual(stats['edge']['delta'],110)
        self.assertEqual(stats['adjacent']['delta'],0)
        self.assertEqual(stats['object']['delta'],55)
        self.assertAlmostEqual(stats['object']['coverage'],2/3)
        with self.assertRaises(ValueError):tracked_regions([a,b],{'outside':[[[0,1]],[[8,1]]]})
        with self.assertRaises(ValueError):tracked_regions([a,b],{'missing':[[[1,1]]]})
