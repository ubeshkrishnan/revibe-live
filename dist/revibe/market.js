import { neighbourhood, areas } from './city.js'
import { remember, suggestions, sellerTools, libraryLink, setupLibrary, searchTools } from './discovery.js'
import { gallery, openViewer } from './gallery.js'
import { categoryNav, inDepartment, departments } from './departments.js'
import { buyerFee, round } from './rules.js'
import {
  s,
  $,
  admin,
  actions,
  forms,
  pages,
  esc,
  money,
  icon,
  link,
  btn,
  input,
  select,
  form,
  row,
  page,
  empty,
  item,
  staff,
  guest,
  user,
  name,
  photo,
  smallItem,
  timer,
  route,
  modal,
  toast,
  go,
} from './ui.js'

export const categories = [
  'Women',
  'Men',
  'Footwear',
  'Bags',
  'Accessories',
  'Jewellery',
  'Dresses',
  'Outerwear',
]
const circles = [0, 13, 2, 3, 22, 18, 20, 1]
const placeIcon =
  '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/></svg>'
const shoppingArea = () => !guest() && areas[user().localPin]
const cityButton = () =>
  btn(
    'city',
    placeIcon + (shoppingArea() ? shoppingArea() + ', Bengaluru' : 'Bengaluru') + icon('chevron-down', 15),
    'city-button',
    'Browse Bengaluru neighbourhoods',
  )
actions.city = () =>
  modal(
    'Shop Bengaluru',
    '<p>Browse by seller neighbourhood. Pickup and delivery coverage is simulated.</p>' +
      (guest() ? '' : link('location', 'Change my PIN code', 'tile')) +
      btn('area:all', 'All Bengaluru', 'tile') +
      Object.entries(areas)
        .map(([pin, area]) => btn('area:' + pin, area + ' · ' + pin + icon('chevron-right', 16), 'tile'))
        .join(''),
  )
actions.area = (pin) => {
  s.filters = areas[pin] ? { area: areas[pin] } : {}
  go('explore')
}
const logo = link('home', 'Re<span>Vibe</span>', 'logo')
pages.authFrame = (content) => `
  <header class="auth-bar">
    ${logo}
    ${link('home', icon('arrow-left', 17) + ' Back to shop', 'plain')}
  </header>
  <main class="auth-main">
    <div class="auth-photo" aria-hidden="true">
      <div>Good style.<br><i>Second life.</i></div>
    </div>
    <section class="auth-panel">${content}</section>
  </main>
  <div class="auth-foot">
    ${btn('demo', icon('circle-user-round', 17) + ' Demo controls', 'plain')}
    ${link('help', 'Help & support', 'plain')}
  </div>`
const nav = (to, i, title, count = 0) =>
  link(to, icon(i, 23) + (count ? `<em>${count}</em>` : ''), 'navicon', title)
let searchMode = 'Catalog'
const searchBox = () => `<form id="search" data-form="search">
  ${btn('searchMode', searchMode + icon('chevron-down', 15), 'search-type')}
  ${icon('search', 19)}
  <input type="search" name="query" autocomplete="off" placeholder="${searchMode === 'Members' ? 'Search members' : 'Search for items'}" aria-label="Search fashion" value="${['explore', 'members'].includes(route()[0]) && route()[1] !== 'new' && !Object.hasOwn(departments, route()[1]) ? esc(route()[1]) : ''}">${btn('photoSearch', icon('camera', 18), 'camera-search', 'Search by photo')}<div id="suggest"></div></form>`
actions.searchMode = () =>
  modal(
    'Search in',
    ['Catalog', 'Members']
      .map((mode) => btn('mode:' + mode, mode + (mode === searchMode ? icon('check', 18) : ''), 'tile'))
      .join(''),
  )
actions.mode = (mode) => {
  searchMode = mode
  const box = $('#search')
  box.outerHTML = searchBox()
  document.querySelector('dialog').close()
  $('#search input').focus()
}
const memberResults = (text) =>
  s.accounts
    .map((account, id) => ({ account, id }))
    .filter(
      ({ account, id }) =>
        !s.suspended.includes(id) && account.name.toLowerCase().includes(text.toLowerCase()),
    )
    .map(({ id, account }) =>
      link('closet/' + id, name(id) + '<small>' + esc(account.type) + '</small>', 'tile'),
    )
    .join('')
pages.members = (q = '') => page('Members', memberResults(q) || empty('No matching members.'))
const explore = (q) => 'explore/' + encodeURIComponent(q)
pages.header = () =>
  staff()
    ? `<header><div class="bar container">${logo}<strong>${s.role} workspace</strong>${btn('demo', 'Switch role ' + icon('chevron-down', 16), 'secondary demo')}</div><div class="staffbar">${link('ops', 'Overview')}${['Users', 'Listings', 'Orders', 'Parcels', 'Cases', 'Notifications', ...(admin() ? ['Exceptions', 'Refunds', 'Payouts'] : [])].map((k) => link('ops/' + k, k)).join('')}</div></header>`
    : `<header class="shop-head"><div class="bar container">
 ${btn('mobileCatalog', icon('menu', 22), 'mobile-menu', 'Browse categories')}${logo}
 ${searchBox()}
 <div class="tools">
 ${guest() ? link('login', 'Sign up | Log in', 'secondary guest-login') : `<span class="desktop">${nav('inbox', 'message-circle', 'Inbox')}</span>`}
 <div class="shop-icons ${guest() ? 'guest-icons' : ''}">${nav('saved', 'heart', 'Saved items', s.saved.length)}${nav('bag', 'shopping-bag', 'Shopping bag', s.cart.length)}</div>
 ${guest() ? '' : `<span class="desktop">${nav('account', 'user', 'Account')}</span>`}
 ${link('sell', 'Sell now', 'primary sell')}${link('help', icon('circle-question-mark', 23), 'help-link', 'Help centre')}
 ${btn('demo', s.role + ' ' + icon('chevron-down', 16), 'plain demo', 'Demo controls')}
 </div></div>${categoryNav()}</header>`
actions.mobileCatalog = () =>
  modal(
    'Shop categories',
    cityButton() +
      link('explore', 'Shop all', 'tile') +
      Object.entries(departments)
        .map(
          ([dept, groups]) =>
            `<details><summary>${esc(dept)}</summary>${link(explore(dept), 'All ' + esc(dept), 'tile')}${groups
              .map(
                ([
                  glyph,
                  group,
                  types,
                ]) => `<details class="mobile-group"><summary>${icon(glyph, 19)} ${esc(group)}</summary>
 ${['', ...types.split('|')].map((leaf) => link([explore(dept), encodeURIComponent(group), encodeURIComponent(leaf)].join('/'), esc(leaf || 'All'), 'tile')).join('')}</details>`,
              )
              .join('')}</details>`,
        )
        .join(''),
  )
pages.footer = () =>
  staff()
    ? ''
    : `<footer><div class="container">${logo}<div>${[
        ['about', 'About ReVibe'],
        ['help', 'Help & support'],
        ['faq', 'FAQ'],
        ['policy', 'Shipping & returns'],
        ['terms', 'Terms'],
        ['privacy', 'Privacy'],
        ['recent', 'Recently viewed'],
        ['alerts', 'Notifications'],
      ]
        .map(([a, b]) => link(a, b))
        .join('')}</div>${btn('demo', 'Demo controls', 'plain')}</div></footer><aside>${[
        ['home', 'house', 'Home'],
        ['explore', 'compass', 'Explore'],
        ['sell', 'plus', 'Sell'],
        ['inbox', 'message-circle', 'Inbox'],
        ['account', 'user', 'Account'],
      ]
        .map(([r, i, l]) => link(r, icon(i) + l, route()[0] === r ? 'current' : ''))
        .join('')}</aside>`
const available = (p) => p && !p.hidden && !s.suspended.includes(p.seller) && p.state === 'Active'
export const purchasable = (p) =>
  available(p) ||
  (p &&
    !p.hidden &&
    !p.paid &&
    !s.suspended.includes(p.seller) &&
    p.state === 'Reserved' &&
    p.buyer === s.actor)
const favorite = (p, count = false) =>
  btn(
    'save:' + p.id,
    icon('heart', count ? 16 : 19) +
      (count ? '<span>' + ((p.likes ?? 0) + Number(s.saved.includes(p.id))) + '</span>' : ''),
    'heart ' + (s.saved.includes(p.id) ? 'liked' : ''),
    s.saved.includes(p.id) ? 'Remove from saved' : 'Save item',
  )
function sellerLink(id) {
  return link(
    'closet/' + id,
    `<span class="monogram">${name(id).slice(0, 1)}</span>${name(id)}`,
    'seller-link',
  )
}
const cardMoney = (amount) =>
  '₹' + amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
function card(p) {
  const status = !available(p) ? `<small>${p.hidden ? 'Hidden' : p.state}</small>` : ''
  const meta = [p.size === 'One size' ? '' : p.size, p.condition].filter(Boolean).map(esc).join(' · ')
  return `<article><div class="shot">${link('item/' + p.id, photo(p))}${favorite(p, true)}${status}</div>
  ${link(
    'item/' + p.id,
    `<b>${esc(p.brand)}</b><span class="card-description">${esc(p.title)}</span><span>${meta}</span><span class="item-area">${placeIcon}${neighbourhood(p.origin)}</span>
  <strong>${cardMoney(p.price)}</strong><span class="included">${cardMoney(round(p.price + buyerFee(p.price)))} incl. ${icon('info', 13)}</span>`,
    'caption',
    esc(p.title) + ' including sample buyer fee',
  )}
  </article>`
}
const newest = (list) =>
  [...list].sort((a, b) => {
    const priority = (p) => (p.id >= 1000 ? -p.id : p.id > 28 ? p.id - 29 : p.id > 22 ? p.id - 11 : p.id + 18)
    return priority(a) - priority(b)
  })
actions.brands = () => {
  const brands = [...new Set(s.items.filter(available).map((p) => p.brand))].sort()
  modal(
    'Shop by brand',
    brands.map((brand) => link(explore(brand), esc(brand) + icon('chevron-right', 16), 'tile')).join(''),
  )
}
export const grid = (list) =>
  list.length ? `<div class="grid">${list.map(card).join('')}</div>` : empty('No pieces here yet.')
const section = (title, to, body) =>
  `<section class="collection"><div class="row"><h2>${title}</h2>${link(to, 'View all', 'plain')}</div>${body}</section>`
let slide = 0
const stories = [
  ['Ready to clear out your wardrobe?', 'Learn how it works', 'Sell now', 'sell'],
  ['The denim edit', 'Explore all fashion', 'Shop denim', explore('Denim')],
  ['Bags worth a second look', 'Explore all fashion', 'Shop bags', explore('Bags')],
]
actions.slide = (n) => {
  slide = (slide + Number(n) + stories.length) % stories.length
  const hero = $('.hero')
  hero.className = 'hero slide' + slide
  hero.innerHTML = storyContent()
}
function storyContent() {
  const [title, description, cta, to] = stories[slide]
  return `<div class="copy"><div class="campaign-box">${cityButton()}
 <h1>${title}</h1>${link(to, cta, 'primary')}${slide === 0 ? btn('sellingGuide', description, 'plain') : link('explore', description, 'plain')}</div></div>
 <div class="story-switch">${stories.map((story, i) => btn('slide:' + (i - slide), '', i === slide ? 'chosen' : '', 'Show ' + story[2])).join('')}</div>`
}
actions.sellingGuide = () =>
  modal(
    'How selling works',
    `<h3>1. List a piece</h3><p>Upload up to six photos, describe its condition and choose your price.</p><h3>2. Pack it for pickup</h3><p>Once payment is verified, confirm your payout method and mark the parcel ready within 24 hours.</p><h3>3. Get paid</h3><p>Payout is requested after the buyer accepts the item or the inspection period ends without a claim.</p>${link('sell', 'Sell now', 'primary')}`,
  )
actions.rail = (direction) => {
  const rail = $('.rail .grid')
  const edge = rail.scrollWidth - rail.clientWidth
  const next =
    rail.scrollLeft + Number(direction) * (rail.clientWidth + parseFloat(getComputedStyle(rail).columnGap))
  rail.scrollTo({
    left:
      direction > 0 && rail.scrollLeft >= edge - 1 ? 0 : direction < 0 && rail.scrollLeft < 1 ? edge : next,
    behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
  })
}
pages.home = () => {
  const arrivals = newest(s.items.filter(available))
  const area = shoppingArea()
  if (area)
    arrivals.sort(
      (a, b) => Number(neighbourhood(b.origin) === area) - Number(neighbourhood(a.origin) === area),
    )
  return `<section class="hero slide${slide}" aria-label="Featured collections" aria-live="polite">${storyContent()}</section>
 <section class="collection feed" aria-label="Latest listings">${grid(arrivals.slice(0, 15))}</section>
 <section class="collection rail"><div class="row"><h2>More to explore</h2>
 <div class="rail-tools">${link('explore/new', 'View all', 'plain')}${btn('rail:-1', icon('chevron-right', 18), 'circle previous', 'Previous items')}${btn('rail:1', icon('chevron-right', 18), 'circle', 'Next items')}</div></div>
 ${grid(arrivals.slice(15))}</section>
 <section class="collection brand-section"><div class="row"><h2>Shop by brand</h2>${btn('brands', 'View all', 'plain')}</div>
 <div class="brand-list">${[...new Set(arrivals.map((p) => p.brand))]
   .slice(0, 10)
   .map((brand) => link(explore(brand), esc(brand)))
   .join('')}</div></section>
 ${section('Popular categories', 'explore', `<div class="categories">${categories.map((c, i) => link(explore(c), `<img src="../fashion/${circles[i]}.jpg" loading="lazy" alt="">${c}`)).join('')}</div>`)}
 ${section(
   'The style edit',
   'explore',
   `<div class="features">${[
     ['Outerwear', 0],
     ['Sneakers', 3],
     ['Dresses', 5],
   ]
     .map(([c, n]) =>
       link(
         explore(c),
         `<img loading="lazy" alt="" src="look${n}.webp"><b>${c} ${icon('arrow-right', 17)}</b>`,
       ),
     )
     .join('')}</div>`,
 )}

 ${s.recent.length ? section('Recently viewed', 'recent', grid(s.recent.slice(0, 5).map(item))) : ''}`
}
const match = (p, q) =>
  categories.includes(q)
    ? [p.category, p.kind].includes(q)
    : [
        p.brand,
        p.title,
        p.category,
        p.kind,
        p.color,
        p.condition,
        neighbourhood(p.origin),
        'Bengaluru Bangalore',
        p.origin.slice(-6),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase())
document.addEventListener('focusin', (e) => {
  if (e.target.matches('#search input') && searchMode === 'Catalog' && !e.target.value)
    $('#suggest').innerHTML = suggestions()
})
forms.search = (f) => {
  if (searchMode === 'Catalog') remember(f.query.trim())
  s.filters = {}
  go(searchMode === 'Members' ? 'members/' + encodeURIComponent(f.query.trim()) : explore(f.query.trim()))
}
document.addEventListener('input', (e) => {
  if (e.target.name !== 'query') return
  const q = e.target.value.trim()
  if (searchMode === 'Members') {
    $('#suggest').innerHTML = memberResults(q) || '<p>No matching members</p>'
    return
  }
  $('#suggest').innerHTML = q
    ? s.items
        .filter((p) => available(p) && match(p, q))
        .slice(0, 4)
        .map(smallItem)
        .join('') + link(explore(q), 'Search for “' + esc(q) + '”', 'tile')
    : suggestions()
})
const facetValue = (p, key) => (key === 'area' ? neighbourhood(p.origin) : p[key])
const facets = {
  area: 'Bengaluru neighbourhood',
  category: 'Category',
  kind: 'Style',
  size: 'Size',
  condition: 'Condition',
  color: 'Colour',
  brand: 'Brand',
}
actions.filters = () =>
  modal(
    'Filters',
    form(
      'filters',
      Object.entries(facets)
        .map(([k, l]) =>
          select(k, l, ['All', ...new Set(s.items.map((p) => facetValue(p, k)))], s.filters?.[k]),
        )
        .join('') + input('max', 'Maximum price (₹)', s.filters?.max, 'type="number" min="1"'),
      'Show results',
      btn('clear', 'Clear filters', 'plain'),
    ),
  )
actions.styleFilter = (encoded) => {
  const kind = decodeURIComponent(encoded)
  s.filters ??= {}
  if (s.filters.kind === kind) delete s.filters.kind
  else s.filters.kind = kind
  go()
}
actions.unfilter = (key) => {
  delete s.filters[key]
  go()
}
actions.clear = () => {
  s.filters = {}
  go()
}
forms.filters = (f) => {
  s.filters = f
  go()
}
function resultsFor(fits, filters) {
  return s.items.filter(
    (p) =>
      !p.hidden &&
      !s.suspended.includes(p.seller) &&
      !['Closed', 'Sold', 'Paused'].includes(p.state) &&
      fits(p) &&
      Object.entries(filters).every(
        ([k, v]) => !v || v === 'All' || (k === 'max' ? p.price <= +v : facetValue(p, k) === v),
      ),
  )
}
const queryMatches =
  (q = '', group = '', leaf = '') =>
  (p) =>
    Object.hasOwn(departments, q) ? inDepartment(p, q, group, leaf) : !q || q === 'new' || match(p, q)
setupLibrary(
  ({ path, filters }) =>
    resultsFor(queryMatches(...path.split('/').slice(1).map(decodeURIComponent)), filters),
  (list) => grid(newest(list)),
  available,
)
pages.explore = (q = '', group = '', leaf = '') => {
  const department = Object.hasOwn(departments, q)
  const fits = queryMatches(q, group, leaf)
  const crumbs = department
    ? `<div class="crumbs">${[q, group, leaf]
        .filter(Boolean)
        .map((label, i, parts) =>
          link(
            'explore/' +
              parts
                .slice(0, i + 1)
                .map(encodeURIComponent)
                .join('/'),
            esc(label),
          ),
        )
        .join(' / ')}</div>`
    : ''
  const activeFilters = Object.entries(s.filters || {}).filter(([, v]) => v && v !== 'All')
  let list = resultsFor(fits, s.filters || {})
  list = newest(list)
  if (s.sort === 'Lowest price') list.sort((a, b) => a.price - b.price)
  if (s.sort === 'Highest price') list.sort((a, b) => b.price - a.price)
  const styles = [...new Set(s.items.filter((p) => available(p) && fits(p)).map((p) => p.kind))]
  const quickStyles =
    styles.length > 1
      ? `<div class="quick-styles">${styles
          .slice(0, 7)
          .map((k) =>
            btn('styleFilter:' + encodeURIComponent(k), esc(k), s.filters?.kind === k ? 'selected' : ''),
          )
          .join('')}</div>`
      : ''
  return page(
    q === 'new' ? 'New arrivals' : esc(leaf || group || q) || 'Explore items',
    `${crumbs}${searchTools()}<div class="browse-tabs">${['All', ...categories].map((c) => link(c === 'All' ? 'explore' : explore(c), c, c === q || (!q && c === 'All') ? 'selected' : '')).join('')}
    </div>${quickStyles}
    <div class="row sorting">${btn('brands', 'Brands ' + icon('chevron-down', 15), 'brand-menu')}<span>${list.length} pieces</span>${btn('filters', icon('sliders-horizontal', 17) + ' Filters' + (activeFilters.length ? ' (' + activeFilters.length + ')' : ''))}
    ${select('sort', '', ['Newest', 'Lowest price', 'Highest price'], s.sort, 'aria-label="Sort products"')}</div>
    ${activeFilters.length ? `<div class="filter-chips">${activeFilters.map(([key, v]) => btn('unfilter:' + key, (key === 'max' ? 'Under ' + money(v) : esc(v)) + ' ' + icon('x', 14))).join('')}${btn('clear', 'Clear all', 'plain')}</div>` : ''}${grid(list)}`,
    true,
  )
}
pages.saved = () => page('Saved items', libraryLink() + grid(s.saved.map(item)), true)
pages.recent = () => page('Recently viewed', grid(s.recent.map(item)), true)
pages.closet = (id) =>
  s.accounts[id] &&
  page(
    name(id),
    `<p>${s.accounts[id].type} seller · Bengaluru</p>` +
      sellerTools(id) +
      grid(s.items.filter((p) => p.seller == id && available(p))),
    true,
  )
actions.save = (id) => {
  id = +id
  const has = s.saved.includes(id)
  const source = document.activeElement.closest('.collection')
  const shelf = source ? [...document.querySelectorAll('.collection')].indexOf(source) : -1
  s.saved = has ? s.saved.filter((i) => i !== id) : [id, ...s.saved]
  const rail = $('.rail .grid')
  const position = rail?.scrollLeft
  go(null, has ? 'Removed from saved' : 'Saved to wishlist')
  if (position) $('.rail .grid').scrollLeft = position
  const scope = document.querySelectorAll('.collection')[shelf] || document
  scope.querySelector('[data-do="save:' + id + '"]')?.focus({ preventScroll: true })
}
actions.zoom = (id, index) => openViewer(item(id), Number(index))
pages.item = (id, i = 0) => {
  const p = item(id)
  if (!p) return
  const related = newest(s.items.filter((x) => x.id !== p.id && available(x)))
    .sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category))
    .slice(0, 5)
  s.recent = [p.id, ...s.recent.filter((x) => x !== p.id)].slice(0, 20)
  const own = s.actor === p.seller && !guest() && !staff()
  const canEditOwn = own && !p.paid && !p.blocked && p.state !== 'Closed'
  const canPauseOwn =
    own &&
    !p.hidden &&
    !p.paid &&
    !p.blocked &&
    !s.suspended.includes(s.actor) &&
    ['Active', 'Paused'].includes(p.state)
  return `<div class="detailpage">${btn('back', icon('arrow-left', 17) + ' Back', 'plain')}<div class="detail">${gallery(p, +i)}<div class="info"><div class="row breadcrumb">${link(explore(p.category), esc(p.category) + ' / ' + esc(p.kind))}${favorite(p)}</div><div class="brand-title">${link(explore(p.brand), esc(p.brand))}</div><h1>${esc(p.title)}</h1><h2>${money(p.agreed ?? p.price)}<small class="included">${money(round((p.agreed ?? p.price) + buyerFee(p.agreed ?? p.price)))} incl. sample buyer fee · Shipping calculated at checkout</small></h2>${row('Condition', esc(p.condition))}${row('Size', esc(p.size)) + (p.detail ? row('Details', esc(p.detail)) : '')}${row('Colour', esc(p.color))}${row('Ships from', neighbourhood(p.origin) + ', Bengaluru')}${row('Availability', p.hidden ? 'Hidden' : p.state)}<p>${esc(p.description || 'One piece available.')}</p>
 ${p.until && !p.paid && p.state === 'Reserved' ? timer(p.until) : ''}
 ${
   own
     ? `<p class="own-note">This is your listing.</p><div class="buy">${canEditOwn ? btn('edit:' + id, 'Edit listing', 'primary') : ''}${canPauseOwn ? btn('pauseListing:' + id, p.state === 'Paused' ? 'Resume listing' : 'Pause listing', 'secondary') : ''}${link('studio', 'Manage in Seller studio', canEditOwn ? 'secondary' : 'primary')}</div>`
     : purchasable(p) && !staff()
       ? `<div class="buy">${btn('add:' + id, 'Add to bag', 'secondary')}${btn('buy:' + id, 'Buy now', 'primary')}${available(p) ? btn('offer:' + id, 'Make offer', 'secondary') : ''}</div>`
       : ''
 }
 <hr><div class="seller-line">${sellerLink(p.seller)}${link('closet/' + p.seller, (own ? 'View my closet ' : 'View closet ') + icon('arrow-right', 16), 'plain')}</div>${sellerTools(p.seller, p.id)}${own ? '' : `<div class="wrap">${link('chat/' + id, 'Message seller', 'secondary')}${btn('report:' + id, 'Report listing', 'plain')}</div>`}${link('policy', 'Shipping & returns →', 'plain')}</div></div></div>${related.length ? section('You may also like', 'explore', grid(related)) : ''}`
}
actions.add = (id, buy = false) => {
  if (!purchasable(item(id))) return toast('Unavailable')
  if (!s.cart.includes(+id)) s.cart.push(+id)
  s.skip = buy ? s.cart.filter((i) => i != id) : s.skip.filter((i) => i != id)
  go('bag', 'Added to bag')
}
actions.buy = (id) => actions.add(id, true)
actions.photoSearch = () => {
  modal(
    'Search by photo',
    '<p>Choose a photo to find similar colours. Your image stays on this device.</p><input type="file" id="match-photo" accept="image/*" aria-label="Choose a photo"><div id="matches" aria-live="polite"></div>',
  )
  const results = $('#matches')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 12
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  function colour(image) {
    ctx.drawImage(image, 0, 0, 12, 12)
    const rgb = [0, 0, 0],
      pixels = ctx.getImageData(0, 0, 12, 12).data
    for (let i = 0; i < pixels.length; i++) if (i % 4 !== 3) rgb[i % 4] += pixels[i] / 144
    return rgb
  }
  $('#match-photo').onchange = async ({ target }) => {
    if (!target.files.length) return
    target.disabled = true
    results.textContent = 'Finding similar colours...'
    try {
      const bitmap = await createImageBitmap(target.files[0])
      const query = colour(bitmap)
      bitmap.close()
      const scored = await Promise.all(
        s.items.filter(available).map(async (product) => {
          try {
            const image = new Image()
            image.src = product.photos[0]
            await image.decode()
            return { product, distance: Math.hypot(...colour(image).map((v, i) => v - query[i])) }
          } catch {
            return null
          }
        }),
      )
      results.innerHTML =
        scored
          .filter(Boolean)
          .sort((a, b) => a.distance - b.distance)
          .slice(0, 5)
          .map(({ product }) => smallItem(product))
          .join('') || 'No items available.'
    } catch {
      results.textContent = 'Choose a readable image and try again.'
    } finally {
      target.disabled = false
    }
  }
}
