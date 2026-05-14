# ASEAN Marketplace — Architecture & Fixes (Mermaid Diagrams)

> Render with [Mermaid Live Editor](https://mermaid.live) or any Markdown viewer with Mermaid support (GitHub, Notion, Confluence, MkDocs).

---

## 1. System Architecture

```mermaid
graph TD
    subgraph Client["Client (Next.js 16 + Turbopack)"]
        LP["Landing Page<br/><i>page.tsx</i>"]
        CP["Checkout Page<br/><i>checkout/page.tsx</i>"]
        PP["Payment Page<br/><i>payment/page.tsx</i>"]
        DB["Dashboard<br/><i>dashboard/*</i>"]
    end

    subgraph Edge["Next.js API Routes (Edge Runtime)"]
        OR["/api/orders<br/><i>GET + PATCH — Auth added ✅</i>"]
        OS["/api/orders/[id]/status<br/><i>PATCH — Auth added ✅</i>"]
        PR["/api/products<br/><i>GET/POST — jose JWT ✅</i>"]
        PG["/api/promptpay/generate"]
        PV["/api/promptpay/verify"]
        DL["/api/delivery/*"]
        AI["/api/ai/*"]
    end

    subgraph Worker["Cloudflare Worker (Hono.js)"]
        ORCH["/asi/orchestrate<br/><i>5-Agent Pipeline ✅</i>"]
        MEM["/asi/memory<br/><i>embed + upsert</i>"]
        SRCH["/asi/memory/search"]
        HP["/asi/health, /status, /countries"]
        DB2["D1 Database"]
        VEC["Vectorize Index"]
        KV["KV Namespace"]
    end

    subgraph Ext["External Services"]
        PROMPT["PromptPay Gateway"]
        DELIVERY["Delivery Carrier APIs"]
    end

    LP -->|SWR /api/products| OR
    CP -->|SWR /api/delivery| DL
    PP -->|QR SVG| PG
    PP -->|Verify| PV
    DB --> OR
    DB --> OS
    DB --> PR
    DB --> DL
    DB --> AI

    OR -->|fetch| ORCH
    ORCH --> DB2
    ORCH --> VEC
    ORCH --> KV
    ORCH --> DELIVERY
    MEM --> VEC
    MEM --> KV
    SRCH --> VEC
    PG --> PROMPT
    DL --> DELIVERY

    style Edge fill:#1a365d,stroke:#2b6cb0,color:#fff
    style Worker fill:#22543d,stroke:#38a169,color:#fff
    style Ext fill:#718096,stroke:#a0aec0,color:#fff
    style Client fill:#2d3748,stroke:#4a5568,color:#fff
```

---

## 2. AI Agent Pipeline (Before → After)

### Before (no error handling)

```mermaid
sequenceDiagram
    participant C as Client Request
    participant W as Worker /orchestrate
    participant P as Planner Agent
    participant S as Sensor Agent
    participant R as Reasoner Agent
    participant A as Action Agent
    participant E as Evaluator Agent

    C->>W: POST /asi/orchestrate
    W->>P: runPlanner()
    P-->>W: plan
    W->>S: runSensor(plan)
    S-->>W: sensor data
    W->>R: runReasoner(plan, sensor)
    R-->>W: reasoning
    W->>A: runAction(reasoning)
    A-->>W: output
    W->>E: runEvaluator(task, output)
    E-->>W: evaluation
    W-->>C: Full response
    Note over W: ❌ Any step fails → 500<br/>Any step hangs → entire worker hangs
```

### After (per-agent timeouts & error handling)

```mermaid
sequenceDiagram
    participant C as Client Request
    participant W as Worker /orchestrate
    participant P as Planner (8s timeout)
    participant S as Sensor (8s timeout)
    participant R as Reasoner (8s timeout)
    participant A as Action (8s timeout)
    participant E as Evaluator (8s timeout, graceful)

    C->>W: POST /asi/orchestrate

    rect rgb(230, 247, 255)
        Note over W,P: Each step runs with<br/>Promise.race timeout
        W->>P: runPlanner()
        P-->>W: ✅ plan
    end

    rect rgb(230, 247, 255)
        W->>S: runSensor(plan)
        S-->>W: ✅ sensor data
    end

    rect rgb(230, 247, 255)
        W->>R: runReasoner(plan, sensor)
        R-->>W: ✅ reasoning
    end

    rect rgb(230, 247, 255)
        W->>A: runAction(reasoning)
        A-->>W: ✅ output
    end

    rect rgb(255, 243, 224)
        Note over E: Degrades gracefully on failure
        W->>E: runEvaluator(task, output)
        E--xW: ❌ Evaluator failed
        Note over W: Returns fallback evaluation
    end

    W-->>C: Partial response with available data
    Note over W: ✅ Never returns bare 500<br/>✅ Returns 502 with error description per step
```

---

## 3. Security Fix Flow

```mermaid
graph LR
    subgraph Before["Before — Wide Open"]
        B1["GET /api/orders"]
        B2["PATCH /api/orders/[id]/status"]
        B3["POST /api/products"]
        B1 -->|"No auth"| OI[Open Internet]
        B2 -->|"No auth"| OI
        B3 -->|"atob only"| OI
    end

    subgraph After["After — Secured"]
        A1["GET /api/orders"]
        A2["PATCH /api/orders/[id]/status"]
        A3["POST /api/products"]
        AUTH[verifyAuth<br/>jose.jwtVerify]
        A1 -->|Bearer token| AUTH
        A2 -->|Bearer token| AUTH
        A3 -->|Cookie token| AUTH
    end

    OI -.->|"🔴 Anyone can<br/>read/modify orders"| BEFORE

    AUTH -->|Valid token| ALLOW[Allow + set headers]
    AUTH -->|Invalid/missing| DENY[401 Unauthorized]

    style Before fill:#fed7d7,stroke:#fc8181,color:#333
    style After fill:#c6f6d5,stroke:#48bb78,color:#333
    style ALLOW fill:#48bb78,stroke:#2f855a,color:#fff
    style DENY fill:#fc8181,stroke:#c53030,color:#fff
```

---

## 4. JWT Secret Handling

```mermaid
graph TD
    A[Application Starts] --> B{JWT_SECRET<br/>env var set?}
    B -->|Yes| C[Encode secret with<br/>TextEncoder]
    B -->|No| D[throw new Error<br/>'JWT_SECRET environment<br/>variable is required']
    C --> E[Proxy middleware uses<br/>jose.jwtVerify for all routes]
    D --> F[Server fails fast<br/>💥 clear error in logs]

    style B fill:#fefcbf,stroke:#d69e2e,color:#333
    style D fill:#fed7d7,stroke:#fc8181,color:#333
    style F fill:#fed7d7,stroke:#fc8181,color:#333
    style C fill:#c6f6d5,stroke:#48bb78,color:#333
```

---

## 5. Order ID Race Condition Fix

```mermaid
graph TB
    subgraph Before["Before — Race Condition"]
        B1[Client Click 1] -->|getCounter()| B2[Read localStorage: 5]
        B3[Client Click 2] -->|getCounter()| B4[Read localStorage: 5]
        B2 -->|saveCounter(6)| B5[Write 6]
        B4 -->|saveCounter(6)| B6[Write 6]
        B5 -->|ID: ORD-XXX-6| B7["Order 1: ORD-X1-6"]
        B6 -->|ID: ORD-YYY-6| B8["Order 2: ORD-Y1-6"]
        Note1[❌ Same counter value!]
    end

    subgraph After["After — Atomic Increment"]
        A1[Client Click 1] -->|incrementCounter()| A2["Read: 5 → Write: 6 → Return 6"]
        A3[Client Click 2] -->|incrementCounter()| A4["Read: 6 → Write: 7 → Return 7"]
        A2 -->|ID: ORD-XXX-6| A5["Order 1: ORD-X1-6 ✅"]
        A4 -->|ID: ORD-YYY-7| A6["Order 2: ORD-Y1-7 ✅"]
        Note2[✅ Unique IDs guaranteed]
    end

    style Before fill:#fed7d7,stroke:#fc8181,color:#333
    style After fill:#c6f6d5,stroke:#48bb78,color:#333
```

---

## 6. SVG Sanitization Comparison

```mermaid
graph LR
    subgraph Before["Before — Regex Sanitization"]
        R1["svg.replace<br/>(/&lt;script&gt;/gi, '')"]
        R2["svg.replace<br/>(/on\w+=/gi, '')"]
        EVADE{"Bypass:<br/>&lt;img onerror=alert(1) src=x&gt;<br/>&lt;foreignObject&gt;<br/>&lt;a href=javascript:...&gt;"}
        R1 --> EVADE
        R2 --> EVADE
    end

    subgraph After["After — DOMParser Sanitization"]
        D1["Parse SVG → DOM tree"]
        D2["Remove &lt;script&gt; nodes"]
        D3["Remove &lt;foreignObject&gt; nodes"]
        D4["Remove &lt;a href=javascript:...&gt;"]
        D5["Strip all on* attributes"]
        D6["Strip xmlns attributes"]
        D7["Serialize back to string"]
        SAFE["✅ No DOM-based bypass possible"]
        D1 --> D2 --> D3 --> D4 --> D5 --> D6 --> D7 --> SAFE
    end

    style Before fill:#fed7d7,stroke:#fc8181,color:#333
    style After fill:#c6f6d5,stroke:#48bb78,color:#333
```

---

## 7. Request Lifecycle (Full Flow)

```mermaid
sequenceDiagram
    participant User
    participant CDN as CDN / Edge Cache
    participant Next as Next.js SSR/SSG
    participant Proxy as proxy.ts Middleware
    participant API as API Route
    Worker as Worker Gateway
    DB[(D1 / KV / Vectorize)]

    User->>CDN: Request page
    CDN-->>User: Cached HTML/SSG

    User->>Next: Navigate /checkout
    Next->>Proxy: Edge middleware

    rect rgb(237, 242, 247)
        alt Has auth cookie/token
            Proxy->>Proxy: jwtVerify(token)
            Proxy-->>Proxy: Set x-user-* headers
        end
        alt No token on protected route
            Proxy-->>User: 302 → /login
        end
    end

    Proxy->>Next: NextResponse.next()
    Next->>API: SWR fetch /api/products
    API->>Worker: fetch(API_BASE/api/products)
    Worker->>DB: Query D1 / KV cache
    DB-->>Worker: Products data
    Worker-->>API: Response (cached)
    API-->>Next: JSON + cache headers
    Next-->>User: Rendered page with Suspense skeleton
```

---

## 8. Fixes Summary (Visual Checklist)

```mermaid
graph TD
    subgraph Security["🔴 Security"]
        AUTH1["✅ Orders API auth<br/>route.ts"]
        AUTH2["✅ Order status auth<br/>[id]/status/route.ts"]
        JWT1["✅ JWT fail-fast<br/>proxy.ts"]
        JWT2["✅ jose.jwtVerify<br/>products/route.ts"]
        SVG["✅ DOMParser SVG<br/>sanitization"]
    end

    subgraph Correctness["🟠 Correctness"]
        CURR["✅ Currency symbols<br/>checkout/page.tsx"]
        RACE["✅ Atomic order ID<br/>lib/orders.ts"]
    end

    subgraph Reliability["🟡 Reliability"]
        TIMEOUT["✅ Agent timeouts<br/>8s per step"]
        GRACE["✅ Graceful degradation<br/>evaluator fallback"]
        EMBED["✅ Embed null guard<br/>asi.ts"]
    end

    subgraph UX["🟢 UX / Best Practice"]
        SUSP["✅ Suspense boundaries<br/>page.tsx, checkout"]
        FETCH["✅ Shared fetcher<br/>lib/fetcher.ts"]
    end

    AUTH1 --> AUTH2 --> JWT1 --> JWT2 --> SVG
    CURR --> RACE
    TIMEOUT --> GRACE --> EMBED
    SUSP --> FETCH

    style Security fill:#fed7d7,stroke:#fc8181
    style Correctness fill:#fefcbf,stroke:#d69e2e
    style Reliability fill:#cffafe,stroke:#0bc5ea
    style UX fill:#c6f6d5,stroke:#48bb78
```

---

*All diagrams are standard Mermaid syntax — paste into [mermaid.live](https://mermaid.live) for instant rendering or include in any Markdown file on GitHub.*
