/**
 * Thread Tools
 *
 * MCP tools for Gmail thread management.
 * Implements: list, get, modify, trash, untrash, delete
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { GmailClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all thread-related tools
 */
export function registerThreadTools(server: McpServer, client: GmailClient): void {
  // ===========================================================================
  // List Threads
  // ===========================================================================
  server.tool(
    'gmail_list_threads',
    `List email threads in the user's mailbox with optional filtering.

Args:
  - query: Search query (Gmail search syntax)
  - maxResults: Maximum number of threads to return (1-500, default: 20)
  - pageToken: Token for pagination from previous response
  - labelIds: Only return threads with these label IDs
  - includeSpamTrash: Include threads from SPAM and TRASH (default: false)
  - format: Response format ('json' or 'markdown')

Returns:
  Paginated list of threads with IDs and snippets.`,
    {
      query: z.string().optional().describe('Gmail search query'),
      maxResults: z.number().int().min(1).max(500).default(20).describe('Maximum threads to return'),
      pageToken: z.string().optional().describe('Pagination token'),
      labelIds: z.array(z.string()).optional().describe('Filter by label IDs'),
      includeSpamTrash: z.boolean().default(false).describe('Include SPAM and TRASH'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ query, maxResults, pageToken, labelIds, includeSpamTrash, format }) => {
      try {
        const result = await client.listThreads({
          q: query,
          maxResults,
          pageToken,
          labelIds,
          includeSpamTrash,
        });
        return formatResponse(result, format, 'threads');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Thread
  // ===========================================================================
  server.tool(
    'gmail_get_thread',
    `Get a specific thread with all its messages.

Args:
  - threadId: The ID of the thread to retrieve
  - format: Message format ('minimal', 'full', 'raw', 'metadata')
  - responseFormat: Response format ('json' or 'markdown')

Returns:
  The thread with all messages.`,
    {
      threadId: z.string().describe('Thread ID'),
      format: z.enum(['minimal', 'full', 'raw', 'metadata']).default('full').describe('Message format'),
      responseFormat: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ threadId, format, responseFormat }) => {
      try {
        const thread = await client.getThread(threadId, format);
        return formatResponse(thread, responseFormat, 'thread');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Modify Thread Labels
  // ===========================================================================
  server.tool(
    'gmail_modify_thread',
    `Modify the labels on all messages in a thread.

Args:
  - threadId: The ID of the thread to modify
  - addLabelIds: List of label IDs to add
  - removeLabelIds: List of label IDs to remove

Returns:
  The modified thread.`,
    {
      threadId: z.string().describe('Thread ID'),
      addLabelIds: z.array(z.string()).optional().describe('Label IDs to add'),
      removeLabelIds: z.array(z.string()).optional().describe('Label IDs to remove'),
    },
    async ({ threadId, addLabelIds, removeLabelIds }) => {
      try {
        const thread = await client.modifyThread(threadId, { addLabelIds, removeLabelIds });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Thread labels modified', data: thread }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Trash Thread
  // ===========================================================================
  server.tool(
    'gmail_trash_thread',
    `Move a thread and all its messages to the trash.

Args:
  - threadId: The ID of the thread to trash

Returns:
  The trashed thread.`,
    {
      threadId: z.string().describe('Thread ID'),
    },
    async ({ threadId }) => {
      try {
        const thread = await client.trashThread(threadId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Thread moved to trash', data: thread }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Untrash Thread
  // ===========================================================================
  server.tool(
    'gmail_untrash_thread',
    `Restore a thread and all its messages from the trash.

Args:
  - threadId: The ID of the thread to restore

Returns:
  The restored thread.`,
    {
      threadId: z.string().describe('Thread ID'),
    },
    async ({ threadId }) => {
      try {
        const thread = await client.untrashThread(threadId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Thread restored from trash', data: thread }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Thread
  // ===========================================================================
  server.tool(
    'gmail_delete_thread',
    `Permanently delete a thread and all its messages. This action cannot be undone.

Args:
  - threadId: The ID of the thread to delete

Returns:
  Confirmation of deletion.`,
    {
      threadId: z.string().describe('Thread ID'),
    },
    async ({ threadId }) => {
      try {
        await client.deleteThread(threadId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Thread ${threadId} permanently deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
