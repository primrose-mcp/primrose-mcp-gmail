/**
 * Response Formatting Utilities
 *
 * Helpers for formatting tool responses in JSON or Markdown.
 */

import type {
  Draft,
  Filter,
  Label,
  Message,
  PaginatedResponse,
  ResponseFormat,
  Thread,
} from '../types/entities.js';
import { GmailApiError, formatErrorForLogging } from './errors.js';

/**
 * MCP tool response type
 */
export interface ToolResponse {
  [key: string]: unknown;
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

/**
 * Format a successful response
 */
export function formatResponse(
  data: unknown,
  format: ResponseFormat,
  entityType: string
): ToolResponse {
  if (format === 'markdown') {
    return {
      content: [{ type: 'text', text: formatAsMarkdown(data, entityType) }],
    };
  }
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

/**
 * Format an error response
 */
export function formatError(error: unknown): ToolResponse {
  const errorInfo = formatErrorForLogging(error);

  let message: string;
  if (error instanceof GmailApiError) {
    message = `Error: ${error.message}`;
    if (error.retryable) {
      message += ' (retryable)';
    }
  } else if (error instanceof Error) {
    message = `Error: ${error.message}`;
  } else {
    message = `Error: ${String(error)}`;
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({ error: message, details: errorInfo }, null, 2),
      },
    ],
    isError: true,
  };
}

/**
 * Format data as Markdown
 */
function formatAsMarkdown(data: unknown, entityType: string): string {
  if (isPaginatedResponse(data)) {
    return formatPaginatedAsMarkdown(data, entityType);
  }

  if (Array.isArray(data)) {
    return formatArrayAsMarkdown(data, entityType);
  }

  if (typeof data === 'object' && data !== null) {
    return formatObjectAsMarkdown(data as Record<string, unknown>, entityType);
  }

  return String(data);
}

/**
 * Type guard for paginated response
 */
function isPaginatedResponse(data: unknown): data is PaginatedResponse<unknown> {
  return (
    typeof data === 'object' &&
    data !== null &&
    'items' in data &&
    Array.isArray((data as PaginatedResponse<unknown>).items)
  );
}

/**
 * Format paginated response as Markdown
 */
function formatPaginatedAsMarkdown(data: PaginatedResponse<unknown>, entityType: string): string {
  const lines: string[] = [];

  lines.push(`## ${capitalize(entityType)}`);
  lines.push('');

  if (data.resultSizeEstimate !== undefined) {
    lines.push(`**Estimated Total:** ${data.resultSizeEstimate} | **Showing:** ${data.count}`);
  } else {
    lines.push(`**Showing:** ${data.count}`);
  }

  if (data.hasMore) {
    lines.push(`**More available:** Yes (token: \`${data.nextPageToken}\`)`);
  }
  lines.push('');

  if (data.items.length === 0) {
    lines.push('_No items found._');
    return lines.join('\n');
  }

  // Format items based on entity type
  switch (entityType) {
    case 'messages':
      lines.push(formatMessagesTable(data.items as Message[]));
      break;
    case 'threads':
      lines.push(formatThreadsTable(data.items as Thread[]));
      break;
    case 'labels':
      lines.push(formatLabelsTable(data.items as Label[]));
      break;
    case 'drafts':
      lines.push(formatDraftsTable(data.items as Draft[]));
      break;
    case 'filters':
      lines.push(formatFiltersTable(data.items as Filter[]));
      break;
    default:
      lines.push(formatGenericTable(data.items));
  }

  return lines.join('\n');
}

/**
 * Format messages as Markdown table
 */
function formatMessagesTable(messages: Message[]): string {
  const lines: string[] = [];
  lines.push('| ID | Thread | Snippet | Labels |');
  lines.push('|---|---|---|---|');

  for (const msg of messages) {
    const snippet = msg.snippet ? truncate(msg.snippet, 50) : '-';
    const labels = msg.labelIds?.join(', ') || '-';
    lines.push(`| ${msg.id} | ${msg.threadId} | ${snippet} | ${labels} |`);
  }

  return lines.join('\n');
}

/**
 * Format threads as Markdown table
 */
function formatThreadsTable(threads: Thread[]): string {
  const lines: string[] = [];
  lines.push('| ID | Snippet | Messages |');
  lines.push('|---|---|---|');

  for (const thread of threads) {
    const snippet = thread.snippet ? truncate(thread.snippet, 60) : '-';
    const msgCount = thread.messages?.length || '-';
    lines.push(`| ${thread.id} | ${snippet} | ${msgCount} |`);
  }

  return lines.join('\n');
}

/**
 * Format labels as Markdown table
 */
function formatLabelsTable(labels: Label[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | Type | Messages | Unread |');
  lines.push('|---|---|---|---|---|');

  for (const label of labels) {
    lines.push(
      `| ${label.id} | ${label.name} | ${label.type || '-'} | ${label.messagesTotal ?? '-'} | ${label.messagesUnread ?? '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format drafts as Markdown table
 */
function formatDraftsTable(drafts: Draft[]): string {
  const lines: string[] = [];
  lines.push('| Draft ID | Message ID | Thread ID |');
  lines.push('|---|---|---|');

  for (const draft of drafts) {
    const msgId = draft.message?.id || '-';
    const threadId = draft.message?.threadId || '-';
    lines.push(`| ${draft.id} | ${msgId} | ${threadId} |`);
  }

  return lines.join('\n');
}

/**
 * Format filters as Markdown table
 */
function formatFiltersTable(filters: Filter[]): string {
  const lines: string[] = [];
  lines.push('| ID | From | To | Subject |');
  lines.push('|---|---|---|---|');

  for (const filter of filters) {
    const from = filter.criteria?.from || '-';
    const to = filter.criteria?.to || '-';
    const subject = filter.criteria?.subject || '-';
    lines.push(`| ${filter.id} | ${from} | ${to} | ${subject} |`);
  }

  return lines.join('\n');
}

/**
 * Format a generic array as Markdown table
 */
function formatGenericTable(items: unknown[]): string {
  if (items.length === 0) return '_No items_';

  const first = items[0] as Record<string, unknown>;
  const keys = Object.keys(first).slice(0, 5); // Limit columns

  const lines: string[] = [];
  lines.push(`| ${keys.join(' | ')} |`);
  lines.push(`|${keys.map(() => '---').join('|')}|`);

  for (const item of items) {
    const record = item as Record<string, unknown>;
    const values = keys.map((k) => String(record[k] ?? '-'));
    lines.push(`| ${values.join(' | ')} |`);
  }

  return lines.join('\n');
}

/**
 * Format an array as Markdown
 */
function formatArrayAsMarkdown(data: unknown[], entityType: string): string {
  switch (entityType) {
    case 'labels':
      return formatLabelsTable(data as Label[]);
    case 'filters':
      return formatFiltersTable(data as Filter[]);
    default:
      return formatGenericTable(data);
  }
}

/**
 * Format a single object as Markdown
 */
function formatObjectAsMarkdown(data: Record<string, unknown>, entityType: string): string {
  const lines: string[] = [];
  lines.push(`## ${capitalize(entityType.replace(/s$/, ''))}`);
  lines.push('');

  for (const [key, value] of Object.entries(data)) {
    if (value === null || value === undefined) continue;

    if (typeof value === 'object') {
      lines.push(`**${formatKey(key)}:**`);
      lines.push('```json');
      lines.push(JSON.stringify(value, null, 2));
      lines.push('```');
    } else {
      lines.push(`**${formatKey(key)}:** ${value}`);
    }
  }

  return lines.join('\n');
}

/**
 * Capitalize first letter
 */
function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Format a key for display (camelCase to Title Case)
 */
function formatKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

/**
 * Truncate a string to a maximum length
 */
function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return `${str.substring(0, maxLength - 3)}...`;
}

/**
 * Extract headers from a message
 */
export function extractHeaders(
  message: Message
): { from?: string; to?: string; subject?: string; date?: string } {
  const headers = message.payload?.headers || [];
  const result: { from?: string; to?: string; subject?: string; date?: string } = {};

  for (const header of headers) {
    const name = header.name.toLowerCase();
    if (name === 'from') result.from = header.value;
    if (name === 'to') result.to = header.value;
    if (name === 'subject') result.subject = header.value;
    if (name === 'date') result.date = header.value;
  }

  return result;
}

/**
 * Decode base64url encoded string
 */
export function decodeBase64Url(encoded: string): string {
  // Replace URL-safe characters and add padding
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
}

/**
 * Encode string to base64url
 */
export function encodeBase64Url(str: string): string {
  const base64 = btoa(str);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
