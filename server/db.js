const { createClient } = require('@libsql/client');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const dbUrl = process.env.DATABASE_URL || `file:${path.join(__dirname, 'tunza.db')}`;
const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

const db = createClient({
  url: dbUrl,
  authToken: authToken,
});

async function initDb() {
  // Accounts table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      household_name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Profiles table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      name TEXT NOT NULL,
      avatar TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('adult', 'child')),
      age_band TEXT,
      pin_hash TEXT,
      personal_playlist_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )
  `);

  // Pools table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS pools (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      is_shared BOOLEAN DEFAULT 0,
      is_personal BOOLEAN DEFAULT 0,
      owner_profile_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )
  `);

  // Profile-Pool assignment table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS profile_pools (
      profile_id TEXT NOT NULL,
      pool_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (profile_id, pool_id),
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (pool_id) REFERENCES pools(id) ON DELETE CASCADE
    )
  `);

  // Videos table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      source_url TEXT NOT NULL,
      platform TEXT NOT NULL CHECK (platform IN ('youtube', 'vimeo', 'tiktok', 'generic')),
      platform_video_id TEXT NOT NULL,
      title TEXT NOT NULL,
      thumbnail TEXT NOT NULL,
      duration TEXT,
      author TEXT,
      category_tags TEXT DEFAULT '[]',
      age_band_min TEXT,
      age_band_max TEXT,
      added_by_profile_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )
  `);

  // Video-Pool many-to-many relationship
  await db.execute(`
    CREATE TABLE IF NOT EXISTS video_pools (
      video_id TEXT NOT NULL,
      pool_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (video_id, pool_id),
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
      FOREIGN KEY (pool_id) REFERENCES pools(id) ON DELETE CASCADE
    )
  `);

  // API Tokens for browser extensions and mobile shortcuts
  await db.execute(`
    CREATE TABLE IF NOT EXISTS api_tokens (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      profile_id TEXT NOT NULL,
      token TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      last_used_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    )
  `);

  console.log('✅ Tunza database initialized successfully.');
}

module.exports = { db, initDb };
