# InsClaimsSphere — FSI Multi-Agent Claims Platform

An AI-powered insurance claims processing platform that combines a Python multi-agent backend (AWS Bedrock + MongoDB Atlas) with a React dashboard frontend.

---

## Project Structure

```
team02_InsClaimsSphere/
├── fsi_agent_app/          # Python multi-agent backend
│   ├── agents/             # Specialist AI agents
│   ├── config.py           # MongoDB + Bedrock initialization
│   ├── llm.py              # AWS Bedrock (Claude) interface
│   ├── mongo_tools.py      # Aggregation pipelines + vector search
│   ├── main.py             # CLI entry point
│   └── requirements.txt
├── fsi_agent_frontend/     # Node.js BFF + React agent dashboard
│   ├── server/             # Express API + Socket.io
│   │   ├── routes/         # REST endpoints
│   │   └── services/       # MongoDB, Socket, Python bridge
│   ├── client/             # React app (Vite)
│   │   └── src/
│   │       ├── pages/      # Dashboard, Claims, Customers, Fraud, Compliance, Decisions
│   │       ├── components/ # Layout, claim, shared UI components
│   │       ├── store/      # Zustand live state
│   │       ├── hooks/      # useAgentPoll
│   │       └── lib/        # API client, utilities
│   └── .env                # Server environment config
├── fsi_customer_portal/    # React customer self-service chat portal
│   ├── src/
│   │   ├── pages/          # ChatPage (single-page entry point)
│   │   ├── components/
│   │   │   ├── chat/       # ChatShell, MessageList, BotMessage, UserMessage, TypingIndicator, TextInput, QuickReplies
│   │   │   ├── cards/      # CustomerVerifyCard, PolicySelectCard, IncidentTypeCard, IncidentDetailsForm,
│   │   │   │               #   DocumentUploadCard, ClaimReviewCard, ProcessingCard, DecisionResultCard
│   │   │   └── shared/     # Spinner and common UI helpers
│   │   ├── store/          # chatStore.js — Zustand wizard state machine
│   │   └── lib/            # api.js (Axios client), utils.js
│   ├── index.html
│   └── vite.config.js      # Dev server on port 5174, proxies /api → localhost:3001
└── myenv/                  # Python virtual environment
```

---

## Backend — `fsi_agent_app`

### Overview

A Python multi-agent orchestration system that processes insurance claims through 6 specialist AI agents powered by Claude (AWS Bedrock). All data flows through MongoDB Atlas, with vector search (Voyage AI) for semantic agent memory recall.

### Agent Pipeline

Each claim is processed sequentially through:

```
Customer Service Agent
  → Claims Agent
    → Fraud Agent
      → Risk Assessment Agent
        → Advisory Agent
          → Compliance Agent
            → Decision Orchestrator (Final Decision)
```

| Agent | Role |
|---|---|
| Customer Service | Fetches customer 360 profile, analyzes sentiment and interaction history |
| Claims | Validates submitted documents against required list by incident type, flags missing docs |
| Fraud | Retrieves fraud case data and investigation notes, assesses fraud likelihood |
| Risk Assessment | Scores risk band (low/medium/high), generates LLM narrative |
| Advisory | Produces personalized insurance advice and upsell suggestions |
| Compliance | Evaluates active compliance rules (AML, KYC, FRAUD), writes audit log |
| Decision Orchestrator | Aggregates all agent outputs + MongoDB context, calls Claude for final decision |

### Decision Outcomes

`approved` · `rejected` · `escalated` · `flagged_for_fraud` · `pending_more_info` · `referred_to_human`

### MongoDB Collections

| Collection | Purpose |
|---|---|
| `customer_profiles` | Customer demographics and profile data |
| `claims` | Claim records with incident details |
| `policies` | Insurance policy records |
| `claim_documents` | Submitted documents per claim |
| `fraud_cases` | Fraud investigation records with embeddings |
| `risk_assessments` | Risk scores and LLM narratives |
| `compliance_rules` | Rule master table (AML-001, KYC-001, FRAUD-002, etc.) |
| `audit_logs` | Compliance check audit trail |
| `agent_memory` | Vector-embedded agent interaction history |
| `agent_sessions` | Orchestration session metadata |
| `agent_handoffs` | Agent-to-agent handoff records |
| `decision_log` | Final decisions with full context |
| `investigation_notes` | Fraud investigation notes |
| `customer_interactions` | Customer interaction history |

### Prerequisites

- Python 3.10+
- AWS account with Bedrock access (Claude 3.5 Sonnet)
- MongoDB Atlas cluster
- Voyage AI API key

### Setup

```bash
cd fsi_agent_app

# Activate virtual environment
source ../myenv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env   # edit with your credentials
```

### Environment Variables (`fsi_agent_app/.env`)

```env
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
AWS_DEFAULT_REGION=us-east-1
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/
MONGODB_DB=insurance_agent_ai
VOYAGE_API_KEY=your_voyage_key
BEDROCK_MODEL_ID=anthropic.claude-3-5-sonnet-20241022-v2:0
```

### Running the Backend

**Process a specific claim:**
```bash
python main.py --customer_id C001 --claim_id CL001
```

**Auto-detect first available claim:**
```bash
python main.py
```

**Watch for new claims (change stream):**
```python
from mongo_tools import watch_new_claims
from agents.decision_orchestrator import orchestrate
watch_new_claims(lambda doc: orchestrate(doc['customer_id'], doc['claim_id']))
```

**Sample output:**
```
[MongoDB] Loading customer 360 view...
[MongoDB] Loading full claim context...
[1/6] Customer Service Agent...
[2/6] Claims Agent...
[3/6] Fraud Agent...
[4/6] Risk Assessment Agent...
[5/6] Advisory Agent...
[6/6] Compliance Agent...

Decision ID  : abc123
Outcome      : approved
Confidence   : 87%
Risk Band    : medium
Fraud Flagged: False
Compliance   : PASS
Human Review : False
```

---

## Frontend — `fsi_agent_frontend`

### Overview

A full-stack web dashboard with a Node.js BFF (Backend-for-Frontend) and a React SPA. The Node server connects directly to MongoDB Atlas for fast reads and bridges to the Python orchestrator for claim processing. Real-time updates are delivered via Socket.io backed by MongoDB change streams.

### Tech Stack

| Layer | Technology |
|---|---|
| React framework | React 18 + Vite |
| Styling | Tailwind CSS v4 |
| Component library | Radix UI primitives |
| State management | Zustand (live feed) + TanStack Query (server state) |
| Charts | Recharts |
| Routing | React Router v6 |
| Real-time | Socket.io (MongoDB change streams) |
| BFF server | Node.js + Express |
| Database client | MongoDB Node driver |

### Pages

| Page | Route | Description |
|---|---|---|
| Dashboard | `/` | KPI strip, claims by status chart, compliance posture, risk leaderboard, live decision feed |
| Claims Queue | `/claims` | Filterable/paginated claims table with status, risk band, outcome badges |
| Claim Detail | `/claims/:id` | Full claim metadata, document checklist, agent reasoning trace (accordion), decision card |
| Customers | `/customers` | Customer list with fraud claim counts and policy stats |
| Customer Profile | `/customers/:id` | 360 view — claims history, decisions, agent memory tabs |
| Fraud Analytics | `/fraud` | Fraud rate by incident type, risk leaderboard, high-fraud customer table |
| Compliance | `/compliance` | Rules table, audit log with filters, top violated rules |
| Decision Log | `/decisions` | Full decision history with expandable rationale and agent context |

### API Endpoints (Node BFF)

```
GET  /api/dashboard/summary          KPIs, status breakdown, compliance summary
GET  /api/claims                     Paginated claims list (filter: status, incident_type, fraud_flag)
GET  /api/claims/:id                 Full claim with joined policy, documents, fraud case, risk
GET  /api/claims/:id/decision        Latest decision + agent handoffs
POST /api/claims/:id/process         Trigger Python orchestrator for this claim
GET  /api/claims/:id/job-status      Poll orchestration job progress
GET  /api/customers                  Paginated customer list with computed stats
GET  /api/customers/:id              Customer 360 (joined policies, claims, interactions, risk)
GET  /api/customers/:id/memory       Agent memory recall entries
GET  /api/customers/:id/decisions    Decision history for customer
GET  /api/fraud/analytics            Per-customer fraud aggregation
GET  /api/fraud/leaderboard          Top high-risk claims
GET  /api/fraud/cases                Fraud case records
GET  /api/fraud/by-incident-type     Fraud rate breakdown by type
GET  /api/compliance/summary         PASS/CONDITIONAL/FAIL counts + top violations
GET  /api/compliance/rules           All compliance rules
GET  /api/compliance/audit-logs      Paginated audit log (filter: outcome, claim_id)
GET  /api/decisions                  Paginated decision log (filter: outcome, risk_band, etc.)
GET  /api/decisions/stats            Outcome/risk band breakdown + avg confidence
WS   /socket.io                      Live push: new_claim, new_decision events
GET  /health                         Server health check
```

### Setup

```bash
cd fsi_agent_frontend
npm install

cd client
npm install
```

### Environment Variables (`fsi_agent_frontend/.env`)

```env
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/
MONGODB_DB=insurance_agent_ai
PORT=3001
PYTHON_PATH=python3
AGENT_APP_PATH=/absolute/path/to/fsi_agent_app
```

### Running the Frontend

**Terminal 1 — Node BFF (port 3001):**
```bash
cd fsi_agent_frontend
npm run server
```

**Terminal 2 — React dev server (port 5173):**
```bash
cd fsi_agent_frontend/client
npm run dev
```

Open `http://localhost:5173` in your browser.

> The Vite dev server proxies all `/api` and `/socket.io` requests to `localhost:3001` automatically.

**Production build:**
```bash
cd fsi_agent_frontend/client
npm run build
# Serve dist/ with any static file server
```

---

## Customer Portal — `fsi_customer_portal`

### Overview

A React single-page application that gives policyholders a self-service chat interface for filing insurance claims end-to-end. The portal guides users through a conversational, step-by-step wizard — from identity verification all the way through AI-driven claim processing — without any manual data entry on a traditional form.

### Tech Stack

| Layer | Technology |
|---|---|
| React framework | React 18 + Vite |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| State management | Zustand |
| HTTP client | Axios |
| Build tool | Vite 6 |

### Claim Filing Flow

The portal walks customers through a guided conversational wizard. Each step is rendered as a chat message or an interactive card:

```
1. Greeting          — Bot introduces itself and prompts for Customer ID
2. Customer Verify   — Profile card shown for the customer to confirm identity
3. Policy Select     — If multiple policies exist, customer picks one (auto-skipped for single-policy holders)
4. Incident Type     — Customer selects claim category (Health / Property / Motor / Travel / Life / Mobile)
5. Incident Details  — Severity, claim amount, description, and police report flag
6. Document Upload   — Per-category required documents checklist with file picker
7. Review            — Summary card of all entered data before final submit
8. Processing        — Animated 3-step progress card: Claim Created → Documents Uploaded → AI Processing
9. Result            — Decision card with outcome, confidence score, risk band, and rationale
```

### Chat UI Components

| Component | Purpose |
|---|---|
| `ChatShell` | Outer layout — header, scrolling message list, text input bar |
| `MessageList` | Renders the full conversation thread (bot messages, user messages, cards) |
| `BotMessage` / `UserMessage` | Styled chat bubbles |
| `TypingIndicator` | Animated dots shown while the bot is "thinking" |
| `QuickReplies` | Tap-to-select chip buttons for guided choices |
| `TextInput` | Free-text input bar, enabled only during text-entry steps |

### Interactive Cards (rendered inside the chat thread)

| Card | Step | Description |
|---|---|---|
| `CustomerVerifyCard` | Customer Verify | Shows name, email, phone, active policy count; Confirm / Not Me actions |
| `PolicySelectCard` | Policy Select | Lists policies with type and policy ID for the customer to choose |
| `IncidentTypeCard` | Incident Type | Grid of incident category buttons |
| `IncidentDetailsForm` | Incident Details | Severity selector, amount field, description textarea, police report checkbox |
| `DocumentUploadCard` | Document Upload | Required document checklist per incident type, file picker per document slot |
| `ClaimReviewCard` | Review | Full claim summary with a Back and Confirm & Submit action |
| `ProcessingCard` | Submitting / Processing | 3-step animated stepper updating in real time as backend operations complete |
| `DecisionResultCard` | Result | Final AI decision — outcome badge, confidence %, risk band, compliance status, rationale |

### Required Documents by Incident Type

| Incident Type | Required Documents |
|---|---|
| Health | Claim form, Medical report, ID document |
| Property | Claim form, Repair estimate, Photos, Police report |
| Motor | Claim form, Repair estimate, Police report |
| Travel | Claim form, ID document |
| Life | Claim form, ID document |
| Mobile | Claim form, ID document |

### API Calls

The portal shares the same Node.js BFF as the agent dashboard and calls three dedicated portal endpoints:

```
GET  /api/portal/customers/:id           Fetch customer profile + linked policies
POST /api/portal/claims                  Create a new claim record
POST /api/portal/claims/:id/documents    Upload a supporting document (multipart/form-data)

POST /api/claims/:id/process             Trigger the 6-agent AI pipeline
GET  /api/claims/:id/job-status          Poll processing progress (2 s interval)
GET  /api/claims/:id/decision            Fetch final decision once processing completes
```

### Setup

```bash
cd fsi_customer_portal
npm install
```

No additional environment variables are needed — the Vite dev server proxies all `/api` calls to `localhost:3001` (the same Node BFF used by the agent dashboard).

### Running the Customer Portal

**Terminal 1 — Node BFF (port 3001), if not already running:**
```bash
cd fsi_agent_frontend
npm run server
```

**Terminal 2 — Portal dev server (port 5174):**
```bash
cd fsi_customer_portal
npm run dev
```

Open `http://localhost:5174` in your browser.

> The portal dev server runs on **port 5174** (the agent dashboard runs on 5173) so both can run simultaneously.

**Production build:**
```bash
cd fsi_customer_portal
npm run build
# Serve the generated dist/ with any static file server
```

---

## Architecture Diagram

```
Browser — Agent Dashboard        Browser — Customer Portal
(React + Vite :5173)             (React + Vite :5174)
         │                                │
         │  HTTP /api/*  +  WS            │  HTTP /api/portal/*
         │  /socket.io                    │  + /api/claims/*
         └──────────────────┬────────────┘
                            ▼
              Node.js BFF (Express + Socket.io :3001)
                  │              │
                  │ MongoDB       │ child_process spawn
                  │ (reads)       │ (claim processing)
                  ▼              ▼
              MongoDB Atlas    Python main.py
                                   │
                                   ├── Customer Service Agent  ─┐
                                   ├── Claims Agent             │  AWS Bedrock
                                   ├── Fraud Agent              │  (Claude 3.5)
                                   ├── Risk Assessment Agent    │
                                   ├── Advisory Agent           │
                                   └── Compliance Agent        ─┘
                                           │
                                           ▼
                                   Decision Orchestrator
                                           │
                                   MongoDB Atlas (writes)
                                           │
                                   Change Stream ──► Socket.io ──► Agent Dashboard
```

---

## Key Features

- **Multi-agent reasoning trace** — Every claim shows a step-by-step accordion of what each agent found, why it handed off, and the final LLM rationale with confidence score.
- **Live dashboard** — New claims and decisions appear in real time via MongoDB change streams → Socket.io → Zustand store.
- **Document validation** — Required documents per incident type (Health/Property/Auto/General) are checked and missing ones highlighted in red.
- **Process Claim modal** — Triggers the full 6-agent Python pipeline from the UI, with animated step progress and 2-second polling until complete.
- **Fraud analytics** — Fraud rate by incident type, high-risk leaderboard, per-customer fraud pattern analysis.
- **Compliance audit** — Full audit log with per-rule violation breakdown and a top-failures chart.
- **Customer self-service portal** — Conversational chat wizard at port 5174 lets policyholders file claims without agent involvement: identity verification, policy selection, incident details, document uploads, and real-time AI decision display in a single guided flow.

---

## Notes

- **MongoDB change streams** require a replica set or MongoDB Atlas (M10+). On M0/free tier, the WebSocket live feed will be disabled gracefully — all other features work normally.
- **AWS Bedrock** requires IAM credentials with `bedrock:InvokeModel` permission and Claude 3.5 Sonnet enabled in your region.
- **Voyage AI** embeddings are used for semantic agent memory recall. The vector search index (`vector_index`) must be created manually in MongoDB Atlas on the `agent_memory` collection (field: `embedding`, dimensions: 1024).
