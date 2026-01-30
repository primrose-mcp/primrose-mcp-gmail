/**
 * Draft Tools
 *
 * MCP tools for Gmail draft management.
 * Implements: list, get, create, update, send, delete
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { GmailClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all draft-related tools
 */
export function registerDraftTools(server: McpServer, client: GmailClient): void {
  // ===========================================================================
  // List Drafts
  // ===========================================================================
  server.tool(
    'gmail_list_drafts',
    `List drafts in the user's mailbox.

Args:
  - query: Search query (Gmail search syntax)
  - maxResults: Maximum number of drafts to return (1-500, default: 20)
  - pageToken: Token for pagination from previous response
  - includeSpamTrash: Include drafts from SPAM and TRASH
  - format: Response format ('json' or 'markdown')

Returns:
  Paginated list of drafts with IDs and associated message info.`,
    {
      query: z.string().optional().describe('Gmail search query'),
      maxResults: z.number().int().min(1).max(500).default(20).describe('Maximum drafts to return'),
      pageToken: z.string().optional().describe('Pagination token'),
      includeSpamTrash: z.boolean().default(false).describe('Include SPAM and TRASH'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ query, maxResults, pageToken, includeSpamTrash, format }) => {
      try {
        const result = await client.listDrafts({
          q: query,
          maxResults,
          pageToken,
          includeSpamTrash,
        });
        return formatResponse(result, format, 'drafts');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Draft
  // ===========================================================================
  server.tool(
    'gmail_get_draft',
    `Get a specific draft by ID.

Args:
  - draftId: The ID of the draft to retrieve
  - format: Message format ('minimal', 'full', 'raw', 'metadata')
  - responseFormat: Response format ('json' or 'markdown')

Returns:
  The draft with its message content.`,
    {
      draftId: z.string().describe('Draft ID'),
      format: z.enum(['minimal', 'full', 'raw', 'metadata']).default('full').describe('Message format'),
      responseFormat: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ draftId, format, responseFormat }) => {
      try {
        const draft = await client.getDraft(draftId, format);
        return formatResponse(draft, responseFormat, 'draft');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Draft
  // ===========================================================================
  server.tool(
    'gmail_create_draft',
    `Create a new draft email.

Args:
  - to: Recipient email address(es)
  - subject: Email subject
  - body: Email body (HTML supported)
  - cc: CC recipients (optional)
  - bcc: BCC recipients (optional)
  - threadId: Thread ID for reply drafts (optional)

Returns:
  The created draft.`,
    {
      to: z.string().describe('Recipient email address(es)'),
      subject: z.string().describe('Email subject'),
      body: z.string().describe('Email body (HTML supported)'),
      cc: z.string().optional().describe('CC recipients'),
      bcc: z.string().optional().describe('BCC recipients'),
      threadId: z.string().optional().describe('Thread ID for reply drafts'),
    },
    async (input) => {
      try {
        const draft = await client.createDraft(input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Draft created', data: draft }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Draft
  // ===========================================================================
  server.tool(
    'gmail_update_draft',
    `Update an existing draft (replaces the content).

Args:
  - draftId: The ID of the draft to update
  - to: Recipient email address(es)
  - subject: Email subject
  - body: Email body (HTML supported)
  - cc: CC recipients (optional)
  - bcc: BCC recipients (optional)

Returns:
  The updated draft.`,
    {
      draftId: z.string().describe('Draft ID'),
      to: z.string().optional().describe('Recipient email address(es)'),
      subject: z.string().optional().describe('Email subject'),
      body: z.string().optional().describe('Email body'),
      cc: z.string().optional().describe('CC recipients'),
      bcc: z.string().optional().describe('BCC recipients'),
    },
    async ({ draftId, ...input }) => {
      try {
        const draft = await client.updateDraft(draftId, input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Draft updated', data: draft }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Send Draft
  // ===========================================================================
  server.tool(
    'gmail_send_draft',
    `Send an existing draft.

Args:
  - draftId: The ID of the draft to send

Returns:
  The sent message.`,
    {
      draftId: z.string().describe('Draft ID'),
    },
    async ({ draftId }) => {
      try {
        const message = await client.sendDraft(draftId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Draft sent', data: message }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Draft
  // ===========================================================================
  server.tool(
    'gmail_delete_draft',
    `Delete a draft. This action cannot be undone.

Args:
  - draftId: The ID of the draft to delete

Returns:
  Confirmation of deletion.`,
    {
      draftId: z.string().describe('Draft ID'),
    },
    async ({ draftId }) => {
      try {
        await client.deleteDraft(draftId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Draft ${draftId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
