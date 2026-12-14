const express = require('express');
const router = express.Router();
const { db } = require('../db');

// GET /api/plans - List all active subscription plans with pricing in KES and feature flags
router.get('/', async (req, res) => {
  try {
    const result = await db.execute(`
      SELECT id, name, description, price_kes, original_price_kes, billing_cycle,
             discount_label, is_limited_offer, features, sort_order, is_active
      FROM plans
      WHERE is_active = 1
      ORDER BY sort_order ASC
    `);

    const plans = result.rows.map(row => {
      let parsedFeatures = {};
      try {
        parsedFeatures = typeof row.features === 'string' ? JSON.parse(row.features) : (row.features || {});
      } catch (e) {
        parsedFeatures = {};
      }

      return {
        ...row,
        price_formatted: row.price_kes === 0 ? 'Free' : `KES ${row.price_kes.toLocaleString()}`,
        original_price_formatted: row.original_price_kes ? `KES ${row.original_price_kes.toLocaleString()}` : null,
        savings_kes: row.original_price_kes && row.original_price_kes > row.price_kes ? row.original_price_kes - row.price_kes : 0,
        is_limited_offer: Boolean(row.is_limited_offer),
        features: parsedFeatures
      };
    });

    res.json(plans);
  } catch (err) {
    console.error('Error fetching plans:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/plans/system/features - List all system feature definitions
router.get('/system/features', async (req, res) => {
  try {
    const result = await db.execute(`
      SELECT key, name, description, category, value_type, default_value, created_at
      FROM feature_definitions
      ORDER BY category ASC, name ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching feature definitions:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/plans/system/features - Add a new feature definition to the system
router.post('/system/features', async (req, res) => {
  try {
    const { key, name, description, category, value_type, default_value } = req.body;
    if (!key || !name) {
      return res.status(400).json({ error: 'Feature key and name are required' });
    }

    const cleanKey = key.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');

    await db.execute({
      sql: `INSERT OR REPLACE INTO feature_definitions (key, name, description, category, value_type, default_value)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [cleanKey, name, description || '', category || 'general', value_type || 'boolean', default_value !== undefined ? String(default_value) : null]
    });

    res.json({
      success: true,
      message: `Feature '${cleanKey}' registered successfully.`,
      feature: { key: cleanKey, name, description, category, value_type, default_value }
    });
  } catch (err) {
    console.error('Error creating feature definition:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/plans/:id - Get details of a single plan
router.get('/:id', async (req, res) => {
  try {
    const result = await db.execute({
      sql: `SELECT * FROM plans WHERE id = ?`,
      args: [req.params.id]
    });

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    const plan = result.rows[0];
    let parsedFeatures = {};
    try {
      parsedFeatures = typeof plan.features === 'string' ? JSON.parse(plan.features) : (plan.features || {});
    } catch (e) {
      parsedFeatures = {};
    }

    res.json({
      ...plan,
      is_limited_offer: Boolean(plan.is_limited_offer),
      features: parsedFeatures
    });
  } catch (err) {
    console.error('Error fetching plan:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/plans/:id - Update plan pricing, details, and feature entitlements
router.put('/:id', async (req, res) => {
  try {
    const planId = req.params.id;
    const {
      name,
      description,
      price_kes,
      original_price_kes,
      billing_cycle,
      discount_label,
      is_limited_offer,
      features,
      is_active,
      sort_order
    } = req.body;

    const existingRes = await db.execute({
      sql: `SELECT * FROM plans WHERE id = ?`,
      args: [planId]
    });

    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: `Plan '${planId}' does not exist.` });
    }

    const existing = existingRes.rows[0];

    const updatedFeatures = features !== undefined
      ? (typeof features === 'string' ? features : JSON.stringify(features))
      : existing.features;

    await db.execute({
      sql: `
        UPDATE plans
        SET name = ?,
            description = ?,
            price_kes = ?,
            original_price_kes = ?,
            billing_cycle = ?,
            discount_label = ?,
            is_limited_offer = ?,
            features = ?,
            is_active = ?,
            sort_order = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      args: [
        name !== undefined ? name : existing.name,
        description !== undefined ? description : existing.description,
        price_kes !== undefined ? Number(price_kes) : existing.price_kes,
        original_price_kes !== undefined ? (original_price_kes !== null ? Number(original_price_kes) : null) : existing.original_price_kes,
        billing_cycle !== undefined ? billing_cycle : existing.billing_cycle,
        discount_label !== undefined ? discount_label : existing.discount_label,
        is_limited_offer !== undefined ? (is_limited_offer ? 1 : 0) : existing.is_limited_offer,
        updatedFeatures,
        is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
        sort_order !== undefined ? Number(sort_order) : existing.sort_order,
        planId
      ]
    });

    res.json({
      success: true,
      message: `Plan '${planId}' updated successfully.`
    });
  } catch (err) {
    console.error('Error updating plan:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/plans/:id/features - Add, toggle, or update a specific feature on a plan
router.post('/:id/features', async (req, res) => {
  try {
    const planId = req.params.id;
    const { key, value } = req.body;

    if (!key || value === undefined) {
      return res.status(400).json({ error: 'Feature key and value are required.' });
    }

    const existingRes = await db.execute({
      sql: `SELECT features FROM plans WHERE id = ?`,
      args: [planId]
    });

    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: `Plan '${planId}' not found.` });
    }

    let features = {};
    try {
      features = JSON.parse(existingRes.rows[0].features || '{}');
    } catch (e) {
      features = {};
    }

    features[key] = value;

    await db.execute({
      sql: `UPDATE plans SET features = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      args: [JSON.stringify(features), planId]
    });

    res.json({
      success: true,
      message: `Feature '${key}' set to ${JSON.stringify(value)} on plan '${planId}'.`,
      features
    });
  } catch (err) {
    console.error('Error modifying feature on plan:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/plans/:id/features/:featureKey - Remove a feature from a plan
router.delete('/:id/features/:featureKey', async (req, res) => {
  try {
    const { id: planId, featureKey } = req.params;

    const existingRes = await db.execute({
      sql: `SELECT features FROM plans WHERE id = ?`,
      args: [planId]
    });

    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: `Plan '${planId}' not found.` });
    }

    let features = {};
    try {
      features = JSON.parse(existingRes.rows[0].features || '{}');
    } catch (e) {
      features = {};
    }

    delete features[featureKey];

    await db.execute({
      sql: `UPDATE plans SET features = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      args: [JSON.stringify(features), planId]
    });

    res.json({
      success: true,
      message: `Feature '${featureKey}' removed from plan '${planId}'.`,
      features
    });
  } catch (err) {
    console.error('Error removing feature from plan:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/plans/start-trial - Start a 7-day free trial for a paid plan
router.post('/start-trial', async (req, res) => {
  try {
    const { plan_id = 'monthly' } = req.body;
    const account_id = req.session?.role === 'parent' ? req.session.account_id : null;
    if (!account_id) return res.status(401).json({ error: 'A signed-in parent is required.' });

    const trialDays = 7;
    const now = new Date();
    const trialEndsAt = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000).toISOString();

    await db.execute({
      sql: `
        INSERT INTO subscriptions (account_id, plan_id, status, trial_started_at, trial_ends_at, updated_at)
        VALUES (?, ?, 'trialing', CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(account_id) DO UPDATE SET
          plan_id = excluded.plan_id,
          status = 'trialing',
          trial_started_at = CURRENT_TIMESTAMP,
          trial_ends_at = excluded.trial_ends_at,
          updated_at = CURRENT_TIMESTAMP
      `,
      args: [account_id, plan_id, trialEndsAt]
    });

    res.json({
      success: true,
      message: `7-Day Free Trial activated for ${plan_id}.`,
      subscription: {
        account_id,
        plan_id,
        status: 'trialing',
        trial_ends_at: trialEndsAt,
        days_left: trialDays
      }
    });
  } catch (err) {
    console.error('Error starting trial:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/plans/subscription/:accountId - Get current subscription and trial status
router.get('/subscription/:accountId', async (req, res) => {
  try {
    const { accountId } = req.params;
    if (!req.session?.account_id || req.session.role === 'kid' || req.session.account_id !== accountId) {
      return res.status(404).json({ error: 'Subscription not found.' });
    }

    const result = await db.execute({
      sql: `SELECT * FROM subscriptions WHERE account_id = ?`,
      args: [accountId]
    });

    if (result.rows.length === 0) {
      return res.json({
        account_id: accountId,
        plan_id: 'free',
        status: 'free',
        is_trial_active: false,
        days_left: 0
      });
    }

    const sub = result.rows[0];
    let isTrialActive = false;
    let daysLeft = 0;

    if (sub.status === 'trialing' && sub.trial_ends_at) {
      const diffMs = new Date(sub.trial_ends_at) - new Date();
      if (diffMs > 0) {
        isTrialActive = true;
        daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
      } else {
        // Automatically demote expired trial
        await db.execute({
          sql: `UPDATE subscriptions SET status = 'expired', plan_id = 'free', updated_at = CURRENT_TIMESTAMP WHERE account_id = ?`,
          args: [accountId]
        });
        sub.status = 'expired';
        sub.plan_id = 'free';
      }
    }

    res.json({
      account_id: sub.account_id,
      plan_id: sub.plan_id,
      status: sub.status,
      is_trial_active: isTrialActive,
      trial_ends_at: sub.trial_ends_at,
      days_left: daysLeft
    });
  } catch (err) {
    console.error('Error getting subscription:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/plans/check-expiry - Background/system check to expire past-due trials
router.post('/check-expiry', async (req, res) => {
  try {
    const expiredRes = await db.execute(`
      UPDATE subscriptions
      SET status = 'expired',
          plan_id = 'free',
          updated_at = CURRENT_TIMESTAMP
      WHERE status = 'trialing'
        AND trial_ends_at < CURRENT_TIMESTAMP
    `);

    res.json({
      success: true,
      demoted_count: expiredRes.rowsAffected || 0
    });
  } catch (err) {
    console.error('Error checking trial expiry:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

