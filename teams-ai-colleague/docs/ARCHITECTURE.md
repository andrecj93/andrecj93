# Architecture

## Overview

The product is a **callable AI colleague** in Microsoft Teams. Users summon it
in a chat (`@mention`) or in a live meeting (wake word). It answers from company
knowledge or takes actions. Three layers, only one of them heavy.

```
                         Microsoft Teams
            ┌───────────────────┬────────────────────┐
            │  chat / channel   │   live meeting     │
            │   (@mention)      │   (wake word)      │
            └─────────┬─────────┴──────────┬─────────┘
                      │                    │
            Phase 1   │          Phase 2   │
                      ▼                    ▼
        ┌───────────────────┐   ┌────────────────────────┐
        │  agent-brain      │   │  media-bot (.NET/Win)   │
        │  Bot Framework    │   │  Graph app-hosted media │
        │  endpoint (Node)  │   │  raw audio frames ⇄     │
        └─────────┬─────────┘   └───────────┬────────────┘
                  │                          │
                  ▼                          ▼
        ┌───────────────────┐   ┌────────────────────────┐
        │ ① Foundry agent   │◀──│ ② Voice Live           │
        │   RAG + tools     │   │   (bound to agent ID)  │
        └─────────┬─────────┘   └────────────────────────┘
                  │ tools / actions
        ┌─────────┼───────────────────────────────────┐
        ▼         ▼              ▼            ▼
   Azure AI    Escalate /    Create       ACS outbound
   Search      call human    ticket       call (bridge)
   (knowledge) (Graph)       (CRM)        (telephony)
```

## ① Brain — Microsoft Foundry custom-engine agent

- Built/published in the Foundry portal (or via the M365 Agents SDK).
- **Knowledge:** RAG over company docs/products/network via Azure AI Search.
  Results **must be permission-trimmed to the asking user** — never surface
  knowledge the requester (or, in a meeting, the participants) can't see.
- **Tools / actions:** function-calling for `escalate`, `callHuman`,
  `createTicket`, `lookup`, etc. (see `apps/agent-brain/src/tools.ts`).
- Exposed to Teams chat through a Bot Framework messaging endpoint
  (`apps/agent-brain`).

## ② Voice — Azure AI Voice Live

- Fully managed; **no audio model deployment** required.
- Bound to the Foundry agent **by ID** — inherits its prompt, knowledge, tools.
- Provides barge-in, semantic VAD, echo cancellation, interim responses,
  custom/brand voice, and the **VoiceRAG** grounding pattern, over a WebSocket.
- Used for 1:1 voice in Phase 1 and as the voice engine behind the media bot in
  Phase 2.

## ③ Presence — Graph app-hosted media bot (.NET / Windows)

- The only piece requiring custom infrastructure.
- Uses `Microsoft.Graph.Communications.Calls.Media` to join a Teams meeting,
  receive raw audio frames (50/sec, SILK/G.722), and play audio back.
- Bridges meeting audio ⇄ Voice Live; runs wake-word detection on the inbound
  stream so the colleague only speaks when addressed.
- **Requires Windows Server VMs** and careful concurrency/scaling design.
- See `apps/media-bot/README.md`.

## Cross-cutting concerns (design these from day one)

| Concern | Why it matters |
|---------|----------------|
| **Permission-trimmed RAG** | A meeting bot must not leak data across attendees. Apply the *asker's* access rights to retrieval. |
| **Recording / consent** | Accessing meeting media triggers Graph `updateRecordingStatus` + a participant-notification duty. First-class feature, not an afterthought. |
| **Wake word in group audio** | Distinguishing "addressed to the agent" from chatter is hard. Azure custom keyword + semantic VAD, expect tuning. |
| **Audit & storage** | Transcripts, actions, and CDRs to Azure Storage / Cosmos for compliance. |
| **Tenant isolation** | Multi-tenant from the start if sold via AppSource. |

## Why Azure for the voice (and not a third party)

Voice Live is the **native** voice runtime for the custom-engine-agent path:
bind it to the agent by ID and get brand voice + VoiceRAG + barge-in for free,
inside the customer's Microsoft compliance boundary. A third-party voice vendor
(e.g. ElevenLabs) means leaving that managed integration *and* introducing a
subprocessor that can stall enterprise procurement or disqualify compliance
certification. Keep the `VoiceProvider` interface pluggable, but default to —
and for regulated tenants, require — Voice Live.
