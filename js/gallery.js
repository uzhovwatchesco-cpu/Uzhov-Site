import { sb } from './common.js';

// Галерея: спершу фото зі старих файлів (01.jpg, 02.jpg …), потім фото, завантажені через адмінку.
const EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

function tryLoad(url) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(url);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function findImage(base, number) {
  for (const ext of EXTENSIONS) {
    const url = await tryLoad(`${base}${number}.${ext}`);
    if (url) return url;
  }
  return null;
}

async function loadLegacy(base) {
  const items = [];
  for (let i = 1; i <= 99; i++) {
    const number = String(i).padStart(2, '0');
    const url = await findImage(base, number);
    if (!url) break;
    items.push(url);
  }
  return items;
}

async function loadUploaded(folder) {
  const { data, error } = await sb
    .from('gallery_photos')
    .select('public_url, position')
    .eq('folder', folder)
    .order('position', { ascending: true });
  if (error || !data) return [];
  return data.map(p => p.public_url);
}

export async function initGallery() {
  const box = document.getElementById('gallery');
  if (!box) return;

  const folder = box.dataset.folder;
  const base = `${document.body.dataset.root}assets/project-one/${folder}/`;

  const [legacy, uploaded] = await Promise.all([loadLegacy(base), loadUploaded(folder)]);
  const urls = [...legacy, ...uploaded];

  box.innerHTML = '';

  if (urls.length === 0) {
    const p = document.createElement('div');
    p.className = 'placeholder';
    p.textContent = 'Матеріали з’являться найближчим часом.';
    box.append(p);
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'grid';
  urls.forEach((url, i) => {
    const number = String(i + 1).padStart(2, '0');
    const fig = document.createElement('figure');
    fig.className = 'figure reveal in';
    const img = document.createElement('img');
    img.src = url;
    img.alt = `Фото ${number}`;
    const cap = document.createElement('figcaption');
    cap.textContent = `Фото ${number}`;
    fig.append(img, cap);
    grid.append(fig);
  });
  box.append(grid);
}
