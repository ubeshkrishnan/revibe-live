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
  if (tab === 'Users')
    body = s.accounts
      .map((a, i) =>
        panel(
          name(i) + ' · ' + a.type,
          row('Identity', a.verified ? 'Verified' : 'Unverified') +
            btn('suspend:' + i, s.suspended.includes(i) ? 'Restore selling' : 'Suspend selling') +
            link('closet/' + i, 'View listings', 'plain'),
        ),
      )
      .join('')
  if (tab === 'Listings')
    body = [...s.items]
      .sort((a, b) => (b.report || 0) - (a.report || 0))
      .map((p) =>
        panel(
          p.hidden ? 'Hidden' : p.state,
          smallItem(p) +
            (p.report && !p.resolved
              ? `<p>${esc(p.issue)} · ${timer(p.report + 24 * hour)}</p><p>${esc(p.response)}</p>${p.evidence ? `<img src="${p.evidence}" alt="Seller evidence">` : ''}${p.blocked ? 'Confirmed violation · republication blocked' : btn('moderate:' + p.id + ':hide', 'Hide for correction') + btn('moderate:' + p.id + ':block', 'Confirm prohibited or counterfeit') + btn('moderate:' + p.id + ':restore', 'Clear & restore')}`
              : btn('report:' + p.id, 'Flag listing')),
        ),
      )
      .join('')
  if (tab === 'Notifications')
    body = s.events
      .map((e) =>
        panel(
          esc(e.message),
          row(new Date(e.time).toLocaleString('en-IN'), esc((e.channels || ['In-app']).join(', '))) +
            (e.link.startsWith('order/') ? link(e.link, 'Order details', 'plain') : ''),
        ),
      )
      .join('')
  if (queues[tab]) body = ordersList(queues[tab]())
  if (tab === 'Parcels')
    body = Object.values(Object.groupBy(s.orders, (o) => o.parcel))
      .map((group) =>
        panel(
          group[0].parcel,
          group.map((o) => link('order/' + o.id, '#' + o.id + ' / ' + o.tracking, 'tile')).join(''),
        ),
      )
      .join('')
  if (tab === 'Cases')
    body =
      s.tickets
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
        .join('') + body
  if (tab === 'Exceptions')
    body =
      btn('reconcile', 'Recheck pending transfers', 'primary') +
      s.payments
        .filter((p) => ['Pending', 'Exception'].includes(p.result))
        .map((p) => link('receipt/' + p.id, p.id + ' · ' + p.result, 'tile'))
        .join('') +
      body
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
