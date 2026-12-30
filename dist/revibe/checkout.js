import { neighbourhood } from './city.js'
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
  order,
  guest,
  user,
  name,
  smallItem,
  date,
  modal,
  commit,
  go,
  terms,
  notify,
  validPin,
} from './ui.js'
import { config, round, quote, checkout } from './rules.js'

import { purchasable } from './market.js'
const address = () => (user().addresses.includes(s.address) ? s.address : user().addresses[0])
const notOwn = (p) => guest() || p.seller !== s.actor
const selected = () =>
  s.cart.map(item).filter((p) => !s.skip.includes(p.id) && purchasable(p) && notOwn(p))
const lines = () => quote(selected(), address(), s.code)
const sum = (rows, key) => round(rows.reduce((a, b) => a + b[key], 0))
function totals(rows, final = false) {
  return panel(
    final ? 'Final price details (50:50 split)' : 'Estimated price details',
    row('Items', money(sum(rows, 'price'))) +
      row('Platform discount', '−' + money(sum(rows, 'discount'))) +
      row('Your shipping share (50%)', money(sum(rows, 'ship'))) +
      (sum(rows, 'insurance') > 0 ? row('Your insurance share (50%)', money(sum(rows, 'insurance'))) : '') +
      row('Your platform fee share (50%)', money(sum(rows, 'fee'))) +
      '<hr>' +
      row('Total', money(sum(rows, 'total'))) +
      '<small>' +
      (final ? 'Final charges calculated using actual courier zones. ' : 'Estimated charges. ') +
      terms +
      '</small>',
  )
}
function groups(rows, bag = false) {
  return Object.values(Object.groupBy(rows, (o) => o.parcel))
    .map((group) => {
      const a = group[0]
      return panel(
        name(a.seller) + ' · ' + neighbourhood(a.origin) + ', Bengaluru',
        group
          .map(
            (o) =>
              `<div class="bagline">${bag ? `<input type="checkbox" name="line" value="${o.item}" aria-label="Select ${esc(item(o.item).title)}" ${s.skip.includes(o.item) ? '' : 'checked'}>` : ''}${smallItem(item(o.item))}<strong>${money(o.price)}</strong>${bag ? btn('remove:' + o.item, icon('x', 18), 'plain', 'Remove item') : ''}</div>`,
          )
          .join('') +
          (bag
            ? ''
            : row(
                'Shipping + insurance · your half',
                money(sum(group, 'ship')) + ' + ' + money(sum(group, 'insurance')),
              )),
      )
    })
    .join('')
}
pages.bag = () => {
  const list = s.cart.map(item),
    valid = list.filter((p) => purchasable(p) && notOwn(p)),
    rows = lines()
  return page(
    'Shopping bag',
    list.length
      ? `<div class="columns"><div>${groups(quote(valid, address()), true)}${list
          .filter((p) => !valid.includes(p))
          .map((p) =>
            panel(
              !guest() && p?.seller === s.actor ? 'Your listing' : 'Unavailable',
              smallItem(p) + btn('remove:' + p.id, 'Remove'),
            ),
          )
          .join(
            '',
          )}</div><div>${totals(rows)}${rows.length ? link(guest() ? 'login' : 'delivery', (guest() ? 'Sign in to checkout ' : 'Checkout ') + icon('arrow-right'), 'primary sticky') : 'Select an available item'}</div></div>`
      : empty('Your bag is empty.'),
    true,
  )
}
actions.remove = (id) => {
  s.cart = s.cart.filter((i) => i != id)
  s.skip = s.skip.filter((i) => i != id)
  go()
}
pages.delivery = () =>
  page(
    'Delivery address',
    '<p>Local delivery in Bengaluru · Demo PIN coverage</p>' +
      form(
        'delivery',
        select('address', 'Choose address', user().addresses, address()) +
          btn('address', 'Add address', 'plain'),
        'Calculate shipping',
      ),
  )
forms.delivery = (f) => {
  if (!validPin(f.address)) return 'Select a supported Bengaluru address.'
  s.address = f.address
  go('review')
}
pages.review = () =>
  page(
    'Review checkout',
    groups(lines()) +
      (config.coupons
        ? form(
            'coupon',
            input('code', 'Demo coupon · HELLO or STYLE', s.code, 'placeholder="Leave blank to remove"'),
            'Apply coupon',
          )
        : '') +
      totals(lines(), true) +
      link('payment', 'Continue to payment', 'primary sticky'),
  )
forms.coupon = (f) => {
  const code = f.code.toUpperCase()
  if (!['', 'STYLE', 'HELLO'].includes(code)) return 'Invalid coupon'
  s.code = code
  go(null, 'Quote updated')
}
let snapshot
pages.payment = () => {
  snapshot = JSON.stringify(lines())
  return page(
    'Payment',
    totals(lines(), true) +
      form(
        'pay',
        select('method', 'Payment method', ['UPI', 'Card', ...(config.netBanking ? ['Net banking'] : [])]) +
          '<div id="instrument">Demo UPI · shopper@upi</div>' +
          select('result', 'Simulated provider response', ['Verified', 'Failed', 'Pending']),
        'Pay ' + money(sum(lines(), 'total')),
      ),
  )
}
document.addEventListener('change', (e) => {
  const t = e.target
  if (t.name === 'line') {
    s.skip = t.checked ? s.skip.filter((x) => x != t.value) : [...s.skip, +t.value]
    go()
  }
  if (t.name === 'method' && $('#instrument'))
    $('#instrument').textContent =
      t.value === 'Card'
        ? 'Demo Visa •••• 4242 · 12/30'
        : t.value === 'UPI'
          ? 'Demo UPI · shopper@upi'
          : 'Sample bank · online banking'
  if (t.name === 'sort') {
    s.sort = t.value
    go()
  }
})
function verify(pay) {
  if (pay.result === 'Verified') return
  const liveItems = pay.rows.map((o) => item(o.item))
  if (
    !pay.rows.every(
      (o, i) => purchasable(liveItems[i]) && (liveItems[i].agreed ?? liveItems[i].price) === o.price,
    )
  ) {
    pay.result = 'Exception'
    return
  }
  const recalculated = quote(liveItems, pay.rows[0].address, pay.code || '')
  if (
    recalculated.some(
      (r, i) =>
        r.ship !== pay.rows[i].ship ||
        r.insurance !== pay.rows[i].insurance ||
        r.fee !== pay.rows[i].fee ||
        r.total !== pay.rows[i].total,
    )
  ) {
    pay.result = 'Exception'
    return
  }
  pay.result = 'Verified'
  checkout(s, pay.rows, pay.id, pay.buyer)
  s.cart = s.cart.filter((id) => !pay.rows.some((o) => o.item === id))
  s.code = ''
  notify('Payment verified · ' + pay.id, 'receipt/' + pay.id)
}
forms.pay = async (f) => {
  if (!validPin(address())) return 'Select a supported Bengaluru address.'
  const rows = lines()
  if (!['Buyer', 'Seller'].includes(s.role) || !rows.length || snapshot !== JSON.stringify(rows))
    return 'Your bag changed. Review it again.'
  if (
    s.payments.some((p) => p.result === 'Pending' && p.rows.some((o) => rows.some((r) => r.item === o.item)))
  )
    return 'Payment pending. Check payment history before retrying.'
  const pay = {
    buyer: s.actor,
    id: 'RV' + ++s.seq,
    result: 'Pending',
    method: f.method,
    code: s.code || '',
    rows,
    total: sum(rows, 'total'),
  }
  s.payments.unshift(pay)
  commit()
  modal('Verifying payment', '<progress></progress>')
  await new Promise((resolve) => setTimeout(resolve, 650))
  if (f.result === 'Verified') verify(pay)
  else pay.result = f.result
  go('receipt/' + pay.id)
}
pages.payments = () =>
  page(
    'Payment history',
    s.payments
      .filter((p) => (p.buyer ?? 0) === s.actor)
      .map((p) =>
        link('receipt/' + p.id, p.id + ' · ' + p.method + ' · ' + p.result + ' · ' + money(p.total), 'tile'),
      )
      .join(''),
  )
pages.receipt = (id) => {
  const p = s.payments.find((p) => p.id === id)
  if (!p || (!['Support', 'Admin'].includes(s.role) && (p.buyer ?? 0) !== s.actor)) return
  const action =
    p.result === 'Pending' && s.role !== 'Support'
      ? btn('checkPay:' + id, 'Recheck provider', 'primary')
      : p.result === 'Failed'
        ? link('payment', 'Retry payment', 'primary')
        : p.result === 'Exception'
          ? link('help', 'Contact support', 'primary')
          : ''
  const orders =
    p.result === 'Verified'
      ? s.orders
          .filter((o) => o.payment === id)
          .map((o) => link('order/' + o.id, 'Order #' + o.id + ' · ' + o.status, 'tile'))
          .join('')
      : ''
  return page(
    p.result === 'Verified' ? 'Order confirmed' : 'Payment ' + p.result,
    panel(p.id, row(p.method, money(p.total)) + row(config.gateway, p.result)) +
      orders +
      `<div class="wrap" style="gap:16px;margin-top:16px">${action}${link('orders', 'My orders', 'plain')}</div>`,
  )
}
actions.checkPay = (id) => {
  verify(s.payments.find((p) => p.id === id))
  go()
}
actions.invoice = (id) => {
  const o = order(id)
  const blob = new Blob(
    [
      [
        'ReVibe · Sample invoice #' + id,
        date(o.paid),
        o.payment + ' · Verified',
        item(o.item).title,
        'Item ' + money(o.price),
        'Discount ' + money(o.discount),
        'Delivery ' + money(o.ship),
        'Insurance ' + money(o.insurance),
        'Transaction ' + money(o.fee),
        'Paid ' + money(o.total),
        terms,
      ].join('\n'),
    ],
    { type: 'text/plain' },
  )
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'ReVibe-' + id + '.txt'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
