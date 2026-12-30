import { areas, areaOptions, validPin } from './city.js'
import {
  s,
  dialog,
  actions,
  forms,
  pages,
  esc,
  icon,
  link,
  btn,
  input,
  select,
  form,
  panel,
  row,
  page,
  user,
  name,
  staff,
  date,
  timer,
  modal,
  go,
  notify,
} from './ui.js'
import { config, now } from './rules.js'
import { addresses, types } from './store.js'

const authPage = (title, subtitle, body) => `<h1>${title}</h1><p class="auth-intro">${subtitle}</p>${body}`
const signInLink = link('login', icon('arrow-left', 16) + ' Back to sign in', 'plain auth-back')
const contact = `<div>
  <label for="identifier">Mobile number or email</label>
  <div class="auth-field">${icon('user', 19)}
    <input id="identifier" name="contact" autocomplete="username" placeholder="Enter your mobile number or email" required>
  </div></div>`
function passwordField(login = false) {
  return `<div>
    <div class="auth-label"><label for="account-password">${login ? 'Password' : 'New password'}</label>
      ${login ? link('forgot', 'Forgot password?') : ''}</div>
    <div class="auth-field">${icon('lock', 18)}
      <input id="account-password" name="password" type="password" required minlength="8"
        autocomplete="${login ? 'current-password' : 'new-password'}"
        placeholder="${login ? 'Enter your password' : 'Create a password'}"
        ${login ? '' : 'aria-describedby="password-rules"'}>
      ${btn('visibility', icon('eye', 20), 'password-toggle', 'Show password')}
    </div>
    ${login ? '' : '<small id="password-rules">Use 8 or more characters with uppercase and lowercase letters, a number and a special character.</small>'}
  </div>`
}
actions.visibility = () => {
  const field = document.getElementById('account-password')
  const button = field.nextElementSibling
  const reveal = field.type === 'password'
  field.type = reveal ? 'text' : 'password'
  button.title = reveal ? 'Hide password' : 'Show password'
  button.setAttribute('aria-label', button.title)
  button.innerHTML = icon(reveal ? 'eye-off' : 'eye', 20)
}
const valid = (v) => /^(?:[6-9]\d{9}|[^\s@]+@[^\s@]+\.\w+)$/.test(v)
const strong = (v) =>
  v.length >= 8 && /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v) && /[^\w\s]|_/.test(v)
let challenge,
  secret = 'demo@123',
  resetAllowed = false
document.addEventListener('demo-reset', () => {
  secret = 'demo@123'
  challenge = null
  resetAllowed = false
})
const contacts = () =>
  [user().mobile, user().email, s.actor === 0 && user().email === 'demo0@example.test' ? 'demo@gmail.com' : ''].filter(Boolean)
pages.login = () =>
  authPage(
    'Welcome back',
    'Demo only. Use fictional sign-in details or the demo account.',
    form('login', contact + passwordField(true), 'Sign in ' + icon('arrow-right', 18)) +
      `<div class="auth-or">or</div>
       ${btn('sampleLogin', icon('circle-user-round', 19) + ' Use demo account', 'secondary sample-login')}
       <div class="auth-switch">New to ReVibe? ${link('register', 'Create account')}</div>
       <div class="auth-help">${link('recovery', 'Recover access')}</div>`,
  )
function finishLogin(registering = false) {
  const account = user()
  if (registering) delete account.localPin
  if (!validPin(account.localPin)) {
    account.locationPending = registering ? 'register' : 'login'
    return go('location')
  }
  delete account.locationPending
  go(s.cart.length ? 'bag' : 'account', 'Signed in')
}
pages.location = () => {
  const account = user()
  const pin = validPin(account.localPin) ? account.localPin : ''
  const pending = account.locationPending
  const title =
    pending === 'register' ? 'Finish registration' : pending ? 'Where in Bengaluru?' : 'Your neighbourhood'
  return `<section class="location-card">
 <div class="pin-symbol"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/></svg></div>
 <h1>${title}</h1>
 <p>Enter your PIN code to see items from your neighbourhood first.</p>
 ${form(
   'location',
   input(
     'localPin',
     'Bengaluru PIN code',
     pin,
     'type="text" inputmode="numeric" autocomplete="postal-code" maxlength="6" placeholder="6-digit PIN code" aria-describedby="pin-result" aria-required="true"',
   ) +
     '<div id="pin-result" aria-live="polite">' +
     (pin ? areas[pin] + ', Bengaluru' : '') +
     '</div>' +
     '<details class="pin-options"><summary>Find your demo PIN code</summary>' +
     Object.entries(areas)
       .map(([code, area]) => btn('choosePin:' + code, area + ' · ' + code, 'tile'))
       .join('') +
     '</details>' +
     '<small>This only changes your feed. Choose your delivery address at checkout.</small>',
   pending ? 'Continue' : 'Save location',
   pending ? btn('logout', 'Sign out', 'plain') : link('account', 'Cancel', 'plain'),
 )}
 </section>`
}
function updatePin(field) {
  const value = field.value.trim()
  const result = document.querySelector('#pin-result')
  field.form.querySelector('[role=alert]').textContent = ''
  result.textContent = validPin(value) ? areas[value] + ', Bengaluru' : ''
  field.removeAttribute('aria-invalid')
}
document.addEventListener('input', (e) => {
  if (e.target.name === 'localPin') updatePin(e.target)
})
actions.choosePin = (pin) => {
  const field = document.querySelector('[name=localPin]')
  field.value = pin
  updatePin(field)
  field.form.querySelector('details').open = false
  field.focus()
}
forms.location = (f) => {
  const field = document.querySelector('[name=localPin]')
  if (!validPin(f.localPin)) {
    field.setAttribute('aria-invalid', 'true')
    field.focus()
    return !f.localPin
      ? 'Enter your PIN code.'
      : !/^\d{6}$/.test(f.localPin)
        ? 'Enter a six-digit PIN code.'
        : 'This PIN is outside our demo area. Choose a listed Bengaluru PIN.'
  }
  const account = user()
  const pending = account.locationPending
  account.localPin = f.localPin
  delete account.locationPending
  go(pending && s.cart.length ? 'bag' : 'home', areas[f.localPin] + ' selected')
}
actions.sampleLogin = () => {
  s.actor = 0
  s.role = 'Buyer'
  finishLogin()
}
forms.login = (f) => {
  if (!contacts().includes(f.contact) || f.password !== secret)
    return 'Check the verified contact and password.'
  s.role = 'Buyer'
  finishLogin()
}
pages.register = (method = 'email') =>
  authPage(
    'Create account',
    'One account for buying and selling. Use sample details for this demo.',
    `<div class="auth-methods">${['email', 'mobile']
      .map(
        (k) =>
          `<a href="#register/${k}" ${k === method ? 'aria-current="page"' : ''}>${k === 'email' ? 'Email' : 'Mobile'}</a>`,
      )
      .join('')}</div>` +
      form(
        'register',
        input('name', 'Name', '', 'required autocomplete="name"') +
          input(
            'contact',
            method === 'email' ? 'Email' : 'Mobile number',
            '',
            method === 'email'
              ? 'type="email" autocomplete="email" required'
              : 'type="tel" autocomplete="tel" pattern="[6-9][0-9]{9}" required',
          ) +
          passwordField(),
        'Verify ' + method,
      ) +
      signInLink,
  )
function challengeFor(data, mode) {
  challenge = { data, mode, end: now(s) + 300000 }
  go('otp')
}
forms.register = (f) => {
  if (!strong(f.password) || !valid(f.contact)) return 'Check the contact and password requirements.'
  challengeFor(f, 'register')
}
pages.otp = () =>
  challenge
    ? authPage(
        'Verify contact',
        `Enter the code sent to ${esc(challenge.mode === 'forgot' ? contacts().join(' and ') : challenge.data.contact)}.`,
        `<div class="auth-label">Demo code 123456 ${timer(challenge.end)}</div>` +
          form(
            'otp',
            input(
              'code',
              'Six-digit code',
              '',
              'inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required',
            ),
            'Verify',
            btn('resend', 'Resend code', 'plain'),
          ),
      )
    : pages.login()
actions.resend = () => {
  challenge.end = now(s) + 300000
  go(null, 'New demo code sent')
}
forms.otp = (f) => {
  if (!challenge || now(s) >= challenge.end) return 'Code expired. Request a new code.'
  if (f.code !== '123456') return 'Incorrect verification code.'
  const { mode, data } = challenge
  challenge = null
  if (mode === 'forgot') {
    resetAllowed = true
    return go('reset')
  }
  if (mode === 'register') {
    secret = data.password
    Object.assign(user(), { name: data.name, email: '', mobile: '' })
    s.role = 'Buyer'
  }
  user()[data.contact.includes('@') ? 'email' : 'mobile'] = data.contact
  if (mode === 'register') return finishLogin(true)
  go('account', 'Verified successfully')
}
pages.forgot = () =>
  authPage(
    'Forgot password?',
    'Enter your verified mobile number or email to receive a reset code.',
    form('forgot', contact, 'Send reset code') + signInLink,
  )
forms.forgot = (f) =>
  contacts().includes(f.contact) ? challengeFor(f, 'forgot') : 'Enter a verified contact.'
pages.reset = () =>
  resetAllowed
    ? authPage(
        'Reset password',
        'Choose a new password for your demo account.',
        form('reset', passwordField(), 'Save password') + signInLink,
      )
    : pages.forgot()
forms.reset = (f) => {
  if (!resetAllowed || !strong(f.password)) return 'Check the password requirements.'
  secret = f.password
  resetAllowed = false
  go('login', 'Password updated')
}
pages.recovery = () =>
  authPage(
    'Recover access',
    'Lost your old number? Ask support for a recovery link using a previously verified contact.',
    form('recovery', contact, 'Request help') + signInLink,
  )
forms.recovery = (f) => {
  if (!contacts().includes(f.contact)) return 'Enter your previous verified contact.'
  s.tickets.push({ actor: s.actor, text: 'Account recovery', recovery: true })
  go('help', 'Recovery request sent to support')
}
const menu = (rows) => rows.map(([to, title]) => link(to, title + icon('chevron-right', 17), 'tile')).join('')
pages.account = () =>
  page(
    name(s.actor),
    `<p>${user().type} · ${esc(contacts().join(' · '))} · Verified</p>${s.suspended.includes(s.actor) ? panel('Selling suspended', link('help', 'Contact support', 'primary')) : ''}${menu(
      [
        ['orders', 'My orders'],
        ['library', 'Saved searches & following'],
        ['studio', 'Seller studio'],
        ['inbox', 'Messages and offers'],
        ['payments', 'Payment history'],
        ['profile', 'Profile and verification'],
        ['location', 'Shopping location' + (areas[user().localPin] ? ' · ' + areas[user().localPin] : '')],
        ['addresses', 'Saved addresses'],
        ['methods', 'Bank and UPI details'],
        ['alerts', 'Notifications'],
        ['preferences', 'Preferences'],
        ['help', 'Help & support'],
      ],
    )}${btn('demo', 'Switch demo role', 'secondary')}${btn('logout', 'Log out', 'plain')}`,
  )
actions.logout = () => {
  s.actor = 0
  s.role = 'Guest'
  go('login')
}
pages.profile = () =>
  page(
    'Your profile',
    form(
      'profile',
      input('name', 'Display name', user().name) +
        select('type', 'Seller type', [...new Set(types)], user().type),
      'Save profile',
    ) +
      panel(
        'Verification',
        contacts()
          .map((v) => row(esc(v), 'Verified'))
          .join('') +
          btn('contact:mobile', 'Change mobile') +
          btn('contact:email', 'Change email') +
          `<p>Identity · ${user().verified ? 'Verified (demo)' : 'Provider requirements pending'}</p>` +
          btn('verify', 'Simulate identity check'),
      ),
  )
actions.verify = () => {
  user().verified = true
  go(null, 'Demo identity verified')
}
forms.profile = (f) => {
  Object.assign(user(), f)
  go('account')
}
actions.contact = (method) =>
  modal(
    'Verify new ' + method,
    form(
      'contact',
      input(
        'contact',
        'New ' + method,
        '',
        method === 'email' ? 'required type="email"' : 'required pattern="[6-9][0-9]{9}"',
      ),
      'Send code',
    ),
  )
forms.contact = (f) => (valid(f.contact) ? challengeFor(f, 'change') : 'Invalid contact.')
pages.preferences = () =>
  page(
    'Notification preferences',
    form(
      'preferences',
      Object.entries({
        push: 'Push',
        ...(user().email ? { mail: 'Verified email' } : {}),
        ...(config.sms ? { sms: 'Extra SMS' } : {}),
        ...(config.whatsapp ? { whatsapp: 'WhatsApp' } : {}),
      })
        .map(
          ([k, l]) => `<label><input type="checkbox" name="${k}" ${user()[k] ? 'checked' : ''}> ${l}</label>`,
        )
        .join('') + '<p>In-app alerts remain available.</p>',
      'Save preferences',
    ),
  )
forms.preferences = (f) => {
  for (const k of ['mail', 'push', 'sms', 'whatsapp']) user()[k] = !!f[k]
  go('account', 'Saved')
}
pages.alerts = () =>
  page(
    'Notifications',
    link('preferences', 'Manage preferences', 'plain') +
      s.events
        .filter((e) => {
          if (staff()) return true
          if (e.link.startsWith('ops')) return false
          if (e.link.startsWith('order/')) {
            const o = s.orders.find((x) => x.id == e.link.split('/')[1])
            return o && [o.buyer, o.seller].includes(s.actor)
          }
          return true
        })
        .map((e) =>
          link(
            e.link,
            esc(e.message) +
              '<small>' +
              date(e.time) +
              ' / ' +
              esc((e.channels || ['In-app']).join(', ')) +
              '</small>',
            'tile',
          ),
        )
        .join(''),
  )
pages.addresses = () =>
  page(
    'Saved addresses',
    user()
      .addresses.map((a, i) => panel(esc(a), btn('address:' + i, 'Edit')))
      .join('') + btn('address', 'Add address', 'primary'),
  )
actions.address = (i = 'new') => {
  const a = user().addresses[i] || ''
  modal(
    'Delivery or pickup address',
    form(
      'address:' + i,
      select(
        'locality',
        'Bengaluru neighbourhood',
        areaOptions,
        areaOptions.find((v) => v.endsWith(a.slice(-6))) || areaOptions[0],
      ) +
        input(
          'street',
          'Flat and street',
          addresses.includes(a)
            ? ''
            : a
                .replace(new RegExp(', ' + areas[a.slice(-6)] + ', Bengaluru [0-9]{6}$'), '')
                .replace(/, Bengaluru [0-9]{6}$/, ''),
          'placeholder="House number and road"',
        ) +
        input(
          'pin',
          'PIN code',
          a.slice(-6) || addresses[0].slice(-6),
          'required pattern="[1-9][0-9]{5}" inputmode="numeric" maxlength="6"',
        ) +
        '<small>Demo pickup and delivery cover the four listed Bengaluru PIN codes.</small>' +
        btn('locate', 'Use sample location', 'plain'),
      'Save address',
    ),
  )
}
document.addEventListener('change', (e) => {
  if (e.target.name === 'locality') dialog.querySelector('[name=pin]').value = e.target.value.slice(-6)
  if (e.target.name === 'pin' && validPin(e.target.value) && dialog.querySelector('[name=locality]'))
    dialog.querySelector('[name=locality]').value = areaOptions.find((v) => v.endsWith(e.target.value))
})
actions.locate = () => {
  dialog.querySelector('[name=locality]').value = areaOptions[0]
  dialog.querySelector('[name=street]').value = '42 Lake Road'
  dialog.querySelector('[name=pin]').value = '560038'
}
forms.address = (f, i) => {
  if (!validPin(f.pin)) return 'Choose a supported Bengaluru PIN from the neighbourhood list.'
  const a = [f.street.trim(), areas[f.pin], 'Bengaluru ' + f.pin].filter(Boolean).join(', ')
  user().addresses[i === 'new' ? user().addresses.length : +i] = a
  s.address = a
  if (user().draft) user().draft.origin = a
  go(null, 'Address saved')
}
pages.methods = () =>
  page(
    'Payout details',
    user()
      .methods.map((m) => row(esc(m), 'Verified'))
      .join('') +
      '<p>Only a masked reference is stored. Use sample details.</p>' +
      btn('method:UPI', 'Add UPI') +
      btn('method:Bank', 'Add bank'),
  )
actions.method = (t) =>
  modal(
    'Verify ' + t,
    form(
      'method:' + t,
      t === 'Bank'
        ? input('id', 'Sample account number', '', 'required pattern="[0-9]{9,18}"') +
            input('ifsc', 'IFSC', '', 'required pattern="[A-Z]{4}0[A-Z0-9]{6}"')
        : input('id', 'Sample UPI ID', 'demo@upi', 'required pattern="[^ @]+@[^ @]+"'),
      'Verify demo details',
    ),
  )
forms.method = (f, t) => {
  const method = t + ' •••• ' + f.id.slice(-2)
  user().methods.unshift(method)
  for (const o of s.orders.filter((o) => o.seller === s.actor && o.payout === 'Failed')) {
    o.method = method
    o.payout = s.suspended.includes(o.seller) ? 'Under review' : 'Requested'
    notify('Payout retry · ' + o.id, 'order/' + o.id)
  }
  go(null, 'Verified · failed payouts retried')
}
const info = {
  about: [
    'About ReVibe',
    'Buy and sell fashion, from pre-loved favourites to unworn boutique pieces. One account lets you do both.',
  ],
  policy: [
    'Shipping & returns',
    'We group purchases from the same seller and pickup address. You and the seller each pay half the shipping and applicable insurance. Open your order within 24 hours of courier delivery to report an issue. Your first five change-of-mind returns within 12 months of your first completed purchase include reverse shipping and no return fee. Original delivery and buyer fees stay charged.',
  ],
  terms: [
    'Terms',
    'Prototype terms for review. List each physical item separately. Only list authentic pieces you own and describe their condition accurately. Payments and fulfilment are simulated.',
  ],
  privacy: [
    'Privacy',
    'Use fictional data only. This demo stores sample profiles, listings, photos and activity in this browser. Reset demo clears local changes. No real documents or payment credentials are needed.',
  ],
}
for (const [k, [title, body]] of Object.entries(info))
  pages[k] = () => page(title, '<p>' + body + '</p>' + link('help', 'Get help', 'secondary'))
pages.faq = () =>
  page(
    'Frequently asked questions',
    [
      [
        'How do I sell?',
        'Choose Sell now, add up to six photos, set a price and pickup address, then publish.',
      ],
      ['How long is an offer reserved?', 'An accepted offer gives the buyer 24 hours to pay.'],
      [
        'When can I cancel?',
        'Cancel if the seller misses the packing deadline and has not marked it ready, or when an address change raises shipping before collection.',
      ],
      [
        'When am I paid?',
        'Payout is requested after acceptance or the 24-hour inspection period if there is no claim.',
      ],
    ]
      .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`)
      .join('') + link('policy', 'Shipping & returns', 'plain'),
  )
pages.help = () =>
  page(
    'Help & support',
    menu([
      ['faq', 'FAQ'],
      ['policy', 'Shipping & returns'],
      ['recovery', 'Recover account'],
    ]) +
      form('ticket', input('text', 'How can we help?'), 'Open case') +
      s.tickets
        .filter((t) => t.actor === s.actor)
        .map((t) => panel(esc(t.text), esc(t.answer || 'Awaiting support')))
        .join(''),
  )
forms.ticket = (f) => {
  s.tickets.push({ ...f, actor: s.actor })
  go(null, 'Case opened')
}
