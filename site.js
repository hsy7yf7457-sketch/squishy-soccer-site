const teaser = document.querySelector('#preview');
const playback = document.querySelector('.playback');
const watch = document.querySelector('.watch');
const dialog = document.querySelector('#cinema');
const viewer = document.querySelector('#viewer');
const trailer = document.querySelector('#trailer');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let visible = false;
let autoplay = !motion.matches && !navigator.connection?.saveData;

function updatePreview() {
  if (!visible || document.hidden || dialog.open || viewer.open || !autoplay) {
    teaser.pause();
    return;
  }
  if (!teaser.src) teaser.src = 'assets/gameplay.mp4';
  teaser.muted = true;
  teaser.play().catch(() => {});
}

playback.hidden = false;
playback.addEventListener('click', () => {
  visible = true;
  autoplay = teaser.paused;
  updatePreview();
});
for (const event of ['playing','pause']) {
  teaser.addEventListener(event, () => {
    playback.classList.toggle('playing', !teaser.paused);
    playback.setAttribute('aria-label', (teaser.paused ? 'Play' : 'Pause') + ' gameplay preview');
  });
}
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.25;
    updatePreview();
  }, { threshold: [0, 0.25] }).observe(teaser);
}
motion.addEventListener('change', () => {
  autoplay = !motion.matches && !navigator.connection?.saveData;
  updatePreview();
});
document.addEventListener('visibilitychange', updatePreview);

watch.addEventListener('click', event => {
  if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  dialog.showModal();
  updatePreview();
  if (!trailer.poster) trailer.poster = trailer.dataset.poster;
  if (!trailer.src) trailer.src = watch.href;
  trailer.currentTime = 0;
  trailer.play().catch(() => {});
});
for (const modal of [dialog, viewer]) {
  modal.querySelector('.close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.close();
  });
}
dialog.addEventListener('close', () => {
  trailer.pause();
  updatePreview();
});

const gallery = document.querySelector('#gallery');
const language = gallery.querySelector('select');
const strip = gallery.querySelector('.shots');
const shots = [...strip.querySelectorAll('a')];
const pages = gallery.querySelector('.pages');
const enlarged = viewer.querySelector('img');
const counter = viewer.querySelector('[role=status]');
let current = 0;
let step, slots, last;

// Keep ordinary image links usable when scripting or dialogs are unavailable.
function showLanguage() {
  for (const shot of shots) {
    const thumbnail = shot.querySelector('img');
    const url = thumbnail.src.replace(/\/gallery\/[a-z]+\//, '/gallery/' + language.value + '/');
    if (url !== thumbnail.src) thumbnail.src = url;
    shot.href = url.replace('.webp', '-large.webp');
  }
}
const preferred = (navigator.languages || [navigator.language])
  .map(tag => tag.split('-')[0])
  .find(lang => [...language.options].some(option => option.value === lang));
language.value = preferred || 'en';
language.parentElement.hidden = false;
language.addEventListener('change', showLanguage);
showLanguage();

function firstVisible() {
  return Math.min(last, Math.max(0, Math.round(strip.scrollLeft / step)));
}
function moveToShot(index, smooth = true) {
  strip.scrollTo({ left: Math.min(last, index) * step, behavior: smooth && !motion.matches ? 'smooth' : 'auto' });
}
function showPosition() {
  const start = firstVisible();
  for (let i = 0; i < pages.children.length; i++) {
    if (i === start) pages.children[i].setAttribute('aria-current', 'true');
    else pages.children[i].removeAttribute('aria-current');
  }
}
function sizeGallery() {
  step = shots[1].getBoundingClientRect().left - shots[0].getBoundingClientRect().left;
  const count = Number(getComputedStyle(gallery).getPropertyValue('--slots'));
  if (count !== slots) {
    slots = count;
    last = shots.length - slots;
    pages.replaceChildren();
    for (let i = 0; i <= last; i++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', 'Show ' + (slots === 1 ? 'screenshot ' + (i + 1) : 'screenshots ' + (i + 1) + ' to ' + (i + slots)));
      dot.addEventListener('click', () => moveToShot(i));
      pages.append(dot);
    }
  }
  showPosition();
}
sizeGallery();
window.addEventListener('resize', sizeGallery);
strip.addEventListener('scroll', showPosition, { passive: true });

function showShot(index) {
  current = (index + shots.length) % shots.length;
  const shot = shots[current];
  const preview = shot.querySelector('img');
  enlarged.alt = preview.alt;
  enlarged.style.backgroundImage = 'url("' + preview.src + '")';
  enlarged.src = shot.href;
  counter.textContent = (current + 1) + ' / ' + shots.length;
}
for (const [selector, delta] of [['.prev', -1], ['.next', 1]]) {
  const arrow = gallery.querySelector(selector);
  arrow.hidden = false;
  arrow.addEventListener('click', () => moveToShot((firstVisible() + delta + last + 1) % (last + 1)));
  viewer.querySelector(selector).addEventListener('click', () => showShot(current + delta));
}
shots.forEach((shot, index) => {
  if (!viewer.showModal) return;
  shot.setAttribute('aria-haspopup', 'dialog');
  shot.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showShot(index);
    viewer.showModal();
    updatePreview();
  });
});
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showShot(current - 1);
  if (event.key === 'ArrowRight') showShot(current + 1);
});
let start;
enlarged.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
enlarged.addEventListener('touchend', event => {
  if (!start || window.visualViewport?.scale > 1) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - start.clientX;
  const dy = end.clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > Math.max(45, 1.5 * Math.abs(dy))) showShot(current + (dx < 0 ? 1 : -1));
}, { passive: true });
viewer.addEventListener('close', () => {
  const first = firstVisible();
  if (current < first || current >= first + slots) moveToShot(current, false);
  shots[current].focus({ preventScroll: true });
  updatePreview();
});
