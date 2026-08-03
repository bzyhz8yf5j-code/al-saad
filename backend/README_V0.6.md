# Backend v0.6 — Notifications, OTP, Devices and Sessions

Adds:
- In-app notification listing, unread counts, reading and archiving.
- Per-user notification preferences and quiet hours.
- Email OTP request and verification through the SecurityToken model.
- SMTP delivery through Nodemailer.
- Device registration, push-token storage and device revocation.
- Session listing, single-session revocation and revoke-other-sessions.

Required environment variables for email delivery are documented in `.env.example`.
