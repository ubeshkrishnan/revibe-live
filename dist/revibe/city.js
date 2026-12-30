// Example neighbourhoods for the Bengaluru demo. These are not carrier quotes.
export const areas = {
  560038: 'Indiranagar',
  560034: 'Koramangala',
  560041: 'Jayanagar',
  560050: 'Banashankari',
}
export const addresses = ['560038', '560034', '560041', '560050'].map(
  (pin) => areas[pin] + ', Bengaluru ' + pin,
)
export const deliveryPin = (address) =>
  String(address || '')
    .trim()
    .split(/\s+/)
    .at(-1)
export const validPin = (address) => Object.hasOwn(areas, deliveryPin(address))
export const neighbourhood = (address) => areas[deliveryPin(address)] || 'Other area'
export const areaOptions = addresses.map((a) => a.slice(-6)).map((pin) => areas[pin] + ' · ' + pin)
export const localOrigin = (seller, id) => addresses[id === 4 ? 1 : seller === 2 ? 2 : seller === 3 ? 3 : 0]
export function migrateCity(state) {
  if (!state || state.bengaluruDemo) return state
  const old = ['Bandra, Mumbai 400050', 'Hauz Khas, Delhi 110016']
  const replace = (a) => (old.includes(a) ? addresses[old.indexOf(a) + 1] : a)
  for (const [i, account] of state.accounts.entries()) {
    const original =
      account.addresses.length === 2 &&
      account.addresses[0] === addresses[0] &&
      account.addresses[1] === old[0]
    account.addresses = original
      ? [...new Set([localOrigin(i, 0), ...addresses])]
      : account.addresses.map(replace)
    if (account.draft) account.draft.origin = replace(account.draft.origin)
  }
  state.address = replace(state.address)
  for (const p of state.items) {
    if (
      p.paid ||
      p.state !== 'Active' ||
      state.payments.some((pay) => pay.result === 'Pending' && pay.rows?.some((row) => row.item === p.id))
    )
      continue
    if (p.id <= 40 && p.origin === addresses[0] && !p.description) p.origin = localOrigin(p.seller, p.id)
    else p.origin = replace(p.origin)
  }
  state.bengaluruDemo = true
  return state
}
