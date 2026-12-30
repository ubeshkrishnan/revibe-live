import {
  s,
  user,
  guest,
  staff,
  btn,
  link,
  icon,
  actions,
  pages,
  page,
  go,
  esc,
  name,
  money,
  modal,
  photo,
  dialog,
  toast,
} from './ui.js'

const personal = () => !guest() && !staff()
const searches = () => (user().searches ??= [])
const followed = () => (user().followed ??= [])
const recent = () => (user().queries ??= [])
export function remember(q) {
  if (!personal() || !q) return
  user().queries = [q, ...recent().filter((v) => v.toLowerCase() !== q.toLowerCase())].slice(0, 6)
}
export function suggestions() {
  if (!personal()) return ''
  return (
    '<div class="history-links">' +
    link('library', 'Saved searches & following ' + icon('chevron-right', 16), 'tile') +
    searches()
      .slice(0, 3)
      .map((v, i) => btn('repeatSearch:' + i, icon('heart', 16) + esc(v.title), 'tile'))
      .join('') +
    (recent().length
      ? '<div class="row"><b>Recent searches</b>' + btn('clearQueries', 'Clear', 'plain') + '</div>'
      : '') +
    recent()
      .map((q) => link('explore/' + encodeURIComponent(q), esc(q), 'tile'))
      .join('') +
    '</div>'
  )
}
actions.clearQueries = () => {
  user().queries = []
  go()
  document.querySelector('#search input').focus()
}
function querySpec() {
  const path = location.hash.slice(1)
  const filters = Object.fromEntries(
    Object.entries(s.filters || {})
      .filter(([, v]) => v && v !== 'All')
      .sort(([a], [b]) => a.localeCompare(b)),
  )
  const sort = s.sort || 'Newest'
  const key = JSON.stringify([path, filters, sort])
  return { path, filters, sort, key }
}
export function searchTools() {
  if (!personal()) return ''
  const saved = searches().some((v) => v.key === querySpec().key)
  return (
    '<div class="search-actions">' +
    btn(
      'bookmarkSearch',
      icon('heart', 16) + (saved ? 'Search saved' : 'Save search'),
      saved ? 'secondary marked' : 'secondary',
    ) +
    link('library', 'Saved searches', 'plain') +
    '</div>'
  )
}
actions.bookmarkSearch = () => {
  if (!personal()) return
  const spec = querySpec()
  const index = searches().findIndex((v) => v.key === spec.key)
  if (index >= 0) searches().splice(index, 1)
  else
    searches().unshift({
      ...spec,
      title: document.querySelector('main h1').textContent,
      seen: libraryResults(spec).map((p) => p.id),
    })
  go(null, index >= 0 ? 'Search removed' : 'Search saved')
}
actions.repeatSearch = (i) => {
  const entry = searches()[i]
  if (!entry) return
  s.filters = { ...entry.filters }
  s.sort = entry.sort
  entry.seen = libraryResults(entry).map((p) => p.id)
  go(entry.path)
}
actions.deleteSearch = (i) => {
  searches().splice(+i, 1)
  go(null, 'Search removed')
}
export const libraryLink = () =>
  personal() ? link('library', 'Saved searches & following ' + icon('chevron-right', 16), 'tile') : ''
let libraryResults
export function setupLibrary(results, grid, available) {
  libraryResults = results
  pages.library = () => {
    const cards = searches()
      .map((v, i) => {
        const matches = results(v).filter(available)
        const added = matches.filter((p) => !v.seen.includes(p.id)).length
        const details = Object.entries(v.filters).map(([k, value]) =>
          k === 'max' ? 'Up to ' + money(value) : value,
        )
        return (
          '<div class="library-row">' +
          btn(
            'repeatSearch:' + i,
            '<b>' +
              esc(v.title) +
              '</b><small>' +
              esc([...details, v.sort].join(' · ')) +
              '</small><span>' +
              matches.length +
              ' available' +
              (added ? ' · ' + added + ' new' : '') +
              '</span>',
            'open-search',
          ) +
          btn('deleteSearch:' + i, 'Remove', 'plain') +
          '</div>'
        )
      })
      .join('')
    const sellers = followed()
      .map(
        (id) =>
          '<div class="library-row">' +
          link('closet/' + id, name(id), 'plain') +
          btn('follow:' + id, 'Unfollow', 'plain') +
          '</div>',
      )
      .join('')
    const items = s.items.filter((p) => followed().includes(p.seller) && available(p))
    return page(
      'Saved searches & following',
      '<div class="library"><section><h2>Saved searches</h2>' +
        (cards ||
          '<p>Choose filters on a results page and select Save search.</p>' +
            link('explore', 'Browse items', 'secondary')) +
        '</section><section><h2>Following</h2>' +
        (sellers || '<p>Open a seller’s closet and select Follow seller to see their listings here.</p>') +
        '</section></div>' +
        (items.length ? '<h2>From sellers you follow</h2>' + grid(items) : ''),
      true,
    )
  }
}
actions.follow = (id) => {
  if (!personal() || +id === s.actor || !s.accounts[id]) return
  const index = followed().indexOf(+id)
  if (index === -1) followed().push(+id)
  else followed().splice(index, 1)
  go(null, index < 0 ? 'Following seller' : 'Seller unfollowed')
}
const choices = (id) =>
  s.items.filter((p) => p.seller === id && p.state === 'Active' && !p.hidden && !s.suspended.includes(id))
export function sellerTools(id, selected) {
  id = +id
  if (staff() || (!guest() && id === s.actor)) return ''
  if (guest()) return link('login', 'Log in to follow or bundle', 'plain')
  return (
    '<div class="seller-tools">' +
    btn('follow:' + id, followed().includes(id) ? 'Unfollow' : 'Follow seller', 'secondary') +
    (choices(id).length > 1
      ? btn('bundle:' + id + ':' + (selected || ''), 'Create bundle', 'secondary')
      : '') +
    '</div>'
  )
}
actions.bundle = (id, selected) => {
  if (!personal() || +id === s.actor) return
  const products = choices(+id).sort((a, b) => Number(b.id === +selected) - Number(a.id === +selected))
  modal(
    'Bundle from ' + name(id),
    '<p>Choose at least two items. Shipping and fees are calculated at checkout.</p><div class="bundle-options">' +
      products
        .map(
          (p) =>
            '<label><input type="checkbox" value="' +
            p.id +
            '" ' +
            (p.id === +selected || (s.cart.includes(p.id) && !s.skip.includes(p.id)) ? 'checked' : '') +
            '>' +
            photo(p) +
            '<span>' +
            esc(p.title) +
            '<small>' +
            esc(p.size) +
            '</small></span><b>' +
            money(p.price) +
            '</b></label>',
        )
        .join('') +
      '</div><div class="bundle-total"><output aria-live="polite"></output><button class="primary" type="button">Review in bag</button></div>',
  )
  const list = dialog.querySelector('.bundle-options')
  const review = dialog.querySelector('.bundle-total button')
  const picked = () => [...list.querySelectorAll(':checked')].map((el) => +el.value)
  function update() {
    const ids = picked()
    review.disabled = ids.length < 2
    dialog.querySelector('output').textContent =
      ids.length +
      ' items · ' +
      money(products.reduce((sum, p) => sum + (ids.includes(p.id) ? p.price : 0), 0))
  }
  list.onchange = update
  update()
  review.onclick = () => {
    const ids = picked()
    if (ids.length < 2 || ids.some((i) => !choices(+id).some((p) => p.id === i)))
      return toast('Some items are no longer available.')
    s.cart = [...new Set([...s.cart, ...ids])]
    s.skip = s.cart.filter((i) => !ids.includes(i))
    go('bag', 'Bundle selected for checkout')
  }
}
