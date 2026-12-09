// Série Forêt (Croissance) : vert sauge, émeraude, brume dorée.
import { type Art, f, G, R, fond, crete, sapins, sapin, arbreRond, lueur, etoiles, pleineLune, herbe, ombre, scint, rayons, personne } from './outils'

const BRUME = ['#BFDCC8', '#EEF5E6']

const a61: Art = (p) =>
  `${fond(p, ['#CFE8D2', '#F3F8EA'])}${lueur(p, 160, 20, 60, '#FFF4C8', 0.8)}${rayons(160, 0, 10, 140, 6, '#FFF6D6', 0.25)}<rect y="74" width="200" height="61" fill="#7A5236"/><rect y="74" width="200" height="5" fill="#5E8F48"/>${herbe(611, 76, 50, '#4C7D3A', 8)}` +
  `<g stroke="#E8D3B0" stroke-width="1" fill="none" opacity=".7"><path d="M100 104C96 112 90 118 82 122M100 104C104 114 112 118 118 124M100 106C100 116 98 124 100 132"/></g><ellipse cx="100" cy="102" rx="8" ry="6" fill="#C9935A"/><path d="M100 98V60" stroke="#5E9A3E" stroke-width="3"/><path d="M100 66C88 54 74 56 70 62C80 66 92 66 100 66Z" fill="#7CC157"/><path d="M100 60C110 46 126 46 130 52C120 58 108 60 100 60Z" fill="#8FD068"/>` +
  `${[30, 60, 150, 176].map((x, i) => `<ellipse cx="${x}" cy="${100 + (i % 2) * 14}" rx="5" ry="3" fill="#8E6A4E"/>`).join('')}`

const a62: Art = (p) => {
  const champi = (x: number, y: number, s: number) => `<path d="M${x - 3 * s} ${y}C${x - 3 * s} ${y - 10 * s} ${x + 3 * s} ${y - 10 * s} ${x + 3 * s} ${y}Z" fill="#F4ECDF"/><path d="M${x - 12 * s} ${y - 8 * s}C${x - 12 * s} ${y - 22 * s} ${x + 12 * s} ${y - 22 * s} ${x + 12 * s} ${y - 8 * s}Q${x} ${y - 4 * s} ${x - 12 * s} ${y - 8 * s}Z" fill="#E0463C"/>${[[-5, -14], [3, -16], [7, -11], [-8, -10]].map(([a, b]) => `<circle cx="${f(x + a * s)}" cy="${f(y + b * s)}" r="${f(1.6 * s)}" fill="#FFF6EA"/>`).join('')}`
  return `${fond(p, ['#2E4A3A', '#456B4E'])}${sapins(621, 80, 12, 30, 60, '#25402F')}<rect y="96" width="200" height="39" fill="#3C5A34"/>${herbe(622, 100, 60, '#5D8A47', 8)}<path d="M40 80C70 60 130 58 170 76C140 76 110 80 90 94C70 90 54 86 40 80Z" fill="#6DA050"/><path d="M40 80C80 74 120 72 170 76" stroke="#8FC36A" stroke-width="1.2" fill="none"/>${champi(84, 112, 1.3)}${champi(110, 114, 1)}${champi(126, 116, 0.75)}${[[40, 50], [150, 40], [170, 70], [30, 90], [70, 40]].map(([x, y]) => lueur(p, x, y, 7, '#F4FF9A', 0.9) + `<circle cx="${x}" cy="${y}" r="1.4" fill="#FFFFD0"/>`).join('')}`
}

const a63: Art = (p) => {
  const r = R(63)
  let fond2 = ''
  for (let i = 0; i < 14; i++) fond2 += `<circle cx="${f(r() * 200)}" cy="${f(20 + r() * 90)}" r="${f(14 + r() * 22)}" fill="${['#E8893A', '#C9622A', '#F2B04A', '#A8452A'][i % 4]}" opacity=".35"/>`
  return `${fond(p, ['#F6D2A0', '#F2B47A'])}${fond2}<path d="M0 118C60 110 140 116 200 110V135H0Z" fill="#8A4A2A"/><path d="M40 30C70 50 60 80 96 92" stroke="#FFF1D8" stroke-width="1.4" stroke-dasharray="3 4" fill="none" opacity=".8"/>` +
    `<g transform="translate(110 76) rotate(18)"><path d="M0 -30L6 -16L18 -20L14 -8L26 -2L14 2L18 14L6 10L0 22L-6 10L-18 14L-14 2L-26 -2L-14 -8L-18 -20L-6 -16Z" fill="#E0582E"/><path d="M0 -26V30M0 -4L-18 -16M0 -4L18 -16M0 6L-16 10M0 6L16 10" stroke="#B63E1E" stroke-width="1.4"/><path d="M0 22V34" stroke="#8A3A1E" stroke-width="2"/></g>`
}

const a64: Art = (p) =>
  `${fond(p, BRUME)}${sapins(641, 60, 16, 26, 44, '#9DC4AB')}${crete(642, 64, 4, '#6EA787')}<rect y="64" width="200" height="71" fill="#4F8A5E"/><defs>${G(p + 'eau', [[0, '#BFE8F5'], [1, '#5BB3D6']])}</defs><path d="M80 64C70 80 120 86 100 100C80 114 30 116 20 135H110C120 118 160 112 150 96C140 80 110 76 104 64Z" fill="url(#${p}eau)"/>` +
  `<g stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity=".7"><path d="M90 80q6 2 10 0M70 108q8 2 14 0M60 124q10 2 18 0"/></g>${[[50, 96, 14], [140, 104, 16], [70, 124, 12], [128, 80, 10], [40, 116, 10]].map(([x, y, s]) => `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${f(s * 0.6)}" fill="#8A938E"/><path d="M${x - s} ${y}C${x - s / 2} ${y - s * 0.8} ${x + s / 2} ${y - s * 0.8} ${x + s} ${y - 2}" fill="#7DB35A"/>`).join('')}`

const a65: Art = (p) =>
  `${fond(p, ['#BFE0D8', '#F2F7EC'])}${lueur(p, 40, 30, 50, '#FFF4C8', 0.6)}<path d="M-10 92C40 88 120 70 210 40" stroke="#6B4A34" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M140 62C150 50 164 46 176 48C168 56 156 62 140 62ZM60 88C54 76 44 72 32 74C40 82 50 88 60 88Z" fill="#6FA858"/>` +
  `<ellipse cx="100" cy="76" rx="34" ry="14" fill="#8A6440"/><path d="M68 74q32 14 64 0" stroke="#A8805A" stroke-width="2" fill="none"/><path d="M70 70q30 10 60 0M72 80q28 10 56 0" stroke="#6B4A2E" stroke-width="1.5" fill="none"/><ellipse cx="100" cy="68" rx="28" ry="8" fill="#4E3622"/>` +
  `${[[88, 66], [100, 64], [112, 66]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="5" fill="#8FD3E8"/><ellipse cx="${x - 2}" cy="${y - 2}" rx="2" ry="1.4" fill="#E6F8FF"/>`).join('')}`

const a66: Art = (p) =>
  `${fond(p, ['#D7E6C8', '#F3F1DA'])}<rect x="150" y="0" width="30" height="135" fill="#7A5A3E"/><path d="M150 0h6v135h-6Z" fill="#8E6C4C"/><rect y="110" width="200" height="25" fill="#6C8A48"/>${herbe(661, 112, 50, '#4E6E34', 8)}` +
  `<path d="M74 108C50 104 44 80 54 62C62 48 80 46 84 58C74 58 66 68 70 80C74 92 84 98 82 108Z" fill="#C2662E"/><path d="M60 66C64 58 72 54 78 56" stroke="#E08A4E" stroke-width="2" fill="none"/>` +
  `<ellipse cx="96" cy="96" rx="15" ry="14" fill="#D07A3A"/><path d="M90 104C92 92 100 88 104 92C104 100 98 106 90 104Z" fill="#F3DEC0"/><circle cx="104" cy="74" r="10" fill="#D07A3A"/><path d="M98 66l2 -8 4 6Z" fill="#B85E2A"/><circle cx="108" cy="73" r="1.6" fill="#1E140C"/><circle cx="113" cy="76" r="1.2" fill="#3A2416"/>` +
  `<ellipse cx="104" cy="92" rx="5" ry="6" fill="#9A6A3A"/><path d="M99 87h10q-2 -4 -5 -4t-5 4Z" fill="#6B4A2A"/><path d="M90 110l-3 4M100 110l2 4" stroke="#B85E2A" stroke-width="3" stroke-linecap="round"/>`

const a67: Art = (p) => {
  const fg = (x: number, y: number, len: number, ang: number, col: string) => {
    let o = `<g transform="translate(${x} ${y}) rotate(${ang})"><path d="M0 0L0 ${-len}" stroke="${col}" stroke-width="1.2"/>`
    for (let i = 1; i < 9; i++) {
      const t = i / 9
      const yy = f(-len * t)
      const l = (1 - t) * 7 + 1.5
      o += `<ellipse cx="${f(l / 2)}" cy="${yy}" rx="${f(l / 2)}" ry="1.3" fill="${col}" transform="rotate(-30 0 ${yy})"/><ellipse cx="${f(-l / 2)}" cy="${yy}" rx="${f(l / 2)}" ry="1.3" fill="${col}" transform="rotate(30 0 ${yy})"/>`
    }
    return o + '</g>'
  }
  return `${fond(p, ['#BFDCC8', '#EEF5E6'])}<circle cx="152" cy="36" r="13" fill="#FFF8E2" opacity=".9"/>${crete(67, 76, 5, '#B3D2BC')}${sapins(671, 88, 16, 22, 40, '#9DC4AB')}${sapins(672, 102, 11, 30, 52, '#6EA787')}${crete(673, 106, 3, '#4C8A69')}<path d="M0 120Q100 111 200 120V135H0Z" fill="#2F6A4E"/>${fg(22, 128, 30, -25, '#3F8A5F')}${fg(34, 131, 24, 10, '#357A53')}${fg(176, 128, 30, 25, '#3F8A5F')}${fg(164, 131, 22, -8, '#357A53')}` +
    `<ellipse cx="100" cy="122" rx="26" ry="3" fill="#1F4D38" opacity=".6"/><path d="M112 121C134 122 147 104 139 87C136 99 127 107 112 110Z" fill="#E5732C"/><path d="M139 87C142.5 92 142.5 99 138 104C136 98 136 92 139 87Z" fill="#FFF4E8"/><path d="M84 122C80 104 86 88 98 80C110 84 117 100 115 122Z" fill="#EA7B32"/><path d="M106 82C113 92 117 106 115 122L108 122C110 106 109 94 106 82Z" fill="#C65E21"/><path d="M88 120C86 104 90 92 97 86C100 98 100 110 97 120Z" fill="#FFF4E8"/><rect x="89" y="108" width="4.6" height="14" rx="2.2" fill="#3B2417"/><rect x="96.5" y="108" width="4.6" height="14" rx="2.2" fill="#3B2417"/><path d="M74 70L90 60L94 44L101 56L106 48L110 62L108 74L98 81Z" fill="#EF8638"/><path d="M94 44L101 56L106 48L110 62" fill="none" stroke="#FFB070" stroke-width="1" stroke-linejoin="round"/><path d="M93.5 50L96 57L91.5 58Z" fill="#3B2417"/><path d="M105.6 53L107.2 60L103.2 60Z" fill="#3B2417"/><path d="M74 70L88 72L98 81L86 79Z" fill="#FFF4E8"/><circle cx="74.6" cy="70" r="2" fill="#2A1A10"/><path d="M89.5 66.5q3-2.4 6 0" stroke="#2A1A10" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
}

const a68: Art = (p) =>
  `${fond(p, ['#A8D5C8', '#EAF4E2'])}${sapins(681, 110, 10, 30, 50, '#8FBFA2')}<rect y="110" width="200" height="25" fill="#5E8F48"/><path d="M88 135V20h24V135Z" fill="#6B4A34"/><path d="M88 135V20h6V135Z" fill="#7F5A40"/><circle cx="100" cy="20" r="46" fill="#4E8F58"/><circle cx="60" cy="30" r="26" fill="#5FA066"/><circle cx="146" cy="26" r="30" fill="#5FA066"/>` +
  `<rect x="66" y="56" width="68" height="6" fill="#8A6040"/><path d="M72 56V36H128V56Z" fill="#B9845A"/><path d="M72 46H128M72 41h56M72 51h56" stroke="#9A6A44" stroke-width=".8"/><path d="M66 38L100 20L134 38Z" fill="#C2513E"/><rect x="104" y="40" width="12" height="10" fill="#FFD36A"/><path d="M110 40v10M104 45h12" stroke="#8A6040" stroke-width="1"/>` +
  `<path d="M80 62V118M90 62V118" stroke="#C9A57A" stroke-width="1.4"/>${[70, 80, 90, 100, 110].map((y) => `<path d="M80 ${y}h10" stroke="#C9A57A" stroke-width="2"/>`).join('')}`

const a69: Art = (p) =>
  `${fond(p, ['#0F1B3A', '#22386A'])}${etoiles(69, 40, 200, 80)}${pleineLune(p, 100, 50, 30)}<path d="M-10 100C40 92 90 98 120 92C150 86 180 90 210 84" stroke="#3A2A22" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M150 88L170 70" stroke="#3A2A22" stroke-width="4"/>` +
  `<g><ellipse cx="100" cy="76" rx="17" ry="20" fill="#8A6A4E"/><ellipse cx="100" cy="82" rx="10" ry="13" fill="#C9A884"/>${[0, 1, 2].map((i) => `<path d="M${94 + i * 6} ${80 + (i % 2) * 3}l3 3 3 -3" stroke="#8A6A4E" stroke-width="1" fill="none"/>`).join('')}<path d="M84 62l-2 -10 8 6ZM116 62l2 -10 -8 6Z" fill="#6B4E36"/><circle cx="93" cy="66" r="6" fill="#FFF2C4"/><circle cx="107" cy="66" r="6" fill="#FFF2C4"/><circle cx="93" cy="66" r="3" fill="#1E140C"/><circle cx="107" cy="66" r="3" fill="#1E140C"/><path d="M98 71l2 4 2 -4Z" fill="#E5A23A"/><path d="M92 95l-2 4M96 96v4M104 96v4M108 95l2 4" stroke="#E5A23A" stroke-width="1.5"/></g>`

const a70: Art = (p) => {
  const r = R(70)
  let flocons = ''
  for (let i = 0; i < 40; i++) flocons += `<circle cx="${f(r() * 200)}" cy="${f(r() * 135)}" r="${f(0.6 + r() * 1.4)}" fill="#FFFFFF" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`
  return `${fond(p, ['#5C76B0', '#A9BEE2', '#E2EAF6'])}${crete(701, 84, 5, '#C9D6EE')}${[20, 52, 150, 186].map((x, i) => sapin(x, 104 - (i % 2) * 4, 46 + (i % 2) * 10, '#3E6A70', '#F4F8FF')).join('')}<path d="M0 108C60 100 140 104 200 98V135H0Z" fill="#F4F8FF"/>${sapin(84, 126, 64, '#2F5A60', '#FFFFFF')}${sapin(120, 124, 54, '#35636A', '#FFFFFF')}${flocons}`
}

const a71: Art = (p) =>
  `${fond(p, ['#9CC7B0', '#E6F2E2'])}${[20, 60, 100].map((x) => `<path d="M${x} 0L${x + 20} 0L${x + 80} 135L${x + 50} 135Z" fill="#FFF7D6" opacity=".22"/>`).join('')}${[10, 36, 160, 186].map((x) => `<rect x="${x}" y="0" width="${10 + (x % 3) * 3}" height="135" fill="#4F7A5C"/>`).join('')}<rect y="106" width="200" height="29" fill="#4E7A48"/>` +
  `<g fill="#6B4A36"><path d="M70 102C70 88 80 82 100 82C118 82 128 88 128 98L124 104H74Z"/><rect x="76" y="98" width="5" height="22"/><rect x="86" y="98" width="5" height="20"/><rect x="112" y="98" width="5" height="22"/><rect x="120" y="96" width="5" height="20"/><path d="M122 86C126 74 132 68 140 66L146 72C142 80 136 86 128 90Z"/><path d="M146 72l6 2 -6 3Z"/></g><circle cx="141" cy="70" r="1.1" fill="#1E140C"/>` +
  `<g stroke="#5A3E2E" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M138 66C134 54 138 44 132 34M134 52l-8 -6M135 42l6 -8M140 64C148 54 156 52 160 42M150 54l8 2M156 46l-2 -8"/></g>`

const a72: Art = (p) =>
  `${fond(p, ['#F2E6D2', '#E7D5BA'])}<circle cx="148" cy="40" r="22" fill="#E2584A" opacity=".85"/><path d="M0 110H200V135H0Z" fill="#CDB896"/>${ombre(100, 112, 50, 0.2)}<path d="M66 108h68l-6 10H72Z" fill="#3E5A6E"/><rect x="62" y="104" width="76" height="6" rx="2" fill="#4E6E84"/>` +
  `<path d="M98 104C96 92 106 84 100 74C94 64 104 56 112 52M100 76C90 72 82 66 78 58" stroke="#5A3E2E" stroke-width="5" fill="none" stroke-linecap="round"/>${[[112, 46, 18, 8], [78, 52, 16, 7], [96, 36, 14, 6], [126, 62, 12, 5]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#4E8A4A"/><ellipse cx="${x - 3}" cy="${y - 2}" rx="${rx * 0.7}" ry="${ry * 0.55}" fill="#6AA860"/>`).join('')}`

const a73: Art = (p) => {
  const r = R(73)
  let lucs = ''
  for (let i = 0; i < 26; i++) {
    const x = 10 + r() * 180
    const y = 30 + r() * 90
    lucs += lueur(p, x, y, 5 + r() * 4, '#E8FF8A', 0.8) + `<circle cx="${f(x)}" cy="${f(y)}" r="1.2" fill="#FFFFD8"/>`
  }
  return `${fond(p, ['#0B1A2E', '#173244', '#21453F'])}${etoiles(73, 30, 200, 50)}${sapins(731, 100, 9, 60, 90, '#0D2024', 0, 50)}${sapins(732, 100, 9, 60, 90, '#0D2024', 150, 200)}<path d="M0 104C60 96 140 100 200 94V135H0Z" fill="#1E3A2E"/>${herbe(733, 112, 70, '#2E5A40', 12)}${lucs}`
}

const a74: Art = (p) =>
  `<defs>${G(p + 's', [[0, '#7FB2A0'], [0.6, '#E9D9A0'], [1, '#F7E9C0']])}</defs><rect width="200" height="280" fill="url(#${p}s)"/>${lueur(p, 100, 120, 120, '#FFF1C0', 0.7)}${rayons(100, 40, 14, 260, 10, '#FFF6D8', 0.14)}` +
  `<path d="M0 240C60 230 140 232 200 226V280H0Z" fill="#5E7A3E"/><path d="M86 240C88 200 84 170 90 140H112C118 170 112 200 116 240Z" fill="#5A3E2A"/><path d="M86 240C70 246 50 250 30 262M90 242C84 256 76 266 70 280M112 240C126 248 150 252 172 262M114 242C120 256 128 266 132 280" stroke="#5A3E2A" stroke-width="7" fill="none" stroke-linecap="round"/>` +
  `<path d="M90 150C70 130 50 128 34 136M112 150C132 128 152 126 168 132M100 140V100" stroke="#5A3E2A" stroke-width="8" fill="none" stroke-linecap="round"/>${[[100, 80, 58], [44, 112, 40], [156, 108, 42], [70, 60, 36], [136, 56, 38], [100, 40, 34]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#4E8A48"/>`).join('')}${[[86, 70, 30], [52, 104, 22], [146, 96, 24], [112, 40, 20]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6CAA5E"/>`).join('')}${personne(140, 244, 1, '#2A2A22', 'bras')}${scint(74, 10, 30, 20, 140, 140, '#FFF6D0')}`

const a75: Art = (p) => {
  const r = R(75)
  let feuilles = ''
  for (let i = 0; i < 18; i++) feuilles += `<g transform="translate(${f(20 + r() * 160)} ${f(40 + r() * 120)})"><path class="ce-chute" d="M0 -3C2 -1 2 1 0 3C-2 1 -2 -1 0 -3Z" fill="${['#9FFFD8', '#FFF2A0', '#BFD8FF'][i % 3]}" style="animation-delay:${(-r() * 6).toFixed(2)}s"/></g>`
  return `${fond(p, ['#08102E', '#1A1F5A', '#2B2A6E'], 280)}${etoiles(75, 90, 200, 160)}<rect y="212" width="200" height="68" fill="#0D1A3E"/>` +
    `<path d="M92 214C94 180 88 150 94 120H106C112 150 106 180 108 214Z" fill="#4A3A6E"/><g stroke="#4A3A6E" stroke-width="5" fill="none" stroke-linecap="round"><path d="M96 130C76 110 50 104 30 110M104 130C124 108 150 102 172 108M98 120C88 96 70 80 56 72M102 120C112 94 130 78 146 70M100 120V70"/></g>` +
    `<g stroke="#6A5A9E" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"><path d="M92 214C80 230 60 236 40 250M108 214C122 232 140 238 162 250M100 216V250"/></g>` +
    `${[[30, 110], [172, 108], [56, 72], [146, 70], [100, 70], [76, 96], [126, 92], [44, 90], [158, 88], [100, 50]].map(([x, y]) => lueur(p, x, y, 12, '#FFF2C0', 0.9) + `<circle cx="${x}" cy="${y}" r="2.4" fill="#FFFFFF"/>`).join('')}<g class="ce-pl1">${feuilles}</g><path d="M0 226C50 222 150 230 200 224" stroke="#7FA8FF" stroke-width="1.2" opacity=".5" fill="none"/>`
}

export const FORET: Record<number, Art> = { 61: a61, 62: a62, 63: a63, 64: a64, 65: a65, 66: a66, 67: a67, 68: a68, 69: a69, 70: a70, 71: a71, 72: a72, 73: a73, 74: a74, 75: a75 }
void arbreRond
