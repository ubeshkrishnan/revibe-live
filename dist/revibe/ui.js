import icons from './icons.js'
import { read, seed, save, catalogItems } from './store.js'
import { now, hour, tick, note } from './rules.js'
const catalog = await fetch('./catalog.json')
  .then((r) => r.json())
  .catch(() => null)
if (!catalog && !read()) {
  document.querySelector('#app').innerHTML =
    '<h2>Couldn’t load the collection</h2><button onclick="location.reload()">Retry</button>'
  throw Error('Missing catalog')
}
export const s = read() || seed(catalog)
// Add new sample listings to returning demo sessions without replacing edited items.
if (catalog) {
  const existing = new Set(s.items.map((p) => p.id))
  s.items.push(...catalogItems(catalog).filter((p) => !existing.has(p.id)))
}
export const $ = (q) => document.querySelector(q),
  dialog = $('dialog'),
  actions = {},
  forms = {},
  pages = {}
export const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const money = (v) => '₹' + Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const icon = (name, size = 21) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ''}</svg>`
export const link = (route, text, cls = '', title = '') =>
  `<a href="#${esc(route)}" class="${cls}" ${title ? `aria-label="${title}" title="${title}"` : ''}>${text}</a>`
export const btn = (id, text, cls = 'secondary', title = '') =>
  `<button type="button" data-do="${esc(id)}" class="${cls}" ${title ? `aria-label="${title}" title="${title}"` : ''}>${text}</button>`
export const input = (name, label, value = '', attr = 'required') =>
  `<label>${label}<input name="${name}" value="${esc(value)}" ${attr}></label>`
export const select = (name, label, list, value, attr = '') =>
  `<label>${label}<select name="${name}" ${attr}>${list.map((x) => `<option ${x === value ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`
export const form = (id, fields, submit, extra = '') =>
  `<form data-form="${id}">${fields}<small role="alert"></small><button class="primary">${submit}</button>${extra}</form>`
export const panel = (title, body) => `<section class="panel"><h3>${title}</h3>${body}</section>`
export const row = (a, b) => `<div class="row"><span>${a}</span><strong>${b}</strong></div>`
export const page = (title, body, wide = false) =>
  `<div class="${wide ? 'wide' : 'narrow'}">${btn('back', icon('arrow-left', 17) + ' Back', 'plain')}<h1>${title}</h1>${body}</div>`
export const empty = (msg) =>
  `<div class="empty"><p>${msg}</p>${link('explore', 'Explore fashion', 'primary')}</div>`
export const item = (id) => s.items.find((x) => x.id == id),
  order = (id) => s.orders.find((x) => x.id == id),
  user = () => s.accounts[s.actor],
  staff = () => ['Admin', 'Support'].includes(s.role)
export const seller = () => s.role === 'Seller',
  admin = () => s.role === 'Admin',
  guest = () => s.role === 'Guest'
export const name = (id) => esc(s.accounts[id].name)
export const photo = (p, i = 0) => `<img src="${esc(p.photos[i])}" alt="${esc(p.title)}" loading="lazy">`
export const smallItem = (p) =>
  link(
    'item/' + p.id,
    photo(p) + `<span><b>${esc(p.brand)}</b><br>${esc(p.title)} · ${esc(p.size)}</span>`,
    'mini',
  )
export const date = (t) =>
  new Date(t).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
export const left = (t) => {
  let min = Math.ceil((t - now(s)) / 60000)
  return min <= 0 ? 'Time elapsed' : Math.floor(min / 60) + 'h ' + (min % 60) + 'm left'
}
export const timer = (t) => `<b class="timer" data-end="${t}">${left(t)}</b>`
export const route = () =>
  location.hash
    .slice(1)
    .split('/')
    .map((x) => {
      try {
        return decodeURIComponent(x)
      } catch {
        return ''
      }
    })
export const modal = (title, content) => {
  dialog.innerHTML = btn('close', icon('x'), 'close', 'Close') + `<h2>${title}</h2>${content}`
  if (!dialog.open) dialog.showModal()
}
let timeout
export function toast(msg) {
  $('#toast').textContent = msg
  clearTimeout(timeout)
  timeout = setTimeout(() => ($('#toast').textContent = ''), 3400)
}
export function commit() {
  try {
    save(s)
  } catch {
    toast('Browser storage full. Changes are temporary.')
  }
}
export function go(to, msg) {
  dialog.close()
  commit()
  if (msg) toast(msg)
  if (to != null && location.hash !== '#' + to) location.hash = to
  else render()
}
export function render(persist = true) {
  tick(s)
  const [path, ...args] = route(),
    key = path || 'home'
  const guarded = ![
    'home',
    'explore',
    'item',
    'closet',
    'members',
    'recent',
    'saved',
    'bag',
    'help',
    'about',
    'policy',
    'terms',
    'privacy',
    'faq',
    'login',
    'register',
    'forgot',
    'reset',
    'otp',
    'recovery',
    'contact',
  ].includes(key)
  const customerOnly = [
    'sell',
    'studio',
    'profile',
    'methods',
    'addresses',
    'bag',
    'payment',
    'review',
    'delivery',
    'orders',
    'payments',
    'chat',
    'inbox',
    'account',
    'preferences',
    'library',
    'location',
  ]
  const pendingLocation = !guest() && !staff() && user().locationPending
  const screen = pendingLocation
    ? pages.location
    : staff() && customerOnly.includes(key)
      ? () => pages.ops()
      : guest() && guarded
        ? pages.login
        : pages[key]
  const html = screen?.(...args) ?? empty('We couldn’t find that page.')
  const auth =
    !pendingLocation &&
    (screen === pages.login || ['register', 'otp', 'forgot', 'reset', 'recovery'].includes(key))
  document.body.classList.toggle('auth', auth)
  $('#app').innerHTML = pendingLocation
    ? '<header class="location-head"><span class="logo">ReVibe</span></header><main>' + html + '</main>'
    : auth
      ? pages.authFrame(html)
      : pages.header() + `<main>${html}</main>` + pages.footer()
  document.body.classList.toggle('staff', staff())
  if (persist) commit()
}
actions.close = () => dialog.close()
actions.back = () => (history.length > 1 ? history.back() : go('home'))
actions.reset = () => {
  document.dispatchEvent(new Event('demo-reset'))
  Object.keys(s).forEach((k) => delete s[k])
  Object.assign(s, seed(catalog))
  go('home', 'Demo restored')
}
actions.role = (role, id) => {
  s.role = role
  if (role === 'Seller') {
    s.actor = Number(id ?? s.shop)
    s.shop = s.actor
  } else if (role === 'Buyer') {
    if (id != null) s.actor = Number(id)
  } else {
    s.actor = 0
  }
  const dest = staff() ? 'ops' : seller() ? 'studio' : 'home'
  go(dest, role === 'Guest' || staff() ? role + ' view' : role + ' · ' + s.accounts[s.actor].name)
}
actions.clock = (n) => {
  s.offset += Number(n) * hour
  tick(s)
  go(null, 'Demo time · ' + date(now(s)))
}
actions.demo = () => {
  const accountRole = s.role === 'Buyer' ? 'Buyer' : 'Seller'
  modal(
    'Demo controls',
    `<p class="demo-meta">${date(now(s))} · ${s.role}${guest() || staff() ? '' : ' · ' + esc(s.accounts[s.actor].name)}</p><div class="demo-roles">${['Guest', 'Buyer', 'Support', 'Admin'].map((r) => btn('role:' + r, r, s.role === r ? 'primary' : 'secondary')).join('')}</div><h3>Switch account (${accountRole})</h3><div class="demo-sellers">${s.accounts
      .map(
        (a, i) =>
          `<div class="demo-account-row${!guest() && !staff() && s.actor === i ? ' selected-tile' : ''}"><span><strong>${esc(a.name)}</strong><small>${a.type}</small></span><span class="demo-account-btns">${btn('role:Buyer:' + i, 'Buyer', s.role === 'Buyer' && s.actor === i ? 'primary' : 'secondary')}${btn('role:Seller:' + i, 'Seller', s.role === 'Seller' && s.actor === i ? 'primary' : 'secondary')}</span></div>`,
      )
      .join('')}</div><h3>Advance demo time</h3><div class="demo-times">${[0.1, 1, 12, 24, 72, 168, 8760].map((n) => btn('clock:' + n, n === 0.1 ? '+6 min' : n === 8760 ? '+1 year' : '+' + n + 'h', 'secondary')).join('')}</div><div class="demo-foot"><small>Use fictional details only. All payments, messages and shipments are simulated.</small>${btn('confirmReset', 'Reset demo', 'plain')}</div>`,
  )
}
actions.confirmReset = () =>
  modal('Clear local demo changes?', btn('reset', 'Restore sample data', 'primary'))
export const terms = 'Illustrative amounts only. Commercial rates and providers are pending.'
export const notify = (msg, to) => note(s, msg, to)
export { validPin } from './city.js'
export async function compress(file) {
  if (!file?.size || !file.type.startsWith('image/')) throw Error('Choose a photo.')
  const img = await createImageBitmap(file),
    c = document.createElement('canvas'),
    ratio = Math.min(1, 800 / Math.max(img.width, img.height))
  c.width = img.width * ratio
  c.height = img.height * ratio
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  img.close()
  return c.toDataURL('image/jpeg', 0.7)
}
