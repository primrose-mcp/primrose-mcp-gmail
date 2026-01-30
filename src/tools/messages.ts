/**
 * Message Tools
 *
 * MCP tools for Gmail message management.
 * Implements: list, get, send, modify, trash, untrash, delete, batchModify, batchDelete
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { GmailClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all message-related tools
 */
export function registerMessageTools(server: McpServer, client: GmailClient): void {
  // ===========================================================================
  // List Messages
  // ===========================================================================
  server.tool(
    'gmail_list_messages',
    `List messages in the user's mailbox with optional filtering.

Args:
  - query: Search query (Gmail search syntax, e.g., "from:sender@example.com", "is:unread", "subject:hello")
  - maxResults: Maximum number of messages to return (1-500, default: 20)
  - pageToken: Token for pagination from previous response
  - labelIds: Only return messages with these label IDs (e.g., ["INBOX", "UNREAD"])
  - includeSpamTrash: Include messages from SPAM and TRASH (default: false)
  - format: Response format ('json' or 'markdown')

Returns:
  Paginated list of messages with IDs and thread IDs.`,
    {
      query: z.string().optional().describe('Gmail search query (e.g., "is:unread", "from:user@example.com")'),
      maxResults: z.number().int().min(1).max(500).default(20).describe('Maximum messages to return'),
      pageToken: z.string().optional().describe('Pagination token from previous response'),
      labelIds: z.array(z.string()).optional().describe('Filter by label IDs'),
      includeSpamTrash: z.boolean().default(false).describe('Include SPAM and TRASH messages'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ query, maxResults, pageToken, labelIds, includeSpamTrash, format }) => {
      try {
        const result = await client.listMessages({
          q: query,
          maxResults,
          pageToken,
          labelIds,
          includeSpamTrash,
        });
        return formatResponse(result, format, 'messages');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Message
  // ===========================================================================
  server.tool(
    'gmail_get_message',
    `Get a specific message by ID.

Args:
  - messageId: The ID of the message to retrieve
  - format: Message format ('minimal', 'full', 'raw', 'metadata')
    - minimal: Only id and labels
    - full: Full message with parsed payload (default)
    - raw: Full message in base64url encoded raw format
    - metadata: Only metadata headers
  - responseFormat: Response format ('json' or 'markdown')

Returns:
  The message with requested format and details.`,
    {
      messageId: z.string().describe('Message ID'),
      format: z.enum(['minimal', 'full', 'raw', 'metadata']).default('full').describe('Message format'),
      responseFormat: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ messageId, format, responseFormat }) => {
      try {
        const message = await client.getMessage(messageId, format);
        return formatResponse(message, responseFormat, 'message');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Send Message
  // ===========================================================================
  server.tool(
    'gmail_send_message',
    `Send an email message.

Args:
  - to: Recipient email address(es), comma-separated for multiple
  - subject: Email subject
  - body: Email body (HTML supported)
  - cc: CC recipients, comma-separated (optional)
  - bcc: BCC recipients, comma-separated (optional)
  - threadId: Thread ID to reply to (optional, for threading)
  - inReplyTo: Message-ID header of the message being replied to (optional)
  - references: References header for threading (optional)

Returns:
  The sent message with ID and thread ID.`,
    {
      to: z.string().describe('Recipient email address(es)'),
      subject: z.string().describe('Email subject'),
      body: z.string().describe('Email body (HTML supported)'),
      cc: z.string().optional().describe('CC recipients'),
      bcc: z.string().optional().describe('BCC recipients'),
      threadId: z.string().optional().describe('Thread ID for replies'),
      inReplyTo: z.string().optional().describe('Message-ID of message being replied to'),
      references: z.string().optional().describe('References header for threading'),
    },
    async (input) => {
      try {
        const message = await client.sendMessage(input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Email sent', data: message }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Modify Message Labels
  // ===========================================================================
  server.tool(
    'gmail_modify_message',
    `Modify the labels on a message.

Args:
  - messageId: The ID of the message to modify
  - addLabelIds: List of label IDs to add (e.g., ["STARRED", "IMPORTANT"])
  - removeLabelIds: List of label IDs to remove (e.g., ["UNREAD"])

Returns:
  The modified message.`,
    {
      messageId: z.string().describe('Message ID'),
      addLabelIds: z.array(z.string()).optional().describe('Label IDs to add'),
      removeLabelIds: z.array(z.string()).optional().describe('Label IDs to remove'),
    },
    async ({ messageId, addLabelIds, removeLabelIds }) => {
      try {
        const message = await client.modifyMessage(messageId, { addLabelIds, removeLabelIds });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Message labels modified', data: message }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Trash Message
  // ===========================================================================
  server.tool(
    'gmail_trash_message',
    `Move a message to the trash.

Args:
  - messageId: The ID of the message to trash

Returns:
  The trashed message.`,
    {
      messageId: z.string().describe('Message ID'),
    },
    async ({ messageId }) => {
      try {
        const message = await client.trashMessage(messageId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Message moved to trash', data: message }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Untrash Message
  // ===========================================================================
  server.tool(
    'gmail_untrash_message',
    `Restore a message from the trash.

Args:
  - messageId: The ID of the message to restore

Returns:
  The restored message.`,
    {
      messageId: z.string().describe('Message ID'),
    },
    async ({ messageId }) => {
      try {
        const message = await client.untrashMessage(messageId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Message restored from trash', data: message }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Message
  // ===========================================================================
  server.tool(
    'gmail_delete_message',
    `Permanently delete a message. This action cannot be undone.

Args:
  - messageId: The ID of the message to delete

Returns:
  Confirmation of deletion.`,
    {
      messageId: z.string().describe('Message ID'),
    },
    async ({ messageId }) => {
      try {
        await client.deleteMessage(messageId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Message ${messageId} permanently deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Batch Modify Messages
  // ===========================================================================
  server.tool(
    'gmail_batch_modify_messages',
    `Modify labels on multiple messages at once.

Args:
  - ids: List of message IDs to modify
  - addLabelIds: List of label IDs to add to all messages
  - removeLabelIds: List of label IDs to remove from all messages

Returns:
  Confirmation of batch modification.`,
    {
      ids: z.array(z.string()).min(1).describe('Message IDs to modify'),
      addLabelIds: z.array(z.string()).optional().describe('Label IDs to add'),
      removeLabelIds: z.array(z.string()).optional().describe('Label IDs to remove'),
    },
    async ({ ids, addLabelIds, removeLabelIds }) => {
      try {
        await client.batchModifyMessages({ ids, addLabelIds, removeLabelIds });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `${ids.length} messages modified` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Batch Delete Messages
  // ===========================================================================
  server.tool(
    'gmail_batch_delete_messages',
    `Permanently delete multiple messages at once. This action cannot be undone.

Args:
  - ids: List of message IDs to delete

Returns:
  Confirmation of batch deletion.`,
    {
      ids: z.array(z.string()).min(1).describe('Message IDs to delete'),
    },
    async ({ ids }) => {
      try {
        await client.batchDeleteMessages({ ids });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `${ids.length} messages permanently deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
