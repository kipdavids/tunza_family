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
      household_code TEXT,
      billing_phone TEXT,
      billing_email TEXT,
      kra_pin TEXT,
      organization_name TEXT,
      status TEXT DEFAULT 'active',
      theme_preference TEXT DEFAULT 'savannah',
      brand_emoji TEXT DEFAULT '🛡️',
      brand_logo TEXT,
      kid_lock_seconds INTEGER DEFAULT 3,
      deleted_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Ensure default accounts exist so foreign keys always succeed
  await db.execute(`
    INSERT OR IGNORE INTO accounts (id, name, household_name)
    VALUES 
      ('acc_household_1', 'Tunza Household', 'My Family Sanctuary'),
      ('acc_default', 'Tunza Household', 'My Family Sanctuary')
  `);

  // Users table for parent logins
  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      password_hash TEXT,
      provider TEXT DEFAULT 'local',
      plan_id TEXT DEFAULT 'free',
      is_admin BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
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
      role TEXT DEFAULT 'child',
      status TEXT DEFAULT 'active',
      age_band TEXT,
      pin_hash TEXT,
      personal_playlist_id TEXT,
      preferences TEXT DEFAULT '{}',
      notes TEXT DEFAULT '',
      pin_rev TEXT DEFAULT '',
      username TEXT,
      password_hash TEXT,
      password_rev TEXT DEFAULT '',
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
      platform TEXT NOT NULL CHECK (platform IN ('youtube', 'vimeo', 'tiktok', 'facebook', 'generic')),
      platform_video_id TEXT NOT NULL,
      title TEXT NOT NULL,
      thumbnail TEXT NOT NULL,
      duration TEXT,
      author TEXT,
      category_tags TEXT DEFAULT '[]',
      age_band_min TEXT,
      age_band_max TEXT,
      target_profile_id TEXT,
      target_audience TEXT DEFAULT 'all',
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

  // Categories table for custom tags and curation taxonomy
  await db.execute(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      icon TEXT DEFAULT '🏷️',
      description TEXT,
      age_band TEXT DEFAULT 'all',
      is_system BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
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

  // System Feature Definitions (allows backend to define and control all features dynamically)
  await db.execute(`
    CREATE TABLE IF NOT EXISTS feature_definitions (
      key TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      category TEXT DEFAULT 'general',
      value_type TEXT NOT NULL DEFAULT 'boolean',
      default_value TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Subscription Plans table (controls pricing in KES, limited offers, and feature entitlements)
  await db.execute(`
    CREATE TABLE IF NOT EXISTS plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      price_kes INTEGER NOT NULL,
      original_price_kes INTEGER,
      billing_cycle TEXT NOT NULL,
      discount_label TEXT,
      is_limited_offer BOOLEAN DEFAULT 0,
      features TEXT DEFAULT '{}',
      is_active BOOLEAN DEFAULT 1,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // M-Pesa Transactions Table for Daraja STK Push tracking
  await db.execute(`
    CREATE TABLE IF NOT EXISTS mpesa_transactions (
      checkout_request_id TEXT PRIMARY KEY,
      merchant_request_id TEXT,
      account_id TEXT,
      phone_number TEXT NOT NULL,
      amount_kes INTEGER NOT NULL,
      plan_id TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      mpesa_receipt_number TEXT,
      result_code INTEGER,
      result_desc TEXT,
      raw_callback TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Shared Links Table (real link sharing engine with expiration ladder)
  await db.execute(`
    CREATE TABLE IF NOT EXISTS shared_links (
      id TEXT PRIMARY KEY,
      token TEXT UNIQUE NOT NULL,
      video_url TEXT NOT NULL,
      platform TEXT NOT NULL,
      platform_video_id TEXT NOT NULL,
      title TEXT NOT NULL,
      thumbnail TEXT,
      author TEXT,
      created_by_name TEXT DEFAULT 'A Tunza Parent',
      expires_at DATETIME,
      duration_type TEXT DEFAULT 'guest_1h',
      view_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Subscriptions Table (manages trials, active paid plans, grace periods, and cancellations)
  await db.execute(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      account_id TEXT PRIMARY KEY,
      plan_id TEXT NOT NULL DEFAULT 'free',
      status TEXT NOT NULL DEFAULT 'free',
      trial_started_at DATETIME,
      trial_ends_at DATETIME,
      current_period_started_at DATETIME,
      current_period_ends_at DATETIME,
      grace_period_ends_at DATETIME,
      cancelled_at DATETIME,
      cancel_reason TEXT,
      cancel_feedback TEXT,
      auto_renew BOOLEAN DEFAULT 1,
      mpesa_receipt TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Invoices & Receipts Table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      invoice_number TEXT UNIQUE NOT NULL,
      mpesa_receipt TEXT,
      amount_kes INTEGER NOT NULL,
      plan_id TEXT NOT NULL,
      period_start DATETIME,
      period_end DATETIME,
      status TEXT DEFAULT 'paid',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )
  `);

  // Admin Audit Logs Table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id TEXT PRIMARY KEY,
      admin_user_id TEXT,
      target_account_id TEXT,
      action TEXT NOT NULL,
      details TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at DATETIME NOT NULL,
      used_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )
  `);

  // Run dynamic column migrations for existing SQLite databases
  const migrationQueries = [
    `ALTER TABLE accounts ADD COLUMN billing_phone TEXT`,
    `ALTER TABLE accounts ADD COLUMN billing_email TEXT`,
    `ALTER TABLE accounts ADD COLUMN kra_pin TEXT`,
    `ALTER TABLE accounts ADD COLUMN organization_name TEXT`,
    `ALTER TABLE accounts ADD COLUMN status TEXT DEFAULT 'active'`,
    `ALTER TABLE accounts ADD COLUMN theme_preference TEXT DEFAULT 'savannah'`,
    `ALTER TABLE accounts ADD COLUMN brand_emoji TEXT DEFAULT '🛡️'`,
    `ALTER TABLE accounts ADD COLUMN brand_logo TEXT`,
    `ALTER TABLE accounts ADD COLUMN deleted_at DATETIME`,
    `ALTER TABLE accounts ADD COLUMN kid_lock_seconds INTEGER DEFAULT 3`,
    `ALTER TABLE accounts ADD COLUMN household_code TEXT`,
    `ALTER TABLE users ADD COLUMN is_admin BOOLEAN DEFAULT 0`,
    `ALTER TABLE profiles ADD COLUMN role TEXT DEFAULT 'child'`,
    `ALTER TABLE profiles ADD COLUMN status TEXT DEFAULT 'active'`,
    `ALTER TABLE profiles ADD COLUMN preferences TEXT DEFAULT '{}'`,
    `ALTER TABLE profiles ADD COLUMN notes TEXT DEFAULT ''`,
    `ALTER TABLE profiles ADD COLUMN pin_rev TEXT DEFAULT ''`,
    `ALTER TABLE profiles ADD COLUMN username TEXT`,
    `ALTER TABLE profiles ADD COLUMN password_hash TEXT`,
    `ALTER TABLE profiles ADD COLUMN password_rev TEXT DEFAULT ''`,
    `ALTER TABLE videos ADD COLUMN target_profile_id TEXT`,
    `ALTER TABLE videos ADD COLUMN target_audience TEXT DEFAULT 'all'`,
    `ALTER TABLE subscriptions ADD COLUMN current_period_started_at DATETIME`,
    `ALTER TABLE subscriptions ADD COLUMN grace_period_ends_at DATETIME`,
    `ALTER TABLE subscriptions ADD COLUMN cancelled_at DATETIME`,
    `ALTER TABLE subscriptions ADD COLUMN cancel_reason TEXT`,
    `ALTER TABLE subscriptions ADD COLUMN cancel_feedback TEXT`,
    `ALTER TABLE subscriptions ADD COLUMN auto_renew BOOLEAN DEFAULT 1`
  ];

  for (const q of migrationQueries) {
    try {
      await db.execute(q);
    } catch (e) {
      // Column already exists, safe to ignore
    }
  }

  // Videos previously targeted to a child should keep that profile assignment.
  try {
    await db.execute(`UPDATE videos SET target_audience = 'profile' WHERE target_profile_id IS NOT NULL AND COALESCE(target_audience, 'all') = 'all'`);
  } catch (_) {}

  // ── Widen videos.platform to allow Facebook ──────────────────────────────
  // SQLite cannot alter a CHECK constraint, so the table has to be rebuilt.
  // video_pools is copied aside first: dropping its parent table would
  // otherwise fire ON DELETE CASCADE and wipe every pool assignment.
  try {
    const videosTable = await db.execute(
      `SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'videos'`
    );
    const videosSql = String(videosTable.rows[0]?.sql || '');
    if (videosSql && !videosSql.includes("'facebook'")) {
      await db.batch([
        `DROP TABLE IF EXISTS videos_new`,
        `DROP TABLE IF EXISTS video_pools_backup`,
        `CREATE TABLE videos_new (
          id TEXT PRIMARY KEY,
          account_id TEXT NOT NULL,
          source_url TEXT NOT NULL,
          platform TEXT NOT NULL CHECK (platform IN ('youtube', 'vimeo', 'tiktok', 'facebook', 'generic')),
          platform_video_id TEXT NOT NULL,
          title TEXT NOT NULL,
          thumbnail TEXT NOT NULL,
          duration TEXT,
          author TEXT,
          category_tags TEXT DEFAULT '[]',
          age_band_min TEXT,
          age_band_max TEXT,
          target_profile_id TEXT,
          target_audience TEXT DEFAULT 'all',
          added_by_profile_id TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
        )`,
        `INSERT INTO videos_new (
          id, account_id, source_url, platform, platform_video_id, title,
          thumbnail, duration, author, category_tags, age_band_min,
          age_band_max, target_profile_id, target_audience, added_by_profile_id, created_at
        )
        SELECT
          id, account_id, source_url, platform, platform_video_id, title,
          thumbnail, duration, author, category_tags, age_band_min,
          age_band_max, target_profile_id, target_audience, added_by_profile_id, created_at
        FROM videos`,
        `CREATE TABLE video_pools_backup AS
          SELECT video_id, pool_id, created_at FROM video_pools`,
        `DROP TABLE video_pools`,
        `DROP TABLE videos`,
        `ALTER TABLE videos_new RENAME TO videos`,
        `CREATE TABLE video_pools (
          video_id TEXT NOT NULL,
          pool_id TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (video_id, pool_id),
          FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
          FOREIGN KEY (pool_id) REFERENCES pools(id) ON DELETE CASCADE
        )`,
        `INSERT OR IGNORE INTO video_pools (video_id, pool_id, created_at)
          SELECT video_id, pool_id, created_at FROM video_pools_backup`,
        `DROP TABLE video_pools_backup`
      ], 'write');
      console.log('[db] videos.platform widened to include facebook');
    }
  } catch (err) {
    console.error('[db] videos platform migration failed:', err.message);
  }


  // ── Household join codes ────────────────────────────────────────────────
  // Every account gets a short code a kid types once on their device to sign
  // in (usernames are only unique inside an account). Ambiguous characters
  // (0/O, 1/I) are left out so the code is easy to read aloud.
  try {
    const missing = await db.execute(`SELECT id FROM accounts WHERE household_code IS NULL OR household_code = ''`);
    const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (const row of missing.rows) {
      let code = '';
      for (let i = 0; i < 6; i++) code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
      await db.execute({ sql: `UPDATE accounts SET household_code = ? WHERE id = ?`, args: [code, row.id] });
    }
  } catch (e) {
    console.warn('[db] household code backfill skipped:', e.message);
  }


  // Seed default feature definitions if empty
  const featCount = await db.execute(`SELECT COUNT(*) as count FROM feature_definitions`);
  if (Number(featCount.rows[0].count) === 0) {
    const defaultFeatures = [
      { key: 'max_profiles', name: 'Maximum Profiles', description: 'Max child & adult profiles allowed (-1 for unlimited)', category: 'limits', value_type: 'number', default_value: '1' },
      { key: 'max_channels', name: 'Max Whitelisted Channels', description: 'Maximum approved channels (-1 for unlimited)', category: 'limits', value_type: 'number', default_value: '5' },
      { key: 'max_videos', name: 'Max Saved Videos', description: 'Total saved videos in library (-1 for unlimited)', category: 'limits', value_type: 'number', default_value: '25' },
      { key: 'share_link_hours', name: 'Share Link Duration (Hours)', description: 'Hours a shared Tunza link stays live (-1 for permanent)', category: 'sharing', value_type: 'number', default_value: '24' },
      { key: 'channel_whitelist_enabled', name: 'Channel-Level Whitelisting', description: 'Allow whitelisting entire YouTube channels', category: 'curation', value_type: 'boolean', default_value: 'false' },
      { key: 'strict_mode_enabled', name: 'Channel Strict Mode', description: 'Require per-video approval within whitelisted channels', category: 'curation', value_type: 'boolean', default_value: 'false' },
      { key: 'anti_brain_rot_pacing', name: 'Anti-Brain-Rot Pacing Filter', description: 'Flag and filter hyper-stimulating, high-dopamine video content', category: 'safety', value_type: 'boolean', default_value: 'false' },
      { key: 'multiple_guardians', name: 'Multiple Guardians / Custodians', description: 'Support for nannies, grandparents, and tutors as curators', category: 'access', value_type: 'boolean', default_value: 'false' },
      { key: 'screen_time_schedules', name: 'Bedtime & Screen-Time Schedules', description: 'Set curfew hours and automated lockouts per profile', category: 'parental_controls', value_type: 'boolean', default_value: 'false' },
      { key: 'priority_support', name: 'Priority Support', description: 'Direct WhatsApp/email household support', category: 'service', value_type: 'boolean', default_value: 'false' },
      { key: 'early_access_features', name: 'Early Access Features', description: 'Preview upcoming Smart TV and multi-platform features', category: 'service', value_type: 'boolean', default_value: 'false' }
    ];

    for (const f of defaultFeatures) {
      await db.execute({
        sql: `INSERT OR REPLACE INTO feature_definitions (key, name, description, category, value_type, default_value) VALUES (?, ?, ?, ?, ?, ?)`,
        args: [f.key, f.name, f.description, f.category, f.value_type, f.default_value]
      });
    }
  }

  // Seed default plans if empty
  const planCount = await db.execute(`SELECT COUNT(*) as count FROM plans`);
  if (Number(planCount.rows[0].count) === 0) {
    const plansToSeed = [
      {
        id: 'free',
        name: 'Free Explorer',
        description: 'Basic curated viewing for a single child device.',
        price_kes: 0,
        original_price_kes: null,
        billing_cycle: 'free',
        discount_label: null,
        is_limited_offer: 0,
        sort_order: 1,
        features: JSON.stringify({
          max_profiles: 1,
          max_channels: 5,
          max_videos: 25,
          share_link_hours: 24,
          channel_whitelist_enabled: false,
          strict_mode_enabled: false,
          anti_brain_rot_pacing: false,
          multiple_guardians: false,
          screen_time_schedules: false,
          priority_support: false,
          early_access_features: false
        })
      },
      {
        id: 'student_family',
        name: 'Family & Student',
        description: 'For growing households, CBC learners, and focused study.',
        price_kes: 350,
        original_price_kes: null,
        billing_cycle: 'monthly',
        discount_label: null,
        is_limited_offer: 0,
        sort_order: 2,
        features: JSON.stringify({
          max_profiles: 3,
          max_channels: 10,
          max_videos: 50,
          share_link_hours: 72,
          channel_whitelist_enabled: true,
          strict_mode_enabled: true,
          anti_brain_rot_pacing: true,
          multiple_guardians: false,
          screen_time_schedules: true,
          priority_support: false,
          early_access_features: false
        })
      },
      {
        id: 'monthly',
        name: 'Tunza Unlimited Monthly',
        description: 'Complete family and classroom curation across all household screens.',
        price_kes: 600,
        original_price_kes: null,
        billing_cycle: 'monthly',
        discount_label: null,
        is_limited_offer: 0,
        sort_order: 3,
        features: JSON.stringify({
          max_profiles: -1,
          max_channels: -1,
          max_videos: -1,
          share_link_hours: -1,
          channel_whitelist_enabled: true,
          strict_mode_enabled: true,
          anti_brain_rot_pacing: true,
          multiple_guardians: true,
          screen_time_schedules: true,
          priority_support: true,
          early_access_features: false
        })
      },
      {
        id: 'annual_limited',
        name: 'Tunza Unlimited Annual',
        description: 'Full unlimited access for 12 months with founding family perks (Save KES 1,200).',
        price_kes: 6000,
        original_price_kes: 7200,
        billing_cycle: 'annual',
        discount_label: 'Save KES 1,200 (17% OFF)',
        is_limited_offer: 1,
        sort_order: 4,
        features: JSON.stringify({
          max_profiles: -1,
          max_channels: -1,
          max_videos: -1,
          share_link_hours: -1,
          channel_whitelist_enabled: true,
          strict_mode_enabled: true,
          anti_brain_rot_pacing: true,
          multiple_guardians: true,
          screen_time_schedules: true,
          priority_support: true,
          early_access_features: true
        })
      }
    ];

    for (const p of plansToSeed) {
      await db.execute({
        sql: `INSERT OR REPLACE INTO plans (id, name, description, price_kes, original_price_kes, billing_cycle, discount_label, is_limited_offer, features, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [p.id, p.name, p.description, p.price_kes, p.original_price_kes, p.billing_cycle, p.discount_label, p.is_limited_offer, p.features, p.sort_order]
      });
    }
  }

  // Seed default pools if empty or missing
  const defaultPools = [
    { id: 'pool_general', name: 'Main Family Pool', desc: 'All parent-approved family videos' },
    { id: 'pool_toddler', name: 'Preschool & Sensory (0–4)', desc: 'Gentle rhymes, songs, and sensory play' },
    { id: 'pool_kids', name: 'Early Explorers (5–8)', desc: 'Curated stories, math adventures, and animal facts' },
    { id: 'pool_tweens', name: 'Tween Academy (9–12)', desc: 'STEM builds, space, and beginner coding' },
    { id: 'pool_teens', name: 'Teen Studio (13+)', desc: 'Science, physics, documentaries, and tech' }
  ];

  for (const pool of defaultPools) {
    await db.execute({
      sql: `INSERT OR IGNORE INTO pools (id, account_id, name, description, is_shared, is_personal) VALUES (?, ?, ?, ?, 1, 0)`,
      args: [pool.id, 'acc_household_1', pool.name, pool.desc]
    });
  }

  // Seed default starter profiles if empty
  const profCount = await db.execute(`SELECT COUNT(*) as count FROM profiles`);
  if (Number(profCount.rows[0].count) === 0) {
    const bcrypt = require('bcryptjs');
    const defaultPinHash = await bcrypt.hash('1234', 10);
    await db.execute({
      sql: `INSERT INTO profiles (id, account_id, name, avatar, type, age_band, pin_hash) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: ['prof_guardian_default', 'acc_household_1', 'Parent Guardian', '🛡️', 'adult', 'all', defaultPinHash]
    });
    await db.execute({
      sql: `INSERT INTO profiles (id, account_id, name, avatar, type, age_band) VALUES (?, ?, ?, ?, ?, ?)`,
      args: ['prof_child_default', 'acc_household_1', 'Little Explorer', '🦁', 'child', '5-8']
    });
    // Assign to pools
    await db.execute({
      sql: `INSERT OR IGNORE INTO profile_pools (profile_id, pool_id) VALUES (?, ?)`,
      args: ['prof_child_default', 'pool_general']
    });
    await db.execute({
      sql: `INSERT OR IGNORE INTO profile_pools (profile_id, pool_id) VALUES (?, ?)`,
      args: ['prof_child_default', 'pool_kids']
    });
  }

  // Seed default curated age-band starter videos only for a brand-new empty library.
  const vidCount = await db.execute(`SELECT COUNT(*) as count FROM videos`);
  if (false && Number(vidCount.rows[0].count) === 0) {
    const starterVideos = [
      // 0-4 Toddler / Sensory
      {
        id: 'vid_seed_toddler_1',
        url: 'https://www.youtube.com/watch?v=yCjJyiqpAuU',
        platform: 'youtube',
        platform_id: 'yCjJyiqpAuU',
        title: 'Twinkle Twinkle Little Star | Bedtime Songs for Toddlers',
        thumbnail: 'https://img.youtube.com/vi/yCjJyiqpAuU/hqdefault.jpg',
        duration: '3:45',
        author: 'Super Simple Songs',
        category_tags: JSON.stringify(['music', 'bedtime', 'sensory']),
        age_band_min: '0-4',
        age_band_max: '0-4',
        pools: ['pool_general', 'pool_toddler']
      },
      {
        id: 'vid_seed_toddler_2',
        url: 'https://www.youtube.com/watch?v=m7tX9Q7qN-M',
        platform: 'youtube',
        platform_id: 'm7tX9Q7qN-M',
        title: 'Learn Numbers and Counting with Akili | Swahili & English',
        thumbnail: 'https://img.youtube.com/vi/m7tX9Q7qN-M/hqdefault.jpg',
        duration: '4:20',
        author: 'Akili and Me',
        category_tags: JSON.stringify(['cartoons', 'learning', 'sensory']),
        age_band_min: '0-4',
        age_band_max: '0-4',
        pools: ['pool_general', 'pool_toddler']
      },
      // 5-8 Early Readers / Explorers
      {
        id: 'vid_seed_kids_1',
        url: 'https://www.youtube.com/watch?v=vVj50W9k_y8',
        platform: 'youtube',
        platform_id: 'vVj50W9k_y8',
        title: 'Delicious Fractions & Shape Adventures',
        thumbnail: 'https://img.youtube.com/vi/vVj50W9k_y8/hqdefault.jpg',
        duration: '11:15',
        author: 'Ubongo Kids',
        category_tags: JSON.stringify(['stem', 'cartoons', 'math']),
        age_band_min: '5-8',
        age_band_max: '5-8',
        pools: ['pool_general', 'pool_kids']
      },
      {
        id: 'vid_seed_kids_2',
        url: 'https://www.youtube.com/watch?v=vI4hC7B9z6k',
        platform: 'youtube',
        platform_id: 'vI4hC7B9z6k',
        title: 'How Do Trees Clean the Air & Make Shade?',
        thumbnail: 'https://img.youtube.com/vi/vI4hC7B9z6k/hqdefault.jpg',
        duration: '5:10',
        author: 'SciShow Kids',
        category_tags: JSON.stringify(['stem', 'nature', 'science']),
        age_band_min: '5-8',
        age_band_max: '5-8',
        pools: ['pool_general', 'pool_kids']
      },
      {
        id: 'vid_seed_kids_3',
        url: 'https://www.youtube.com/watch?v=xWbW4Dq7L0Y',
        platform: 'youtube',
        platform_id: 'xWbW4Dq7L0Y',
        title: 'African Lion & Wildlife Safari Facts for Kids',
        thumbnail: 'https://img.youtube.com/vi/xWbW4Dq7L0Y/hqdefault.jpg',
        duration: '6:30',
        author: 'National Geographic Kids',
        category_tags: JSON.stringify(['nature', 'animals', 'documentary']),
        age_band_min: '5-8',
        age_band_max: '5-8',
        pools: ['pool_general', 'pool_kids']
      },
      // 9-12 Tween Explorer
      {
        id: 'vid_seed_tween_1',
        url: 'https://www.youtube.com/watch?v=My4RA5I0FKv',
        platform: 'youtube',
        platform_id: 'My4RA5I0FKv',
        title: 'Liquid Sand Hot Tub - Fluidized Air Bed Science Build',
        thumbnail: 'https://img.youtube.com/vi/My4RA5I0FKv/hqdefault.jpg',
        duration: '10:45',
        author: 'Mark Rober',
        category_tags: JSON.stringify(['stem', 'science', 'engineering']),
        age_band_min: '9-12',
        age_band_max: '9-12',
        pools: ['pool_general', 'pool_tweens']
      },
      {
        id: 'vid_seed_tween_2',
        url: 'https://www.youtube.com/watch?v=7pORhvaEIfo',
        platform: 'youtube',
        platform_id: '7pORhvaEIfo',
        title: 'What If We Detonated All Nuclear Bombs at Once?',
        thumbnail: 'https://img.youtube.com/vi/7pORhvaEIfo/hqdefault.jpg',
        duration: '8:55',
        author: 'Kurzgesagt – In a Nutshell',
        category_tags: JSON.stringify(['science', 'space', 'documentary']),
        age_band_min: '9-12',
        age_band_max: '9-12',
        pools: ['pool_general', 'pool_tweens']
      },
      {
        id: 'vid_seed_tween_3',
        url: 'https://www.youtube.com/watch?v=qKxRObLg4j8',
        platform: 'youtube',
        platform_id: 'qKxRObLg4j8',
        title: 'Introduction to Scratch Coding & Game Building',
        thumbnail: 'https://img.youtube.com/vi/qKxRObLg4j8/hqdefault.jpg',
        duration: '14:20',
        author: 'Scratch Garden',
        category_tags: JSON.stringify(['coding', 'tech', 'stem']),
        age_band_min: '9-12',
        age_band_max: '9-12',
        pools: ['pool_general', 'pool_tweens']
      },
      // 13+ Teen Academy
      {
        id: 'vid_seed_teen_1',
        url: 'https://www.youtube.com/watch?v=bHIhgxav9LY',
        platform: 'youtube',
        platform_id: 'bHIhgxav9LY',
        title: 'The Bizarre Physics of Electric Motors Explained',
        thumbnail: 'https://img.youtube.com/vi/bHIhgxav9LY/hqdefault.jpg',
        duration: '17:40',
        author: 'Veritasium',
        category_tags: JSON.stringify(['science', 'stem', 'physics']),
        age_band_min: '13+',
        age_band_max: '13+',
        pools: ['pool_general', 'pool_teens']
      },
      {
        id: 'vid_seed_teen_2',
        url: 'https://www.youtube.com/watch?v=V4s6N3-9YgA',
        platform: 'youtube',
        platform_id: 'V4s6N3-9YgA',
        title: 'How a Fighter Jet Engine Works in Slow Motion',
        thumbnail: 'https://img.youtube.com/vi/V4s6N3-9YgA/hqdefault.jpg',
        duration: '12:15',
        author: 'Smarter Every Day',
        category_tags: JSON.stringify(['stem', 'tech', 'engineering']),
        age_band_min: '13+',
        age_band_max: '13+',
        pools: ['pool_general', 'pool_teens']
      },
      {
        id: 'vid_seed_teen_3',
        url: 'https://www.youtube.com/watch?v=Yocja_N5s1I',
        platform: 'youtube',
        platform_id: 'Yocja_N5s1I',
        title: 'World History: The Agricultural Revolution & Human Civilizations',
        thumbnail: 'https://img.youtube.com/vi/Yocja_N5s1I/hqdefault.jpg',
        duration: '11:10',
        author: 'CrashCourse',
        category_tags: JSON.stringify(['history', 'documentary', 'education']),
        age_band_min: '13+',
        age_band_max: '13+',
        pools: ['pool_general', 'pool_teens']
      }
    ];

    for (const v of starterVideos) {
      await db.execute({
        sql: `INSERT OR REPLACE INTO videos (
          id, account_id, source_url, platform, platform_video_id, title,
          thumbnail, duration, author, category_tags, age_band_min, age_band_max, added_by_profile_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          v.id, 'acc_household_1', v.url, v.platform, v.platform_id,
          v.title, v.thumbnail, v.duration, v.author, v.category_tags,
          v.age_band_min, v.age_band_max, 'prof_guardian_default'
        ]
      });

      for (const pId of v.pools) {
        await db.execute({
          sql: `INSERT OR REPLACE INTO video_pools (video_id, pool_id) VALUES (?, ?)`,
          args: [v.id, pId]
        });
      }
    }
  }

  // Bootstrap only the explicitly configured root admin and owner profile roles.
  try {
    await db.execute(`
      UPDATE profiles SET role = 'primary_owner' WHERE id = 'prof_guardian_default' OR id = 'prof_david' OR (type = 'adult' AND (role IS NULL OR role = 'child'))
    `);
    const rootAdminEmail = String(process.env.ROOT_ADMIN_EMAIL || '').trim().toLowerCase();
    if (rootAdminEmail) {
      await db.execute({
        sql: `UPDATE users SET is_admin = 1 WHERE LOWER(email) = ?`,
        args: [rootAdminEmail]
      });
    }
  } catch (adminErr) {
    console.warn('Admin seed warning:', adminErr.message);
  }

  // Seed default categories if empty
  try {
    const catCount = await db.execute(`SELECT COUNT(*) as count FROM categories`);
    if (Number(catCount.rows[0].count) === 0) {
      const defaultCategories = [
        { id: 'cat_stem', name: 'STEM & Tech', slug: 'stem', icon: '🔬', description: 'Science experiments, hands-on physics, math & computing', age_band: 'all', is_system: 1 },
        { id: 'cat_cartoons', name: 'Stories & Animation', slug: 'cartoons', icon: '🎨', description: 'Safe animated shows, bedtime tales & moral stories', age_band: '0-8', is_system: 1 },
        { id: 'cat_nature', name: 'Animals & Nature', slug: 'nature', icon: '🦁', description: 'Wildlife safaris, ocean wonders, planet earth & biology', age_band: 'all', is_system: 1 },
        { id: 'cat_coding', name: 'Coding & Robotics', slug: 'coding', icon: '💻', description: 'Scratch, Python, game design, and robot builds', age_band: '9+', is_system: 1 },
        { id: 'cat_documentary', name: 'History & Culture', slug: 'documentary', icon: '🌍', description: 'World history, geography, civilizations & space exploration', age_band: '9+', is_system: 1 },
        { id: 'cat_bedtime', name: 'Calm & Bedtime', slug: 'bedtime', icon: '🌙', description: 'Low-stimulation lullabies, relaxing visuals, slow pacing', age_band: '0-8', is_system: 1 },
        { id: 'cat_music', name: 'Music & Dance', slug: 'music', icon: '🎵', description: 'Nursery rhymes, instruments, acoustic rhythm & safe songs', age_band: 'all', is_system: 1 },
        { id: 'cat_manners', name: 'Values & Manners', slug: 'manners', icon: '🤝', description: 'Emotional intelligence, sharing, kindness & teamwork', age_band: '0-8', is_system: 1 },
        { id: 'cat_phonics', name: 'Phonics & Reading', slug: 'phonics', icon: '🔤', description: 'Alphabet sounds, early readers, vocabulary building', age_band: '0-8', is_system: 1 },
        { id: 'cat_math', name: 'Math Adventures', slug: 'math', icon: '📐', description: 'Number sense, geometry puzzles, fractions & logic games', age_band: 'all', is_system: 1 },
        { id: 'cat_sensory', name: 'Sensory & Toddler', slug: 'sensory', icon: '🌈', description: 'Gentle colors, tactile crafts, first words & sensory play', age_band: '0-4', is_system: 1 }
      ];

      for (const c of defaultCategories) {
        await db.execute({
          sql: `INSERT OR REPLACE INTO categories (id, account_id, name, slug, icon, description, age_band, is_system) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [c.id, 'acc_household_1', c.name, c.slug, c.icon, c.description, c.age_band, c.is_system]
        });
      }
    }
  } catch (catErr) {
    console.warn('Category seed warning:', catErr.message);
  }


  // Device sessions (parent and kid). The raw token is never stored, only its
  // SHA-256 hash; the client keeps the token in localStorage so a PWA install
  // stays signed in across launches.
  await db.execute(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      profile_id TEXT,
      role TEXT NOT NULL DEFAULT 'parent',
      token_hash TEXT UNIQUE NOT NULL,
      device_label TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_used_at DATETIME,
      expires_at DATETIME,
      revoked_at DATETIME,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )
  `);

  // Kid login help requests (kid asks parent to unlock)
  await db.execute(`
    CREATE TABLE IF NOT EXISTS kid_login_requests (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      profile_id TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME,
      resolved_by_profile_id TEXT,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ Tunza database initialized successfully.');
}

module.exports = { db, initDb };

