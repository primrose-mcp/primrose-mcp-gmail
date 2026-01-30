/**
 * Profile Tools
 *
 * MCP tools for Gmail profile and push notifications.
 * Implements: getProfile, watch, stop
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { GmailClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register profile-related tools
 */
export function registerProfileTools(server: McpServer, client: GmailClient): void {
  // ===========================================================================
  // Get Profile
  // ===========================================================================
  server.tool(
    'gmail_get_profile',
    `Get the current user's Gmail profile.

Returns:
  Profile information including email address, total messages, total threads,
  and the current history ID (useful for tracking changes).`,
    {
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format }) => {
      try {
        const profile = await client.getProfile();
        return formatResponse(profile, format, 'profile');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Watch (Set up push notifications)
  // ===========================================================================
  server.tool(
    'gmail_watch',
    `Set up push notifications for mailbox changes.

This sets up a watch on the user's mailbox. When changes occur, notifications
are sent to the specified Cloud Pub/Sub topic.

Args:
  - topicName: Cloud Pub/Sub topic name (e.g., "projects/myproject/topics/mytopic")
  - labelIds: Only notify about messages with these labels (optional)
  - labelFilterAction: How to use labelIds - 'include' or 'exclude' (default: include)

Returns:
  Watch response with historyId and expiration time.`,
    {
      topicName: z.string().describe('Cloud Pub/Sub topic name'),
      labelIds: z.array(z.string()).optional().describe('Label IDs to filter notifications'),
      labelFilterAction: z.enum(['include', 'exclude']).default('include').describe('How to filter by labels'),
    },
    async ({ topicName, labelIds, labelFilterAction }) => {
      try {
        const result = await client.watch({
          topicName,
          labelIds,
          labelFilterAction,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Watch set up successfully', data: result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Stop (Stop push notifications)
  // ===========================================================================
  server.tool(
    'gmail_stop',
    `Stop receiving push notifications for mailbox changes.

This stops any existing watch on the user's mailbox.

Returns:
  Confirmation that notifications have been stopped.`,
    {},
    async () => {
      try {
        await client.stop();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Push notifications stopped' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
