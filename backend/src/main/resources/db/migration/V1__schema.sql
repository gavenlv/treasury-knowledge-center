-- Treasury Knowledge Center - baseline schema
-- Portable across PostgreSQL 15+ and H2 (PostgreSQL compatibility mode).

CREATE TABLE users (
    id            UUID PRIMARY KEY,
    email         VARCHAR(160) NOT NULL UNIQUE,
    display_name  VARCHAR(120) NOT NULL,
    password_hash VARCHAR(120) NOT NULL,
    department    VARCHAR(80)  NOT NULL,
    team          VARCHAR(80),
    job_title     VARCHAR(120),
    role          VARCHAR(20)  NOT NULL,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE tracks (
    id          UUID PRIMARY KEY,
    code        VARCHAR(40) NOT NULL UNIQUE,
    name        VARCHAR(80) NOT NULL,
    tagline     VARCHAR(160),
    description VARCHAR,
    accent      VARCHAR(20),
    icon        VARCHAR(40),
    sort_order  INT NOT NULL,
    status      VARCHAR(20) NOT NULL
);

CREATE TABLE modules (
    id                UUID PRIMARY KEY,
    track_id          UUID NOT NULL REFERENCES tracks (id) ON DELETE CASCADE,
    code              VARCHAR(60) NOT NULL UNIQUE,
    title             VARCHAR(120) NOT NULL,
    summary           VARCHAR,
    description       VARCHAR,
    level             VARCHAR(20) NOT NULL,
    estimated_minutes INT NOT NULL,
    sort_order        INT NOT NULL,
    status            VARCHAR(20) NOT NULL,
    outcomes_text     VARCHAR,
    videos_text       VARCHAR,
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_modules_track ON modules (track_id);

CREATE TABLE lessons (
    id                UUID PRIMARY KEY,
    module_id         UUID NOT NULL REFERENCES modules (id) ON DELETE CASCADE,
    title             VARCHAR(160) NOT NULL,
    subtitle          VARCHAR(240),
    content_md        VARCHAR NOT NULL,
    video_title       VARCHAR(200),
    video_url         VARCHAR(400),
    video_speaker     VARCHAR(120),
    video_summary     VARCHAR,
    key_takeaways_text VARCHAR,
    estimated_minutes INT NOT NULL,
    sort_order        INT NOT NULL
);

CREATE INDEX idx_lessons_module ON lessons (module_id);

CREATE TABLE certifications (
    id                UUID PRIMARY KEY,
    code              VARCHAR(60) NOT NULL,
    version           VARCHAR(20) NOT NULL,
    title             VARCHAR(160) NOT NULL,
    description       VARCHAR,
    module_id         UUID NOT NULL REFERENCES modules (id) ON DELETE CASCADE,
    pass_score        INT NOT NULL,
    question_count    INT NOT NULL,
    duration_minutes  INT NOT NULL,
    valid_months      INT NOT NULL,
    lifecycle_status  VARCHAR(20) NOT NULL,
    effective_from    DATE NOT NULL,
    retired_at        DATE,
    sort_order        INT NOT NULL,
    CONSTRAINT uq_certification_code_version UNIQUE (code, version)
);

CREATE INDEX idx_certifications_module ON certifications (module_id);

CREATE TABLE questions (
    id               UUID PRIMARY KEY,
    scope            VARCHAR(20) NOT NULL,
    lesson_id        UUID REFERENCES lessons (id) ON DELETE CASCADE,
    certification_id UUID REFERENCES certifications (id) ON DELETE CASCADE,
    prompt           VARCHAR NOT NULL,
    options_text     VARCHAR NOT NULL,
    correct_text     VARCHAR NOT NULL,
    explanation      VARCHAR,
    difficulty       VARCHAR(20) NOT NULL,
    sort_order       INT NOT NULL
);

CREATE INDEX idx_questions_lesson ON questions (lesson_id);
CREATE INDEX idx_questions_certification ON questions (certification_id);

CREATE TABLE lesson_progress (
    id             UUID PRIMARY KEY,
    user_id        UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    lesson_id      UUID NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
    status         VARCHAR(20) NOT NULL,
    practice_score INT NOT NULL,
    practice_total INT NOT NULL,
    completed_at   TIMESTAMP WITH TIME ZONE,
    updated_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_progress_user_lesson UNIQUE (user_id, lesson_id)
);

CREATE INDEX idx_progress_user ON lesson_progress (user_id);

CREATE TABLE exam_attempts (
    id                    UUID PRIMARY KEY,
    user_id               UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    certification_id      UUID NOT NULL REFERENCES certifications (id) ON DELETE CASCADE,
    certification_code    VARCHAR(60) NOT NULL,
    certification_version VARCHAR(20) NOT NULL,
    status                VARCHAR(20) NOT NULL,
    question_count        INT NOT NULL,
    started_at            TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at            TIMESTAMP WITH TIME ZONE NOT NULL,
    submitted_at          TIMESTAMP WITH TIME ZONE,
    score                 INT,
    passed                BOOLEAN
);

CREATE INDEX idx_attempts_user ON exam_attempts (user_id);
CREATE INDEX idx_attempts_certification ON exam_attempts (certification_id);

CREATE TABLE exam_answers (
    id           UUID PRIMARY KEY,
    attempt_id   UUID NOT NULL REFERENCES exam_attempts (id) ON DELETE CASCADE,
    question_id  UUID NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    selected_text VARCHAR NOT NULL,
    correct      BOOLEAN NOT NULL,
    CONSTRAINT uq_answer_attempt_question UNIQUE (attempt_id, question_id)
);

CREATE INDEX idx_answers_attempt ON exam_answers (attempt_id);

CREATE TABLE badges (
    id                    UUID PRIMARY KEY,
    user_id               UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    certification_id      UUID NOT NULL REFERENCES certifications (id) ON DELETE CASCADE,
    certification_code    VARCHAR(60) NOT NULL,
    certification_title   VARCHAR(160) NOT NULL,
    certification_version VARCHAR(20) NOT NULL,
    module_title          VARCHAR(120),
    track_code            VARCHAR(40),
    score                 INT NOT NULL,
    issued_at             TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at            TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_badge_user_certification UNIQUE (user_id, certification_id)
);

CREATE INDEX idx_badges_user ON badges (user_id);
CREATE INDEX idx_badges_expiry ON badges (expires_at);
