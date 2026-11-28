-- Exam paper: persist the sampled questions and the shuffled option order per attempt.
-- Also link exam questions back to the lesson that teaches the topic.

ALTER TABLE questions ADD COLUMN source_lesson_id UUID REFERENCES lessons (id) ON DELETE SET NULL;

CREATE INDEX idx_questions_source_lesson ON questions (source_lesson_id);

CREATE TABLE exam_attempt_questions (
    id                UUID PRIMARY KEY,
    attempt_id        UUID NOT NULL REFERENCES exam_attempts (id) ON DELETE CASCADE,
    question_id       UUID NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    position          INT NOT NULL,
    option_order_text VARCHAR NOT NULL,
    CONSTRAINT uq_attempt_question UNIQUE (attempt_id, question_id)
);

CREATE INDEX idx_attempt_questions_attempt ON exam_attempt_questions (attempt_id);
