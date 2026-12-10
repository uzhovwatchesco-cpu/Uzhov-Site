// Пошук по розділах сайту. Шукає за назвою та ключовими словами (українською й англійською).
const INDEX = [
  { title: 'Головна', path: '', keys: 'головна home uzhov бренд brand' },
  { title: 'Models', path: 'models/', keys: 'models моделі моделей проєкти проекти проекти' },
  { title: 'Uzhov Project One', path: 'models/project-one/', keys: 'uzhov project one проєкт проект проекты перший first 1' },
  { title: 'Uzhov Project One · 3D Models', path: 'models/project-one/3d-models.html', keys: '3d 3д 3d models 3д моделі тривимірні project one проєкт проект рендери blender' },
  { title: 'Uzhov Project One · 2D Models', path: 'models/project-one/2d-models.html', keys: '2d 2д 2d models 2д моделі креслення project one проєкт проект' },
  { title: 'Uzhov Project One · Paper Designs', path: 'models/project-one/paper-designs.html', keys: 'paper designs паперові дизайни дизайн project one проєкт проект' },
  { title: 'Uzhov Project One · Paper Drafts', path: 'models/project-one/paper-drafts.html', keys: 'paper drafts паперові скізи ескізи скизи project one проєкт проект' },
  { title: 'Uzhov Project One · Drafts', path: 'models/project-one/drafts.html', keys: 'drafts скізи ескізи скизи project one проєкт проект' },
  { title: 'Uzhov Project One · Movement', path: 'models/project-one/movement.html', keys: 'movement механізм miyota 82s0 project one проєкт проект' },
  { title: 'Concepts', path: 'concepts/', keys: 'concepts концепти концепт паперові' },
  { title: 'Programs', path: 'programs/', keys: 'programs програми inkscape freecad blender claude' },
  { title: 'Movements', path: 'movements/', keys: 'movements механізми механізм miyota 82s0 datasheet manual' },
  { title: 'Вхід', path: 'login.html', keys: 'вхід login реєстрація' },
];

function norm(s) {
  return s.toLowerCase().replace(/[·.,/\-]/g, ' ').replace(/\s+/g, ' ').trim();
}

// Повертає результати: спершу ті, де збігаються всі слова запиту, далі — ті, де хоча б одне.
export function search(query) {
  const tokens = norm(query).split(' ').filter(Boolean);
  if (!tokens.length) return [];
  const scored = INDEX.map(item => {
    const title = norm(item.title);
    const hay = `${title} ${norm(item.keys)}`;
    const matched = tokens.filter(t => hay.includes(t)).length;
    const titleHits = tokens.filter(t => title.includes(t)).length;
    return { item, matched, score: matched * 10 + titleHits };
  }).filter(r => r.matched > 0);
  scored.sort((a, b) => b.matched - a.matched || b.score - a.score);
  const full = scored.filter(r => r.matched === tokens.length);
  return (full.length ? full : scored).map(r => r.item);
}

function el(tag, attrs = {}, text = '') {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  if (text) node.textContent = text;
  return node;
}

export function initSearch() {
  const toggle = document.querySelector('.search-toggle');
  if (!toggle) return;
  const root = document.body.dataset.root || './';

  const overlay = el('div', { class: 'search-overlay', hidden: '', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Пошук' });
  const box = el('div', { class: 'search-box' });
  const top = el('div', { class: 'search-top' });
  const input = el('input', { type: 'search', placeholder: 'Наприклад: Project One 3D models', 'aria-label': 'Пошук по сайту', autocomplete: 'off' });
  const close = el('button', { type: 'button', class: 'search-close', 'aria-label': 'Закрити' }, '✕');
  const list = el('ul', { class: 'search-results' });

  top.append(input, close);
  box.append(top, list);
  overlay.append(box);
  document.body.append(overlay);

  const render = () => {
    list.textContent = '';
    const q = input.value.trim();
    if (!q) return;
    const results = search(q);
    if (!results.length) {
      list.append(el('li', { class: 'search-empty' }, 'Нічого не знайдено. Спробуйте інші слова.'));
      return;
    }
    results.forEach(r => {
      const li = el('li');
      const a = el('a', { href: root + r.path });
      a.textContent = r.title;
      li.append(a);
      list.append(li);
    });
  };

  const open = () => {
    overlay.hidden = false;
    input.value = '';
    list.textContent = '';
    setTimeout(() => input.focus(), 0);
  };
  const hide = () => { overlay.hidden = true; };

  toggle.addEventListener('click', open);
  close.addEventListener('click', hide);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) hide(); });
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide();
    if (e.key === 'Enter') {
      const first = list.querySelector('a');
      if (first) location.href = first.href;
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && overlay.hidden && !/input|textarea/i.test(document.activeElement.tagName)) {
      e.preventDefault();
      open();
    }
  });
}
