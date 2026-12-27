import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.database import db
from app.main import app

VALID = {"player_name":"Guest","score":720,"success_count":1,"attempts":1,"mode":"classic","best_time_sec":12.0}

class ArenaTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path=patch.object(db,"DB_PATH",Path(self.temp.name)/"arena.db")
        self.path.start()
        self.addCleanup(self.path.stop)
        self.env=patch.dict(os.environ,{"ARENA_SCORE_MODE":"exhibition"})
        self.env.start()
        self.addCleanup(self.env.stop)
        self.client=TestClient(app)
        self.client.__enter__()
        self.addCleanup(self.client.__exit__,None,None,None)
    def test_game_flow(self):
        self.assertTrue(self.client.get("/api/health").json()["score_writes"])
        self.assertEqual(self.client.get("/api/leaderboard").json(),[])
        self.assertEqual(self.client.post("/api/scores",json=VALID).status_code,201)
        self.assertEqual(self.client.get("/api/leaderboard?mode=classic").json()[0]["score"],720)
        self.assertEqual(self.client.get("/api/leaderboard?mode=battle").json(),[])
        self.assertEqual(self.client.get("/api/stats").json()["recognition_rate"],100)
    def test_write_disabled_in_public(self):
        with patch.dict(os.environ,{"ARENA_SCORE_MODE":"readonly"}):
            self.assertFalse(self.client.get("/api/health").json()["score_writes"])
            self.assertEqual(self.client.post("/api/scores",json=VALID).status_code,403)
        self.assertEqual(self.client.get("/api/leaderboard").json(),[])
    def test_invalid_score_rejected(self):
        for change in [{"score":1001},{"score":-1},{"attempts":0},{"success_count":2},{"mode":"hacked"},{"player_name":"  "},{"best_time_sec":31}]:
            with self.subTest(change=change):
                self.assertEqual(self.client.post("/api/scores",json={**VALID,**change}).status_code,422)
        self.assertEqual(self.client.get("/api/leaderboard?mode=invalid").status_code,422)
    def test_delete_unavailable(self):
        result=self.client.post("/api/scores",json=VALID).json()
        self.assertIn(self.client.delete(f"/api/scores/{result['id']}").status_code,(404,405))
        self.assertEqual(len(self.client.get("/api/leaderboard").json()),1)
    def test_unknown_api_not_spa(self):
        self.assertEqual(self.client.get("/api/unknown").status_code,404)
    def test_persistence(self):
        self.client.post("/api/scores",json=VALID)
        with TestClient(app) as other:
            self.assertEqual(other.get("/api/stats").json()["total_games"],1)
if __name__=="__main__":
    unittest.main()
