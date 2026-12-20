# Focus Atelier｜個人化讀書空間

[開啟 Focus Atelier 線上體驗](https://yunnn1215.github.io/focus-atelier/)

GitHub Pages 版使用瀏覽器內的關鍵字規則，支援音樂播放、混音、調整和弦與計時。需要 Groq 時可依下方步驟啟動 Python 版。

在窗邊讀書，用文字選擇陪伴角色、和弦循環和環境聲。隨時調整某一個聲部，保留其他設定。介面提供本機規則 Demo 及選配的 Groq AI。

## 五分鐘開始

使用 Python 3.12，在專案根目錄執行以下指令。Windows 可將 .venv/bin/python 換成 .venv\\Scripts\\python.exe。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn main:app --port 3000
```

在同一台電腦的瀏覽器開啟 http://127.0.0.1:3000/ 。雲端環境已安裝依賴，可直接使用啟動指引。前端使用原生 ES 模組與 Web Audio，免 Node、免打包。FastAPI 同時提供靜態網頁和 API。

1. 先把耳機音量調低。選「深度專注」、「放鬆閱讀」或「夜間學習」，按 ▶ 開始。■ 停止後，下次從第一小節開始。
2. 輸入「下雨的窗邊，黑貓陪我，鋼琴為主，70 BPM」按「生成空間」。本機模式依關鍵字匹配，支援貓、兔、熊，黑、白、棕色及雨天、晴天、夜晚。未匹配的描述會使用預設值。
3. 輸入「鼓聲少一點，雨聲大一點」按「局部調整」。本機模式請用逗號分隔不同指令。可直接拉動音量、鼓密度，調到零即可靜音。
4. 開始 25 分鐘專注，可暫停、重設或切換為 5 分鐘休息。收藏會覆寫本瀏覽器唯一一份設定，重新載入後仍須手動播放。

## 和弦與環境聲

在插畫下方逐小節選 Cmaj7、Am7、Dm7、G7、Fmaj7 或 Em7。播放時會在下次排程該小節時套用，按「收藏設定」可保存。切換情境或重新生成會換掉手動設定。按「純音樂」可同時淡出三個環境聲部，再按一次恢復。瀏覽器會記住開關。

Windows 已安裝舊版時，只需將更新包的 web 資料夾合併至含 main.py 的專案目錄，取代同名檔案後按 Ctrl + F5。若服務已停止，在該目錄的 Anaconda Prompt 執行 `.venv\Scripts\python.exe -m uvicorn main:app --port 3000`。

## AI 與隱私

預設不傳送內容給第三方。若要實測 Groq，於後端主機的秘密設定提供 GROQ_API_KEY，選用 GROQ_MODEL 覆寫預設 llama-3.3-70b-versatile。請先確認帳號可用模型與用量。參見 [.env.example](.env.example)，本機可透過 Docker 的 --env-file .env 載入，直接啟動 Uvicorn 時需先匯出變數。勿提交金鑰。重啟後選 Groq AI，提示文字與局部修改所需的設定會交給 Groq。失敗時保留目前畫面，可再按原按鈕或切回 Demo。

- GET /api/health 回報服務及金鑰有無，不驗證金鑰效力。
- POST /api/generate 接受 {"text":"夜間學習","ai":false}。POST /api/update 另需 current，內容為目前完整設定。互動規格見 /docs。
- main.py 透過 JSON Schema 提示模型，Pydantic 驗證合併後的欄位、四個和弦、55–110 BPM 與 0–1 音量。模型可能誤解語意，請確認調整結果。
- web/audio.js 每 30 毫秒排程接下來 140 毫秒的事件。以 C 大調音集合、4/4 拍、每小節一和弦，合成鍵盤、根音 Bass 和鼓。音量漸變，重新生成時淡出舊聲部，主輸出使用動態壓縮。長時間背景分頁可能受瀏覽器節流影響。

## 部署與驗證

```sh
docker build -t focus-atelier:dev .
docker run --rm -p 127.0.0.1:3000:3000 focus-atelier:dev
```

若在本雲端代理環境建置，使用 docker build --secret id=ca,src=/etc/ssl/certs/ca-certificates.crt -t focus-atelier:dev . 暫時掛載可信憑證。容器讀取 PORT，預設 3000。可部署至支援 Docker 的 HTTPS 平台。公開提供 AI 前請在閘道配置身分驗證、速率限制及用量上限。

```sh
.venv/bin/python -m unittest discover -s tests -v
# 下列測試需先啟動網站，另需 Python Playwright 和 /usr/bin/chromium
python tests/browser.py
python tests/sound.py
```

本次通過 4 項後端測試、Ruff、Chromium 桌面與 360px 手機尺寸操作、音訊訊號及停止靜音檢查、Docker 建置及容器 API 測試。模型測試使用模擬回應。未實測真實 Groq、人工聽感、實體手機或外部部署。

## 素材與參考

web/scene.js 的 SVG 插畫及 web/audio.js 的音色、雨風噪音和咖啡廳杯聲均由本專案以程式生成，無外部圖片或音檔。互動概念參考 [lofield.fm](https://lofield.fm/)、[Noisli](https://www.noisli.com/)、[Endel](https://endel.io/) 和 [Spirit City](https://store.steampowered.com/app/2113850/)。技術參考 [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)、[Groq](https://console.groq.com/docs/overview) 與 [FastAPI](https://fastapi.tiangolo.com/)。

## 期末展示稿（約 2–3 分鐘）

**開場**　我讀不同科目時想要的節奏和環境聲不同。有時候我已經喜歡一首歌，只想讓鼓小聲一點。Focus Atelier 讓我用一句話調整正在聽的讀書空間。

**示範**　先指出目前使用的生成模式。輸入「我今天要讀機器學習，有點累，鋼琴為主，鼓聲不要太多，下雨的窗邊有一隻黑貓」。生成後按播放，指出 BPM、四個和弦及角色。再輸入「鼓聲少一點，雨聲大一點」，按局部調整，比對滑桿與不變的和弦。啟動計時器並收藏。

**原理**　AI 模式由模型把文字轉為 JSON，後端檢查數值，再由瀏覽器依音符和節奏即時合成。這樣可以單獨控制一個聲部。若使用 Demo，請說明今天的 JSON 是本機關鍵字規則產生，模型連線仍待驗證。

**收尾**　目前支援有限和弦與四小節循環。下一步可以增加樂句變化，再透過聽感回饋改善長時間播放體驗。
