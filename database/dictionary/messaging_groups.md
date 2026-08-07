# Data Dictionary — DB-1.4 Messaging and Groups

## `direct_conversations`

Stores one canonical conversation for each pair of users.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `public_id` | VARCHAR(20) | Public API identifier |
| `participant_one_id` | UUID | Canonically lower UUID |
| `participant_two_id` | UUID | Canonically higher UUID |
| `status` | DirectConversationStatus | `ACTIVE` or `ARCHIVED` |
| `last_message_at` | TIMESTAMPTZ(6) | Inbox ordering timestamp |
| `created_at` | TIMESTAMPTZ(6) | Creation time |
| `updated_at` | TIMESTAMPTZ(6) | Last update time |

The participant pair is unique, both users must differ, and UUID order is enforced by a database check.

## `direct_messages`

Stores direct text messages.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `public_id` | VARCHAR(20) | Public API identifier |
| `conversation_id` | UUID | Owning direct conversation |
| `sender_id` | UUID | Message sender |
| `body` | TEXT | Maximum 4,000 characters; cannot be blank |
| `read_at` | TIMESTAMPTZ(6) | Recipient read receipt |
| `edited_at` | TIMESTAMPTZ(6) | Reserved for a later edit API |
| `deleted_at` | TIMESTAMPTZ(6) | Sender soft deletion |
| `created_at` | TIMESTAMPTZ(6) | Send time |
| `updated_at` | TIMESTAMPTZ(6) | Last update time |

Deleted message content is replaced with a neutral placeholder in storage and returned as `null` by the API.

## `member_groups`

Stores invite-only member groups.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `public_id` | VARCHAR(20) | Public API identifier |
| `owner_id` | UUID | Group owner |
| `name` | VARCHAR(150) | Required name |
| `description` | TEXT | Optional description |
| `status` | MemberGroupStatus | `ACTIVE` or `ARCHIVED` |
| `created_at` | TIMESTAMPTZ(6) | Creation time |
| `updated_at` | TIMESTAMPTZ(6) | Last update time |

## `member_group_memberships`

Composite-key membership table.

| Column | Type | Notes |
|---|---|---|
| `group_id` | UUID | Member group |
| `user_id` | UUID | Member user |
| `role` | MemberGroupRole | `OWNER`, `MODERATOR`, or `MEMBER` |
| `joined_at` | TIMESTAMPTZ(6) | Join time |

## `member_group_invitations`

Stores the full invitation lifecycle.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `public_id` | VARCHAR(20) | Public API identifier |
| `group_id` | UUID | Target group |
| `inviter_id` | UUID | Owner or moderator who sent it |
| `invitee_id` | UUID | Recipient |
| `status` | MemberGroupInvitationStatus | Pending through terminal states |
| `message` | VARCHAR(500) | Optional invitation message |
| `expires_at` | TIMESTAMPTZ(6) | Seven-day expiry by default |
| `responded_at` | TIMESTAMPTZ(6) | Accept, decline, cancel, or expiry time |
| `created_at` | TIMESTAMPTZ(6) | Creation time |
| `updated_at` | TIMESTAMPTZ(6) | Last update time |

A partial unique index permits only one pending invitation per group and invitee while preserving invitation history.
