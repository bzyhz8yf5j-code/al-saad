# Auth + Qibla + Mushaf Batch Review — 2026-09-01

This review records the intentionally grouped release-candidate batch before its single CI pass.

## Scope

- Login by username, email, or E.164 phone number.
- Registration by phone or email while preserving a unique username.
- Arabic country/flag phone selector with Iraq (`+964`) as the default.
- Web and Native iPhone Qibla direction calculated locally from device location; iPhone additionally uses Core Location heading.
- Full 604-page Mushaf reading mode on Web and Native iPhone, alongside the existing ayah reader.
- Reading-position persistence and page-level bookmark shortcut on Web; reading-position persistence on iPhone.

## Boundaries kept

- Existing username/email login remains compatible.
- Phone values are normalized to E.164 before storage and lookup.
- Authentication failures remain generic to avoid account enumeration.
- Qibla calculation does not call a paid/external direction API.
- Quran content continues to come from the existing verified Uthmani reference data.
- Quran reference rows remain immutable; this batch adds presentation/navigation only.
- No production secret, signing key, or API credential is added.

## Pre-CI static review

- Web login/registration share the same country-code builder and E.164 validation.
- iPhone login/registration share `PhoneCountry` formatting and validation.
- Baghdad Qibla bearing test is pinned near 199.82°.
- Quran page decoding is covered by XCTest.
- Web page range is constrained to `1...604` before rendering/navigation.
- iPhone page range is constrained to `1...604` before loading/navigation.

## CI policy

Open one pull request for this entire batch and rely on the existing Backend, Web, iOS, and Release gates once. Do not manually re-run a failure before reading the failing job/log first.
