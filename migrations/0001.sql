CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE documents(id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES users(id),title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 120),content TEXT NOT NULL CHECK(json_valid(content)),revision INTEGER NOT NULL DEFAULT 1,created_at TEXT DEFAULT CURRENT_TIMESTAMP,updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE shares(document_id TEXT REFERENCES documents(id) ON DELETE CASCADE NOT NULL,user_id TEXT REFERENCES users(id) NOT NULL,permission TEXT NOT NULL DEFAULT 'editor' CHECK(permission='editor'),created_at TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(document_id,user_id));
CREATE INDEX owned ON documents(owner_id);
CREATE INDEX received ON shares(user_id,document_id);
