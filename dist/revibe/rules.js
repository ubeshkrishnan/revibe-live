// Demo inputs only. Monetary allocations balance to the paise.
export const config = {
  refundPartialInsurance: true,
  allowance: 5,
  fee: 0.06,
  min: 10,
  freight: 100,
  insurance: 0.05,
  reverse: 100,
  preference: 0.05,
  fault: 0.08,
  incentive: 0.3,
  reduced: 0.03,
  cancel: 100,
  bands: [
    [2000, 100, 25],
    [Number.MAX_SAFE_INTEGER, 200, 50],
  ],
  coupons: true,
  flat: 100,
  percent: 0.1,
  netBanking: false,
  whatsapp: false,
  sms: false,
  courier: 'Demo Express',
  gateway: 'Demo Pay',
  // Prefixes keep old order quotes readable. New addresses use city.js.
  zones: { 560038: 0, 560034: 40, 560041: 20, 560050: 60, 560: 0, 400: 40, 110: 80 },
  pack: 24,
  inspect: 24,
  response: 24,
  prepare: 24,
  limit: 72,
  debt: 168,
  reserve: 24,
}
export const hour = 3600000,
  round = (n) => Math.round(n * 100) / 100
export function allocate(sum, prices) {
  const total = prices.reduce((a, b) => a + b, 0)
  if (!total) return prices.map((_, i) => (i === 0 ? round(sum) : 0))
  let acc = 0
  return prices.map((price) => {
    const before = round((sum * acc) / total)
    acc += price
    return round(round((sum * acc) / total) - before)
  })
}
export function freight(origin, address) {
  const zone = (a) => config.zones[a.slice(-6)] ?? config.zones[a.slice(-6, -3)] ?? 0
  return config.freight + Math.abs(zone(origin) - zone(address))
}
export const buyerFee = (price) => round(Math.max(price * config.fee, config.min) / 2)
export const MINIMUM_PRICE_MESSAGE =
  'Your selling price must be higher than the estimated deductions.'
export const parsePrice = (raw) => {
  const n = Number(raw)
  return raw !== '' && raw != null && Number.isFinite(n) && n > 0 ? round(n) : 0
}
export function sellerEstimate(rawPrice, origin, destination = origin) {
  const price = parsePrice(rawPrice)
  const cost = freight(origin, destination)
  const base = round(cost / 2 + round((cost * config.insurance) / 2))
  const minFeeShare = round(config.min / 2)
  const rateShare = config.fee / 2
  const breakEven = Math.max(base + minFeeShare, rateShare < 1 ? base / (1 - rateShare) : base + minFeeShare)
  let minPrice = Math.floor(breakEven) + 1
  while (quote([{ price: minPrice, origin }], destination)[0].net <= 0) minPrice += 1
  const [line] = quote([{ price, origin }], destination)
  const deductions = round(line.ship + line.insurance + line.fee)
  const earnings = round(price - deductions)
  return {
    price,
    ship: line.ship,
    insurance: line.insurance,
    fee: line.fee,
    deductions,
    earnings,
    minPrice,
    valid: price > 0 && earnings > 0,
  }
}
export function validateSellerPrice(rawPrice, origin, destination = origin) {
  const est = sellerEstimate(rawPrice, origin, destination)
  if (!est.price) return { ...est, error: 'Enter a valid selling price.' }
  if (est.earnings <= 0) return { ...est, error: MINIMUM_PRICE_MESSAGE }
  return { ...est, error: null }
}
export function quote(items, address, code = '') {
  const prices = items.map((p) => p.agreed ?? p.price),
    sum = prices.reduce((a, b) => a + b, 0)
  const cuts = allocate(
    !config.coupons
      ? 0
      : code === 'HELLO'
        ? Math.min(sum, config.flat)
        : code === 'STYLE'
          ? round(sum * config.percent)
          : 0,
    prices,
  )
  return items.map((p, i) => {
    const group = items.filter((x) => x.seller === p.seller && x.origin === p.origin),
      j = group.indexOf(p)
    const weights = group.map((x) => x.agreed ?? x.price),
      price = prices[i],
      parcel = items.indexOf(group[0])
    const cost = freight(p.origin, address),
      ship = allocate(cost / 2, weights)[j],
      insurance = allocate(round((cost * config.insurance) / 2), weights)[j]
    const fee = buyerFee(price),
      discount = cuts[i]
    return {
      item: p.id,
      seller: p.seller,
      origin: p.origin,
      address,
      price,
      discount,
      parcel,
      ship,
      insurance,
      fee,
      total: round(price - discount + ship + insurance + fee),
      net: round(price - ship - insurance - fee),
    }
  })
}
export const now = (s) => Date.now() + s.offset
export function note(s, message, link = 'alerts', recipient = s.actor) {
  const account = s.accounts[recipient],
    channels = ['In-app']
  if (account?.push) channels.push('Push')
  if (account?.email && account.mail) channels.push('Email')
  if (config.sms && account?.sms) channels.push('SMS')
  if (config.whatsapp && account?.whatsapp) channels.push('WhatsApp')
  s.events.unshift({ message, link, time: now(s), channels, recipient })
}
export function change(s, o, status) {
  o.status = status
  o.since = now(s)
  o.history.push([status, o.since])
  note(s, '#' + o.id + ' · ' + status, 'order/' + o.id, o.seller)
}
export function checkout(s, lines, payment, buyer = s.actor) {
  const created = []
  for (const line of lines) {
    const p = s.items.find((x) => x.id === line.item)
    p.state = 'Reserved'
    p.paid = true
    delete p.agreed
    s.offers.filter((a) => a.item === p.id && a.state === 'Pending').forEach((a) => (a.state = 'On hold'))
    const o = {
      ...line,
      buyer,
      id: ++s.seq,
      payment,
      paid: now(s),
      parcel: payment + '-' + (line.parcel + 1),
      tracking: 'Awaiting packing',
      history: [],
      rates: structuredClone(config),
      payout: 'Held',
      refund: 'None',
    }
    if (s.debts[o.seller] && !s.orders.some((a) => a.due && a.seller === o.seller)) o.due = s.debts[o.seller]
    s.orders.unshift(o)
    created.push(o)
    change(s, o, 'Seller processing')
  }
  return created
}
export function complete(s, o) {
  if (!o || o.status === 'Completed') return
  if (o.buyer === 0) s.first ??= now(s)
  else s.accounts[o.buyer].first ??= now(s)
  o.payout = s.suspended.includes(o.seller) ? 'Under review' : 'Requested'
  change(s, o, 'Completed')
  note(s, 'Payout ' + o.payout, 'order/' + o.id, o.seller)
}
export function refund(s, o, amount = o.total, status = 'Refund requested') {
  o.amount = round(Math.max(0, amount))
  o.refund = 'Pending'
  o.payout = o.bonus ? (s.suspended.includes(o.seller) ? 'Under review' : 'Requested') : 'Not due'
  change(s, o, status)
}
export function cancel(s, o, fee = 0) {
  if (!o || o.status === 'Cancelled') return
  const p = s.items.find((x) => x.id === o.item)
  if (p) {
    p.state = 'Closed'
    p.paid = false
    s.offers
      .filter((a) => a.item === p.id && ['Accepted', 'On hold'].includes(a.state))
      .forEach((a) => (a.state = 'Closed'))
  }
  o.tracking = 'Cancelled'
  delete o.due
  refund(s, o, o.total - fee, 'Cancelled')
}
export function credits(s, buyer = s.actor) {
  const first = buyer === 0 ? s.first : s.accounts[buyer].first
  const orders = s.orders.filter((o) => o.buyer === buyer)
  const expiry = new Date(first ?? now(s))
  expiry.setFullYear(expiry.getFullYear() + 1)
  const used = orders.filter((o) => o.credit === 'used').length,
    held = orders.filter((o) => o.credit === 'held').length
  return { expiry, used, held, left: now(s) >= expiry ? 0 : Math.max(0, config.allowance - used - held) }
}
export function estimate(s, o) {
  const free = credits(s, o.buyer).left > 0,
    reverse = free ? 0 : o.rates.reverse,
    fee = free ? 0 : round(o.price * o.rates.preference)
  return { free, reverse, fee, amount: round(o.price - o.discount - reverse - fee) }
}
export function prepare(s, o) {
  change(s, o, 'Prepare return')
  o.approved = now(s)
  o.tracking = 'Awaiting return'
}
export function preference(s, o) {
  const q = estimate(s, o)
  o.reason = 'Change of mind'
  o.amount = Math.max(0, q.amount)
  o.extra = Math.max(0, -q.amount)
  if (q.free) o.credit = 'held'
  o.incentive = round(q.fee * o.rates.incentive)
  prepare(s, o)
}
export function reverse(s, o) {
  if (o.credit === 'held') o.credit = 'used'
  o.tracking = 'Reverse pickup booked'
  change(s, o, 'Return booked')
}
export function returned(s, o) {
  o.bonus = o.incentive
  const partial = s.orders.some((x) => x !== o && x.parcel === o.parcel && x.refund === 'None')
  const deduction = partial && !o.rates.refundPartialInsurance ? o.insurance : 0
  refund(s, o, o.amount ?? o.total - deduction)
}
export function fault(s, o) {
  o.charges = round(o.ship + (o.sellerShip ?? o.ship) + o.rates.reverse + o.rates.fault * o.price)
  o.shortfall = Math.max(0, round(o.charges - o.price))
  if (o.shortfall) change(s, o, 'Seller payment due')
  else prepare(s, o)
}
export function advance(s, o, stage) {
  for (const line of s.orders.filter((x) => x.parcel === o.parcel && x.tracking === o.tracking)) {
    if (line.status === 'Cancelled') continue
    line.tracking = stage
    if (stage === 'Courier collected') {
      s.items.find((p) => p.id === line.item).state = 'Sold'
      s.offers
        .filter((x) => x.item === line.item && ['Pending', 'On hold', 'Accepted'].includes(x.state))
        .forEach((x) => (x.state = 'Sold'))
    }
    change(s, line, stage === 'Delivered' ? 'Buyer inspection' : stage)
  }
}
export function tick(s) {
  const t = now(s)
  for (const p of s.items) {
    if (p.report && !p.hidden && !p.resolved && t - p.report >= 24 * hour) {
      p.hidden = true
      note(s, 'Listing hidden for review / ' + p.title, 'studio')
    }
    if (p.state === 'Reserved' && !p.paid && t >= p.until) {
      p.state = 'Active'
      delete p.agreed
      s.offers
        .filter((a) => a.item === p.id && ['Accepted', 'On hold'].includes(a.state))
        .forEach((a) => (a.state = a.state === 'Accepted' ? 'Expired' : 'Pending'))
      note(s, 'Reservation expired · ' + p.title, 'inbox')
    }
  }
  for (const o of s.orders) {
    const age = (t - o.since) / hour,
      r = o.rates
    if (o.status === 'Seller processing' && o.due && t - o.paid >= r.pack * hour) {
      cancel(s, o)
      continue
    }
    if (o.status === 'Seller processing' && age >= r.pack / 2 && age < r.pack && !o.reminder) {
      o.reminder = true
      note(s, 'Pickup preparation reminder #' + o.id, 'order/' + o.id)
    }
    if (o.status === 'Seller processing' && age >= r.pack && !o.late) {
      o.late = true
      note(s, 'Packing overdue · #' + o.id, 'order/' + o.id)
    }
    if (o.status === 'Buyer inspection' && age >= r.inspect) complete(s, o)
    if (o.status === 'Seller inspection' && age >= r.inspect) returned(s, o)
    if (o.status === 'Prepare return') {
      if (age >= r.limit) {
        delete o.credit
        delete o.amount
        o.closedReturn = true
        o.tracking = 'Delivered'
        note(s, 'Return closed · preparation deadline missed')
        complete(s, o)
      } else if (age >= r.prepare && !o.reminded) {
        o.reminded = true
        note(s, 'Return reminder · #' + o.id, 'order/' + o.id)
      }
    }
    if (o.status === 'Seller payment due' && age >= r.debt) {
      s.debts[o.seller] = round((s.debts[o.seller] || 0) + o.price * r.reduced)
      o.incident = true
      note(s, 'Unpaid seller charge · next sale requires payment. Buyer keeps the item.')
      refund(s, o, o.total - o.ship)
    }
  }
}
