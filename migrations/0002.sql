ALTER TABLE documents ADD COLUMN public_access TEXT NOT NULL DEFAULT 'private'
  CHECK(public_access IN ('private','viewer','editor'));

-- Preserve existing grants while widening the original editor-only constraint.
CREATE TABLE document_grants(
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id),
  permission TEXT NOT NULL CHECK(permission IN ('viewer','editor')) DEFAULT 'editor',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(document_id,user_id)
);
INSERT INTO document_grants SELECT document_id,user_id,permission,created_at FROM shares;
DROP TABLE shares;
ALTER TABLE document_grants RENAME TO shares;
CREATE INDEX received ON shares(user_id,document_id);
