const i18n = {
  en: {
    title: 'Family Budget',
    tabDashboard: 'Dashboard',
    tabEntry: 'Add',
    tabFuture: 'Future',
    tabGoals: 'Goals',
    income: 'Income',
    fixed: 'Fixed',
    spending: 'Spending',
    left: 'Expected left',
    reviewMonth: 'Review month',
    recent: 'Recent entries',
    quickAdd: 'Quick add',
    plannedExpense: 'Planned expense',
    goalProgress: 'Goal progress',
    updateGoal: 'Update goal',
    date: 'Date',
    amount: 'Amount',
    type: 'Type',
    currency: 'Currency',
    category: 'Category',
    owner: 'Owner',
    account: 'Account',
    paid: 'Paid?',
    descriptionEn: 'Description EN',
    descriptionHe: 'Description HE',
    notes: 'Notes',
    save: 'Save',
    refresh: 'Refresh',
    priority: 'Priority',
    futureStatus: 'Status',
    saveFuture: 'Save planned expense',
    goal: 'Goal',
    target: 'Target NIS',
    current: 'Current saved',
    monthly: 'Monthly plan',
    targetDate: 'Target date',
    saveGoal: 'Update goal',
    loading: 'Loading...',
    saving: 'Saving...',
    saved: 'Saved.',
    noEntries: 'No entries yet.',
  },
  he: {
    title: 'תקציב משפחתי',
    tabDashboard: 'לוח בקרה',
    tabEntry: 'הוספה',
    tabFuture: 'עתידי',
    tabGoals: 'יעדים',
    income: 'הכנסה',
    fixed: 'קבועות',
    spending: 'הוצאות',
    left: 'יתרה צפויה',
    reviewMonth: 'חודש בדיקה',
    recent: 'פעולות אחרונות',
    quickAdd: 'הוספה מהירה',
    plannedExpense: 'הוצאה עתידית',
    goalProgress: 'התקדמות יעדים',
    updateGoal: 'עדכון יעד',
    date: 'תאריך',
    amount: 'סכום',
    type: 'סוג',
    currency: 'מטבע',
    category: 'קטגוריה',
    owner: 'אדם',
    account: 'חשבון',
    paid: 'שולם?',
    descriptionEn: 'תיאור באנגלית',
    descriptionHe: 'תיאור בעברית',
    notes: 'הערות',
    save: 'שמירה',
    refresh: 'רענון',
    priority: 'עדיפות',
    futureStatus: 'סטטוס',
    saveFuture: 'שמירת הוצאה עתידית',
    goal: 'יעד',
    target: 'יעד בשקלים',
    current: 'נחסך עד עכשיו',
    monthly: 'חיסכון חודשי',
    targetDate: 'תאריך יעד',
    saveGoal: 'עדכון יעד',
    loading: 'טוען...',
    saving: 'שומר...',
    saved: 'נשמר.',
    noEntries: 'אין פעולות עדיין.',
  },
};

let lang = 'en';
let state = null;

const $ = (id) => document.getElementById(id);

function today() {
  return new Date().toISOString().slice(0, 10);
}

function setLanguage(next) {
  lang = next;
  document.documentElement.lang = next;
  document.documentElement.dir = next === 'he' ? 'rtl' : 'ltr';
  $('enBtn').classList.toggle('active', next === 'en');
  $('heBtn').classList.toggle('active', next === 'he');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = i18n[next][el.dataset.i18n] || el.textContent;
  });
  if (state) render(state);
}

function setMessage(id, text, isError = false) {
  const el = $(id);
  el.textContent = text;
  el.classList.toggle('error', isError);
}

async function api(action, payload) {
  const options = payload
    ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, payload }) }
    : undefined;
  const response = await fetch(payload ? '/api/budget' : `/api/budget?action=${action}`, options);
  const data = await response.json();
  if (!response.ok || data.error) throw new Error(data.error || 'Request failed');
  return data;
}

function fillSelect(id, values) {
  const el = $(id);
  if (!el) return;
  el.innerHTML = '';
  values.forEach((value) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    el.appendChild(option);
  });
}

function render(data) {
  state = data;
  $('income').textContent = data.dashboard.income || '--';
  $('fixed').textContent = data.dashboard.fixed || '--';
  $('spending').textContent = data.dashboard.spending || '--';
  $('left').textContent = data.dashboard.left || '--';
  $('month').textContent = data.dashboard.month || '--';
  $('status').textContent = data.dashboard.status || '--';
  $('syncText').textContent = `${lang === 'he' ? 'סונכרן' : 'Synced'}: ${new Date().toLocaleString()}`;

  fillSelect('typeSelect', data.lists.types);
  fillSelect('currencySelect', data.lists.currencies);
  fillSelect('categorySelect', data.lists.categories);
  fillSelect('ownerSelect', data.lists.owners);
  fillSelect('accountSelect', data.lists.accounts);
  fillSelect('futureCategorySelect', data.lists.categories);
  fillSelect('futureOwnerSelect', data.lists.owners);
  fillSelect('futureCurrencySelect', data.lists.currencies);
  fillSelect('prioritySelect', data.lists.priorities);
  fillSelect('statusSelect', data.lists.statuses);

  const recentList = $('recentList');
  recentList.innerHTML = '';
  if (!data.recent.length) {
    recentList.innerHTML = `<div class="message">${i18n[lang].noEntries}</div>`;
  } else {
    data.recent.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'item';
      row.innerHTML = `<div><strong>${item.category || item.type}</strong><small>${item.date} · ${item.description || ''}</small></div><strong>${item.amount}</strong>`;
      recentList.appendChild(row);
    });
  }

  const goalsList = $('goalsList');
  const goalSelect = $('goalSelect');
  goalsList.innerHTML = '';
  goalSelect.innerHTML = '';
  data.goals.forEach((goal) => {
    const label = `${goal.goalEn} / ${goal.goalHe}`;
    const option = document.createElement('option');
    option.value = goal.rowNumber;
    option.textContent = label;
    goalSelect.appendChild(option);
    const row = document.createElement('div');
    row.className = 'item';
    row.innerHTML = `<div><strong>${label}</strong><small>${goal.progress} · ${goal.status}</small></div><strong>${goal.remaining}</strong>`;
    goalsList.appendChild(row);
  });
  syncGoalForm();
}

function numericValue(text) {
  return String(text || '').replace(/[^\d.-]/g, '');
}

function syncGoalForm() {
  if (!state) return;
  const form = $('goalForm');
  const selected = state.goals.find((goal) => String(goal.rowNumber) === String(form.goalRow.value)) || state.goals[0];
  if (!selected) return;
  form.target.value = numericValue(selected.target);
  form.current.value = numericValue(selected.current);
  form.monthly.value = numericValue(selected.monthly);
  form.targetDate.value = selected.targetDate || '';
}

function formPayload(form) {
  return Object.fromEntries(new FormData(form).entries());
}

async function refresh() {
  $('syncText').textContent = i18n[lang].loading;
  try {
    render(await api('data'));
  } catch (err) {
    $('syncText').textContent = err.message;
  }
}

document.querySelectorAll('.tab').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((el) => el.classList.remove('active'));
    document.querySelectorAll('.panel').forEach((el) => el.classList.remove('active'));
    button.classList.add('active');
    $(button.dataset.tab).classList.add('active');
  });
});

$('enBtn').addEventListener('click', () => setLanguage('en'));
$('heBtn').addEventListener('click', () => setLanguage('he'));
$('refreshBtn').addEventListener('click', refresh);
$('goalSelect').addEventListener('change', syncGoalForm);

$('transactionForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage('entryMsg', i18n[lang].saving);
  try {
    render(await api('addTransaction', formPayload(event.currentTarget)));
    event.currentTarget.reset();
    event.currentTarget.date.value = today();
    setMessage('entryMsg', i18n[lang].saved);
  } catch (err) {
    setMessage('entryMsg', err.message, true);
  }
});

$('futureForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage('futureMsg', i18n[lang].saving);
  try {
    render(await api('addFuture', formPayload(event.currentTarget)));
    event.currentTarget.reset();
    event.currentTarget.date.value = today();
    setMessage('futureMsg', i18n[lang].saved);
  } catch (err) {
    setMessage('futureMsg', err.message, true);
  }
});

$('goalForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage('goalMsg', i18n[lang].saving);
  try {
    render(await api('updateGoal', formPayload(event.currentTarget)));
    setMessage('goalMsg', i18n[lang].saved);
  } catch (err) {
    setMessage('goalMsg', err.message, true);
  }
});

document.querySelectorAll('input[type="date"]').forEach((input) => {
  input.value = today();
});

setLanguage('en');
refresh();
