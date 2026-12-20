# Color Studio｜配色產生與收藏工具

Color Studio 是一個互動式全端 Web 應用程式：使用者選一個主色和配色規則（類似色、互補色、三角色、單色），系統用 HSL 色相運算產生一組 60–30–10 配色，即時預覽套在網頁版面上的效果；註冊登入後可以把配色儲存到資料庫，之後查看、修改、刪除自己的配色。另有色彩教學頁說明 HSL、配色規則與比例法則。

## 系統架構

```mermaid
flowchart LR
    subgraph Browser["瀏覽器（Frontend）"]
        A["public/index.html<br/>四個頁面：工作台 / 教學 / 我的配色 / 登入"]
        B["public/script.js<br/>配色演算法 + Fetch 呼叫 API"]
        C["public/style.css<br/>RWD 響應式排版"]
    end
    subgraph Render["Render（Backend）"]
        D["server.js<br/>Express 伺服器"]
        E["src/routes/auth.js<br/>註冊 / 登入 / JWT"]
        F["src/routes/palettes.js<br/>配色 CRUD"]
        G["src/middleware/auth.js<br/>驗證 JWT"]
    end
    subgraph Atlas["MongoDB Atlas（Database）"]
        H[("users")]
        I[("palettes<br/>userId 引用 users")]
    end
    B -->|"Fetch / JSON<br/>Authorization: Bearer token"| D
    D --> E
    D --> F
    F --> G
    E --> H
    F --> I
```

資料流：前端用 Fetch 把 JSON 送到 Express 的 RESTful API；需要登入的 API 先經過 auth middleware 驗證 JWT，再由 Mongoose 讀寫 MongoDB Atlas。回傳的 JSON 由前端直接更新畫面，不重新載入頁面（AJAX）。

## 專案結構

```
final_project/
├── server.js
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── src/
│   ├── models/
│   ├── middleware/auth.js
│   └── routes/
├── .env.example
└── package.json
```

## 環境設定與啟動

前置需求：Node.js 18 以上、一個 MongoDB Atlas 免費叢集。

1. 在 [MongoDB Atlas](https://www.mongodb.com/atlas) 建立免費叢集，新增 Database User，並在 Network Access 允許你的 IP（部署到 Render 時需允許 `0.0.0.0/0`）。
2. 複製 `.env.example` 為 `.env`，填入連線字串與 JWT 密鑰：

   ```
   MONGODB_URI=mongodb+srv://帳號:密碼@cluster0.xxxxx.mongodb.net/color-studio
   JWT_SECRET=一串很長的隨機文字
   PORT=3000
   ```

   `.env` 已列入 `.gitignore`，不要上傳到 GitHub。
3. 安裝套件並啟動：

   ```bash
   npm install
   npm start
   ```

4. 打開 <http://localhost:3000>。打開 <http://localhost:3000/api/health> 可確認伺服器與資料庫連線狀態。

## API 文件摘要

所有回應皆為 JSON；錯誤格式為 `{ "error": "訊息" }`。標示 🔒 的 API 需帶 `Authorization: Bearer <token>`。

| 方法 | 路徑 | 說明 | 請求內容 |
|---|---|---|---|
| POST | `/api/auth/register` | 註冊 | `{ name, email, password }`（密碼至少 8 字） |
| POST | `/api/auth/login` | 登入，回傳 JWT token | `{ email, password }` |
| GET | `/api/auth/me` 🔒 | 目前登入使用者 | — |
| GET | `/api/palettes` 🔒 | 列出我的配色 | — |
| GET | `/api/palettes/:id` 🔒 | 讀取一組配色 | — |
| POST | `/api/palettes` 🔒 | 新增配色 | `{ name, colors: [{ hex, ratio }] }` |
| PUT | `/api/palettes/:id` 🔒 | 修改配色 | 同上 |
| DELETE | `/api/palettes/:id` 🔒 | 刪除配色（回傳 204） | — |
| GET | `/api/health` | 健康檢查 | — |

資料庫設計（MongoDB Atlas，2 個 collections）：

- `users`：`name`、`email`（unique）、`passwordHash`（bcrypt 加密，不存明文）、`createdAt` / `updatedAt`
- `palettes`：`userId`（引用 `users`）、`name`、`colors: [{ hex, ratio }]`、`createdAt` / `updatedAt`

權限管理：配色 API 的每次查詢都帶 `userId = 登入者`，使用者只能存取自己的配色。

## 雲端部署（Render）

1. 把專案推上 GitHub。
2. 在 [Render](https://render.com) 新增 Web Service，連接此 repo。
3. Build Command 填 `npm install`，Start Command 填 `npm start`。
4. 在 Environment 設定 `MONGODB_URI` 與 `JWT_SECRET`（不要把 `.env` 上傳）。
5. 確認 MongoDB Atlas 的 Network Access 已允許 `0.0.0.0/0`，部署完成後用 Render 給的網址開啟網站，並以 `/api/health` 檢查資料庫連線。

## Git 協作方式

採用 Feature Branch 工作流：不直接 commit 到 `main`。每項工作開一條分支（例如 `feature/palette-crud`、`fix/login-validation`），完成後發 Pull Request，經組員 Code Review 後才合併回 `main`。

## AI 工具使用說明

本專案使用 AI 工具（Muse）協助：依課程要求檢視既有程式、刪減超出範圍的功能（網頁視覺編輯器、色相環、對比度檢測等）、補齊前後端串接（Fetch、登入介面、配色儲存介面）、整理 README 與部署步驟。所有程式碼均經組員閱讀、理解後才提交，並在本機實際執行驗證註冊、登入與配色 CRUD 流程。