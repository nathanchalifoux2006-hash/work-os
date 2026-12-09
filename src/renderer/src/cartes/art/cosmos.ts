// Série Cosmos (Ambition) : nuit indigo, violet, cyan.
import { type Art, f, G, RG, R, fond, crete, etoiles, lueur, lune, personne, rayons, scint, braises, nuage } from './outils'

const NUIT = ['#070A24', '#1B1650', '#3A2B7A']

const a46: Art = (p) =>
  `${fond(p, NUIT)}${etoiles(46, 60, 200, 100)}${lune(150, 34, 14, '#FFF3CF', '#14123E')}<path d="M0 110L40 100L40 86L70 86L70 100L120 100L120 92L160 92L160 104L200 104V135H0Z" fill="#0E0B26"/><g fill="#FFCF6A">${[[48, 92], [58, 92], [130, 96], [140, 96]].map(([x, y]) => `<rect x="${x}" y="${y}" width="5" height="4"/>`).join('')}</g>` +
  `<g stroke="#2A2650" stroke-width="2.4" stroke-linecap="round"><path d="M96 100L86 118M96 100L106 118M96 100V118"/></g><g transform="rotate(-32 96 96)"><rect x="80" y="90" width="44" height="11" rx="3" fill="#C9CCE8"/><rect x="120" y="88" width="8" height="15" rx="2" fill="#9FA3CC"/><rect x="74" y="92" width="8" height="7" rx="1.5" fill="#7C80B0"/></g><path d="M126 70L148 40" stroke="#BFD0FF" stroke-width="1" stroke-dasharray="2 3" opacity=".6"/>`

const a47: Art = (p) =>
  `${fond(p, NUIT)}${etoiles(47, 80, 200, 110)}<defs>${G(p + 'q', [[0, '#FFFFFF', 0], [1, '#BFE3FF', 0.9]], 0, 0, 1, 0)}</defs><path d="M20 20L150 62L148 66Z" fill="url(#${p}q)"/>${lueur(p, 150, 64, 14, '#E8F4FF', 0.9)}<circle cx="150" cy="64" r="2.8" fill="#fff"/>` +
  `${crete(471, 100, 6, '#1D1A44')}${crete(472, 112, 5, '#120F30')}${personne(66, 108, 0.9, '#0A0820', 'debout')}`

const a48: Art = (p) => {
  let barreaux = ''
  for (let i = 0; i < 9; i++) barreaux += `<path d="M${f(70 + i * 7.6)} ${f(118 - i * 9.6)}l10 3" stroke="#C9A57A" stroke-width="2"/>`
  return `${fond(p, NUIT)}${etoiles(48, 70, 200, 120)}${lueur(p, 140, 30, 40, '#FFF3CF', 0.3)}${lune(140, 30, 24, '#FFF3CF', '#16134A')}<path d="M68 120L134 30M78 123L144 33" stroke="#B88A5A" stroke-width="2.4"/>${barreaux}` +
    `${crete(481, 112, 4, '#1A1640')}${personne(98, 82, 0.8, '#0A0820', 'grimpe')}`
}

const a49: Art = (p) =>
  `${fond(p, ['#030514', '#0C0F33'])}${etoiles(49, 70, 200, 90)}<defs>${RG(p + 't', [[0, '#5A98FF'], [0.85, '#1C3C8E'], [1, '#7FC8FF']])}</defs><circle cx="100" cy="300" r="200" fill="url(#${p}t)"/><circle cx="100" cy="300" r="203" fill="none" stroke="#9FD8FF" stroke-width="3" opacity=".5"/><path d="M20 120q30 -10 50 2M130 112q30 -6 50 6" stroke="#46B474" stroke-width="6" fill="none" opacity=".6" stroke-linecap="round"/>` +
  `<g transform="rotate(-14 100 54)"><rect x="40" y="46" width="40" height="16" fill="#2F5BB8"/><rect x="120" y="46" width="40" height="16" fill="#2F5BB8"/><path d="M50 46v16M60 46v16M70 46v16M130 46v16M140 46v16M150 46v16M40 54h40M120 54h40" stroke="#7FA8FF" stroke-width=".8"/><path d="M80 54h10M110 54h10" stroke="#9AA0B8" stroke-width="2"/><rect x="90" y="42" width="20" height="24" rx="2" fill="#E3B84A"/><path d="M90 50h20M90 58h20" stroke="#B88A2A" stroke-width="1"/><path d="M100 42V32" stroke="#9AA0B8" stroke-width="1.5"/><circle cx="100" cy="30" r="3" fill="#C9CCE0"/></g>`

const a50: Art = (p) =>
  `${fond(p, NUIT)}${etoiles(50, 90, 200, 135)}<defs>${G(p + 'q', [[0, '#7FD3FF', 0], [1, '#BFF0FF', 0.85]], 0, 0, 1, 1)}</defs><path d="M-10 -10C40 30 90 60 132 76L128 86C80 70 30 40 -10 10Z" fill="url(#${p}q)"/><path d="M-10 20C50 50 100 72 130 82" stroke="#E6FAFF" stroke-width="1.2" fill="none" opacity=".6"/>${lueur(p, 134, 82, 22, '#E6FAFF', 0.95)}<circle cx="134" cy="82" r="5" fill="#FFFFFF"/>`

const a51: Art = (p) => {
  const pts: [number, number][] = [[30, 96], [62, 82], [96, 70], [130, 56], [160, 42], [146, 34], [176, 30], [166, 58]]
  const L = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [4, 7]]
  return `${fond(p, NUIT)}${etoiles(51, 90, 200, 135)}<g stroke="#BFD0FF" stroke-width="1" opacity=".75">${L.map(([a, b]) => `<path d="M${pts[a][0]} ${pts[a][1]}L${pts[b][0]} ${pts[b][1]}"/>`).join('')}</g>${pts.map(([x, y], i) => lueur(p, x, y, 6, '#E6EEFF', 0.8) + `<circle cx="${x}" cy="${y}" r="${i === 4 ? 2.6 : 1.8}" fill="#FFFFFF"/>`).join('')}${crete(511, 118, 4, '#120F30')}`
}

const a52: Art = (p) => {
  const r = R(52)
  let fumee = ''
  for (let i = 0; i < 12; i++) fumee += `<circle cx="${f(60 + r() * 80)}" cy="${f(112 + r() * 20)}" r="${f(8 + r() * 12)}" fill="${['#E9E6F2', '#CFCBE0', '#F7F5FB'][i % 3]}"/>`
  return `${fond(p, ['#18235C', '#4A4B9A', '#F09A8A'])}${etoiles(52, 40, 200, 60)}<path d="M136 135V40M150 135V40M136 50h14M136 70h14M136 90h14M136 110h14M136 50l14 20M150 70l-14 20M136 90l14 20" stroke="#3B3F66" stroke-width="2"/>` +
    `${lueur(p, 100, 104, 30, '#FFB347', 0.9)}<path d="M92 90L100 120L108 90Z" fill="#FFD36A"/><path d="M96 90L100 108L104 90Z" fill="#FFFFFF"/><path d="M88 40C88 24 94 14 100 8C106 14 112 24 112 40V88H88Z" fill="#F4F2F8"/><path d="M100 8C106 14 112 24 112 40V88H104V40C104 24 102 14 100 8Z" fill="#D6D3E4"/><circle cx="100" cy="46" r="6" fill="#5B9BFF" stroke="#C9CCE0" stroke-width="2"/><path d="M88 70L76 92H88ZM112 70L124 92H112Z" fill="#E5484D"/><path d="M88 20h24" stroke="#E5484D" stroke-width="3" opacity=".0"/>${fumee}`
}

const a53: Art = (p) =>
  `${fond(p, ['#04061A', '#0E1240'])}${etoiles(53, 80, 200, 135)}<circle cx="-20" cy="150" r="70" fill="#2F6BFF" opacity=".85"/><circle cx="-20" cy="150" r="73" fill="none" stroke="#9FD8FF" stroke-width="2" opacity=".5"/>` +
  `<path d="M150 135C140 110 150 92 132 80" stroke="#E6E8F2" stroke-width="2" fill="none"/><g transform="rotate(-16 110 70)"><rect x="86" y="62" width="14" height="26" rx="4" fill="#C9CCDA"/><rect x="96" y="58" width="30" height="34" rx="10" fill="#F4F5FA"/><circle cx="111" cy="46" r="15" fill="#F4F5FA"/><path d="M100 44a11 9 0 0 1 22 0v4a11 9 0 0 1 -22 0Z" fill="#E3A82B"/><path d="M104 42q6 -6 12 -2" stroke="#FFF3C4" stroke-width="2" fill="none"/><path d="M98 66L84 56M124 66L138 74M104 92l-4 16M118 92l4 16" stroke="#F4F5FA" stroke-width="7" stroke-linecap="round"/><rect x="104" y="68" width="14" height="8" rx="2" fill="#5B9BFF"/></g>`

const a54: Art = (p) =>
  `${fond(p, NUIT)}${etoiles(54, 80, 200, 135)}<defs>${G(p + 'pl', [[0, '#F2B66E'], [0.3, '#E58E5A'], [0.5, '#F7D29A'], [0.7, '#D87E4E'], [1, '#B8603E']])}<clipPath id="${p}c"><rect x="0" y="0" width="200" height="66"/></clipPath></defs>` +
  `<ellipse cx="100" cy="68" rx="70" ry="14" fill="none" stroke="#E9D6B8" stroke-width="6" opacity=".5" transform="rotate(-14 100 68)"/><circle cx="100" cy="68" r="30" fill="url(#${p}pl)"/><circle cx="92" cy="60" r="30" fill="#000" opacity="0" /><path d="M70 68a30 30 0 0 0 60 0" fill="#000" opacity=".18"/><g clip-path="url(#${p}c)" transform="rotate(-14 100 68)"></g><path d="M30 76A70 14 -14 0 0 170 52" transform="rotate(0)" stroke="#F2E3C8" stroke-width="6" fill="none" opacity=".9"/>` +
  `<circle cx="40" cy="30" r="5" fill="#C9CCE8"/><circle cx="166" cy="106" r="3.5" fill="#9FA3CC"/>`

const a55: Art = (p) =>
  `${fond(p, ['#05071F', '#1A1A52', '#3B2E7E'])}${etoiles(55, 70, 200, 100)}<path d="M-10 70C40 40 120 20 210 30" stroke="#E6DDFF" stroke-width="22" opacity=".08" fill="none"/><path d="M-10 70C40 40 120 20 210 30" stroke="#FFFFFF" stroke-width="6" opacity=".06" fill="none"/>${scint(55, 6, 20, 20, 160, 40, '#FFFFFF')}` +
  `${crete(551, 108, 6, '#1C1740')}<path d="M62 108V88A38 38 0 0 1 138 88V108Z" fill="#D9DCEA"/><path d="M100 50A38 38 0 0 1 138 88V108H118V88A18 18 0 0 0 100 70Z" fill="#B9BCD0"/><path d="M96 51L104 51L104 108H96Z" fill="#1A1A3A"/><path d="M100 70L118 40" stroke="#5B6080" stroke-width="5" stroke-linecap="round"/><rect x="88" y="96" width="10" height="12" fill="#FFCF6A"/>`

const a56: Art = (p) =>
  `${fond(p, ['#03040F', '#0D1230'])}${etoiles(56, 70, 200, 135)}<defs>${RG(p + 't', [[0, '#6FA8FF'], [0.8, '#1D4ED8'], [1, '#9FD8FF']])}</defs><circle cx="150" cy="150" r="90" fill="url(#${p}t)"/><path d="M90 120q30 -10 50 6M150 96q20 -6 34 4" stroke="#46B474" stroke-width="8" fill="none" opacity=".5" stroke-linecap="round"/>` +
  `<g transform="rotate(-10 96 62)"><rect x="40" y="56" width="112" height="6" fill="#9AA0B8"/><rect x="60" y="50" width="22" height="18" rx="6" fill="#E6E8F2"/><rect x="88" y="48" width="26" height="22" rx="8" fill="#F4F5FA"/><rect x="120" y="52" width="18" height="14" rx="5" fill="#E6E8F2"/>${[44, 146].map((x) => `<rect x="${x - 8}" y="28" width="16" height="22" fill="#2F5BB8"/><rect x="${x - 8}" y="68" width="16" height="22" fill="#2F5BB8"/><path d="M${x - 8} 39h16M${x - 8} 79h16M${x} 28v22M${x} 68v22" stroke="#7FA8FF" stroke-width=".8"/>`).join('')}<circle cx="101" cy="59" r="4" fill="#9FE7FF"/></g>`

const a57: Art = (p) => {
  let bras = ''
  for (let k = 0; k < 2; k++) {
    let d = ''
    for (let i = 0; i <= 40; i++) {
      const t = i / 40
      const a = k * Math.PI + t * 4.2
      const r = 4 + t * 62
      d += `${i ? 'L' : 'M'}${f(100 + Math.cos(a) * r)} ${f(68 + Math.sin(a) * r * 0.55)}`
    }
    bras += `<path d="${d}" stroke="${k ? '#8FB8FF' : '#FF9AD9'}" stroke-width="7" fill="none" opacity=".45" stroke-linecap="round"/><path d="${d}" stroke="#FFFFFF" stroke-width="1.6" fill="none" opacity=".5"/>`
  }
  return `${fond(p, ['#04051A', '#120F3A', '#241A5A'])}${etoiles(57, 90, 200, 135)}${lueur(p, 100, 68, 70, '#B48CFF', 0.35)}${bras}${lueur(p, 100, 68, 20, '#FFF2E0', 1)}${scint(57, 10, 30, 20, 140, 100, '#FFFFFF')}`
}

const a58: Art = (p) => {
  let sm = ''
  for (let i = 0; i < 8; i++) sm += `<rect x="-9" y="${-36 + i * 8}" width="18" height="3.4" rx="1.4" fill="#5F6474"/>`
  return `<defs>${G(p + 't', [[0, '#5A98FF'], [1, '#1C3C8E']], 0, 0, 1, 1)}<clipPath id="${p}c"><circle cx="150" cy="40" r="19"/></clipPath></defs>${fond(p, ['#02030A', '#141A40'])}${etoiles(58, 80, 200, 88)}<circle cx="150" cy="40" r="27" fill="#5A98FF" opacity=".12"/><circle cx="150" cy="40" r="19" fill="url(#${p}t)"/><g clip-path="url(#${p}c)"><path d="M136 30q6-6 12-2t6 8q-4 6-10 4t-8-10Z" fill="#46B474"/><path d="M153 44q6-3 10 1t-2 9q-5 2-8-3t0-7Z" fill="#46B474"/><path d="M134 47q10-3 22 1" stroke="#fff" stroke-width="2.2" fill="none" opacity=".7" stroke-linecap="round"/><path d="M146 26q8-2 16 2" stroke="#fff" stroke-width="1.8" fill="none" opacity=".6" stroke-linecap="round"/><circle cx="141" cy="48" r="20" fill="#02030A" opacity=".55"/></g>` +
    `<path d="M0 88Q50 79 100 85T200 81V135H0Z" fill="#A4A9B7"/><path d="M0 88Q50 79 100 85T200 81" fill="none" stroke="#D3D6DE" stroke-width="1.2"/><path d="M0 104Q60 95 120 101T200 99V135H0Z" fill="#9095A5"/><ellipse cx="34" cy="96" rx="13" ry="3.4" fill="#7E8394"/><ellipse cx="34" cy="97.2" rx="11" ry="2.2" fill="#9EA3B2"/><ellipse cx="168" cy="110" rx="18" ry="4.4" fill="#7B8091"/><ellipse cx="168" cy="111.6" rx="15.5" ry="2.8" fill="#9A9FAF"/><ellipse cx="150" cy="91" rx="7" ry="1.8" fill="#8A8FA0"/><g transform="translate(96 116) rotate(-10) scale(1 .5)"><path d="M-12 -40C-12 -52 12 -52 12 -40L13 22C13 36-13 36-13 22Z" fill="#7A7F90"/>${sm}<path d="M-12 -40C-12 -52 12 -52 12 -40" fill="none" stroke="#C0C4CF" stroke-width="2"/></g>`
}

const a59: Art = (p) =>
  `${fond(p, ['#020208', '#0B0A24', '#160F36'], 280)}${etoiles(59, 120, 200, 280)}<defs>${G(p + 'd', [[0, '#FFF6E0'], [0.4, '#FFB347'], [1, '#C2410C', 0]], 0, 0, 1, 0)}</defs>${lueur(p, 100, 140, 110, '#FF9A3A', 0.35)}` +
  `<g transform="translate(100 140)"><g class="ce-tourne" style="animation-duration:40s"><ellipse rx="86" ry="18" fill="none" stroke="url(#${p}d)" stroke-width="14" opacity=".9"/><ellipse rx="70" ry="12" fill="none" stroke="#FFF2D0" stroke-width="3" opacity=".7"/></g></g>` +
  `<path d="M40 140C40 90 70 70 100 70C130 70 160 90 160 140" stroke="#FFCF8A" stroke-width="5" fill="none" opacity=".55"/><circle cx="100" cy="140" r="28" fill="#000000"/><circle cx="100" cy="140" r="29.5" fill="none" stroke="#FFF2D0" stroke-width="1.5" opacity=".9"/><path d="M14 146C40 160 160 160 186 146" stroke="#FFD08A" stroke-width="8" fill="none" opacity=".85"/>`

const a60: Art = (p) => {
  const r = R(60)
  let neb = ''
  const cols = ['#FF6BD5', '#8F7BFF', '#4FC3FF', '#FFB443', '#FF5E7E']
  for (let i = 0; i < 26; i++) neb += `<circle cx="${f(30 + r() * 140)}" cy="${f(60 + r() * 160)}" r="${f(18 + r() * 40)}" fill="${cols[i % cols.length]}" opacity="${(0.08 + r() * 0.12).toFixed(2)}"/>`
  return `${fond(p, ['#05031A', '#120A36', '#1E0F48'], 280)}${etoiles(60, 140, 200, 280)}${neb}${rayons(100, 140, 24, 150, 3, '#FFFFFF', 0.16, true)}<g class="ce-pulse">${lueur(p, 100, 140, 60, '#FFF0F8', 0.9)}<circle cx="100" cy="140" r="9" fill="#FFFFFF"/></g><path d="M100 110V170M70 140H130" stroke="#FFFFFF" stroke-width="1.4" opacity=".8"/>${scint(60, 18, 10, 20, 180, 240, '#FFFFFF')}`
}

export const COSMOS: Record<number, Art> = { 46: a46, 47: a47, 48: a48, 49: a49, 50: a50, 51: a51, 52: a52, 53: a53, 54: a54, 55: a55, 56: a56, 57: a57, 58: a58, 59: a59, 60: a60 }
void braises
void nuage
