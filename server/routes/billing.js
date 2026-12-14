const express = require('express');
const router = express.Router();
const { db } = require('../db');

router.use((req, res, next) => {
  if (!req.session?.account_id || req.session.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required.' });
  next();
});

// Helper to extract account ID from headers or query
function getAccountId(req) {
  return req.session?.account_id || null;
}

// GET /api/billing/subscription - Get active subscription, cycle dates, and grace period
router.get('/subscription', async (req, res) => {
  try {
    const accountId = getAccountId(req);

    const subRes = await db.execute({
      sql: `SELECT * FROM subscriptions WHERE account_id = ?`,
      args: [accountId]
    });

    const accRes = await db.execute({
      sql: `SELECT * FROM accounts WHERE id = ?`,
      args: [accountId]
    });

    const account = accRes.rows[0] || {};
    let sub = subRes.rows[0];

    if (!sub) {
      sub = {
        account_id: accountId,
        plan_id: 'free',
        status: 'free',
        current_period_ends_at: null,
        auto_renew: 0
      };
    }

    // Fetch plan metadata
    const planRes = await db.execute({
      sql: `SELECT * FROM plans WHERE id = ?`,
      args: [sub.plan_id]
    });
    const plan = planRes.rows[0] || { name: 'Free Explorer', price_kes: 0, billing_cycle: 'free' };

    // Calculate days remaining and grace period
    let daysRemaining = 0;
    let isExpired = false;
    let isInGracePeriod = false;

    if (sub.current_period_ends_at) {
      const diffMs = new Date(sub.current_period_ends_at) - new Date();
      if (diffMs > 0) {
        daysRemaining = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
      } else {
        // Expired or in grace period
        const graceEnd = sub.grace_period_ends_at ? new Date(sub.grace_period_ends_at) : new Date(new Date(sub.current_period_ends_at).getTime() + 48 * 60 * 60 * 1000);
        if (new Date() < graceEnd) {
          isInGracePeriod = true;
          daysRemaining = 0;
        } else {
          isExpired = true;
          daysRemaining = 0;
          if (sub.status === 'active' || sub.status === 'cancelling') {
            // Downgrade to expired
            await db.execute({
              sql: `UPDATE subscriptions SET status = 'expired', updated_at = CURRENT_TIMESTAMP WHERE account_id = ?`,
              args: [accountId]
            });
            sub.status = 'expired';
          }
        }
      }
    }

    res.json({
      subscription: {
        ...sub,
        days_remaining: daysRemaining,
        is_expired: isExpired,
        is_in_grace_period: isInGracePeriod,
        is_cancelling: sub.status === 'cancelling' && !isExpired
      },
      plan: {
        ...plan,
        price_formatted: plan.price_kes === 0 ? 'Free' : `KES ${plan.price_kes.toLocaleString()}`
      },
      account: {
        id: account.id,
        name: account.name,
        household_name: account.household_name,
        billing_phone: account.billing_phone,
        billing_email: account.billing_email,
        kra_pin: account.kra_pin,
        organization_name: account.organization_name
      }
    });
  } catch (err) {
    console.error('Error fetching subscription:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/billing/history - Full transaction and invoice history
router.get('/history', async (req, res) => {
  try {
    const accountId = getAccountId(req);

    const invoicesRes = await db.execute({
      sql: `SELECT * FROM invoices WHERE account_id = ? ORDER BY created_at DESC`,
      args: [accountId]
    });

    const mpesaRes = await db.execute({
      sql: `SELECT * FROM mpesa_transactions WHERE account_id = ? ORDER BY created_at DESC LIMIT 50`,
      args: [accountId]
    });

    res.json({
      invoices: invoicesRes.rows,
      transactions: mpesaRes.rows
    });
  } catch (err) {
    console.error('Error fetching billing history:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/billing/invoice/:id - Single invoice printable view
router.get('/invoice/:id', async (req, res) => {
  try {
    const invoiceId = req.params.id;
    const invRes = await db.execute({
      sql: `SELECT * FROM invoices WHERE id = ? OR invoice_number = ?`,
      args: [invoiceId, invoiceId]
    });

    if (invRes.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const invoice = invRes.rows[0];

    const accRes = await db.execute({
      sql: `SELECT * FROM accounts WHERE id = ?`,
      args: [invoice.account_id]
    });
    const account = accRes.rows[0] || {};

    const planRes = await db.execute({
      sql: `SELECT * FROM plans WHERE id = ?`,
      args: [invoice.plan_id]
    });
    const plan = planRes.rows[0] || {};

    res.json({
      invoice: {
        ...invoice,
        amount_formatted: `KES ${Number(invoice.amount_kes).toLocaleString()}`,
        issuer: {
          name: 'Tunza Family Media',
          address: 'Nairobi, Kenya',
          support_email: 'support@tunza.app',
          support_phone: '+254 700 000 000',
          kra_pin: 'P051234567Z'
        },
        customer: {
          household_name: account.household_name || account.name || 'Tunza Family Household',
          billing_email: account.billing_email || '',
          billing_phone: account.billing_phone || '',
          kra_pin: account.kra_pin || ''
        },
        plan_name: plan.name || invoice.plan_id
      }
    });
  } catch (err) {
    console.error('Error fetching invoice:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/billing/cancel - Schedule cancellation at period end with feedback
router.post('/cancel', async (req, res) => {
  try {
    const accountId = getAccountId(req);
    const { reason = 'Not specified', feedback = '' } = req.body;

    const subRes = await db.execute({
      sql: `SELECT * FROM subscriptions WHERE account_id = ?`,
      args: [accountId]
    });

    if (subRes.rows.length === 0) {
      return res.status(404).json({ error: 'No active subscription found for this account' });
    }

    const sub = subRes.rows[0];

    // Status is set to 'cancelling' so benefits remain active until current_period_ends_at
    await db.execute({
      sql: `
        UPDATE subscriptions
        SET status = 'cancelling',
            cancelled_at = CURRENT_TIMESTAMP,
            cancel_reason = ?,
            cancel_feedback = ?,
            auto_renew = 0,
            updated_at = CURRENT_TIMESTAMP
        WHERE account_id = ?
      `,
      args: [reason, feedback, accountId]
    });

    res.json({
      success: true,
      message: 'Subscription cancellation scheduled. Your benefits remain active until the end of your current period.',
      current_period_ends_at: sub.current_period_ends_at,
      status: 'cancelling'
    });
  } catch (err) {
    console.error('Error cancelling subscription:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/billing/reactivate - Reverse pending cancellation
router.post('/reactivate', async (req, res) => {
  try {
    const accountId = getAccountId(req);

    await db.execute({
      sql: `
        UPDATE subscriptions
        SET status = 'active',
            cancelled_at = NULL,
            cancel_reason = NULL,
            cancel_feedback = NULL,
            auto_renew = 1,
            updated_at = CURRENT_TIMESTAMP
        WHERE account_id = ?
      `,
      args: [accountId]
    });

    res.json({
      success: true,
      message: 'Subscription reactivated! Auto-renew is back on.'
    });
  } catch (err) {
    console.error('Error reactivating subscription:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/billing/pause - Pause subscription for school term/holidays
router.post('/pause', async (req, res) => {
  try {
    const accountId = getAccountId(req);
    const { pause_months = 1, resume_date } = req.body;

    await db.execute({
      sql: `
        UPDATE subscriptions
        SET auto_renew = 0,
            cancel_reason = 'Seasonal Pause',
            cancel_feedback = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE account_id = ?
      `,
      args: [`Paused for ${pause_months} month(s). Resume target: ${resume_date || 'next term'}`, accountId]
    });

    res.json({
      success: true,
      message: `Subscription paused for ${pause_months} month(s). Current access continues until period end.`
    });
  } catch (err) {
    console.error('Error pausing subscription:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

