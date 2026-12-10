# Signed-in MCP smoke test

This procedure records an end-to-end call from a third-party MCP client. The endpoint's unauthenticated `401` response is not proof of a signed-in call.

## Before you start

1. Choose a test Jira work item with linked Confluence documentation that the signed-in user can read.
2. Ask a Jira/site administrator to enable external access: Atlassian Administration > Apps > Sites > your site > Connected apps > Same Page > allow external access.
3. Use a supported HTTP MCP client. Record its name and version, the date in UTC, and the test issue key in a private scratch note. Redact identifiers before publishing excerpts.

## Claude Code

1. In a terminal, register the live MCP endpoint:

   ```bash
   claude mcp add --transport http same-page https://mcp.atlassian.com/forge/bfaa94fa-5d7a-44a3-b41f-1cd0aa6cc462
   ```

2. Start Claude Code and run `/mcp`.
3. Select `same-page`, choose **Sign in**, complete Atlassian OAuth, and accept the requested access.
4. Ask the client to call the exact registered MCP tool **`check-against-decisions`** with `{ "issueKey": "YOUR-TEST-KEY" }`. The user-facing prompt can be: “Use Same Page's `check-against-decisions` tool for YOUR-TEST-KEY and summarize only the returned result.”
5. Confirm the client reports a successful tool result (not just endpoint discovery or OAuth metadata). Check that the result includes a status and coverage/page count; if it has a finding, confirm it includes the tool's evidence fields.
6. In the record below, capture the client/version, UTC date, exact tool name, and a redacted request/response excerpt. Remove real site URLs, account IDs, page text that should not be shared, and work-item keys.

## Cursor or another MCP client

1. Add the same HTTP endpoint in the client's MCP server settings.
2. Start a new client session, select Same Page's server and complete the OAuth sign-in flow.
3. Invoke the exact tool name `check-against-decisions` with its `issueKey` input schema. Do not substitute a similarly worded tool name.
4. Save a redacted excerpt of the actual tool request and successful response; a successful server listing alone does not count.

## Evidence record (fill only after a successful call)

- Client/version: `[TODO]`
- Date (UTC): `[TODO]`
- Tool called: `check-against-decisions`
- Redacted request: `[TODO]`
- Redacted response: `[TODO]`
- Verified by/date: `[TODO]`

Until these fields are filled from an actual signed-in call, third-party MCP use remains **unverified**.
