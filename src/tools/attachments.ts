/**
 * Attachment Tools
 *
 * MCP tools for Gmail attachment management.
 * Implements: get
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { GmailClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register attachment-related tools
 */
export function registerAttachmentTools(server: McpServer, client: GmailClient): void {
  // ===========================================================================
  // Get Attachment
  // ===========================================================================
  server.tool(
    'gmail_get_attachment',
    `Get an attachment from a message.

The attachment data is returned as base64url encoded. You can find the attachmentId
in the message payload when getting a message with format 'full'.

Args:
  - messageId: The ID of the message containing the attachment
  - attachmentId: The ID of the attachment to retrieve
  - format: Response format ('json' or 'markdown')

Returns:
  The attachment data (base64url encoded) and size.`,
    {
      messageId: z.string().describe('Message ID'),
      attachmentId: z.string().describe('Attachment ID'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ messageId, attachmentId, format }) => {
      try {
        const attachment = await client.getAttachment(messageId, attachmentId);
        return formatResponse(attachment, format, 'attachment');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
