# Build Plan

An honest, phased path from this scaffold to a deployable product — and a clear
list of what **you** must provide (because it needs your money, tenant, and
admin rights, which code cannot fake).

## What only you can provide

| Prerequisite | Why | One-time? |
|--------------|-----|-----------|
| **Azure subscription with real spend** | Voice Live, ACS, AI Search, compute are paid. | recurring |
| **Microsoft Entra tenant + admin rights** | Bot registration, Graph permissions, **admin consent**. | one-time |
| **Bot registration** (`MicrosoftAppId`/secret) | Teams routes messages/calls to your endpoint. | one-time |
| **Graph permissions + admin consent** | `Calls.JoinGroupCall.All`, `Calls.AccessMedia.All`, `Calls.Initiate.All` (Phase 2). | one-time |
| **Windows Server infra** (Phase 2) | App-hosted media bots only run on Windows. | recurring |
| **AppSource certification + security review** | To list/sell on the Teams store. Microsoft-gated, weeks. | per release |
| **Phone numbers** (optional) | ACS PSTN for outbound escalation/bridging. | recurring |

## Phase 1 — The @mentionable expert (no media servers)

**Goal:** a Teams bot you can `@mention` that answers from company knowledge and
takes actions. 1:1 voice via Voice Live optional.

1. Provision Layer ① + ② with `infra/main.bicep` (Foundry, AI Search, Voice
   Live, Bot Service, storage).
2. Build the Foundry agent: system prompt, attach Azure AI Search knowledge,
   register tools.
3. Register the bot, add the Teams channel, grant + consent permissions.
4. Run `apps/agent-brain` (this repo) and point the bot's messaging endpoint at
   it (tunnel for dev, App Service for prod).
5. Sideload the Teams app package; `@mention` the colleague in a chat.

**Exit criteria:** colleague answers a company question correctly, with
permission-trimmed knowledge, and can fire one real action (e.g. create ticket).

## Phase 2 — The in-meeting voice colleague (Windows media bot)

**Goal:** summon the colleague into a live meeting; it listens for its wake word
and speaks back.

1. Stand up Windows Server VM(s); deploy `apps/media-bot`.
2. Register the calling bot (`supportsCalling: true`), grant media permissions.
3. Implement: join meeting → receive audio frames → wake-word gate → Voice Live
   → play audio back.
4. Wire `updateRecordingStatus` + participant notification for consent.
5. Load test concurrency; design autoscale per concurrent meeting.

**Exit criteria:** colleague joins a meeting, wakes on its name, answers using
company knowledge, and warm-transfers to a human when asked.

## Phase 3 — Productization

- Multi-tenant isolation, admin dashboard, usage metering + billing.
- AppSource listing + transactable marketplace (let enterprises pay from Azure
  committed spend — kills procurement friction).
- Vertical templates; CRM/ticketing integrations; analytics.

## Cost sanity (illustrative, confirm against current Azure pricing)

- **Voice Live** per-minute is the number that drives margins — **confirm it
  first**, everything keys off it.
- ACS PSTN (US): geographic inbound ~$0.0085/min, toll-free inbound ~$0.022/min,
  outbound ~$0.013/min; direct routing (BYO carrier) ~$0.004/min.
- Windows media VMs (Phase 2) are a real recurring line item — size for peak
  concurrent meetings.

## What this repo does NOT do yet

- No real Azure deployment (needs your subscription/credentials).
- `apps/media-bot` is a skeleton — the media loop needs Windows + the Graph
  media SDK + iteration.
- No AppSource packaging, no billing, no multi-tenant control plane yet.
