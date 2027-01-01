# heykoko Security Specification

## Data Invariants
1. Every document under `/users/{userId}`, `/users/{userId}/memories/{memoryId}`, and `/users/{userId}/messages/{messageId}` must belong strictly to the authenticated, verified user whose UID matches `{userId}` and `data.ownerId`.
2. `users/{userId}` stores only non-PII companion preferences (no email, phone, or address).
3. `memories` and `messages` can only be created when the parent `/users/{userId}` profile document exists and is owned by `request.auth.uid`.
4. All timestamps (`createdAt`, `updatedAt`) are strictly validated against `request.time`. `createdAt` and `ownerId` are immutable after creation.
5. Arrays (`sourceUrls`, `sourceTitles`) are strictly bounded to at most 8 string elements.
6. Every string field enforces an explicit `.size()` maximum.
7. List queries on `memories` and `messages` enforce `resource.data.ownerId == request.auth.uid` on the server rules side.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read on `/users/u1/memories/m1` -> DENIED
2. Unverified email write on `/users/u1` -> DENIED
3. Cross-user read on `/users/u2/messages/msg1` by `u1` -> DENIED
4. Shadow field injection (`isAdmin: true`) on `/users/u1` create -> DENIED
5. Identity spoofing (`ownerId: "victim"`) on memory create -> DENIED
6. Oversized ID poisoning (`1.5KB` string) on `memoryId` -> DENIED
7. Oversized fact string (`> 240` chars) on memory create -> DENIED
8. Fake client timestamp (`createdAt` != `request.time`) on create -> DENIED
9. Immutable field overwrite (`ownerId` or `createdAt`) on update -> DENIED
10. Unbounded array (`sourceUrls` length > 8) on message create -> DENIED
11. Unauthorized message text tamper on update (only `feedback` allowed) -> DENIED
12. Blanket `list` query without `ownerId == request.auth.uid` -> DENIED
