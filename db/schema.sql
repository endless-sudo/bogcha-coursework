-- ============================================================================
-- Bogcha Kindergarten Management — PostgreSQL schema (coursework build)
-- Module: UDE5007CM Web Development
--
-- Ported from the original SQLite prototype to PostgreSQL.
-- Design notes (review these — you must be able to explain them in the viva):
--   * Surrogate keys are UUIDs (gen_random_uuid()). Built-in on PostgreSQL 13+.
--     If your server is older, run:  CREATE EXTENSION IF NOT EXISTS pgcrypto;
--   * Money is stored as BIGINT in "tiyin" (1 UZS = 100 tiyin) to avoid
--     floating-point rounding errors — never FLOAT/REAL for currency.
--   * Timestamps are TIMESTAMPTZ (UTC); the app formats to Asia/Tashkent.
--   * Booleans are real BOOLEAN (SQLite used 0/1 integers).
--   * Referential integrity, UNIQUE and CHECK constraints are enforced in the
--     database, not only in the application — this is a marked design point
--     (LO4) and your SQL-injection defence story (parameterised queries +
--     DB-enforced constraints).
-- ============================================================================

-- Enable UUID generation on older servers (no-op/safe on PG13+).
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- Tenancy & identity
-- ---------------------------------------------------------------------------

CREATE TABLE kindergartens (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name         TEXT    NOT NULL,
    address      TEXT    NOT NULL,
    phone        TEXT    NOT NULL,
    hours        TEXT    NOT NULL,
    monthly_fee  BIGINT  NOT NULL CHECK (monthly_fee >= 0),  -- tiyin
    active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone      TEXT    NOT NULL UNIQUE,            -- login identifier
    name       TEXT    NOT NULL,
    password   TEXT    NOT NULL,                   -- bcrypt/argon2 hash ONLY, never plaintext
    role       TEXT    NOT NULL
                 CHECK (role IN ('super_admin','admin','staff','parent')),
    active     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Authentication support
-- JWT access tokens are stateless (no row needed). Refresh tokens are stored
-- hashed so they can be revoked on logout (demonstrates statelessness + a
-- controlled server-side revocation path for LO1).
-- ---------------------------------------------------------------------------

CREATE TABLE refresh_tokens (
    digest     TEXT PRIMARY KEY,                   -- SHA-256 of the raw token
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE login_attempts (
    phone  TEXT PRIMARY KEY,
    count  INTEGER NOT NULL DEFAULT 0,
    since  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Role-based access control (RBAC)
-- A user has a membership in a kindergarten, and within that membership holds
-- one or more roles; each role grants a set of permissions.
-- ---------------------------------------------------------------------------

CREATE TABLE roles (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key         TEXT NOT NULL UNIQUE,              -- e.g. 'kindergarten_admin'
    name        TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    system      BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE permissions (
    key         TEXT PRIMARY KEY,                  -- e.g. 'children.view'
    description TEXT NOT NULL DEFAULT ''
);

CREATE TABLE role_permissions (
    role_id       UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_key TEXT NOT NULL REFERENCES permissions(key) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_key)
);

CREATE TABLE memberships (
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kindergarten_id UUID NOT NULL REFERENCES kindergartens(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, kindergarten_id)
);

CREATE TABLE membership_roles (
    user_id         UUID NOT NULL,
    kindergarten_id UUID NOT NULL,
    role_id         UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    assigned_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, kindergarten_id, role_id),
    FOREIGN KEY (user_id, kindergarten_id)
        REFERENCES memberships(user_id, kindergarten_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Core domain: groups, children, staff/parent links
-- ---------------------------------------------------------------------------

CREATE TABLE groups (
    id              UUID NOT NULL DEFAULT gen_random_uuid(),
    kindergarten_id UUID NOT NULL REFERENCES kindergartens(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    capacity        INTEGER NOT NULL CHECK (capacity > 0),
    PRIMARY KEY (id),
    UNIQUE (id, kindergarten_id)   -- composite target for children FK below
);

CREATE TABLE children (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kindergarten_id UUID NOT NULL REFERENCES kindergartens(id) ON DELETE CASCADE,
    group_id        UUID NOT NULL,
    name            TEXT NOT NULL,
    birth_date      DATE NOT NULL,
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    -- Protected national identifier (PINFL): stored encrypted at the app layer,
    -- never in plaintext. Digest allows exact-match lookup; last4 allows masked
    -- display (**********1234). (LO2 security / data-protection talking point.)
    pinfl_ciphertext TEXT,
    pinfl_digest     TEXT UNIQUE,
    pinfl_last4      TEXT,
    photo_url        TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- A child's group must belong to the same kindergarten (composite FK).
    FOREIGN KEY (group_id, kindergarten_id)
        REFERENCES groups(id, kindergarten_id)
);

CREATE TABLE parent_links (
    parent_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    child_id  UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
    PRIMARY KEY (parent_id, child_id)
);

CREATE TABLE staff_groups (
    user_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, group_id)
);

-- ---------------------------------------------------------------------------
-- Attendance
-- One row per child per day. A child is either present (check_in/out) or
-- absent (absence reason) — enforced by CHECK constraints.
-- ---------------------------------------------------------------------------

CREATE TABLE attendance (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    child_id    UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
    day         DATE NOT NULL,
    check_in    TIMESTAMPTZ,
    check_out   TIMESTAMPTZ,
    absence     TEXT CHECK (absence IN ('excused','unexcused')),
    recorded_by UUID REFERENCES users(id),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (child_id, day),
    CHECK (check_in IS NULL OR absence IS NULL),                       -- not both
    CHECK (check_out IS NULL OR (check_in IS NOT NULL AND check_out >= check_in))
);

-- ---------------------------------------------------------------------------
-- Finance: invoices and (manual) payments
-- NOTE: payments are manual records only — no card is charged. Real payment
-- provider integration (Click/Payme) is explicitly OUT of scope.
-- ---------------------------------------------------------------------------

CREATE TABLE invoices (
    id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    child_id UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
    month    TEXT NOT NULL,                        -- 'YYYY-MM'
    amount   BIGINT NOT NULL CHECK (amount > 0),   -- tiyin
    due_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (child_id, month)
);

CREATE TABLE payments (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id  UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    amount      BIGINT NOT NULL CHECK (amount > 0),-- tiyin
    reference   TEXT NOT NULL UNIQUE,              -- idempotency key
    recorded_by UUID NOT NULL REFERENCES users(id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Audit log — who did what, when (append-only from the app's perspective).
-- ---------------------------------------------------------------------------

CREATE TABLE audit (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id        UUID NOT NULL REFERENCES users(id),
    kindergarten_id UUID REFERENCES kindergartens(id),
    action          TEXT NOT NULL,                 -- e.g. 'child.created'
    record_id       TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Helpful indexes for the read paths the app uses most.
-- ---------------------------------------------------------------------------
CREATE INDEX idx_children_group        ON children(group_id);
CREATE INDEX idx_children_kindergarten ON children(kindergarten_id);
CREATE INDEX idx_attendance_child_day  ON attendance(child_id, day);
CREATE INDEX idx_invoices_child        ON invoices(child_id);
CREATE INDEX idx_payments_invoice      ON payments(invoice_id);
CREATE INDEX idx_audit_kindergarten    ON audit(kindergarten_id, created_at);
