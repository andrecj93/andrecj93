import { AIProjectClient } from '@azure/ai-projects';
import { DefaultAzureCredential } from '@azure/identity';
import { config } from './config.js';
import type { ToolContext } from './tools.js';

/**
 * The BRAIN (Layer ①). A thin client over a Microsoft Foundry custom-engine
 * agent. The agent itself owns the system prompt, the RAG knowledge (Azure AI
 * Search), and the tool definitions — we just run threads against it.
 *
 * One Foundry thread is kept per Teams conversation so the colleague has
 * memory within a chat. (For production, persist this mapping in storage.)
 */
export class Brain {
  private readonly client: AIProjectClient;
  private readonly threadsByConversation = new Map<string, string>();

  constructor() {
    // DefaultAzureCredential lets you use managed identity in Azure and
    // az-login / env credentials locally — no secrets in code.
    this.client = new AIProjectClient(
      config.foundry.projectEndpoint,
      new DefaultAzureCredential(),
    );
  }

  /** Get (or lazily create) the Foundry thread backing a Teams conversation. */
  private async threadFor(conversationId: string): Promise<string> {
    const existing = this.threadsByConversation.get(conversationId);
    if (existing) return existing;
    const thread = await this.client.agents.threads.create();
    this.threadsByConversation.set(conversationId, thread.id);
    return thread.id;
  }

  /**
   * Ask the colleague something. Returns its natural-language answer. Tool calls
   * the agent decides to make are surfaced by the Foundry run and executed by
   * the tool layer (wired in src/index.ts); here we return the final text.
   */
  async ask(
    conversationId: string,
    userText: string,
    _ctx: ToolContext,
  ): Promise<string> {
    const threadId = await this.threadFor(conversationId);

    await this.client.agents.messages.create(threadId, 'user', userText);

    // Run the agent against the thread and wait for completion. The Foundry
    // run handles RAG retrieval + tool-call orchestration server-side.
    const run = await this.client.agents.runs.createAndPoll(
      threadId,
      config.foundry.agentId,
    );

    if (run.status !== 'completed') {
      return `Sorry — I couldn't complete that (run status: ${run.status}).`;
    }

    // Return the latest assistant message text.
    const messages = await this.client.agents.messages.list(threadId, {
      order: 'desc',
      limit: 1,
    });
    for await (const message of messages) {
      if (message.role !== 'assistant') continue;
      const textPart = message.content.find((c) => c.type === 'text');
      if (textPart && 'text' in textPart) return textPart.text.value;
    }
    return 'I processed that, but had nothing to say back.';
  }
}
