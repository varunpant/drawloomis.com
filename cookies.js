// Google Analytics, only for visitors who say yes. Nothing is fetched from Google before that.
const ANALYTICS_ID = 'G-0P4GB40QWW';
const KEY = 'analytics';

function startAnalytics() {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', ANALYTICS_ID, {
    cookie_expires: 365 * 24 * 60 * 60,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ANALYTICS_ID;
  document.head.append(tag);
}

function stopAnalytics() {
  window['ga-disable-' + ANALYTICS_ID] = true;
  for (const cookie of document.cookie.split('; ')) {
    const name = cookie.split('=')[0];
    if (!name.startsWith('_ga')) continue;
    for (const domain of ['', '; domain=.' + location.hostname]) document.cookie = `${name}=; max-age=0; path=/${domain}`;
  }
}

if (ANALYTICS_ID) {
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const save = (answer) => { try { localStorage.setItem(KEY, answer); } catch { /* Asked again next time. */ } };

  const banner = document.createElement('section');
  banner.className = 'cookies';
  banner.setAttribute('aria-label', 'Cookies');
  banner.innerHTML = '<p>Can we use Google Analytics cookies to count visits? <a href="/privacy#website">Privacy</a></p><div><button type="button" value="no">Decline</button><button type="button" value="yes">Accept</button></div>';
  banner.hidden = read() !== null;
  document.body.append(banner);

  banner.addEventListener('click', ({ target }) => {
    if (!target.value) return;
    const before = read();
    save(target.value);
    banner.hidden = true;
    if (target.value === before) return;
    target.value === 'yes' ? startAnalytics() : stopAnalytics();
    // Analytics that is already running only stops fully with a fresh page.
    if (before === 'yes') location.reload();
  });
  if (read() === 'yes') startAnalytics();

  // The way back to the question, in the footer.
  const link = document.createElement('button');
  link.type = 'button';
  link.textContent = 'Cookies';
  link.addEventListener('click', () => { banner.hidden = false; banner.querySelector('button').focus(); });
  document.querySelector('footer .columns > div:last-child').append(link);
}
