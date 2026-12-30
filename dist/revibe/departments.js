import { $, esc, icon, link, route } from './ui.js'

// Each row provides the icon, group and available listing types in menu order.
const clothes =
  'Outerwear|Suits & blazers|Pants|Socks & underwear|Swimwear|Costumes & special outfits|Jeans|Tops & T-shirts|Sweaters & sweatshirts|Shorts|Sleepwear|Activewear|Other clothing'
const shoes = 'Sneakers|Boots|Loafers|Sandals|Heels|Flats|Sports shoes|Other shoes'
const accessories = 'Bags|Jewellery|Watches|Belts|Sunglasses|Hats|Scarves|Other accessories'
const kids =
  'Shoes|Sweaters & hoodies|Dresses|Pants, shorts & overalls|Accessories|Underwear & socks|Activewear|Clothing for twins|Formal wear & special occasion clothing|Baby clothing|Outerwear|Tops & T-shirts|Skirts|Bags & backpacks|Swimwear|Sleepwear & nightwear|Clothing bundles|Costumes|Other clothing'
export const departments = {
  Women: [
    [
      'shirt',
      'Clothing',
      'Dresses|Tops & T-shirts|Sweaters & sweatshirts|Coats & jackets|Jeans|Pants|Skirts|Shorts|Jumpsuits|Suits & blazers|Activewear|Swimwear|Sleepwear|Other clothing',
    ],
    ['footprints', 'Shoes', shoes],
    ['shopping-bag', 'Bags', 'Handbags|Totes|Shoulder bags|Backpacks|Clutches|Travel bags'],
    ['watch', 'Accessories', accessories],
    ['gem', 'Jewellery', 'Earrings|Necklaces|Rings|Bracelets'],
    ['sparkles', 'Beauty', 'Makeup|Skincare|Hair care|Fragrance'],
  ],
  Men: [
    ['shirt', 'Clothing', clothes],
    ['footprints', 'Shoes', shoes],
    ['watch', 'Accessories', accessories],
    ['spray-can', 'Grooming', 'Fragrance|Shaving|Hair care|Skin care'],
  ],
  Designer: [
    ['shopping-bag', 'Bags', 'Handbags|Shoulder bags|Totes|Clutches|Backpacks'],
    ['shirt', 'Clothing', 'Jackets|Dresses|Tops|Trousers'],
    ['footprints', 'Shoes', shoes],
    ['gem', 'Accessories', accessories],
  ],
  Kids: [
    ['shirt', 'Girls clothing', kids],
    ['shirt', 'Boys clothing', kids.replace('Dresses', 'Shirts').replace('Skirts', 'Shorts')],
    ['rocking-chair', 'Toys', 'Soft toys|Educational toys|Building sets|Puzzles|Outdoor toys'],
    ['baby', 'Strollers', 'Strollers|Stroller accessories|Carriers'],
    ['bed', 'Furniture & decor', 'Cots|Storage|Decor|Tables & chairs'],
    ['bath', 'Bathing & changing', 'Baths|Towels|Changing mats'],
    ['fence', 'Childproofing & safety equipment', 'Safety gates|Monitors|Safety locks'],
    ['heart-pulse', 'Health & pregnancy', 'Maternity wear|Health accessories'],
    ['milk', 'Nursing & feeding', 'High chairs|Bibs|Feeding accessories'],
    ['moon', 'Sleep & bedding', 'Sleeping bags|Blankets|Sheets'],
    ['backpack', 'School supplies', 'School bags|Pencil cases|Stationery'],
    ['shapes', "Other kids' items", 'Party supplies|Keepsakes'],
  ],
  Home: [
    [
      'blender',
      'Small kitchen appliances',
      'Coffee, tea & espresso making|Blenders, mixers & food processors|Fryers|Hotplates|Water & drink dispensers|Small kitchen appliance accessories|Kettles & water boilers|Toasters|Microwaves|Electric grills & griddles|Juicers|Speciality appliances|Small kitchen appliance parts',
    ],
    ['cooking-pot', 'Cookware & bakeware', 'Pots|Pans|Bakeware|Oven dishes'],
    ['utensils', 'Kitchen tools', 'Knives|Measuring tools|Kitchen utensils|Food storage'],
    ['cup-soda', 'Tableware', 'Plates|Bowls|Mugs|Glasses|Cutlery'],
    ['washing-machine', 'Household care', 'Cleaning|Laundry|Ironing|Vacuum cleaners'],
    ['bed', 'Textiles', 'Bedding|Rugs|Curtains|Cushions|Towels'],
    ['lamp', 'Home accessories', 'Lighting|Decor|Clocks|Mirrors|Vases'],
    ['briefcase', 'Office supplies', 'Stationery|Desk accessories|Office furniture'],
    ['party-popper', 'Celebrations & holidays', 'Party supplies|Seasonal decor|Gift wrap'],
    ['hammer', 'Tools & DIY', 'Hand tools|Power tools|Hardware'],
    ['shower-head', 'Outdoor & garden', 'Gardening|Outdoor furniture|Plant pots'],
    ['paw-print', 'Pet care', 'Pet beds|Toys|Collars|Bowls'],
  ],
  Electronics: [
    ['headphones', 'Audio', 'Headphones|Speakers|MP3 players|Turntables|Microphones'],
    ['smartphone', 'Phones & tablets', 'Phones|Tablets|Cases|Chargers'],
    ['camera', 'Cameras', 'Instant cameras|Digital cameras|Lenses'],
    ['laptop', 'Computers', 'Laptops|Monitors|Keyboards|Accessories'],
    ['gamepad-2', 'Gaming', 'Consoles|Controllers|Games'],
  ],
  'Books & Media': [
    ['book-open', 'Books', 'Fiction|Non-fiction|Art & photography|Comics|Cookbooks|Children’s books'],
    ['disc', 'Music', 'Records|CDs|Cassettes'],
    ['film', 'Films & TV', 'DVDs|Blu-ray|Box sets'],
  ],
  'Hobbies & collectibles': [
    ['camera', 'Photography', 'Instant cameras|Film cameras|Camera accessories'],
    ['palette', 'Arts & crafts', 'Drawing|Painting|Sewing|Knitting'],
    ['puzzle', 'Games & puzzles', 'Board games|Card games|Puzzles'],
    ['star', 'Collectibles', 'Trading cards|Figures|Memorabilia'],
    ['disc', 'Musical instruments', 'Guitars|Keyboards|Percussion'],
  ],
  Sports: [
    ['trophy', 'Racket sports', 'Tennis|Badminton|Squash|Table tennis'],
    ['dumbbell', 'Fitness', 'Activewear|Yoga|Weights|Exercise equipment'],
    ['bike', 'Cycling', 'Bikes|Helmets|Accessories'],
    ['tent', 'Outdoor sports', 'Camping|Hiking|Climbing'],
    ['volleyball', 'Team sports', 'Football|Cricket|Basketball'],
  ],
}
export const listingTypes = Object.fromEntries(
  Object.entries(departments).map(([dept, rows]) => [
    dept,
    [...new Set(rows.flatMap(([, , types]) => types.split('|')))],
  ]),
)
const aliases = {
  Outerwear: ['Coats & jackets', 'Jackets'],
  Jackets: ['Outerwear'],
  Blazers: ['Suits & blazers'],
  Denim: ['Jeans'],
  Tops: ['Tops & T-shirts'],
  Shirts: ['Tops & T-shirts'],
  Trousers: ['Pants'],
  Eyewear: ['Sunglasses'],
  'Shoulder bags': ['Handbags'],
}
export function inDepartment(p, dept, group, leaf) {
  const rows = departments[dept]
  if (!Array.isArray(rows)) return false
  const selected = rows.find((r) => r[1] === group)
  const shared =
    ['Women', 'Men'].includes(dept) && ['Bags', 'Footwear', 'Jewellery', 'Accessories'].includes(p.category)
  const designer = dept === 'Designer' && ['Gucci', 'Coach'].includes(p.brand)
  if (p.category !== dept && !shared && !designer) return false
  if (!group) return true
  if (!selected) return false
  const types = selected[2].split('|')
  const attributes = [p.category, p.kind, ...(aliases[p.kind] || [])]
  if (p.group && p.category === dept && p.group !== group) return false
  if (leaf) return types.includes(leaf) && attributes.includes(leaf)
  if (group === 'Clothing' && p.category === dept && !p.group)
    return !rows.slice(1).some((r) => r[2].split('|').includes(p.kind))
  return p.group === group || p.category === group || types.some((type) => attributes.includes(type))
}
const labels = Object.keys(departments)
const url = (...parts) => 'explore/' + parts.map(encodeURIComponent).join('/')
export function categoryNav() {
  return `<nav class="departments container" aria-label="Shop categories">${labels.map((d, i) => `<button type="button" data-dept="${i}" aria-expanded="false" aria-controls="category-panel" ${route()[1] === d ? 'class="viewing"' : ''}>${esc(d)}</button>`).join('')}</nav>
 <div id="category-panel" hidden></div><div class="catalog-shade" hidden></div>`
}
const active = () => $('.departments [aria-expanded="true"]')
function closeMenu(restore = false) {
  const current = active()
  if (!current) return
  current.setAttribute('aria-expanded', 'false')
  $('#category-panel').hidden = true
  $('.catalog-shade').hidden = true
  if (restore) current.focus()
}
function choose(index) {
  const dept = labels[active().dataset.dept]
  const [, group, types] = departments[dept][index]
  document
    .querySelectorAll('[data-group]')
    .forEach((el) => el.setAttribute('aria-expanded', String(+el.dataset.group === index)))
  const links = [
    link(url(dept, group), 'All'),
    ...types.split('|').map((t) => link(url(dept, group, t), esc(t))),
  ]
  const list = $('.category-links')
  list.innerHTML = links.join('')
  list.style.setProperty('--rows', Math.ceil(links.length / 2))
}
function show(button) {
  if (active() === button) return
  closeMenu()
  const dept = labels[button.dataset.dept]
  button.setAttribute('aria-expanded', 'true')
  const panel = $('#category-panel')
  panel.innerHTML = `<div class="container catalog-inner">
 <div class="category-groups">${link(url(dept), icon('grip', 21) + 'All')}${departments[dept].map(([glyph, title], i) => `<button type="button" data-group="${i}" aria-controls="category-links">${icon(glyph, 21)}<span>${esc(title)}</span>${icon('chevron-right', 16)}</button>`).join('')}</div>
 <div class="category-links" id="category-links"></div></div>`
  panel.hidden = false
  $('.catalog-shade').hidden = false
  panel.scrollTop = 0
  choose(0)
}
let hideTimer
document.addEventListener('pointerover', (event) => {
  if (event.pointerType !== 'mouse') return
  const target = event.target
  clearTimeout(hideTimer)
  const tab = target.closest('[data-dept]')
  if (tab) show(tab)
  const group = target.closest('[data-group]')
  if (group && group.getAttribute('aria-expanded') !== 'true') choose(+group.dataset.group)
  if (active() && !target.closest('.departments,#category-panel')) hideTimer = setTimeout(closeMenu, 160)
})
document.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-dept]')
  const group = event.target.closest('[data-group]')
  if (tab) {
    if (active() === tab && event.pointerType === 'touch') closeMenu()
    else show(tab)
  } else if (group) choose(+group.dataset.group)
  else closeMenu()
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu(true)
  const tab = event.target.closest('[data-dept]')
  if (tab && ['ArrowDown', 'Enter', ' '].includes(event.key)) {
    event.preventDefault()
    show(tab)
    $('.category-groups a').focus()
  }
  const group = event.target.closest('[data-group]')
  if (group && event.key === 'ArrowRight') {
    event.preventDefault()
    choose(+group.dataset.group)
    $('.category-links a').focus()
  }
  if (event.target.closest('.category-links') && event.key === 'ArrowLeft')
    $('.category-groups [aria-expanded=true]').focus()
})
document.addEventListener('focusin', (event) => {
  const group = event.target.closest('[data-group]')
  if (group) choose(+group.dataset.group)
  if (!event.target.closest('.departments,#category-panel')) closeMenu()
})
window.addEventListener('blur', () => closeMenu())
