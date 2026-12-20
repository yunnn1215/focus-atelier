import json
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from fastapi.testclient import TestClient

from main import app, base

client = TestClient(app)


class Api(unittest.TestCase):
    def test_demo(self):
        r = client.post(
            "/api/generate", json={"text": "讀書有點累，黑貓，鋼琴為主，鼓聲不要太多"}
        )
        self.assertEqual(r.status_code, 200)
        room = r.json()
        self.assertEqual(room["bpm"], 68)
        self.assertLess(room["drums"], base["drums"])
        self.assertGreater(room["piano"], base["piano"])

    def test_validation(self):
        for payload in [{"text": " "}, {"text": "x" * 501}]:
            self.assertEqual(
                client.post("/api/generate", json=payload).status_code, 422
            )
        for field, value in [
            ("rain", 2),
            ("bpm", 0),
            ("chords", ["bad"] * 4),
            ("animal", "invalid"),
        ]:
            r = client.post(
                "/api/update",
                json={"text": "鼓聲小一點", "current": base | {field: value}},
            )
            self.assertEqual(r.status_code, 422)

    def test_patch(self):
        r = client.post(
            "/api/update", json={"text": "鼓聲少一點，雨聲大一點", "current": base}
        )
        self.assertEqual(r.json(), base | {"drums": 0.12, "rain": 0.62})

    @patch.dict("os.environ", GROQ_API_KEY="mock")
    def test_model(self):
        for obj, status in [
            ({"wind": 0.5}, 200),
            ({"wind": -1}, 502),
            ({"unknown": 3}, 502),
            ({}, 502),
        ]:
            response = httpx.Response(
                200,
                request=httpx.Request("POST", "https://example.org"),
                json={"choices": [{"message": {"content": json.dumps(obj)}}]},
            )
            with patch(
                "main.httpx.AsyncClient.post", new=AsyncMock(return_value=response)
            ):
                r = client.post(
                    "/api/update",
                    json={"text": "風聲大一點", "current": base, "ai": True},
                )
                self.assertEqual(r.status_code, status)
                if status == 200:
                    self.assertEqual(r.json(), base | obj)
