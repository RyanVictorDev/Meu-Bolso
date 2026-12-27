import { useEffect } from 'react'
import type { RefObject } from 'react'

type GlassOptions = { radius: number; bezel: number; depth: number; dispersion: number; blur: number }

const NS = 'http://www.w3.org/2000/svg'
let sequence = 0
let host: SVGSVGElement | null = null

/** Só o Chromium desenha url() em backdrop-filter; o Safari diz que suporta, mas não desenha. */
function supported() {
  const brands = (navigator as Navigator & { userAgentData?: { brands: Array<{ brand: string }> } }).userAgentData?.brands
  return Boolean(brands?.some((b) => b.brand === 'Chromium')) && !matchMedia('(prefers-reduced-transparency: reduce)').matches
}

function filterHost() {
  if (!host) {
    host = document.createElementNS(NS, 'svg')
    host.setAttribute('aria-hidden', 'true')
    host.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none'
    document.body.append(host)
  }
  return host
}

/** R = desvio em x, G = em y, 128 = parado. Só a faixa da borda entorta. */
function displacementMap(width: number, height: number, radius: number, bezel: number) {
  const scale = Math.min(1, 320 / Math.max(width, height))
  const w = Math.max(1, Math.round(width * scale))
  const h = Math.max(1, Math.round(height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const image = ctx.createImageData(w, h)
  const r = Math.min(radius, width / 2, height / 2)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = (x + 0.5) / scale - width / 2
      const py = (y + 0.5) / scale - height / 2
      const qx = Math.abs(px) - (width / 2 - r)
      const qy = Math.abs(py) - (height / 2 - r)
      const ox = Math.max(qx, 0)
      const oy = Math.max(qy, 0)
      const corner = Math.hypot(ox, oy)
      const inside = -(corner + Math.min(Math.max(qx, qy), 0) - r)
      let nx = 0
      let ny = 0
      if (corner > 0) {
        nx = (ox / corner) * Math.sign(px)
        ny = (oy / corner) * Math.sign(py)
      } else if (qx > qy) nx = Math.sign(px)
      else ny = Math.sign(py)
      const t = Math.min(1, Math.max(0, 1 - inside / bezel))
      const s = t * t * (3 - 2 * t)
      const i = (y * w + x) * 4
      image.data[i] = 128 - nx * s * 127
      image.data[i + 1] = 128 - ny * s * 127
      image.data[i + 2] = 128
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

function filterMarkup(map: string, w: number, h: number, { depth, dispersion, blur }: GlassOptions) {
  const channel = (scale: number, row: number, name: string) => {
    const matrix = [0, 1, 2].map((r) => (r === row ? [0, 1, 2].map((c) => (c === row ? 1 : 0)).join(' ') + ' 0 0' : '0 0 0 0 0')).join(' ')
    return `<feDisplacementMap in="SourceGraphic" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="d${name}"/><feColorMatrix in="d${name}" type="matrix" values="${matrix} 0 0 0 1 0" result="${name}"/>`
  }
  return `<feImage href="${map}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>${channel(depth, 0, 'r')}${channel(depth - dispersion, 1, 'g')}${channel(depth - 2 * dispersion, 2, 'b')}<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen" result="rgb"/><feGaussianBlur in="rgb" stdDeviation="${blur}"/>`
}

/** Refração de verdade na borda. Onde não dá, fica o vidro fosco do CSS (.liquid). */
export function useLiquidGlass(ref: RefObject<HTMLElement | null>, options: GlassOptions, enabled = true) {
  const { radius, bezel, depth, dispersion, blur } = options
  useEffect(() => {
    const element = ref.current
    if (!enabled || !element || !supported()) return
    const id = `liquid-${++sequence}`
    const filter = document.createElementNS(NS, 'filter')
    filter.id = id
    filterHost().append(filter)
    const render = () => {
      const w = Math.round(element.offsetWidth)
      const h = Math.round(element.offsetHeight)
      const map = w && h ? displacementMap(w, h, radius, bezel) : null
      if (!map) return
      const attrs = { x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }
      for (const [key, value] of Object.entries(attrs)) filter.setAttribute(key, String(value))
      filter.innerHTML = filterMarkup(map, w, h, { radius, bezel, depth, dispersion, blur })
      element.style.setProperty('backdrop-filter', `url(#${id}) saturate(1.5)`)
      element.dataset.liquid = 'on'
    }
    const observer = new ResizeObserver(render)
    observer.observe(element)
    return () => {
      observer.disconnect()
      filter.remove()
      element.style.removeProperty('backdrop-filter')
      delete element.dataset.liquid
    }
  }, [ref, enabled, radius, bezel, depth, dispersion, blur])
}
