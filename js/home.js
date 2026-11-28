import { sb } from './common.js';

const box = document.getElementById('news-box');

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}

// Показуємо найновіший опублікований запис із таблиці news
async function loadNews() {
  const { data, error } = await sb
    .from('news')
    .select('*')
    .eq('is_published', true)
    .order('published_at', { ascending: false })
    .limit(1);

  box.innerHTML = '';

  if (error || !data || data.length === 0) {
    box.append(el('p', 'muted', 'Скоро тут з’являться новини.'));
    return;
  }

  const n = data[0];
  const card = el('article', 'news-card reveal in');
  card.append(el('span', 'tag', new Date(n.published_at).toLocaleDateString('uk-UA')));
  card.append(el('h3', '', n.title_uk));
  if (n.body_uk) card.append(el('p', 'muted', n.body_uk));
  if (n.link) {
    const a = el('a', 'btn accent', 'Перейти');
    a.href = n.link;
    card.append(a);
  }
  box.append(card);
}

loadNews();
