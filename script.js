// Every section shows a finished picture without this file.

// With reduced motion nothing is pinned to the scroll: the buttons and the film’s own controls do the work.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// A picture with buttons: each button brings its own picture and sentence.
for (const viewer of document.querySelectorAll('.viewer')) {
  const picture = viewer.querySelector('img');
  const note = viewer.querySelector('figcaption');
  const choices = viewer.querySelector('.choices');
  choices.hidden = false;
  // A narrow screen gets the iPhone picture where there is one.
  const narrow = matchMedia('(max-width: 760px)');
  const source = ({ dataset }) => (narrow.matches && dataset.small) || dataset.src;
  const choose = (button) => {
    picture.src = source(button);
    picture.alt = button.dataset.alt;
    note.textContent = button.dataset.note;
    for (const other of choices.children) other.setAttribute('aria-pressed', other === button);
  };
  narrow.addEventListener('change', () => choose(choices.querySelector('[aria-pressed=true]')));
  const pin = still ? null : viewer.closest('.pin');
  // Every picture is fetched well before it is needed, so scrolling never shows a gap.
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    for (const button of choices.children) new Image().src = source(button);
  }, { rootMargin: '2500px' }).observe(pin || viewer);
  const canPin = matchMedia('(min-height: 32.5em) and (min-width: 18em)');
  const distance = () => pin.offsetHeight - viewer.offsetHeight;
  choices.addEventListener('click', ({ target }) => {
    if (!target.dataset.src) return;
    if (!pin || !canPin.matches) return choose(target);
    // Go to the part of the scroll that belongs to this picture.
    const step = [...choices.children].indexOf(target);
    const top = pin.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + distance() * (step + 0.5) / choices.children.length });
  });
  if (pin) {
    pin.classList.add('live');
    let shown;
    const follow = () => {
      // A .narrow one has no height on a wide screen.
      if (!canPin.matches || !pin.offsetHeight) return;
      const progress = Math.min(Math.max(-pin.getBoundingClientRect().top / distance(), 0), 0.999);
      const button = choices.children[Math.floor(progress * choices.children.length)];
      if (button !== shown) choose(shown = button);
    };
    addEventListener('scroll', follow, { passive: true });
    addEventListener('resize', follow);
    follow();
  }
}

// The film follows the scroll. With reduced motion it stays an ordinary film with a play button.
const film = document.querySelector('.film');
const movie = film.querySelector('video');
const phone = matchMedia('(max-width: 760px)').matches;
const reel = phone ? movie.dataset.small : movie.dataset.wide;
movie.hidden = false;
movie.poster = reel + '.webp';
if (phone) Object.assign(movie, { width: 720, height: 1564 });
// Once the film is in, the pictures below it follow four at a time, unless the visitor is saving data.
const loadPictures = async () => {
  if (navigator.connection?.saveData) return;
  // A hidden one belongs to another screen size.
  const waiting = [...document.querySelectorAll('img[loading=lazy]')].filter((picture) => picture.offsetParent && !picture.complete);
  const fetchNext = async () => {
    for (let picture; (picture = waiting.shift());) {
      picture.fetchPriority = 'low';
      picture.loading = 'eager';
      await picture.decode().catch(() => {});
    }
  };
  for (let i = 0; i < 4; i++) fetchNext();
};
if (still) {
  movie.src = reel + '.mp4';
  addEventListener('load', loadPictures, { once: true });
} else {
  const chapters = [...film.querySelectorAll('.chapters > div')];
  const starts = [...chapters.map(({ dataset }) => +dataset.from), 25.2];
  // How much of the scroll each chapter gets. Short ones in the film get more time here.
  const share = [7.5, 3, 4.5, 4.5, 1.8, 2.6, 2];
  const whole = share.reduce((a, b) => a + b);
  film.classList.add('live');
  movie.controls = false;
  let shown = 0;
  let running = false;
  let current;

  const wanted = () => {
    let left = Math.min(Math.max(-film.getBoundingClientRect().top / (film.offsetHeight - innerHeight), 0), 1) * whole;
    let i = 0;
    while (i < share.length - 1 && left > share[i]) left -= share[i++];
    return starts[i] + (starts[i + 1] - starts[i]) * Math.min(left / share[i], 1);
  };
  const step = () => {
    const target = wanted();
    // Ease towards the scroll, so a mouse wheel turns the head smoothly too.
    shown = Math.abs(target - shown) < 0.02 ? target : shown + (target - shown) * 0.2;
    if (movie.readyState && !movie.seeking && Math.abs(movie.currentTime - shown) > 0.015) movie.currentTime = shown;
    const now = starts.findLastIndex((start, i) => i < chapters.length && start <= shown);
    if (now !== current) chapters.forEach((chapter, i) => {
      chapter.classList.toggle('now', i === now);
      chapter.classList.toggle('past', i < now);
    });
    current = now;
    const entering = Math.min(Math.max(film.getBoundingClientRect().top / innerHeight, 0), 1);
    movie.style.setProperty('--grow', 1 - entering * 0.14);
    if (running) requestAnimationFrame(step);
  };
  new IntersectionObserver(([{ isIntersecting }]) => {
    if (isIntersecting && !running) requestAnimationFrame(step);
    running = isIntersecting;
  }).observe(film);
  step();

  // Fetch the whole film as soon as the opening picture is in, so any moment of it is ready.
  const load = async () => {
    try {
      const answer = await fetch(reel + '.mp4');
      if (!answer.ok) throw new Error(answer.status);
      movie.src = URL.createObjectURL(await answer.blob());
    } catch {
      movie.src = reel + '.mp4'; // The browser streams it instead.
    }
    movie.preload = 'auto';
    // Safari draws nothing until a film has played once.
    movie.addEventListener('loadeddata', () => movie.play().then(() => movie.pause(), () => {}), { once: true });
    movie.load();
    loadPictures();
  };
  const opening = document.querySelector('.opening img');
  opening.complete ? load() : ['load', 'error'].forEach((name) => opening.addEventListener(name, load, { once: true }));
}

// Drag between the photo and the drawing.
const compare = document.querySelector('[data-compare]');
const slider = compare.querySelector('input');
slider.hidden = false;
slider.addEventListener('input', () => compare.style.setProperty('--at', `${slider.value}%`));

// Mark the section on screen in the menu. Once the scroll settles the address follows, without adding steps to the Back button.
const menu = document.querySelector('nav');
const links = [...menu.querySelectorAll('a')];
const sections = [...document.querySelectorAll('main > section[id]')];
let waiting = false;
let settled;
function markSection() {
  waiting = false;
  const line = innerHeight * 0.4;
  const current = sections.filter((section) => section.getBoundingClientRect().top <= line).pop();
  const hash = current ? '#' + current.id : '';
  for (const link of links) {
    if (link.hash === hash) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  clearTimeout(settled);
  settled = setTimeout(() => {
    if (hash !== location.hash) history.replaceState(history.state, '', location.pathname + location.search + hash);
  }, 150);
}
addEventListener('scroll', () => {
  if (!waiting) { waiting = true; requestAnimationFrame(markSection); }
}, { passive: true });

// The menu closes when a link is followed, or when the row of links fits again.
if (menu.showPopover) {
  const close = () => { if (menu.matches(':popover-open')) menu.hidePopover(); };
  menu.addEventListener('click', ({ target }) => { if (target.closest('a')) close(); });
  matchMedia('(max-width: 62.5em)').addEventListener('change', close);
}
