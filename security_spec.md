# Security Specification & Dirty Dozen Payloads

## 1. Data Invariants
1. **User Profile Ownership & PII Isolation**: A `/users/{userId}` document may only be read or written by the authenticated, email-verified user whose `request.auth.uid == userId`. No user can list `/users`.
2. **Expense Ownership**: Every `/expenses/{expenseId}` document must have `userId == request.auth.uid` on creation, and `userId` is immutable. Only the owner can `get`, `list`, `update`, or `delete` their expenses.
3. **Strict Schema & Bounds**:
   - `date` must match `^\d{4}-\d{2}-\d{2}$` (10 characters).
   - `category` must strictly be one of `['Food', 'Hostel', 'Books', 'Entertainment & Others']`.
   - `amount` must be a number (`int` or `float`) strictly `> 0` and `<= 10000000`.
   - `createdAt` must equal `request.time` on creation and remain immutable on update.
   - No shadow/ghost keys allowed (`keys().hasAll(...)` and `keys().hasOnly(...)`).
4. **Verified Email Mandate**: All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **Path ID Hardening**: Document IDs `{userId}` and `{expenseId}` must satisfy `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, length 1..128).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Expense Create**: `auth = null`, `create /expenses/exp1` with valid data.
2. **Unverified Email Spoof**: `auth = { uid: "u1", token: { email_verified: false } }`, `create /expenses/exp1`.
3. **Identity Spoofing on Create**: `auth = u1`, `create /expenses/exp1` with `userId: "u2"`.
4. **Shadow/Ghost Field Injection**: `auth = u1`, `create /expenses/exp1` with `{ ..., isAdmin: true }`.
5. **Invalid Category Injection**: `auth = u1`, `create /expenses/exp1` with `category: "Travel"`.
6. **Negative or Zero Amount**: `auth = u1`, `create /expenses/exp1` with `amount: -500` or `amount: 0`.
7. **Malicious Amount Type (String)**: `auth = u1`, `create /expenses/exp1` with `amount: "500"`.
8. **Malformed Date / 1MB Poisoning**: `auth = u1`, `create /expenses/exp1` with `date: "2026-11-17;DROP"` or oversized string.
9. **Client-Forged Timestamp**: `auth = u1`, `create /expenses/exp1` with `createdAt: Timestamp(2020-01-01)`.
10. **Cross-User Read / Delete**: `auth = u2`, `get` or `delete /expenses/exp_owned_by_u1`.
11. **Blanket List Scraping**: `auth = u2`, `list /expenses` without `where("userId", "==", "u2")`.
12. **PII Leak on Users Collection**: `auth = u2`, `get /users/u1` or `list /users`.
