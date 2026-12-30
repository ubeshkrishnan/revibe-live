import { checkout, quote, hour, now, complete, advance } from './rules.js'
export const names = ['Kayalvizhi', 'Thenmozhi', 'Nila Aadai', 'Kavin']
import { addresses, localOrigin, migrateCity } from './city.js'
export { addresses }
export const conditions = ['Used', 'Unworn', 'Original tags', 'New retail stock']
export const types = ['Individual', 'Reseller', 'Boutique', 'Individual']
export function catalogItems(rows) {
  return rows.map(([image, brand, title, price, category, kind, color, size, owner, likes, group], i) => {
    const seller = owner ?? [1, 2, 1, 1, 3, 2, 3, 2, 3, 1, 2, 1, 3, 2, 1, 1, 1, 2, 3, 1, 2, 3][i]
    return {
      id: i + 1,
      likes: likes ?? (i * 13 + 8) % 71,
      group,
      photos: [typeof image === 'number' ? '../fashion/' + image + '.jpg' : image],
      brand,
      title,
      price,
      category,
      kind,
      color,
      size,
      seller,
      origin: localOrigin(seller, i + 1),
      condition: conditions[i % 4],
      state: 'Active',
    }
  })
}
export function seed(rows) {
  const items = catalogItems(rows)
  const s = {
    items,
    tamilDemoNames: true,
    bengaluruDemo: true,
    role: 'Buyer',
    actor: 0,
    shop: 1,
    seq: 1000,
    offset: 0,
    saved: [],
    recent: [],
    cart: [],
    skip: [],
    events: [],
    offers: [],
    orders: [],
    messages: [],
    tickets: [],
    debts: {},
    suspended: [],
    accounts: names.map((name, i) => ({
      name,
      type: types[i],
      addresses: [...new Set([localOrigin(i, 0), ...addresses])],
      methods: i ? ['UPI •••• 42'] : [],
      push: true,
      mail: true,
      email: i === 0 ? 'demo@gmail.com' : 'demo' + i + '@example.test',
      mobile: '900000000' + i,
    })),
    payments: [],
    first: Date.now() - 30 * 24 * hour,
  }
  for (let i = 22; i >= 15; i--) {
    const p = items[i - 1],
      payment = 'RV' + i
    const [o] = checkout(s, quote([p], addresses[0]), payment)
    s.payments.push({ id: payment, total: o.total, result: 'Verified', method: 'UPI' })
    if (i === 15) continue
    if (i === 16) {
      o.paid -= 25 * hour
      o.since = o.paid
      continue
    }
    advance(s, o, 'Ready for pickup')
    advance(s, o, 'Courier collected')
    if (i === 19) {
      advance(s, o, 'In transit')
      continue
    }
    advance(s, o, 'Delivered')
    if (i >= 21) {
      complete(s, o)
      o.payout = i === 21 ? 'Failed' : 'Paid'
    }
  }
  s.offers.push(
    { id: 1, item: 1, amount: 2100, state: 'Pending', buyer: 0 },
    { id: 2, item: 1, amount: 2000, state: 'Pending', buyer: 3 },
  )
  s.events = [{ message: 'New offer on the belted wool coat', link: 'inbox', time: now(s) }]
  return s
}
export const key = 'revibe.v1'
export function save(s) {
  localStorage.setItem(key, JSON.stringify(s))
}
// Only migrate the original sample identities. Keep edited profiles and their orders.
export function read() {
  const state = migrateCity(JSON.parse(localStorage.getItem(key) || 'null'))
  if (!state || state.tamilDemoNames) return state
  const previous = ['Anika Rao', 'Mira Kapoor', 'Studio Nila', 'Kabir Shah']
  state.accounts.forEach((account, i) => {
    if (account.name === previous[i]) account.name = names[i]
  })
  for (const event of state.events) {
    previous.forEach((old, i) => {
      event.message = event.message.replaceAll(old, names[i])
    })
  }
  state.tamilDemoNames = true
  return state
}
