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
const crumbColors = {
  strawberry: '#ff6174', corn: '#fff393',
  blueberries: '#8272ef', watermelon: '#ff9878'
};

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

function center(element) {
  const rect = element.getBoundingClientRect();
  return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2};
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

let wanted = snacks[0];
let carrying = null;
let eating = false;
let fullness = 0;
let hopTimer;

function hop() {
  friend.classList.add('happy');
  clearTimeout(hopTimer);
  hopTimer = setTimeout(() => friend.classList.remove('happy'), 660);
}

chick.onclick = () => {
  if (eating || carrying || friend.classList.contains('happy')) return;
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

async function feed() {
  eating = true;
  const {button, bite} = carrying;
  const matched = button === wanted;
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
  fullness += (1 - fullness) / 6;
  friend.style.setProperty('--fullness', fullness);
  burst(mouth, 'crumb', 9, .17, crumbColors[snack]);
  for (const mark of marks.children) mark.setAttribute('href', '#' + snack + '-mark');
  marks.animate([{opacity: 0}, {opacity: 1, offset: .13}, {opacity: 1, offset: .8}, {opacity: 0}],
    {duration: 1950});
  if (!reducedMotion.matches) {
    button.querySelector('img').animate([
      { transform: 'scale(0)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }
    ], {duration: 360});
  }

  setTimeout(() => {
    if (matched) {
      wanted = snacks[(snacks.indexOf(wanted) + 1) % snacks.length];
      wish.querySelector('img').src = wanted.querySelector('img').src;
      wish.ariaLabel = wanted.ariaLabel;
      burst(center(face), 'sparkle', 10, .61);
    }
    friend.classList.remove('chewing');
    burst(center(face), 'heart', matched ? 5 : 2, .51);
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
    const {clientX: x, clientY: y} = event;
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

wish.onclick = () => wanted.click();
