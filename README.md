# Gmail MCP Server

[![Primrose MCP](https://img.shields.io/badge/Primrose-MCP-blue)](https://primrose.dev/mcp/gmail)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A Model Context Protocol (MCP) server for Gmail, enabling AI assistants to read, compose, and manage email messages, labels, drafts, and settings.

## Features

- **Messages** - Read, send, and manage email messages
- **Threads** - Email thread management
- **Labels** - Label creation and management
- **Drafts** - Draft composition and management
- **History** - Email history and changes
- **Attachments** - Attachment handling
- **Profile** - User profile information
- **Settings** - Gmail settings management

## Quick Start

The recommended way to use this MCP server is through the Primrose SDK:

```bash
npm install primrose-mcp
```

```typescript
import { PrimroseMCP } from 'primrose-mcp';

const primrose = new PrimroseMCP({
  service: 'gmail',
  headers: {
    'X-Gmail-Access-Token': 'your-oauth-access-token'
  }
});
```

## Manual Installation

If you prefer to run the MCP server directly:

```bash
# Clone the repository
git clone https://github.com/primrose-ai/primrose-mcp-gmail.git
cd primrose-mcp-gmail

# Install dependencies
npm install

# Run locally
npm run dev
```

## Configuration

### Required Headers

| Header | Description |
|--------|-------------|
| `X-Gmail-Access-Token` | OAuth access token for Gmail API |

## Available Tools

### Message Tools
- List messages with filtering
- Get message details
- Send messages
- Delete and trash messages
- Modify message labels
- Batch message operations

### Thread Tools
- List email threads
- Get thread details
- Modify thread labels
- Delete threads

### Label Tools
- Create custom labels
- Update label properties
- Delete labels
- List all labels

### Draft Tools
- Create drafts
- Update drafts
- Send drafts
- Delete drafts
- List drafts

### History Tools
- List history changes
- Sync mailbox changes
- Track modifications

### Attachment Tools
- Get attachment data
- Download attachments

### Profile Tools
- Get user profile
- Email address information

### Settings Tools
- Get and update settings
- Vacation responder
- Forwarding settings
- Filters and blocked addresses

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Type checking
npm run typecheck

# Linting
npm run lint
```

## Related Resources

- [Primrose SDK Documentation](https://primrose.dev/docs)
- [Gmail API Documentation](https://developers.google.com/gmail/api)
- [Gmail API Reference](https://developers.google.com/gmail/api/reference/rest)
- [Model Context Protocol](https://modelcontextprotocol.io)

## License

MIT
