import { sb, initPage, getProfile } from './common.js';

initPage();

const form = document.getElementById('auth-form');
const msg = document.getElementById('auth-msg');
const title = document.getElementById('auth-title');
const submit = document.getElementById('auth-submit');
const tabs = document.querySelectorAll('[data-mode]');
let mode = 'login';

function showMsg(text, isError = false) {
  msg.textContent = text;
  msg.className = 'msg' + (isError ? ' error' : '');
}

function setMode(m) {
  mode = m;
  tabs.forEach(t => t.classList.toggle('active', t.dataset.mode === m));
  title.textContent = m === 'login' ? 'Вхід' : 'Реєстрація';
  submit.textContent = m === 'login' ? 'Увійти' : 'Зареєструватися';
  showMsg('');
}

tabs.forEach(t => t.addEventListener('click', () => setMode(t.dataset.mode)));

// Якщо вже увійшли, одразу ведемо далі
const existing = await getProfile();
if (existing) {
  if (['owner', 'editor'].includes(existing.role)) {
    location.href = 'admin.html';
  } else {
    showMsg(`Ви увійшли як ${existing.email}.`);
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = form.elements.email.value.trim().toLowerCase();
  const password = form.elements.password.value;
  submit.disabled = true;

  try {
    if (mode === 'register') {
      // Після підтвердження email користувач має повернутися на сторінку входу сайту
      const redirectTo = new URL('login.html', location.href).href;
      const { error } = await sb.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: redirectTo },
      });
      if (error) return showMsg('Помилка: ' + error.message, true);
      setMode('login');
      showMsg('Акаунт створено. Підтвердіть email за посиланням у листі, потім увійдіть.');
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return showMsg('Невірний email або пароль.', true);
      const profile = await getProfile();
      location.href = profile && ['owner', 'editor'].includes(profile.role) ? 'admin.html' : 'index.html';
    }
  } finally {
    submit.disabled = false;
  }
});
