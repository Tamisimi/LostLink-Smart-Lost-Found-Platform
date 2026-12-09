-- LostLink Initial Database Schema (PostgreSQL + PostGIS + pgvector)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "vector";

-- 1. Users & Auth
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(150) NOT NULL,
    avatar_url      VARCHAR(500),
    phone           VARCHAR(30),
    role            VARCHAR(30) NOT NULL DEFAULT 'USER',
    status          VARCHAR(30) NOT NULL DEFAULT 'PENDING_VERIFICATION',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_users_role CHECK (role IN ('USER', 'ADMIN')),
    CONSTRAINT chk_users_status CHECK (status IN ('PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'DELETED'))
);

CREATE TABLE refresh_tokens (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash      VARCHAR(255) NOT NULL UNIQUE,
    expires_at      TIMESTAMPTZ NOT NULL,
    revoked_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);

-- 2. Categories & Locations
CREATE TABLE categories (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(100) NOT NULL UNIQUE,
    slug            VARCHAR(100) NOT NULL UNIQUE,
    description     VARCHAR(255),
    parent_id       UUID REFERENCES categories(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE locations (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    country_code    VARCHAR(10) NOT NULL DEFAULT 'VN',
    province        VARCHAR(100) NOT NULL,
    district        VARCHAR(100),
    address_label   VARCHAR(255),
    coordinates     GEOGRAPHY(Point, 4326),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_locations_province_district ON locations(province, district);
CREATE INDEX idx_locations_coordinates ON locations USING GIST(coordinates);

-- 3. Reports & Images (includes text_embedding 384d for multilingual-e5-small)
CREATE TABLE reports (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id     UUID NOT NULL REFERENCES categories(id),
    location_id     UUID REFERENCES locations(id),
    report_type     VARCHAR(20) NOT NULL,
    title           VARCHAR(200) NOT NULL,
    description     TEXT NOT NULL,
    color           VARCHAR(50),
    event_time      TIMESTAMPTZ NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    text_embedding  VECTOR(384),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    published_at    TIMESTAMPTZ,
    expires_at      TIMESTAMPTZ,
    resolved_at     TIMESTAMPTZ,
    deleted_at      TIMESTAMPTZ,
    CONSTRAINT chk_reports_type CHECK (report_type IN ('LOST', 'FOUND')),
    CONSTRAINT chk_reports_status CHECK (status IN ('DRAFT', 'OPEN', 'HIDDEN', 'RESOLVED', 'CLOSED', 'EXPIRED', 'DELETED'))
);

CREATE INDEX idx_reports_type_status ON reports(report_type, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_reports_category ON reports(category_id);
CREATE INDEX idx_reports_user ON reports(user_id);
CREATE INDEX idx_reports_created ON reports(created_at DESC);
CREATE INDEX idx_reports_text_embedding ON reports USING hnsw (text_embedding vector_cosine_ops);

CREATE TABLE report_images (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_id       UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    image_url       VARCHAR(500) NOT NULL,
    public_id       VARCHAR(255),
    embedding       VECTOR(512),
    display_order   INT NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_report_images_report ON report_images(report_id);
CREATE INDEX idx_report_images_embedding ON report_images USING hnsw (embedding vector_cosine_ops);

-- 4. Hybrid Matching
CREATE TABLE matches (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lost_report_id      UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    found_report_id     UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    score               DECIMAL(5, 2) NOT NULL,
    score_details       JSONB NOT NULL DEFAULT '{}'::jsonb,
    status              VARCHAR(30) NOT NULL DEFAULT 'SUGGESTED',
    algorithm_version   VARCHAR(30) NOT NULL DEFAULT 'v1.0',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_matches_pair UNIQUE (lost_report_id, found_report_id),
    CONSTRAINT chk_matches_status CHECK (status IN ('SUGGESTED', 'DISMISSED', 'CLAIMED'))
);

CREATE INDEX idx_matches_lost ON matches(lost_report_id, score DESC);
CREATE INDEX idx_matches_found ON matches(found_report_id, score DESC);

CREATE TABLE match_feedback (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    match_id        UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    feedback        VARCHAR(20) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_match_feedback_user UNIQUE (match_id, user_id),
    CONSTRAINT chk_match_feedback CHECK (feedback IN ('HELPFUL', 'NOT_RELEVANT'))
);

-- 5. Claims & Conversations
CREATE TABLE claims (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_id           UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    claimant_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status              VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    verification_answer TEXT NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_claims_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED'))
);

-- Prevent duplicate active claims from the same user on the same report
CREATE UNIQUE INDEX uq_active_claim_per_user_report
    ON claims(report_id, claimant_id)
    WHERE status IN ('PENDING', 'APPROVED');

CREATE INDEX idx_claims_report ON claims(report_id);
CREATE INDEX idx_claims_claimant ON claims(claimant_id);

CREATE TABLE conversations (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    claim_id        UUID NOT NULL UNIQUE REFERENCES claims(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE conversation_members (
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE messages (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content         TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at DESC);

-- 6. Notifications, Moderation, Audit & Transactional Outbox
CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type            VARCHAR(50) NOT NULL,
    data            JSONB NOT NULL DEFAULT '{}'::jsonb,
    read_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_unread ON notifications(user_id, created_at DESC) WHERE read_at IS NULL;

CREATE TABLE moderation_reports (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reporter_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_report_id    UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    reason              VARCHAR(255) NOT NULL,
    details             TEXT,
    status              VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at         TIMESTAMPTZ,
    CONSTRAINT chk_moderation_status CHECK (status IN ('PENDING', 'REVIEWED', 'DISMISSED'))
);

CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    action          VARCHAR(100) NOT NULL,
    target_type     VARCHAR(50) NOT NULL,
    target_id       UUID,
    metadata        JSONB DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

CREATE TABLE outbox_events (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    aggregate_type  VARCHAR(50) NOT NULL,
    aggregate_id    UUID NOT NULL,
    event_type      VARCHAR(50) NOT NULL,
    payload         JSONB NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    retry_count     INT NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    published_at    TIMESTAMPTZ,
    CONSTRAINT chk_outbox_status CHECK (status IN ('PENDING', 'PROCESSED', 'FAILED'))
);

CREATE INDEX idx_outbox_pending ON outbox_events(status, created_at) WHERE status = 'PENDING';

-- Seed default categories (TDD Section 8.3)
INSERT INTO categories (name, slug, description) VALUES
    ('Electronics', 'electronics', 'Phones, laptops, earbuds, cameras, chargers'),
    ('Documents', 'documents', 'ID cards, passports, driver licenses, certificates'),
    ('Bags & Wallets', 'bags-wallets', 'Backpacks, handbags, wallets, purses'),
    ('Clothing', 'clothing', 'Jackets, hats, shoes, scarves'),
    ('Accessories', 'accessories', 'Keys, glasses, watches, jewelry'),
    ('Pets', 'pets', 'Dogs, cats, and other lost pets'),
    ('Others', 'others', 'Miscellaneous personal belongings');
