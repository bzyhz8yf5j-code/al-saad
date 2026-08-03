# Al-Saad Backend v0.5

Adds local media storage and file metadata persistence.

## Endpoints
- `POST /api/v1/media` — authenticated multipart upload (`file`, optional `visibility`)
- `GET /api/v1/media/mine` — list current user's files
- `GET /api/v1/media/:publicId` — read public or owned file
- `DELETE /api/v1/media/:publicId` — soft-delete owned file

Default maximum upload size: 15 MB.
Allowed: JPEG, PNG, WebP, GIF, PDF, MP3, MP4 audio, OGG audio.
