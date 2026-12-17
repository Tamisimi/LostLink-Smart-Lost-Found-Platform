-- Add read_at tracking to messages for read/unread status
ALTER TABLE messages
    ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_messages_unread
    ON messages(conversation_id, sender_id)
    WHERE read_at IS NULL;
