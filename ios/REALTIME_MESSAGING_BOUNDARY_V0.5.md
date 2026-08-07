# Al-Saad iOS — Real-time messaging boundary for the next gate

Real-time messaging is intentionally not enabled in iOS v0.5.0. This document defines the minimum security and lifecycle contract required before a WebSocket gateway is accepted.

## Authentication

- Connect only while the member has an active persisted Al-Saad session.
- Production transport must use `wss://` only.
- Never place access or refresh tokens in a WebSocket URL, query string, analytics event, or log.
- Authenticate the socket with the short-lived access token through the connection request/handshake contract.
- Refresh tokens remain in Keychain and are used only through the existing HTTPS refresh endpoint.
- A socket authentication failure may trigger one normal refresh-token rotation and one reconnect attempt; repeated failure signs the socket out rather than looping.

## Reconnect policy

- Reconnect only while the app is active and network connectivity is available.
- Use bounded exponential backoff with jitter rather than a tight reconnect loop.
- Reset backoff only after a stable authenticated connection.
- Pause reconnect attempts when the app enters the background; APNs is the future background-delivery path.
- The socket must not keep a hidden always-on background connection.

## Message integrity

- Server authorization remains the source of truth for blocking, conversation membership, and rate limits.
- Prefer real-time events that identify the conversation/message and let the existing REST contract provide canonical persisted state.
- Deduplicate events by stable public message/event identifiers.
- Resume from a server cursor/sequence after reconnect so dropped connections do not silently lose state.
- Client-generated optimistic messages must reconcile against the persisted server message before being treated as delivered.

## Privacy and logging

- Message bodies, tokens, typing contents, and private profile data must never enter diagnostic/security logs.
- Typing indicators are ephemeral and must not be persisted as message history.
- Presence must be coarse and opt-in if added later; it must not become background tracking.

## Push separation

APNs is a separate production gate. WebSocket delivery while the app is open must not be described as reliable closed-app delivery. Closed/background message alerts require reviewed Apple signing, entitlements, APNs credentials, privacy-safe payloads, and notification preferences.

## Acceptance gate

Before real-time messaging is implemented, the Backend must expose a documented authenticated socket gateway with:

- explicit protocol/version;
- authorization rules;
- reconnect/resume cursor semantics;
- event schemas;
- server-side rate limits;
- token-expiry behavior;
- block/revocation behavior;
- test coverage for disconnect, refresh, duplicate event, and revoked-session cases.
