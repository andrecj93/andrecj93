/**
 * Tools / actions the colleague can take. These are the "can resolve OR call"
 * half of the product — the agent decides (via function-calling in Foundry)
 * when to invoke one, and this layer actually performs it.
 *
 * The implementations here are deliberately stubbed: each one marks where a
 * real integration (Graph, ServiceNow/Jira, ACS telephony) plugs in. They
 * return structured results the agent can speak back to the user.
 */

export interface ToolContext {
  /** Entra object id of the user who asked. Used to enforce permissions. */
  askerId: string;
  /** Tenant the request belongs to (multi-tenant isolation). */
  tenantId: string;
}

export interface ToolResult {
  ok: boolean;
  summary: string;
  details?: Record<string, unknown>;
}

/**
 * Escalate to / pull in the right human expert. In production this resolves the
 * best expert (skills + Graph presence) and bridges them in — via ACS outbound
 * call (Phase 2 in-meeting) or a Teams chat/call invite (Phase 1).
 */
export async function callHuman(
  args: { topic: string; preferredExpert?: string },
  ctx: ToolContext,
): Promise<ToolResult> {
  // TODO: resolve expert by skill + Graph presence; bridge via ACS / Graph.
  return {
    ok: true,
    summary: `Reaching out to an expert about "${args.topic}".`,
    details: { topic: args.topic, preferredExpert: args.preferredExpert ?? null, requestedBy: ctx.askerId },
  };
}

/** File a ticket in the company's ITSM/CRM (ServiceNow, Jira, Dynamics, ...). */
export async function createTicket(
  args: { title: string; description: string; priority?: 'low' | 'normal' | 'high' },
  ctx: ToolContext,
): Promise<ToolResult> {
  // TODO: POST to the configured ticketing system.
  const ticketId = `STUB-${Date.now().toString(36).toUpperCase()}`;
  return {
    ok: true,
    summary: `Created ticket ${ticketId}: ${args.title}.`,
    details: { ticketId, priority: args.priority ?? 'normal', openedBy: ctx.askerId, tenantId: ctx.tenantId },
  };
}

/**
 * Look something up in company knowledge. NOTE: retrieval MUST be trimmed to
 * what the asking user is allowed to see — never return knowledge the requester
 * lacks access to. In Foundry this is typically the agent's own RAG tool; this
 * stub exists for actions the bot performs directly.
 */
export async function lookup(
  args: { query: string },
  ctx: ToolContext,
): Promise<ToolResult> {
  // TODO: query Azure AI Search with a security filter derived from ctx.askerId.
  return {
    ok: true,
    summary: `Looked up "${args.query}" (permission-trimmed for ${ctx.askerId}).`,
    details: { query: args.query },
  };
}

export const toolRegistry = { callHuman, createTicket, lookup } as const;
export type ToolName = keyof typeof toolRegistry;
