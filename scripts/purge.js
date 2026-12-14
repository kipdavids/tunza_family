/**
 * Tunza System Purge Script
 * Usage: node server/purge.js
 *
 * Wipes all user data (profiles, videos, pools, accounts, users, subscriptions, invoices)
 * and reseeds a clean baseline: 5 age-band pools + 1 admin account.
 */

const { createClient } = require('@libsql/client');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', 'server', '.env') });

const dbUrl = process.env.DATABASE_URL || `file:${path.join(__dirname, '..', 'server', 'tunza.db')}`;
const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

const db = createClient({ url: dbUrl, authToken });

async function purge() {
  console.log('\n🔥 Tunza System Purge — Starting...\n');

  // Disable FK constraints temporarily for clean wipe
  await db.execute('PRAGMA foreign_keys = OFF');

  const tables = [
    'admin_audit_logs',
    'invoices',
    'subscriptions',
    'api_tokens',
    'video_pools',
    'pool_videos',
    'profile_pools',
    'videos',
    'pools',
    'profiles',
    'users',
    'accounts',
  ];

  for (const tbl of tables) {
    try {
      await db.execute(`DELETE FROM ${tbl}`);
      console.log(`  ✓ Cleared: ${tbl}`);
    } catch (e) {
      console.log(`  ~ Skipped (not found): ${tbl}`);
    }
  }

  await db.execute('PRAGMA foreign_keys = ON');
  console.log('\n📦 Reseeding clean baseline...\n');

  // 1. Seed the default account
  await db.execute(`
    INSERT OR REPLACE INTO accounts (id, name, household_name, status, theme_preference)
    VALUES ('acc_default', 'Tunza Family', 'My Family', 'active', 'tunza-dark')
  `);
  console.log('  ✓ Default account seeded');

  // 2. Seed admin user (David, PIN 1234 → hashed as plain for dev)
  await db.execute(`
    INSERT OR REPLACE INTO users
      (id, account_id, name, email, phone, password_hash, plan_id, is_admin)
    VALUES
      ('user_admin', 'acc_default', 'Admin', 'admin@tunza.co.ke', NULL, '1234', 'monthly', 1)
  `);
  console.log('  ✓ Admin user seeded (PIN: 1234)');

  // 3. Seed admin profile
  await db.execute(`
    INSERT OR REPLACE INTO profiles
      (id, account_id, name, avatar, type, role, status, age_band, pin_hash)
    VALUES
      ('prof_admin', 'acc_default', 'Curator', '🛡️', 'adult', 'primary_owner', 'active', NULL, '1234')
  `);
  console.log('  ✓ Admin profile seeded');

  // 4. Seed 5 age-band pools
  const agePools = [
    ['pool_toddler',  'acc_default', 'Toddler Library (0–4)',     'Sensory rhymes, lullabies & gentle animal videos',  0, 0],
    ['pool_kids',     'acc_default', 'Early Reader Library (5–8)', 'Curated stories, math & nature adventures',          0, 0],
    ['pool_tweens',   'acc_default', 'Tween Library (9–12)',       'STEM, robotics, space & beginner coding',           0, 0],
    ['pool_teens',    'acc_default', 'Teen Academy (13+)',          'Science docs, history, engineering & tech',         0, 0],
    ['pool_general',  'acc_default', 'Household Shared',            'Family-wide approved content for all ages',         1, 0],
  ];

  for (const [id, acc, name, desc, shared, personal] of agePools) {
    await db.execute({
      sql: `INSERT OR REPLACE INTO pools (id, account_id, name, description, is_shared, is_personal)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [id, acc, name, desc, shared, personal]
    });
    console.log(`  ✓ Pool: ${name}`);
  }

  // 5. Assign both pools to admin profile so curator can manage them
  const adminPools = ['pool_general', 'pool_toddler', 'pool_kids', 'pool_tweens', 'pool_teens'];
  for (const pid of adminPools) {
    try {
      await db.execute({
        sql: `INSERT OR IGNORE INTO profile_pools (profile_id, pool_id) VALUES (?, ?)`,
        args: ['prof_admin', pid]
      });
    } catch (e) {}
  }
  console.log('  ✓ Admin assigned to all pools');

  console.log('\n✅ Purge complete. System is clean.\n');
  console.log('   Login: admin@tunza.co.ke  |  PIN: 1234');
  console.log('   Pools: 5 age-band pools ready\n');

  process.exit(0);
}

purge().catch(err => {
  console.error('\n❌ Purge failed:', err.message);
  process.exit(1);
});
