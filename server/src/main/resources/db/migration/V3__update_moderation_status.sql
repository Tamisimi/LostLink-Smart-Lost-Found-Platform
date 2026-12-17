-- Expand moderation_reports status constraint to support PENDING, REVIEWED, RESOLVED, REJECTED
ALTER TABLE moderation_reports
    DROP CONSTRAINT IF EXISTS chk_moderation_status;

ALTER TABLE moderation_reports
    ADD CONSTRAINT chk_moderation_status
        CHECK (status IN ('PENDING', 'REVIEWED', 'RESOLVED', 'REJECTED', 'DISMISSED'));

CREATE UNIQUE INDEX IF NOT EXISTS uq_moderation_pending_per_user_report
    ON moderation_reports(reporter_id, target_report_id)
    WHERE status = 'PENDING';
