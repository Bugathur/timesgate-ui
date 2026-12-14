"""Run locally with python -m unittest test_encode."""
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image, ImageSequence

from encode import FPS, CYCLE, encode
from matrix import matrix


class Encoding(unittest.TestCase):
    def test_sparse_and_dense(self):
        with tempfile.TemporaryDirectory() as folder:
            sparse, dense, grid = (Path(folder)/f"{name}.gif" for name in ("sparse", "dense", "grid"))
            frames = np.zeros((45*FPS, 128, 128, 3), dtype=np.uint8)
            for i, frame in enumerate(frames):
                frame[:, i%100:i%100+20, i//(15*FPS)] = 255
            result = encode(frames, sparse, 45)
            self.assertEqual(result["fps"], FPS)
            self.assertEqual(result["mae"], 0)
            for frame in frames:
                frame[:] = np.random.default_rng(int(frame.argmax())).integers(256, size=frame.shape, dtype=np.uint8)
            result = encode(frames, dense, 45)
            self.assertGreater(result["bytes"], 1024**2)
            self.assertEqual(result["fps"], FPS)
            with Image.open(dense) as im:
                timestamps = [0]
                for frame in ImageSequence.Iterator(im):
                    timestamps.append(timestamps[-1]+frame.info["duration"])
                self.assertTrue({15000, 30000, 45000}.issubset(timestamps))
            matrix(grid, 2, 2, [sparse, dense])
            with Image.open(grid) as im:
                self.assertEqual(im.size, (512, 256))
                self.assertEqual(im.n_frames, CYCLE)
                self.assertEqual(sum(f.info["duration"] for f in ImageSequence.Iterator(im)), 5000)


if __name__ == "__main__":
    unittest.main()
