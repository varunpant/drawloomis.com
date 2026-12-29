// Every section shows a finished picture without this file.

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
  const pin = viewer.closest('.pin');
  const canPin = matchMedia('(min-height: 520px)');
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
    // Fetch every picture shortly before it is needed, so scrolling never shows a gap.
    new IntersectionObserver((entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      for (const button of choices.children) new Image().src = source(button);
      observer.disconnect();
    }, { rootMargin: '1000px' }).observe(pin);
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
  // Loaded once the viewer is near, so switching is instant.
  new IntersectionObserver((entries, observer) => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    for (const { dataset } of choices.children) new Image().src = dataset.src;
  }, { rootMargin: '600px' }).observe(viewer);
}

// Drag between the photo and the drawing.
const compare = document.querySelector('[data-compare]');
const slider = compare.querySelector('input');
slider.hidden = false;
slider.addEventListener('input', () => compare.style.setProperty('--at', `${slider.value}%`));

// Keep the address in step with the section on screen, without adding steps to the Back button.
const sections = [...document.querySelectorAll('main > section[id]')];
let waiting = false;
function updateAddress() {
  waiting = false;
  const line = innerHeight * 0.4;
  const current = sections.filter(section => section.getBoundingClientRect().top <= line).pop();
  const hash = current ? '#' + current.id : '';
  if (hash !== location.hash) history.replaceState(history.state, '', location.pathname + location.search + hash);
}
addEventListener('scroll', () => {
  if (!waiting) { waiting = true; requestAnimationFrame(updateAddress); }
}, { passive: true });
