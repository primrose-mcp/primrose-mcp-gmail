/**
 * History Tools
 *
 * MCP tools for Gmail history/change tracking.
 * Implements: list
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { GmailClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register history-related tools
 */
export function registerHistoryTools(server: McpServer, client: GmailClient): void {
  // ===========================================================================
  // List History
  // ===========================================================================
  server.tool(
    'gmail_list_history',
    `List the history of changes to the mailbox.

Use this to track changes since a known point in time. Get the startHistoryId from
a previous message, thread, or profile response.

Args:
  - startHistoryId: Required. Returns history records after this ID
  - maxResults: Maximum number of history records to return (1-500)
  - pageToken: Token for pagination from previous response
  - labelId: Only return messages with this label
  - historyTypes: Types of history to return (messageAdded, messageDeleted, labelAdded, labelRemoved)
  - format: Response format ('json' or 'markdown')

Returns:
  List of history records showing changes since the start history ID.`,
    {
      startHistoryId: z.string().describe('Start history ID (required)'),
      maxResults: z.number().int().min(1).max(500).optional().describe('Maximum records to return'),
      pageToken: z.string().optional().describe('Pagination token'),
      labelId: z.string().optional().describe('Filter by label ID'),
      historyTypes: z.array(z.enum(['messageAdded', 'messageDeleted', 'labelAdded', 'labelRemoved'])).optional().describe('History types to return'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ startHistoryId, maxResults, pageToken, labelId, historyTypes, format }) => {
      try {
        const result = await client.listHistory({
          startHistoryId,
          maxResults,
          pageToken,
          labelId,
          historyTypes,
        });
        return formatResponse(result, format, 'history');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
