const express = require('express');
const router = express.Router();
const { db } = require('../db');
const { initiateStkPush, queryStkStatus, MPESA_CONFIG } = require('../services/mpesa');

// GET /api/mpesa/config - Get current M-Pesa setup status (safe, no secrets exposed)
router.get('/config', (req, res) => {
  res.json({
    status: 'ready',
    environment: MPESA_CONFIG.env,
    shortcode: MPESA_CONFIG.shortcode,
    callback_url: MPESA_CONFIG.callbackUrl,
    is_live_ready: MPESA_CONFIG.isConfigured,
    message: MPESA_CONFIG.isConfigured
      ? 'Daraja API credentials active.'
      : 'Ready for live credentials. Using sandbox simulator until Daraja consent is granted.'
  });
});

// POST /api/mpesa/stkpush - Trigger Lipa Na M-Pesa STK Push
router.post('/stkpush', async (req, res) => {
  try {
    const { phone_number, plan_id = 'monthly' } = req.body;
    const account_id = req.session?.role === 'parent' ? req.session.account_id : null;
    if (!account_id) return res.status(401).json({ error: 'A signed-in parent is required.' });

    if (!phone_number) {
      return res.status(400).json({ error: 'Phone number is required (e.g. 0712345678 or 254712345678)' });
    }

    // Determine amount based on plan
    let amount = 600;
    let desc = 'Tunza Monthly';
    if (plan_id === 'annual_limited' || plan_id === 'annual') {
      amount = 6000;
      desc = 'Tunza Annual Limited';
    }

    // Fetch plan from DB if exists
    const planRes = await db.execute({
      sql: `SELECT * FROM plans WHERE id = ?`,
      args: [plan_id]
    });
    if (planRes.rows.length > 0) {
      amount = planRes.rows[0].price_kes;
      desc = planRes.rows[0].name.substring(0, 13);
    }

    const stkResult = await initiateStkPush({
      phoneNumber: phone_number,
      amount,
      accountReference: 'TUNZA',
      transactionDesc: desc
    });

    // Save transaction to DB
    await db.execute({
      sql: `
        INSERT OR REPLACE INTO mpesa_transactions
        (checkout_request_id, merchant_request_id, account_id, phone_number, amount_kes, plan_id, status, result_desc)
        VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
      `,
      args: [
        stkResult.CheckoutRequestID,
        stkResult.MerchantRequestID || null,
        account_id,
        stkResult.phone_number,
        amount,
        plan_id,
        stkResult.CustomerMessage || 'Pending PIN Entry'
      ]
    });

    res.json({
      success: true,
      message: stkResult.CustomerMessage || 'STK Push sent. Check your phone to enter your M-Pesa PIN.',
      checkout_request_id: stkResult.CheckoutRequestID,
      merchant_request_id: stkResult.MerchantRequestID,
      amount,
      phone_number: stkResult.phone_number,
      is_simulated: stkResult.is_simulated
    });
  } catch (err) {
    console.error('Error initiating M-Pesa STK Push:', String(err.message || '').replace(/[\r\n]+/g, ' ').slice(0, 300));
    res.status(500).json({ error: 'Could not start the M-Pesa payment. Please try again.' });
  }
});

// POST /api/mpesa/callback - Webhook endpoint for Safaricom Daraja IPN
router.post('/callback', async (req, res) => {
  try {
    const callbackData = req.body;
    console.log('📬 Daraja Callback Received:', JSON.stringify(callbackData, null, 2));

    const stkCallback = callbackData?.Body?.stkCallback;
    if (!stkCallback) {
      return res.status(200).json({ result: 'Invalid callback format, acknowledged' });
    }

    const checkoutReqId = stkCallback.CheckoutRequestID;
    const merchantReqId = stkCallback.MerchantRequestID;
    const resultCode = stkCallback.ResultCode;
    const resultDesc = stkCallback.ResultDesc;

    let receiptNumber = null;
    let amount = null;
    let phoneNumber = null;

    if (resultCode === 0 && stkCallback.CallbackMetadata?.Item) {
      for (const item of stkCallback.CallbackMetadata.Item) {
        if (item.Name === 'MpesaReceiptNumber') receiptNumber = item.Value;
        if (item.Name === 'Amount') amount = item.Value;
        if (item.Name === 'PhoneNumber') phoneNumber = item.Value;
      }
    }

    const newStatus = resultCode === 0 ? 'success' : 'failed';

    await db.execute({
      sql: `
        UPDATE mpesa_transactions
        SET status = ?,
            result_code = ?,
            result_desc = ?,
            mpesa_receipt_number = ?,
            raw_callback = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE checkout_request_id = ?
      `,
      args: [
        newStatus,
        resultCode,
        resultDesc,
        receiptNumber,
        JSON.stringify(callbackData),
        checkoutReqId
      ]
    });

    // If successful, activate plan on the account and generate invoice
    if (resultCode === 0) {
      const txRes = await db.execute({
        sql: `SELECT account_id, plan_id, amount_kes FROM mpesa_transactions WHERE checkout_request_id = ?`,
        args: [checkoutReqId]
      });

      if (txRes.rows.length > 0) {
        const tx = txRes.rows[0];
        await activateSubscriptionAndInvoice(tx.account_id, tx.plan_id, receiptNumber, tx.amount_kes);
        console.log(`ðŸŽ‰ M-Pesa payment activated! Account ${tx.account_id} upgraded to plan ${tx.plan_id}. Receipt: ${receiptNumber}`);
      }
    }

    // Safaricom expects a 200 OK acknowledgment
    res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch (err) {
    console.error('Error handling M-Pesa callback:', err.message);
    res.status(200).json({ ResultCode: 0, ResultDesc: 'Error recorded' });
  }
});

// Helper function to activate subscription, set valid duration, generate invoice, and wake dormant profiles
async function activateSubscriptionAndInvoice(accountId, planId, receiptNumber, amountKes) {
  const isAnnual = planId === 'annual' || planId === 'annual_limited';
  const durationDays = isAnnual ? 365 : 30;
  const now = new Date();
  const periodEnd = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString();
  const periodStart = now.toISOString();

  // 1. Update or Insert Subscription
  await db.execute({
    sql: `
      INSERT INTO subscriptions (
        account_id, plan_id, status, current_period_started_at, current_period_ends_at, mpesa_receipt, auto_renew, updated_at
      )
      VALUES (?, ?, 'active', ?, ?, ?, 1, CURRENT_TIMESTAMP)
      ON CONFLICT(account_id) DO UPDATE SET
        plan_id = excluded.plan_id,
        status = 'active',
        current_period_started_at = excluded.current_period_started_at,
        current_period_ends_at = excluded.current_period_ends_at,
        mpesa_receipt = excluded.mpesa_receipt,
        cancelled_at = NULL,
        cancel_reason = NULL,
        cancel_feedback = NULL,
        auto_renew = 1,
        updated_at = CURRENT_TIMESTAMP
    `,
    args: [accountId, planId, periodStart, periodEnd, receiptNumber]
  });

  // 2. Also update users table plan_id if user belongs to account
  await db.execute({
    sql: `UPDATE users SET plan_id = ? WHERE account_id = ?`,
    args: [planId, accountId]
  });

  // 3. Generate Invoice
  const invoiceId = 'inv_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
  const ym = now.toISOString().slice(0, 7).replace('-', '');
  const invoiceNumber = `TZ-INV-${ym}-${Math.floor(1000 + Math.random() * 9000)}`;

  await db.execute({
    sql: `
      INSERT INTO invoices (id, account_id, invoice_number, mpesa_receipt, amount_kes, plan_id, period_start, period_end, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'paid')
    `,
    args: [invoiceId, accountId, invoiceNumber, receiptNumber, amountKes || (isAnnual ? 6000 : 600), planId, periodStart, periodEnd]
  });

  // 4. Wake up any dormant_locked profiles on this account
  await db.execute({
    sql: `UPDATE profiles SET status = 'active' WHERE account_id = ? AND status = 'dormant_locked'`,
    args: [accountId]
  });

  return { invoiceNumber, periodEnd };
}

// GET /api/mpesa/status/:checkoutRequestId - Poll transaction status from frontend
router.get('/status/:checkoutRequestId', async (req, res) => {
  try {
    const { checkoutRequestId } = req.params;

    const result = await db.execute({
      sql: `SELECT * FROM mpesa_transactions WHERE checkout_request_id = ?`,
      args: [checkoutRequestId]
    });

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    const tx = result.rows[0];
    if (!req.session?.account_id || tx.account_id !== req.session.account_id || req.session.role === 'kid') {
      return res.status(404).json({ error: 'Transaction not found.' });
    }
    res.json({
      checkout_request_id: tx.checkout_request_id,
      status: tx.status,
      amount_kes: tx.amount_kes,
      phone_number: tx.phone_number,
      plan_id: tx.plan_id,
      mpesa_receipt_number: tx.mpesa_receipt_number,
      result_desc: tx.result_desc,
      updated_at: tx.updated_at
    });
  } catch (err) {
    console.error('Error fetching M-Pesa status:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/mpesa/simulate-confirm - Instant sandbox confirmation helper for testing
router.post('/simulate-confirm', async (req, res) => {
  try {
    if (!req.session?.account_id || req.session.role !== 'parent') return res.status(401).json({ error: 'A signed-in parent is required.' });
    const { checkout_request_id } = req.body;
    if (!checkout_request_id) {
      return res.status(400).json({ error: 'checkout_request_id required' });
    }

    const receipt = 'SIM' + Math.random().toString(36).substring(2, 9).toUpperCase();

    await db.execute({
      sql: `
        UPDATE mpesa_transactions
        SET status = 'success',
            result_code = 0,
            result_desc = 'The service request is processed successfully (Simulated Sandbox).',
            mpesa_receipt_number = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE checkout_request_id = ? AND account_id = ?
      `,
      args: [receipt, checkout_request_id, req.session.account_id]
    });

    const txRes = await db.execute({
      sql: `SELECT account_id, plan_id, amount_kes FROM mpesa_transactions WHERE checkout_request_id = ? AND account_id = ?`,
      args: [checkout_request_id, req.session.account_id]
    });

    if (txRes.rows.length > 0) {
      const tx = txRes.rows[0];
      await activateSubscriptionAndInvoice(tx.account_id, tx.plan_id, receipt, tx.amount_kes);
    }

    res.json({
      success: true,
      message: 'Transaction confirmed successfully (Simulated).',
      receipt
    });
  } catch (err) {
    console.error('Error simulating M-Pesa confirmation:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

