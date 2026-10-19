# Bogcha — Entity-Relationship Diagram

PostgreSQL schema for the UDE5007CM coursework build. Render this with any
Mermaid viewer (VS Code Mermaid extension, GitHub, or https://mermaid.live)
and export a PNG for the technical report deliverable.

```mermaid
erDiagram
    KINDERGARTENS ||--o{ MEMBERSHIPS : has
    KINDERGARTENS ||--o{ GROUPS : contains
    KINDERGARTENS ||--o{ CHILDREN : enrolls
    KINDERGARTENS ||--o{ AUDIT : scopes

    USERS ||--o{ MEMBERSHIPS : "belongs via"
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS ||--o{ PARENT_LINKS : "is parent"
    USERS ||--o{ STAFF_GROUPS : "assigned to"
    USERS ||--o{ PAYMENTS : records
    USERS ||--o{ AUDIT : "acts as"

    MEMBERSHIPS ||--o{ MEMBERSHIP_ROLES : grants
    ROLES ||--o{ MEMBERSHIP_ROLES : "assigned in"
    ROLES ||--o{ ROLE_PERMISSIONS : grants
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "granted by"

    GROUPS ||--o{ CHILDREN : "placed in"
    GROUPS ||--o{ STAFF_GROUPS : "staffed by"

    CHILDREN ||--o{ PARENT_LINKS : "linked to"
    CHILDREN ||--o{ ATTENDANCE : "recorded for"
    CHILDREN ||--o{ INVOICES : "billed on"

    INVOICES ||--o{ PAYMENTS : "settled by"

    KINDERGARTENS {
        uuid id PK
        text name
        bigint monthly_fee "tiyin"
        boolean active
    }
    USERS {
        uuid id PK
        text phone UK
        text password "hash only"
        text role "super_admin|admin|staff|parent"
        boolean active
    }
    REFRESH_TOKENS {
        text digest PK
        uuid user_id FK
        timestamptz expires_at
    }
    ROLES {
        uuid id PK
        text key UK
        text name
    }
    PERMISSIONS {
        text key PK
        text description
    }
    ROLE_PERMISSIONS {
        uuid role_id FK
        text permission_key FK
    }
    MEMBERSHIPS {
        uuid user_id FK
        uuid kindergarten_id FK
    }
    MEMBERSHIP_ROLES {
        uuid user_id FK
        uuid kindergarten_id FK
        uuid role_id FK
    }
    GROUPS {
        uuid id PK
        uuid kindergarten_id FK
        text name
        int capacity
    }
    CHILDREN {
        uuid id PK
        uuid kindergarten_id FK
        uuid group_id FK
        text name
        date birth_date
        text pinfl_ciphertext "encrypted"
        text pinfl_last4 "masked display"
        boolean active
    }
    PARENT_LINKS {
        uuid parent_id FK
        uuid child_id FK
    }
    STAFF_GROUPS {
        uuid user_id FK
        uuid group_id FK
    }
    ATTENDANCE {
        uuid id PK
        uuid child_id FK
        date day
        timestamptz check_in
        timestamptz check_out
        text absence "excused|unexcused"
    }
    INVOICES {
        uuid id PK
        uuid child_id FK
        text month "YYYY-MM"
        bigint amount "tiyin"
        date due_date
    }
    PAYMENTS {
        uuid id PK
        uuid invoice_id FK
        bigint amount "tiyin"
        text reference UK
        uuid recorded_by FK
    }
    AUDIT {
        uuid id PK
        uuid actor_id FK
        uuid kindergarten_id FK
        text action
        text record_id
    }
```

## Normalisation notes (for report §4)

- **3NF throughout:** no repeating groups; every non-key attribute depends on
  the whole key. Many-to-many relationships are resolved with junction tables
  (`role_permissions`, `memberships`, `membership_roles`, `parent_links`,
  `staff_groups`).
- **Composite FK `children(group_id, kindergarten_id) → groups(id, kindergarten_id)`**
  guarantees a child's group always belongs to the child's kindergarten —
  a cross-tenant integrity guarantee enforced by the database.
- **Money as `BIGINT` tiyin** avoids floating-point error (justify in §6 vs NUMERIC).
- **Protected PINFL**: ciphertext + digest (lookup) + last4 (masked display);
  plaintext never stored. Supports the data-protection discussion in §3/§5.
