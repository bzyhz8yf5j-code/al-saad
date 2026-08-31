#!/usr/bin/env bash
set -euo pipefail

API="ios/AlSaad/Networking/APIClient+Statuses.swift"
STORE="ios/AlSaad/Community/MemberStatusStore.swift"
VIEWS="ios/AlSaad/Community/MemberStatusViews.swift"
NOOR="ios/AlSaad/Member/NoorView.swift"

for file in "$API" "$STORE" "$VIEWS" "$NOOR"; do
  [[ -f "$file" ]] || { echo "Missing member status file: $file" >&2; exit 1; }
done

grep -q 'path: "statuses/feed"' "$API"
grep -q 'path: "statuses/me"' "$API"
grep -q 'path: "statuses"' "$API"
grep -q 'method: "POST"' "$API"
grep -q 'method: "DELETE"' "$API"

grep -q 'memberStatusFeed' "$STORE"
grep -q 'myMemberStatuses' "$STORE"
grep -q 'createMemberStatus' "$STORE"
grep -q 'deleteMemberStatus' "$STORE"

grep -q 'Text("نشر")' "$VIEWS"
grep -q 'Text("دعاء")' "$VIEWS"
grep -q 'للأعضاء المسموح لهم' "$VIEWS"
grep -q 'تختفي تلقائياً بعد 24 ساعة' "$VIEWS"
grep -q 'نشر الدعاء' "$VIEWS"
grep -q 'accessibilityLabel("إضافة حالة")' "$VIEWS"
grep -q 'حذف الحالة' "$VIEWS"
grep -q 'MemberStatusStripView' "$NOOR"

if grep -q 'Text("حالة").tag(MemberStatusKind.post)' "$VIEWS"; then
  echo "Legacy iPhone POST label returned; use نشر | دعاء" >&2
  exit 1
fi

echo "Al-Saad iPhone member status contract passed."
