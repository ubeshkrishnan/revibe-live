import { departments, listingTypes } from './departments.js'
import {
  s,
  $,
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
  panel,
  row,
  page,
  empty,
  item,
  user,
  staff,
  guest,
  name,
  photo,
  smallItem,
  timer,
  modal,
  toast,
  go,
  terms,
  notify,
  validPin,
  compress,
} from './ui.js'
import { config, now, hour, sellerEstimate, validateSellerPrice } from './rules.js'
import { addresses, conditions } from './store.js'

import { purchasable } from './market.js'
const kinds = {
  ...listingTypes,
  Women: [...listingTypes.Women, 'Outerwear', 'Denim', 'Tops', 'Activewear', 'Trousers'],
  Men: [...listingTypes.Men, 'Shirts', 'Jackets', 'Tops', 'Trousers'],
  Footwear: ['Sneakers', 'Heels', 'Flats'],
  Bags: ['Handbags', 'Totes'],
  Accessories: ['Eyewear', 'Watches', 'Belts'],
  Jewellery: ['Necklaces', 'Earrings'],
}
const draft = () => (user().draft ??= { photos: [], category: 'Women', origin: user().addresses[0] })
const sales = () => s.orders.filter((o) => o.seller === s.actor)
export const ordersList = (orders) =>
  orders
    .map((o) =>
      panel(
        '#' + o.id + ' · ' + o.status,
        smallItem(item(o.item)) +
          row(o.tracking, link('order/' + o.id, 'View order →', 'plain')) +
          (o.status === 'Seller processing' ? timer(o.paid + o.rates.pack * hour) : ''),
      ),
    )
    .join('') || empty('No orders yet.')
pages.studio = (tab = 'Listings') => {
  const list = s.items.filter((p) => p.seller === s.actor),
    orders = sales()
  const links = ['Listings', 'Sales', 'Packing', 'Returns', 'Earnings']
  const earnings = orders
    .map((o) =>
      panel(
        '#' + o.id + ' · ' + o.payout,
        row('Sale', money(o.price)) +
          row('Delivery and fees', money(o.price - o.net)) +
          row('Seller proceeds', money(o.bonus ?? (o.payout === 'Not due' ? 0 : o.net))) +
          link('order/' + o.id, 'View details', 'plain'),
      ),
    )
    .join('')
  return page(
    'Seller studio',
    `<p>${name(s.actor)} · ${user().type} · ${list.filter((p) => p.state === 'Active').length} active · ${list.filter((p) => p.state === 'Sold').length} sold</p>
 ${s.suspended.includes(s.actor) ? panel('Selling suspended', link('help', 'Contact support')) : ''}
 ${s.debts[s.actor] ? panel('Outstanding charge', money(s.debts[s.actor]) + ' due on your next sale') : ''}
 <div class="wrap">${links.map((k) => link('studio/' + k, k, tab === k ? 'primary' : 'secondary')).join('')}${link('inbox', 'Offers', 'secondary')}${link('methods', 'Payout methods', 'secondary')}</div>
 ${tab === 'Listings' ? `<p>${link('sell', user().draft ? 'Resume draft' : '+ New listing', 'primary')}</p>${list.map((p) => panel(p.hidden ? 'Hidden' : p.state, smallItem(p) + (!p.paid && !p.blocked && p.state !== 'Closed' ? btn('edit:' + p.id, 'Edit listing') : '') + (canPause(p) ? btn('pauseListing:' + p.id, p.state === 'Paused' ? 'Resume listing' : 'Pause listing', 'plain') : '') + (p.report && !p.resolved ? `<p>Reported · ${esc(p.issue)}</p>` + btn('evidence:' + p.id, 'Respond with evidence') : ''))).join('')}` : tab === 'Earnings' ? earnings : ordersList(orders.filter((o) => (tab === 'Packing' ? o.status === 'Seller processing' : tab === 'Returns' ? o.reason : true)))}`,
  )
}
function canPause(p) {
  return (
    p &&
    p.seller === s.actor &&
    !p.hidden &&
    !p.paid &&
    !p.blocked &&
    !s.suspended.includes(s.actor) &&
    ['Active', 'Paused'].includes(p.state)
  )
}
actions.pauseListing = (id) => {
  const p = item(id)
  if (!canPause(p)) return
  p.state = p.state === 'Active' ? 'Paused' : 'Active'
  go(null, p.state === 'Paused' ? 'Listing removed from shopping results' : 'Listing available again')
}
actions.edit = (id) => {
  user().draft = structuredClone(item(id))
  go('sell')
}
actions.evidence = (id) =>
  modal(
    'Respond to report',
    form(
      'evidence:' + id,
      input('text', 'Explanation') + input('file', 'Sample photo', '', 'type="file" accept="image/*"'),
      'Send to support',
    ),
  )
forms.evidence = async (f, id) => {
  const p = item(id)
  p.response = f.text
  if (f.file.size) p.evidence = await compress(f.file)
  notify('Listing evidence received', 'ops/Listings')
  go(null, 'Response submitted')
}
const sized = (d) => ['Women', 'Men', 'Kids', 'Footwear', 'Designer'].includes(d.category)
const clothingSizes = [
  'XS / US 2',
  'S / US 4-6',
  'M / US 8-10',
  'L / US 12-14',
  'XL / US 16-18',
  'XXL / US 20-22',
  'XXXL / US 24-26',
  '4XL / US 28-30',
  '5XL / US 32-34',
  '6XL / US 36-38',
  '7XL / US 40-42',
  '8XL / US 44-46',
  '9XL / US 48',
  'One size',
]
const shoeSizes = [
  'UK 3',
  'UK 4',
  'UK 5',
  'UK 6',
  'UK 7',
  'UK 8',
  'UK 9',
  'UK 10',
  'UK 11',
  'UK 12',
  'One size',
]
const kidsSizes = [
  '0-3M',
  '3-6M',
  '6-12M',
  '1-2Y',
  '2-3Y',
  '3-4Y',
  '4-5Y',
  '5-6Y',
  '6-7Y',
  '7-8Y',
  '8-9Y',
  '9-10Y',
  '10-12Y',
  '12-14Y',
  'One size',
]
const isShoe = (d) => d.category === 'Footwear' || d.group === 'Shoes' || d.kind === 'Shoes'
const sizeOptionsFor = (d) =>
  isShoe(d) ? shoeSizes : d.category === 'Kids' ? kidsSizes : clothingSizes
function sizePicker(d) {
  const label = isShoe(d) ? 'UK shoe size' : 'Size'
  const options = sizeOptionsFor(d)
  return `<div class="size-picker">
    <label for="sell-size">${label}</label>
    <div class="size-input-wrap">
      <input id="sell-size" name="size" value="${esc(d.size || '')}" placeholder="Select a size" autocomplete="off" required aria-haspopup="listbox" aria-expanded="false" aria-controls="size-options">
      ${icon('chevron-down', 18)}
    </div>
    <div class="size-menu" id="size-options" role="listbox" hidden>
      <div class="size-tip">${icon('info', 18)}<span>Match the size to the item's label.</span></div>
      <div class="size-grid">
        ${options.map((size) => `<button type="button" role="option" data-do="pickSize:${esc(size)}" aria-selected="${d.size === size}" class="size-option${d.size === size ? ' selected' : ''}">${esc(size)}</button>`).join('')}
      </div>
    </div>
  </div>`
}
function toggleSizeMenu(open) {
  const menu = $('#size-options')
  const field = $('#sell-size')
  if (!menu || !field) return
  menu.hidden = !open
  field.setAttribute('aria-expanded', String(open))
  field.closest('.size-picker')?.classList.toggle('open', open)
}
function filterSizeOptions(query) {
  const q = query.trim().toLowerCase()
  const buttons = [...document.querySelectorAll('#size-options .size-option')]
  if (!buttons.length) return
  const matches = q ? buttons.filter((b) => b.textContent.toLowerCase().includes(q)) : buttons
  buttons.forEach((b) => {
    b.hidden = matches.length > 0 && !matches.includes(b)
  })
}
actions.pickSize = (size) => {
  const d = draft()
  d.size = size
  const field = $('#sell-size')
  if (field) {
    field.value = size
    const alert = field.closest('form')?.querySelector('[role=alert]')
    if (alert) alert.textContent = ''
  }
  document.querySelectorAll('#size-options .size-option').forEach((b) => {
    const selected = b.textContent === size
    b.classList.toggle('selected', selected)
    b.setAttribute('aria-selected', String(selected))
    b.hidden = false
  })
  toggleSizeMenu(false)
}
document.addEventListener('click', (e) => {
  const picker = e.target.closest('.size-picker')
  if (!picker) return toggleSizeMenu(false)
  if (e.target.closest('.size-input-wrap')) toggleSizeMenu(true)
})
document.addEventListener('focusin', (e) => {
  if (e.target.id === 'sell-size') {
    filterSizeOptions('')
    toggleSizeMenu(true)
  } else if (!e.target.closest('.size-picker')) {
    toggleSizeMenu(false)
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#size-options') && !$('#size-options').hidden) {
    toggleSizeMenu(false)
    $('#sell-size')?.focus()
  }
})
function specifics(d) {
  const groups = departments[d.category]
  const group = groups?.find(([, label]) => label === d.group) || groups?.[0]
  const options = group ? group[2].split('|') : kinds[d.category]
  if (d.kind && !options.includes(d.kind)) options.push(d.kind)
  return (
    (groups
      ? select(
          'group',
          'Subcategory',
          groups.map((g) => g[1]),
          group[1],
        )
      : '') +
    select('kind', 'Item type', options, d.kind) +
    (sized(d)
      ? sizePicker(d)
      : input('detail', d.category === 'Bags' ? 'Dimensions' : 'Item details', d.detail))
  )
}
pages.sell = (n = '1') => {
  if (s.suspended.includes(s.actor)) return page('Selling suspended', link('help', 'Contact support'))
  if (staff()) return page('Choose a shopper account', btn('demo', 'Switch role'))
  const d = draft(),
    step = +n
  const steps = ['Photos', 'Details', 'Price & pickup', 'Review']
  const photos = `<div class="photos">${d.photos.map((src, i) => `<div><img src="${src}" alt="Photo ${i + 1}">${i ? btn('move:' + i, icon('move-up'), 'plain', 'Move earlier') : ''}${btn('removePhoto:' + i, icon('x'), 'plain', 'Remove photo')}</div>`).join('')}</div>`
  const fields = [
    photos +
      (d.photos.length < 6
        ? `<label class="upload-area">${icon('camera', 32)}
        <strong>${d.photos.length ? 'Add more photos' : 'Choose photos'}</strong>
        <span>Drop images here or browse your device</span>
        <input type="file" name="photos" accept="image/*" multiple aria-label="Choose product photos">
      </label>`
        : '') +
      `<div class="row"><small>${d.photos.length} of 6 photos</small>${d.photos.length < 6 ? btn('sample', 'Use sample photo', 'plain') : ''}</div>`,
    input('title', 'Item title', d.title) +
      select('category', 'Category', Object.keys(kinds), d.category) +
      '<div id="specifics">' +
      specifics(d) +
      '</div>' +
      input('brand', 'Brand', d.brand) +
      input('color', 'Colour', d.color) +
      select('condition', 'Condition', conditions, d.condition) +
      input('description', 'Description and any flaws', d.description),
    input('price', 'Selling price (₹)', d.price, 'type="number" required min="1"') +
      select('origin', 'Pickup address', user().addresses, d.origin) +
      btn('address', 'Add address', 'plain') +
      '<div id="estimate">' +
      earn(d.price) +
      '</div><small>' +
      terms +
      '</small>',
    d.photos[0] ? smallPreview(d) : 'Add photos first.',
  ]
  const help = [
    'Start with a clear photo of the entire item. Add close-ups of the label, texture and any flaws.',
    'Give buyers the details you would want to know. Describe the fit and any signs of wear.',
    'Choose your price and the address where the courier will collect this piece.',
    'Check your photos, description and estimated earnings before publishing.',
  ]
  const heading = ['Product photos', 'Item details', 'Price & pickup', 'Review listing'][step - 1]
  return `<div class="listing-flow">
    <div class="row">${btn('back', icon('arrow-left', 17) + ' Back', 'plain')}${btn('draft', 'Save draft', 'plain')}</div>
    <h1>${d.id ? 'Edit listing' : 'Sell an item'}</h1>
    <ol class="listing-steps">${steps.map((label, i) => `<li class="${i < step ? 'done' : ''}" ${i === step - 1 ? 'aria-current="step"' : ''}><span>${i + 1 < step ? icon('check', 15) : i + 1}</span>${label}</li>`).join('')}</ol>
    <div class="listing-body"><div class="guidance"><h2>${heading}</h2><p>${help[step - 1]}</p>
    ${step === 1 ? '<small>List each piece separately. Your first photo will be the cover.</small>' : step < 4 && d.photos.length ? `<div class="listing-cover">${photo(d)}<span>${esc(d.title || 'Cover photo')}</span></div>` : ''}</div>
    ${form('sell:' + step, fields[step - 1], step === 4 ? (d.hidden ? 'Submit correction' : 'Publish listing') : 'Continue', step > 1 ? link('sell/' + (step - 1), 'Previous', 'plain') : '')}</div></div>`
}
function smallPreview(d) {
  return (
    `<div class="preview-strip">${d.photos.map((_, i) => photo(d, i)).join('')}</div>` +
    `<h3>${esc(d.title)} · ${money(d.price)}</h3><p>${[d.brand, d.kind, d.size, d.detail, d.color, d.condition, d.description, d.origin].filter(Boolean).map(esc).join(' · ')}</p>` +
    earn(d.price)
  )
}
function earn(price) {
  const est = sellerEstimate(price, draft().origin, addresses[0])
  if (!est.price)
    return `<div class="price-hint">Suggested minimum selling price: <strong>${money(est.minPrice)}</strong></div>`
  return (
    row('Selling price', money(est.price)) +
    row('Your shipping share (50%)', money(est.ship)) +
    (est.insurance > 0 ? row('Your insurance share (50%)', money(est.insurance)) : '') +
    row('Your platform fee share (50%)', money(est.fee)) +
    '<hr>' +
    row('Total estimated deductions', money(est.deductions)) +
    `<div class="row price-earnings${est.valid ? '' : ' negative'}"><span>Estimated earnings</span><strong>${money(est.earnings)}</strong></div>` +
    (est.valid
      ? ''
      : `<div class="price-error" role="alert">Your selling price must be higher than the estimated deductions. Suggested minimum: <strong>${money(est.minPrice)}</strong></div>`) +
    '<small class="price-note">Estimated charges only. Final charges are confirmed at checkout.</small>'
  )
}
document.addEventListener('input', (e) => {
  if (!e.target.closest('[data-form^="sell:"]') || e.target.type === 'file') return
  const d = draft()
  if (e.target.name === 'group') {
    const wasShoe = isShoe(d)
    d.group = e.target.value
    d.kind = departments[d.category].find((g) => g[1] === d.group)[2].split('|')[0]
    if (wasShoe !== isShoe(d)) delete d.size
    $('#specifics').innerHTML = specifics(d)
    return
  }
  d[e.target.name] = e.target.value
  if (e.target.name === 'size') {
    filterSizeOptions(e.target.value)
    toggleSizeMenu(true)
  }
  if (e.target.name === 'category') {
    delete d.size
    delete d.detail
    d.group = departments[d.category]?.[0][1]
    d.kind = kinds[d.category][0]
    $('#specifics').innerHTML = specifics(d)
  }
  if (e.target.name === 'price') {
    const check = validateSellerPrice(d.price, d.origin, addresses[0])
    e.target.toggleAttribute('aria-invalid', !!check.error)
    const alert = e.target.closest('form')?.querySelector('[role=alert]')
    if (alert && !check.error) alert.textContent = ''
  }
  if ($('#estimate')) $('#estimate').innerHTML = earn(d.price)
})
document.addEventListener('change', (e) => {
  if (!e.target.closest('[data-form^="sell:"]') || !['origin', 'price'].includes(e.target.name)) return
  const d = draft()
  d[e.target.name] = e.target.value
  if ($('#estimate')) $('#estimate').innerHTML = earn(d.price)
})
document.addEventListener('change', async (e) => {
  if (e.target.name !== 'photos') return
  const d = draft()
  if (d.photos.length + e.target.files.length > 6) {
    e.target.value = ''
    return toast('Choose up to six photos.')
  }
  try {
    for (const f of e.target.files) d.photos.push(await compress(f))
    go()
  } catch {
    toast('Unable to read photo. Try another image.')
  }
})
actions.sample = () => {
  const a = draft().photos
  if (a.length >= 6) return toast('Six photos maximum')
  a.push('../fashion/' + [17, 1, 2, 3, 4, 6][a.length] + '.jpg')
  go()
}
actions.move = (i) => {
  const a = draft().photos
  ;[a[i - 1], a[i]] = [a[i], a[i - 1]]
  go()
}
actions.removePhoto = (i) => {
  draft().photos.splice(+i, 1)
  go()
}
actions.draft = () => go('studio', 'Draft saved')
forms.sell = (f, n) => {
  const d = draft()
  delete f.photos
  Object.assign(d, f)
  if (!d.photos.length) return 'Add a photo to continue.'
  if (+n === 3) {
    const check = validateSellerPrice(d.price, d.origin, addresses[0])
    if (check.error) {
      const field = document.querySelector('[data-form="sell:3"] [name=price]')
      if (field) {
        field.setAttribute('aria-invalid', 'true')
        field.focus()
      }
      return check.error === 'Enter a valid selling price.'
        ? check.error
        : `${check.error} Suggested minimum: ${money(check.minPrice)}.`
    }
  }
  if (+n < 4) return go('sell/' + (+n + 1))
  if (!d.title || !d.description || !d.color || !d.brand || !d.kind || !+d.price || !validPin(d.origin))
    return 'Complete the previous steps.'
  const check = validateSellerPrice(d.price, d.origin, addresses[0])
  if (check.error) return `${check.error} Suggested minimum: ${money(check.minPrice)}.`
  const original = item(d.id)
  if (original?.paid || original?.blocked || s.suspended.includes(s.actor)) return 'Listing locked.'
  const data = {
    ...d,
    price: +d.price,
    size: sized(d) ? d.size : 'One size',
  }
  if (original) {
    const {
      photos,
      title,
      brand,
      size,
      detail,
      color,
      description,
      price,
      origin,
      category,
      group,
      kind,
      condition,
    } = data
    Object.assign(original, {
      photos,
      title,
      brand,
      size,
      detail,
      color,
      description,
      price,
      origin,
      category,
      group,
      kind,
      condition,
    })
    if (original.hidden) notify('Listing corrected and ready for review', 'ops/Listings')
  } else s.items.unshift({ ...data, id: ++s.seq, state: 'Active', seller: s.actor })
  delete user().draft
  go('studio', original?.hidden ? 'Awaiting support review' : 'Listing published')
}
actions.offer = (id) => {
  if (guest()) return go('login')
  modal(
    'Make an offer',
    smallItem(item(id)) +
      form('offer:' + id, input('amount', 'Offer (₹)', '', 'required type="number" min="1"'), 'Send offer'),
  )
}
forms.offer = (f, id) => {
  const p = item(id)
  if (!purchasable(p) || p.state !== 'Active' || p.seller === s.actor || staff()) return 'Unavailable'
  s.offers.unshift({ id: ++s.seq, item: +id, buyer: s.actor, amount: +f.amount, state: 'Pending' })
  notify('Offer received', 'inbox')
  go('inbox')
}
pages.inbox = () =>
  page(
    'Inbox',
    link('alerts', 'Notifications', 'secondary') +
      ['Received', 'Sent']
        .map(
          (title, i) =>
            '<h2>' +
            title +
            ' offers</h2>' +
            (s.offers
              .filter((a) => (i ? a.buyer : item(a.item).seller) === s.actor)
              .map((a) => {
                const p = item(a.item)
                return panel(
                  money(a.amount) + ' · ' + a.state,
                  smallItem(p) +
                    `<p>${name(a.buyer)} → ${name(p.seller)}</p>` +
                    (i && ['Pending', 'On hold'].includes(a.state)
                      ? btn('withdraw:' + a.id, 'Withdraw')
                      : !i && a.state === 'Pending' && purchasable(p)
                        ? btn('accept:' + a.id, 'Accept offer', 'primary')
                        : a.state === 'Accepted' && !p.paid
                          ? timer(p.until) + (i ? btn('add:' + p.id, 'Add to bag') : '')
                          : '') +
                    link('chat/' + p.id + '/' + a.buyer, 'Chat', 'plain'),
                )
              })
              .join('') || '<p>No offers here.</p>'),
        )
        .join('') +
      '<h2>Messages</h2>' +
      [
        ...new Set(
          s.messages
            .filter((m) => [m.buyer, item(m.item).seller].includes(s.actor))
            .map((m) => m.item + '/' + m.buyer),
        ),
      ]
        .map((k) => link('chat/' + k, esc(item(k.split('/')[0]).title), 'tile'))
        .join(''),
  )
actions.withdraw = (id) => {
  s.offers.find((a) => a.id == id).state = 'Withdrawn'
  go()
}
actions.accept = (id) => {
  const a = s.offers.find((x) => x.id == id),
    p = item(a.item)
  if (!purchasable(p) || p.state !== 'Active' || p.seller !== s.actor || a.state !== 'Pending') return
  Object.assign(p, {
    state: 'Reserved',
    buyer: a.buyer,
    agreed: a.amount,
    until: now(s) + config.reserve * hour,
  })
  s.offers
    .filter((x) => x.item === p.id && x.state === 'Pending')
    .forEach((x) => (x.state = x === a ? 'Accepted' : 'On hold'))
  notify('Offer accepted · pay within 24 hours', 'inbox')
  go()
}
pages.chat = (id, b = s.actor) =>
  page(
    'Listing messages',
    smallItem(item(id)) +
      s.messages
        .filter((m) => m.item == id && m.buyer == b)
        .map((m) => panel(name(m.sender), esc(m.text)))
        .join('') +
      form(
        'chat:' + id + ':' + b,
        input('text', 'Message') + '<small>Keep contact and payment details private.</small>',
        'Send',
      ),
  )
forms.chat = (f, id, b) => {
  if (/@|https?:|www\.|(?:\d\D*){6}|whatsapp|telegram|instagram/i.test(f.text))
    return 'Remove personal contact details.'
  s.messages.push({ sender: s.actor, text: f.text, item: +id, buyer: +b })
  notify('New listing message', 'chat/' + id + '/' + b)
  go()
}
actions.report = (id) =>
  modal(
    'Report listing',
    form(
      'report:' + id,
      select('issue', 'Reason', [
        'Counterfeit',
        'Prohibited item',
        'Duplicate listing',
        'Incorrect details',
      ]) + input('text', 'What did you notice?'),
      'Send report',
    ),
  )
forms.report = (f, id) => {
  const p = item(id)
  if (!p.report || p.resolved) {
    p.report = now(s)
    p.resolved = false
  }
  p.issue = f.issue + ' · ' + f.text
  notify('Listing reported', 'ops/Listings')
  go(null, 'Sent to support')
}
