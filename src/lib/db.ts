import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { randomUUID, createHash } from 'crypto';
import type { Conversation, Message } from '@/types/chat';

// Database file path
const DB_PATH = path.join(process.cwd(), 'khan-ai.db');

let _db: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (!_db) {
    _db = new DatabaseSync(DB_PATH);
    initializeSchema(_db);
  }
  return _db;
}

function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  // Check existing columns for conversations if table exists
  type PragmaRow = { name: string };
  const pragmaConv = db.prepare("PRAGMA table_info(conversations)");
  const convColumns = pragmaConv.all() as PragmaRow[];
  const convExists = convColumns.length > 0;
  const convHasUser = convColumns.some((c) => c.name === 'user_id');

  if (!convExists) {
    db.exec(`
      CREATE TABLE conversations (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        title TEXT NOT NULL DEFAULT 'New Chat',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );
    `);
  } else if (!convHasUser) {
    db.exec(`
      CREATE TABLE conversations_new (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        title TEXT NOT NULL DEFAULT 'New Chat',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );
      INSERT INTO conversations_new (id, title, created_at, updated_at)
        SELECT id, title, created_at, updated_at FROM conversations;
      DROP TABLE conversations;
      ALTER TABLE conversations_new RENAME TO conversations;
    `);
  }

  // Check existing columns for messages if table exists
  const pragmaMsg = db.prepare("PRAGMA table_info(messages)");
  const msgColumns = pragmaMsg.all() as PragmaRow[];
  const msgExists = msgColumns.length > 0;
  const msgHasUser = msgColumns.some((c) => c.name === 'user_id');

  if (!msgExists) {
    db.exec(`
      CREATE TABLE messages (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL,
        user_id TEXT,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        provider TEXT,
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );
    `);
  } else if (!msgHasUser) {
    db.exec(`
      CREATE TABLE messages_new (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL,
        user_id TEXT,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        provider TEXT,
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );
      INSERT INTO messages_new (id, conversation_id, role, content, created_at, provider)
        SELECT id, conversation_id, role, content, created_at, provider FROM messages;
      DROP TABLE messages;
      ALTER TABLE messages_new RENAME TO messages;
    `);
  }

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
    CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations(updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
    CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id);
  `);

  // Seed default admin user
  const adminCheck = db.prepare('SELECT COUNT(*) as cnt FROM users WHERE username = ?');
  const adminRow = adminCheck.get('admin') as { cnt: number };
  if (adminRow.cnt === 0) {
    const passwordHash = createHash('sha256').update('admin').digest('hex');
    const userId = randomUUID();
    const now = Date.now();
    const insertUser = db.prepare(
      'INSERT INTO users (id, username, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
    );
    insertUser.run(userId, 'admin', passwordHash, now, now);
  }
}

export function getConversations(userId?: string): Conversation[] {
  const db = getDb();
  if (userId) {
    const stmt = db.prepare(
      'SELECT id, title, created_at, updated_at FROM conversations WHERE user_id = ? ORDER BY updated_at DESC'
    );
    return stmt.all(userId) as Conversation[];
  }
  const stmt = db.prepare(
    'SELECT id, title, created_at, updated_at FROM conversations ORDER BY updated_at DESC'
  );
  return stmt.all() as Conversation[];
}

export function getConversation(id: string, userId?: string): Conversation | null {
  const db = getDb();
  if (userId) {
    const stmt = db.prepare(
      'SELECT id, title, created_at, updated_at FROM conversations WHERE id = ? AND (user_id = ? OR user_id IS NULL)'
    );
    return (stmt.get(id, userId) as Conversation) ?? null;
  }
  const stmt = db.prepare(
    'SELECT id, title, created_at, updated_at FROM conversations WHERE id = ?'
  );
  return (stmt.get(id) as Conversation) ?? null;
}

export function getMessages(conversationId: string): Message[] {
  const db = getDb();
  const stmt = db.prepare(
    'SELECT id, conversation_id, role, content, created_at, provider FROM messages WHERE conversation_id = ? ORDER BY created_at ASC'
  );
  return stmt.all(conversationId) as Message[];
}

export function createConversation(title: string = 'New Chat', userId?: string): Conversation {
  const db = getDb();
  const id = randomUUID();
  const now = Date.now();
  const stmt = db.prepare(
    'INSERT INTO conversations (id, user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
  );
  stmt.run(id, userId ?? null, title, now, now);
  return { id, title, created_at: now, updated_at: now };
}

export function updateConversationTitle(id: string, title: string): void {
  const db = getDb();
  const stmt = db.prepare(
    'UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?'
  );
  stmt.run(title, Date.now(), id);
}

export function touchConversation(id: string): void {
  const db = getDb();
  const stmt = db.prepare(
    'UPDATE conversations SET updated_at = ? WHERE id = ?'
  );
  stmt.run(Date.now(), id);
}

export function deleteConversation(id: string, userId?: string): boolean {
  const db = getDb();
  if (userId) {
    const checkStmt = db.prepare('SELECT user_id FROM conversations WHERE id = ?');
    const row = checkStmt.get(id) as { user_id: string | null } | undefined;
    if (!row || (row.user_id !== null && row.user_id !== userId)) {
      return false;
    }
  }
  const stmt = db.prepare('DELETE FROM conversations WHERE id = ?');
  stmt.run(id);
  return true;
}

export function saveMessage(
  conversationId: string,
  role: string,
  content: string,
  provider?: string,
  userId?: string
): Message {
  const db = getDb();
  const id = randomUUID();
  const now = Date.now();
  const stmt = db.prepare(
    'INSERT INTO messages (id, conversation_id, user_id, role, content, created_at, provider) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  stmt.run(id, conversationId, userId ?? null, role, content, now, provider ?? null);
  touchConversation(conversationId);
  return {
    id,
    conversation_id: conversationId,
    role: role as Message['role'],
    content,
    created_at: now,
    provider: provider as Message['provider'],
  };
}

// User functions
export function createUser(username: string, password: string): { id: string; username: string } | null {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) return null;

  const id = randomUUID();
  const now = Date.now();
  const passwordHash = hashPassword(password);
  const stmt = db.prepare(
    'INSERT INTO users (id, username, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
  );
  stmt.run(id, username.trim(), passwordHash, now, now);
  return { id, username: username.trim() };
}

export function generateTitle(firstMessage: string): string {
  const clean = firstMessage.trim().replace(/\s+/g, ' ');
  if (clean.length <= 50) return clean;
  return clean.substring(0, 47) + '...';
}

// App Settings (for model selection)
export function getSetting(key: string): string | null {
  const db = getDb();
  const stmt = db.prepare('SELECT value FROM app_settings WHERE key = ?');
  const row = stmt.get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  const db = getDb();
  const stmt = db.prepare(
    'INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
  );
  stmt.run(key, value, Date.now());
}

// Auth functions
export function getUserByUsername(username: string) {
  const db = getDb();
  const stmt = db.prepare('SELECT id, username, password_hash FROM users WHERE username = ?');
  return stmt.get(username) as { id: string; username: string; password_hash: string } | undefined;
}

export function createSession(userId: string): string {
  const db = getDb();
  const token = randomUUID();
  const now = Date.now();
  const expiresAt = now + 30 * 24 * 60 * 60 * 1000; // 30 days
  const stmt = db.prepare(
    'INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  );
  stmt.run(token, userId, now, expiresAt);
  return token;
}

export function validateSession(token: string) {
  const db = getDb();
  const stmt = db.prepare(
    'SELECT s.token, u.id, u.username FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.token = ? AND s.expires_at > ?'
  );
  const row = stmt.get(token, Date.now()) as { token: string; id: string; username: string } | undefined;
  return row ?? null;
}

export function deleteSession(token: string): void {
  const db = getDb();
  const stmt = db.prepare('DELETE FROM sessions WHERE token = ?');
  stmt.run(token);
}

export function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex');
}
