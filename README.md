# Velocour MCP

Use Velocour's [courier dispatch tools](https://velocour.com/docs/mcp) to create, find, track and cancel delivery jobs. This repository contains only the local stdio adapter. The remote service, access controls and job execution stay at Velocour.

## Hosted endpoint

Use `https://velocour.com/mcp` with a Streamable HTTP client. Set `Authorization` to `Bearer <your API key>`. Create a dedicated key under **Integrations → API keys** in Velocour. Prefer a merchant-scoped key when your workflow only needs one merchant.

## Local stdio adapter

After the npm package is published, a client that only supports stdio can be configured as follows (Node.js 22+):

```json
{
  "mcpServers": {
    "velocour": {
      "command": "npx",
      "args": ["-y", "@velocour/mcp"],
      "env": {
        "VELOCOUR_API_KEY": "vc_live_REPLACE_WITH_YOUR_OWN_KEY"
      }
    }
  }
}
```

Until it appears on npm, the reviewed adapter source can be installed directly from GitHub. In the same client configuration, use these `args` instead:

```json
["-y", "--package=github:nextauralabs/velocour-mcp#1e16ce9", "velocour-mcp"]
```

Only place a real key in your own private client configuration or secret manager. Do not share it with a directory. The adapter sends it only to the specified public Velocour HTTPS endpoint and refuses redirects. It forwards tool discovery and calls over the same authenticated transport as remote clients.

**Read-only tools:** `list_deliveries`, `get_delivery`. **Write tools:** `create_delivery`, `cancel_delivery`. Write calls affect real dispatch work. Confirm them with the courier first. Permissions, merchant scope and limits are enforced by Velocour on every call.

## Build and test

`npm ci && npm test`. Tests use a local mock and fictional data, not a live courier account.
