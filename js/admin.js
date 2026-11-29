import { sb, initPage, getProfile } from './common.js';

initPage();

const denied = document.getElementById('denied');
const panel = document.getElementById('panel');
const who = document.getElementById('who');

const ROLE_LABEL = { owner: 'Власник', editor: 'Редактор', visitor: 'Відвідувач' };
const BUCKET = 'project-photos';
const FOLDERS = ['drafts', 'paper-drafts', 'paper-designs', '2d-models', '3d-models'];

function show(el, text, isError = false) {
  el.textContent = text;
  el.className = 'msg' + (isError ? ' error' : '');
}

function cell(content) {
  const td = document.createElement('td');
  if (typeof content === 'string') td.textContent = content;
  else td.append(content);
  return td;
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
  setupGallery();
}

/* ---------- Ролі (тільки owner) ---------- */

function setupRoles() {
  const f = document.getElementById('role-form');
  const m = document.getElementById('role-msg');

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = f.elements.email.value.trim().toLowerCase();
    const role = f.elements.role.value;

    const { error: e1 } = await sb
      .from('role_assignments')
      .upsert({ email, role, updated_at: new Date().toISOString() });
    if (e1) return show(m, 'Помилка: ' + e1.message, true);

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
    tr.append(
      cell(p.email),
      cell(ROLE_LABEL[p.role] || p.role),
      cell(new Date(p.created_at).toLocaleDateString('uk-UA'))
    );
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

    const del = document.createElement('button');
    del.className = 'small-btn';
    del.textContent = 'Видалити';
    del.addEventListener('click', async () => {
      if (!confirm(`Видалити новину «${n.title_uk}»?`)) return;
      await sb.from('news').delete().eq('id', n.id);
      loadNews();
    });

    tr.append(
      cell(n.title_uk),
      cell(new Date(n.published_at).toLocaleDateString('uk-UA')),
      cell(n.is_published ? 'Опубліковано' : 'Чернетка'),
      cell(del)
    );
    tbody.append(tr);
  });
}

/* ---------- Фото галереї (owner і editor) ---------- */

function setupGallery() {
  const f = document.getElementById('gallery-form');
  const m = document.getElementById('gallery-msg');
  const sel = document.getElementById('gallery-folder');

  FOLDERS.forEach(fd => {
    const o = document.createElement('option');
    o.value = fd;
    o.textContent = fd;
    sel.append(o);
  });
  sel.addEventListener('change', loadGallery);

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const files = [...f.elements.files.files];
    if (files.length === 0) return show(m, 'Оберіть хоча б один файл.', true);

    const folder = sel.value;
    const submit = f.querySelector('button[type="submit"]');
    submit.disabled = true;
    let done = 0;

    try {
      for (const file of files) {
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
        const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        show(m, `Завантаження ${done + 1} з ${files.length}…`);

        const { error: upErr } = await sb.storage
          .from(BUCKET)
          .upload(path, file, { cacheControl: '3600', contentType: file.type || undefined });
        if (upErr) throw new Error(upErr.message);

        const { data: pub } = sb.storage.from(BUCKET).getPublicUrl(path);
        const position = await nextPosition(folder);

        const { error: dbErr } = await sb.from('gallery_photos').insert({
          folder,
          storage_path: path,
          public_url: pub.publicUrl,
          position,
        });
        if (dbErr) throw new Error(dbErr.message);
        done++;
      }
      show(m, `Додано фото: ${done}. Відкрийте сторінку розділу з Ctrl+F5.`);
      f.reset();
      sel.value = folder;
    } catch (err) {
      show(m, 'Помилка: ' + err.message + (done ? ` (додано ${done})` : ''), true);
    } finally {
      submit.disabled = false;
      loadGallery();
    }
  });

  loadGallery();
}

async function nextPosition(folder) {
  const { data } = await sb
    .from('gallery_photos')
    .select('position')
    .eq('folder', folder)
    .order('position', { ascending: false })
    .limit(1);
  return data && data.length ? data[0].position + 1 : 1;
}

async function loadGallery() {
  const folder = document.getElementById('gallery-folder').value;
  const tbody = document.querySelector('#gallery-table tbody');
  const { data, error } = await sb
    .from('gallery_photos')
    .select('id, storage_path, public_url, position')
    .eq('folder', folder)
    .order('position', { ascending: true });

  tbody.innerHTML = '';
  if (error || !data) return;

  data.forEach(p => {
    const tr = document.createElement('tr');

    const img = document.createElement('img');
    img.src = p.public_url;
    img.alt = '';
    img.style.width = '90px';
    img.style.height = 'auto';

    const del = document.createElement('button');
    del.className = 'small-btn';
    del.textContent = 'Видалити';
    del.addEventListener('click', async () => {
      if (!confirm('Видалити це фото з сайту?')) return;
      await sb.storage.from(BUCKET).remove([p.storage_path]);
      await sb.from('gallery_photos').delete().eq('id', p.id);
      loadGallery();
    });

    tr.append(cell(img), cell(String(p.position)), cell(del));
    tbody.append(tr);
  });
}
