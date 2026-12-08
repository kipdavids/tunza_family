const { db } = require('./db');
(async () => {
  const users = await db.execute(`SELECT id, account_id, name, email, phone, provider, plan_id, is_admin, (password_hash IS NOT NULL) AS has_pw, created_at FROM users ORDER BY created_at`);
  console.log('USERS', JSON.stringify(users.rows, null, 2));
})().catch(e => { console.error(e); process.exit(1); });
