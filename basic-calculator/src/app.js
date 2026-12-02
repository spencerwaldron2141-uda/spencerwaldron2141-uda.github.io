import { createCalculator } from './calc.js';

const calc = createCalculator();
const display = document.getElementById('display');
const keys = document.querySelectorAll('.key');

const KEYBOARD = { Enter: '=', '=': '=', Backspace: 'back', Escape: 'C', c: 'C', C: 'C', Delete: 'C' };

function fitDisplay() {
  const box = display.parentElement;
  box.style.fontSize = '';
  let size = parseFloat(getComputedStyle(box).fontSize);
  const room = box.clientWidth - 16;
  while (display.offsetWidth > room && size > 20) {
    size -= 2;
    box.style.fontSize = size + 'px';
  }
}

function render() {
  display.textContent = calc.display();
  fitDisplay();
  const op = calc.operator();
  keys.forEach((k) => k.classList.toggle('active', k.classList.contains('op') && k.dataset.key === op));
}

function press(key) {
  calc.press(key);
  render();
}

document.querySelector('.keys').addEventListener('click', (e) => {
  const btn = e.target.closest('.key');
  if (btn) press(btn.dataset.key);
});

document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const key = /^[0-9.+\-*/]$/.test(e.key) ? e.key : KEYBOARD[e.key];
  if (!key) return;
  e.preventDefault();
  press(key);
});

window.addEventListener('resize', fitDisplay);
render();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
}
