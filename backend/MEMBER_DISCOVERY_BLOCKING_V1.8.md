# Al-Saad Backend API — Member Discovery and Blocking v1.8.0

## Delivered

- Authenticated, privacy-safe member search.
- Search by public identifier, full name, or display name.
- Optional country and city filters.
- Cursor pagination with a maximum page size of 50.
- Private profiles are never returned by discovery.
- Members with a block relationship in either direction are excluded from discovery.
- Per-field privacy is preserved in every search result.
- Email, phone, account status, security state, and private preferences are never returned.
- User block, unblock, and blocked-list management.
- Self-blocking is rejected by the API and database.
- Bidirectional interaction restriction: either side blocking the other prevents profile access, avatar access, direct messages, and group invitations.
- Central interaction policy service exported for future messaging and group modules.
- Security audit events for block and unblock actions.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/members/search?q=...` | Search visible members safely |
| GET | `/api/v1/members/:publicId/capabilities` | Read interaction capabilities |
| POST | `/api/v1/members/:publicId/interactions/direct-message/check` | Authorize a direct-message interaction |
| POST | `/api/v1/members/:publicId/interactions/group-invite/check` | Authorize a group invitation |
| GET | `/api/v1/users/me/blocks` | List blocked members |
| POST | `/api/v1/users/me/blocks/:publicId` | Block a member |
| DELETE | `/api/v1/users/me/blocks/:publicId` | Unblock a member |

All endpoints require an active authenticated session.

## Discovery Rules

- Search terms must contain between 2 and 80 characters.
- Search never returns the requesting account.
- `PRIVATE` profiles are excluded.
- `PUBLIC` and `MEMBERS` profiles are searchable only by authenticated users.
- Blocked relationships are excluded in both directions.
- Full name, country, and city remain redacted when their privacy flags are disabled.
- Avatar URLs use the privacy-aware member route.

## Blocking Rules

- A user cannot block their own account.
- The pair `(blocker_id, blocked_id)` is unique.
- Either party blocking the other disables all supported interactions in both directions.
- Blocked member profiles and avatars return `404` to reduce account enumeration.
- Interaction authorization returns `403` without revealing which party created the block.
- Removing a user cascades their block records safely.

## Integration Contract

Future direct-message and group-invitation services must inject `MemberInteractionsService` and call:

```text
assertInteractionAllowed(actorUserId, targetPublicId, 'DIRECT_MESSAGE')
assertInteractionAllowed(actorUserId, targetPublicId, 'GROUP_INVITE')
```

Client-side hiding is not considered security enforcement.

## Database

DB-1.3 introduces `user_blocks` with:

- UUID primary key.
- Two cascading foreign keys to `users`.
- Unique block-pair index.
- Self-block database check constraint.
- Blocker history and blocked-user lookup indexes.

## Automated Gate

The v1.8.0 smoke test verifies:

1. Authentication is required for search.
2. Short invalid queries are rejected.
3. Private profiles are not discoverable.
4. Hidden fields and contact information do not leak.
5. Direct messages and group invites are initially authorized when enabled.
6. Self-blocking is rejected.
7. Blocking removes discovery visibility in both directions.
8. Blocked profiles are inaccessible in both directions.
9. Direct messages and group invites are rejected while blocked.
10. Unblocking restores policy evaluation.
11. User privacy preferences continue to disable individual interaction types.
12. DB-1.3 integrity survives backup and restore.

## Next Gate

- Production conversation and message persistence using the central interaction policy.
- Group invitation persistence and lifecycle.
- Abuse reports, moderation queues, and rate limits.
