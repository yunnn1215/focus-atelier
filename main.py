import json
import os
import re
from pathlib import Path
from typing import Annotated, Literal

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, ValidationError

app = FastAPI()
Level = Annotated[float, Field(ge=0, le=1)]
Chord = Literal["Cmaj7", "Am7", "Dm7", "G7", "Fmaj7", "Em7"]


class Room(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    bpm: int = Field(ge=55, le=110)
    chords: list[Chord] = Field(min_length=4, max_length=4)
    piano: Level
    bass: Level
    drums: Level
    density: Level
    rain: Level
    wind: Level
    cafe: Level
    master: Level
    animal: Literal["cat", "rabbit", "bear"]
    color: Literal["black", "cream", "brown"]
    scene: Literal["rain", "sun", "night"]
    name: str = Field(min_length=1, max_length=12, pattern=r"^[\w一-龥]+$")


class Request(BaseModel):
    text: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)
    ]
    ai: bool = False


class Update(Request):
    current: Room


base = {
    "bpm": 76,
    "chords": ["Cmaj7", "Am7", "Dm7", "G7"],
    "piano": 0.68,
    "bass": 0.43,
    "drums": 0.32,
    "density": 0.55,
    "rain": 0.42,
    "wind": 0.1,
    "cafe": 0.0,
    "master": 0.65,
    "animal": "cat",
    "color": "black",
    "scene": "rain",
    "name": "墨墨",
}
patterns = {
    "piano": "鋼琴|鍵盤",
    "bass": "低音|bass",
    "drums": "鼓聲?|鼓點",
    "rain": "雨聲?|下雨",
    "wind": "風聲?|微風",
    "cafe": "咖啡廳?|杯聲",
    "master": "主音量",
}


def local(text, current):
    data = current.model_dump() if current else base.copy()
    changed = set()

    def put(**values):
        changed.update(values)
        data.update(values)

    if not current and re.search("夜|深夜|睡", text):
        put(
            scene="night",
            bpm=64,
            chords=["Am7", "Em7", "Fmaj7", "G7"],
            animal="bear",
            color="brown",
            name="栗子",
            rain=0.0,
            wind=0.45,
            drums=0.16,
        )
    elif not current and re.search("閱讀|放鬆|晴|咖啡|陽光", text):
        put(
            scene="sun",
            bpm=84,
            chords=["Fmaj7", "Em7", "Dm7", "G7"],
            animal="rabbit",
            color="cream",
            name="奶糖",
            rain=0.0,
            cafe=0.4,
        )
    for word, animal, name in [
        ("貓", "cat", "墨墨"),
        ("兔", "rabbit", "奶糖"),
        ("熊", "bear", "栗子"),
    ]:
        if word in text:
            put(animal=animal, name=name)
    for word, color in [("黑", "black"), ("白", "cream"), ("棕", "brown")]:
        if word in text:
            put(color=color)
    if re.search("雨天|下雨|雨景", text):
        put(scene="rain")
    elif re.search("夜晚|夜景", text):
        put(scene="night")
    elif re.search("晴天|陽光", text):
        put(scene="sun")
    if "慢" in text or "累" in text:
        put(bpm=max(55, data["bpm"] - 8))
    elif "快" in text:
        put(bpm=min(110, data["bpm"] + 8))
    bpm = re.search(r"(\d+)\s*bpm|bpm\s*(\d+)", text, re.IGNORECASE)
    if bpm:
        put(bpm=min(110, max(55, int(bpm[1] or bpm[2]))))
    for part in re.split(r"[，、,。；\n]|再把|然後", text.lower()):
        for key, pattern in patterns.items():
            if not re.search(pattern, part):
                continue
            value = data[key]
            if re.search("關掉|關閉|靜音|不要(?!太多)", part):
                value = 0.0
            elif re.search("少|小|低一點|不要太多|輕", part):
                value -= 0.2
            elif re.search("大|多|增加|強|為主|提高", part):
                value += 0.2
            elif key in ("wind", "rain", "cafe"):
                value = max(0.35, value)
            else:
                continue
            put(**{key: round(max(0.0, min(1.0, value)), 2)})
    if current and not changed:
        raise HTTPException(422, "試試「鼓聲少一點，雨聲大一點」或「80 BPM」。")
    return Room(**data)


async def create(req, current=None):
    if not req.ai:
        return local(req.text, current)
    key = os.getenv("GROQ_API_KEY")
    if not key:
        raise HTTPException(503, "尚未配置 Groq，請切換本機模式。")
    instruction = (
        "Return only a JSON object for a lo-fi room in C major. Schema: "
        + json.dumps(Room.model_json_schema())
    )
    if current:
        instruction += (
            " Return only explicitly requested changed fields as a flat patch. Current: "
            + current.model_dump_json()
        )
    try:
        async with httpx.AsyncClient(timeout=18) as client:
            response = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": "Bearer " + key},
                json={
                    "model": os.getenv("GROQ_MODEL") or "llama-3.3-70b-versatile",
                    "messages": [
                        {"role": "system", "content": instruction},
                        {"role": "user", "content": req.text},
                    ],
                    "response_format": {"type": "json_object"},
                    "max_tokens": 600,
                },
            )
            response.raise_for_status()
            obj = json.loads(response.json()["choices"][0]["message"]["content"])
            if not isinstance(obj, dict) or not obj:
                raise ValueError()
            return Room.model_validate((current.model_dump() if current else {}) | obj)
    except (
        httpx.HTTPError,
        KeyError,
        IndexError,
        TypeError,
        ValueError,
        ValidationError,
    ):
        raise HTTPException(502, "Groq 連線或格式錯誤，請重試或改用本機模式。")


@app.get("/api/health")
def health():
    return {"ok": True, "ai": bool(os.getenv("GROQ_API_KEY"))}


@app.post("/api/generate")
async def generate(req: Request):
    return await create(req)


@app.post("/api/update")
async def update(req: Update):
    return await create(req, req.current)


app.mount("/", StaticFiles(directory=Path(__file__).parent / "web", html=True))
