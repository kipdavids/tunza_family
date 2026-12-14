/**
 * Safaricom Daraja 2.0 API Service for Tunza
 * Supports both Sandbox (for developer testing) and Production (when approved).
 */
const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const MPESA_ENV = process.env.MPESA_ENV || 'sandbox';
const IS_PRODUCTION = MPESA_ENV.toLowerCase() === 'production';

// Daraja API Base URLs
const BASE_URL = IS_PRODUCTION
  ? 'https://api.safaricom.co.ke'
  : 'https://sandbox.safaricom.co.ke';

// Default Safaricom Sandbox credentials (for immediate local development testing)
// User can override these in .env when Safaricom approves live credentials
const CONSUMER_KEY = process.env.MPESA_CONSUMER_KEY || 'sandbox_consumer_key_placeholder';
const CONSUMER_SECRET = process.env.MPESA_CONSUMER_SECRET || 'sandbox_consumer_secret_placeholder';
const SHORTCODE = process.env.MPESA_SHORTCODE || '174379'; // 174379 is standard Safaricom Lipa Na M-Pesa Sandbox Paybill
const PASSKEY = process.env.MPESA_PASSKEY || 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919'; // Safaricom public sandbox passkey
const CALLBACK_URL = process.env.MPESA_CALLBACK_URL || 'https://tunza-topaz.vercel.app/api/mpesa/callback';

/**
 * Standardize phone numbers to Safaricom format: 2547XXXXXXXX or 2541XXXXXXXX
 */
function formatPhoneNumber(phone) {
  if (!phone) return null;
  let cleaned = String(phone).trim().replace(/[\s\-\+]/g, '');

  if (cleaned.startsWith('0')) {
    cleaned = '254' + cleaned.substring(1);
  } else if (cleaned.startsWith('7') || cleaned.startsWith('1')) {
    cleaned = '254' + cleaned;
  }
  return cleaned;
}

/**
 * Generate M-Pesa Timestamp in format YYYYMMDDHHmmss
 */
function getTimestamp() {
  const date = new Date();
  const YYYY = date.getFullYear();
  const MM = String(date.getMonth() + 1).padStart(2, '0');
  const DD = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${YYYY}${MM}${DD}${hh}${mm}${ss}`;
}

/**
 * Generate Daraja Password: base64(Shortcode + Passkey + Timestamp)
 */
function generatePassword(shortcode, passkey, timestamp) {
  const raw = `${shortcode}${passkey}${timestamp}`;
  return Buffer.from(raw).toString('base64');
}

/**
 * Obtain OAuth Access Token from Safaricom Daraja API
 */
async function getAccessToken() {
  const auth = Buffer.from(`${CONSUMER_KEY}:${CONSUMER_SECRET}`).toString('base64');
  const url = `${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Basic ${auth}`
      }
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Daraja OAuth failed (${response.status}): ${errText}`);
    }

    const data = await response.json();
    return data.access_token;
  } catch (err) {
    console.error('M-Pesa getAccessToken error:', String(err.message || '').replace(/[\r\n]+/g, ' ').slice(0, 300));
    throw err;
  }
}

/**
 * Initiate Daraja STK Push (Lipa Na M-Pesa Online)
 */
async function initiateStkPush({ phoneNumber, amount, accountReference = 'TUNZA', transactionDesc = 'Tunza Subscription' }) {
  const formattedPhone = formatPhoneNumber(phoneNumber);
  if (!formattedPhone || formattedPhone.length !== 12) {
    throw new Error('Invalid Kenyan phone number. Format should be 07XXXXXXXX or 2547XXXXXXXX.');
  }

  const timestamp = getTimestamp();
  const password = generatePassword(SHORTCODE, PASSKEY, timestamp);

  let token = null;
  let isSimulated = false;

  // If running with placeholder keys, simulate safe sandbox response for UI preview
  if (CONSUMER_KEY.includes('placeholder')) {
    console.warn('⚠️ Using simulated Daraja response because API keys are pending Safaricom approval.');
    isSimulated = true;
    const checkoutReqId = 'ws_CO_SIM_' + Date.now();
    return {
      MerchantRequestID: 'MR_SIM_' + crypto.randomInt(100000),
      CheckoutRequestID: checkoutReqId,
      ResponseCode: '0',
      ResponseDescription: 'Success. Request accepted for processing (Simulated Sandbox).',
      CustomerMessage: 'Success. Request accepted for processing. Check your phone for M-Pesa PIN prompt.',
      is_simulated: true,
      phone_number: formattedPhone,
      amount: Number(amount)
    };
  }

  token = await getAccessToken();

  const url = `${BASE_URL}/mpesa/stkpush/v1/processrequest`;
  const payload = {
    BusinessShortCode: SHORTCODE,
    Password: password,
    Timestamp: timestamp,
    TransactionType: 'CustomerPayBillOnline',
    Amount: Math.round(Number(amount)),
    PartyA: formattedPhone,
    PartyB: SHORTCODE,
    PhoneNumber: formattedPhone,
    CallBackURL: CALLBACK_URL,
    AccountReference: accountReference.substring(0, 12),
    TransactionDesc: transactionDesc.substring(0, 13)
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  if (data.ResponseCode !== '0') {
    throw new Error(data.errorMessage || data.ResponseDescription || 'STK Push failed to initiate');
  }

  return {
    ...data,
    phone_number: formattedPhone,
    amount: Number(amount),
    is_simulated: false
  };
}

/**
 * Query STK Push Transaction Status
 */
async function queryStkStatus(checkoutRequestId) {
  if (checkoutRequestId.startsWith('ws_CO_SIM_')) {
    return {
      ResponseCode: '0',
      ResponseDescription: 'The service request has been accepted successfully (Simulated)',
      ResultCode: '0',
      ResultDesc: 'The service request is processed successfully.'
    };
  }

  const token = await getAccessToken();
  const timestamp = getTimestamp();
  const password = generatePassword(SHORTCODE, PASSKEY, timestamp);

  const url = `${BASE_URL}/mpesa/stkpushquery/v1/query`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      BusinessShortCode: SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId
    })
  });

  return await response.json();
}

module.exports = {
  formatPhoneNumber,
  getAccessToken,
  initiateStkPush,
  queryStkStatus,
  MPESA_CONFIG: {
    env: MPESA_ENV,
    shortcode: SHORTCODE,
    callbackUrl: CALLBACK_URL,
    isProduction: IS_PRODUCTION,
    isConfigured: !CONSUMER_KEY.includes('placeholder')
  }
};
