const teaser = document.querySelector('#preview');
const playback = document.querySelector('.playback');
const watch = document.querySelector('.watch');
const dialog = document.querySelector('dialog');
const trailer = document.querySelector('#trailer');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let visible = false;
let autoplay = !motion.matches && !navigator.connection?.saveData;

function updatePreview() {
  if (!visible || document.hidden || dialog.open || !autoplay) {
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
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  trailer.pause();
  updatePreview();
});
