import {
  s,
  $,
  dialog,
  actions,
  forms,
  pages,
  esc,
  link,
  btn,
  input,
  form,
  panel,
  row,
  page,
  item,
  staff,
  admin,
  name,
  smallItem,
  timer,
  toast,
  commit,
  go,
  render,
  notify,
  left,
} from './ui.js'
import { hour, tick } from './rules.js'

import './account.js'
import './checkout.js'
import { ordersList } from './seller.js'
import { provider } from './orders.js'
import { read, key } from './store.js'

const caseOpen = (o) =>
  o.request ||
  ['Disputed', 'Claim review', 'Seller payment due', 'Returned to origin'].includes(o.status) ||
  (s.suspended.includes(o.seller) &&
    !o.cleared &&
    ['Seller processing', 'Ready for pickup'].includes(o.status)) ||
  o.payout === 'Under review'
const queues = {
  Orders: () => s.orders,
  Parcels: () => s.orders,
  Cases: () => s.orders.filter(caseOpen),
  Refunds: () => s.orders.filter((o) => o.refund !== 'None'),
  Payouts: () => s.orders.filter((o) => ['Failed', 'Paid', 'Requested', 'Under review'].includes(o.payout)),
  Exceptions: () =>
    s.orders.filter((o) => o.refund === 'Pending' || ['Failed', 'Requested'].includes(o.payout)),
}
const defaultOpsView = () => ({
  Listings: { q: '', status: 'All', sort: 'Reported first' },
  Orders: { q: '', status: 'All', sort: 'Newest' },
  Parcels: { q: '', status: 'All', sort: 'Newest' },
  Notifications: { q: '', status: 'All', sort: 'Newest' },
  Users: { q: '', status: 'All', sort: 'Name A–Z' },
})
let opsView = defaultOpsView()
document.addEventListener('demo-reset', () => {
  opsView = defaultOpsView()
})
const opsKey = (tab) =>
  ['Listings', 'Users', 'Parcels', 'Notifications'].includes(tab) ? tab : 'Orders'
const opsState = (tab) => opsView[opsKey(tab)]
const listingStatus = (p) => (p.blocked ? 'Blocked' : p.hidden ? 'Hidden' : p.state)
function opsToolbar(tab, { placeholder, statuses, sorts, count, total, filterLabel = 'Status' }) {
  const v = opsState(tab)
  const filtered = v.q || v.status !== 'All' || v.sort !== sorts[0]
  return `<div class="ops-toolbar">
    <label class="ops-field ops-search"><span>Search</span><input type="search" data-ops-q="${tab}" value="${esc(v.q)}" placeholder="${placeholder}"></label>
    <label class="ops-field"><span>${filterLabel}</span><select data-ops-status="${tab}">${statuses.map((st) => `<option ${st === v.status ? 'selected' : ''}>${esc(st)}</option>`).join('')}</select></label>
    <label class="ops-field"><span>Sort by</span><select data-ops-sort="${tab}">${sorts.map((so) => `<option ${so === v.sort ? 'selected' : ''}>${esc(so)}</option>`).join('')}</select></label>
    <div class="ops-meta"><span class="ops-count" id="ops-count">${count === total ? `${total} total` : `${count} of ${total}`}</span>${filtered ? btn('opsReset:' + tab, 'Reset', 'plain') : ''}</div>
  </div>`
}
function filterListings() {
  const v = opsView.Listings
  const q = v.q.trim().toLowerCase()
  const list = s.items.filter((p) => {
    if (v.status === 'Reported' && !(p.report && !p.resolved)) return false
    if (v.status !== 'All' && v.status !== 'Reported' && listingStatus(p) !== v.status) return false
    if (!q) return true
    return [p.id, p.title, p.brand, p.category, p.kind, p.origin, s.accounts[p.seller]?.name]
      .join(' ')
      .toLowerCase()
      .includes(q)
  })
  const sort = v.sort
  return [...list].sort((a, b) => {
    if (sort === 'Reported first') return (b.report && !b.resolved ? b.report : 0) - (a.report && !a.resolved ? a.report : 0) || b.id - a.id
    if (sort === 'Newest') return b.id - a.id
    if (sort === 'Oldest') return a.id - b.id
    if (sort === 'Price: Low to high') return a.price - b.price
    if (sort === 'Price: High to low') return b.price - a.price
    return String(a.title || '').localeCompare(String(b.title || ''))
  })
}
function renderListingRows(list) {
  return (
    list
      .map((p) =>
        panel(
          `#${p.id} · ${listingStatus(p)} · ₹${Number(p.price).toLocaleString('en-IN')}`,
          smallItem(p) +
            `<small>${name(p.seller)} · ${esc(p.category || '')}</small>` +
            (p.report && !p.resolved
              ? `<p>${esc(p.issue)} · ${timer(p.report + 24 * hour)}</p><p>${esc(p.response)}</p>${p.evidence ? `<img src="${p.evidence}" alt="Seller evidence">` : ''}${p.blocked ? 'Confirmed violation · republication blocked' : btn('moderate:' + p.id + ':hide', 'Hide for correction') + btn('moderate:' + p.id + ':block', 'Confirm prohibited or counterfeit') + btn('moderate:' + p.id + ':restore', 'Clear & restore')}`
              : btn('report:' + p.id, 'Flag listing')),
        ),
      )
      .join('') || '<p>No matching listings.</p>'
  )
}
function filterUsers() {
  const v = opsView.Users
  const q = v.q.trim().toLowerCase()
  const list = s.accounts
    .map((a, i) => ({ a, i }))
    .filter(({ a, i }) => {
      if (v.status === 'Verified' && !a.verified) return false
      if (v.status === 'Unverified' && a.verified) return false
      if (v.status === 'Suspended' && !s.suspended.includes(i)) return false
      if (!q) return true
      return [a.name, a.email, a.mobile, a.type].join(' ').toLowerCase().includes(q)
    })
  return list.sort((x, y) =>
    v.sort === 'Name Z–A' ? y.a.name.localeCompare(x.a.name) : x.a.name.localeCompare(y.a.name),
  )
}
function renderUserRows(list) {
  return (
    list
      .map(({ a, i }) =>
        panel(
          name(i) + ' · ' + a.type,
          row('Identity', a.verified ? 'Verified' : 'Unverified') +
            btn('suspend:' + i, s.suspended.includes(i) ? 'Restore selling' : 'Suspend selling') +
            link('closet/' + i, 'View listings', 'plain'),
        ),
      )
      .join('') || '<p>No matching users.</p>'
  )
}
function filterOrders(source) {
  const v = opsView.Orders
  const q = v.q.trim().toLowerCase()
  const list = source.filter((o) => {
    if (v.status !== 'All' && o.status !== v.status) return false
    if (!q) return true
    const p = item(o.item)
    return [o.id, o.tracking, o.status, p?.title, p?.brand, s.accounts[o.buyer]?.name, s.accounts[o.seller]?.name]
      .join(' ')
      .toLowerCase()
      .includes(q)
  })
  const sort = v.sort
  return [...list].sort((a, b) => {
    if (sort === 'Oldest') return (a.paid || a.id) - (b.paid || b.id)
    if (sort === 'Amount: High to low') return b.price - a.price
    if (sort === 'Amount: Low to high') return a.price - b.price
    if (sort === 'Status') return String(a.status).localeCompare(String(b.status))
    return (b.paid || b.id) - (a.paid || a.id)
  })
}
function filterParcels() {
  const v = opsView.Parcels
  const q = v.q.trim().toLowerCase()
  const groups = Object.values(Object.groupBy(s.orders, (o) => o.parcel)).filter((group) => {
    if (v.status !== 'All' && !group.some((o) => o.status === v.status)) return false
    if (!q) return true
    return group
      .map((o) => [o.parcel, o.id, o.tracking, o.status, s.accounts[o.seller]?.name, s.accounts[o.buyer]?.name].join(' '))
      .join(' ')
      .toLowerCase()
      .includes(q)
  })
  return groups.sort((a, b) => {
    if (v.sort === 'Oldest') return Math.min(...a.map((o) => o.paid || o.id)) - Math.min(...b.map((o) => o.paid || o.id))
    if (v.sort === 'Most items') return b.length - a.length
    if (v.sort === 'Parcel ID') return String(a[0].parcel).localeCompare(String(b[0].parcel))
    return Math.max(...b.map((o) => o.paid || o.id)) - Math.max(...a.map((o) => o.paid || o.id))
  })
}
function renderParcelRows(groups) {
  return (
    groups
      .map((group) =>
        panel(
          `${group[0].parcel} · ${group.length} ${group.length === 1 ? 'item' : 'items'}`,
          group.map((o) => link('order/' + o.id, '#' + o.id + ' / ' + o.tracking + ' · ' + o.status, 'tile')).join(''),
        ),
      )
      .join('') || '<p>No matching parcels.</p>'
  )
}
function filterNotifications() {
  const v = opsView.Notifications
  const q = v.q.trim().toLowerCase()
  const list = s.events.filter((e) => {
    const ch = e.channels || ['In-app']
    if (v.status !== 'All' && !ch.includes(v.status)) return false
    if (!q) return true
    return [e.message, ...ch].join(' ').toLowerCase().includes(q)
  })
  return [...list].sort((a, b) => (v.sort === 'Oldest' ? a.time - b.time : b.time - a.time))
}
function renderNotificationRows(list) {
  return (
    list
      .map((e) =>
        panel(
          esc(e.message),
          row(new Date(e.time).toLocaleString('en-IN'), esc((e.channels || ['In-app']).join(', '))) +
            (e.link.startsWith('order/') ? link(e.link, 'Order details', 'plain') : ''),
        ),
      )
      .join('') || '<p>No matching notifications.</p>'
  )
}
function updateOpsList(tab) {
  const box = $('#ops-results')
  const countEl = $('#ops-count')
  if (!box) return
  if (tab === 'Listings') {
    const list = filterListings()
    box.innerHTML = renderListingRows(list)
    if (countEl)
      countEl.textContent = list.length === s.items.length ? `${s.items.length} total` : `${list.length} of ${s.items.length}`
  } else if (tab === 'Users') {
    const list = filterUsers()
    box.innerHTML = renderUserRows(list)
    if (countEl)
      countEl.textContent =
        list.length === s.accounts.length ? `${s.accounts.length} total` : `${list.length} of ${s.accounts.length}`
  } else if (tab === 'Parcels') {
    const total = Object.keys(Object.groupBy(s.orders, (o) => o.parcel)).length
    const list = filterParcels()
    box.innerHTML = renderParcelRows(list)
    if (countEl) countEl.textContent = list.length === total ? `${total} total` : `${list.length} of ${total}`
  } else if (tab === 'Notifications') {
    const list = filterNotifications()
    box.innerHTML = renderNotificationRows(list)
    if (countEl)
      countEl.textContent = list.length === s.events.length ? `${s.events.length} total` : `${list.length} of ${s.events.length}`
  } else if (queues[tab]) {
    const source = queues[tab]()
    const list = filterOrders(source)
    box.innerHTML = ordersList(list)
    if (countEl)
      countEl.textContent = list.length === source.length ? `${source.length} total` : `${list.length} of ${source.length}`
  }
}
actions.opsReset = (tab) => {
  opsView[opsKey(tab)] = defaultOpsView()[opsKey(tab)]
  render()
}
document.addEventListener('input', (e) => {
  const tab = e.target.dataset?.opsQ
  if (!tab) return
  opsState(tab).q = e.target.value
  updateOpsList(tab)
})
document.addEventListener('change', (e) => {
  const statusTab = e.target.dataset?.opsStatus
  const sortTab = e.target.dataset?.opsSort
  const tab = statusTab || sortTab
  if (!tab) return
  if (statusTab) opsState(tab).status = e.target.value
  if (sortTab) opsState(tab).sort = e.target.value
  render()
})
pages.ops = (tab = 'Overview') => {
  if (!staff()) return page('Staff access', btn('demo', 'Switch demo role'))
  if (!admin() && ['Exceptions', 'Refunds', 'Payouts'].includes(tab))
    return page('Admin access required', link('ops', 'Overview'))
  let body = ''
  if (tab === 'Overview')
    body =
      '<div class="stats">' +
      [
        ['Users', s.accounts.length],
        ['Listings', s.items.filter((p) => p.report && !p.resolved).length + ' reported'],
        ['Orders', s.orders.length],
        ['Cases', queues.Cases().length + s.tickets.filter((t) => !t.answer).length],
        ...(admin() ? [['Exceptions', queues.Exceptions().length]] : []),
      ]
        .map(([k, v]) => link('ops/' + k, k + '<h2>' + v + '</h2>', 'panel'))
        .join('') +
      '</div><h2>Needs review</h2>' +
      ordersList(queues.Cases())
  if (tab === 'Users') {
    const list = filterUsers()
    body =
      opsToolbar(tab, {
        placeholder: 'Search name, email, mobile or type',
        statuses: ['All', 'Verified', 'Unverified', 'Suspended'],
        sorts: ['Name A–Z', 'Name Z–A'],
        count: list.length,
        total: s.accounts.length,
      }) +
      `<div id="ops-results">${renderUserRows(list)}</div>`
  }
  if (tab === 'Listings') {
    const list = filterListings()
    body =
      opsToolbar(tab, {
        placeholder: 'Search ID, title, brand, seller or category',
        statuses: ['All', 'Reported', 'Active', 'Paused', 'Reserved', 'Sold', 'Hidden', 'Blocked'],
        sorts: ['Reported first', 'Newest', 'Oldest', 'Price: Low to high', 'Price: High to low', 'Title A–Z'],
        count: list.length,
        total: s.items.length,
      }) +
      `<div id="ops-results">${renderListingRows(list)}</div>`
  }
  if (tab === 'Notifications') {
    const channels = ['All', ...new Set(s.events.flatMap((e) => e.channels || ['In-app']))]
    if (!channels.includes(opsView.Notifications.status)) opsView.Notifications.status = 'All'
    const list = filterNotifications()
    body =
      opsToolbar(tab, {
        placeholder: 'Search message or channel',
        statuses: channels,
        sorts: ['Newest', 'Oldest'],
        count: list.length,
        total: s.events.length,
        filterLabel: 'Channel',
      }) + `<div id="ops-results">${renderNotificationRows(list)}</div>`
  }
  if (queues[tab] && tab !== 'Parcels') {
    const source = queues[tab]()
    const statuses = ['All', ...new Set(source.map((o) => o.status))]
    if (!statuses.includes(opsView.Orders.status)) opsView.Orders.status = 'All'
    const list = filterOrders(source)
    body =
      opsToolbar(tab, {
        placeholder: 'Search order ID, tracking, item, buyer or seller',
        statuses,
        sorts: ['Newest', 'Oldest', 'Amount: High to low', 'Amount: Low to high', 'Status'],
        count: list.length,
        total: source.length,
      }) +
      `<div id="ops-results">${ordersList(list)}</div>`
  }
  if (tab === 'Parcels') {
    const total = Object.keys(Object.groupBy(s.orders, (o) => o.parcel)).length
    const statuses = ['All', ...new Set(s.orders.map((o) => o.status))]
    if (!statuses.includes(opsView.Parcels.status)) opsView.Parcels.status = 'All'
    const list = filterParcels()
    body =
      opsToolbar(tab, {
        placeholder: 'Search parcel ID, order ID, tracking or seller',
        statuses,
        sorts: ['Newest', 'Oldest', 'Most items', 'Parcel ID'],
        count: list.length,
        total,
      }) + `<div id="ops-results">${renderParcelRows(list)}</div>`
  }
  if (tab === 'Cases') {
    const tickets = s.tickets
      .map((t, i) =>
        panel(
          name(t.actor),
          esc(t.text) +
            (t.answer
              ? '<p>' + esc(t.answer) + '</p>'
              : t.recovery
                ? btn('recover:' + i, 'Send mock recovery link')
                : form('answer:' + i, input('answer', 'Response'), 'Resolve')),
        ),
      )
      .join('')
    body = (tickets ? `<div class="ops-section">${tickets}</div>` : '') + body
  }
  if (tab === 'Exceptions') {
    const pendingPayments = s.payments
      .filter((p) => ['Pending', 'Exception'].includes(p.result))
      .map((p) => link('receipt/' + p.id, p.id + ' · ' + p.result, 'tile'))
      .join('')
    body =
      `<div class="ops-actions">${btn('reconcile', 'Recheck pending transfers', 'primary')}</div>` +
      (pendingPayments ? `<div class="ops-section">${pendingPayments}</div>` : '') +
      body
  }
  return page(s.role + ' / ' + tab, body, true)
}
actions.reconcile = () => {
  if (admin())
    s.orders.filter((o) => o.refund === 'Pending' || o.payout === 'Requested').forEach((o) => provider(o))
  go(null, 'Provider responses checked')
}
actions.suspend = (i) => {
  i = +i
  if (s.suspended.includes(i)) s.suspended = s.suspended.filter((x) => x !== i)
  else {
    s.suspended.push(i)
    for (const o of s.orders.filter((o) => o.seller === i)) {
      delete o.cleared
      if (o.payout === 'Requested') o.payout = 'Under review'
    }
  }
  notify('Seller account updated · ' + s.accounts[i].name, 'account')
  go()
}
actions.moderate = (id, decision) => {
  const p = item(id)
  if (!staff() || p.blocked) return
  p.hidden = decision !== 'restore'
  p.resolved = !p.hidden
  p.blocked = decision === 'block'
  notify('Listing review · ' + p.title + ' · ' + decision, 'studio')
  go()
}
actions.recover = (i) => {
  s.tickets[i].answer = 'Recovery link sent to previously verified contacts (demo).'
  notify('Open your demo recovery link', 'forgot')
  go()
}
forms.answer = (f, i) => {
  s.tickets[i].answer = f.answer
  notify('Support replied', 'help')
  go()
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-do]'),
    anchor = e.target.closest('a')
  if (anchor) {
    commit()
    dialog.close()
    if (anchor.hash === location.hash) render()
    if (anchor.hash.startsWith('#explore/')) s.filters = {}
    return
  }
  if (!button) return
  const [key, ...args] = button.dataset.do.split(':')
  tick(s)
  actions[key]?.(...args)
})
document.addEventListener('submit', async (e) => {
  e.preventDefault()
  const el = e.target,
    [key, ...args] = el.dataset.form.split(':'),
    data = Object.fromEntries(new FormData(el))
  for (const k in data) if (typeof data[k] === 'string' && k !== 'password') data[k] = data[k].trim()
  const button = el.querySelector('button:not([type=button])')
  if (button) button.disabled = true
  try {
    tick(s)
    if ([...el.querySelectorAll('input[required]')].some((input) => !input.value.trim())) {
      el.querySelector('[role=alert]').textContent = 'Please complete all required fields.'
      return
    }
    const message = await forms[key](data, ...args)
    if (typeof message === 'string') el.querySelector('[role=alert]').textContent = message
  } catch (err) {
    console.error(err)
    toast('Could not complete this step. Please retry.')
  } finally {
    if (button) button.disabled = false
  }
})
window.addEventListener('hashchange', () => {
  dialog.close()
  render()
  scrollTo(0, 0)
})
window.addEventListener('storage', (e) => {
  if (e.key === key && e.newValue && e.newValue !== JSON.stringify(s)) {
    const role = s.role,
      actor = s.actor
    Object.assign(s, read(), { role, actor })
    render(false)
  }
})
function online() {
  $('#offline').hidden = navigator.onLine
}
window.addEventListener('online', online)
window.addEventListener('offline', online)
online()
setInterval(() => {
  const before = JSON.stringify(s)
  tick(s)
  document.querySelectorAll('[data-end]').forEach((el) => (el.textContent = left(+el.dataset.end)))
  if (before !== JSON.stringify(s)) {
    if (document.body.classList.contains('auth')) commit()
    else render()
  }
}, 15000)
setInterval(() => {
  const pending = s.orders.filter((o) => o.refund === 'Pending' || o.payout === 'Requested')
  if (pending.length) {
    pending.forEach((o) => provider(o))
    commit()
    if (!dialog.open && !document.body.classList.contains('auth') && !document.activeElement.closest('form'))
      render()
  }
}, 120000)
render()
