 
 # 🏬 StockOnHand2Cash – Full Stack AI Commerce Back-Office (with JWT Auth)


**Tech stack:**  
- Backend: **.NET 8 Web API**, EF Core, SQL Server, Shopify REST Admin API  
- Frontend: **React + TypeScript + Vite** (SPA, commerce back-office style)  
- Infra: **Docker**, **Docker Compose**, sample **Kubernetes** manifests  
- AI: **OpenAI-style Chat Completion API** for **stock analyst & assistant**

**Author:** **Software Developer: Gregorio Godin Jr**

---

## 📂 Project Structure

```text
StockOnHand2Cash/
│── StockOnHand2Cash.sln
│── README.md
│
├── backend-dotnet/
│   └── StockOnHand2Cash.Api/
│       │── StockOnHand2Cash.Api.csproj
│       │── Program.cs
│       │── appsettings.json
│       │── wwwroot/                   ← React SPA build output
│       │
│       ├── Models/
│       │   ├── Product.cs
│       │   ├── Order.cs
│       │   ├── OrderItem.cs
│       │   └── AiQuery.cs
│       │
│       ├── Data/
│       │   └── AppDbContext.cs
│       │
│       ├── Services/
│       │   ├── ShopifyDtos.cs
│       │   ├── ShopifyClient.cs
│       │   ├── ShopifySyncService.cs
│       │   ├── AiClient.cs
│       │   └── AiStockAnalystService.cs
│       │
│       └── Migrations/
│           └── README.txt
│
├── frontend/
│   │── package.json
│   │── vite.config.ts
│   │── tsconfig.json
│   │── index.html
│   └── src/
│       │── main.tsx
│       │── App.tsx
│       │── index.css
│       │── api.ts
│       └── pages/
│           ├── DashboardPage.tsx
│           ├── ProductsPage.tsx
│           ├── OrdersPage.tsx
│           ├── AiAssistantPage.tsx
│           └── SettingsPage.tsx
│
├── infra/
│   ├── docker/
│   │   ├── Dockerfile
│   │   └── docker-compose.yml
│   └── k8s/
│       ├── api-deployment.yaml
│       └── sql-deployment.yaml
│
└── .github/
    └── workflows/
        └── ci.yml
```
# 🧠 AI Implementation (Stock Analyst & Assistant)

# 1. AI Configuration

AI is configured in backend-dotnet/StockOnHand2Cash.Api/appsettings.json:
```
"Ai": {
  "Provider": "openai",
  "ApiKey": "YOUR_AI_API_KEY",
  "Model": "gpt-4.1-mini",
  "BaseUrl": "https://api.openai.com/v1/chat/completions"
}
```

- Provider – logical name (currently not used in code, but good for future multi-provider support).
- ApiKey – your OpenAI (or compatible) API key.
- Model – e.g., gpt-4.1-mini, gpt-4.1, or any chat model your provider supports.
- BaseUrl – any OpenAI-compatible chat completion endpoint.

If Ai:ApiKey is empty, the backend returns a friendly message:
```
"AI API key is not configured. Please set Ai:ApiKey in appsettings.json."
```

# 2. AI Backend Architecture
Core AI classes:
- AiClient
- AiStockAnalystService
- AiQuery model (can be extended to store Q/A history)

AiClient.cs

- Wraps HttpClient and calls the OpenAI-style Chat Completion API.
- Sends messages as an array:
- { role: "system" | "user" | "assistant", content: "..." }

Extracts choices[0].message.content from the JSON.

AiStockAnalystService.cs
- Pulls live metrics from EF Core:
- Total products
- Total orders
- Total revenue
- Top 10 best-selling items
- Serializes this context as JSON and sends it into the AI as part of the prompt.
- The system prompt is designed as a “senior commerce back-office analyst for an e-commerce cosmetics brand” so answers are domain-specific.

AI Flow (High Level)
flowchart TD
    A[React AiAssistantPage<br/>User types question] --> B[/POST /api/ai/stock-analyst/]
    B --> C[AiStockAnalystService.AnalyseAsync]
    C --> D[EF Core<br/>AppDbContext]
    D --> C
    C --> E[AiClient.ChatAsync]
    E -->|HTTP POST<br/>Ai:BaseUrl| F[OpenAI-style API]
    F -->|JSON response| E
    E --> C
    C --> B
    B --> A[Show AI answer in chat bubble]

3. AI Endpoints
POST /api/ai/stock-analyst

Request body:

{
  "question": "Which products are low on stock and should be reordered first?"
}


Response:

{
  "question": "Which products are low on stock and should be reordered first?",
  "answer": "Based on current inventory and sales data, the following products are lowest in stock and high in demand: ... (AI-generated text)"
}

GET /api/ai/stock-analyst/daily-summary

No body required.

Generates a short daily briefing based on products + orders + best sellers.

Example response:

{
  "summary": "- Today you processed 42 orders...\n- Total revenue ~ $4,320.50...\n- Top seller: 'Vitamin C Serum'...\n..."
}

4. AI Assistant Frontend

Key file: frontend/src/pages/AiAssistantPage.tsx

Chat-style UI:

Stores messages in local state

Sends user question to /api/ai/stock-analyst

Appends AI reply to message list

Core logic:

const res = await api.post<{ answer: string }>("/ai/stock-analyst", {
  question: userMsg.text
});
const aiMsg: Message = {
  id: Date.now() + 1,
  from: "ai",
  text: res.data.answer
};
setMessages((prev) => [...prev, aiMsg]);


The AI assistant is fully wired end-to-end:

React → Axios → /api/ai/stock-analyst

Backend collects context from DB → AiStockAnalystService

Calls AI via AiClient and returns the answer

React renders AI message as a bubble

🔄 Shopify Sync Implementation

Services:

ShopifyClient:

Uses Shopify:Domain, Shopify:AccessToken, Shopify:ApiVersion

Methods:

GetProductsAsync(int limit = 100)

GetOrdersAsync(int limit = 100, string status = "any")

ShopifySyncService:

SyncProductsAsync():

Maps Shopify products → Product (with inventory, images, status)

SyncOrdersAsync():

Maps Shopify orders + line items → Order + OrderItem

Clears and re-inserts line items on re-sync to stay consistent.

Endpoints:

POST /api/shopify/sync/products

POST /api/shopify/sync/orders

📊 Dashboard Implementation

Endpoint: GET /api/shopify/dashboard

Returns:

total_products

total_orders

total_revenue

today_sales_total

today_orders_count

best_sellers (top 5 by quantity sold)

low_stock_alerts (inventory < 10)

near_expiry_alerts (expiry within 30 days)

on_sale_items

recent_transactions (latest 10 orders)

author = "Software Developer: Gregorio Godin Jr"

Frontend: DashboardPage.tsx

KPI cards (totals + today’s numbers)

Best seller bar chart (Recharts)

Alert cards (low stock, near expiry, on sale)

Recent transaction table

Shows author signature at the bottom

⚙️ Setup & Run
1️⃣ Prerequisites

.NET 8 SDK

Node.js (18+ / 20+)

SQL Server (local / Docker)

Shopify Admin API token

OpenAI (or compatible) API key

2️⃣ Configure Backend

File: backend-dotnet/StockOnHand2Cash.Api/appsettings.json

"ConnectionStrings": {
  "DefaultConnection": "Server=localhost;Database=StockOnHand2Cash;User Id=YOUR_USER;Password=YOUR_PASSWORD;TrustServerCertificate=True;"
},
"Shopify": {
  "Domain": "your-shop.myshopify.com",
  "AccessToken": "YOUR_SHOPIFY_ADMIN_API_TOKEN",
  "ApiVersion": "2025-01"
},
"Ai": {
  "Provider": "openai",
  "ApiKey": "YOUR_AI_API_KEY",
  "Model": "gpt-4.1-mini",
  "BaseUrl": "https://api.openai.com/v1/chat/completions"
}

3️⃣ Database Migrations

From backend-dotnet/StockOnHand2Cash.Api:

dotnet tool install -g dotnet-ef   # if not installed
dotnet ef migrations add InitialCreate
dotnet ef database update

4️⃣ Run Backend
cd backend-dotnet/StockOnHand2Cash.Api
dotnet run


Swagger: https://localhost:<port>/swagger

SPA (after build): https://localhost:<port>/

5️⃣ Frontend Dev (Vite)
cd frontend
npm install
npm run dev


Dev URL: http://localhost:5173

If running frontend separately, update src/api.ts:

const api = axios.create({
  baseURL: "https://localhost:<api-port>/api"
});

6️⃣ Build SPA into ASP.NET wwwroot
cd frontend
npm run build


Output goes directly to:

../backend-dotnet/StockOnHand2Cash.Api/wwwroot/

Now the API hosts both:

/api/... → JSON

everything else → React SPA (index.html via MapFallbackToFile)

🐳 Docker & K8s
Docker Compose (API + SQL + SPA)
cd infra/docker
docker compose up --build


API + SPA: http://localhost:8080

SQL Server: localhost:14333

Kubernetes (sample manifests)
kubectl apply -f infra/k8s/sql-deployment.yaml
kubectl apply -f infra/k8s/api-deployment.yaml


Note: update image name in api-deployment.yaml to your container registry.








Author: Software Developer: Gregorio Godin Jr
