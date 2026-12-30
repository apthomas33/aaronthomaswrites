// Movement for the drawings and sections. Everything is visible without it, and none of it runs
// when the visitor's device asks for reduced motion or motion is paused with the button.
const calm = matchMedia('(prefers-reduced-motion:reduce)');
let paused = calm.matches;
export const setPaused = v => { paused = v; document.documentElement.classList.toggle('calm', v); };
export const isPaused = () => paused;
const go = (el, frames, opts) => el && !paused && el.animate(frames, { easing: 'cubic-bezier(.2,.8,.3,1)', ...opts });
const spring = 'cubic-bezier(.3,1.6,.5,1)';

// Each story card has its own small performance.
const acts = {
  cart(s) {
    go(s('.a-cart'), [{ transform: 'translateX(-420px)' }, { transform: 'translateX(26px)', offset: .7 }, { transform: 'none' }], { duration: 1500 });
    go(s('.a-box'), [{ transform: 'none' }, { transform: 'translateY(-34px) rotate(-9deg)' }, { transform: 'translateY(0) rotate(4deg)' }, { transform: 'none' }], { duration: 800, delay: 1050 });
  },
  golf(s, all) {
    const path = s('.a-path'), len = path.getTotalLength(), end = path.getPointAtLength(len), n = 48;
    go(s('.a-ball'), [...Array(n + 1)].map((_, i) => { const p = path.getPointAtLength(len * i / n); return { transform: `translate(${p.x - end.x}px,${p.y - end.y}px) rotate(${i * 22 - n * 22}deg)` }; }), { duration: 2100, easing: 'linear' });
    all('.a-num').forEach((e, i) => go(e, [{ transform: 'scale(1)' }, { transform: 'scale(1.5) rotate(-8deg)' }, { transform: 'scale(1)' }], { duration: 520, delay: 560 + i * 640, easing: spring }));
    go(s('.a-flag'), [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.72)' }, { transform: 'scaleX(1.06)' }, { transform: 'scaleX(1)' }], { duration: 900, delay: 2000 });
  },
  ship(s, all) {
    go(s('.a-ship'), [{ transform: 'none' }, { transform: 'rotate(-5deg) translateY(5px)' }, { transform: 'rotate(4deg) translateY(-6px)' }, { transform: 'rotate(-3deg) translateY(4px)' }, { transform: 'none' }], { duration: 4200, easing: 'ease-in-out' });
    all('.a-wave').forEach((e, i) => go(e, [{ transform: 'none' }, { transform: `translateX(${i % 2 ? 26 : -26}px)` }, { transform: 'none' }], { duration: 4200, easing: 'ease-in-out' }));
    go(s('.a-arm'), [{ transform: 'none' }, { transform: 'translateY(70px)' }, { transform: 'translateY(-6px) rotate(7deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'none' }], { duration: 3600, easing: 'ease-in-out' });
  },
  blocks(s, all) {
    go(s('.a-foot'), [{ transform: 'translateY(-300px) rotate(10deg)' }, { transform: 'none', offset: .45, easing: spring }, { transform: 'scale(1.05,.95)', offset: .6 }, { transform: 'none' }], { duration: 1150, easing: 'cubic-bezier(.6,0,.9,.4)' });
    all('.a-block').forEach((e, i) => go(e, [{ transform: 'none' }, { transform: `translateY(${-10 - i % 4 * 7}px) rotate(${i % 2 ? 7 : -6}deg)` }, { transform: 'none' }, { transform: 'translateY(-4px)' }, { transform: 'none' }], { duration: 800, delay: 500 + i * 25 }));
    go(s('.a-drip'), [{ transform: 'none', opacity: 1 }, { transform: 'translateY(210px)', opacity: 1, offset: .8 }, { transform: 'translateY(210px)', opacity: 0, offset: .81 }, { transform: 'translateY(-14px)', opacity: 0, offset: .82 }, { transform: 'none', opacity: 1 }], { duration: 1700, delay: 900, easing: 'ease-in' });
  },
  letter(s) { go(s('.a-letter'), [{ transform: 'translate(-300px,150px) rotate(-26deg) scale(.6)' }, { transform: 'translate(12px,-14px) rotate(5deg)', offset: .72 }, { transform: 'none' }], { duration: 1500 }); },
};
const play = svg => {
  if (paused || svg.dataset.busy) return;
  svg.dataset.busy = 1; setTimeout(() => delete svg.dataset.busy, 2300);
  acts[svg.dataset.act](q => svg.querySelector(q), q => [...svg.querySelectorAll(q)]);
};

export function setup() {
  // Shared drawings arrive through <use>, whose parts can't be moved one by one, so swap in real copies.
  for (const u of document.querySelectorAll('use')) { const g = document.querySelector(u.getAttribute('href')), svg = u.closest('svg'); svg.dataset.act = g.id.slice(4); const c = g.cloneNode(true); c.removeAttribute('id'); u.replaceWith(c); }
  const act = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && play(e.target)), { threshold: .55 });
  for (const svg of document.querySelectorAll('svg[data-act]')) { act.observe(svg); (svg.closest('article') || svg).addEventListener('pointerenter', e => e.pointerType !== 'touch' && play(svg)); }

  // Sections rise as they enter; story art stands up like a page in a pop-up book.
  const rise = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; const el = e.target;
    if (e.boundingClientRect.top < innerHeight * .55) return; // already on screen, so leave it still
    if (el.matches('.story svg')) go(el, [{ transform: 'perspective(1300px) rotateX(-68deg)', transformOrigin: '50% 100%' }, { transform: 'perspective(1300px) rotateX(9deg)', transformOrigin: '50% 100%', offset: .7 }, { transform: 'perspective(1300px) rotateX(0)', transformOrigin: '50% 100%' }], { duration: 1100 });
    else go(el, [{ transform: 'translateY(70px) rotate(' + (el.matches('article:nth-child(even)') ? 1.6 : el.matches('article') ? -1.6 : 0) + 'deg)' }, { transform: 'none' }], { duration: 950, composite: 'add' });
  }), { threshold: 0 });
  for (const el of document.querySelectorAll('article,.story svg,.story .wrap>div,.desk h2,.bio figure,.label,.quests li')) rise.observe(el);

  // Cards lean toward the pointer.
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) for (const el of document.querySelectorAll('article,.me figure')) {
    el.addEventListener('pointermove', e => { if (paused) return; const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; el.style.setProperty('--rx', `${-y * 7}deg`); el.style.setProperty('--ry', `${x * 9}deg`); el.style.setProperty('--gx', `${x * 100 + 50}%`); el.style.setProperty('--gy', `${y * 100 + 50}%`); });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  }
}
// After a message is really sent, the letter flies away.
export const sendLetter = () => { const l = document.querySelector('.a-letter'); go(l, [{ transform: 'none' }, { transform: 'translate(-20px,10px) rotate(-6deg)', offset: .2 }, { transform: 'translate(560px,-260px) rotate(16deg) scale(.5)' }], { duration: 1500, easing: 'cubic-bezier(.6,0,.8,.5)' }); };
