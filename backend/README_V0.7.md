# Backend v0.7 — Quran Core

Adds Quran reference APIs, reading progress, bookmarks, and personal khatmah tracking.

## Main routes
- `GET /quran/surahs`
- `GET /quran/surahs/:surahNumber`
- `GET /quran/pages/:pageNumber`
- `GET|PUT /quran/me/progress`
- `GET|POST|DELETE /quran/me/bookmarks`
- `GET|POST /quran/me/khatmahs`
- `POST /quran/me/khatmahs/:khatmahId/progress`
