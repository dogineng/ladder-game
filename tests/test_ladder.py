"""Unit and Flask integration tests for the Ladder Game."""

import unittest

from app import app
from ladder_logic import create_ladder_game, generate_rungs, trace_path


class TestLadderLogic(unittest.TestCase):
    def test_no_adjacent_rungs_on_same_row(self):
        for count in range(2, 13):
            rows, rungs = generate_rungs(count, seed=42 + count)
            self.assertEqual(len(rungs), rows)
            for row in rungs:
                for idx in range(len(row) - 1):
                    self.assertGreater(
                        row[idx + 1] - row[idx],
                        1,
                        f"Adjacent rungs found in row {row}",
                    )

    def test_bijection_for_all_participant_counts(self):
        for count in range(2, 13):
            participants = [f"유저{i}" for i in range(1, count + 1)]
            results = [f"상품{i}" for i in range(1, count + 1)]
            game = create_ladder_game(participants, results, count=count, seed=100 + count)
            end_cols = [t["end_col"] for t in game["traces"]]
            self.assertEqual(sorted(end_cols), list(range(count)))

    def test_trace_path_matches_simple_swap(self):
        rungs = [[0], []]
        t0 = trace_path(0, rungs, rows=2)
        t1 = trace_path(1, rungs, rows=2)
        self.assertEqual(t0["end_col"], 1)
        self.assertEqual(t1["end_col"], 0)

    def test_invalid_participant_count_raises(self):
        with self.assertRaises(ValueError):
            create_ladder_game(["혼자"], ["결과"], count=1)


class TestFlaskEndpoints(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_index_page_loads(self):
        res = self.client.get("/")
        self.assertEqual(res.status_code, 200)
        html = res.get_data(as_text=True)
        self.assertIn("사다리타기 게임", html)
        self.assertIn("fanfare.svg", html)

    def test_health_endpoint(self):
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json(), {"status": "ok"})

    def test_api_generate_valid_payload(self):
        res = self.client.post(
            "/api/generate",
            json={
                "count": 4,
                "participants": ["철수", "영희", "민수", "지은"],
                "results": ["커피", "면제", "치킨", "간식"],
            },
        )
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["count"], 4)
        self.assertEqual(len(data["traces"]), 4)

    def test_api_generate_rejects_out_of_range(self):
        res = self.client.post(
            "/api/generate",
            json={"count": 1, "participants": ["철수"], "results": ["커피"]},
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("error", res.get_json())


if __name__ == "__main__":
    unittest.main()
