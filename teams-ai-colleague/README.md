# Teams AI Colleague

> A callable AI **colleague** that lives in Microsoft Teams — grounded in your
> company's knowledge (products, network, people, docs) — that you can summon
> into a chat or a live meeting to **answer / resolve**, or to **take action**
> (escalate, pull in the right human expert, place a call, file a ticket).

This is **not** a resale of any Microsoft SDK. It is an integration platform
built **on top of** Microsoft's GA building blocks. You bring your own Azure
subscription and Microsoft 365 tenant; this repo gives you the software.

---

## The three layers

```
┌──────────────────────────────────────────────────────────────┐
│ ① BRAIN   — Microsoft Foundry custom-engine agent             │
│            company knowledge (RAG) + tools/actions            │  ✅ managed
├──────────────────────────────────────────────────────────────┤
│ ② VOICE   — Azure AI Voice Live bound to the agent by ID      │
│            barge-in · semantic VAD · brand voice · VoiceRAG   │  ✅ managed
├──────────────────────────────────────────────────────────────┤
│ ③ PRESENCE— Graph app-hosted media bot (.NET / Windows)       │
│            joins a live Teams meeting, bridges audio ⇄ Voice  │  ⚠️ the hard part
└──────────────────────────────────────────────────────────────┘
```

Only **Layer ③** is heavy custom infrastructure. Layers ① and ② are managed
Azure services we configure and call.

## Phasing

| Phase | What ships | Needs media servers? |
|-------|------------|----------------------|
| **1** | `@mention`-able expert agent in Teams chat/channels + 1:1 voice. Knows the company, takes actions. | ❌ No |
| **2** | Summonable **in-meeting voice colleague** — wake word, joins live meetings, speaks. | ✅ Yes (`apps/media-bot`) |

Phase 1 generates value (and revenue) while Phase 2's infrastructure is built.

## Repository layout

```
teams-ai-colleague/
├─ apps/
│  ├─ agent-brain/     Phase 1 — Teams bot + Foundry agent (TypeScript/Node)
│  └─ media-bot/       Phase 2 — Graph app-hosted media bot (.NET / Windows)
├─ infra/              Bicep — provisions ACS, Bot Service, Foundry, storage
├─ docs/
│  ├─ ARCHITECTURE.md  the full design
│  └─ BUILD-PLAN.md    phased plan + what YOU must provide
├─ .env.example        configuration template
└─ README.md
```

## Quick start (Phase 1)

```bash
cd apps/agent-brain
cp ../../.env.example .env      # fill in your Azure + Foundry values
npm install
npm run dev
```

See [`docs/BUILD-PLAN.md`](docs/BUILD-PLAN.md) for the prerequisites you must
supply (Azure subscription, Entra tenant, bot registration, admin consent) and
realistic cost notes.

## Status

🚧 Early scaffold. This is a brainstorm-stage foundation, not production code.
The brain (Phase 1) is the most complete; the media bot (Phase 2) is a
structured skeleton pending Windows infrastructure.
