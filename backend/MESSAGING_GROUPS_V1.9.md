# Al-Saad Backend API — Persisted Messaging and Group Invitations v1.9.0

## Delivered

- One canonical direct conversation per pair of users.
- Persisted text messages with cursor pagination.
- Unread counts and recipient read receipts.
- Sender-only soft deletion that removes message content from API responses.
- Existing conversation history remains readable after a block, while every new send is rejected.
- Conversation creation and message sending enforce `MemberInteractionsService`.
- Invite-only member groups with owner membership created atomically.
- Group owner and moderator invitation authorization.
- Seven-day invitation expiry.
- Pending-invitation refresh without creating duplicates.
- Incoming invitation listing, acceptance, decline, and manager cancellation.
- Accepted invitations create memberships transactionally.
- Group invitations re-check block state and invitation privacy.
- Security audit events for conversation, message, group, and invitation lifecycle actions.

## Direct Conversation Endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/conversations/direct/:memberPublicId` | Open or return the canonical direct conversation |
| GET | `/api/v1/conversations` | List the authenticated user's conversations |
| GET | `/api/v1/conversations/:conversationPublicId/messages` | Read persisted message history |
| POST | `/api/v1/conversations/:conversationPublicId/messages` | Send a text message |
| PATCH | `/api/v1/conversations/:conversationPublicId/read` | Mark received messages as read |
| DELETE | `/api/v1/conversations/:conversationPublicId/messages/:messagePublicId` | Soft-delete the sender's message |

## Group Endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/groups` | Create an invite-only member group |
| GET | `/api/v1/groups` | List group memberships |
| GET | `/api/v1/groups/:groupPublicId` | Read group details and members |
| POST | `/api/v1/groups/:groupPublicId/invitations/:memberPublicId` | Send or refresh a pending invitation |
| DELETE | `/api/v1/groups/:groupPublicId/invitations/:invitationPublicId` | Cancel a pending invitation |
| GET | `/api/v1/group-invitations` | List incoming pending invitations |
| POST | `/api/v1/group-invitations/:invitationPublicId/accept` | Accept and join the group |
| POST | `/api/v1/group-invitations/:invitationPublicId/decline` | Decline an invitation |

## Security Rules

- Every endpoint requires an active persisted session.
- A direct conversation cannot contain the same user twice.
- Participant IDs are stored in canonical UUID order to enforce one conversation per pair.
- Message bodies are limited to 4,000 characters and cannot be blank.
- Only conversation participants can read its messages.
- Only the original sender can delete a message.
- Message content is not copied into security audit logs.
- Blocking in either direction prevents opening a new conversation and sending new messages.
- Group invitations require the invitee's `allowGroupInvites` preference.
- Group invitations are rejected when either party has blocked the other.
- Only an `OWNER` or `MODERATOR` can invite or cancel an invitation.
- Only the invitation recipient can accept or decline it.

## Database

DB-1.4 introduces:

- `direct_conversations`
- `direct_messages`
- `member_groups`
- `member_group_memberships`
- `member_group_invitations`

It also adds partial uniqueness for pending invitations and database constraints for canonical conversation pairs, nonblank messages, and distinct invitation users.

## Automated Gate

The v1.9.0 smoke test verifies:

1. Opening the same user pair twice returns one conversation.
2. Blank messages are rejected.
3. Messages persist and unread counts are accurate.
4. Recipients can mark messages read but cannot delete the sender's message.
5. Sender deletion removes content from subsequent responses.
6. Blocking prevents new sends without deleting existing history.
7. Group creation persists the owner membership.
8. Pending invitation refresh does not duplicate the invitation.
9. Accepting an invitation persists membership.
10. Ordinary members cannot invite.
11. Invitation privacy preferences are enforced.
12. Invitations can be declined and cancelled.
13. DB-1.4 integrity survives backup and restore.

## Next Gate

- Abuse reports and moderation queues for members, messages, and groups.
- Messaging and invitation rate limits.
- Conversation attachments after the media scanning pipeline is available.
- Group roles, member removal, ownership transfer, and group archiving.
