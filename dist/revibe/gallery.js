import { btn, dialog, esc, icon, modal, photo } from './ui.js'

function views(p) {
  return p.photos.map((_, index) => ({ label: 'Photo ' + (index + 1), index, position: 50, crop: false }))
}
export function gallery(p, selected) {
  const all = views(p)
  const first = p.photos[selected] ? selected : 0
  const order = [first, ...all.map((_, i) => i).filter((i) => i !== first)]
  const shown = Math.min(5, all.length)
  return (
    '<section class="mosaic tiles-' +
    shown +
    '" aria-label="Product photos">' +
    order
      .slice(0, 5)
      .map((i, n) => {
        const view = all[i]
        const badge =
          n === 0
            ? '<span class="enlarge">' + icon('zoom-in', 19) + '</span>'
            : n === 4 && all.length > 5
              ? '<span class="more">+ ' + (all.length - 5) + '</span>'
              : ''
        return btn(
          'zoom:' + p.id + ':' + i,
          photo(p, view.index) + badge,
          'image-tile' + (view.crop ? ' crop crop-' + i : ''),
          'Open ' + view.label.toLowerCase() + ' of ' + p.title,
        )
      })
      .join('') +
    '</section>'
  )
}

export function openViewer(p, index) {
  const all = views(p)
  const arrow = icon('chevron-right', 23)
  modal(
    esc(p.title),
    '<div class="viewer"><button class="stage" type="button" aria-label="Zoom photo" aria-pressed="false"><img alt="' +
      esc(p.title) +
      '"></button><button type="button" class="previous" aria-label="Previous image">' +
      arrow +
      '</button><button type="button" class="next" aria-label="Next image">' +
      arrow +
      '</button><span class="counter" aria-live="polite"></span></div>',
  )
  const stage = dialog.querySelector('.stage')
  const image = stage.querySelector('img')
  let scale, x, y, start, dragged, manualZoom
  function paint() {
    const boundX = (stage.clientWidth * (scale - 1)) / 2
    const boundY = (stage.clientHeight * (scale - 1)) / 2
    x = Math.max(-boundX, Math.min(boundX, x))
    y = Math.max(-boundY, Math.min(boundY, y))
    image.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')'
    stage.setAttribute('aria-pressed', String(scale > 1))
  }
  function show(i) {
    index = (i + all.length) % all.length
    const view = all[index]
    image.src = p.photos[view.index]
    image.alt = p.title + ' - ' + view.label
    manualZoom = false
    scale = view.crop ? 2 : 1
    x = 0
    y = ((50 - view.position) * stage.clientHeight) / 100
    dialog.querySelector('.counter').textContent =
      (view.crop ? view.label + '  ·  ' : '') + (index + 1) + ' / ' + all.length
    paint()
  }
  dialog.querySelector('.previous').onclick = () => show(index - 1)
  dialog.querySelector('.next').onclick = () => show(index + 1)
  const controller = new AbortController()
  const options = { signal: controller.signal }
  dialog.addEventListener(
    'keydown',
    (e) => {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        show(index + (e.key === 'ArrowLeft' ? -1 : 1))
      }
    },
    options,
  )
  dialog.addEventListener(
    'click',
    (e) => {
      if (e.target === dialog) dialog.close()
    },
    options,
  )
  dialog.addEventListener('close', () => controller.abort(), { once: true })
  window.addEventListener('resize', paint, options)
  stage.onpointerdown = (e) => {
    if (!e.isPrimary) return
    stage.setPointerCapture(e.pointerId)
    start = { x: e.clientX, y: e.clientY, dx: x, dy: y }
    dragged = false
  }
  stage.onpointermove = (e) => {
    if (!start || !e.isPrimary) return
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y
    if (Math.hypot(dx, dy) > 6) dragged = true
    if (scale > 1) {
      x = start.dx + dx
      y = start.dy + dy
      paint()
    }
  }
  stage.onpointercancel = () => {
    start = null
  }
  stage.onpointerup = (e) => {
    if (!start || !e.isPrimary) return
    const dx = e.clientX - start.x
    if (!manualZoom && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - start.y)) {
      dragged = true
      show(index + (dx < 0 ? 1 : -1))
    }
    start = null
  }
  stage.onclick = (e) => {
    if (e.detail && dragged) return
    scale = scale === 1 ? 2 : 1
    manualZoom = scale > 1
    const rect = stage.getBoundingClientRect()
    x = scale > 1 && e.detail ? rect.left + rect.width / 2 - e.clientX : 0
    y = scale > 1 && e.detail ? rect.top + rect.height / 2 - e.clientY : 0
    paint()
  }
  show(index)
}
