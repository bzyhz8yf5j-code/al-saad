#!/usr/bin/env bash
set -euo pipefail

API="ios/AlSaad/Networking/APIClient+Statuses.swift"
STORE="ios/AlSaad/Community/MemberStatusStore.swift"
VIEWS="ios/AlSaad/Community/MemberStatusViews.swift"
MODELS="ios/AlSaad/Community/MemberStatusModels.swift"
NOOR="ios/AlSaad/Member/NoorView.swift"

for file in "$API" "$STORE" "$VIEWS" "$MODELS" "$NOOR"; do
  [[ -f "$file" ]] || { echo "Missing member status file: $file" >&2; exit 1; }
done

grep -q 'path: "statuses/feed"' "$API"
grep -q 'path: "statuses/me"' "$API"
grep -q 'path: "statuses"' "$API"
grep -q 'path: "statuses/media"' "$API"
grep -q 'markMemberStatusViewed' "$API"
grep -q 'memberStatusViewers' "$API"
grep -q 'memberStatusMediaData' "$API"
grep -q 'multipart/form-data' "$API"
grep -q 'method: "POST"' "$API"
grep -q 'method: "DELETE"' "$API"

grep -q 'memberStatusFeed' "$STORE"
grep -q 'myMemberStatuses' "$STORE"
grep -q 'createMemberStatus' "$STORE"
grep -q 'createMedia' "$STORE"
grep -q 'markViewed' "$STORE"
grep -q 'viewers(for' "$STORE"
grep -q 'mediaData(for' "$STORE"
grep -q 'deleteMemberStatus' "$STORE"

grep -q 'MemberStatusMediaKind' "$MODELS"
grep -q 'case image = "IMAGE"' "$MODELS"
grep -q 'case video = "VIDEO"' "$MODELS"
grep -q 'viewCount: Int?' "$MODELS"
grep -q 'MemberStatusViewersResponse' "$MODELS"

grep -q 'Text("نشر")' "$VIEWS"
grep -q 'Text("دعاء")' "$VIEWS"
grep -q 'للأعضاء المسموح لهم' "$VIEWS"
grep -q 'تختفي تلقائياً بعد 24 ساعة' "$VIEWS"
grep -q 'نشر الدعاء' "$VIEWS"
grep -q 'PhotosPicker' "$VIEWS"
grep -q 'VideoPlayer' "$VIEWS"
grep -q '25 ميغابايت' "$VIEWS"
grep -q 'مشاهدة' "$VIEWS"
grep -q 'المشاهدات' "$VIEWS"
grep -q 'accessibilityLabel("إضافة حالة")' "$VIEWS"
grep -q 'حذف الحالة' "$VIEWS"
grep -q 'MemberStatusStripView' "$NOOR"

if grep -q 'Text("حالة").tag(MemberStatusKind.post)' "$VIEWS"; then
  echo "Legacy iPhone POST label returned; use نشر | دعاء" >&2
  exit 1
fi

echo "Al-Saad iPhone story text, prayer, photo/video, and viewer contract passed."
