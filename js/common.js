import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { initAssistant } from './assistant.js';
import { initSearch } from './search.js';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

// Кореневий шлях залежить від глибини сторінки: задається в <body data-root="...">
const root = document.body.dataset.root || './';

const NAV = [
  { href: '', label: 'Головна', key: 'home' },
  { href: 'models/', label: 'Models', key: 'models' },
  { href: 'concepts/', label: 'Concepts', key: 'concepts' },
  { href: 'programs/', label: 'Programs', key: 'programs' },
  { href: 'movements/', label: 'Movements', key: 'movements' },
];

export async function getProfile() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const { data } = await sb
    .from('profiles')
    .select('email, role')
    .eq('id', session.user.id)
    .maybeSingle();
  return data;
}

function renderHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;
  const active = document.body.dataset.page || '';
  header.className = 'site';
  header.innerHTML = `
    <div class="container site-inner">
      <a class="logo" href="${root}" aria-label="UZHOV"><img class="logo-mark" src="${root}assets/logo/rhino-black.png" alt="UZHOV"></a>
      <button class="search-toggle" type="button" aria-label="Пошук">Пошук</button>
      <button class="menu-toggle" type="button" aria-label="Меню" aria-expanded="false" aria-controls="main-nav">☰</button>
      <nav class="main" id="main-nav">
        ${NAV.map(n => `<a href="${root}${n.href}" class="${active === n.key ? 'active' : ''}">${n.label}</a>`).join('')}
        <a href="${root}login.html" id="auth-link">Вхід</a>
      </nav>
    </div>`;

  // Меню на телефоні: відкриття/закриття і закриття після вибору пункту
  const toggle = header.querySelector('.menu-toggle');
  const nav = header.querySelector('#main-nav');

  const setOpen = (open) => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? '✕' : '☰';
  };

  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
}

function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;
  footer.className = 'footer';
  const translateUrl = 'https://translate.google.com/translate?sl=uk&tl=en&u=' + encodeURIComponent(location.href);
  footer.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col">
          <img class="logo-mark footer-mark" src="${root}assets/logo/rhino-black.png" alt="UZHOV">
          <p>Labor solus ad astra ducit</p>
          <p>Механічні годинники, у яких важлива кожна деталь.</p>
        </div>
        <div class="footer-col">
          <h4>Розділи</h4>
          ${NAV.filter(n => n.href).map(n => `<a href="${root}${n.href}">${n.label}</a>`).join('')}
        </div>
        <div class="footer-col">
          <h4>Сайт</h4>
          <a href="${root}login.html">Вхід</a>
          <a href="${translateUrl}" target="_blank" rel="noopener">Read in English</a>
        </div>
      </div>
      <div class="footer-bottom">
        <p>© ${new Date().getFullYear()} UZHOV</p>
        <p>Labor solus ad astra ducit</p>
      </div>
    </div>`;
}

async function refreshAuthLink() {
  const link = document.getElementById('auth-link');
  if (!link) return;
  const profile = await getProfile();
  if (!profile) return;
  if (profile.role === 'owner' || profile.role === 'editor') {
    link.textContent = 'Адмін';
    link.href = root + 'admin.html';
  } else {
    link.textContent = 'Вийти';
    link.href = '#';
    link.addEventListener('click', async (e) => {
      e.preventDefault();
      await sb.auth.signOut();
      location.reload();
    });
  }
}

function setFavicon() {
  if (document.querySelector('link[rel="icon"]')) return;
  const link = document.createElement('link');
  link.rel = 'icon';
  link.type = 'image/png';
  link.href = (document.body.dataset.root || './') + 'assets/logo/favicon.png';
  document.head.append(link);
}

export function initPage() {
  setFavicon();
  renderHeader();
  renderFooter();
  refreshAuthLink();
  initAssistant();
  initSearch();
  const io = new IntersectionObserver(
    entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }),
    { threshold: 0.15 }
  );
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
}
