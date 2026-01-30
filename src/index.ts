/**
 * Gmail MCP Server - Main Entry Point
 *
 * This file sets up the MCP server using Cloudflare's Agents SDK.
 * It supports both stateless (McpServer) and stateful (McpAgent) modes.
 *
 * MULTI-TENANT ARCHITECTURE:
 * Tenant credentials (OAuth access tokens) are parsed from request headers,
 * allowing a single server deployment to serve multiple customers.
 *
 * Required Headers:
 * - X-Gmail-Access-Token: OAuth access token for Gmail API
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { McpAgent } from 'agents/mcp';
import { createGmailClient } from './client.js';
import {
  registerAttachmentTools,
  registerDraftTools,
  registerHistoryTools,
  registerLabelTools,
  registerMessageTools,
  registerProfileTools,
  registerSettingsTools,
  registerThreadTools,
} from './tools/index.js';
import {
  type Env,
  type TenantCredentials,
  parseTenantCredentials,
  validateCredentials,
} from './types/env.js';

// =============================================================================
// MCP Server Configuration
// =============================================================================

const SERVER_NAME = 'primrose-mcp-gmail';
const SERVER_VERSION = '1.0.0';

// =============================================================================
// MCP Agent (Stateful - uses Durable Objects)
// =============================================================================

/**
 * McpAgent provides stateful MCP sessions backed by Durable Objects.
 *
 * NOTE: For multi-tenant deployments, use the stateless mode (Option 2) instead.
 * The stateful McpAgent is better suited for single-tenant deployments where
 * credentials can be stored as wrangler secrets.
 *
 * @deprecated For multi-tenant support, use stateless mode with per-request credentials
 */
export class GmailMcpAgent extends McpAgent<Env> {
  server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  async init() {
    // NOTE: Stateful mode requires credentials to be configured differently.
    // For multi-tenant, use the stateless /mcp endpoint instead.
    throw new Error(
      'Stateful mode (McpAgent) is not supported for multi-tenant deployments. ' +
        'Use the stateless /mcp endpoint with X-Gmail-Access-Token header instead.'
    );
  }
}

// =============================================================================
// Stateless MCP Server (Recommended - no Durable Objects needed)
// =============================================================================

/**
 * Creates a stateless MCP server instance with tenant-specific credentials.
 *
 * MULTI-TENANT: Each request provides credentials via headers, allowing
 * a single server deployment to serve multiple tenants.
 *
 * @param credentials - Tenant credentials parsed from request headers
 */
function createStatelessServer(credentials: TenantCredentials): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  // Create client with tenant-specific credentials
  const client = createGmailClient(credentials);

  // Register all Gmail tools
  registerMessageTools(server, client);
  registerThreadTools(server, client);
  registerLabelTools(server, client);
  registerDraftTools(server, client);
  registerHistoryTools(server, client);
  registerAttachmentTools(server, client);
  registerProfileTools(server, client);
  registerSettingsTools(server, client);

  // Test connection tool
  server.tool('gmail_test_connection', 'Test the connection to the Gmail API', {}, async () => {
    try {
      const result = await client.testConnection();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          },
        ],
        isError: true,
      };
    }
  });

  return server;
}

// =============================================================================
// Worker Export
// =============================================================================

export default {
  /**
   * Main fetch handler for the Worker
   */
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok', server: SERVER_NAME }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ==========================================================================
    // Stateless MCP with Streamable HTTP (Recommended for multi-tenant)
    // ==========================================================================
    if (url.pathname === '/mcp' && request.method === 'POST') {
      // Parse tenant credentials from request headers
      const credentials = parseTenantCredentials(request);

      // Validate credentials are present
      try {
        validateCredentials(credentials);
      } catch (error) {
        return new Response(
          JSON.stringify({
            error: 'Unauthorized',
            message: error instanceof Error ? error.message : 'Invalid credentials',
            required_headers: ['X-Gmail-Access-Token'],
          }),
          {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      // Create server with tenant-specific credentials
      const server = createStatelessServer(credentials);

      // Import and use createMcpHandler for streamable HTTP
      const { createMcpHandler } = await import('agents/mcp');
      const handler = createMcpHandler(server);
      return handler(request, env, ctx);
    }

    // SSE endpoint for legacy clients
    if (url.pathname === '/sse') {
      return new Response('SSE endpoint requires Durable Objects. Enable in wrangler.jsonc.', {
        status: 501,
      });
    }

    // Default response
    return new Response(
      JSON.stringify({
        name: SERVER_NAME,
        version: SERVER_VERSION,
        description: 'Multi-tenant Gmail MCP Server',
        endpoints: {
          mcp: '/mcp (POST) - Streamable HTTP MCP endpoint',
          health: '/health - Health check',
        },
        authentication: {
          description: 'Pass Gmail OAuth access token via request header',
          required_headers: {
            'X-Gmail-Access-Token': 'OAuth access token for Gmail API',
          },
        },
        tools: [
          // Messages
          'gmail_list_messages',
          'gmail_get_message',
          'gmail_send_message',
          'gmail_modify_message',
          'gmail_trash_message',
          'gmail_untrash_message',
          'gmail_delete_message',
          'gmail_batch_modify_messages',
          'gmail_batch_delete_messages',
          // Threads
          'gmail_list_threads',
          'gmail_get_thread',
          'gmail_modify_thread',
          'gmail_trash_thread',
          'gmail_untrash_thread',
          'gmail_delete_thread',
          // Labels
          'gmail_list_labels',
          'gmail_get_label',
          'gmail_create_label',
          'gmail_update_label',
          'gmail_patch_label',
          'gmail_delete_label',
          // Drafts
          'gmail_list_drafts',
          'gmail_get_draft',
          'gmail_create_draft',
          'gmail_update_draft',
          'gmail_send_draft',
          'gmail_delete_draft',
          // History
          'gmail_list_history',
          // Attachments
          'gmail_get_attachment',
          // Profile
          'gmail_get_profile',
          'gmail_watch',
          'gmail_stop',
          // Settings - Vacation
          'gmail_get_vacation_settings',
          'gmail_update_vacation_settings',
          // Settings - Filters
          'gmail_list_filters',
          'gmail_get_filter',
          'gmail_create_filter',
          'gmail_delete_filter',
          // Settings - Forwarding
          'gmail_list_forwarding_addresses',
          'gmail_get_forwarding_address',
          'gmail_create_forwarding_address',
          'gmail_delete_forwarding_address',
          'gmail_get_auto_forwarding',
          'gmail_update_auto_forwarding',
          // Settings - Send-As
          'gmail_list_send_as',
          'gmail_get_send_as',
          'gmail_create_send_as',
          'gmail_update_send_as',
          'gmail_delete_send_as',
          'gmail_verify_send_as',
          // Settings - Delegates
          'gmail_list_delegates',
          'gmail_get_delegate',
          'gmail_create_delegate',
          'gmail_delete_delegate',
          // Settings - IMAP
          'gmail_get_imap_settings',
          'gmail_update_imap_settings',
          // Settings - POP
          'gmail_get_pop_settings',
          'gmail_update_pop_settings',
          // Settings - Language
          'gmail_get_language_settings',
          'gmail_update_language_settings',
          // Test
          'gmail_test_connection',
        ],
      }),
      {
        headers: { 'Content-Type': 'application/json' },
      }
    );
  },
};
