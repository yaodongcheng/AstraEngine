"""Run locally with the same Python environment as catalog-refine.py."""
import unittest
import numpy as np
import trimesh as tm
from aperture import depth,visibility,profile,iou,embedded


class ApertureTests(unittest.TestCase):
    def test_two_depth_layers_and_mirror(self):
        faces=np.array([[0,1,2],[0,2,3]])
        iris=np.array([[22.,101,-5],[42,101,-5],[42,101,5],[22,101,5]])
        low=iris.copy()
        low[:,1]=105
        low[2:,2]=0
        skin=np.vstack([iris-[0,1,0],low])
        for side in (-1,1):
            flip=[side,1,1]
            globe=depth(iris*flip,faces,side)
            visible=visibility(skin*flip,np.vstack([faces,faces+4]),globe,side)
            self.assertEqual(visible.sum(),400)
            self.assertEqual(iou(visible,np.isfinite(globe)),.5)
            np.testing.assert_equal(profile(visible)[:,1:],np.tile([0.,5.],(40,1)))
            self.assertEqual(profile(~np.ones_like(visible)).shape,(0,3))

    def test_split_pair_rejects_other_uv_and_keeps_skin(self):
        ball=tm.creation.icosphere(subdivisions=3,radius=13)
        left=ball.copy().apply_translation([-32,103,0])
        right=ball.copy().apply_translation([32,103,0])
        mesh=tm.util.concatenate([left,ball,right])
        uv=np.tile([.13,.88],(len(mesh.vertices),1))
        take=embedded(mesh.vertices,mesh.faces,uv)
        np.testing.assert_equal(take,np.repeat([True,False,True],len(ball.faces)))
        self.assertIsNone(embedded(mesh.vertices,mesh.faces,uv*.5))


if __name__=='__main__':
    unittest.main()
