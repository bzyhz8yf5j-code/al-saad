# Backend v0.8 — Quran Memorization & Supervision

Adds:

- Personal Quran memorization plans.
- Memorization, revision, recitation, and exam sessions.
- Teacher supervision queue.
- Session grading: accuracy, fluency, tajweed, mistakes, prompts.
- Scheduled review items with priorities and completion tracking.

Main routes:

- `GET /memorization/me/plans`
- `POST /memorization/me/plans`
- `PATCH /memorization/me/plans/:planId/status`
- `GET /memorization/me/sessions`
- `POST /memorization/me/sessions`
- `GET /memorization/me/reviews`
- `POST /memorization/me/reviews`
- `PATCH /memorization/me/reviews/:reviewId/complete`
- `GET /memorization/teacher/queue`
- `PATCH /memorization/teacher/sessions/:sessionId/grade`
