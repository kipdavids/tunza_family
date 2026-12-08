const express = require('express');
const router = express.Router();
const { db } = require('../db');

// Admin authorization middleware
async function requireAdmin(req, res, next) {
  try {
    const adminKey = req.headers['x-admin-key'];
    const userId = req.headers['x-user-id'];

    // Explicit server-side secret only.
    const secret = process.env.ADMIN_SECRET;
    if (secret && adminKey && adminKey === secret) {
      return next();
    }

    // Optional DB-backed admin identity. This is still header-based until
    // real session auth exists, so only allow explicitly flagged admins.
    if (userId) {
      const userRes = await db.execute({
        sql: `SELECT is_admin FROM users WHERE id = ?`,
        args: [String(userId)]
      });
      const row = userRes.rows[0];
      if (row && Number(row.is_admin) === 1) {
        return next();
      }
    }

    return res.status(403).json({ error: 'Admin access denied' });
  } catch (err) {
    console.error('Admin auth check error:', err);
    return res.status(500).json({ error: 'Admin authorization error' });
  }
}

router.use(requireAdmin);

// GET /api/admin/metrics - Global business & subscription metrics
router.get('/metrics', async (req, res) => {
  try {
    // 1. Total accounts count
    const accCountRes = await db.execute(`SELECT COUNT(*) as count FROM accounts WHERE deleted_at IS NULL`);
    const totalAccounts = Number(accCountRes.rows[0]?.count || 0);

    // 2. Active subscriptions by plan
    const subsRes = await db.execute(`
      SELECT plan_id, status, COUNT(*) as count
      FROM subscriptions
      GROUP BY plan_id, status
    `);

    let activePaidCount = 0;
    let trialingCount = 0;
    let graceCount = 0;
    let cancellingCount = 0;
    let expiredCount = 0;
    let monthlyCount = 0;
    let annualCount = 0;

    for (const row of subsRes.rows) {
      const count = Number(row.count);
      if (row.status === 'active' || row.status === 'cancelling') {
        if (row.plan_id === 'monthly') {
          monthlyCount += count;
          activePaidCount += count;
        } else if (row.plan_id === 'annual' || row.plan_id === 'annual_limited') {
          annualCount += count;
          activePaidCount += count;
        }
      }
      if (row.status === 'trialing') trialingCount += count;
      if (row.status === 'in_grace_period') graceCount += count;
      if (row.status === 'cancelling') cancellingCount += count;
      if (row.status === 'expired') expiredCount += count;
    }

    // 3. Revenue calculations in KES
    const mrrKes = (monthlyCount * 600) + Math.round((annualCount * 6000) / 12);
    const arrKes = (monthlyCount * 600 * 12) + (annualCount * 6000);

    // 4. Total revenue collected all time from M-Pesa transactions
    const revRes = await db.execute(`
      SELECT SUM(amount_kes) as total_revenue
      FROM mpesa_transactions
      WHERE status = 'success' OR result_code = 0
    `);
    const totalRevenueCollectedKes = Number(revRes.rows[0]?.total_revenue || 0);

    // 5. Total curated library size across all households
    const vidCountRes = await db.execute(`SELECT COUNT(*) as count FROM videos`);
    const totalCuratedVideos = Number(vidCountRes.rows[0]?.count || 0);

    res.json({
      metrics: {
        total_accounts: totalAccounts,
        active_paid_subscriptions: activePaidCount,
        trialing_count: trialingCount,
        in_grace_period_count: graceCount,
        cancelling_count: cancellingCount,
        expired_count: expiredCount,
        monthly_subscribers: monthlyCount,
        annual_subscribers: annualCount,
        mrr_kes: mrrKes,
        arr_kes: arrKes,
        total_revenue_collected_kes: totalRevenueCollectedKes,
        total_curated_videos: totalCuratedVideos,
        churn_rate_pct: totalAccounts > 0 ? Math.round((expiredCount / totalAccounts) * 100) : 0
      }
    });
  } catch (err) {
    console.error('Error fetching admin metrics:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/accounts - Searchable, filterable household directory
router.get('/accounts', async (req, res) => {
  try {
    const { search = '', plan = 'all', status = 'all' } = req.query;

    let sql = `
      SELECT a.id, a.name, a.household_name, a.billing_phone, a.billing_email,
             a.status as account_status, a.created_at,
             s.plan_id, s.status as sub_status, s.current_period_ends_at, s.mpesa_receipt,
             (SELECT COUNT(*) FROM profiles p WHERE p.account_id = a.id) as profile_count,
             (SELECT COUNT(*) FROM videos v WHERE v.account_id = a.id) as video_count,
             (SELECT COALESCE(SUM(t.amount_kes), 0) FROM mpesa_transactions t WHERE t.account_id = a.id AND (t.status = 'success' OR t.result_code = 0)) as total_paid_kes
      FROM accounts a
      LEFT JOIN subscriptions s ON a.id = s.account_id
      WHERE a.deleted_at IS NULL
    `;
    const args = [];

    if (search) {
      sql += ` AND (a.name LIKE ? OR a.household_name LIKE ? OR a.billing_phone LIKE ? OR a.billing_email LIKE ? OR s.mpesa_receipt LIKE ?)`;
      const term = `%${search}%`;
      args.push(term, term, term, term, term);
    }

    if (plan !== 'all') {
      sql += ` AND s.plan_id = ?`;
      args.push(plan);
    }

    if (status !== 'all') {
      sql += ` AND s.status = ?`;
      args.push(status);
    }

    sql += ` ORDER BY a.created_at DESC LIMIT 100`;

    const result = await db.execute({ sql, args });

    const accounts = result.rows.map(row => ({
      ...row,
      plan_id: row.plan_id || 'free',
      sub_status: row.sub_status || 'free',
      total_paid_kes: Number(row.total_paid_kes || 0),
      profile_count: Number(row.profile_count || 0),
      video_count: Number(row.video_count || 0)
    }));

    res.json(accounts);
  } catch (err) {
    console.error('Error fetching admin accounts:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/accounts/:id - Deep-dive inspection of a single account
router.get('/accounts/:id', async (req, res) => {
  try {
    const accountId = req.params.id;

    const accRes = await db.execute({
      sql: `SELECT * FROM accounts WHERE id = ?`,
      args: [accountId]
    });

    if (accRes.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }

    const subRes = await db.execute({
      sql: `SELECT * FROM subscriptions WHERE account_id = ?`,
      args: [accountId]
    });

    const profsRes = await db.execute({
      sql: `SELECT id, name, avatar, type, role, status, age_band FROM profiles WHERE account_id = ?`,
      args: [accountId]
    });

    const poolsRes = await db.execute({
      sql: `SELECT id, name, is_shared, is_personal FROM pools WHERE account_id = ?`,
      args: [accountId]
    });

    const txsRes = await db.execute({
      sql: `SELECT * FROM mpesa_transactions WHERE account_id = ? ORDER BY created_at DESC LIMIT 20`,
      args: [accountId]
    });

    const invsRes = await db.execute({
      sql: `SELECT * FROM invoices WHERE account_id = ? ORDER BY created_at DESC LIMIT 20`,
      args: [accountId]
    });

    res.json({
      account: accRes.rows[0],
      subscription: subRes.rows[0] || { plan_id: 'free', status: 'free' },
      profiles: profsRes.rows,
      pools: poolsRes.rows,
      transactions: txsRes.rows,
      invoices: invsRes.rows
    });
  } catch (err) {
    console.error('Error inspecting account:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/accounts/:id/override-subscription - Grant time, change plan, or override state
router.post('/accounts/:id/override-subscription', async (req, res) => {
  try {
    const accountId = req.params.id;
    const { plan_id = 'monthly', status = 'active', extend_days = 30, note = 'Admin manual grant' } = req.body;

    const now = new Date();
    const periodEnd = new Date(now.getTime() + Number(extend_days) * 24 * 60 * 60 * 1000).toISOString();
    const receipt = 'ADM-GRANT-' + Math.random().toString(36).substring(2, 7).toUpperCase();

    await db.execute({
      sql: `
        INSERT INTO subscriptions (
          account_id, plan_id, status, current_period_started_at, current_period_ends_at, mpesa_receipt, auto_renew, updated_at
        )
        VALUES (?, ?, ?, CURRENT_TIMESTAMP, ?, ?, 1, CURRENT_TIMESTAMP)
        ON CONFLICT(account_id) DO UPDATE SET
          plan_id = excluded.plan_id,
          status = excluded.status,
          current_period_started_at = CURRENT_TIMESTAMP,
          current_period_ends_at = excluded.current_period_ends_at,
          mpesa_receipt = excluded.mpesa_receipt,
          cancelled_at = NULL,
          cancel_reason = NULL,
          auto_renew = 1,
          updated_at = CURRENT_TIMESTAMP
      `,
      args: [accountId, plan_id, status, periodEnd, receipt]
    });

    // Generate complimentary invoice record for audit trail
    const invoiceId = 'inv_adm_' + Date.now();
    await db.execute({
      sql: `
        INSERT INTO invoices (id, account_id, invoice_number, mpesa_receipt, amount_kes, plan_id, period_start, period_end, status)
        VALUES (?, ?, ?, ?, 0, ?, CURRENT_TIMESTAMP, ?, 'complimentary')
      `,
      args: [invoiceId, accountId, 'TZ-ADM-' + Date.now().toString().slice(-6), receipt, plan_id, periodEnd]
    });

    // Log admin action
    await db.execute({
      sql: `
        INSERT INTO admin_audit_logs (id, admin_user_id, target_account_id, action, details)
        VALUES (?, 'admin_owner', ?, 'override_subscription', ?)
      `,
      args: ['log_' + Date.now(), accountId, JSON.stringify({ plan_id, status, extend_days, note, periodEnd })]
    });

    // Wake dormant profiles
    await db.execute({
      sql: `UPDATE profiles SET status = 'active' WHERE account_id = ? AND status = 'dormant_locked'`,
      args: [accountId]
    });

    res.json({
      success: true,
      message: `Account ${accountId} successfully upgraded to ${plan_id} (${status}) for ${extend_days} days.`,
      period_ends_at: periodEnd
    });
  } catch (err) {
    console.error('Error overriding subscription:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/accounts/:id/status - Suspend or restore household account
router.post('/accounts/:id/status', async (req, res) => {
  try {
    const accountId = req.params.id;
    const { status = 'active', reason = '' } = req.body;

    await db.execute({
      sql: `UPDATE accounts SET status = ? WHERE id = ?`,
      args: [status, accountId]
    });

    await db.execute({
      sql: `
        INSERT INTO admin_audit_logs (id, admin_user_id, target_account_id, action, details)
        VALUES (?, 'admin_owner', ?, 'change_account_status', ?)
      `,
      args: ['log_' + Date.now(), accountId, JSON.stringify({ new_status: status, reason })]
    });

    res.json({
      success: true,
      message: `Account status updated to ${status}.`
    });
  } catch (err) {
    console.error('Error changing account status:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/transactions - Real-time global M-Pesa transaction log
router.get('/transactions', async (req, res) => {
  try {
    const result = await db.execute(`
      SELECT t.*, a.household_name
      FROM mpesa_transactions t
      LEFT JOIN accounts a ON t.account_id = a.id
      ORDER BY t.created_at DESC
      LIMIT 100
    `);

    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching admin transactions:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/cancellations - Customer churn and exit feedback
router.get('/cancellations', async (req, res) => {
  try {
    const result = await db.execute(`
      SELECT s.account_id, s.plan_id, s.status, s.cancelled_at, s.cancel_reason, s.cancel_feedback,
             a.household_name, a.billing_phone, a.billing_email
      FROM subscriptions s
      JOIN accounts a ON s.account_id = a.id
      WHERE s.cancelled_at IS NOT NULL OR s.cancel_reason IS NOT NULL
      ORDER BY s.cancelled_at DESC
      LIMIT 50
    `);

    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching cancellations:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
