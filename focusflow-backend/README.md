# FocusFlow AI

教學影片的 AI 問答與時間點回溯平台。Node.js + Express，資料庫可用本機檔案（免安裝）或 MongoDB Atlas。
功能與系統手冊的對照見 `COVERAGE.md`。

## 最快上手（不需要 MongoDB）
1. `npm install`
2. `copy .env.example .env`（Mac 用 `cp`）
3. `npm start`，瀏覽器開 `http://localhost:3000/`
4. 管理員入口：`http://localhost:3000/admin`，預設帳號 `admin@example.com`／`ChangeMe123`（首次登入會要求改密碼）

學生與教師由 `/` 登入；教師帳號由管理員在「使用者」頁建立；學生可自行註冊，再由教師加入修課名單。
資料存在 `data/focusflow.json`（備份就是複製此檔，頭像與回報截圖在 `data/uploads/`）。此模式適合單機測試。

## 設定（.env）
| 項目 | 說明 |
|---|---|
| `MONGODB_URI`、`JWT_SECRET` | 正式上線改用 MongoDB Atlas 時必填；本機模式留空即可（金鑰會自動產生） |
| `ADMIN_EMAIL`、`ADMIN_PASSWORD` | 第一次啟動時建立管理員 |
| `GEMINI_API_KEY` | 填入後啟用語意檢索與生成式回答；更換後到「上傳影片」按「重新建立索引」 |
| `ALLOW_GENERAL_ANSWER` | `true` 時，課程找不到依據會改用 AI 一般知識回答（標示非教材） |
| `SIM_THRESHOLD`、`DEBUG_QA` | 調整判斷門檻；`DEBUG_QA=true` 會在伺服器印出相似度分數 |
| `DAILY_LIMIT` | 全站每日提問上限（管理員可為個別學生覆寫） |
| `SMTP_*`、`APP_URL`、`MAIL_FROM` | 忘記密碼寄送驗證碼；未設定時驗證碼只會印在伺服器日誌 |
| `PIPELINE_SECRET` | 外部轉寫程式回報片段用的共享密鑰 |
| `FEEDBACK_URL` | 「意見回饋」按鈕連結（選填） |

## 專案結構
```
src/server.js        入口        src/routes/        API（auth、courses、videos、qa、admin、
src/models*.js       資料模型                       notifications、feedback、dashboard）
src/localdb.js       本機檔案資料庫    src/services/    ai、segmenter、notify、mail、files、usage、account
public/              前端（index.html、app.js、style.css）
```

## 逐字稿格式
支援：每行 `mm:ss 內容`、YouTube 轉錄稿（時間單獨一行）、SRT、WebVTT；必須含時間碼。

## 上線建議
1. 主機需 Node 18+；`npm ci --omit=dev`，設好 `.env`（填 `MONGODB_URI`、`JWT_SECRET`）。
2. `pm2 start src/server.js --name focusflow` 常駐，Nginx 反向代理 3000 埠並掛 HTTPS，`APP_URL` 設為正式網址。
3. 資料庫改用 Atlas 後，本機檔案的資料不會自動搬過去。

## 已知限制
- 後端與前端以模擬環境測過整套流程，**尚未連真實的 MongoDB、Gemini、SMTP 與瀏覽器驗收**。
- 未完成項目見 `COVERAGE.md`。
