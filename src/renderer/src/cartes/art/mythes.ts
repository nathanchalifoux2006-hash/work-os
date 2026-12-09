// Série Mythes (Légende) et Édition dorée (Couronnes).
import { type Art, f, G, RG, R, fond, crete, etoiles, lueur, pleineLune, nuage, sapins, scint, rayons, braises, plume, ombre, herbe, soleil } from './outils'

const MYST = ['#1A1238', '#3A2366', '#6A3E8E']

const a106: Art = (p) =>
  `${fond(p, ['#14202A', '#24384A'])}${sapins(1061, 80, 12, 40, 70, '#0E1A22')}<rect y="100" width="200" height="35" fill="#1E2E28"/>${herbe(1062, 104, 50, '#2E4A3A', 10)}${ombre(100, 118, 40, 0.4)}` +
  `<path d="M70 118L66 46C66 36 80 30 100 30C120 30 134 36 134 46L130 118Z" fill="#6E7480"/><path d="M100 30C120 30 134 36 134 46L130 118H116L118 46C118 38 110 32 100 30Z" fill="#5A606C"/><path d="M70 60C74 50 80 48 86 52M124 100C128 94 130 90 132 84" stroke="#4E8A4A" stroke-width="5" fill="none" stroke-linecap="round"/>` +
  `${lueur(p, 100, 74, 34, '#5CF0E8', 0.45)}<path d="M100 50V100M100 60L114 70M100 74L86 84M100 86L114 96" stroke="#7FFFF0" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M100 50V100M100 60L114 70M100 74L86 84M100 86L114 96" stroke="#FFFFFF" stroke-width="1" stroke-linecap="round" fill="none"/>`

const a107: Art = (p) =>
  `${fond(p, MYST)}${etoiles(107, 30, 200, 135)}${rayons(100, 68, 14, 70, 4, '#FFE7A8', 0.14)}${lueur(p, 100, 68, 50, '#FFD98A', 0.55)}<g transform="rotate(-30 100 68)"><defs>${G(p + 'or', [[0, '#FFF0B0'], [0.5, '#E3A82B'], [1, '#9C6A12']], 0, 0, 1, 1)}</defs>` +
  `<circle cx="66" cy="68" r="16" fill="none" stroke="url(#${p}or)" stroke-width="6"/><circle cx="66" cy="68" r="6" fill="none" stroke="url(#${p}or)" stroke-width="3"/>${[0, 1, 2, 3].map((i) => `<circle cx="${f(66 + Math.cos(i * 1.57) * 16)}" cy="${f(68 + Math.sin(i * 1.57) * 16)}" r="3.4" fill="url(#${p}or)"/>`).join('')}<rect x="82" y="65" width="62" height="6" rx="2" fill="url(#${p}or)"/><path d="M126 71v12h6v-6h6v8h6V71Z" fill="url(#${p}or)"/></g>${scint(107, 8, 40, 20, 120, 90)}`

const a108: Art = (p) =>
  `${fond(p, ['#1E2238', '#3A3456'])}<rect y="108" width="200" height="27" fill="#5A3E2E"/><rect y="108" width="200" height="3" fill="#7A5A40"/>${ombre(100, 112, 34, 0.4)}${lueur(p, 100, 74, 44, '#B8FFE8', 0.5)}` +
  `<path d="M74 40H126V48C134 54 136 64 136 74V100C136 106 130 110 124 110H76C70 110 64 106 64 100V74C64 64 66 54 74 48Z" fill="#CFE8F0" opacity=".25"/><path d="M74 40H126V48C134 54 136 64 136 74V100C136 106 130 110 124 110H76C70 110 64 106 64 100V74C64 64 66 54 74 48Z" fill="none" stroke="#E6F8FF" stroke-width="2" opacity=".8"/><rect x="72" y="32" width="56" height="9" rx="2" fill="#8A6A4E"/>` +
  `<path d="M72 60C70 72 70 86 72 98" stroke="#FFFFFF" stroke-width="3" opacity=".5" fill="none" stroke-linecap="round"/><g transform="translate(100 76)"><ellipse cx="-8" cy="-4" rx="9" ry="5" fill="#E6FFF6" opacity=".8" transform="rotate(-30 -8 -4)"/><ellipse cx="8" cy="-4" rx="9" ry="5" fill="#E6FFF6" opacity=".8" transform="rotate(30 8 -4)"/>${lueur(p, 100, 76, 10, '#FFFFFF', 1).replace(/cx="100" cy="76"/, 'cx="0" cy="0"')}<circle r="3" fill="#FFFFFF"/></g>`

const a109: Art = (p) => {
  const r = R(109)
  let lant = ''
  for (let i = 0; i < 14; i++) {
    const x = 10 + r() * 180
    const y = 10 + r() * 80
    const s = 0.5 + (y / 90) * 0.9
    lant += lueur(p, x, y, 10 * s, '#FFB35C', 0.6) + `<path d="M${f(x - 4 * s)} ${f(y - 5 * s)}h${f(8 * s)}l${f(1.5 * s)} ${f(10 * s)}h${f(-11 * s)}Z" fill="#FFCF7A"/><rect x="${f(x - 3 * s)}" y="${f(y + 3 * s)}" width="${f(6 * s)}" height="${f(2 * s)}" fill="#FFF3C4"/>`
  }
  return `${fond(p, ['#0E1236', '#2A2462', '#4A3A7A'])}${etoiles(109, 40, 200, 80)}${crete(1091, 96, 5, '#1A1840')}<rect y="100" width="200" height="35" fill="#1E2250"/>${lant}<g opacity=".35" transform="translate(0 205) scale(1 -1)"><rect y="100" width="200" height="5" fill="#FFB35C"/></g>${[30, 90, 150].map((x) => `<rect x="${x}" y="${110 + (x % 3) * 5}" width="14" height="1.4" fill="#FFCF7A" opacity=".6"/>`).join('')}`
}

const a110: Art = (p) =>
  `${fond(p, MYST)}${etoiles(110, 30, 200, 135)}${lueur(p, 100, 68, 56, '#FFD98A', 0.4)}<defs>${G(p + 'v', [[0, '#E6F4FF', 0.35], [1, '#BFD8FF', 0.15]], 0, 0, 1, 0)}</defs>` +
  `<rect x="64" y="12" width="72" height="8" rx="3" fill="#8A5A2C"/><rect x="64" y="116" width="72" height="8" rx="3" fill="#8A5A2C"/><path d="M70 20V116M130 20V116" stroke="#6B4420" stroke-width="4"/>` +
  `<path d="M78 20H122C122 44 104 56 100 68C104 80 122 92 122 116H78C78 92 96 80 100 68C96 56 78 44 78 20Z" fill="url(#${p}v)" stroke="#E6F4FF" stroke-width="1.4" opacity=".9"/><path d="M86 34H114C110 44 102 50 100 58C98 50 90 44 86 34Z" fill="#F2C24A"/><path d="M80 116C84 100 96 96 100 92C104 96 116 100 120 116Z" fill="#F2C24A"/><path d="M100 58V92" stroke="#FFE08A" stroke-width="1.4" stroke-dasharray="2 2"/>${scint(110, 10, 60, 20, 80, 96, '#FFF2C0')}`

const a111: Art = (p) =>
  `${fond(p, ['#F29AB0', '#F9C2A8', '#FFE6C6'])}${soleil(p, 160, 40, 12)}${nuage(30, 70, 14, '#FFFFFF', 0.75)}<g>${nuage(100, 110, 34, '#FFF6F0')}${nuage(60, 118, 22, '#FFECE6')}${nuage(150, 116, 24, '#FFECE6')}</g>` +
  `<g fill="#8A6AA8"><rect x="70" y="60" width="60" height="34"/><rect x="62" y="46" width="14" height="48"/><rect x="124" y="46" width="14" height="48"/><rect x="92" y="34" width="16" height="30"/>${[62, 124].map((x) => `<path d="M${x - 2} 46L${x + 7} 30L${x + 16} 46Z" fill="#6A4A8A"/>`).join('')}<path d="M90 34L100 18L110 34Z" fill="#6A4A8A"/>${[70, 80, 90, 100, 110, 120].map((x) => `<rect x="${x}" y="56" width="6" height="5"/>`).join('')}</g><g fill="#FFD98A"><rect x="97" y="42" width="6" height="8" rx="3"/><rect x="66" y="56" width="5" height="7" rx="2.5"/><rect x="128" y="56" width="5" height="7" rx="2.5"/></g><path d="M94 94V80a6 6 0 0 1 12 0V94Z" fill="#4A3A6A"/><path d="M100 18v-8l8 3 -8 3" stroke="#6A4A8A" stroke-width="1" fill="#E5484D"/>`

const a112: Art = (p) =>
  `${fond(p, ['#BFE0F0', '#F2E6F6'])}${lueur(p, 100, 40, 60, '#FFFFFF', 0.6)}${sapins(1121, 92, 12, 30, 56, '#A8C8B8')}<rect y="92" width="200" height="43" fill="#9FD08A"/>${herbe(1122, 96, 50, '#7FB86A', 8)}${ombre(100, 120, 40, 0.2)}` +
  `<g fill="#FFFFFF"><path d="M64 114C60 96 70 84 94 84H124C136 84 142 94 140 108L138 114Z"/><rect x="70" y="104" width="7" height="16" rx="3"/><rect x="84" y="106" width="7" height="14" rx="3"/><rect x="120" y="104" width="7" height="16" rx="3"/><rect x="132" y="106" width="7" height="14" rx="3"/><path d="M130 90C134 76 138 64 148 58C156 54 162 60 158 66L150 74C150 82 144 90 136 94Z"/></g>` +
  `<path d="M150 58L164 34" stroke="#F7D046" stroke-width="3" stroke-linecap="round"/><path d="M152 54l10 -16" stroke="#FFF6C0" stroke-width="1" />` +
  `<path d="M140 62C130 62 124 70 122 80C126 74 132 72 136 74C130 78 128 84 128 90C134 82 140 78 144 74Z" fill="#FFB8E0"/><path d="M138 66C132 68 128 74 130 82" stroke="#B8A0FF" stroke-width="3" fill="none"/><path d="M66 100C56 98 50 104 50 114C56 108 60 106 64 106" fill="#B8A0FF"/><circle cx="153" cy="64" r="1.4" fill="#2A2A3A"/><path d="M146 60l-2 -6 4 3Z" fill="#FFFFFF"/>${scint(112, 8, 120, 20, 70, 50, '#FFFFFF')}`

const a113: Art = (p) =>
  `${fond(p, ['#6A8AB8', '#C9D6EE'])}${nuage(40, 40, 14, '#FFFFFF', 0.6)}<path d="M120 135V60H134V54H146V60H160V135Z" fill="#8A8494"/><path d="M146 54V60H160V135H150V54Z" fill="#6E6878"/><path d="M120 90L130 96L124 110L132 116" stroke="#5A5464" stroke-width="1.4" fill="none"/>${crete(1131, 118, 4, '#5A6A5A')}` +
  `<g transform="translate(136 58)"><path d="M-6 -10C-26 -30 -60 -34 -84 -20C-62 -18 -48 -10 -40 -2C-50 -2 -60 2 -66 8C-44 6 -24 2 -6 -2Z" fill="#C9963E"/><path d="M-10 -12C-18 -40 -10 -56 6 -62C0 -48 -2 -36 4 -24Z" fill="#B8862E"/><path d="M-16 -4C-16 -16 -4 -20 10 -18C20 -16 24 -8 22 0H-14Z" fill="#D9A84E"/><circle cx="16" cy="-24" r="8" fill="#F4ECDF"/><path d="M22 -24l7 3 -6 2Z" fill="#E8B43A"/><circle cx="18" cy="-26" r="1.2" fill="#14100C"/><path d="M-12 0v10M0 0v10M14 0v10" stroke="#C9963E" stroke-width="3" stroke-linecap="round"/><path d="M-18 -4C-28 -4 -32 4 -30 12" stroke="#C9963E" stroke-width="2.4" fill="none"/></g>`

const a114: Art = (p) =>
  `${fond(p, ['#5A8AD8', '#A9C9F2', '#E6F0FB'])}${soleil(p, 40, 30, 10)}${nuage(30, 116, 30, '#FFFFFF')}${nuage(150, 120, 34, '#FFFFFF')}${nuage(100, 128, 26, '#F2F6FB')}` +
  `<g transform="translate(100 64)"><path d="M-6 -6C-20 -30 -44 -40 -70 -36C-54 -30 -42 -22 -36 -14C-46 -14 -54 -10 -58 -4C-40 -6 -22 -6 -8 -2Z" fill="#FFFFFF" stroke="#C9D6EE" stroke-width="1"/><path d="M-30 2C-30 -8 -18 -12 0 -12H20C30 -12 36 -6 34 4L30 8H-26Z" fill="#FFFFFF"/><path d="M-24 6L-36 18M-14 8L-20 22M18 6L28 18M26 4L38 12" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/><path d="M30 -6C36 -16 44 -22 52 -22C56 -18 54 -12 48 -10L40 -4Z" fill="#FFFFFF"/><path d="M34 -12C30 -20 24 -24 18 -22C24 -18 28 -14 30 -8Z" fill="#D9E6FF"/><circle cx="48" cy="-18" r="1.2" fill="#2A2A3A"/><path d="M-30 0C-42 -2 -48 6 -50 14C-44 8 -38 6 -32 6Z" fill="#D9E6FF"/></g>`

const a115: Art = (p) => {
  let queues = ''
  for (let i = 0; i < 9; i++) queues += plume(`url(#${p}q)`, -80 + i * 20, 60, 9, 100, 96)
  return `${fond(p, ['#0E1230', '#22285A', '#3A3A7A'])}${etoiles(115, 50, 200, 135)}<defs>${G(p + 'q', [[0, '#FFFFFF'], [0.4, '#9FE7FF'], [1, '#4F8BFF']])}</defs><g class="ce-aile g" style="transform-origin:100px 96px">${queues}</g>${lueur(p, 100, 92, 40, '#9FE7FF', 0.35)}` +
    `<path d="M80 110C76 96 84 86 100 86C116 86 124 96 120 110Z" fill="#F4F6FF"/><path d="M84 92L78 72L92 84ZM116 92L122 72L108 84Z" fill="#F4F6FF"/><path d="M86 96C90 104 110 104 114 96C110 110 90 110 86 96Z" fill="#E6EAFF"/><path d="M92 96l4 -1M104 95l4 1" stroke="#4F8BFF" stroke-width="2" stroke-linecap="round"/><path d="M98 102h4l-2 2Z" fill="#E86A8A"/><path d="M96 88l4 -4 4 4" stroke="#FF6BD5" stroke-width="1.6" fill="none"/>${crete(1151, 116, 4, '#141838')}`
}

const a116: Art = (p) => {
  const tentacule = (x: number, s: number, dir: number) => `<path d="M${x} 135C${x} 110 ${x + dir * 10 * s} 90 ${x + dir * 26 * s} 70C${x + dir * 34 * s} 60 ${x + dir * 30 * s} 50 ${x + dir * 22 * s} 52C${x + dir * 26 * s} 60 ${x + dir * 18 * s} 80 ${x + dir * 6 * s} 100C${x - dir * 2 * s} 114 ${x + 6 * s} 128 ${x + 10 * s} 135Z" fill="#6A2E5A"/>${[0, 1, 2, 3].map((i) => `<circle cx="${f(x + dir * (4 + i * 5) * s)}" cy="${f(124 - i * 14)}" r="${f(1.6 * s)}" fill="#E6A8D0"/>`).join('')}`
  return `${fond(p, ['#0A0E24', '#1A1E44'])}${etoiles(116, 30, 200, 60)}${pleineLune(p, 160, 30, 14)}<rect y="80" width="200" height="55" fill="#0E1634"/><path d="M160 84V135" stroke="#FFF6DA" stroke-width="8" opacity=".12"/>${tentacule(40, 1.1, 1)}${tentacule(150, 1, -1)}${tentacule(110, 0.8, 1)}` +
    `<path d="M76 88H108L104 96H80Z" fill="#5A3E2E"/><path d="M92 88V68" stroke="#5A3E2E" stroke-width="1.4"/><path d="M92 70L104 84H92Z" fill="#E6E0D0"/>${[0, 1, 2].map((i) => `<path d="M${20 + i * 60} ${96 + i * 8}q10 -4 20 0" stroke="#5E7AB8" stroke-width="1.4" fill="none"/>`).join('')}`
}

const a117: Art = (p) =>
  `${fond(p, ['#5A7A6A', '#9AB8A0'])}${sapins(1171, 100, 12, 40, 70, '#3E5A4A')}<rect y="104" width="200" height="31" fill="#4A6A44"/>${ombre(100, 122, 44, 0.35)}` +
  `<g fill="#8A8A86"><rect x="70" y="50" width="60" height="44" rx="8"/><rect x="82" y="26" width="36" height="28" rx="6"/><rect x="48" y="52" width="22" height="44" rx="6"/><rect x="130" y="52" width="22" height="44" rx="6"/><rect x="74" y="92" width="20" height="30" rx="5"/><rect x="106" y="92" width="20" height="30" rx="5"/></g>` +
  `<g fill="#6E6E6A"><rect x="110" y="50" width="20" height="44" rx="6"/><rect x="104" y="26" width="14" height="28" rx="5"/></g><path d="M82 28C90 24 104 22 118 28M70 52C78 48 86 50 92 54M130 56C140 52 148 54 152 58" stroke="#5E9A4A" stroke-width="5" fill="none" stroke-linecap="round"/>` +
  `<circle cx="93" cy="40" r="3" fill="#7FFFF0"/><circle cx="107" cy="40" r="3" fill="#7FFFF0"/>${lueur(p, 100, 72, 16, '#7FFFF0', 0.8)}<path d="M94 74L100 62L106 74L100 82Z" fill="#9FFFF6"/><path d="M100 62V82" stroke="#FFFFFF" stroke-width=".8"/>`

const a118: Art = (p) =>
  `${fond(p, ['#0A0E2E', '#23295E', '#4A3E7A'])}${etoiles(118, 70, 200, 80)}${pleineLune(p, 40, 30, 10)}<path d="M100 92L140 40L180 92Z" fill="#6A5A7A"/><path d="M140 40L180 92H150Z" fill="#4E4260"/><path d="M150 92L176 60L200 92Z" fill="#5E5070"/><rect y="90" width="200" height="45" fill="#8A6A5A"/><path d="M0 104C60 98 140 102 200 96V135H0Z" fill="#A8806A"/>` +
  `<g fill="#3A2A36"><path d="M20 106C20 94 30 90 50 90H70C76 90 78 94 78 98L80 106Z"/><path d="M66 92V70C66 60 72 54 80 54C88 54 94 60 94 70V100H78Z"/><path d="M70 62L66 82H74ZM90 62L94 82H86Z"/><rect x="72" y="100" width="28" height="6" rx="2"/></g><path d="M74 66h12M76 72h8" stroke="#E3B84A" stroke-width="1.6"/>`

const a119: Art = (p) => {
  let ecailles = ''
  for (let i = 0; i < 16; i++) {
    const t = i / 15
    const a = t * Math.PI * 1.7 + 0.4
    ecailles += `<circle cx="${f(100 + Math.cos(a) * (40 + t * 10))}" cy="${f(150 + Math.sin(a) * 26 - t * 40)}" r="${f(13 - t * 5)}" fill="#2E8A5A"/>`
  }
  return `<defs>${G(p + 's', [[0, '#1A0A1E'], [0.5, '#5A1A2A'], [1, '#C2452E']])}${G(p + 'feu', [[0, '#FFF6C0'], [0.4, '#FFB347'], [1, '#E5482A', 0]], 0, 0, 1, 0)}</defs><rect width="200" height="280" fill="url(#${p}s)"/>${etoiles(119, 40, 200, 100)}` +
    `<path d="M40 280L100 120L160 280Z" fill="#2A1A22"/><path d="M100 120L160 280H112L104 190Z" fill="#1E1018"/><g class="ce-pl1">${ecailles}<path d="M60 96C70 90 82 92 88 100C80 104 72 108 62 106Z" fill="#2E8A5A"/><path d="M96 104C88 92 70 86 60 96" stroke="#1E6A44" stroke-width="10" fill="none" stroke-linecap="round"/>` +
    `<path d="M60 96C52 92 44 94 40 100C46 104 54 104 60 102Z" fill="#3EA86A"/><circle cx="52" cy="96" r="1.6" fill="#FFE07A"/><path d="M58 88L64 76L66 90ZM66 90L74 80L74 94Z" fill="#1E6A44"/>` +
    `<path d="M40 100C30 104 18 104 0 98C14 108 26 114 40 108Z" fill="url(#${p}feu)"/>` +
    `<path d="M120 130C140 110 170 104 196 110C176 114 160 122 150 134C166 132 180 136 190 144C166 142 146 142 128 146Z" fill="#256E4A"/></g>${braises(119, 22, 0, 80, 60, 40, ['#FFD36A', '#FF8A3A'])}`
}

const a120: Art = (p) => {
  let ga = ''
  let dr = ''
  ;[[-78, 62, 11], [-62, 78, 12], [-46, 86, 12], [-30, 80, 11], [-14, 64, 10]].forEach(([a, L, w]) => {
    ga += plume(`url(#${p}f)`, a, L, w, 92, 130)
    dr += plume(`url(#${p}f)`, -a, L, w, 108, 130)
  })
  return `<defs>${G(p + 's', [[0, '#12081F'], [0.55, '#3B0E34'], [1, '#8C1F21']])}${G(p + 'f', [[0, '#FFF3A6'], [0.45, '#FF9A2E'], [1, '#D9282B']])}${G(p + 'c', [[0, '#FFE07A'], [1, '#F0612A']])}</defs><rect width="200" height="280" fill="url(#${p}s)"/>${etoiles(120, 30, 200, 120, '#FFE2C0')}${rayons(100, 140, 24, 190, 4, '#FFC45E', 0.12, true)}${lueur(p, 100, 140, 115, '#FF9A3A', 0.75)}` +
    `<g class="ce-pl1"><path d="M95 172C82 200 74 230 84 262C90 234 96 208 100 180Z" fill="url(#${p}f)"/><path d="M100 176C95 210 97 242 100 270C103 242 105 210 100 176Z" fill="url(#${p}f)"/><path d="M105 172C118 200 126 230 116 262C110 234 104 208 100 180Z" fill="url(#${p}f)"/><g class="ce-aile g">${ga}</g><g class="ce-aile d">${dr}</g><path d="M100 104C113 118 112 156 100 178C88 156 87 118 100 104Z" fill="url(#${p}c)"/><path d="M100 112C106 124 106 150 100 168" stroke="#FFF0B0" stroke-width="1.4" fill="none" opacity=".7"/>` +
    `<g transform="translate(100 98)"><path d="M-3 -8C-6 -16-2 -22 0 -26C2 -20 1 -14 3 -8Z" fill="#FFE07A"/><path d="M-5 -6C-12 -12-11 -18-10 -22C-6 -16-4 -12-2 -8Z" fill="#FFB347"/><path d="M5 -6C12 -12 11 -18 10 -22C6 -16 4 -12 2 -8Z" fill="#FFB347"/><circle r="8.5" fill="#FFD36A"/><circle cx="-3.2" cy="-1" r="1.3" fill="#3A0A10"/><circle cx="3.2" cy="-1" r="1.3" fill="#3A0A10"/><path d="M-2.4 3L0 8L2.4 3Z" fill="#9A3A12"/></g></g>${braises(120, 22, 40, 200, 120, 70, ['#FFD36A', '#FF7A3A'])}`
}

const or = (p: string) => `<defs>${G(p + 'o', [[0, '#FFF0B0'], [0.5, '#E9B23A'], [1, '#9C6A12']], 0, 0, 1, 1)}</defs>`
const couronne = (p: string, x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-18 10L-21 -9L-9 1L0 -14L9 1L21 -9L18 10Z" fill="url(#${p}o)" stroke="#FFF3C4" stroke-width="1"/><circle cx="-21" cy="-10" r="2.4" fill="#FFF3C4"/><circle cy="-15.5" r="2.6" fill="#FFF3C4"/><circle cx="21" cy="-10" r="2.4" fill="#FFF3C4"/><rect x="-18" y="10" width="36" height="5" rx="1.5" fill="#B8860B"/><circle cx="-8" cy="12.5" r="1.6" fill="#E5484D"/><circle cx="0" cy="12.5" r="1.6" fill="#2F6BFF"/><circle cx="8" cy="12.5" r="1.6" fill="#3BB273"/></g>`

const a121: Art = (p) =>
  `${or(p)}${fond(p, ['#1A1206', '#3A2808', '#5A3E0E'], 280)}${rayons(100, 120, 20, 200, 6, '#FFE39A', 0.14, true)}${lueur(p, 100, 130, 110, '#FFD86B', 0.55)}` +
  `<rect y="196" width="200" height="84" fill="#6A4422"/><rect y="196" width="200" height="6" fill="#8A5A2E"/>${ombre(100, 200, 60, 0.4)}<g transform="rotate(-8 50 210)"><rect x="20" y="206" width="60" height="5" rx="2" fill="#B8B8C0"/><rect x="74" y="202" width="14" height="13" rx="2" fill="#7A5236"/></g><path d="M130 214l40 -6" stroke="#C9963E" stroke-width="4" stroke-linecap="round"/><circle cx="150" cy="226" r="7" fill="none" stroke="#C9CCD6" stroke-width="2"/>` +
  `<g class="ce-pl1">${couronne(p, 100, 160, 2.4)}</g>${scint(121, 18, 10, 20, 180, 220, '#FFF6D0')}`

const a122: Art = (p) => {
  const ry = rayons(100, 132, 20, 200, 6, '#FFE39A', 0.14, true)
  return `<defs>${RG(p + 'g', [[0, '#7A5410'], [1, '#120B02']])}${G(p + 'o', [[0, '#FFF0B0'], [0.5, '#E9B23A'], [1, '#9C6A12']], 0, 0, 1, 1)}${G(p + 'v', [[0, '#FFFBEA', 0.95], [1, '#FFE7A0', 0.6]])}${G(p + 'w', [[0, '#FFFBEA', 0.6], [1, '#FFE7A0', 0.25]])}</defs><rect width="200" height="280" fill="#120B02"/><circle cx="100" cy="132" r="170" fill="url(#${p}g)"/>${ry}${couronne(p, 100, 58, 1)}` +
    `<g class="ce-pl1"><g transform="translate(100 140) scale(.62) translate(-84 -84)"><rect x="4" y="4" width="160" height="160" rx="44" fill="url(#${p}o)"/><rect x="4" y="4" width="160" height="160" rx="44" fill="none" stroke="#FFF6D6" stroke-opacity=".7" stroke-width="3"/><rect x="34" y="40" width="58" height="88" rx="16" fill="url(#${p}w)" stroke="#FFF8E0" stroke-opacity=".8" stroke-width="2.5" transform="rotate(-12 63 84)"/><rect x="76" y="40" width="58" height="88" rx="16" fill="url(#${p}v)" stroke="#FFF8E0" stroke-width="2.5" transform="rotate(12 105 84)"/><path d="M44 66L60 110L84 74L108 110L124 66" fill="none" stroke="#6B4508" stroke-opacity=".9" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g></g>${scint(122, 16, 10, 20, 180, 240)}`
}

export const MYTHES: Record<number, Art> = { 106: a106, 107: a107, 108: a108, 109: a109, 110: a110, 111: a111, 112: a112, 113: a113, 114: a114, 115: a115, 116: a116, 117: a117, 118: a118, 119: a119, 120: a120, 121: a121, 122: a122 }
