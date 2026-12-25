const picnic = document.querySelector('#picnic');
const friend = document.querySelector('.friend');
const chick = document.querySelector('#chick');
const face = document.querySelector('.face');
const beak = document.querySelector('.beak');
const marks = document.querySelector('#marks');
const wish = document.querySelector('#wish');
const snacks = [...document.querySelectorAll('[data-snack]')];
const sound = document.querySelector('#sound');
const expand = document.querySelector('#expand');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const peep = new Audio('audio/peep.mp3');
const munch = new Audio('audio/munch.mp3');
const egg = document.querySelector('.egg');
const bar = document.querySelector('.bar');
const toast = document.querySelector('.toast');
const pantry = Object.fromEntries(
  [...document.querySelectorAll('#pantry img')].map(img => [img.dataset.food, img]));

const pets = {
  chicken: {name: 'Pip', stages: ['Tap the egg!', 'Baby chick', 'Young chicken', 'Big chicken', 'All grown up!']},
  duck: {name: 'Puddle', stages: ['Tap the egg!', 'Duckling', 'Young duck', 'Big duck', 'All grown up!']}
};
// goal: taps (egg) or right foods needed for the next stage. size: scale at the start and end of the stage.
// foods: each new egg gets four of these, picked at random.
const stages = [
  {goal: 5, size: [.6, .6]},
  {goal: 4, size: [.48, .58], foods: ['seeds', 'worm', 'peas', 'blueberries', 'cherries', 'grapes']},
  {goal: 5, size: [.66, .76], foods: ['strawberry', 'corn', 'apple', 'carrot', 'banana', 'pear']},
  {goal: 6, size: [.84, .94], foods: ['watermelon', 'pumpkin', 'sunflower', 'pineapple', 'broccoli', 'cupcake']},
  {goal: 0, size: [1, 1], foods: ['watermelon', 'pumpkin', 'sunflower', 'pineapple', 'broccoli', 'cupcake']}
];
// light, main, shade
const duckColors = [
  ['#fff9a0', '#ffe04a', '#f5a328'], ['#ffffff', '#fbf6ec', '#d9cdc0'], ['#dcf4ff', '#8fd3f7', '#4c9fd8'],
  ['#e0fbe6', '#8fe0b4', '#4bb389'], ['#ffe6ee', '#ffa9c4', '#ea6f98'], ['#f2e8ff', '#c3a4f2', '#8f6bd0'],
  ['#ffe9d5', '#ffb583', '#ec7c4a'], ['#f0d3b0', '#c08d5c', '#8a5733']
];
// light, main
const duckBills = [['#ffbd39', '#ff8526'], ['#fff07a', '#f5ae22'], ['#ffb3a3', '#ee626b']];

function play(clip) {
  if (sound.ariaPressed === 'false') return;
  clip.currentTime = 0;
  clip.play().catch(() => {});
}

sound.onclick = () => {
  const enabled = sound.ariaPressed === 'false';
  sound.ariaPressed = String(enabled);
  if (!enabled) {
    peep.pause();
    munch.pause();
  }
};

if (document.fullscreenEnabled) {
  expand.hidden = false;
  expand.onclick = () => document.fullscreenElement
    ? document.exitFullscreen()
    : picnic.requestFullscreen();
  document.onfullscreenchange = () => {
    expand.ariaPressed = String(Boolean(document.fullscreenElement));
  };
}

// iPhones can zoom the page on a double tap or with two fingers. Block that.
document.addEventListener('gesturestart', event => event.preventDefault());
document.addEventListener('dblclick', event => event.preventDefault());
document.addEventListener('touchstart', event => {
  if (event.touches.length > 1) event.preventDefault();
}, {passive: false});

// If the page is zoomed anyway, shrink the game so that it still fits the screen exactly.
const view = window.visualViewport;
function fitScreen() {
  picnic.style.transform = view.scale > 1.01
    ? `translate(${view.offsetLeft}px,${view.offsetTop}px) scale(${1 / view.scale})` : '';
}
if (view) {
  view.addEventListener('resize', fitScreen);
  view.addEventListener('scroll', fitScreen);
  fitScreen();
}

// Screen position to position in the game. They differ only when the page is zoomed.
function toGame(x, y) {
  const rect = picnic.getBoundingClientRect();
  const zoom = picnic.offsetWidth / rect.width;
  return {x: (x - rect.left) * zoom, y: (y - rect.top) * zoom};
}

function center(element) {
  const rect = element.getBoundingClientRect();
  return toGame(rect.left + rect.width / 2, rect.top + rect.height / 2);
}

function burst(origin, kind, count, distance, color) {
  const size = friend.clientWidth;
  for (let i = 0; i < count; i++) {
    const fleck = document.createElement('div');
    fleck.className = 'fleck ' + kind;
    const angle = (i + .5) * Math.PI / count;
    const radius = distance * size * (.82 + Math.random() * .3);
    const x = Math.cos(angle) * radius;
    const y = -Math.sin(angle) * radius;
    const large = kind === 'heart';
    fleck.style.width = size * (large ? .109 : .046) * (.72 + Math.random() * .55) + 'px';
    fleck.style.left = origin.x + 'px';
    fleck.style.top = origin.y + 'px';
    if (color) fleck.style.backgroundColor = color;
    picnic.append(fleck);
    const drift = (k, scale) => `translate(${x*k}px,${y*k}px) rotate(${x*k/5}deg) scale(${scale})`;
    const frames = reducedMotion.matches
      ? [{ transform: drift(1,1) }, { transform: drift(1,1), opacity: 0 }]
      : [{ transform: drift(.25,0) }, { transform: drift(.92,1), offset: .56 },
         { transform: drift(1.2,.2), opacity: 0 }];
    fleck.animate(frames, { duration: large ? 970 : 620, easing: 'ease-out' })
      .onfinish = () => fleck.remove();
  }
}

// A grown bird gets fatter with each right food, up to this many.
const fattest = 10;

function pick(options) {
  return options[Math.floor(Math.random() * options.length)];
}

// Four foods for each stage, never the same four as the last egg.
function drawMenus(last) {
  const menus = [];
  stages.forEach(({foods}, i) => {
    const seen = [last?.[i], menus[i - 1]].map(menu => menu && [...menu].sort().join());
    let menu = null;
    while (foods && (!menu || seen.includes([...menu].sort().join()))) {
      const left = [...foods];
      menu = snacks.map(() => left.splice(Math.floor(Math.random() * left.length), 1)[0]);
    }
    menus.push(menu);
  });
  return menus;
}

// A random duck. Every part differs from the last duck.
function drawLook(last) {
  const choose = (part, count, not) => pick([...Array(count).keys()].filter(i => i !== last?.[part] && i !== not));
  const color = choose('color', duckColors.length);
  return {
    color, accent: choose('accent', duckColors.length, color), bill: choose('bill', duckBills.length),
    tuft: choose('tuft', 4), marking: choose('marking', 5), extra: choose('extra', 4)
  };
}

function dressDuck(look) {
  const [light, main, shade] = duckColors[look.color];
  const [billLight, bill] = duckBills[look.bill];
  const colors = {light, main, shade, accent: duckColors[look.accent][1], 'bill-light': billLight, bill};
  for (const name in colors) picnic.style.setProperty('--' + name, colors[name]);
  for (const part of ['tuft', 'marking', 'extra']) {
    for (const element of document.querySelectorAll(`[data-${part}]`)) {
      element.style.display = Number(element.dataset[part]) === look[part] ? '' : 'none';
    }
  }
}

// menus and look stay after a restart, so that the next egg can differ from them.
let state = {pet: null, stage: 0, points: 0, wanted: null, menus: null, look: null};
try {
  const saved = JSON.parse(localStorage.getItem('indypet'));
  const stage = stages[saved?.stage];
  if (saved?.menus && saved.pet === null) state = saved;
  else if (saved?.menus && pets[saved.pet] && (saved.pet !== 'duck' || saved.look) && stage && saved.points >= 0 && saved.points <= (stage.goal || fattest)
    && (!stage.foods || saved.menus[saved.stage].includes(saved.wanted))) state = saved;
} catch {}

function save() {
  try { localStorage.setItem('indypet', JSON.stringify(state)); } catch {}
}

function chooseWanted() {
  const options = (state.menus[state.stage] || []).filter(food => food !== state.wanted);
  state.wanted = pick(options) ?? null;
}

function render() {
  const {pet, stage, points, wanted} = state;
  const {goal, size} = stages[stage];
  const progress = !pet ? 0 : goal ? points / goal : 1;
  picnic.dataset.stage = pet ? stage : 'choose';
  picnic.dataset.pet = pet ?? '';
  friend.style.setProperty('--scale', size[0] + (size[1] - size[0]) * progress);
  friend.style.setProperty('--fullness', !stage ? 0 : goal ? progress * .5 : .5 + points * .15);
  friend.style.setProperty('--crack', stage ? 1 : progress);
  document.querySelector('#stage-name').textContent = pet ? pets[pet].stages[stage] : 'Pick an egg!';
  document.querySelectorAll('.dots i').forEach((dot, i) => dot.classList.toggle('on', Boolean(pet) && i <= stage));
  bar.firstElementChild.style.width = progress * 100 + '%';
  bar.ariaValueNow = Math.round(progress * 100);
  if (!pet) return;
  if (pet === 'duck') dressDuck(state.look);
  const foods = state.menus[stage];
  const name = pets[pet].name;
  chick.ariaLabel = stage ? `Pet ${name} the ${pet}` : 'Tap the egg';
  if (!foods) return;
  snacks.forEach((button, i) => {
    button.dataset.snack = foods[i];
    button.ariaLabel = `Feed ${name} ${pantry[foods[i]].dataset.label}`;
    button.querySelector('img').src = pantry[foods[i]].src;
  });
  wish.ariaLabel = `${name} wants ${pantry[wanted].dataset.label}`;
  wish.querySelector('img').src = pantry[wanted].src;
}

function announce(text) {
  toast.textContent = text;
  toast.animate([
    {opacity: 0, transform: 'scale(.6)'}, {opacity: 1, transform: 'scale(1.06)', offset: .1},
    {opacity: 1, transform: 'none', offset: .16}, {opacity: 1, transform: 'none', offset: .88}, {opacity: 0}
  ], {duration: 2400});
}

function serveNewFood() {
  if (reducedMotion.matches) return;
  snacks.forEach((button, i) => button.querySelector('img').animate(
    [{transform: 'scale(0)'}, {transform: 'scale(1.15)', offset: .7}, {transform: 'scale(1)'}],
    {duration: 420, delay: i * 80, fill: 'backwards'}));
}

for (const button of document.querySelectorAll('[data-choose]')) {
  button.onclick = () => {
    const pet = button.dataset.choose;
    state = {
      pet, stage: 0, points: 0, wanted: null, menus: drawMenus(state.menus),
      look: pet === 'duck' ? drawLook(state.look) : state.look
    };
    play(peep);
    render();
    save();
  };
}

document.querySelector('#restart').onclick = () => {
  if (eating || carrying) return;
  state = {...state, pet: null, stage: 0, points: 0, wanted: null};
  render();
  save();
};

function tapEgg() {
  state.points++;
  play(peep);
  friend.classList.remove('wobble');
  void friend.offsetWidth;
  friend.classList.add('wobble');
  burst(center(egg), 'sparkle', 5, .5);
  render();
  save();
  if (state.points >= stages[0].goal) hatch();
}

async function hatch() {
  eating = true;
  await new Promise(done => setTimeout(done, 480));
  friend.classList.add('hatching');
  friend.classList.remove('wobble');
  growUp();
  const away = {duration: 700, easing: 'ease-out', fill: 'forwards'};
  const pieces = [
    egg.querySelector('.egg-top').animate(reducedMotion.matches ? {opacity: [1, 0]}
      : {transform: ['none', 'translate(90px,-300px) rotate(35deg)'], opacity: [1, 0]}, away),
    egg.querySelector('.egg-bottom').animate(reducedMotion.matches ? {opacity: [1, 0]}
      : {transform: ['none', 'translateY(50px)'], opacity: [1, 0]}, away)
  ];
  await Promise.all(pieces.map(piece => piece.finished));
  friend.classList.remove('hatching');
  pieces.forEach(piece => piece.cancel());
  eating = false;
}

function growUp() {
  const hatched = state.stage === 0;
  state.stage++;
  state.points = 0;
  chooseWanted();
  render();
  save();
  const {name, stages: titles} = pets[state.pet];
  announce(hatched ? `${name} hatched!` : state.stage === 4 ? `${name} is all grown up!`
    : `${name} is a ${titles[state.stage].toLowerCase()}!`);
  play(peep);
  serveNewFood();
  burst(center(face), 'sparkle', 16, .8);
}

let carrying = null;
let eating = false;
let hopTimer;

function hop() {
  friend.classList.add('happy');
  clearTimeout(hopTimer);
  hopTimer = setTimeout(() => friend.classList.remove('happy'), 660);
}

chick.onclick = () => {
  if (eating || carrying) return;
  if (state.stage === 0) return tapEgg();
  if (friend.classList.contains('happy')) return;
  play(peep);
  hop();
  burst(center(face), 'heart', 5, .54);
};

function pickUp(button, pointerId) {
  const snack = button.querySelector('img');
  const bite = snack.cloneNode();
  const origin = center(snack);
  bite.className = 'bite';
  bite.style.width = snack.clientWidth + 'px';
  bite.style.left = origin.x + 'px';
  bite.style.top = origin.y + 'px';
  picnic.append(bite);
  button.classList.add('serving');
  friend.classList.remove('happy');
  friend.classList.add('waiting');
  carrying = {button, bite, pointerId};
}

function putDown() {
  carrying.bite.remove();
  carrying.button.classList.remove('serving');
  face.style.transform = '';
  friend.classList.remove('waiting');
  carrying = null;
}

async function refuse() {
  const {button, bite} = carrying;
  const from = center(bite);
  const plate = center(button);
  friend.classList.remove('waiting');
  friend.classList.add('nope');
  if (!reducedMotion.matches) wish.animate({scale: [1, 1.25, 1, 1.25, 1]}, 700);
  await bite.animate(
    {transform: ['none', `translate(${plate.x - from.x}px,${plate.y - from.y}px)`]},
    {duration: 500, easing: 'ease-in-out'}).finished;
  friend.classList.remove('nope');
  putDown();
  eating = false;
}

async function feed() {
  eating = true;
  const {button, bite} = carrying;
  if (button.dataset.snack !== state.wanted) {
    face.style.transform = '';
    return refuse();
  }
  face.style.transform = '';
  play(munch);

  const start = center(bite);
  const mouth = center(beak);
  const dx = mouth.x - start.x;
  const dy = mouth.y - start.y;
  const flight = reducedMotion.matches ? [{opacity: 1}, {opacity: 0}] : [
    { transform: 'scale(1)' },
    { transform: `translate(${dx*.6}px,${dy*.6 - Math.abs(dx)*.17}px) scale(1.14) rotate(14deg)`, offset: .52 },
    { transform: `translate(${dx}px,${dy}px) scale(.08)` }
  ];
  await bite.animate(flight, { duration: 420, easing: 'ease-in-out' }).finished;
  putDown();

  const snack = button.dataset.snack;
  friend.classList.add('chewing');
  burst(mouth, 'crumb', 9, .17, pantry[snack].dataset.crumb);
  const drawn = document.getElementById(snack + '-mark');
  if (!drawn) document.querySelector('#picture-mark image').setAttribute('href', pantry[snack].src);
  for (const mark of marks.children) mark.setAttribute('href', drawn ? `#${snack}-mark` : '#picture-mark');
  marks.animate([{opacity: 0}, {opacity: 1, offset: .13}, {opacity: 1, offset: .8}, {opacity: 0}],
    {duration: 1950});
  if (!reducedMotion.matches) {
    button.querySelector('img').animate([
      { transform: 'scale(0)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }
    ], {duration: 360});
  }

  setTimeout(async () => {
    friend.classList.remove('chewing');
    const {goal} = stages[state.stage];
    if (goal && ++state.points >= goal) {
      render();
      await new Promise(done => setTimeout(done, 550));
      growUp();
    }
    else {
      if (!goal) state.points = Math.min(state.points + 1, fattest);
      chooseWanted();
      render();
      save();
      burst(center(face), 'sparkle', 10, .61);
    }
    burst(center(face), 'heart', 5, .51);
    hop();
    eating = false;
  }, 460);
}

for (const button of snacks) {
  button.onpointerdown = event => {
    if (carrying || eating || event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    pickUp(button, event.pointerId);
  };

  button.onpointermove = event => {
    if (eating || carrying?.pointerId !== event.pointerId) return;
    const {x, y} = toGame(event.clientX, event.clientY);
    carrying.bite.style.left = x + 'px';
    carrying.bite.style.top = y + 'px';
    const tilt = (x / picnic.clientWidth - .5) * 19;
    face.style.transform = `translateX(${tilt}px)`;
  };

  button.onpointerup = event => {
    if (!eating && carrying?.pointerId === event.pointerId) feed();
  };

  button.onlostpointercapture = event => {
    if (!eating && carrying?.pointerId === event.pointerId) putDown();
  };

  button.onclick = event => {
    if (event.detail === 0 && !eating && !carrying) {
      pickUp(button);
      feed();
    }
  };
}

render();
