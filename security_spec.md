# Security Specification & Threat Model — FG Public School Portal

## 1. Data Invariants
1. **Strict Verified Identity**: Every write operation requires `request.auth != null` and `request.auth.token.email_verified == true`. Unauthenticated and unverified sessions cannot mutate any collection.
2. **Role Authority Separation**: Only verified bootstrapped admin (`hissansethi0@gmail.com`) or existing `/users/{uid}` admins can write to `/teachers`, `/classes`, `/timetables`, `/news`, or create/delete `/students`. Users registering `/users/{uid}` cannot self-assign `ADMIN`, `TEACHER`, or `STUDENT` unless verified against `/teachers` or `/students` by verified email.
3. **No Plaintext Credentials in Database**: No document in `/users`, `/students`, `/teachers`, or `/public_results` may include `password` or shadow fields (`data.keys().hasOnly(...)`).
4. **PII Isolation**: `/users/{uid}`, `/students/{studentDocId}`, `/teachers/{teacherId}`, `/attendance/{attendanceId}`, and `/auditLogs/{logId}` prohibit blanket `isSignedIn()` reads. Public result verification uses `/public_results/{studentId}` via `get` only (`allow list: if false;`), containing zero phone numbers, addresses, emails, or raw DOBs.
5. **Teacher Scope Isolation**: Teachers can only update student progress notes (`['academicProgress', 'progressNotes', 'updatedAt']`), exam results, and attendance for classes explicitly listed in their `/users/{uid}.assignedClasses`. Remarks/progress entries must stamp `teacherId == request.auth.uid`, and teachers can only edit/delete their own remarks.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time`, and `createdAt` must remain immutable across updates.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Student Creation**: Unauthenticated client posts `{ studentId: "999999", name: "Rogue" }` to `/students/999999` -> `PERMISSION_DENIED`.
2. **Self-Privilege Escalation on `/users/{uid}`**: Non-admin user writes `{ uid, email, name: "Attacker", role: "ADMIN", ... }` to `/users/{uid}` -> `PERMISSION_DENIED`.
3. **Role Mutation on User Update**: Existing `STUDENT` or `TEACHER` updates `/users/{uid}` with `{ role: "ADMIN" }` -> `PERMISSION_DENIED`.
4. **Email Spoofing Admin Bypass**: Token with `email: "hissansethi0@gmail.com"` and `email_verified: false` attempts admin write to `/news/news-1` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Valid admin or teacher attempts to add `{ isVerified: true, password: "secret" }` to `/students/950123` -> `PERMISSION_DENIED`.
6. **PII Blanket Read / Scrape**: Signed-in student attempts `get` or `list` on `/students` or `/users/other-uid` -> `PERMISSION_DENIED`.
7. **Public Result List Scraping**: Unauthenticated client attempts `list` query on `/public_results` -> `PERMISSION_DENIED`.
8. **Out-of-Scope Teacher Attendance Spoofing**: Teacher assigned only to `["6-A"]` posts attendance to `/attendance/att-1` with `classSection: "9-A"` -> `PERMISSION_DENIED`.
9. **Teacher Overwriting Another Teacher's Remark**: Teacher A attempts `delete` or `update` on `/remarks/rmk-other` where `teacherId != request.auth.uid` -> `PERMISSION_DENIED`.
10. **ID Poisoning / Oversized Payload**: Client attempts `create` at `/news/invalid$$$id` or with 10,000-char `title` -> `PERMISSION_DENIED`.
11. **Temporal Forgery**: Client submits `createdAt: "2020-01-01"` (client string instead of `request.time`) -> `PERMISSION_DENIED`.
12. **Teacher Mutating Student Identity Fields**: Assigned teacher updates `studentId`, `classSection`, or `rollNumber` on `/students/950123` -> `PERMISSION_DENIED`.
