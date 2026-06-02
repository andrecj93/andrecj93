// media-bot — Phase 2 app-hosted media bot (skeleton).
//
// This is a STRUCTURED STUB. The real implementation joins a Teams meeting via
// the Graph Communications stateful media client, gates inbound audio on a wake
// word, and bridges speech to/from Azure AI Voice Live. That media loop must be
// developed against a Windows host with the media platform available.

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

// TODO (Phase 2):
//   1. Configure the Graph Communications stateful client (app id, secret,
//      certificate, public media URL, media platform settings).
//   2. Register CallHandler to manage per-call media sessions.
//   3. Register VoiceLiveBridge (binds to FOUNDRY_AGENT_ID via Voice Live).
//   4. Register WakeWordGate (Azure custom keyword model).
//
// builder.Services.AddSingleton<ICommunicationsClient>(/* stateful client */);
// builder.Services.AddSingleton<CallHandler>();
// builder.Services.AddSingleton<VoiceLiveBridge>();

var app = builder.Build();

app.MapControllers();

// Calling webhooks (incoming calls / call notifications) and the "summon into
// meeting" endpoint live in Controllers/. Health check for the load balancer:
app.MapGet("/healthz", () => Results.Ok(new { status = "ok", layer = "presence (media-bot)" }));

app.Run();
