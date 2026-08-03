# Al-Saad Backend v1.0

First stable backend integration package.

Included modules:

- Authentication and refresh sessions
- Users and profiles
- Roles and permissions
- Administration and audit records
- Media and local storage
- Notifications and preferences
- Email OTP
- Devices and sessions
- Quran reading, bookmarks, wird, and khatmah
- Memorization plans, reviews, supervision, and grading
- Al-Saad Card, points, levels, frames, and achievements

Stability additions:

- `GET /api/v1/health/live`
- `GET /api/v1/health/ready`
- `GET /api/v1/system/info`
- Graceful shutdown hooks
- `.env.example`
- `npm run typecheck`
- `npm run check`

Recommended verification:

```bash
npm install
npm run prisma:generate
npm run typecheck
npm run build
```
