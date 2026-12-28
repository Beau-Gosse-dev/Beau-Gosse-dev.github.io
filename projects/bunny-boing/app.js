import { names } from './boards.js';
import { Game, step } from './game.js';
import { prepare, Painter } from './paint.js';
import { soundOn, sound } from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene'),
  dialog = $('popup');
const g = new Game(effect),
  view = new Painter(canvas, g);
const friends = [...document.querySelectorAll('.friend')];
const stored = 'bunny-boing-v1';
let prefs = { level: 0, muted: false, best: [], medals: [] };
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem(stored)));
} catch {}
function save() {
  try {
    localStorage.setItem(stored, JSON.stringify(prefs));
  } catch {}
}
function animate(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
function speak(words) {
  $('notice').textContent = words;
  animate($('notice'), 'show');
}
function updateHUD() {
  $('level').textContent = 'Level ' + (g.level + 1);
  $('stars').textContent = g.stars + ' / ' + g.total;
  $('score').textContent = g.score.toLocaleString('en-US');
  $('hint').hidden = g.shots > 0 || g.level !== 0;
}
function effect(id, data) {
  switch (id) {
    case 'shoot':
      $('hint').hidden = true;
      $('notice').classList.remove('show');
      view.shotTime = g.time;
      sound('shoot');
      break;
    case 'pop': {
      const { p, combo, points } = data;
      const star = p.kind === 's';
      view.burst(p, star ? 24 : 10, p.kind);
      if (star || combo % 3 === 0) view.label(p, '+' + points);
      if (star) {
        animate($('stars').closest('.meter'), 'bump');
        animate(friends[g.stars % 2], 'hop');
        sound('star');
      } else sound('pop', combo);
      const cheers = { 5: 'Boing!', 9: 'Bananas!', 14: 'Bunny bonanza!', 20: 'Super booper!' };
      if (cheers[combo]) speak(cheers[combo]);
      updateHUD();
      break;
    }
    case 'split':
      sound('split');
      speak('Triple boing!');
      view.burst(data, 26);
      break;
    case 'catch':
      sound('catch');
      view.catchTime = g.time;
      view.burst(data, 25);
      view.label(data, 'Gulp! +200');
      updateHUD();
      break;
    case 'ready':
      if (g.power) speak('Rainbow shot!');
      else if (!g.combo) speak(['Whoosh!', 'Wheeee!', 'Oopsie doodle!'][g.shots % 3]);
      break;
    case 'cheer':
      $('notice').classList.remove('show');
      sound('cheer');
      view.burst(data, 155, 'win');
      friends.forEach((f) => animate(f, 'hop'));
      break;
    case 'won':
      finish();
      break;
  }
}
let pointer = null,
  direction = 0;
function begin(level) {
  pointer = null;
  direction = 0;
  dialog.close();
  prefs.level = level;
  save();
  document.body.dataset.sky = ['day', 'sunset', 'night'][Math.floor(level / 4)];
  view.reset();
  g.start(level, (canvas.clientWidth / canvas.clientHeight) * 1000);
  $('notice').classList.remove('show');
  updateHUD();
  view.draw();
}
function finish() {
  const medals = g.shots <= Math.ceil(g.total * 0.6) ? 3 : g.shots <= g.total ? 2 : 1;
  const best = prefs.best[g.level] || 0;
  prefs.best[g.level] = Math.max(g.score, best);
  prefs.medals[g.level] = Math.max(prefs.medals[g.level] || 0, medals);
  save();
  document.querySelectorAll('.medals img').forEach((el, i) => {
    el.classList.toggle('dim', medals === 1 ? i !== 1 : i >= medals);
  });
  $('details').textContent =
    g.score.toLocaleString('en-US') + ' points in ' + g.shots + (g.shots === 1 ? ' shot!' : ' shots!');
  $('record').textContent =
    best && g.score > best ? 'New high score!' : 'Best score ' + prefs.best[g.level].toLocaleString('en-US');
  menu('result');
}
function menu(page) {
  pointer = null;
  direction = 0;
  const won = g.phase === 'won',
    last = g.level === names.length - 1;
  const levels = page === 'levels';
  $('heading').textContent = levels
    ? 'Pick a level'
    : won
      ? last
        ? 'You did it!'
        : ['Way to go!', 'Hoppy dance!', 'Star catcher!', 'Boing-tastic!'][g.level % 4]
      : names[g.level];
  for (const name of ['instructions', 'result', 'levels']) $(name).hidden = name !== page;
  $('go').hidden = $('options').hidden = levels;
  $('back').hidden = !levels;
  $('go').querySelector('span').textContent = won ? (last ? 'Play again' : 'Next') : 'Play';
  if (levels) {
    $('levels').replaceChildren();
    names.forEach((name, i) => {
      const b = document.createElement('button');
      b.textContent = i + 1;
      if (i === g.level) b.className = 'current';
      const n = prefs.medals[i] || 0;
      b.setAttribute('aria-label', 'Level ' + (i + 1) + ' ' + name + ', ' + n + ' stars');
      const mark = document.createElement('small');
      mark.textContent = '★'.repeat(n);
      b.append(mark);
      b.onclick = () => {
        sound('click');
        begin(i);
      };
      $('levels').append(b);
    });
  }
  if (!dialog.open) dialog.showModal();
  (levels ? $('levels').children[g.level] : $('go')).focus({ preventScroll: true });
}
function pause() {
  if (g.phase === 'cheer' || g.phase === 'won') return;
  if (dialog.open) dialog.close();
  else menu('instructions');
}
function back() {
  if (!$('levels').hidden) menu(g.phase === 'won' ? 'result' : 'instructions');
  else pause();
}
function muteIcon() {
  $('sound').classList.toggle('muted', prefs.muted);
  $('sound').setAttribute('aria-label', prefs.muted ? 'Turn sound on' : 'Mute sound');
}
function toggleSound() {
  prefs.muted = !prefs.muted;
  save();
  muteIcon();
  soundOn(!prefs.muted);
  sound('click');
}
function aim(e) {
  const box = canvas.getBoundingClientRect();
  g.aim(
    ((e.clientX - box.left - box.width / 2) * 1000) / box.height,
    ((e.clientY - box.top) * 1000) / box.height,
  );
}
function pet(e) {
  for (const [i, friend] of friends.entries()) {
    const rect = friend.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width,
      y = (e.clientY - rect.top) / rect.height;
    if (x > 0.08 && x < 0.92 && y > 0.15 && y < 0.91) {
      animate(friend, 'hop');
      sound(i ? 'duck' : 'cat');
      const phrases = i
        ? ['Quack!', 'Duck, duck... BOING!', 'Quackers!']
        : ['Me-wow!', 'Purr-fect!', 'Mew hee hee!'];
      speak(phrases[Math.floor(Math.random() * phrases.length)]);
      return true;
    }
  }
  return false;
}
function controls() {
  muteIcon();
  $('sound').onclick = toggleSound;
  $('pause').onclick = () => {
    soundOn(!prefs.muted);
    sound('click');
    pause();
  };
  $('go').onclick = () => {
    sound('click');
    if (g.phase === 'won') begin((g.level + 1) % names.length);
    else dialog.close();
  };
  $('again').onclick = () => {
    sound('click');
    begin(g.level);
  };
  $('map').onclick = () => {
    sound('click');
    menu('levels');
  };
  $('back').onclick = () => {
    sound('click');
    back();
  };
  dialog.oncancel = (e) => {
    e.preventDefault();
    back();
  };
  dialog.onclose = () => canvas.focus({ preventScroll: true });
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || dialog.open) return;
    soundOn(!prefs.muted);
    if (pet(e) || g.phase !== 'ready') return;
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    aim(e);
  };
  canvas.onpointermove = (e) => {
    if (dialog.open || g.phase !== 'ready') return;
    if (e.pointerId === pointer || (e.pointerType === 'mouse' && pointer === null)) aim(e);
  };
  canvas.onpointerup = (e) => {
    if (e.pointerId !== pointer || dialog.open) return;
    pointer = null;
    aim(e);
    g.shoot();
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (e.pointerId === pointer) pointer = null;
  };
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key.toLowerCase() === 'm' && !e.repeat) {
      toggleSound();
      return;
    }
    if (dialog.open) return;
    if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
      e.preventDefault();
      if (!e.repeat) pause();
      return;
    }
    if (e.target.matches('button') && ['Enter', ' '].includes(e.key)) return;
    if (!['ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(e.key)) return;
    e.preventDefault();
    if (g.phase !== 'ready') return;
    if (e.key.startsWith('Arrow')) {
      canvas.focus({ preventScroll: true });
      direction = e.key === 'ArrowLeft' ? -1 : 1;
      if (!e.repeat) g.turn(g.angle + direction * 0.027);
    } else if (!e.repeat) {
      soundOn(!prefs.muted);
      direction = 0;
      g.shoot();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.key.startsWith('Arrow')) direction = 0;
  });
  window.addEventListener('blur', () => {
    pointer = null;
    direction = 0;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !dialog.open && g.phase === 'flight') pause();
  });
}
let last = 0,
  accum = 0;
function frame(now) {
  if (!dialog.open) {
    const speed = g.phase === 'flight' ? 1.18 + Math.min(0.7, g.elapsed * 0.11) : 1;
    accum += Math.min(0.06, (now - last) * 0.001) * speed;
    while (accum >= step) {
      if (direction && g.phase === 'ready') g.turn(g.angle + direction * step * 1.26);
      g.update();
      accum -= step;
    }
    view.draw();
  }
  last = now;
  requestAnimationFrame(frame);
}
async function start() {
  await prepare();
  begin(names[prefs.level] ? prefs.level : 0);
  view.resize();
  controls();
  new ResizeObserver(() => {
    view.resize();
    view.draw();
  }).observe(canvas);
  requestAnimationFrame(frame);
}
start().catch((error) => {
  console.error(error);
  $('hint').hidden = false;
  $('hint').textContent = 'Please reload';
});
