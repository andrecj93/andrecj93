import {
  CloudAdapter,
  ConfigurationServiceClientCredentialFactory,
  createBotFrameworkAuthenticationFromConfiguration,
  TeamsActivityHandler,
  TurnContext,
} from 'botbuilder';
import restify from 'restify';
import { config } from './config.js';
import { Brain } from './brain.js';
import type { ToolContext } from './tools.js';

/**
 * Phase 1 entrypoint. A Teams bot that fronts the Foundry agent (the brain).
 * `@mention` the colleague in a chat or channel and it answers from company
 * knowledge / takes actions.
 */

const credentialsFactory = new ConfigurationServiceClientCredentialFactory({
  MicrosoftAppId: config.bot.appId,
  MicrosoftAppPassword: config.bot.appPassword,
  MicrosoftAppTenantId: config.bot.tenantId,
  MicrosoftAppType: config.bot.appType,
});

const botFrameworkAuth = createBotFrameworkAuthenticationFromConfiguration(
  null,
  credentialsFactory,
);
const adapter = new CloudAdapter(botFrameworkAuth);

adapter.onTurnError = async (context, error) => {
  console.error('[onTurnError]', error);
  await context.sendActivity('The colleague hit a snag. Please try again.');
};

class ColleagueBot extends TeamsActivityHandler {
  constructor(private readonly brain: Brain) {
    super();

    this.onMessage(async (context: TurnContext, next) => {
      const text = TurnContext.removeRecipientMention(context.activity) ?? '';
      const userText = text.trim();
      if (!userText) {
        await context.sendActivity('Ask me about our products, network, or people — or tell me to escalate.');
        return next();
      }

      // Permission context: the asker's identity drives RAG security trimming.
      const ctx: ToolContext = {
        askerId: context.activity.from?.aadObjectId ?? context.activity.from?.id ?? 'unknown',
        tenantId: context.activity.conversation?.tenantId ?? config.bot.tenantId,
      };

      await context.sendActivities([{ type: 'typing' }]);
      const answer = await this.brain.ask(context.activity.conversation.id, userText, ctx);
      await context.sendActivity(answer);
      return next();
    });

    this.onMembersAdded(async (context, next) => {
      for (const member of context.activity.membersAdded ?? []) {
        if (member.id !== context.activity.recipient.id) {
          await context.sendActivity(
            "Hi — I'm your AI colleague. `@mention` me with a question and I'll answer from our knowledge, or pull in the right person.",
          );
        }
      }
      return next();
    });
  }
}

const bot = new ColleagueBot(new Brain());

const server = restify.createServer();
server.use(restify.plugins.bodyParser());

server.post('/api/messages', async (req, res) => {
  await adapter.process(req, res, (context) => bot.run(context));
});

server.get('/healthz', (_req, res, next) => {
  res.send(200, { status: 'ok' });
  return next();
});

server.listen(config.port, () => {
  console.log(`🤖 Teams AI Colleague (brain) listening on :${config.port}`);
  console.log(`   Foundry agent: ${config.foundry.agentId}`);
});
