import {
  s,
  validPin,
  actions,
  forms,
  pages,
  esc,
  money,
  link,
  btn,
  input,
  select,
  form,
  panel,
  row,
  page,
  item,
  order,
  user,
  staff,
  admin,
  smallItem,
  date,
  timer,
  modal,
  toast,
  go,
  terms,
  notify,
  compress,
} from './ui.js'
import {
  config,
  now,
  hour,
  round,
  credits,
  estimate,
  preference,
  prepare,
  reverse,
  returned,
  fault,
  advance,
  complete,
  refund,
  cancel,
  change,
  freight,
} from './rules.js'

import { ordersList } from './seller.js'
const before = (o) => ['Seller processing', 'Ready for pickup'].includes(o.status)
const buyer = (o) => !staff() && s.actor === o.buyer
const owns = (o) => !staff() && o.seller === s.actor
const held = (o) => s.suspended.includes(o.seller) && !o.cleared
const due = (o, h) => timer(o.since + h * hour)
const reasons = [
  'Change of mind',
  'Incorrect product',
  'Incorrect listed size',
  'Undisclosed damage',
  'Damaged product',
  'Empty parcel',
  'Delivered but not received',
]
const missing = reasons[6],
  emptyClaim = reasons[5]
const proof = (key = 'file') =>
  input(key, 'Photo evidence (sample files only)', '', 'type="file" accept="image/*"') +
  `<label><input type="checkbox" name="sample"> Use sample photo instead</label>`
const evidence = async (f) => (f.sample ? '../fashion/17.jpg' : f.file?.size ? compress(f.file) : null)
const buttons = (o, list) =>
  '<div class="wrap">' +
  list
    .filter(Boolean)
    .map(([id, label]) => btn(id + ':' + o.id, label))
    .join('') +
  '</div>'
function allowance() {
  const c = credits(s)
  return panel(
    'Welcome returns',
    row('Free returns available', c.left + ' of 5') +
      `<small>${c.held} reserved · ${c.used} used · Expires ${date(c.expiry)}</small>`,
  )
}
pages.orders = () => page('My orders', allowance() + ordersList(s.orders.filter((o) => o.buyer === s.actor)))
const stages = ['Ready for pickup', 'Courier collected', 'In transit', 'Out for delivery', 'Delivered']
function tracking(o) {
  const next = stages[stages.indexOf(o.status) + 1]
  let options = []
  if ((o.status === 'Ready for pickup' && !o.request && !held(o)) || stages.slice(1, -1).includes(o.status))
    options.push(['scan', next])
  if (o.status === 'Ready for pickup') options.push(['miss', 'Missed pickup'])
  if (o.status === 'Out for delivery') options.push(['failed', 'Delivery failed'])
  if (o.status === 'Delivery failed')
    options.push(['retryDelivery', 'Retry delivery'], ['rto', 'Return to origin'])
  if (o.status === 'Return booked') options.push(['collectReturn', 'Collect return'])
  if (o.status === 'Return in transit') options.push(['deliverReturn', 'Deliver return'])
  const canSimulate = staff() || owns(o)
  const canSeeLabel =
    (o.status === 'Ready for pickup' && (owns(o) || staff())) ||
    (o.status === 'Return booked' && (buyer(o) || staff()))
  return panel(
    'Parcel ' + o.parcel,
    row(config.courier, o.tracking) +
      '<ol>' +
      o.history.map(([k, t]) => `<li>${k} <small>${date(t)}</small></li>`).join('') +
      '</ol>' +
      (canSeeLabel ? btn('label:' + o.id, 'Packing instructions & label') : '') +
      (canSimulate && options.length ? '<h4>Simulate courier update</h4>' + buttons(o, options) : ''),
  )
}
function controls(o) {
  const r = o.rates,
    a = owns(o),
    b = buyer(o),
    team = staff(),
    state = o.status
  let out = '',
    list = []
  if (before(o)) {
    if (state === 'Seller processing') {
      out += o.late ? '<p>Packing overdue</p>' : timer(o.paid + r.pack * hour)
      if (o.due) out += row('Previous fee due within packing window', money(o.due))
      if (a && !held(o)) list.push(o.due ? ['clearFee', 'Pay outstanding fee'] : ['pack', 'Ready for pickup'])
      if (b && o.late) list.push(['wait', 'Keep waiting'], ['lateCancel', 'Cancel for full refund'])
    }
    if (held(o)) {
      out += '<p>Suspension review required before collection</p>'
      if (team) list.push(['release', 'Clear for collection'])
    }
    if (b) list.push(['redirect', 'Change delivery address'])
    if (o.request) {
      out += row('Cancellation requested', esc(o.request))
      if (team) list.push(['approveCancel', 'Approve cancellation'], ['denyCancel', 'Decline'])
    } else if (a) list.push(['sellerCancel', 'Request cancellation'])
  }
  if (state === 'Buyer inspection') {
    out += due(o, r.inspect) + allowance()
    if (b)
      list.push(['acceptItem', 'Accept item'], ['claim', 'Request return'], ['dispute', 'Raise a dispute'])
  }
  if (state === 'Claim review') {
    if (o.reason === missing) {
      out += '<p>Request proof of delivery from the courier. A missing delivery needs no photo.</p>'
      if (team)
        list.push(
          o.investigating
            ? ['confirmMissing', 'Simulate courier confirmation of non-delivery']
            : ['investigate', 'Request courier proof'],
        )
    } else if (o.reason === emptyClaim) {
      if (team) list.push(['emptyRefund', 'Approve full refund'])
    } else {
      out += row('Seller response', due(o, r.response))
      if (a && !o.reply && now(s) < o.since + r.response * hour) list.push(['respond', 'Respond to claim'])
      if (team && (o.reply || now(s) >= o.since + r.response * hour))
        list.push(['fault', 'Approve seller fault'])
    }
    if (
      team &&
      ([missing, emptyClaim].includes(o.reason) || o.reply || now(s) >= o.since + r.response * hour)
    )
      list.push(['deny', 'Reject claim'])
  }
  if (state === 'Returned to origin')
    out +=
      '<p>Returned to origin. Support review required. Charges and liability await the courier agreement.</p>'
  if (state === 'Seller payment due') {
    out +=
      row('Seller shortfall', money(o.shortfall)) +
      due(o, r.debt) +
      '<p>Buyer keeps the item until payment clears. If unpaid, the buyer keeps it and receives a refund less original freight.</p>'
    if (a) list.push(['payFault', 'Pay shortfall'])
  }
  if (state === 'Prepare return') {
    out +=
      row('Mark ready', due(o, o.extended || o.reminded ? r.limit : r.prepare)) +
      row('Final deadline', date(o.since + r.limit * hour))
    if (b) {
      list.push(['readyReturn', 'Ready for return pickup'])
      if (!o.extended) list.push(['extend', 'Extend to 72 hours'])
    }
  }
  if (state === 'Seller inspection') {
    out += due(o, r.inspect)
    if (a) list.push(['receive', 'Accept return'], ['challenge', 'Dispute condition'])
  }
  if (state === 'Disputed' && team)
    list.push(['resolveBuyer', 'Approve buyer refund'], ['deny', 'Resolve for seller'])
  if (o.payout === 'Under review' && team) list.push(['releasePay', 'Approve payout review'])
  if (o.payout === 'Failed' && admin()) list.push(['provider', 'Recheck failed destination'])
  if (o.payout === 'Failed' && a) out += link('methods', 'Correct payout details & retry', 'primary')
  if (o.payout === 'Requested' && (a || admin()))
    list.push(['provider', 'Check payout provider'], ['failPayout', 'Simulate provider failure'])
  if (o.refund === 'Pending' && (b || admin())) list.push(['provider', 'Check refund provider'])
  if (o.closedReturn) out += '<p>Return closed. Preparation deadline missed. No credit used.</p>'
  else if (o.reason) out += row('Reason', esc(o.reason)) + row('Refund estimate', money(o.amount ?? o.total))
  if (o.reply) out += row('Seller response', esc(o.reply))
  if (o.incident) out += '<p>Unpaid charge recorded. Buyer may keep or resell the item.</p>'
  if (o.extra) out += row('Additional payment verified', money(o.extra))
  if (o.bonus && (a || admin())) out += row('Seller share', money(o.bonus))
  if (o.charges && (a || team)) out += row('Seller charges', money(o.charges))
  if (o.evidence || o.counter)
    out +=
      '<div class="photos">' +
      [o.evidence, o.counter]
        .filter(Boolean)
        .map((src) => `<img src="${src}" alt="Claim evidence">`)
        .join('') +
      '</div>'
  return out + buttons(o, list)
}
pages.order = (id) => {
  const o = order(id)
  if (!o || (!staff() && !owns(o) && !buyer(o))) return
  const p = item(o.item)
  const detail =
    row('Buyer', esc(s.accounts[o.buyer]?.name || '')) +
    row('Seller', esc(s.accounts[o.seller]?.name || '')) +
    row('Payment ' + o.payment, 'Verified') +
    (o.amount != null ? row('Refund amount', money(o.amount)) : '') +
    row('Listing', p.state) +
    row('Refund', o.refund) +
    (buyer(o) ? '' : row('Payout', o.payout))
  const price =
    row('Agreed price', money(o.price)) +
    (admin()
      ? row('Fee rate / minimum', o.rates.fee * 100 + '% / ' + money(o.rates.min)) +
        row('Seller fee share', money(o.fee)) +
        row('Seller shipping share', money(o.sellerShip ?? o.ship)) +
        row('Seller insurance share', money(o.insurance))
      : '') +
    row('Shipping share', money(o.ship)) +
    row('Insurance share', money(o.insurance)) +
    row('Transaction fee per side', money(o.fee))
  return page(
    'Order #' + id,
    `<div class="columns"><div>${panel(o.status, smallItem(p) + controls(o))}${tracking(o)}</div><div>${panel('Order details', detail + row('Delivery', esc(o.address)) + row('Pickup', esc(o.origin)))}${s.role === 'Support' ? '' : panel('Payment summary', price + (buyer(o) || admin() ? row('Platform discount', money(o.discount)) + row('Buyer paid', money(o.total)) + btn('invoice:' + id, 'Download sample invoice') : '') + (owns(o) || admin() ? row('Seller proceeds', money(o.bonus ?? (o.payout === 'Not due' ? 0 : o.net))) + row('Payout method', esc(o.method || 'Awaiting confirmation')) : '') + '<p>' + terms + '</p>')}</div></div>`,
    true,
  )
}
actions.pack = (id) => {
  const o = order(id)
  modal(
    'Prepare pickup',
    user().methods.length
      ? form(
          'pack:' + id,
          select('method', 'Confirm verified payout details', user().methods) +
            select('origin', 'Pickup address', [o.origin]) +
            `<p>Pack all items in parcel ${o.parcel} together. Confirm each item is ready.</p>`,
          'Confirm & book courier',
          link('methods', 'Add payout details', 'plain'),
        )
      : link('methods', 'Add bank or UPI details', 'primary'),
  )
}
forms.pack = (f, id) => {
  const o = order(id),
    group = s.orders.filter((x) => x.parcel === o.parcel && before(x))
  if (
    o.status !== 'Seller processing' ||
    !owns(o) ||
    !user().methods.includes(f.method) ||
    group.some((x) => x.due || held(x) || x.request)
  )
    return 'Resolve outstanding charges or support reviews before booking.'
  group.forEach((x) => (x.method = f.method))
  advance(s, o, 'Ready for pickup')
  go()
  actions.label(id)
}
actions.label = (id) => {
  const o = order(id)
  modal(
    'Shipping label',
    panel(
      config.courier + ' · ' + o.parcel,
      row('Ship to', esc(o.status === 'Return booked' ? o.origin : o.address)) +
        '<p>Wrap each piece separately. Seal the parcel, attach this label and hand it to the assigned courier. Sample only.</p>',
    ),
  )
}
actions.redirect = (id) =>
  modal(
    'Change address',
    form(
      'redirect:' + id,
      select('address', 'New delivery address', user().addresses, order(id).address),
      'Review quote',
      link('addresses', 'Manage addresses', 'plain'),
    ),
  )
let revision
forms.redirect = (f, id) => {
  if (!validPin(f.address)) return 'Select a supported Bengaluru address.'
  const o = order(id),
    cost = freight(o.origin, f.address),
    diff = cost - freight(o.origin, o.address)
  const [, fee, share] = o.rates.bands.find(([limit]) => limit == null || o.price <= limit)
  revision = { address: f.address, diff, fee, share }
  modal(
    'Revised delivery quote',
    row('New parcel freight', money(cost)) +
      row(diff > 0 ? 'Buyer pays increase' : 'Buyer saving', money(diff > 0 ? diff : -diff / 2)) +
      row('Seller saving', money(Math.max(0, -diff / 2))) +
      buttons(o, [
        ['applyAddress', diff > 0 ? 'Pay & change address' : 'Confirm address'],
        ['close', 'Keep original'],
        diff > 0 && ['addressCancel', 'Cancel item · ' + money(fee) + ' fee'],
      ]) +
      '<small>' +
      terms +
      '</small>',
  )
}
actions.applyAddress = (id) => {
  const o = order(id)
  if (!o || !revision || !buyer(o) || !before(o)) return
  const { address, diff } = revision,
    delta = diff > 0 ? diff : diff / 2
  o.sellerShip = round((o.sellerShip ?? o.ship) + Math.min(0, delta))
  o.address = address
  o.total = round(o.total + delta)
  o.ship = round(o.ship + delta)
  o.net = round(o.net - Math.min(0, delta))
  o.parcel += 'A'
  revision = null
  notify('Address changed · adjustment ' + money(delta), 'order/' + id)
  go()
}
actions.addressCancel = (id) => {
  const o = order(id)
  if (!o || !revision || !buyer(o) || !before(o) || revision.diff <= 0) return
  o.bonus = revision.share
  cancel(s, o, revision.fee)
  revision = null
  go()
}
actions.sellerCancel = (id) =>
  modal(
    'Request cancellation',
    form(
      'sellerCancel:' + id,
      select('reason', 'Reason', ['Damaged', 'Unavailable']) +
        '<p>Support approval closes the listing. Sample fee ' +
        money(order(id).rates.cancel) +
        '</p>',
      'Send request',
    ),
  )
forms.sellerCancel = (f, id) => {
  const o = order(id)
  if (!o || !owns(o) || !before(o) || o.request) return 'Cancellation cannot be requested.'
  o.request = f.reason
  notify('Cancellation requested', 'order/' + id)
  go()
}
actions.claim = (id, dispute = false) =>
  modal(
    'Return or report an issue',
    form(
      'claim:' + id,
      select('reason', 'Reason', dispute ? reasons.slice(1) : reasons) +
        proof() +
        '<small>Photos required for wrong items, damage, size and empty parcels. If the listed size is correct but does not fit, choose change of mind.</small>',
      'Continue',
    ),
  )
actions.dispute = (id) => actions.claim(id, true)
forms.claim = async (f, id) => {
  const o = order(id)
  if (o.status !== 'Buyer inspection') return 'Inspection period ended.'
  if (f.reason === reasons[0]) {
    const q = estimate(s, o)
    return modal(
      'Review return',
      row('Item after discount', money(o.price - o.discount)) +
        row('Reverse freight', money(q.reverse)) +
        row('Return fee', money(q.fee)) +
        row(q.amount < 0 ? 'Additional payment' : 'Refund', money(Math.abs(q.amount))) +
        '<p>Original delivery, insurance and transaction fees remain charged. ' +
        (q.free ? 'One welcome credit will be reserved.' : '') +
        '</p>' +
        buttons(o, [
          ['preference', q.amount < 0 ? 'Pay difference & return' : 'Accept charges & return'],
          ['close', 'Keep item'],
        ]),
    )
  }
  const file = await evidence(f)
  if (!file && f.reason !== missing) return 'Include a photo or select the sample.'
  o.reason = f.reason
  o.evidence = file
  change(s, o, 'Claim review')
  go()
}
actions.respond = (id, challenge = false) =>
  modal(
    'Seller evidence',
    form(
      'respond:' + id,
      input('reply', 'Response') + proof(),
      challenge ? 'Submit dispute' : 'Send response',
    ),
  )
actions.challenge = (id) => actions.respond(id, true)
forms.respond = async (f, id) => {
  const o = order(id),
    pic = await evidence(f)
  if (o.status === 'Seller inspection' && !pic) return 'Attach a photo to dispute the return.'
  if (!['Seller inspection', 'Claim review'].includes(o.status) || now(s) >= o.since + 24 * hour)
    return 'Window closed.'
  o.counter = pic
  o.reply = f.reply
  if (o.status === 'Seller inspection') change(s, o, 'Disputed')
  notify('Seller evidence received', 'order/' + id)
  go()
}
export function provider(o, fail = false) {
  if (o.refund === 'Pending') o.refund = 'Refunded'
  if (o.payout === 'Requested') o.payout = fail ? 'Failed' : 'Paid'
  notify('Provider check · #' + o.id + ' · ' + o.refund + ' / ' + o.payout, 'order/' + o.id)
}
const operations = {
  scan: (o) => {
    if (!staff() && !owns(o)) return
    const next = stages[stages.indexOf(o.status) + 1]
    if (!next || (!before(o) && !stages.slice(1, -1).includes(o.status))) return
    const group = s.orders.filter((x) => x.parcel === o.parcel && before(x))
    if (group.some((x) => held(x) || x.request)) return toast('Support review pending')
    advance(s, o, next)
  },
  miss: (o) => {
    if ((!staff() && !owns(o)) || o.status !== 'Ready for pickup') return
    notify('Courier missed collection · support notified', 'order/' + o.id)
  },
  failed: (o) => {
    if ((!staff() && !owns(o)) || o.status !== 'Out for delivery') return
    advance(s, o, 'Delivery failed')
  },
  retryDelivery: (o) => {
    if ((!staff() && !owns(o)) || o.status !== 'Delivery failed') return
    advance(s, o, 'Out for delivery')
  },
  rto: (o) => {
    if ((!staff() && !owns(o)) || o.status !== 'Delivery failed') return
    advance(s, o, 'Returned to origin')
  },
  wait: (o) => {
    if (!buyer(o)) return
    notify('Waiting for seller · cancellation remains available until ready', 'order/' + o.id)
  },
  lateCancel: (o) => {
    if (buyer(o) && o.late && o.status === 'Seller processing') cancel(s, o)
  },
  approveCancel: (o) => {
    if (!staff() || !before(o) || !o.request) return
    o.charges = o.rates.cancel
    delete o.request
    cancel(s, o)
  },
  denyCancel: (o) => {
    if (!staff() || !o.request) return
    delete o.request
  },
  release: (o) => {
    if (!staff() || !held(o)) return
    o.cleared = true
  },
  releasePay: (o) => {
    if (!staff() || o.payout !== 'Under review') return
    o.payout = 'Requested'
  },
  clearFee: (o) => {
    if (!owns(o) || !o.due) return
    s.debts[o.seller] = Math.max(0, round((s.debts[o.seller] || 0) - o.due))
    o.clearedFee = o.due
    delete o.due
    notify('Outstanding fee paid', 'order/' + o.id)
  },
  acceptItem: (o) => {
    if (buyer(o) && o.status === 'Buyer inspection') complete(s, o)
  },
  preference: (o) => {
    if (buyer(o) && o.status === 'Buyer inspection') preference(s, o)
  },
  fault: (o) => {
    if (staff() && o.status === 'Claim review') fault(s, o)
  },
  payFault: (o) => {
    if (owns(o) && o.status === 'Seller payment due') prepare(s, o)
  },
  deny: (o) => {
    if (staff() && ['Claim review', 'Disputed'].includes(o.status)) complete(s, o)
  },
  investigate: (o) => {
    if (staff() && o.status === 'Claim review' && o.reason === missing) o.investigating = true
  },
  confirmMissing: (o) => {
    if (staff() && o.status === 'Claim review' && o.reason === missing) refund(s, o)
  },
  emptyRefund: (o) => {
    if (staff() && o.status === 'Claim review' && o.reason === emptyClaim) refund(s, o)
  },
  extend: (o) => {
    if (buyer(o) && o.status === 'Prepare return' && !o.extended) o.extended = true
  },
  readyReturn: (o) => {
    if (buyer(o) && o.status === 'Prepare return') reverse(s, o)
  },
  collectReturn: (o) => {
    if ((!staff() && !owns(o)) || o.status !== 'Return booked') return
    o.tracking = 'Return in transit'
    change(s, o, o.tracking)
  },
  deliverReturn: (o) => {
    if ((!staff() && !owns(o)) || o.status !== 'Return in transit') return
    o.tracking = 'Returned'
    change(s, o, 'Seller inspection')
  },
  receive: (o) => {
    if (owns(o) && o.status === 'Seller inspection') returned(s, o)
  },
  resolveBuyer: (o) => {
    if (staff() && o.status === 'Disputed') returned(s, o)
  },
  provider: (o) => {
    if (admin() || (o.refund === 'Pending' && buyer(o)) || (o.payout === 'Requested' && owns(o)))
      provider(o)
  },
  failPayout: (o) => {
    if ((admin() || owns(o)) && o.payout === 'Requested') provider(o, true)
  },
}
for (const [k, fn] of Object.entries(operations))
  actions[k] = (id) => {
    const o = order(id)
    if (!o) return
    fn(o)
    go()
  }
