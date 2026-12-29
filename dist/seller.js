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
import { config, now, hour, quote } from './rules.js'
import { addresses, conditions } from './store.js'

import { purchasable } from './market.js'
const kinds = {
  Women: ['Dresses', 'Outerwear', 'Denim', 'Tops', 'Activewear', 'Trousers'],
  Men: ['Shirts', 'Jackets', 'Tops', 'Trousers'],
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
 ${tab === 'Listings' ? `<p>${link('sell', user().draft ? 'Resume draft' : '+ New listing', 'primary')}</p>${list.map((p) => panel(p.hidden ? 'Hidden' : p.state, smallItem(p) + (!p.paid && !p.blocked && p.state !== 'Closed' ? btn('edit:' + p.id, 'Edit listing') : '') + (p.report && !p.resolved ? `<p>Reported · ${esc(p.issue)}</p>` + btn('evidence:' + p.id, 'Respond with evidence') : ''))).join('')}` : tab === 'Earnings' ? earnings : ordersList(orders.filter((o) => (tab === 'Packing' ? o.status === 'Seller processing' : tab === 'Returns' ? o.reason : true)))}`,
  )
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
function specifics(d) {
  return (
    select('kind', 'Style', kinds[d.category], d.kind) +
    (['Bags', 'Jewellery', 'Accessories'].includes(d.category)
      ? input('detail', d.category === 'Bags' ? 'Dimensions' : 'Material', d.detail)
      : input('size', d.category === 'Footwear' ? 'UK shoe size' : 'Size', d.size))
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
  if (!+price) return ''
  const [q] = quote([{ price: +price, origin: draft().origin }], addresses[0])
  return row('Estimated deductions', money(q.price - q.net)) + row('Estimated earnings', money(q.net))
}
document.addEventListener('input', (e) => {
  if (!e.target.closest('[data-form^="sell:"]') || e.target.type === 'file') return
  const d = draft()
  d[e.target.name] = e.target.value
  if (e.target.name === 'category') {
    delete d.size
    delete d.detail
    d.kind = kinds[d.category][0]
    $('#specifics').innerHTML = specifics(d)
  }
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
  if (+n < 4) return go('sell/' + (+n + 1))
  if (!d.title || !d.description || !d.color || !d.brand || !d.kind || !+d.price || !validPin(d.origin))
    return 'Complete the previous steps.'
  const original = item(d.id)
  if (original?.paid || original?.blocked || s.suspended.includes(s.actor)) return 'Listing locked.'
  const data = {
    ...d,
    price: +d.price,
    size: ['Bags', 'Accessories', 'Jewellery'].includes(d.category) ? 'One size' : d.size,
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
  if (!purchasable(item(id)) || item(id).state !== 'Active') return 'Unavailable'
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
