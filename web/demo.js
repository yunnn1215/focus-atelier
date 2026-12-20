// GitHub Pages runs without FastAPI. Keep the same room format and presets.
const base = {
  bpm: 76, chords: ["Cmaj7", "Am7", "Dm7", "G7"],
  piano: .68, bass: .43, drums: .32, density: .55,
  rain: .42, wind: .1, cafe: 0, master: .65,
  animal: "cat", color: "black", scene: "rain", name: "墨墨",
};
const channels = {
  piano: /鋼琴|鍵盤/, bass: /低音|bass/i, drums: /鼓/,
  rain: /雨/, wind: /風/, cafe: /咖啡|杯聲/, master: /主音量/,
};

export function demo(text, current) {
  const room = structuredClone(current ?? base);
  const patch = {};
  if (!current && /夜|睡/.test(text)) {
    Object.assign(room, {
      scene: "night", bpm: 64, chords: ["Am7", "Em7", "Fmaj7", "G7"],
      animal: "bear", color: "brown", name: "栗子", rain: 0, wind: .45, drums: .16,
    });
  } else if (!current && /閱讀|放鬆|晴|咖啡|陽光/.test(text)) {
    Object.assign(room, {
      scene: "sun", bpm: 84, chords: ["Fmaj7", "Em7", "Dm7", "G7"],
      animal: "rabbit", color: "cream", name: "奶糖", rain: 0, cafe: .4,
    });
  }
  if (/貓/.test(text)) Object.assign(patch, { animal: "cat", name: "墨墨" });
  if (/兔/.test(text)) Object.assign(patch, { animal: "rabbit", name: "奶糖" });
  if (/熊/.test(text)) Object.assign(patch, { animal: "bear", name: "栗子" });
  if (/黑/.test(text)) patch.color = "black";
  if (/白/.test(text)) patch.color = "cream";
  if (/棕/.test(text)) patch.color = "brown";
  if (/雨天|下雨|雨景/.test(text)) patch.scene = "rain";
  else if (/夜晚|夜景/.test(text)) patch.scene = "night";
  else if (/晴天|陽光/.test(text)) patch.scene = "sun";
  const bpm = text.match(/(\d+)\s*bpm|bpm\s*(\d+)/i);
  if (bpm) patch.bpm = Math.min(110, Math.max(55, Number(bpm[1] || bpm[2])));
  else if (/慢|累/.test(text)) patch.bpm = Math.max(55, room.bpm - 8);
  else if (/快/.test(text)) patch.bpm = Math.min(110, room.bpm + 8);
  for (const part of text.split(/[，、,。；\n]|再把|然後/)) {
    for (const [key, pattern] of Object.entries(channels)) {
      if (!pattern.test(part)) continue;
      let value = patch[key] ?? room[key];
      if (/關掉|關閉|靜音|不要(?!太多)/.test(part)) value = 0;
      else if (/少|小|低一點|不要太多|輕/.test(part)) value -= .2;
      else if (/大|多|增加|強|為主|提高/.test(part)) value += .2;
      else if (["rain", "wind", "cafe"].includes(key)) value = Math.max(.35, value);
      else continue;
      patch[key] = Math.round(Math.max(0, Math.min(1, value)) * 100) / 100;
    }
  }
  if (current && !Object.keys(patch).length)
    return { detail: "試試「鼓聲少一點，雨聲大一點」或「80 BPM」。" };
  return { ...room, ...patch };
}
