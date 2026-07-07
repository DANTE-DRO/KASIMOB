// ==============================================
// KASIMOB - M-Pesa Daraja API (STK Push)
// ==============================================
const express = require('express');
const router = express.Router();
const axios = require('axios');
const db = require('../db');

const MPESA_ENV = process.env.MPESA_ENV || 'sandbox';
const BASE_URL = MPESA_ENV === 'production'
  ? 'https://api.safaricom.co.ke'
  : 'https://sandbox.safaricom.co.ke';

const CONSUMER_KEY = process.env.MPESA_CONSUMER_KEY;
const CONSUMER_SECRET = process.env.MPESA_CONSUMER_SECRET;
const SHORTCODE = process.env.MPESA_SHORTCODE || '174379';
const PASSKEY = process.env.MPESA_PASSKEY || 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919';
const CALLBACK_URL = process.env.MPESA_CALLBACK_URL || 'https://example.com/api/mpesa/callback';

// ---------- Utils ----------
function normalizePhone(phone) {
  let p = String(phone || '').replace(/\D/g, '');
  if (p.startsWith('0') && p.length === 10) p = '254' + p.slice(1);
  if (p.startsWith('7') && p.length === 9) p = '254' + p;
  if (p.startsWith('254') && p.length === 12) return p;
  return p;
}

async function getAccessToken() {
  const auth = Buffer.from(`${CONSUMER_KEY}:${CONSUMER_SECRET}`).toString('base64');
  const r = await axios.get(`${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
    timeout: 15000
  });
  return r.data.access_token;
}

function getTimestamp() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

// ---------- POST /api/mpesa/stkpush ----------
router.post('/stkpush', async (req, res) => {
  try {
    const { phone, amount, order_id } = req.body;
    if (!phone || !amount || !order_id) return res.status(400).json({ error: 'phone, amount, order_id required' });

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(order_id);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const cleanPhone = normalizePhone(phone);
    if (!/^254\d{9}$/.test(cleanPhone)) return res.status(400).json({ error: 'Invalid Kenyan phone number' });

    // Sandbox requires integer amounts and minimum 1
    const finalAmount = Math.max(1, Math.round(Number(amount)));

    const token = await getAccessToken();
    const timestamp = getTimestamp();
    const password = Buffer.from(`${SHORTCODE}${PASSKEY}${timestamp}`).toString('base64');

    const payload = {
      BusinessShortCode: SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: finalAmount,
      PartyA: cleanPhone,
      PartyB: SHORTCODE,
      PhoneNumber: cleanPhone,
      CallBackURL: CALLBACK_URL,
      AccountReference: order.order_number,
      TransactionDesc: `KASIMOB Order ${order.order_number}`
    };

    const r = await axios.post(`${BASE_URL}/mpesa/stkpush/v1/processrequest`, payload, {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 20000
    });

    // Store pending transaction
    db.prepare(`INSERT INTO mpesa_transactions
      (order_id, checkout_request_id, merchant_request_id, phone, amount)
      VALUES (?, ?, ?, ?, ?)`).run(
      order_id, r.data.CheckoutRequestID, r.data.MerchantRequestID, cleanPhone, finalAmount
    );

    db.prepare('UPDATE orders SET mpesa_checkout_id = ?, payment_status = ? WHERE id = ?')
      .run(r.data.CheckoutRequestID, 'processing', order_id);

    res.json({ success: true, message: 'STK Push sent. Check your phone.', data: r.data });
  } catch (err) {
    console.error('STK Push error:', err.response?.data || err.message);
    res.status(500).json({ error: 'STK Push failed', details: err.response?.data || err.message });
  }
});

// ---------- POST /api/mpesa/callback ----------
router.post('/callback', (req, res) => {
  console.log('📞 M-Pesa callback:', JSON.stringify(req.body, null, 2));
  try {
    const stk = req.body?.Body?.stkCallback;
    if (!stk) return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });

    const checkoutId = stk.CheckoutRequestID;
    const resultCode = stk.ResultCode;
    const resultDesc = stk.ResultDesc;

    let receipt = null, transDate = null, amount = null;
    if (resultCode === 0 && stk.CallbackMetadata?.Item) {
      for (const item of stk.CallbackMetadata.Item) {
        if (item.Name === 'MpesaReceiptNumber') receipt = item.Value;
        if (item.Name === 'TransactionDate') transDate = String(item.Value);
        if (item.Name === 'Amount') amount = item.Value;
      }
    }

    db.prepare(`UPDATE mpesa_transactions SET
      mpesa_receipt = ?, transaction_date = ?, result_code = ?, result_desc = ?, raw_callback = ?
      WHERE checkout_request_id = ?`).run(receipt, transDate, resultCode, resultDesc, JSON.stringify(req.body), checkoutId);

    const tx = db.prepare('SELECT * FROM mpesa_transactions WHERE checkout_request_id = ?').get(checkoutId);
    if (tx?.order_id) {
      if (resultCode === 0) {
        db.prepare(`UPDATE orders SET payment_status = 'paid', mpesa_receipt = ?, order_status = 'confirmed', updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
          .run(receipt, tx.order_id);
      } else {
        db.prepare(`UPDATE orders SET payment_status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
          .run(tx.order_id);
      }
    }

    res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch (err) {
    console.error('Callback error:', err);
    res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }
});

// ---------- GET /api/mpesa/status/:checkoutId ----------
router.get('/status/:checkoutId', (req, res) => {
  const tx = db.prepare('SELECT * FROM mpesa_transactions WHERE checkout_request_id = ?').get(req.params.checkoutId);
  if (!tx) return res.status(404).json({ error: 'Not found' });
  const order = tx.order_id ? db.prepare('SELECT order_number, payment_status, order_status FROM orders WHERE id = ?').get(tx.order_id) : null;
  res.json({ transaction: tx, order });
});

// ---------- POST /api/mpesa/query (STK query) ----------
router.post('/query', async (req, res) => {
  try {
    const { checkout_request_id } = req.body;
    if (!checkout_request_id) return res.status(400).json({ error: 'checkout_request_id required' });

    const token = await getAccessToken();
    const timestamp = getTimestamp();
    const password = Buffer.from(`${SHORTCODE}${PASSKEY}${timestamp}`).toString('base64');

    const r = await axios.post(`${BASE_URL}/mpesa/stkpushquery/v1/query`, {
      BusinessShortCode: SHORTCODE, Password: password, Timestamp: timestamp,
      CheckoutRequestID: checkout_request_id
    }, { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 });

    res.json(r.data);
  } catch (err) {
    res.status(500).json({ error: err.response?.data || err.message });
  }
});

module.exports = router;
