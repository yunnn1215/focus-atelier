import { Player, tracks, chords } from "./audio.js";
import { scene } from "./scene.js";
const $ = (id) => document.getElementById(id);
const pages = location.hostname.endsWith(".github.io");
if (pages) {
  $("engine").replaceWith(Object.assign(document.createElement("small"), {
    textContent: "本機規則 · Demo",
  }));
}
const player = new Player(),
  input = document.querySelector("textarea");
let room,
  playing = false,
  busy = false;
const say = (text) => ($("message").textContent = text);
const bars = Array.from({ length: 4 }, (_, i) => {
  const label = document.createElement("label");
  label.textContent = `第 ${i + 1} 小節`;
  const select = document.createElement("select");
  for (const chord of Object.keys(chords)) select.add(new Option(chord, chord));
  select.onchange = () => {
    room.chords[i] = select.value;
    player.set(room);
    say(playing ? "輪到這個小節時換和弦。" : "和弦已更新，按 ▶ 試聽。");
  };
  label.append(select);
  $("progression").append(label);
  return select;
});
function solo(on) {
  player.muteAmbience(on);
  $("solo").setAttribute("aria-pressed", String(on));
  $("solo").textContent = on ? "純音樂 · 開" : "純音樂 · 關";
}
$("solo").onclick = () => {
  solo(!player.muted);
  try {
    localStorage.setItem("atelierMusicOnly", String(player.muted));
  } catch { /* Keep the preference for this session. */ }
};
try {
  solo(localStorage.getItem("atelierMusicOnly") === "true");
} catch { solo(false); }
const labels = ["鋼琴", "低音", "鼓聲", "雨聲", "風聲", "杯聲", "鼓密度"];
for (const [i, key] of [...tracks, "density"].entries()) {
  $("mix").insertAdjacentHTML(
    "beforeend",
    `<label>${labels[i]}<input type="range" min="0" max="100" id="${key}"><output></output></label>`,
  );
}
for (const k of [...tracks, "density", "master"]) {
  $(k).oninput = () => {
    room[k] = Number($(k).value) / 100;
    if (k !== "master") $(k).nextElementSibling.value = $(k).value;
    player.set(room);
  };
}
function render() {
  $("art").innerHTML = scene(room);
  $("title").textContent =
    { rain: "雨落窗邊", sun: "午後暖陽", night: "月光書房" }[room.scene] +
    " · " +
    room.name;
  $("notes").textContent =
    room.bpm + " BPM · C 大調";
  bars.forEach((select, i) => { select.value = room.chords[i]; });
  for (const key of [...tracks, "density", "master"]) {
    $(key).value = Math.round(room[key] * 100);
    if (key !== "master") $(key).nextElementSibling.value = $(key).value;
  }
  player.set(room);
}
async function play(on) {
  try {
    if (on) await player.start();
    else player.stop();
    playing = on;
  } catch {
    playing = false;
    player.stop();
    say("音訊啟動失敗，請再次點選播放。");
  }
  $("play").textContent = playing ? "■" : "▶";
  $("play").ariaLabel = playing ? "停止播放" : "開始播放";
  $("state").textContent = playing ? "播放中" : "待播放";
}
$("play").onclick = () => play(!playing);
async function request(update, text) {
  if (busy) return;
  if (!text.trim()) return say("請先輸入需求或選擇情境。");
  busy = true;
  const ai = !pages && $("engine").value === "ai";
  say(ai ? "Groq 生成中…" : "本機處理中…");
  const controls = document.querySelectorAll(
    ".prompt button,select,input,textarea",
  );
  controls.forEach((c) => (c.disabled = true));
  try {
    let result;
    if (pages) {
      const { demo } = await import("./demo.js");
      result = demo(text, update ? room : undefined);
      if (result.detail) return say(result.detail);
    } else {
      const res = await fetch("/api/" + (update ? "update" : "generate"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, ai, current: update ? room : undefined }),
        signal: AbortSignal.timeout(24000),
      });
      result = await res.json();
      if (!res.ok)
        return say(
          typeof result.detail === "string"
            ? result.detail
            : "請檢查需求後重試。",
        );
    }
    const restart =
      playing &&
      (!update ||
        room.bpm !== result.bpm ||
        String(room.chords) !== String(result.chords));
    room = result;
    render();
    if (restart) await play(true);
    say(
      (ai ? "Groq AI" : "本機規則") +
        (update ? " 已調整" : " 已生成") +
        " · " +
        (playing ? "播放中" : "按 ▶ 播放"),
    );
  } catch {
    say("連線失敗，請重試。");
  } finally {
    controls.forEach((c) => (c.disabled = false));
    busy = false;
  }
}
document.querySelector("form").onsubmit = (e) => {
  e.preventDefault();
  request(false, input.value);
};
$("update").onclick = () => request(true, input.value);
for (const button of $("presets").children)
  button.onclick = () => {
    input.value = button.textContent;
    request(false, input.value);
  };
$("save").onclick = () => {
  try {
    localStorage.setItem("atelier1", JSON.stringify(room));
    say("已收藏，下次開啟自動載入。");
  } catch {
    say("瀏覽器不允許儲存。");
  }
};
let rest = false,
  seconds = 1500,
  deadline = 0;
function tick() {
  if (deadline) {
    seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    if (!seconds) {
      deadline = 0;
      say(rest ? "休息結束，準備開始！" : "專注完成，休息一下吧！");
    }
  }
  $("clock").textContent = [Math.floor(seconds / 60), seconds % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
  $("start").textContent = deadline
    ? "暫停"
    : seconds && seconds < (rest ? 300 : 1500)
      ? "繼續"
      : rest
        ? "開始休息"
        : "開始專注";
  $("mode").textContent = rest ? "切換專注" : "切換休息";
}
$("reset").onclick = () => {
  deadline = 0;
  seconds = rest ? 300 : 1500;
  tick();
};
$("mode").onclick = () => {
  rest = !rest;
  $("reset").click();
};
$("start").onclick = () => {
  if (!seconds) $("reset").click();
  deadline = deadline ? 0 : Date.now() + seconds * 1000;
  tick();
};
setInterval(tick, 250);
try {
  const saved = JSON.parse(localStorage.getItem("atelier1"));
  if (
    saved &&
    saved.chords.length === 4 &&
    saved.chords.every((c) => Object.hasOwn(chords, c)) &&
    saved.bpm >= 55 &&
    saved.bpm <= 110 &&
    [...tracks, "master", "density"].every(
      (k) => Number.isFinite(saved[k]) && saved[k] >= 0 && saved[k] <= 1,
    ) &&
    ["black", "cream", "brown"].includes(saved.color) &&
    ["night", "rain", "sun"].includes(saved.scene)
  ) {
    room = saved;
    render();
    say("已載入收藏設定。");
  }
} catch {
  room = null;
}
if (!room) await request(false, "深度專注");
