// Série Aube (Discipline) : pêche, corail, or pâle.
import { type Art, f, G, RG, R, fond, soleil, crete, oiseau, personne, nuage, rayons, etoiles, lueur, herbe, ombre, plume, braises } from './outils'

const CIEL = ['#F38A8F', '#FFC39A', '#FFE8C6']

const a1: Art = (p) => {
  let pas = ''
  for (let k = 0; k < 8; k++) {
    const t = k / 7
    const x = 50 + 66 * t + (k % 2 ? 4.5 : -4.5) * (1 - t * 0.6)
    const y = 129 - 32 * t
    pas += `<g transform="translate(${f(x)} ${f(y)}) scale(${(1 - 0.68 * t).toFixed(2)}) rotate(65)"><ellipse cy="-2" rx="2.7" ry="4.4" fill="#C98258" opacity=".75"/><ellipse cy="5" rx="2" ry="2.3" fill="#C98258" opacity=".75"/></g>`
  }
  return `${fond(p, CIEL)}${soleil(p, 124, 82, 19)}<rect y="82" width="200" height="16" fill="#F0A08C"/><g fill="#FFF1D2" opacity=".85"><rect x="110" y="85" width="28" height="1.6" rx=".8"/><rect x="114" y="89" width="20" height="1.4" rx=".7"/><rect x="118" y="93" width="12" height="1.2" rx=".6"/></g><path d="M0 99Q55 89 112 95T200 91V135H0Z" fill="#F5CB9E"/><path d="M0 114Q70 102 132 111T200 108V135H0Z" fill="#EDB687"/><path d="M0 99Q55 89 112 95T200 91" fill="none" stroke="#FFE3BE" stroke-width="1.2"/>${pas}${oiseau(150, 50, 3, '#8E4F57')}${oiseau(166, 41, 2, '#8E4F57')}`
}

const a2: Art = (p) =>
  `<rect width="200" height="135" fill="#F2C7A8"/><defs><clipPath id="${p}w"><rect x="42" y="12" width="116" height="80"/></clipPath></defs><g clip-path="url(#${p}w)">${fond(p, CIEL)}${soleil(p, 128, 74, 13)}${crete(21, 72, 5, '#F2B38C')}${crete(22, 82, 4, '#E39A78')}</g>` +
  `<path d="M42 12h116v80H42Z M100 12v80M42 52h116" fill="none" stroke="#FFF4E8" stroke-width="4"/><rect x="30" y="92" width="140" height="9" rx="2" fill="#D18A62"/><rect x="30" y="101" width="140" height="34" fill="#E8B593"/>` +
  `${ombre(100, 93, 22, 0.2)}<g stroke="#B83035" stroke-width="3" stroke-linecap="round"><path d="M88 92l-4 5M112 92l4 5"/></g><circle cx="87" cy="62" r="7" fill="#D6403F"/><circle cx="113" cy="62" r="7" fill="#D6403F"/><path d="M93 58q7 -8 14 0" stroke="#B83035" stroke-width="2.5" fill="none"/><circle cx="100" cy="77" r="17" fill="#E5484D"/><circle cx="100" cy="77" r="13" fill="#FFF8EE"/>` +
  `<g stroke="#2A2230" stroke-linecap="round"><path d="M100 77V68" stroke-width="2"/><path d="M100 77l6 4" stroke-width="1.6"/></g><g fill="#C8B9AE"><circle cx="100" cy="66" r=".9"/><circle cx="111" cy="77" r=".9"/><circle cx="100" cy="88" r=".9"/><circle cx="89" cy="77" r=".9"/></g><path d="M86 70q2 -6 8 -8" stroke="#fff" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>`

const a3: Art = (p) => {
  const r = R(3)
  let bokeh = ''
  for (let i = 0; i < 9; i++) bokeh += `<circle cx="${f(r() * 200)}" cy="${f(r() * 70)}" r="${f(6 + r() * 12)}" fill="#FFE3B8" opacity="${(0.15 + r() * 0.25).toFixed(2)}"/>`
  return `${fond(p, ['#E9A07C', '#F6C99F'])}${bokeh}<rect y="92" width="200" height="43" fill="#9B6142"/><rect y="92" width="200" height="4" fill="#B57552"/>${ombre(102, 116, 36, 0.3)}<ellipse cx="100" cy="114" rx="40" ry="7" fill="#F3EDE6"/><ellipse cx="100" cy="112" rx="30" ry="4" fill="#E2D8CE"/>` +
    `<path d="M74 72h52l-5 38q-1 5 -6 5h-30q-5 0 -6 -5Z" fill="#F7F2EC"/><path d="M121 80q16 0 14 14t-17 10" stroke="#F7F2EC" stroke-width="5" fill="none"/><ellipse cx="100" cy="72" rx="26" ry="4.5" fill="#5A3324"/><ellipse cx="100" cy="72" rx="20" ry="2.6" fill="#7A4A33"/><path d="M110 76l-3 32" stroke="#E2D8CE" stroke-width="3"/>` +
    `<g fill="none" stroke="#FFF7EC" stroke-width="2.2" stroke-linecap="round" opacity=".85"><path d="M92 64c-6 -8 6 -12 0 -20"/><path d="M106 63c6 -9 -6 -13 2 -22"/></g><path d="M100 18l2.6 5.4 5.9.9-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.9Z" fill="#FFF7EC" opacity=".9"/>`
}

const a4: Art = (p) =>
  `<rect width="200" height="135" fill="#EFD9C4"/><defs><clipPath id="${p}w"><rect x="55" y="16" width="90" height="96"/></clipPath></defs><g clip-path="url(#${p}w)">${fond(p, ['#FFB38F', '#FFE2B6'])}${soleil(p, 112, 70, 12)}${crete(41, 74, 6, '#F0BE7A')}${crete(42, 88, 6, '#E2A65E')}${crete(43, 100, 5, '#C9874A')}${oiseau(80, 40, 2.5, '#9A5B4E')}</g>` +
  `<rect x="52" y="13" width="96" height="102" fill="none" stroke="#FFF7EE" stroke-width="6"/><path d="M52 16L30 8V124L52 112Z" fill="#5C86B8"/><path d="M148 16L170 8V124L148 112Z" fill="#4B75A6"/><g stroke="#3E668F" stroke-width="1.4">${[30, 50, 70, 90, 108].map((y) => `<path d="M33 ${y + 6}L50 ${y + 10}"/><path d="M167 ${y + 6}L150 ${y + 10}"/>`).join('')}</g>` +
  `<path d="M58 16C66 40 50 66 62 92C66 102 60 110 56 115L52 115V16Z" fill="#FFFFFF" opacity=".75"/><rect x="40" y="115" width="120" height="8" rx="2" fill="#D9B596"/><circle cx="140" cy="111" r="5" fill="#E86B6B"/><path d="M140 106v-6" stroke="#5E9A5B" stroke-width="1.4"/>`

const a5: Art = (p) =>
  `${fond(p, ['#F7B48E', '#FFE0B8'])}${lueur(p, 40, 30, 50, '#FFF1C8', 0.8)}${[20, 70, 150, 175].map((x, i) => `<circle cx="${x}" cy="${20 + i * 22}" r="${10 + i * 3}" fill="#FFE8C4" opacity=".3"/>`).join('')}` +
  `<defs>${G(p + 'fe', [[0, '#7DBB6A'], [1, '#3F8148']], 0, 0, 1, 1)}${RG(p + 'go', [[0, '#FFFFFF', 0.95], [0.55, '#DFF3FF', 0.5], [1, '#9FD3E8', 0.35]])}</defs>` +
  `<path d="M-10 128C40 120 120 60 210 40C150 90 80 130 -10 140Z" fill="url(#${p}fe)"/><path d="M0 132C60 112 130 70 205 44" stroke="#A9D98F" stroke-width="1.6" fill="none"/>${[40, 80, 120, 160].map((x) => `<path d="M${x} ${f(128 - x * 0.48)}l${-8} 14" stroke="#A9D98F" stroke-width="1" opacity=".7"/>`).join('')}` +
  `<ellipse cx="108" cy="94" rx="15" ry="3" fill="#2D5C33" opacity=".35"/><circle cx="108" cy="80" r="15" fill="url(#${p}go)"/><circle cx="108" cy="80" r="15" fill="none" stroke="#fff" stroke-opacity=".6"/><ellipse cx="102" cy="74" rx="4" ry="2.6" fill="#fff" opacity=".9"/><circle cx="112" cy="86" r="3.2" fill="#FFE5A0"/>`

const a6: Art = (p) =>
  `${fond(p, CIEL)}${soleil(p, 100, 66, 34, '#FFE9B8', '#FFC48A')}${crete(61, 108, 3, '#E69A7A')}` +
  `<g fill="#4A2238"><rect x="0" y="100" width="200" height="5"/><rect x="0" y="112" width="200" height="4"/>${[18, 62, 138, 182].map((x) => `<rect x="${x}" y="92" width="6" height="43"/>`).join('')}` +
  `<path d="M84 99l-2 -10h4l2 10ZM98 99l1 -10h4l-1 10Z"/><ellipse cx="96" cy="82" rx="16" ry="11"/><path d="M110 80C122 60 132 66 128 82C134 70 140 78 132 88C126 92 116 90 110 86Z"/><path d="M84 78C80 66 84 56 92 54C96 52 98 56 96 62C94 68 92 72 90 78Z"/><path d="M90 52l-3 -6 4 2 1 -5 3 5 3 -3 -1 7Z" fill="#C93A3A"/><path d="M86 56l-7 2 7 3Z"/><path d="M90 60q-2 5 1 8" stroke="#C93A3A" stroke-width="3" fill="none"/></g>`

const a7: Art = (p) =>
  `${fond(p, ['#F59A8A', '#FFCB9E', '#FFEFD0'])}${soleil(p, 150, 88, 18)}${crete(71, 92, 6, '#F0B08A')}<path d="M0 108C60 96 110 92 200 100V135H0Z" fill="#C97F67"/><path d="M0 108C60 96 110 92 200 100" stroke="#F2B595" stroke-width="1.2" fill="none"/>` +
  `<path d="M98 100L20 118" stroke="#8E4F57" stroke-width="3" opacity=".25" stroke-linecap="round"/>${personne(100, 99, 1.35, '#5A2440', 'court')}${oiseau(40, 40, 2.4, '#9A5B6E')}${oiseau(56, 32, 1.8, '#9A5B6E')}`

const a8: Art = (p) =>
  `<rect width="200" height="135" fill="#B9845D"/>${[0, 1, 2, 3, 4].map((i) => `<rect y="${i * 27}" width="200" height="1" fill="#A3714D"/>`).join('')}<path d="M0 0L200 0L200 40L0 110Z" fill="#FFE6B8" opacity=".25"/>` +
  `${ombre(100, 122, 70, 0.25)}<path d="M30 22L98 28V120L30 114Z" fill="#FFFDF6"/><path d="M170 22L102 28V120L170 114Z" fill="#FBF7EC"/><path d="M98 28h4V120h-4Z" fill="#E4DCCB"/>` +
  `<g stroke="#C9D6EA" stroke-width=".8">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M38 ${40 + i * 9}L92 ${44 + i * 9}"/><path d="M108 ${44 + i * 9}L162 ${40 + i * 9}"/>`).join('')}</g>` +
  `${[0, 1, 2].map((i) => `<rect x="40" y="${42 + i * 18}" width="8" height="8" rx="1.5" fill="none" stroke="#3B4566" stroke-width="1.3"/><path d="M41.5 ${46 + i * 18}l2.5 3 5 -7" stroke="#2F9E62" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M54 ${46 + i * 18}h${28 - i * 5}" stroke="#3B4566" stroke-width="1.6" stroke-linecap="round"/>`).join('')}` +
  `<path d="M120 100L176 52l6 4 -54 50Z" fill="#2F6BFF"/><path d="M120 100l-6 8 8 -2Z" fill="#E9D3A8"/><path d="M176 52l6 4" stroke="#1D4ED8" stroke-width="3"/><circle cx="150" cy="104" r="9" fill="none" stroke="#8C5A3A" stroke-width="2" opacity=".35"/>`

const a9: Art = (p) => {
  let rayures = ''
  const cols = ['#E5484D', '#FFF4E8', '#F59E0B', '#FFF4E8', '#2F6BFF', '#FFF4E8']
  for (let i = 0; i < 6; i++) rayures += `<rect x="${72 + i * 9.4}" y="14" width="9.4" height="70" fill="${cols[i]}"/>`
  return `${fond(p, ['#F7A99A', '#FFD2A8', '#FFF0D6'])}${soleil(p, 40, 96, 12)}${crete(91, 98, 5, '#E7A88A')}` +
    `<defs><clipPath id="${p}b"><path d="M100 14C126 14 138 34 132 54C128 66 112 76 108 84H92C88 76 72 66 68 54C62 34 74 14 100 14Z"/></clipPath></defs><g clip-path="url(#${p}b)">${rayures}<path d="M100 14C116 22 120 60 108 84H120V14Z" fill="#000" opacity=".12"/></g>` +
    `<path d="M93 84L95 96M107 84L105 96" stroke="#6B4A3A" stroke-width=".8"/><rect x="93" y="96" width="14" height="10" rx="2" fill="#8A5A3C"/>` +
    `<path d="M0 108C40 100 70 112 110 104C150 96 170 108 200 104V135H0Z" fill="#FFF3E6" opacity=".75"/><path d="M0 120C50 112 90 124 140 116C170 112 190 118 200 116V135H0Z" fill="#FFFFFF" opacity=".8"/>`
}

const a10: Art = (p) => {
  const hir = (x: number, y: number, s: number, a: number) => `<path d="M0 0C-6 -3 -12 -2 -18 -6C-12 0 -8 1 -4 2C-10 4 -16 10 -20 12C-12 10 -6 6 0 3C3 4 6 3 8 1C6 -1 3 -1 0 0Z" fill="#3A2348" transform="translate(${x} ${y}) scale(${s}) rotate(${a})"/>`
  return `${fond(p, ['#F6A48C', '#FFD7A8', '#FFF1D4'])}${soleil(p, 160, 70, 11)}<rect y="88" width="200" height="47" fill="#E9B65A"/>${herbe(101, 135, 140, '#C9922F', 26)}${herbe(102, 100, 90, '#F2CE7A', 12)}${hir(70, 46, 1.4, -10)}${hir(110, 32, 1.1, -6)}${hir(140, 58, 0.9, -14)}`
}

const a11: Art = (p) =>
  `${fond(p, ['#F28C8C', '#FFB98E', '#FFE3B5'])}${soleil(p, 100, 74, 40, '#FFF0C4', '#FFC890')}<rect y="98" width="200" height="37" fill="#E78F7E"/><g fill="#FFE3BE" opacity=".6"><rect x="70" y="104" width="60" height="1.5"/><rect x="80" y="110" width="40" height="1.3"/></g>` +
  `<path d="M60 135L74 100L96 94L124 98L140 135Z" fill="#5A2E42"/><path d="M74 100L96 94L124 98" stroke="#A35B6C" stroke-width="1.5" fill="none"/>${personne(100, 95, 1.55, '#3B1830', 'yoga')}`

const a12: Art = (p) => {
  const tourne = (x: number, y: number, s: number) => {
    let o = `<path d="M${x} ${y + 4 * s}V${y + 40 * s}" stroke="#4F7A35" stroke-width="${f(2 * s)}"/><path d="M${x} ${y + 24 * s}q${f(8 * s)} -4 ${f(12 * s)} 2q-6 4 ${f(-12 * s)} -2Z" fill="#5E8F3F"/>`
    for (let i = 0; i < 14; i++) o += `<ellipse cx="${f(x + Math.cos((i * Math.PI) / 7) * 7 * s)}" cy="${f(y + Math.sin((i * Math.PI) / 7) * 7 * s)}" rx="${f(4.5 * s)}" ry="${f(1.8 * s)}" fill="#F7B825" transform="rotate(${f((i * 180) / 7)} ${f(x + Math.cos((i * Math.PI) / 7) * 7 * s)} ${f(y + Math.sin((i * Math.PI) / 7) * 7 * s)})"/>`
    return o + `<circle cx="${x}" cy="${y}" r="${f(5 * s)}" fill="#6B3D1F"/>`
  }
  return `${fond(p, ['#F6A28A', '#FFD4A6', '#FFF0D4'])}${soleil(p, 170, 60, 13)}${crete(121, 88, 4, '#B9C46C')}<rect y="96" width="200" height="39" fill="#6E9A45"/>${tourne(150, 70, 0.8)}${tourne(118, 80, 0.95)}${tourne(80, 74, 1.15)}${tourne(40, 86, 1.35)}${tourne(176, 92, 1)}`
}

const a13: Art = (p) => {
  let arches = ''
  for (let i = 0; i < 6; i++) arches += `<path d="M${10 + i * 32} 135V96Q${26 + i * 32} 80 ${42 + i * 32} 96V135Z" fill="#F7BFA6"/>`
  return `${fond(p, ['#E9789A', '#F9A98F', '#FFDDB5'])}${soleil(p, 40, 58, 14, '#FFF0D0', '#FFD2A6')}${crete(131, 92, 7, '#D9839A')}<rect y="72" width="200" height="8" fill="#7A3A55"/><rect y="80" width="200" height="55" fill="#7A3A55"/>${arches}` +
    `<g fill="#3C1830"><rect x="96" y="54" width="44" height="18" rx="2"/><rect x="128" y="44" width="10" height="12"/><rect x="100" y="48" width="16" height="10"/><rect x="142" y="56" width="26" height="16" rx="2"/><rect x="170" y="56" width="26" height="16" rx="2"/>${[102, 116, 130, 148, 162, 176, 190].map((x) => `<circle cx="${x}" cy="72" r="3.4"/>`).join('')}<path d="M96 66L88 72H96Z"/></g>` +
    `<g fill="#FFE6B8" opacity=".85">${[0, 1, 2, 3].map((i) => `<circle cx="${f(104 - i * 12)}" cy="${f(40 - i * 7)}" r="${f(6 + i * 3)}"/>`).join('')}</g><g fill="#FFD98A"><rect x="146" y="60" width="5" height="4"/><rect x="155" y="60" width="5" height="4"/><rect x="174" y="60" width="5" height="4"/><rect x="183" y="60" width="5" height="4"/></g>`
}

const a14: Art = (p) => {
  const nuages = (y: number, col: string, hl: string, seed: number) => {
    const r = R(seed)
    let d = `M0 ${y}`
    let x = 0
    while (x < 200) {
      const w = 16 + r() * 24
      const h = 5 + r() * 9
      d += `q${f(w / 2)} ${f(-h * 2)} ${f(w)} 0`
      x += w
    }
    return `<path d="${d}L${f(x)} 280L0 280Z" fill="${col}" stroke="${hl}" stroke-width="1.4"/>`
  }
  return `<defs>${G(p + 's', [[0, '#24154A'], [0.32, '#7E2B6B'], [0.55, '#EE7449'], [0.7, '#FFC15C'], [1, '#FFE6A0']])}</defs><rect width="200" height="280" fill="url(#${p}s)"/>${etoiles(14, 26, 200, 70)}${rayons(100, 186, 18, 175, 5, '#FFE9A8', 0.16, true)}${lueur(p, 100, 186, 100, '#FFE7A0', 0.9)}<circle cx="100" cy="186" r="38" fill="#FFF5CC"/>` +
    `${nuages(190, '#FFD9A0', '#FFF0CC', 141)}${nuages(208, '#F6A86C', '#FFCB94', 142)}${nuages(232, '#DD7A5E', '#F49A78', 143)}<path d="M28 280L92 204L100 210L110 198L178 280Z" fill="#3A1D3D"/><path d="M110 198L178 280L122 280L105 236Z" fill="#2A1230"/><path d="M28 280L92 204L100 210L110 198" fill="none" stroke="#C0607A" stroke-width="1.6" stroke-linejoin="round"/>${personne(110, 198.5, 1, '#1A0D22', 'bras')}${oiseau(46, 120, 3, '#5A2440')}${oiseau(60, 108, 2, '#5A2440')}`
}

const a15: Art = (p) => {
  let ga = ''
  let dr = ''
  ;[[-80, 70, 9], [-64, 84, 10], [-48, 92, 10], [-32, 86, 9], [-16, 70, 8]].forEach(([a, L, w]) => {
    ga += plume(`url(#${p}f)`, a, L, w, 92, 140)
    dr += plume(`url(#${p}f)`, -a, L, w, 108, 140)
  })
  return `<defs>${G(p + 's', [[0, '#3B1F5C'], [0.45, '#C2457A'], [0.8, '#FFB35C'], [1, '#FFE3A0']])}${G(p + 'f', [[0, '#FFFFFF'], [0.4, '#FFE07A'], [1, '#FF9A3A']])}${G(p + 'c', [[0, '#FFF4C0'], [1, '#FFB347']])}</defs><rect width="200" height="280" fill="url(#${p}s)"/>${etoiles(15, 22, 200, 90)}` +
    `${rayons(100, 150, 28, 200, 4, '#FFF1C0', 0.18, true)}${lueur(p, 100, 150, 120, '#FFD27A', 0.85)}${nuage(30, 250, 16, '#FFE0B0', 0.7)}${nuage(170, 258, 20, '#FFE0B0', 0.7)}` +
    `<g class="ce-pl1"><path d="M96 176C88 204 84 236 92 262C96 238 98 210 100 184Z" fill="url(#${p}f)"/><path d="M104 176C112 204 116 236 108 262C104 238 102 210 100 184Z" fill="url(#${p}f)"/><g class="ce-aile g" style="transform-origin:92px 140px">${ga}</g><g class="ce-aile d" style="transform-origin:108px 140px">${dr}</g>` +
    `<path d="M100 114C112 128 111 162 100 182C89 162 88 128 100 114Z" fill="url(#${p}c)"/><circle cx="100" cy="108" r="8" fill="#FFF2B8"/><path d="M100 111l-3 6h6Z" fill="#C46A1C"/><circle cx="97" cy="106" r="1.2" fill="#5A2A10"/><circle cx="103" cy="106" r="1.2" fill="#5A2A10"/><path d="M96 100l-3 -9 5 5 2 -8 2 8 5 -5 -3 9Z" fill="#FFE07A"/></g>${braises(15, 14, 40, 200, 120, 70, ['#FFF1C0', '#FFD27A'])}`
}

export const AUBE: Record<number, Art> = { 1: a1, 2: a2, 3: a3, 4: a4, 5: a5, 6: a6, 7: a7, 8: a8, 9: a9, 10: a10, 11: a11, 12: a12, 13: a13, 14: a14, 15: a15 }
