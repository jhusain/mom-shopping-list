'use strict';

const key = 'mom-shopping-list.cart.v2';
const legacyKey = 'mom-shopping-list.checked.v1';
const lifetime = 72 * 60 * 60 * 1000;
const notice = document.querySelector('#notice');
const filters = document.querySelectorAll('[data-filter]');
const search = document.querySelector('input[type=search]');
const reset = document.querySelector('#reset');
const dialog = document.querySelector('dialog');
const summary = document.querySelector('#summary');
const progress = document.querySelector('progress');
const empty = document.querySelector('.empty');
const sections = document.querySelectorAll('section');
const boxes = [...document.querySelectorAll('input[type=checkbox]')];
const controls = new Map();
let filter = 'all';
let storageAvailable = true;

function warnAboutStorage() {
  storageAvailable = false;
  notice.hidden = false;
  notice.textContent = 'Storage is unavailable. This list will last only until you close or reload the page.';
}

function readCart() {
  const fresh = { loadedAt: Date.now(), quantities: {} };
  try {
    const stored = localStorage.getItem(key);
    if (!stored) {
      const previous = JSON.parse(localStorage.getItem(legacyKey) || '[]');
      if (Array.isArray(previous)) {
        for (const box of boxes) {
          if (previous.includes(box.id)) fresh.quantities[box.id] = 1;
        }
      }
      return fresh;
    }
    const saved = JSON.parse(stored);
    if (!Number.isFinite(saved?.loadedAt)) return fresh;
    fresh.loadedAt = saved.loadedAt;
    for (const box of boxes) {
      const count = saved.quantities?.[box.id];
      if (Number.isSafeInteger(count) && count > 0) fresh.quantities[box.id] = count;
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) warnAboutStorage();
  }
  return fresh;
}

function saveCart() {
  try {
    localStorage.setItem(key, JSON.stringify(cart));
    localStorage.removeItem(legacyKey);
  } catch {
    warnAboutStorage();
  }
}

function normalize(text) {
  return text.toLowerCase().replace(/['’]/g, '').replace(/\s+/g, ' ').trim();
}

function render() {
  const focused = document.activeElement;
  const activeRow = focused.closest('li');
  let checked = 0;
  for (const [box, {stepper, field}] of controls) {
    const quantity = cart.quantities[box.id] || 0;
    box.checked = quantity > 0;
    stepper.hidden = !box.checked;
    if (box.checked) checked++;
    if (field !== focused || !box.checked) field.value = String(quantity);
  }
  summary.textContent = checked + ' of ' + boxes.length + ' checked';
  progress.max = boxes.length;
  progress.value = checked;
  reset.disabled = checked === 0;
  for (const button of filters) {
    button.setAttribute('aria-pressed', button.dataset.filter === filter);
  }
  const query = normalize(search.value);
  const words = query.split(' ');
  const visible = [];
  for (const section of sections) {
    const category = normalize(section.querySelector('h2').textContent.replace(/\d+\s*$/, ''));
    let count = 0;
    for (const row of section.querySelectorAll('li')) {
      const box = row.querySelector('input[type=checkbox]');
      const text = normalize(row.querySelector('label').textContent) + ' ' + category;
      const matches = words.every(word => text.includes(word));
      row.hidden = !matches || (filter === 'todo' && box.checked) || (filter === 'done' && !box.checked);
      if (!row.hidden) {
        count++;
        visible.push(box);
      }
    }
    section.hidden = count === 0;
    section.querySelector('.count').textContent = count;
  }
  empty.hidden = visible.length > 0;
  if (!empty.hidden) {
    empty.querySelector('p').textContent = query ? 'No matching items'
      : filter === 'done' ? 'No items checked yet' : 'Everything is checked off!';
  }
  if (activeRow?.hidden) {
    const current = activeRow.querySelector('input[type=checkbox]');
    const next = visible.find(box => boxes.indexOf(box) > boxes.indexOf(current));
    (next || visible.at(-1) || document.querySelector('#show-all')).focus();
  } else if (focused.closest('.stepper')?.hidden) {
    activeRow.querySelector('input[type=checkbox]').focus();
  }
}

function setQuantity(box, quantity) {
  if (!Number.isSafeInteger(quantity) || quantity < 0) return;
  if (storageAvailable) cart = readCart();
  if (quantity) cart.quantities[box.id] = quantity;
  else delete cart.quantities[box.id];
  saveCart();
  render();
}

function addControls(box) {
  const name = box.closest('li').querySelector('.name').textContent;
  const group = document.createElement('div');
  group.className = 'controls';
  box.replaceWith(group);
  group.append(box, document.querySelector('#quantity-controls').content.cloneNode(true));
  const stepper = group.querySelector('.stepper');
  const field = group.querySelector('input[type=text]');
  controls.set(box, {stepper, field});
  field.setAttribute('aria-label', 'Quantity for ' + name);
  box.addEventListener('change', () => setQuantity(box, box.checked ? 1 : 0));
  for (const [selector, label, delta] of [['.minus', 'Decrease', -1], ['.plus', 'Increase', 1]]) {
    const button = group.querySelector(selector);
    button.setAttribute('aria-label', label + ' quantity for ' + name);
    button.addEventListener('click', () => {
      const current = cart.quantities[box.id] || 0;
      if (current) setQuantity(box, current + delta);
    });
  }
  field.addEventListener('focus', () => field.select());
  field.addEventListener('input', () => {
    if (/^\d+$/.test(field.value)) setQuantity(box, Number(field.value));
  });
  field.addEventListener('keydown', event => {
    if (event.key === 'Enter') field.blur();
  });
  field.addEventListener('blur', () => {
    field.value = String(cart.quantities[box.id] || 0);
  });
}

function showAll() {
  filter = 'all';
  search.value = '';
  render();
  filters[0].focus();
}

for (const box of boxes) addControls(box);
for (const button of filters) {
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    render();
  });
}
search.addEventListener('input', render);
document.querySelector('#show-all').addEventListener('click', showAll);
reset.addEventListener('click', () => {
  dialog.returnValue = '';
  dialog.showModal();
});
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'reset') return;
  if (storageAvailable) cart = readCart();
  cart.quantities = {};
  saveCart();
  showAll();
});
window.addEventListener('storage', event => {
  if (event.key === key || event.key === null) {
    cart = readCart();
    render();
  }
});

let cart = readCart();
const now = Date.now();
if (now - cart.loadedAt >= lifetime) cart.quantities = {};
cart.loadedAt = now;
saveCart();
render();
