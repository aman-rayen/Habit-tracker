# Security Specification — Verdant Firestore Rules

## 1. Data Invariants
1. **Strict UID Isolation**: Every document in `users/{uid}` and every subcollection under `users/{uid}/...` is readable and writable exclusively by the authenticated user whose `request.auth.uid == uid`.
2. **PII & Journal Privacy**: Profile emails (`users/{uid}`) and private reflections (`users/{uid}/journalEntries/{entryId}`) are strictly owner-only; no blanket `isSignedIn()` read exists anywhere.
3. **Immutable Identity**: `userId` (and `uid` on profile) must equal `request.auth.uid` on creation and can never be reassigned during update (`incoming().userId == existing().userId`).
4. **Strict Key & Size Bounds**: Every collection enforces `keys().hasAll(...)`, `keys().hasOnly(...)`, string `.size()` limits, bounded list `.size()` caps, and ID regex `^[a-zA-Z0-9_\-]+$`.
5. **Non-Punitive Garden Integrity**: `gardenProgress.totalPoints` is non-negative and bounded; `awardedKeys` is capped at 500 entries to prevent document bloat.
6. **Secure List Queries**: Every `allow list` verifies `isOwner(uid) && resource.data.userId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-Tenant Read**: User B attempts `get` on `/users/userA/journalEntries/entry1`.
2. **Cross-Tenant List**: User B attempts `list` on `/users/userA/habits`.
3. **Identity Spoofing on Create**: User A creates `/users/userA/habits/h1` with `userId: "userB"`.
4. **Shadow Ghost Field Injection**: User A creates `/users/userA/habits/h1` with extra key `isAdmin: true`.
5. **ID Poisoning**: User A writes `/users/userA/tasks/invalid$id!with..dots` or 200-char ID.
6. **Denial-of-Wallet String Bloat**: User A submits a 50KB `name` on `/users/userA/habits/h1`.
7. **Unbounded Array Bloat**: User A submits 50 tags on `/users/userA/resources/r1` (max 15).
8. **Invalid Enum Injection**: User A creates a habit with `trackingType: "hacked"`.
9. **Immutable Ownership Mutation**: User A updates `/users/userA/goals/g1` trying to change `userId` or `createdAt`.
10. **Value Poisoning on Update**: User A updates `habits/h1` setting `targetValue: "not-a-number"`.
11. **Unauthenticated Access**: Anonymous/null `request.auth` attempts read/write on `/users/userA/settings/preferences`.
12. **Unmatched Collection Probe**: Authenticated user writes to `/public/secrets` (blocked by default-deny catch-all).
