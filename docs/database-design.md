# AAHARYA Database Design

Managed via Flyway migrations in `backend/src/main/resources/db/migration/` (`V1`–`V6`).

## Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o| donor_profiles : has
    users ||--o| recipient_profiles : has
    users ||--o| volunteer_profiles : has
    users ||--o{ food_donations : publishes
    food_donations ||--o{ donation_requests : receives
    users ||--o{ donation_requests : submits
    donation_requests ||--o| volunteer_assignments : assigned_via
    food_donations ||--o{ volunteer_assignments : transported_in
    users ||--o{ volunteer_assignments : delivers
    food_donations ||--o{ donation_status_history : tracks
    donation_requests ||--o{ donation_status_history : references
    users ||--o{ notifications : receives
    food_donations ||--o{ feedback : rated_in
    users ||--o{ reports : files
    users ||--o{ audit_logs : performs
```

## Key Integrity Guarantees
- `CHECK (quantity >= 0)` and `CHECK (available_quantity >= 0)` on `food_donations`.
- `PESSIMISTIC_WRITE` row locking (`findWithLockById`) during request creation and donor approval to prevent overbooking.
- Unique constraint on `volunteer_assignments.request_id` to prevent duplicate delivery assignments for the same request.
- Complete status trail preserved in `donation_status_history`.
