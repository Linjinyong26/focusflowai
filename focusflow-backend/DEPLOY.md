# 上線步驟（Render + MongoDB Atlas，皆有免費方案）

## 重要觀念
- Render 免費主機**閒置 15 分鐘會休眠**，下一個人開網站要等約 1 分鐘喚醒；每次重啟本機硬碟會清空。所以正式上線一定要用 MongoDB Atlas（資料）；頭像與回報截圖已改存資料庫，不受影響。
- 想要不休眠，需升級 Render 付費方案（價格以官網為準）。
- 本機測試用的資料（`data/`）不會自動搬到雲端，上線後是一份全新的資料。

## 一、MongoDB Atlas（資料庫）
1. 到 mongodb.com/atlas 註冊，建立 **Free** 叢集（0.5 GB）。
2. 左側 **Database Access** → 新增資料庫使用者，記下帳號和密碼（密碼避免 `@ : / ?` 等符號）。
3. 左側 **Network Access** → Add IP Address → **Allow access from anywhere**（`0.0.0.0/0`）。Render 免費方案的對外 IP 不固定，所以必須這樣設；因此資料庫密碼要夠強。
4. 叢集頁按 **Connect → Drivers**，複製連線字串，把 `<password>` 換成你的密碼，並在 `.mongodb.net/` 後面加上 `focusflow`：
   `mongodb+srv://帳號:密碼@cluster0.xxxxx.mongodb.net/focusflow?retryWrites=true&w=majority`

## 二、程式碼放到 GitHub
照之前的做法用 GitHub Desktop 發布。注意：專案檔案在儲存庫的 `focusflow-backend` 資料夾底下。`.env`、`data/`、`node_modules/` 不要上傳。

## 三、Render（執行程式）
1. 到 render.com 用 GitHub 帳號登入。
2. **New → Web Service** → 選你的儲存庫。
3. 設定：
   - **Root Directory**：`focusflow-backend`
   - **Runtime**：Node
   - **Build Command**：`npm install`
   - **Start Command**：`npm start`
   - **Instance Type**：Free
4. **Environment Variables**（環境變數）新增：

| 名稱 | 值 |
|---|---|
| `MONGODB_URI` | 上面的連線字串 |
| `JWT_SECRET` | 一長串隨機文字（本機執行 `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` 產生） |
| `ADMIN_EMAIL` | 你的管理員 Email |
| `ADMIN_PASSWORD` | **自己的強密碼**（不能用 `ChangeMe123`，否則程式會拒絕啟動） |
| `APP_URL` | 部署完成後 Render 給的網址（`https://xxx.onrender.com`） |
| `GEMINI_API_KEY` | （選填）啟用 AI 語意問答 |
| `EMBED_DIMS` | （選填）建議 `768`，節省資料庫空間 |
| `ALLOW_GENERAL_ANSWER` | （選填）`true` 才會在找不到依據時用一般知識回答 |
| `SMTP_HOST` 等 | （選填）忘記密碼寄信用 |

5. 按 **Create Web Service**，等部署完成（幾分鐘）。

## 四、驗收
1. 開 `https://你的網址/api/health`，應顯示 `{"ok":true}`。
2. 開 `https://你的網址/admin`，用 `ADMIN_EMAIL`／`ADMIN_PASSWORD` 登入。
3. 建立教師帳號 → 教師建立課程、加入影片 → 學生註冊並加入名單 → 提問，走一遍。
4. 影片播放器需要 HTTPS 才能正常顯示，Render 已自動提供。

## 五、使用學校網址（例如 focusflow.ntub.edu.tw）
Render 支援自訂網域與免費憑證（Settings → Custom Domains）。但網域的 DNS 設定要由學校資訊單位處理（指向 Render 給的位址），請先向學校確認。

## 六、之後更新程式
GitHub Desktop 修改後 Commit → Push origin，Render 會自動重新部署。

## 七、免費方案的限制
- Atlas Free：0.5 GB 儲存、每 7 天 10 GB 傳輸、每秒 100 次操作。每個影片片段的向量在預設 3072 維時約佔 24 KB，數千個片段就會用掉不少空間，建議設 `EMBED_DIMS=768`。
- Render Free：閒置休眠、每月免費時數有限。正式使用（整個學期給全班用）建議評估付費方案或學校主機。

## 改放學校主機的做法
Node 18+、`npm ci --omit=dev`、同樣設定上述環境變數（`PORT` 預設 3000）、`pm2 start src/server.js --name focusflow` 常駐，Nginx 反向代理並掛 HTTPS。
