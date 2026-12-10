// Питання про ім'я та привітання за ім'ям.
// Ім'я зберігається лише в браузері цього відвідувача (localStorage).
const NAME_KEY = 'uzhov_visitor_name';
const SKIP_KEY = 'uzhov_name_skipped';

function readStorage(key) {
  try { return localStorage.getItem(key) || ''; } catch { return ''; }
}
function writeStorage(key, value) {
  try { localStorage.setItem(key, value); } catch { /* приватний режим: нічого не робимо */ }
}
function readSession(key) {
  try { return sessionStorage.getItem(key) || ''; } catch { return ''; }
}
function writeSession(key, value) {
  try { sessionStorage.setItem(key, value); } catch { /* ігноруємо */ }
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

  const close = () => overlay.remove();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) return;
    writeStorage(NAME_KEY, name);
    close();
    onDone(name);
  });
  skip.addEventListener('click', () => {
    writeSession(SKIP_KEY, '1'); // запитаємо знову при наступному відкритті вкладки
    close();
  });
}

export function initAssistant() {
  const name = readStorage(NAME_KEY);

  if (name) {
    showToast(`Привіт, ${name}!`);
  } else if (!readSession(SKIP_KEY)) {
    askName((newName) => showToast(`Привіт, ${newName}!`));
  }
}
