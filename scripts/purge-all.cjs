require('dotenv').config({ path: require('path').join(__dirname, '..', 'server', '.env') });
const { db } = require('../server/db');

(async () => {
  try {
    console.log('Starting full data purge (keeping defaults: categories/pools/plans/feature_definitions defaults as seeded)...');
    
    // Delete in dependency order
    await db.execute('DELETE FROM video_pools');
    await db.execute('DELETE FROM profile_pools');
    await db.execute('DELETE FROM api_tokens');
    await db.execute('DELETE FROM invoices');
    await db.execute('DELETE FROM mpesa_transactions');
    await db.execute('DELETE FROM admin_audit_logs');
    await db.execute('DELETE FROM subscriptions');
    await db.execute('DELETE FROM videos');
    await db.execute('DELETE FROM shared_links');
    await db.execute('DELETE FROM profiles');
    await db.execute('DELETE FROM users');
    // Delete non-system categories (keep is_system=1)
    await db.execute('DELETE FROM categories WHERE is_system = 0 OR is_system IS NULL');
    // Delete non-default pools (keep the 5 seeded ones)
    const defaultPoolIds = ["'pool_general'", "'pool_toddler'", "'pool_kids'", "'pool_tweens'", "'pool_teens'"];
    await db.execute(`DELETE FROM pools WHERE id NOT IN (${defaultPoolIds.join(',')})`);
    // Delete accounts except defaults
    await db.execute("DELETE FROM accounts WHERE id NOT IN ('acc_household_1','acc_default')");
    
    console.log('Purge complete. Restart the server to re-seed defaults.');
    process.exit(0);
  } catch (err) {
    console.error('Purge failed:', err.message);
    process.exit(1);
  }
})().catch((err) => { console.error('Purge failed:', err.message); process.exit(1); });
