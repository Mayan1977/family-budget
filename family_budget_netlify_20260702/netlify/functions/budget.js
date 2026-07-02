const SHEET_ID = process.env.GOOGLE_SHEET_ID || '1rzvWcCK4HT0y7Fo9WNxUzcw6zfXkBKDHazKOG271xZY';
const SERVICE_ACCOUNT_EMAIL = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
const PRIVATE_KEY = normalizePrivateKey(process.env.GOOGLE_PRIVATE_KEY || '');
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SHEETS_BASE = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}`;

let tokenCache = { token: null, expiresAt: 0 };

exports.handler = async (event) => {
  try {
    ensureConfig();
    if (event.httpMethod === 'OPTIONS') return json(200, {});

    if (event.httpMethod === 'GET') {
      const action = new URLSearchParams(event.queryStringParameters || {}).get('action') || 'data';
      if (action !== 'data') return json(400, { error: 'Unknown action' });
      return json(200, await getInitialData());
    }

    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      const payload = body.payload || {};
      if (body.action === 'addTransaction') return json(200, await addTransaction(payload));
      if (body.action === 'addFuture') return json(200, await addFuture(payload));
      if (body.action === 'updateGoal') return json(200, await updateGoal(payload));
      return json(400, { error: 'Unknown action' });
    }

    return json(405, { error: 'Method not allowed' });
  } catch (error) {
    return json(500, { error: error.message || 'Server error' });
  }
};

async function getInitialData() {
  const [dashboardValues, listsValues, goalsValues, recentValues] = await Promise.all([
    batchGet(['Dashboard!B3', 'Dashboard!B5', 'Dashboard!B8', 'Dashboard!D8', 'Dashboard!F8', 'Dashboard!H8', 'Dashboard!J8', 'Dashboard!L8']),
    getValues('Lists!A4:J19'),
    getValues('Goals!A6:J7'),
    getValues('Transactions!A6:L205'),
  ]);

  const flat = dashboardValues.valueRanges.map((range) => range.values?.[0]?.[0] || '');
  return {
    dashboard: {
      month: flat[0],
      status: flat[1],
      income: flat[2],
      fixed: flat[3],
      spending: flat[4],
      left: flat[5],
      future: flat[6],
      savings: flat[7],
    },
    lists: parseLists(listsValues.values || []),
    goals: parseGoals(goalsValues.values || []),
    recent: parseRecent(recentValues.values || []),
  };
}

async function addTransaction(payload) {
  const row = await firstBlankRow('Transactions', 6, 1, 205);
  const date = payload.date || isoDate();
  const amount = Number(payload.amount || 0);
  const currency = payload.currency || 'NIS';
  const formula = `=IF($H${row}="","",IF($I${row}="USD",$H${row}*'Setup'!$B$6,$H${row}))`;
  await updateValues(`Transactions!A${row}:L${row}`, [[
    date,
    payload.owner || 'Family / משפחה',
    payload.account || 'Cash / מזומן',
    payload.type || 'Expense / הוצאה',
    payload.category || 'Other',
    payload.descriptionEn || '',
    payload.descriptionHe || '',
    amount,
    currency,
    formula,
    payload.paid || 'Yes',
    payload.notes || '',
  ]]);
  return getInitialData();
}

async function addFuture(payload) {
  const row = await firstBlankRow('Future', 6, 1, 105);
  const date = payload.date || isoDate();
  const amount = Number(payload.amount || 0);
  const currency = payload.currency || 'NIS';
  const formula = `=IF($F${row}="","",IF($G${row}="USD",$F${row}*'Setup'!$B$6,$F${row}))`;
  await updateValues(`Future!A${row}:K${row}`, [[
    date,
    payload.category || 'Other',
    payload.descriptionEn || '',
    payload.descriptionHe || '',
    payload.owner || 'Family / משפחה',
    amount,
    currency,
    formula,
    payload.priority || 'Medium / בינונית',
    payload.status || 'Planned / מתוכנן',
    payload.notes || '',
  ]]);
  return getInitialData();
}

async function updateGoal(payload) {
  const row = Number(payload.goalRow || 6);
  const existing = (await getValues(`Goals!C${row}:F${row}`)).values?.[0] || [];
  const next = [
    payload.target === '' ? existing[0] : Number(payload.target || 0),
    payload.current === '' ? existing[1] : Number(payload.current || 0),
    payload.monthly === '' ? existing[2] : Number(payload.monthly || 0),
    payload.targetDate || existing[3] || '',
  ];
  await updateValues(`Goals!C${row}:F${row}`, [next]);
  return getInitialData();
}

async function firstBlankRow(sheetName, startRow, columnNumber, maxRow) {
  const col = columnLetter(columnNumber);
  const result = await getValues(`${sheetName}!${col}${startRow}:${col}${maxRow}`);
  const rows = result.values || [];
  for (let i = 0; i <= maxRow - startRow; i += 1) {
    if (!rows[i] || !rows[i][0]) return startRow + i;
  }
  return maxRow + 1;
}

function parseLists(rows) {
  return {
    categories: compact(rows.map((row) => row[0])),
    owners: compact(rows.map((row) => row[3])),
    accounts: compact(rows.map((row) => row[4])),
    types: compact(rows.map((row) => row[5])),
    currencies: compact(rows.map((row) => row[6])),
    statuses: compact(rows.map((row) => row[7])),
    priorities: compact(rows.map((row) => row[9])),
  };
}

function parseGoals(rows) {
  return rows.map((row, index) => ({
    rowNumber: 6 + index,
    goalEn: row[0] || '',
    goalHe: row[1] || '',
    target: row[2] || '',
    current: row[3] || '',
    monthly: row[4] || '',
    targetDate: row[5] || '',
    progress: row[6] || '',
    remaining: row[7] || '',
    months: row[8] || '',
    status: row[9] || '',
  })).filter((goal) => goal.goalEn || goal.goalHe);
}

function parseRecent(rows) {
  return rows
    .filter((row) => row[0])
    .slice(-10)
    .reverse()
    .map((row) => ({
      date: row[0] || '',
      owner: row[1] || '',
      type: row[3] || '',
      category: row[4] || '',
      description: row[5] || row[6] || row[11] || '',
      amount: row[9] || row[7] || '',
    }));
}

function compact(values) {
  return values.filter((value) => value !== undefined && value !== null && String(value).trim() !== '');
}

async function getValues(range) {
  const url = `${SHEETS_BASE}/values/${encodeURIComponent(range)}?valueRenderOption=FORMATTED_VALUE`;
  return sheetsFetch(url);
}

async function batchGet(ranges) {
  const params = ranges.map((range) => `ranges=${encodeURIComponent(range)}`).join('&');
  return sheetsFetch(`${SHEETS_BASE}/values:batchGet?${params}&valueRenderOption=FORMATTED_VALUE`);
}

async function updateValues(range, values) {
  const url = `${SHEETS_BASE}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;
  return sheetsFetch(url, {
    method: 'PUT',
    body: JSON.stringify({ range, majorDimension: 'ROWS', values }),
  });
}

async function sheetsFetch(url, options = {}) {
  const token = await getAccessToken();
  const response = await fetch(url, {
    ...options,
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || `Google Sheets request failed: ${response.status}`);
  }
  return data;
}

async function getAccessToken() {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt - 60000) return tokenCache.token;
  const assertion = await createJwt();
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error_description || data.error || 'Could not authorize Google service account');
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000,
  };
  return tokenCache.token;
}

async function createJwt() {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const claim = {
    iss: SERVICE_ACCOUNT_EMAIL,
    scope: 'https://www.googleapis.com/auth/spreadsheets',
    aud: TOKEN_URL,
    exp: now + 3600,
    iat: now,
  };
  const unsigned = `${base64Url(JSON.stringify(header))}.${base64Url(JSON.stringify(claim))}`;
  const crypto = require('crypto');
  const signature = crypto.createSign('RSA-SHA256').update(unsigned).sign(PRIVATE_KEY);
  return `${unsigned}.${base64Url(signature)}`;
}

function base64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function normalizePrivateKey(key) {
  return key.replace(/^"|"$/g, '').replace(/\\n/g, '\n');
}

function ensureConfig() {
  if (!SHEET_ID) throw new Error('Missing GOOGLE_SHEET_ID');
  if (!SERVICE_ACCOUNT_EMAIL) throw new Error('Missing GOOGLE_SERVICE_ACCOUNT_EMAIL');
  if (!PRIVATE_KEY) throw new Error('Missing GOOGLE_PRIVATE_KEY');
}

function columnLetter(number) {
  let result = '';
  let current = number;
  while (current > 0) {
    const mod = (current - 1) % 26;
    result = String.fromCharCode(65 + mod) + result;
    current = Math.floor((current - mod) / 26);
  }
  return result;
}

function isoDate() {
  return new Date().toISOString().slice(0, 10);
}

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
    body: JSON.stringify(body),
  };
}
