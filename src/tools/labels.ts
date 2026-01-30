/**
 * Label Tools
 *
 * MCP tools for Gmail label management.
 * Implements: list, get, create, update, patch, delete
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { GmailClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all label-related tools
 */
export function registerLabelTools(server: McpServer, client: GmailClient): void {
  // ===========================================================================
  // List Labels
  // ===========================================================================
  server.tool(
    'gmail_list_labels',
    `List all labels in the user's mailbox.

Args:
  - format: Response format ('json' or 'markdown')

Returns:
  List of all labels with their IDs, names, types, and message counts.`,
    {
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format }) => {
      try {
        const labels = await client.listLabels();
        return formatResponse(
          { items: labels, count: labels.length, hasMore: false },
          format,
          'labels'
        );
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Label
  // ===========================================================================
  server.tool(
    'gmail_get_label',
    `Get a specific label by ID.

Args:
  - labelId: The ID of the label (e.g., "INBOX", "STARRED", or custom label ID)
  - format: Response format ('json' or 'markdown')

Returns:
  The label with all details including message and thread counts.`,
    {
      labelId: z.string().describe('Label ID'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ labelId, format }) => {
      try {
        const label = await client.getLabel(labelId);
        return formatResponse(label, format, 'label');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Label
  // ===========================================================================
  server.tool(
    'gmail_create_label',
    `Create a new label.

Args:
  - name: The display name of the label
  - labelListVisibility: Visibility in label list ('labelShow', 'labelShowIfUnread', 'labelHide')
  - messageListVisibility: Visibility in message list ('show', 'hide')
  - backgroundColor: Background color in hex (e.g., "#16a765")
  - textColor: Text color in hex (e.g., "#ffffff")

Returns:
  The created label.`,
    {
      name: z.string().describe('Label name'),
      labelListVisibility: z.enum(['labelShow', 'labelShowIfUnread', 'labelHide']).optional().describe('Visibility in label list'),
      messageListVisibility: z.enum(['show', 'hide']).optional().describe('Visibility in message list'),
      backgroundColor: z.string().optional().describe('Background color in hex'),
      textColor: z.string().optional().describe('Text color in hex'),
    },
    async ({ name, labelListVisibility, messageListVisibility, backgroundColor, textColor }) => {
      try {
        const label = await client.createLabel({
          name,
          labelListVisibility,
          messageListVisibility,
          color: backgroundColor || textColor ? { backgroundColor, textColor } : undefined,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Label created', data: label }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Label
  // ===========================================================================
  server.tool(
    'gmail_update_label',
    `Update a label (full replacement).

Args:
  - labelId: The ID of the label to update
  - name: New display name
  - labelListVisibility: Visibility in label list
  - messageListVisibility: Visibility in message list
  - backgroundColor: Background color in hex
  - textColor: Text color in hex

Returns:
  The updated label.`,
    {
      labelId: z.string().describe('Label ID'),
      name: z.string().optional().describe('New label name'),
      labelListVisibility: z.enum(['labelShow', 'labelShowIfUnread', 'labelHide']).optional().describe('Visibility in label list'),
      messageListVisibility: z.enum(['show', 'hide']).optional().describe('Visibility in message list'),
      backgroundColor: z.string().optional().describe('Background color in hex'),
      textColor: z.string().optional().describe('Text color in hex'),
    },
    async ({ labelId, name, labelListVisibility, messageListVisibility, backgroundColor, textColor }) => {
      try {
        const label = await client.updateLabel(labelId, {
          name,
          labelListVisibility,
          messageListVisibility,
          color: backgroundColor || textColor ? { backgroundColor, textColor } : undefined,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Label updated', data: label }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Patch Label
  // ===========================================================================
  server.tool(
    'gmail_patch_label',
    `Partially update a label (only specified fields).

Args:
  - labelId: The ID of the label to patch
  - name: New display name (optional)
  - labelListVisibility: Visibility in label list (optional)
  - messageListVisibility: Visibility in message list (optional)
  - backgroundColor: Background color in hex (optional)
  - textColor: Text color in hex (optional)

Returns:
  The patched label.`,
    {
      labelId: z.string().describe('Label ID'),
      name: z.string().optional().describe('New label name'),
      labelListVisibility: z.enum(['labelShow', 'labelShowIfUnread', 'labelHide']).optional(),
      messageListVisibility: z.enum(['show', 'hide']).optional(),
      backgroundColor: z.string().optional(),
      textColor: z.string().optional(),
    },
    async ({ labelId, name, labelListVisibility, messageListVisibility, backgroundColor, textColor }) => {
      try {
        const label = await client.patchLabel(labelId, {
          name,
          labelListVisibility,
          messageListVisibility,
          color: backgroundColor || textColor ? { backgroundColor, textColor } : undefined,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Label patched', data: label }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Label
  // ===========================================================================
  server.tool(
    'gmail_delete_label',
    `Delete a label. System labels cannot be deleted.

Args:
  - labelId: The ID of the label to delete

Returns:
  Confirmation of deletion.`,
    {
      labelId: z.string().describe('Label ID'),
    },
    async ({ labelId }) => {
      try {
        await client.deleteLabel(labelId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Label ${labelId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
