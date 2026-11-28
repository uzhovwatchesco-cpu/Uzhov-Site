import { sb, initPage, getProfile } from './common.js';

initPage();

const denied = document.getElementById('denied');
const panel = document.getElementById('panel');
const who = document.getElementById('who');

const ROLE_LABEL = { owner: 'Власник', editor: 'Редактор', visitor: 'Відвідувач' };

function show(el, text, isError = false) {
  el.textContent = text;
  el.className = 'msg' + (isError ? ' error' : '');
}

const profile = await getProfile();

if (!profile) {
  location.href = 'login.html';
} else if (!['owner', 'editor'].includes(profile.role)) {
  denied.hidden = false;
} else {
  panel.hidden = false;
  who.textContent = `${profile.email} · ${ROLE_LABEL[profile.role]}`;
  if (profile.role === 'owner') {
    document.getElementById('roles-section').hidden = false;
    setupRoles();
    loadProfiles();
  }
  setupNews();
  loadNews();
}

/* ---------- Ролі (тільки owner) ---------- */

function setupRoles() {
  const f = document.getElementById('role-form');
  const m = document.getElementById('role-msg');

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = f.elements.email.value.trim().toLowerCase();
    const role = f.elements.role.value;

    // Запам'ятовуємо статус для майбутньої реєстрації з цим email
    const { error: e1 } = await sb
      .from('role_assignments')
      .upsert({ email, role, updated_at: new Date().toISOString() });
    if (e1) return show(m, 'Помилка: ' + e1.message, true);

    // Якщо людина вже зареєстрована, оновлюємо її статус одразу
    const { error: e2 } = await sb.from('profiles').update({ role }).eq('email', email);
    if (e2) return show(m, 'Помилка: ' + e2.message, true);

    show(m, `Статус для ${email}: ${ROLE_LABEL[role]}.`);
    f.reset();
    loadProfiles();
  });
}

async function loadProfiles() {
  const tbody = document.querySelector('#profiles-table tbody');
  const { data, error } = await sb
    .from('profiles')
    .select('email, role, created_at')
    .order('created_at', { ascending: false });

  tbody.innerHTML = '';
  if (error || !data) return;

  data.forEach(p => {
    const tr = document.createElement('tr');
    const cells = [
      p.email,
      ROLE_LABEL[p.role] || p.role,
      new Date(p.created_at).toLocaleDateString('uk-UA'),
    ];
    cells.forEach(text => {
      const td = document.createElement('td');
      td.textContent = text;
      tr.append(td);
    });
    tbody.append(tr);
  });
}

/* ---------- Новини (owner і editor) ---------- */

function setupNews() {
  const f = document.getElementById('news-form');
  const m = document.getElementById('news-msg');

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const row = {
      title_uk: f.elements.title_uk.value.trim(),
      body_uk: f.elements.body_uk.value.trim(),
      link: f.elements.link.value.trim(),
      is_published: f.elements.is_published.checked,
    };
    const { error } = await sb.from('news').insert(row);
    if (error) return show(m, 'Помилка: ' + error.message, true);

    show(m, 'Новину додано. Вона з’явиться на головній.');
    f.reset();
    f.elements.is_published.checked = true;
    loadNews();
  });
}

async function loadNews() {
  const tbody = document.querySelector('#news-table tbody');
  const { data, error } = await sb
    .from('news')
    .select('id, title_uk, published_at, is_published')
    .order('published_at', { ascending: false });

  tbody.innerHTML = '';
  if (error || !data) return;

  data.forEach(n => {
    const tr = document.createElement('tr');

    const tdTitle = document.createElement('td');
    tdTitle.textContent = n.title_uk;

    const tdDate = document.createElement('td');
    tdDate.textContent = new Date(n.published_at).toLocaleDateString('uk-UA');

    const tdState = document.createElement('td');
    tdState.textContent = n.is_published ? 'Опубліковано' : 'Чернетка';

    const tdAction = document.createElement('td');
    const del = document.createElement('button');
    del.className = 'small-btn';
    del.textContent = 'Видалити';
    del.addEventListener('click', async () => {
      if (!confirm(`Видалити новину «${n.title_uk}»?`)) return;
      await sb.from('news').delete().eq('id', n.id);
      loadNews();
    });
    tdAction.append(del);

    tr.append(tdTitle, tdDate, tdState, tdAction);
    tbody.append(tr);
  });
}
