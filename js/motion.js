// Анімації на Motion (motion.dev). Підключається з CDN, без збірки.
// Якщо CDN недоступний, спрацьовує запасний варіант: елементи просто з'являються при прокрутці.
const MOTION_URL = 'https://cdn.jsdelivr.net/npm/motion@11.11.13/+esm';

function fallbackReveal() {
  const io = new IntersectionObserver(
    entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }),
    { threshold: 0.15 }
  );
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
}

export async function initMotion() {
  let motion = null;
  try {
    motion = await import(MOTION_URL);
  } catch {
    motion = null;
  }
  if (!motion || !motion.animate || !motion.inView) {
    fallbackReveal();
    return;
  }

  const { animate, inView, stagger } = motion;
  const ease = [0.22, 1, 0.36, 1];

  // Поява блоків при прокрутці: плавно знизу вгору
  document.querySelectorAll('.reveal').forEach(el => {
    inView(el, () => {
      animate(el,
        { opacity: [0, 1], transform: ['translateY(28px)', 'translateY(0px)'] },
        { duration: 1, ease }
      );
    }, { amount: 0.15 });
  });

  // Вхідна анімація головного заголовка на головній сторінці
  const intro = document.querySelectorAll('.hero-content > *');
  if (intro.length) {
    animate(intro,
      { opacity: [0, 1], transform: ['translateY(24px)', 'translateY(0px)'] },
      { duration: 1.1, delay: stagger(0.15), ease }
    );
  }

  // Картки в розділах з'являються по черзі
  document.querySelectorAll('.grid').forEach(grid => {
    const cards = grid.querySelectorAll(':scope > .card');
    if (!cards.length) return;
    inView(grid, () => {
      animate(cards,
        { opacity: [0, 1], transform: ['translateY(20px)', 'translateY(0px)'] },
        { duration: 0.8, delay: stagger(0.1), ease }
      );
    }, { amount: 0.1 });
  });
}
