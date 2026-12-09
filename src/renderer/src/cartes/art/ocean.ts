// Série Océan (Calme) : turquoise, bleu profond, écume, sable.
import { type Art, f, G, RG, R, fond, soleil, crete, nuage, etoiles, lueur, vagues, oiseau, pleineLune, scint, braises } from './outils'

const CIEL = ['#7FD0E8', '#C9EEF3', '#F2FBFA']
const MER = (y: number, a = '#2FA3C4', b = '#0E5E86') => `<rect y="${y}" width="200" height="${135 - y}" fill="${b}"/><rect y="${y}" width="200" height="6" fill="${a}"/>`

const a31: Art = (p) => {
  let cotes = ''
  for (let i = 0; i < 9; i++) cotes += `<path d="M100 104L${f(100 + Math.cos(Math.PI + (i * Math.PI) / 8) * 30)} ${f(104 + Math.sin(Math.PI + (i * Math.PI) / 8) * 30)}" stroke="#E7B9A8" stroke-width="1.4"/>`
  return `${fond(p, ['#9ADCEB', '#E9F8F7'])}<rect y="62" width="200" height="16" fill="#46B3CC"/><path d="M0 78C40 72 80 80 120 74C160 68 180 76 200 72V135H0Z" fill="#EAD3A6"/><path d="M0 78C40 72 80 80 120 74C160 68 180 76 200 72" stroke="#FFFFFF" stroke-width="3" fill="none" opacity=".85"/><path d="M0 84C40 80 80 86 200 80V135H0Z" fill="#D9BD8C" opacity=".6"/>` +
    `<defs>${RG(p + 'na', [[0, '#FFF6F0'], [0.7, '#F8D5C8'], [1, '#EAB4A2']])}</defs><ellipse cx="100" cy="114" rx="34" ry="5" fill="#B99B6C" opacity=".5"/><path d="M70 104A30 30 0 0 1 130 104L108 116H92Z" fill="url(#${p}na)"/>${cotes}<path d="M92 116h16l-3 6h-10Z" fill="#E9B4A0"/><circle cx="150" cy="96" r="2" fill="#fff" opacity=".8"/><circle cx="156" cy="92" r="1.3" fill="#fff" opacity=".7"/>`
}

const a32: Art = (p) =>
  `${fond(p, ['#F6A48C', '#FFD2A8', '#FFEBCB'])}${soleil(p, 50, 70, 12)}${MER(74, '#F0A08C', '#2B6F98')}${vagues(32, 80, 132, 22, '#9FD3EA', 0.7)}` +
  `<g transform="rotate(-24 104 96)"><rect x="84" y="88" width="44" height="18" rx="8" fill="#5FB58A" opacity=".75"/><rect x="126" y="92" width="12" height="10" rx="2" fill="#5FB58A" opacity=".75"/><rect x="138" y="92.5" width="6" height="9" rx="1" fill="#B07A4E"/><path d="M92 92h26v10H92Z" fill="#F7EEDC"/><path d="M94 95h20M94 98h16" stroke="#B9A27A" stroke-width=".8"/><path d="M88 91h34" stroke="#fff" stroke-width="1.5" opacity=".6"/></g><path d="M70 112C90 106 120 110 140 104" stroke="#BEE6F5" stroke-width="1.6" fill="none"/>`

const a33: Art = (p) => {
  const r = R(33)
  let bulles = ''
  for (let i = 0; i < 12; i++) bulles += `<circle cx="${f(120 + r() * 50)}" cy="${f(10 + r() * 80)}" r="${f(1 + r() * 2.5)}" fill="none" stroke="#BFEFFF" stroke-width=".8"/>`
  return `${fond(p, ['#2DA6C9', '#0E5A86', '#06324F'])}${[30, 80, 140].map((x) => `<path d="M${x} 0L${x + 30} 0L${x + 70} 135L${x + 20} 135Z" fill="#BFF3FF" opacity=".08"/>`).join('')}<path d="M0 118C50 110 120 122 200 112V135H0Z" fill="#C7AE7E"/><path d="M20 135C24 116 18 104 24 92M30 135C34 120 30 110 36 100M176 135C172 118 180 108 174 96" stroke="#2F8F5E" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<g fill="#3A4A5C"><rect x="96" y="36" width="8" height="68" rx="3"/><circle cx="100" cy="32" r="9" fill="none" stroke="#3A4A5C" stroke-width="5"/><rect x="82" y="46" width="36" height="6" rx="3"/><path d="M68 92C70 110 88 120 100 120C112 120 130 110 132 92L124 96C120 108 110 112 100 112C90 112 80 108 76 96Z"/><path d="M62 88l10 2 -2 8ZM138 88l-10 2 2 8Z"/></g><path d="M100 23C110 10 120 14 128 6" stroke="#4E5E70" stroke-width="2" stroke-dasharray="4 3" fill="none"/>${bulles}`
}

const a34: Art = (p) =>
  `${fond(p, CIEL)}${nuage(50, 30, 14, '#FFFFFF', 0.9)}${nuage(160, 44, 10, '#FFFFFF', 0.8)}${MER(96)}${vagues(34, 100, 132, 20, '#BFEAF5', 0.8)}<path d="M0 100C30 96 60 102 90 98C120 94 160 102 200 97" stroke="#FFFFFF" stroke-width="2" fill="none"/>` +
  `<path d="M100 64C86 54 70 52 54 58C70 58 82 64 92 70ZM104 64C118 52 136 50 150 58C134 58 120 64 110 70Z" fill="#E7ECF2"/><path d="M54 58C62 56 70 56 76 58L70 62C64 60 60 60 54 58ZM150 58C142 56 134 56 128 58L134 62C140 60 144 60 150 58Z" fill="#3E4652"/><ellipse cx="102" cy="68" rx="13" ry="5" fill="#FFFFFF"/><circle cx="112" cy="65" r="4" fill="#FFFFFF"/><path d="M115 65l5 1 -5 1Z" fill="#F2A33A"/><circle cx="113" cy="64" r=".8" fill="#222"/>`

const a35: Art = (p) => {
  let tent = ''
  for (let i = 0; i < 7; i++) tent += `<path d="M${84 + i * 5} 74C${80 + i * 5} 90 ${92 + i * 5} 104 ${84 + i * 5} 124" stroke="#FFB0E0" stroke-width="${i % 2 ? 1 : 1.8}" fill="none" opacity=".75"/>`
  return `${fond(p, ['#0B3A66', '#06213F', '#020F22'])}${etoiles(35, 30, 200, 135, '#9FE7FF')}${lueur(p, 100, 62, 50, '#FF8FE0', 0.45)}${tent}<defs>${RG(p + 'me', [[0, '#FFE3F6'], [0.6, '#FF9AD9'], [1, '#C95AB8']])}</defs><path d="M72 74C72 50 86 40 100 40C114 40 128 50 128 74C120 70 112 76 100 74C88 76 80 70 72 74Z" fill="url(#${p}me)" opacity=".92"/><path d="M84 52C88 46 96 44 100 44" stroke="#fff" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>${braises(35, 10, 20, 60, 160, 70, ['#9FE7FF'])}`
}

const a36: Art = (p) =>
  `${fond(p, ['#8FD3E8', '#DFF5F6'])}<rect y="56" width="200" height="14" fill="#3FA9C8"/><path d="M0 70H200V135H0Z" fill="#D7C39A"/><path d="M30 100C30 80 70 74 100 78C140 82 176 86 176 104C176 122 130 128 100 126C60 124 30 118 30 100Z" fill="#6F6A72"/><path d="M40 98C46 86 80 82 100 84" stroke="#8E8A92" stroke-width="2" fill="none"/>` +
  `<ellipse cx="66" cy="104" rx="16" ry="5" fill="#9FDBEA"/><ellipse cx="150" cy="110" rx="12" ry="4" fill="#9FDBEA"/><ellipse cx="66" cy="103" rx="8" ry="1.5" fill="#fff" opacity=".6"/>` +
  `<g transform="translate(112 98)">${[0, 1, 2, 3, 4].map((i) => `<path d="M0 0C3 -4 3 -12 0 -18C-3 -12 -3 -4 0 0Z" fill="#F2803A" transform="rotate(${i * 72}) scale(1.1)"/>`).join('')}<circle r="4" fill="#E86F2C"/>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${f(Math.sin((i * 72 * Math.PI) / 180) * 9)}" cy="${f(-Math.cos((i * 72 * Math.PI) / 180) * 9)}" r=".9" fill="#FFD2A8"/>`).join('')}</g>`

const a37: Art = (p) => {
  let ecailles = ''
  for (let i = 0; i < 6; i++) ecailles += `<path d="M${84 + (i % 3) * 11} ${58 + Math.floor(i / 3) * 10}l5 -4 6 4 -1 6 -5 3 -6 -3Z" fill="#7FA05A" stroke="#4C6A34" stroke-width=".8"/>`
  return `${fond(p, ['#3CC3D9', '#127CA6', '#0A4F78'])}${[20, 70, 130].map((x) => `<path d="M${x} 0L${x + 26} 0L${x + 60} 135L${x + 14} 135Z" fill="#E6FBFF" opacity=".1"/>`).join('')}` +
    `<path d="M70 58C66 48 56 40 42 42C52 48 58 56 66 64Z" fill="#9BBF7A"/><path d="M128 58C138 52 150 52 158 58C148 60 140 64 132 68Z" fill="#9BBF7A"/><path d="M76 76C68 82 60 92 58 102C66 96 74 90 82 82ZM122 76C130 84 136 92 138 100C130 94 124 88 118 82Z" fill="#8DB36C"/>` +
    `<ellipse cx="100" cy="66" rx="30" ry="18" fill="#5E7F44"/>${ecailles}<path d="M128 62C136 58 146 58 150 64C146 70 136 70 128 68Z" fill="#A9C98A"/><circle cx="143" cy="62" r="1.3" fill="#1E2A16"/>${braises(37, 8, 140, 30, 40, 40, ['#DFF8FF'])}`
}

const a38: Art = (p) =>
  `${fond(p, ['#E56F8A', '#F9A97E', '#FFE2B0'])}${soleil(p, 140, 84, 16)}${MER(84, '#F7A27E', '#264D80')}<g fill="#FFD9A0" opacity=".7"><rect x="126" y="90" width="28" height="1.6"/><rect x="130" y="96" width="20" height="1.4"/><rect x="134" y="102" width="12" height="1.2"/></g>${vagues(38, 92, 132, 18, '#F7B79A', 0.5)}` +
  `<path d="M70 92H114L108 100H76Z" fill="#3B2A3A"/><path d="M92 90V38" stroke="#3B2A3A" stroke-width="1.6"/><path d="M93 40L118 88H93Z" fill="#FFF7EE"/><path d="M91 46L72 88H91Z" fill="#F3E6DA"/><path d="M93 40l-6 -3" stroke="#E5484D" stroke-width="2"/>${oiseau(40, 40, 2.4, '#6B3550')}`

const a39: Art = (p) => {
  const dauph = (x: number, y: number, s: number, a: number) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M-30 4C-20 -10 10 -14 28 -4C32 -2 36 0 38 2C34 4 30 4 26 4C14 10 -10 12 -30 4Z" fill="#5C8DB8"/><path d="M-30 4C-20 8 0 10 20 6C10 12 -14 12 -30 4Z" fill="#DDEBF5"/><path d="M-4 -10L2 -22L8 -9Z" fill="#4C7CA8"/><path d="M-30 4L-40 -4M-30 4L-38 12" stroke="#4C7CA8" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="-2" r="1.2" fill="#14233A"/></g>`
  return `${fond(p, ['#5ABEE6', '#BDE9F5'])}${MER(92)}${vagues(39, 96, 132, 18, '#BFEAF5', 0.8)}${dauph(70, 70, 1, -28)}${dauph(132, 62, 0.85, 22)}<g fill="#FFFFFF" opacity=".85">${[[44, 94], [52, 90], [150, 92], [160, 88], [92, 96]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/>`).join('')}</g><path d="M30 96q10 -8 20 0M140 96q10 -8 22 0" stroke="#fff" stroke-width="2" fill="none"/>`
}

const a40: Art = (p) =>
  `${fond(p, ['#5FC6E8', '#C9F0F5'])}${soleil(p, 160, 30, 10)}${nuage(50, 34, 12, '#FFFFFF', 0.9)}<rect y="80" width="200" height="55" fill="#2DC3C6"/><rect y="80" width="200" height="4" fill="#7FE3E0"/><ellipse cx="100" cy="94" rx="56" ry="12" fill="#7FE3D6"/><ellipse cx="100" cy="92" rx="40" ry="8" fill="#F4E2B4"/>` +
  `<path d="M100 92C98 76 104 60 112 48" stroke="#8A5A3C" stroke-width="3.4" fill="none" stroke-linecap="round"/>${[[-50, 22], [-15, 26], [20, 24], [60, 20], [100, 18]].map(([a, l]) => `<path d="M112 48c${f(Math.cos((a * Math.PI) / 180) * l * 0.6)} ${f(-8)} ${f(Math.cos((a * Math.PI) / 180) * l)} ${f(Math.sin((a * Math.PI) / 180) * l * 0.4 + 4)} ${f(Math.cos((a * Math.PI) / 180) * l)} ${f(Math.sin((a * Math.PI) / 180) * l * 0.4 + 10)}" stroke="#3E9A5A" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}<circle cx="110" cy="52" r="2.5" fill="#6B4A2E"/>${vagues(40, 104, 132, 14, '#FFFFFF', 0.6)}`

const a41: Art = (p) => {
  let bandes = ''
  for (let i = 0; i < 5; i++) bandes += `<rect x="60" y="${44 + i * 12}" width="40" height="12" fill="${i % 2 ? '#F4F1EA' : '#E23B4A'}"/>`
  return `<defs>${G(p + 'b', [[0, '#FFF0B0', 0.85], [1, '#FFF0B0', 0]], 1, 0, 0, 0)}${G(p + 'c', [[0, '#FFF0B0', 0.8], [1, '#FFF0B0', 0]], 0, 0, 1, 0)}<clipPath id="${p}t"><path d="M71 104L74.5 44H85.5L89 104Z"/></clipPath></defs>${fond(p, ['#0A1431', '#26457F'])}${etoiles(41, 45, 200, 92)}<circle cx="164" cy="24" r="9" fill="#FFF3CF"/><circle cx="168" cy="21" r="8" fill="#0F1C3E"/><path d="M80 34L0 6L0 64Z" fill="url(#${p}b)"/><path d="M80 34L200 20L200 48Z" fill="url(#${p}c)" opacity=".4"/><rect y="98" width="200" height="37" fill="#0D2350"/>${vagues(41, 101, 133, 16, '#4E79C4', 0.75)}` +
    `<g fill="#FFF0C0" opacity=".5"><rect x="158" y="103" width="12" height="1.4" rx=".7"/><rect x="160" y="109" width="8" height="1.3" rx=".6"/><rect x="161" y="115" width="5" height="1.2" rx=".6"/></g><path d="M42 135L54 108L68 99L92 102L106 113L114 135Z" fill="#131B35"/><path d="M54 108L68 99L92 102L106 113" fill="none" stroke="#3B4C82" stroke-width="1.4" stroke-linejoin="round"/><g clip-path="url(#${p}t)">${bandes}<rect x="81" y="40" width="10" height="70" fill="#000" opacity=".2"/></g><rect x="77.5" y="94" width="5" height="10" rx="2.5" fill="#2A2F45"/><circle cx="80" cy="34" r="15" fill="#FFE7A8" opacity=".3"/><rect x="70.5" y="40" width="19" height="4" rx="1" fill="#2A2F45"/><rect x="75" y="29" width="10" height="11" rx="1" fill="#FFE49A"/><path d="M75 29V40M80 29V40M85 29V40" stroke="#C9A64A" stroke-width=".8"/><path d="M72.5 29.5L80 21L87.5 29.5Z" fill="#B3242F"/>`
}

const a42: Art = (p) => {
  const r = R(42)
  let poissons = ''
  for (let i = 0; i < 14; i++) {
    const x = 110 + r() * 80
    const y = 20 + r() * 40
    poissons += `<path d="M${f(x)} ${f(y)}q4 -3 8 0q-4 3 -8 0Zl-3 -2v4Z" fill="#FFD25A"/>`
  }
  return `${fond(p, ['#38C4DA', '#1384AE', '#0B5C87'])}${[30, 100].map((x) => `<path d="M${x} 0L${x + 30} 0L${x + 70} 135L${x + 20} 135Z" fill="#E6FBFF" opacity=".08"/>`).join('')}${poissons}<path d="M0 120C60 112 140 118 200 110V135H0Z" fill="#E7C99A"/>` +
    `<g stroke="#FF7A6B" stroke-width="4" stroke-linecap="round" fill="none"><path d="M40 122V96M40 108L30 92M40 104L50 88M30 92L26 84M50 88L56 82"/></g><ellipse cx="96" cy="116" rx="18" ry="12" fill="#C59BE8"/><path d="M82 114q6 -6 12 0t12 0M84 120q6 -4 12 0t10 0" stroke="#A27BD1" stroke-width="1.4" fill="none"/>` +
    `<path d="M140 124C136 100 150 84 162 76C158 92 166 104 160 124Z" fill="#FFB347"/><path d="M162 124C166 104 180 96 192 94C184 104 184 114 176 124Z" fill="#F2803A"/><g stroke="#4FC08D" stroke-width="3" fill="none" stroke-linecap="round"><path d="M118 124C114 110 122 100 116 88M126 124C130 112 124 104 130 94"/></g>`
}

const a43: Art = (p) =>
  `${fond(p, ['#0A3A5C', '#052238', '#02101E'])}${lueur(p, 150, 100, 46, '#FFD27A', 0.55)}<path d="M100 135L130 96L196 90L200 135Z" fill="#3A2B22"/><path d="M130 96L196 90L186 104L136 110Z" fill="#4E3A2C"/>${[0, 1, 2, 3].map((i) => `<path d="M${136 + i * 14} 100V128" stroke="#2A1E17" stroke-width="2"/>`).join('')}<rect x="146" y="112" width="18" height="12" rx="2" fill="#8A5A2C"/><path d="M146 112h18v4h-18Z" fill="#B8862C"/>` +
  `<path d="M0 126C50 120 100 128 200 122V135H0Z" fill="#20303A"/>` +
  `<g><rect x="56" y="76" width="30" height="34" rx="8" fill="#6E7C6A"/><path d="M58 110l-4 16h10l4-16ZM74 110l2 16h10l-2-16Z" fill="#5C6A58"/><circle cx="71" cy="62" r="17" fill="#C9963E"/><circle cx="71" cy="62" r="17" fill="none" stroke="#8A6424" stroke-width="2"/><circle cx="75" cy="62" r="8" fill="#9FE7FF" opacity=".85"/><circle cx="75" cy="62" r="8" fill="none" stroke="#8A6424" stroke-width="2.4"/><circle cx="59" cy="58" r="3.4" fill="#9FE7FF" opacity=".7"/><path d="M86 84l20 -6" stroke="#6E7C6A" stroke-width="6" stroke-linecap="round"/></g><path d="M64 46C60 30 66 14 60 0" stroke="#3A4A5A" stroke-width="2" fill="none"/>${braises(43, 10, 50, 10, 60, 60, ['#9FE7FF'])}`

const a44: Art = (p) =>
  `<defs>${G(p + 's', [[0, '#7FC8EE'], [1, '#E4F6FB']])}${G(p + 'v', [[0, '#5DC6E8'], [0.6, '#1574B0'], [1, '#0A3D6E']])}</defs><rect width="200" height="280" fill="url(#${p}s)"/>${soleil(p, 46, 50, 14, '#FFFBEA', '#FFF0C0')}${nuage(150, 40, 14, '#FFFFFF', 0.85)}` +
  `<path d="M-10 280V170C10 110 70 70 130 74C176 78 204 110 196 148C190 172 168 182 150 172C164 164 168 146 156 134C140 118 110 124 96 146C84 166 92 200 120 220C150 240 190 236 210 226V280Z" fill="url(#${p}v)"/>` +
  `<path d="M130 74C176 78 204 110 196 148C190 172 168 182 150 172C164 164 168 146 156 134" stroke="#FFFFFF" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${f(184 + Math.cos(i) * 10)}" cy="${f(150 + i * 5)}" r="${f(3 - i * 0.3)}" fill="#fff"/>`).join('')}` +
  `<path d="M-10 200C40 190 70 210 110 224C140 234 180 236 210 228" stroke="#BFEFFF" stroke-width="2" fill="none" opacity=".6"/><path d="M104 168l14 -4 -2 3Z" fill="#E5484D"/><path d="M110 166l1 -10M111 156l-4 4M111 156l4 3" stroke="#14233A" stroke-width="1.6" stroke-linecap="round"/><circle cx="111" cy="153" r="1.8" fill="#14233A"/>${braises(44, 12, 150, 120, 50, 60, ['#FFFFFF'])}`

const a45: Art = (p) =>
  `${fond(p, ['#060B2A', '#152A6A', '#2D4F96'], 280)}${etoiles(45, 110, 200, 200)}${pleineLune(p, 156, 46, 14)}<rect y="214" width="200" height="66" fill="#0E214A"/>${vagues(45, 220, 276, 26, '#5E8BD6', 0.6)}` +
  `<g class="ce-pl1"><path d="M18 130C40 104 96 96 138 112C160 120 172 134 168 146C150 140 128 148 104 150C70 152 40 148 18 130Z" fill="#3F6FC0"/><path d="M30 136C60 146 110 150 166 144C150 154 110 162 80 158C56 156 40 148 30 136Z" fill="#CFE0FF"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${60 + i * 16} ${148 + (i % 2)}l6 6" stroke="#9FB8E8" stroke-width="1.2"/>`).join('')}<path d="M18 130C8 120 2 112 -4 100C6 108 14 116 20 122C16 112 16 100 20 92C24 104 26 116 26 128Z" fill="#3F6FC0"/><path d="M96 140C92 154 80 164 70 168C80 160 86 150 88 140Z" fill="#335EAE"/><circle cx="148" cy="128" r="2" fill="#0B1838"/><path d="M152 106C150 96 156 88 162 84" stroke="#BFEFFF" stroke-width="1.4" fill="none" stroke-dasharray="2 3"/></g>${scint(45, 16, 0, 90, 60, 80, '#E6F0FF')}`

export const OCEAN: Record<number, Art> = { 31: a31, 32: a32, 33: a33, 34: a34, 35: a35, 36: a36, 37: a37, 38: a38, 39: a39, 40: a40, 41: a41, 42: a42, 43: a43, 44: a44, 45: a45 }
void crete
void oiseau
void CIEL
