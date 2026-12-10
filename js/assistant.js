// Питання про ім'я та привітання: лише коли відвідувач прийшов з Google.
// Ім'я зберігається в браузері (localStorage). Один раз за вкладку (sessionStorage).
const NAME_KEY = 'uzhov_visitor_name';
const DONE_KEY = 'uzhov_greeting_done';

function store(kind, key, value) {
  try {
    const s = kind === 'local' ? localStorage : sessionStorage;
    if (value === undefined) return s.getItem(key) || '';
    s.setItem(key, value);
  } catch { /* приватний режим або заблоковано: просто нічого не зберігаємо */ }
  return value || '';
}

function cameFromGoogle() {
  try {
    const ref = document.referrer;
    if (!ref) return false;
    const host = new URL(ref).hostname;
    return /(^|\.)google\./.test(host);
  } catch { return false; }
}

function el(tag, attrs = {}, text = '') {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  if (text) node.textContent = text;
  return node;
}

function showToast(message) {
  const toast = el('div', { class: 'toast', role: 'status' }, message);
  document.body.append(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 600);
  }, 4000);
}

function askName(onDone) {
  const overlay = el('div', { class: 'name-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'name-title' });
  const box = el('div', { class: 'name-box' });
  const title = el('h3', { id: 'name-title' }, 'Як вас звати?');
  const form = el('form', { class: 'name-form' });
  const input = el('input', { type: 'text', maxlength: '40', placeholder: 'Ваше ім’я', autocomplete: 'given-name', required: '' });
  const row = el('div', { class: 'btn-row' });
  const ok = el('button', { type: 'submit', class: 'btn' }, 'Продовжити');
  const skip = el('button', { type: 'button', class: 'btn btn-ghost' }, 'Пропустити');

  row.append(ok, skip);
  form.append(input, row);
  box.append(title, form);
  overlay.append(box);
  document.body.append(overlay);
  input.focus();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) return;
    store('local', NAME_KEY, name);
    overlay.remove();
    onDone(name);
  });
  skip.addEventListener('click', () => overlay.remove());
}

export function initAssistant() {
  // Уже вітали в цій вкладці (перезавантаження сторінки) — нічого не робимо.
  if (store('session', DONE_KEY)) return;
  // Лише вхід із Google. Переходи між сторінками сайту й прямі заходи не вітають.
  if (!cameFromGoogle()) return;

  store('session', DONE_KEY, '1');
  const name = store('local', NAME_KEY);
  if (name) {
    showToast(`Привіт, ${name}!`);
  } else {
    askName((newName) => showToast(`Привіт, ${newName}!`));
  }
}
