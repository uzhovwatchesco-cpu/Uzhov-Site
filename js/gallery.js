// Автоматична галерея: показує фото з папки assets/project-one/<папка>/
// Фото називаються 01.jpg, 02.jpg, 03.jpg … (можна також .jpeg, .png, .webp).
// Нумерація має йти без пропусків. Нові фото з’являються після перетягування папки на Netlify.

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

export async function initGallery() {
  const box = document.getElementById('gallery');
  if (!box) return;

  const folder = box.dataset.folder;
  const base = `${document.body.dataset.root}assets/project-one/${folder}/`;
  const items = [];

  for (let i = 1; i <= 99; i++) {
    const number = String(i).padStart(2, '0');
    const url = await findImage(base, number);
    if (!url) break;
    items.push({ url, number });
  }

  box.innerHTML = '';

  if (items.length === 0) {
    const p = document.createElement('div');
    p.className = 'placeholder';
    p.textContent = 'Матеріали з’являться найближчим часом.';
    box.append(p);
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'grid';
  items.forEach(({ url, number }) => {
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
