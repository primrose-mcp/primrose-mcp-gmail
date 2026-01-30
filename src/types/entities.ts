/**
 * Gmail API Entity Types
 *
 * Type definitions for Gmail API entities based on:
 * https://developers.google.com/gmail/api/reference/rest
 */

// =============================================================================
// Pagination
// =============================================================================

export interface PaginationParams {
  /** Maximum number of items to return */
  maxResults?: number;
  /** Page token for pagination */
  pageToken?: string;
}

export interface PaginatedResponse<T> {
  /** Array of items */
  items: T[];
  /** Number of items in this response */
  count: number;
  /** Whether more items are available */
  hasMore: boolean;
  /** Token for next page */
  nextPageToken?: string;
  /** Estimated total size (when available) */
  resultSizeEstimate?: number;
}

// =============================================================================
// Message
// =============================================================================

export interface Message {
  /** The immutable ID of the message */
  id: string;
  /** The ID of the thread the message belongs to */
  threadId: string;
  /** List of IDs of labels applied to this message */
  labelIds?: string[];
  /** A short part of the message text */
  snippet?: string;
  /** Estimated size in bytes of the message */
  sizeEstimate?: number;
  /** The internal date of the message (epoch ms) */
  internalDate?: string;
  /** The parsed email structure */
  payload?: MessagePart;
  /** The entire email message in raw format (base64url encoded) */
  raw?: string;
  /** Estimated size of the history ID */
  historyId?: string;
}

export interface MessagePart {
  /** The MIME type of the part */
  mimeType?: string;
  /** The name of the part */
  partId?: string;
  /** The filename of the attachment (if applicable) */
  filename?: string;
  /** List of headers on this part */
  headers?: MessagePartHeader[];
  /** The body of the part */
  body?: MessagePartBody;
  /** Child parts (for multipart messages) */
  parts?: MessagePart[];
}

export interface MessagePartHeader {
  /** The name of the header (e.g., "From", "To", "Subject") */
  name: string;
  /** The value of the header */
  value: string;
}

export interface MessagePartBody {
  /** When present, contains the ID of an external attachment */
  attachmentId?: string;
  /** Total number of bytes in the body */
  size: number;
  /** The body data of a MIME message part (base64url encoded) */
  data?: string;
}

export interface MessageListResponse {
  /** List of messages */
  messages?: Array<{ id: string; threadId: string }>;
  /** Token to retrieve the next page */
  nextPageToken?: string;
  /** Estimated total number of results */
  resultSizeEstimate?: number;
}

export interface SendMessageRequest {
  /** To recipients */
  to: string;
  /** Email subject */
  subject: string;
  /** Email body (HTML supported) */
  body: string;
  /** CC recipients (comma-separated) */
  cc?: string;
  /** BCC recipients (comma-separated) */
  bcc?: string;
  /** Thread ID for replies */
  threadId?: string;
  /** In-Reply-To header value for threading */
  inReplyTo?: string;
  /** References header value for threading */
  references?: string;
}

export interface ModifyMessageRequest {
  /** A list of IDs of labels to add to this message */
  addLabelIds?: string[];
  /** A list of IDs of labels to remove from this message */
  removeLabelIds?: string[];
}

export interface BatchModifyMessagesRequest {
  /** The IDs of the messages to modify */
  ids: string[];
  /** A list of label IDs to add to messages */
  addLabelIds?: string[];
  /** A list of label IDs to remove from messages */
  removeLabelIds?: string[];
}

export interface BatchDeleteMessagesRequest {
  /** The IDs of the messages to delete */
  ids: string[];
}

// =============================================================================
// Thread
// =============================================================================

export interface Thread {
  /** The unique ID of the thread */
  id: string;
  /** A short part of the message text */
  snippet?: string;
  /** The ID of the last history record that modified this thread */
  historyId?: string;
  /** The list of messages in the thread */
  messages?: Message[];
}

export interface ThreadListResponse {
  /** List of threads */
  threads?: Array<{ id: string; snippet?: string; historyId?: string }>;
  /** Token to retrieve the next page */
  nextPageToken?: string;
  /** Estimated total number of results */
  resultSizeEstimate?: number;
}

export interface ModifyThreadRequest {
  /** A list of IDs of labels to add to this thread */
  addLabelIds?: string[];
  /** A list of IDs of labels to remove from this thread */
  removeLabelIds?: string[];
}

// =============================================================================
// Label
// =============================================================================

export interface Label {
  /** The immutable ID of the label */
  id: string;
  /** The display name of the label */
  name: string;
  /** The owner type for the label */
  type?: 'system' | 'user';
  /** The visibility of the label in the label list */
  labelListVisibility?: 'labelShow' | 'labelShowIfUnread' | 'labelHide';
  /** The visibility of the label in the message list */
  messageListVisibility?: 'show' | 'hide';
  /** The total number of messages with the label */
  messagesTotal?: number;
  /** The number of unread messages with the label */
  messagesUnread?: number;
  /** The total number of threads with the label */
  threadsTotal?: number;
  /** The number of threads with unread messages */
  threadsUnread?: number;
  /** The color of the label */
  color?: LabelColor;
}

export interface LabelColor {
  /** The text color of the label */
  textColor?: string;
  /** The background color of the label */
  backgroundColor?: string;
}

export interface LabelListResponse {
  /** List of labels */
  labels?: Label[];
}

export interface CreateLabelRequest {
  /** The display name of the label */
  name: string;
  /** The visibility of the label in the label list */
  labelListVisibility?: 'labelShow' | 'labelShowIfUnread' | 'labelHide';
  /** The visibility of the label in the message list */
  messageListVisibility?: 'show' | 'hide';
  /** The color of the label */
  color?: LabelColor;
}

export interface UpdateLabelRequest {
  /** The display name of the label */
  name?: string;
  /** The visibility of the label in the label list */
  labelListVisibility?: 'labelShow' | 'labelShowIfUnread' | 'labelHide';
  /** The visibility of the label in the message list */
  messageListVisibility?: 'show' | 'hide';
  /** The color of the label */
  color?: LabelColor;
}

// =============================================================================
// Draft
// =============================================================================

export interface Draft {
  /** The immutable ID of the draft */
  id: string;
  /** The message content of the draft */
  message?: Message;
}

export interface DraftListResponse {
  /** List of drafts */
  drafts?: Array<{ id: string; message?: { id: string; threadId: string } }>;
  /** Token to retrieve the next page */
  nextPageToken?: string;
  /** Estimated total number of results */
  resultSizeEstimate?: number;
}

export interface CreateDraftRequest {
  /** To recipients */
  to: string;
  /** Email subject */
  subject: string;
  /** Email body (HTML supported) */
  body: string;
  /** CC recipients (comma-separated) */
  cc?: string;
  /** BCC recipients (comma-separated) */
  bcc?: string;
  /** Thread ID for reply drafts */
  threadId?: string;
}

export interface UpdateDraftRequest {
  /** To recipients */
  to?: string;
  /** Email subject */
  subject?: string;
  /** Email body (HTML supported) */
  body?: string;
  /** CC recipients (comma-separated) */
  cc?: string;
  /** BCC recipients (comma-separated) */
  bcc?: string;
}

// =============================================================================
// History
// =============================================================================

export interface History {
  /** The mailbox sequence ID */
  id: string;
  /** List of messages changed */
  messages?: Message[];
  /** Messages added to the mailbox */
  messagesAdded?: HistoryMessageAdded[];
  /** Messages deleted */
  messagesDeleted?: HistoryMessageDeleted[];
  /** Labels added to messages */
  labelsAdded?: HistoryLabelAdded[];
  /** Labels removed from messages */
  labelsRemoved?: HistoryLabelRemoved[];
}

export interface HistoryMessageAdded {
  message: Message;
}

export interface HistoryMessageDeleted {
  message: Message;
}

export interface HistoryLabelAdded {
  message: Message;
  labelIds: string[];
}

export interface HistoryLabelRemoved {
  message: Message;
  labelIds: string[];
}

export interface HistoryListResponse {
  /** List of history records */
  history?: History[];
  /** Token to retrieve the next page */
  nextPageToken?: string;
  /** The ID of the mailbox's current history record */
  historyId?: string;
}

export interface HistoryListParams extends PaginationParams {
  /** Required. Returns history records after the specified startHistoryId */
  startHistoryId: string;
  /** Only return messages with a label matching the ID */
  labelId?: string;
  /** History types to return */
  historyTypes?: Array<'messageAdded' | 'messageDeleted' | 'labelAdded' | 'labelRemoved'>;
}

// =============================================================================
// Attachment
// =============================================================================

export interface Attachment {
  /** The ID of the attachment */
  attachmentId?: string;
  /** Total number of bytes in the attachment */
  size: number;
  /** The body data of the attachment (base64url encoded) */
  data?: string;
}

// =============================================================================
// Profile
// =============================================================================

export interface Profile {
  /** The user's email address */
  emailAddress: string;
  /** The total number of messages in the mailbox */
  messagesTotal?: number;
  /** The total number of threads in the mailbox */
  threadsTotal?: number;
  /** The ID of the mailbox's current history record */
  historyId?: string;
}

// =============================================================================
// Settings - Vacation
// =============================================================================

export interface VacationSettings {
  /** Flag that controls whether Gmail automatically replies */
  enableAutoReply: boolean;
  /** Response subject */
  responseSubject?: string;
  /** Response body in plain text */
  responseBodyPlainText?: string;
  /** Response body in HTML */
  responseBodyHtml?: string;
  /** Flag to restrict auto-replies to contacts */
  restrictToContacts?: boolean;
  /** Flag to restrict auto-replies to domain */
  restrictToDomain?: boolean;
  /** Start time in epoch milliseconds */
  startTime?: string;
  /** End time in epoch milliseconds */
  endTime?: string;
}

// =============================================================================
// Settings - Filter
// =============================================================================

export interface Filter {
  /** The server-assigned ID of the filter */
  id: string;
  /** Matching criteria for the filter */
  criteria?: FilterCriteria;
  /** Action that the filter performs */
  action?: FilterAction;
}

export interface FilterCriteria {
  /** The sender's display name or email address */
  from?: string;
  /** The recipient's display name or email address */
  to?: string;
  /** Case-insensitive phrase in the subject */
  subject?: string;
  /** Case-insensitive phrase in the body */
  query?: string;
  /** Messages that don't match these criteria */
  negatedQuery?: string;
  /** Whether the message has attachments */
  hasAttachment?: boolean;
  /** Whether to exclude chats */
  excludeChats?: boolean;
  /** Message size in bytes */
  size?: number;
  /** How size is interpreted */
  sizeComparison?: 'larger' | 'smaller';
}

export interface FilterAction {
  /** List of labels to add to the message */
  addLabelIds?: string[];
  /** List of labels to remove from the message */
  removeLabelIds?: string[];
  /** Email address for forwarding */
  forward?: string;
}

export interface FilterListResponse {
  /** List of filters */
  filter?: Filter[];
}

export interface CreateFilterRequest {
  /** Matching criteria for the filter */
  criteria: FilterCriteria;
  /** Action that the filter performs */
  action: FilterAction;
}

// =============================================================================
// Settings - Forwarding Address
// =============================================================================

export interface ForwardingAddress {
  /** An email address to which messages can be forwarded */
  forwardingEmail: string;
  /** Verification status */
  verificationStatus: 'pending' | 'accepted' | 'verificationStatusUnspecified';
}

export interface ForwardingAddressListResponse {
  /** List of forwarding addresses */
  forwardingAddresses?: ForwardingAddress[];
}

// =============================================================================
// Settings - Auto-Forwarding
// =============================================================================

export interface AutoForwarding {
  /** Whether all incoming mail is forwarded */
  enabled: boolean;
  /** Email address to which messages are forwarded */
  emailAddress?: string;
  /** The disposition of messages for forwarding */
  disposition?: 'leaveInInbox' | 'archive' | 'trash' | 'markRead' | 'dispositionUnspecified';
}

// =============================================================================
// Settings - Send-As
// =============================================================================

export interface SendAs {
  /** The email address that appears in the "From" */
  sendAsEmail: string;
  /** The name that appears in the "From" */
  displayName?: string;
  /** Reply-to address */
  replyToAddress?: string;
  /** Signature for the address */
  signature?: string;
  /** Whether this address is the primary address */
  isPrimary?: boolean;
  /** Whether this address is marked as default */
  isDefault?: boolean;
  /** Whether Gmail should treat as an alias */
  treatAsAlias?: boolean;
  /** An optional SMTP relay */
  smtpMsa?: SmtpMsa;
  /** Verification status */
  verificationStatus?: 'pending' | 'accepted' | 'verificationStatusUnspecified';
}

export interface SmtpMsa {
  /** The hostname of the SMTP service */
  host: string;
  /** The port of the SMTP service */
  port: number;
  /** The username for authentication */
  username?: string;
  /** The password for authentication */
  password?: string;
  /** The protocol used for securing the connection */
  securityMode?: 'none' | 'ssl' | 'starttls' | 'securityModeUnspecified';
}

export interface SendAsListResponse {
  /** List of send-as aliases */
  sendAs?: SendAs[];
}

export interface CreateSendAsRequest {
  /** The email address that appears in the "From" */
  sendAsEmail: string;
  /** The name that appears in the "From" */
  displayName?: string;
  /** Reply-to address */
  replyToAddress?: string;
  /** Signature for the address */
  signature?: string;
  /** Whether Gmail should treat as an alias */
  treatAsAlias?: boolean;
  /** An optional SMTP relay */
  smtpMsa?: SmtpMsa;
}

export interface UpdateSendAsRequest {
  /** The name that appears in the "From" */
  displayName?: string;
  /** Reply-to address */
  replyToAddress?: string;
  /** Signature for the address */
  signature?: string;
  /** Whether Gmail should treat as an alias */
  treatAsAlias?: boolean;
  /** Whether this address is marked as default */
  isDefault?: boolean;
  /** An optional SMTP relay */
  smtpMsa?: SmtpMsa;
}

// =============================================================================
// Settings - Delegate
// =============================================================================

export interface Delegate {
  /** The email address of the delegate */
  delegateEmail: string;
  /** Verification status */
  verificationStatus?: 'pending' | 'accepted' | 'rejected' | 'expired' | 'verificationStatusUnspecified';
}

export interface DelegateListResponse {
  /** List of delegates */
  delegates?: Delegate[];
}

// =============================================================================
// Settings - IMAP
// =============================================================================

export interface ImapSettings {
  /** Whether IMAP is enabled */
  enabled: boolean;
  /** If enabled, controls whether IMAP auto-expunge is enabled */
  autoExpunge?: boolean;
  /** The action to take on a message when it is marked as deleted */
  expungeBehavior?: 'archive' | 'trash' | 'deleteForever' | 'expungeBehaviorUnspecified';
  /** Maximum folder size */
  maxFolderSize?: number;
}

// =============================================================================
// Settings - POP
// =============================================================================

export interface PopSettings {
  /** The range of messages accessible via POP */
  accessWindow?: 'disabled' | 'fromNowOn' | 'allMail' | 'accessWindowUnspecified';
  /** The action to take on a message when it is retrieved via POP */
  disposition?: 'leaveInInbox' | 'archive' | 'trash' | 'markRead' | 'dispositionUnspecified';
}

// =============================================================================
// Settings - Language
// =============================================================================

export interface LanguageSettings {
  /** The language for Gmail display (BCP 47 language tag) */
  displayLanguage: string;
}

// =============================================================================
// Watch (Push Notifications)
// =============================================================================

export interface WatchRequest {
  /** A list of label IDs to restrict notifications about */
  labelIds?: string[];
  /** Filtering behavior of labelIds list */
  labelFilterAction?: 'include' | 'exclude';
  /** Cloud Pub/Sub topic name */
  topicName: string;
  /** Filtering behavior of labelFilterBehavior */
  labelFilterBehavior?: 'include' | 'exclude';
}

export interface WatchResponse {
  /** The ID of the mailbox's current history record */
  historyId: string;
  /** Expiration time in milliseconds since epoch */
  expiration: string;
}

// =============================================================================
// Response Format
// =============================================================================

export type ResponseFormat = 'json' | 'markdown';

export type MessageFormat = 'minimal' | 'full' | 'raw' | 'metadata';
