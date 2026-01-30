/**
 * Gmail API Client
 *
 * Handles all HTTP communication with the Gmail API.
 * Based on: https://developers.google.com/gmail/api/reference/rest
 *
 * MULTI-TENANT: This client receives credentials per-request via TenantCredentials,
 * allowing a single server to serve multiple tenants with different OAuth tokens.
 */

import type {
  Attachment,
  AutoForwarding,
  BatchDeleteMessagesRequest,
  BatchModifyMessagesRequest,
  CreateDraftRequest,
  CreateFilterRequest,
  CreateLabelRequest,
  CreateSendAsRequest,
  Delegate,
  DelegateListResponse,
  Draft,
  DraftListResponse,
  Filter,
  FilterListResponse,
  ForwardingAddress,
  ForwardingAddressListResponse,
  HistoryListParams,
  HistoryListResponse,
  ImapSettings,
  Label,
  LabelListResponse,
  LanguageSettings,
  Message,
  MessageFormat,
  MessageListResponse,
  ModifyMessageRequest,
  ModifyThreadRequest,
  PaginatedResponse,
  PaginationParams,
  PopSettings,
  Profile,
  SendAs,
  SendAsListResponse,
  SendMessageRequest,
  Thread,
  ThreadListResponse,
  UpdateDraftRequest,
  UpdateLabelRequest,
  UpdateSendAsRequest,
  VacationSettings,
  WatchRequest,
  WatchResponse,
} from './types/entities.js';
import type { TenantCredentials } from './types/env.js';
import { AuthenticationError, GmailApiError, RateLimitError } from './utils/errors.js';
import { encodeBase64Url } from './utils/formatters.js';

// =============================================================================
// Configuration
// =============================================================================

const API_BASE_URL = 'https://gmail.googleapis.com/gmail/v1/users/me';

// =============================================================================
// Gmail Client Interface
// =============================================================================

export interface GmailClient {
  // Connection
  testConnection(): Promise<{ connected: boolean; message: string }>;

  // Profile
  getProfile(): Promise<Profile>;
  watch(request: WatchRequest): Promise<WatchResponse>;
  stop(): Promise<void>;

  // Messages
  listMessages(params?: PaginationParams & { q?: string; labelIds?: string[]; includeSpamTrash?: boolean }): Promise<PaginatedResponse<Message>>;
  getMessage(id: string, format?: MessageFormat): Promise<Message>;
  sendMessage(request: SendMessageRequest): Promise<Message>;
  modifyMessage(id: string, request: ModifyMessageRequest): Promise<Message>;
  trashMessage(id: string): Promise<Message>;
  untrashMessage(id: string): Promise<Message>;
  deleteMessage(id: string): Promise<void>;
  batchModifyMessages(request: BatchModifyMessagesRequest): Promise<void>;
  batchDeleteMessages(request: BatchDeleteMessagesRequest): Promise<void>;

  // Attachments
  getAttachment(messageId: string, attachmentId: string): Promise<Attachment>;

  // Threads
  listThreads(params?: PaginationParams & { q?: string; labelIds?: string[]; includeSpamTrash?: boolean }): Promise<PaginatedResponse<Thread>>;
  getThread(id: string, format?: MessageFormat): Promise<Thread>;
  modifyThread(id: string, request: ModifyThreadRequest): Promise<Thread>;
  trashThread(id: string): Promise<Thread>;
  untrashThread(id: string): Promise<Thread>;
  deleteThread(id: string): Promise<void>;

  // Labels
  listLabels(): Promise<Label[]>;
  getLabel(id: string): Promise<Label>;
  createLabel(request: CreateLabelRequest): Promise<Label>;
  updateLabel(id: string, request: UpdateLabelRequest): Promise<Label>;
  patchLabel(id: string, request: Partial<UpdateLabelRequest>): Promise<Label>;
  deleteLabel(id: string): Promise<void>;

  // Drafts
  listDrafts(params?: PaginationParams & { q?: string; includeSpamTrash?: boolean }): Promise<PaginatedResponse<Draft>>;
  getDraft(id: string, format?: MessageFormat): Promise<Draft>;
  createDraft(request: CreateDraftRequest): Promise<Draft>;
  updateDraft(id: string, request: UpdateDraftRequest): Promise<Draft>;
  sendDraft(id: string): Promise<Message>;
  deleteDraft(id: string): Promise<void>;

  // History
  listHistory(params: HistoryListParams): Promise<HistoryListResponse>;

  // Settings - Vacation
  getVacationSettings(): Promise<VacationSettings>;
  updateVacationSettings(settings: VacationSettings): Promise<VacationSettings>;

  // Settings - Filters
  listFilters(): Promise<Filter[]>;
  getFilter(id: string): Promise<Filter>;
  createFilter(request: CreateFilterRequest): Promise<Filter>;
  deleteFilter(id: string): Promise<void>;

  // Settings - Forwarding Addresses
  listForwardingAddresses(): Promise<ForwardingAddress[]>;
  getForwardingAddress(email: string): Promise<ForwardingAddress>;
  createForwardingAddress(email: string): Promise<ForwardingAddress>;
  deleteForwardingAddress(email: string): Promise<void>;

  // Settings - Auto-Forwarding
  getAutoForwarding(): Promise<AutoForwarding>;
  updateAutoForwarding(settings: AutoForwarding): Promise<AutoForwarding>;

  // Settings - Send-As
  listSendAs(): Promise<SendAs[]>;
  getSendAs(email: string): Promise<SendAs>;
  createSendAs(request: CreateSendAsRequest): Promise<SendAs>;
  updateSendAs(email: string, request: UpdateSendAsRequest): Promise<SendAs>;
  patchSendAs(email: string, request: Partial<UpdateSendAsRequest>): Promise<SendAs>;
  deleteSendAs(email: string): Promise<void>;
  verifySendAs(email: string): Promise<void>;

  // Settings - Delegates
  listDelegates(): Promise<Delegate[]>;
  getDelegate(email: string): Promise<Delegate>;
  createDelegate(email: string): Promise<Delegate>;
  deleteDelegate(email: string): Promise<void>;

  // Settings - IMAP
  getImapSettings(): Promise<ImapSettings>;
  updateImapSettings(settings: ImapSettings): Promise<ImapSettings>;

  // Settings - POP
  getPopSettings(): Promise<PopSettings>;
  updatePopSettings(settings: PopSettings): Promise<PopSettings>;

  // Settings - Language
  getLanguageSettings(): Promise<LanguageSettings>;
  updateLanguageSettings(settings: LanguageSettings): Promise<LanguageSettings>;
}

// =============================================================================
// Gmail Client Implementation
// =============================================================================

class GmailClientImpl implements GmailClient {
  private credentials: TenantCredentials;

  constructor(credentials: TenantCredentials) {
    this.credentials = credentials;
  }

  // ===========================================================================
  // HTTP Request Helper
  // ===========================================================================

  private getAuthHeaders(): Record<string, string> {
    if (!this.credentials.accessToken) {
      throw new AuthenticationError(
        'No credentials provided. Include X-Gmail-Access-Token header.'
      );
    }

    return {
      Authorization: `Bearer ${this.credentials.accessToken}`,
      'Content-Type': 'application/json',
    };
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...(options.headers || {}),
      },
    });

    // Handle rate limiting
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      throw new RateLimitError('Rate limit exceeded', retryAfter ? parseInt(retryAfter, 10) : 60);
    }

    // Handle authentication errors
    if (response.status === 401 || response.status === 403) {
      throw new AuthenticationError('Authentication failed. Check your OAuth access token.');
    }

    // Handle other errors
    if (!response.ok) {
      const errorBody = await response.text();
      let message = `API error: ${response.status}`;
      try {
        const errorJson = JSON.parse(errorBody);
        message = errorJson.error?.message || errorJson.message || errorJson.error || message;
      } catch {
        // Use default message
      }
      throw new GmailApiError(message, response.status);
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  }

  // ===========================================================================
  // Message Encoding Helper
  // ===========================================================================

  private encodeMessage(
    to: string,
    subject: string,
    body: string,
    options?: { cc?: string; bcc?: string; threadId?: string; inReplyTo?: string; references?: string }
  ): string {
    const lines: string[] = [];
    lines.push(`To: ${to}`);
    if (options?.cc) lines.push(`Cc: ${options.cc}`);
    if (options?.bcc) lines.push(`Bcc: ${options.bcc}`);
    lines.push(`Subject: ${subject}`);
    if (options?.inReplyTo) lines.push(`In-Reply-To: ${options.inReplyTo}`);
    if (options?.references) lines.push(`References: ${options.references}`);
    lines.push('Content-Type: text/html; charset=utf-8');
    lines.push('');
    lines.push(body);

    const message = lines.join('\r\n');
    return encodeBase64Url(message);
  }

  // ===========================================================================
  // Connection
  // ===========================================================================

  async testConnection(): Promise<{ connected: boolean; message: string }> {
    try {
      const profile = await this.getProfile();
      return {
        connected: true,
        message: `Successfully connected to Gmail as ${profile.emailAddress}`,
      };
    } catch (error) {
      return {
        connected: false,
        message: error instanceof Error ? error.message : 'Connection failed',
      };
    }
  }

  // ===========================================================================
  // Profile
  // ===========================================================================

  async getProfile(): Promise<Profile> {
    return this.request<Profile>('/profile');
  }

  async watch(request: WatchRequest): Promise<WatchResponse> {
    return this.request<WatchResponse>('/watch', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async stop(): Promise<void> {
    await this.request<void>('/stop', { method: 'POST' });
  }

  // ===========================================================================
  // Messages
  // ===========================================================================

  async listMessages(
    params?: PaginationParams & { q?: string; labelIds?: string[]; includeSpamTrash?: boolean }
  ): Promise<PaginatedResponse<Message>> {
    const queryParams = new URLSearchParams();
    if (params?.maxResults) queryParams.set('maxResults', String(params.maxResults));
    if (params?.pageToken) queryParams.set('pageToken', params.pageToken);
    if (params?.q) queryParams.set('q', params.q);
    if (params?.labelIds) {
      for (const labelId of params.labelIds) {
        queryParams.append('labelIds', labelId);
      }
    }
    if (params?.includeSpamTrash) queryParams.set('includeSpamTrash', 'true');

    const query = queryParams.toString();
    const response = await this.request<MessageListResponse>(`/messages${query ? `?${query}` : ''}`);

    return {
      items: response.messages || [],
      count: response.messages?.length || 0,
      hasMore: !!response.nextPageToken,
      nextPageToken: response.nextPageToken,
      resultSizeEstimate: response.resultSizeEstimate,
    };
  }

  async getMessage(id: string, format: MessageFormat = 'full'): Promise<Message> {
    return this.request<Message>(`/messages/${encodeURIComponent(id)}?format=${format}`);
  }

  async sendMessage(request: SendMessageRequest): Promise<Message> {
    const raw = this.encodeMessage(request.to, request.subject, request.body, {
      cc: request.cc,
      bcc: request.bcc,
      inReplyTo: request.inReplyTo,
      references: request.references,
    });

    const body: { raw: string; threadId?: string } = { raw };
    if (request.threadId) body.threadId = request.threadId;

    return this.request<Message>('/messages/send', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async modifyMessage(id: string, request: ModifyMessageRequest): Promise<Message> {
    return this.request<Message>(`/messages/${encodeURIComponent(id)}/modify`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async trashMessage(id: string): Promise<Message> {
    return this.request<Message>(`/messages/${encodeURIComponent(id)}/trash`, {
      method: 'POST',
    });
  }

  async untrashMessage(id: string): Promise<Message> {
    return this.request<Message>(`/messages/${encodeURIComponent(id)}/untrash`, {
      method: 'POST',
    });
  }

  async deleteMessage(id: string): Promise<void> {
    await this.request<void>(`/messages/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  async batchModifyMessages(request: BatchModifyMessagesRequest): Promise<void> {
    await this.request<void>('/messages/batchModify', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async batchDeleteMessages(request: BatchDeleteMessagesRequest): Promise<void> {
    await this.request<void>('/messages/batchDelete', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  // ===========================================================================
  // Attachments
  // ===========================================================================

  async getAttachment(messageId: string, attachmentId: string): Promise<Attachment> {
    return this.request<Attachment>(
      `/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachmentId)}`
    );
  }

  // ===========================================================================
  // Threads
  // ===========================================================================

  async listThreads(
    params?: PaginationParams & { q?: string; labelIds?: string[]; includeSpamTrash?: boolean }
  ): Promise<PaginatedResponse<Thread>> {
    const queryParams = new URLSearchParams();
    if (params?.maxResults) queryParams.set('maxResults', String(params.maxResults));
    if (params?.pageToken) queryParams.set('pageToken', params.pageToken);
    if (params?.q) queryParams.set('q', params.q);
    if (params?.labelIds) {
      for (const labelId of params.labelIds) {
        queryParams.append('labelIds', labelId);
      }
    }
    if (params?.includeSpamTrash) queryParams.set('includeSpamTrash', 'true');

    const query = queryParams.toString();
    const response = await this.request<ThreadListResponse>(`/threads${query ? `?${query}` : ''}`);

    return {
      items: response.threads || [],
      count: response.threads?.length || 0,
      hasMore: !!response.nextPageToken,
      nextPageToken: response.nextPageToken,
      resultSizeEstimate: response.resultSizeEstimate,
    };
  }

  async getThread(id: string, format: MessageFormat = 'full'): Promise<Thread> {
    return this.request<Thread>(`/threads/${encodeURIComponent(id)}?format=${format}`);
  }

  async modifyThread(id: string, request: ModifyThreadRequest): Promise<Thread> {
    return this.request<Thread>(`/threads/${encodeURIComponent(id)}/modify`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async trashThread(id: string): Promise<Thread> {
    return this.request<Thread>(`/threads/${encodeURIComponent(id)}/trash`, {
      method: 'POST',
    });
  }

  async untrashThread(id: string): Promise<Thread> {
    return this.request<Thread>(`/threads/${encodeURIComponent(id)}/untrash`, {
      method: 'POST',
    });
  }

  async deleteThread(id: string): Promise<void> {
    await this.request<void>(`/threads/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Labels
  // ===========================================================================

  async listLabels(): Promise<Label[]> {
    const response = await this.request<LabelListResponse>('/labels');
    return response.labels || [];
  }

  async getLabel(id: string): Promise<Label> {
    return this.request<Label>(`/labels/${encodeURIComponent(id)}`);
  }

  async createLabel(request: CreateLabelRequest): Promise<Label> {
    return this.request<Label>('/labels', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateLabel(id: string, request: UpdateLabelRequest): Promise<Label> {
    return this.request<Label>(`/labels/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ id, ...request }),
    });
  }

  async patchLabel(id: string, request: Partial<UpdateLabelRequest>): Promise<Label> {
    return this.request<Label>(`/labels/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(request),
    });
  }

  async deleteLabel(id: string): Promise<void> {
    await this.request<void>(`/labels/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Drafts
  // ===========================================================================

  async listDrafts(
    params?: PaginationParams & { q?: string; includeSpamTrash?: boolean }
  ): Promise<PaginatedResponse<Draft>> {
    const queryParams = new URLSearchParams();
    if (params?.maxResults) queryParams.set('maxResults', String(params.maxResults));
    if (params?.pageToken) queryParams.set('pageToken', params.pageToken);
    if (params?.q) queryParams.set('q', params.q);
    if (params?.includeSpamTrash) queryParams.set('includeSpamTrash', 'true');

    const query = queryParams.toString();
    const response = await this.request<DraftListResponse>(`/drafts${query ? `?${query}` : ''}`);

    return {
      items: response.drafts || [],
      count: response.drafts?.length || 0,
      hasMore: !!response.nextPageToken,
      nextPageToken: response.nextPageToken,
      resultSizeEstimate: response.resultSizeEstimate,
    };
  }

  async getDraft(id: string, format: MessageFormat = 'full'): Promise<Draft> {
    return this.request<Draft>(`/drafts/${encodeURIComponent(id)}?format=${format}`);
  }

  async createDraft(request: CreateDraftRequest): Promise<Draft> {
    const raw = this.encodeMessage(request.to, request.subject, request.body, {
      cc: request.cc,
      bcc: request.bcc,
    });

    const body: { message: { raw: string; threadId?: string } } = {
      message: { raw },
    };
    if (request.threadId) body.message.threadId = request.threadId;

    return this.request<Draft>('/drafts', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async updateDraft(id: string, request: UpdateDraftRequest): Promise<Draft> {
    const raw = this.encodeMessage(
      request.to || '',
      request.subject || '',
      request.body || '',
      { cc: request.cc, bcc: request.bcc }
    );

    return this.request<Draft>(`/drafts/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ message: { raw } }),
    });
  }

  async sendDraft(id: string): Promise<Message> {
    return this.request<Message>('/drafts/send', {
      method: 'POST',
      body: JSON.stringify({ id }),
    });
  }

  async deleteDraft(id: string): Promise<void> {
    await this.request<void>(`/drafts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // History
  // ===========================================================================

  async listHistory(params: HistoryListParams): Promise<HistoryListResponse> {
    const queryParams = new URLSearchParams();
    queryParams.set('startHistoryId', params.startHistoryId);
    if (params.maxResults) queryParams.set('maxResults', String(params.maxResults));
    if (params.pageToken) queryParams.set('pageToken', params.pageToken);
    if (params.labelId) queryParams.set('labelId', params.labelId);
    if (params.historyTypes) {
      for (const type of params.historyTypes) {
        queryParams.append('historyTypes', type);
      }
    }

    return this.request<HistoryListResponse>(`/history?${queryParams.toString()}`);
  }

  // ===========================================================================
  // Settings - Vacation
  // ===========================================================================

  async getVacationSettings(): Promise<VacationSettings> {
    return this.request<VacationSettings>('/settings/vacation');
  }

  async updateVacationSettings(settings: VacationSettings): Promise<VacationSettings> {
    return this.request<VacationSettings>('/settings/vacation', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  // ===========================================================================
  // Settings - Filters
  // ===========================================================================

  async listFilters(): Promise<Filter[]> {
    const response = await this.request<FilterListResponse>('/settings/filters');
    return response.filter || [];
  }

  async getFilter(id: string): Promise<Filter> {
    return this.request<Filter>(`/settings/filters/${encodeURIComponent(id)}`);
  }

  async createFilter(request: CreateFilterRequest): Promise<Filter> {
    return this.request<Filter>('/settings/filters', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async deleteFilter(id: string): Promise<void> {
    await this.request<void>(`/settings/filters/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Settings - Forwarding Addresses
  // ===========================================================================

  async listForwardingAddresses(): Promise<ForwardingAddress[]> {
    const response = await this.request<ForwardingAddressListResponse>(
      '/settings/forwardingAddresses'
    );
    return response.forwardingAddresses || [];
  }

  async getForwardingAddress(email: string): Promise<ForwardingAddress> {
    return this.request<ForwardingAddress>(
      `/settings/forwardingAddresses/${encodeURIComponent(email)}`
    );
  }

  async createForwardingAddress(email: string): Promise<ForwardingAddress> {
    return this.request<ForwardingAddress>('/settings/forwardingAddresses', {
      method: 'POST',
      body: JSON.stringify({ forwardingEmail: email }),
    });
  }

  async deleteForwardingAddress(email: string): Promise<void> {
    await this.request<void>(`/settings/forwardingAddresses/${encodeURIComponent(email)}`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Settings - Auto-Forwarding
  // ===========================================================================

  async getAutoForwarding(): Promise<AutoForwarding> {
    return this.request<AutoForwarding>('/settings/autoForwarding');
  }

  async updateAutoForwarding(settings: AutoForwarding): Promise<AutoForwarding> {
    return this.request<AutoForwarding>('/settings/autoForwarding', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  // ===========================================================================
  // Settings - Send-As
  // ===========================================================================

  async listSendAs(): Promise<SendAs[]> {
    const response = await this.request<SendAsListResponse>('/settings/sendAs');
    return response.sendAs || [];
  }

  async getSendAs(email: string): Promise<SendAs> {
    return this.request<SendAs>(`/settings/sendAs/${encodeURIComponent(email)}`);
  }

  async createSendAs(request: CreateSendAsRequest): Promise<SendAs> {
    return this.request<SendAs>('/settings/sendAs', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateSendAs(email: string, request: UpdateSendAsRequest): Promise<SendAs> {
    return this.request<SendAs>(`/settings/sendAs/${encodeURIComponent(email)}`, {
      method: 'PUT',
      body: JSON.stringify({ sendAsEmail: email, ...request }),
    });
  }

  async patchSendAs(email: string, request: Partial<UpdateSendAsRequest>): Promise<SendAs> {
    return this.request<SendAs>(`/settings/sendAs/${encodeURIComponent(email)}`, {
      method: 'PATCH',
      body: JSON.stringify(request),
    });
  }

  async deleteSendAs(email: string): Promise<void> {
    await this.request<void>(`/settings/sendAs/${encodeURIComponent(email)}`, {
      method: 'DELETE',
    });
  }

  async verifySendAs(email: string): Promise<void> {
    await this.request<void>(`/settings/sendAs/${encodeURIComponent(email)}/verify`, {
      method: 'POST',
    });
  }

  // ===========================================================================
  // Settings - Delegates
  // ===========================================================================

  async listDelegates(): Promise<Delegate[]> {
    const response = await this.request<DelegateListResponse>('/settings/delegates');
    return response.delegates || [];
  }

  async getDelegate(email: string): Promise<Delegate> {
    return this.request<Delegate>(`/settings/delegates/${encodeURIComponent(email)}`);
  }

  async createDelegate(email: string): Promise<Delegate> {
    return this.request<Delegate>('/settings/delegates', {
      method: 'POST',
      body: JSON.stringify({ delegateEmail: email }),
    });
  }

  async deleteDelegate(email: string): Promise<void> {
    await this.request<void>(`/settings/delegates/${encodeURIComponent(email)}`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Settings - IMAP
  // ===========================================================================

  async getImapSettings(): Promise<ImapSettings> {
    return this.request<ImapSettings>('/settings/imap');
  }

  async updateImapSettings(settings: ImapSettings): Promise<ImapSettings> {
    return this.request<ImapSettings>('/settings/imap', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  // ===========================================================================
  // Settings - POP
  // ===========================================================================

  async getPopSettings(): Promise<PopSettings> {
    return this.request<PopSettings>('/settings/pop');
  }

  async updatePopSettings(settings: PopSettings): Promise<PopSettings> {
    return this.request<PopSettings>('/settings/pop', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  // ===========================================================================
  // Settings - Language
  // ===========================================================================

  async getLanguageSettings(): Promise<LanguageSettings> {
    return this.request<LanguageSettings>('/settings/language');
  }

  async updateLanguageSettings(settings: LanguageSettings): Promise<LanguageSettings> {
    return this.request<LanguageSettings>('/settings/language', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }
}

// =============================================================================
// Factory Function
// =============================================================================

/**
 * Create a Gmail client instance with tenant-specific credentials.
 *
 * MULTI-TENANT: Each request provides its own credentials via headers,
 * allowing a single server deployment to serve multiple tenants.
 *
 * @param credentials - Tenant credentials parsed from request headers
 */
export function createGmailClient(credentials: TenantCredentials): GmailClient {
  return new GmailClientImpl(credentials);
}
