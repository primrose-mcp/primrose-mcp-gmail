/**
 * Settings Tools
 *
 * MCP tools for Gmail settings management.
 * Implements: vacation, filters, forwarding, auto-forwarding, send-as, delegates, IMAP, POP, language
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { GmailClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all settings-related tools
 */
export function registerSettingsTools(server: McpServer, client: GmailClient): void {
  // ===========================================================================
  // Vacation Settings
  // ===========================================================================
  server.tool(
    'gmail_get_vacation_settings',
    `Get vacation auto-reply settings.

Returns:
  Current vacation settings including enabled status, response text, and date range.`,
    {
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format }) => {
      try {
        const settings = await client.getVacationSettings();
        return formatResponse(settings, format, 'vacationSettings');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_update_vacation_settings',
    `Update vacation auto-reply settings.

Args:
  - enableAutoReply: Whether to enable auto-reply
  - responseSubject: Subject line for auto-reply
  - responseBodyPlainText: Plain text body for auto-reply
  - responseBodyHtml: HTML body for auto-reply
  - restrictToContacts: Only reply to contacts
  - restrictToDomain: Only reply to same domain
  - startTime: Start time (epoch milliseconds)
  - endTime: End time (epoch milliseconds)

Returns:
  Updated vacation settings.`,
    {
      enableAutoReply: z.boolean().describe('Enable auto-reply'),
      responseSubject: z.string().optional().describe('Auto-reply subject'),
      responseBodyPlainText: z.string().optional().describe('Plain text response'),
      responseBodyHtml: z.string().optional().describe('HTML response'),
      restrictToContacts: z.boolean().optional().describe('Only reply to contacts'),
      restrictToDomain: z.boolean().optional().describe('Only reply to same domain'),
      startTime: z.string().optional().describe('Start time (epoch ms)'),
      endTime: z.string().optional().describe('End time (epoch ms)'),
    },
    async (input) => {
      try {
        const settings = await client.updateVacationSettings(input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Vacation settings updated', data: settings }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Filters
  // ===========================================================================
  server.tool(
    'gmail_list_filters',
    `List all message filters.

Returns:
  List of all filters with their criteria and actions.`,
    {
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format }) => {
      try {
        const filters = await client.listFilters();
        return formatResponse(
          { items: filters, count: filters.length, hasMore: false },
          format,
          'filters'
        );
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_get_filter',
    `Get a specific filter by ID.

Args:
  - filterId: The ID of the filter

Returns:
  The filter with criteria and action details.`,
    {
      filterId: z.string().describe('Filter ID'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ filterId, format }) => {
      try {
        const filter = await client.getFilter(filterId);
        return formatResponse(filter, format, 'filter');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_create_filter',
    `Create a new message filter.

Args:
  Criteria (at least one required):
  - from: Sender address to match
  - to: Recipient address to match
  - subject: Subject to match
  - query: General search query
  - negatedQuery: Query for messages NOT to match
  - hasAttachment: Whether message has attachments
  - excludeChats: Exclude chat messages
  - size: Size in bytes
  - sizeComparison: 'larger' or 'smaller'

  Actions (at least one required):
  - addLabelIds: Labels to add
  - removeLabelIds: Labels to remove
  - forward: Email to forward to

Returns:
  The created filter.`,
    {
      from: z.string().optional().describe('Match sender'),
      to: z.string().optional().describe('Match recipient'),
      subject: z.string().optional().describe('Match subject'),
      query: z.string().optional().describe('General query'),
      negatedQuery: z.string().optional().describe('Negated query'),
      hasAttachment: z.boolean().optional().describe('Has attachments'),
      excludeChats: z.boolean().optional().describe('Exclude chats'),
      size: z.number().optional().describe('Size in bytes'),
      sizeComparison: z.enum(['larger', 'smaller']).optional().describe('Size comparison'),
      addLabelIds: z.array(z.string()).optional().describe('Labels to add'),
      removeLabelIds: z.array(z.string()).optional().describe('Labels to remove'),
      forward: z.string().optional().describe('Forward to email'),
    },
    async ({ from, to, subject, query, negatedQuery, hasAttachment, excludeChats, size, sizeComparison, addLabelIds, removeLabelIds, forward }) => {
      try {
        const filter = await client.createFilter({
          criteria: { from, to, subject, query, negatedQuery, hasAttachment, excludeChats, size, sizeComparison },
          action: { addLabelIds, removeLabelIds, forward },
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Filter created', data: filter }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_delete_filter',
    `Delete a message filter.

Args:
  - filterId: The ID of the filter to delete

Returns:
  Confirmation of deletion.`,
    {
      filterId: z.string().describe('Filter ID'),
    },
    async ({ filterId }) => {
      try {
        await client.deleteFilter(filterId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Filter ${filterId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Forwarding Addresses
  // ===========================================================================
  server.tool(
    'gmail_list_forwarding_addresses',
    `List all forwarding addresses.

Returns:
  List of forwarding addresses with verification status.`,
    {
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format }) => {
      try {
        const addresses = await client.listForwardingAddresses();
        return formatResponse(
          { items: addresses, count: addresses.length, hasMore: false },
          format,
          'forwardingAddresses'
        );
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_get_forwarding_address',
    `Get a specific forwarding address.

Args:
  - email: The forwarding email address

Returns:
  The forwarding address with verification status.`,
    {
      email: z.string().email().describe('Forwarding email'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ email, format }) => {
      try {
        const address = await client.getForwardingAddress(email);
        return formatResponse(address, format, 'forwardingAddress');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_create_forwarding_address',
    `Add a new forwarding address. Requires verification.

Args:
  - email: The email address to add

Returns:
  The created forwarding address (pending verification).`,
    {
      email: z.string().email().describe('Email to add'),
    },
    async ({ email }) => {
      try {
        const address = await client.createForwardingAddress(email);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Forwarding address created (verification required)', data: address }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_delete_forwarding_address',
    `Delete a forwarding address.

Args:
  - email: The forwarding email address to delete

Returns:
  Confirmation of deletion.`,
    {
      email: z.string().email().describe('Forwarding email'),
    },
    async ({ email }) => {
      try {
        await client.deleteForwardingAddress(email);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Forwarding address ${email} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Auto-Forwarding
  // ===========================================================================
  server.tool(
    'gmail_get_auto_forwarding',
    `Get auto-forwarding settings.

Returns:
  Current auto-forwarding settings.`,
    {
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format }) => {
      try {
        const settings = await client.getAutoForwarding();
        return formatResponse(settings, format, 'autoForwarding');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_update_auto_forwarding',
    `Update auto-forwarding settings.

Args:
  - enabled: Enable/disable auto-forwarding
  - emailAddress: Address to forward to (must be verified)
  - disposition: What to do with forwarded messages ('leaveInInbox', 'archive', 'trash', 'markRead')

Returns:
  Updated auto-forwarding settings.`,
    {
      enabled: z.boolean().describe('Enable auto-forwarding'),
      emailAddress: z.string().email().optional().describe('Forward to address'),
      disposition: z.enum(['leaveInInbox', 'archive', 'trash', 'markRead']).optional().describe('Message disposition'),
    },
    async ({ enabled, emailAddress, disposition }) => {
      try {
        const settings = await client.updateAutoForwarding({ enabled, emailAddress, disposition });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Auto-forwarding updated', data: settings }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Send-As Aliases
  // ===========================================================================
  server.tool(
    'gmail_list_send_as',
    `List all send-as aliases.

Returns:
  List of send-as aliases with their settings.`,
    {
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format }) => {
      try {
        const aliases = await client.listSendAs();
        return formatResponse(
          { items: aliases, count: aliases.length, hasMore: false },
          format,
          'sendAsAliases'
        );
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_get_send_as',
    `Get a specific send-as alias.

Args:
  - email: The send-as email address

Returns:
  The send-as alias settings.`,
    {
      email: z.string().email().describe('Send-as email'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ email, format }) => {
      try {
        const alias = await client.getSendAs(email);
        return formatResponse(alias, format, 'sendAs');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_create_send_as',
    `Create a new send-as alias. Requires verification.

Args:
  - sendAsEmail: The email address
  - displayName: Display name for the alias
  - replyToAddress: Reply-to address
  - signature: Email signature (HTML)
  - treatAsAlias: Whether to treat as alias

Returns:
  The created send-as alias (may require verification).`,
    {
      sendAsEmail: z.string().email().describe('Send-as email'),
      displayName: z.string().optional().describe('Display name'),
      replyToAddress: z.string().email().optional().describe('Reply-to address'),
      signature: z.string().optional().describe('Email signature (HTML)'),
      treatAsAlias: z.boolean().optional().describe('Treat as alias'),
    },
    async (input) => {
      try {
        const alias = await client.createSendAs(input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Send-as alias created', data: alias }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_update_send_as',
    `Update a send-as alias.

Args:
  - email: The send-as email to update
  - displayName: New display name
  - replyToAddress: New reply-to address
  - signature: New signature (HTML)
  - treatAsAlias: Whether to treat as alias
  - isDefault: Make this the default send-as

Returns:
  The updated send-as alias.`,
    {
      email: z.string().email().describe('Send-as email to update'),
      displayName: z.string().optional().describe('Display name'),
      replyToAddress: z.string().email().optional().describe('Reply-to address'),
      signature: z.string().optional().describe('Email signature (HTML)'),
      treatAsAlias: z.boolean().optional().describe('Treat as alias'),
      isDefault: z.boolean().optional().describe('Make default'),
    },
    async ({ email, ...input }) => {
      try {
        const alias = await client.updateSendAs(email, input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Send-as alias updated', data: alias }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_delete_send_as',
    `Delete a send-as alias.

Args:
  - email: The send-as email to delete

Returns:
  Confirmation of deletion.`,
    {
      email: z.string().email().describe('Send-as email'),
    },
    async ({ email }) => {
      try {
        await client.deleteSendAs(email);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Send-as alias ${email} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_verify_send_as',
    `Send a verification email for a send-as alias.

Args:
  - email: The send-as email to verify

Returns:
  Confirmation that verification email was sent.`,
    {
      email: z.string().email().describe('Send-as email'),
    },
    async ({ email }) => {
      try {
        await client.verifySendAs(email);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Verification email sent to ${email}` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delegates
  // ===========================================================================
  server.tool(
    'gmail_list_delegates',
    `List all delegates who have access to this account.

Returns:
  List of delegates with their email and verification status.`,
    {
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format }) => {
      try {
        const delegates = await client.listDelegates();
        return formatResponse(
          { items: delegates, count: delegates.length, hasMore: false },
          format,
          'delegates'
        );
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_get_delegate',
    `Get a specific delegate.

Args:
  - email: The delegate email address

Returns:
  The delegate with verification status.`,
    {
      email: z.string().email().describe('Delegate email'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ email, format }) => {
      try {
        const delegate = await client.getDelegate(email);
        return formatResponse(delegate, format, 'delegate');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_create_delegate',
    `Add a delegate to this account. Requires verification.

Args:
  - email: The email of the person to add as delegate

Returns:
  The created delegate (pending verification).`,
    {
      email: z.string().email().describe('Delegate email'),
    },
    async ({ email }) => {
      try {
        const delegate = await client.createDelegate(email);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Delegate added (verification required)', data: delegate }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_delete_delegate',
    `Remove a delegate from this account.

Args:
  - email: The delegate email to remove

Returns:
  Confirmation of removal.`,
    {
      email: z.string().email().describe('Delegate email'),
    },
    async ({ email }) => {
      try {
        await client.deleteDelegate(email);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Delegate ${email} removed` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // IMAP Settings
  // ===========================================================================
  server.tool(
    'gmail_get_imap_settings',
    `Get IMAP access settings.

Returns:
  Current IMAP settings.`,
    {
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format }) => {
      try {
        const settings = await client.getImapSettings();
        return formatResponse(settings, format, 'imapSettings');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_update_imap_settings',
    `Update IMAP access settings.

Args:
  - enabled: Enable/disable IMAP
  - autoExpunge: Auto-expunge on delete
  - expungeBehavior: What to do on expunge ('archive', 'trash', 'deleteForever')
  - maxFolderSize: Maximum folder size

Returns:
  Updated IMAP settings.`,
    {
      enabled: z.boolean().describe('Enable IMAP'),
      autoExpunge: z.boolean().optional().describe('Auto-expunge'),
      expungeBehavior: z.enum(['archive', 'trash', 'deleteForever']).optional().describe('Expunge behavior'),
      maxFolderSize: z.number().optional().describe('Max folder size'),
    },
    async (input) => {
      try {
        const settings = await client.updateImapSettings(input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'IMAP settings updated', data: settings }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // POP Settings
  // ===========================================================================
  server.tool(
    'gmail_get_pop_settings',
    `Get POP access settings.

Returns:
  Current POP settings.`,
    {
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format }) => {
      try {
        const settings = await client.getPopSettings();
        return formatResponse(settings, format, 'popSettings');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_update_pop_settings',
    `Update POP access settings.

Args:
  - accessWindow: Message access window ('disabled', 'fromNowOn', 'allMail')
  - disposition: What to do after POP download ('leaveInInbox', 'archive', 'trash', 'markRead')

Returns:
  Updated POP settings.`,
    {
      accessWindow: z.enum(['disabled', 'fromNowOn', 'allMail']).optional().describe('Access window'),
      disposition: z.enum(['leaveInInbox', 'archive', 'trash', 'markRead']).optional().describe('Disposition'),
    },
    async (input) => {
      try {
        const settings = await client.updatePopSettings(input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'POP settings updated', data: settings }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Language Settings
  // ===========================================================================
  server.tool(
    'gmail_get_language_settings',
    `Get Gmail display language settings.

Returns:
  Current language settings.`,
    {
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format }) => {
      try {
        const settings = await client.getLanguageSettings();
        return formatResponse(settings, format, 'languageSettings');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'gmail_update_language_settings',
    `Update Gmail display language.

Args:
  - displayLanguage: BCP 47 language tag (e.g., 'en', 'es', 'fr', 'de')

Returns:
  Updated language settings.`,
    {
      displayLanguage: z.string().describe('Language code (BCP 47)'),
    },
    async ({ displayLanguage }) => {
      try {
        const settings = await client.updateLanguageSettings({ displayLanguage });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Language settings updated', data: settings }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
