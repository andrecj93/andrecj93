# media-bot (Phase 2 — Graph app-hosted media)

The **in-meeting presence** layer (③). This is the one piece that needs custom
infrastructure: an **app-hosted media bot** that joins a live Teams meeting,
receives raw audio, runs wake-word detection, and bridges audio to/from
Azure AI Voice Live so the colleague can speak in the meeting.

> ⚠️ App-hosted media bots **require .NET + Windows Server**. Microsoft's own
> guidance: *evaluate whether you truly need raw media access* before taking
> this on. We do — it's what makes the colleague able to *talk* in a meeting.

## Responsibilities

1. **Join** the meeting (`Calls.JoinGroupCall.All`) when summoned.
2. **Receive** audio frames (~50/sec, SILK/G.722) via
   `Microsoft.Graph.Communications.Calls.Media`.
3. **Wake-word gate** — only engage when addressed (Azure custom keyword + VAD).
   Stay silent otherwise.
4. **Bridge** active speech to Voice Live (bound to the Foundry agent by ID),
   stream the agent's audio back into the meeting.
5. **Consent** — call `updateRecordingStatus` and notify participants before
   accessing/persisting any media.
6. **Escalate** — on a tool call, place an ACS outbound call to bridge a human
   expert into the meeting.

## Planned structure

```
media-bot/
├─ MediaBot.csproj
├─ Program.cs              host + bot startup
├─ Bot/
│  ├─ CallHandler.cs       per-call lifecycle, media session
│  ├─ WakeWordGate.cs      keyword spotting on inbound audio
│  └─ VoiceLiveBridge.cs   frames ⇄ Voice Live WebSocket
├─ Controllers/
│  ├─ CallingController.cs  Graph calling webhooks (incoming/notifications)
│  └─ JoinController.cs     "summon into meeting" endpoint
└─ appsettings.json
```

## Requirements

- Windows Server (VM or Windows container) — **not** Linux/App Service.
- Public HTTPS endpoint + the media platform's TCP media port open.
- Bot registered with `supportsCalling: true` and media Graph permissions
  (`Calls.AccessMedia.All`) with **admin consent**.

## Status

Skeleton only. `Program.cs` is a stub marking where the Graph media stateful
client and Voice Live bridge are wired. Implementing the media loop is the bulk
of Phase 2 and needs a Windows host to develop against.
