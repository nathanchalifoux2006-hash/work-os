// Série Éclat (booster brillant uniquement) : fonds sombres, cristal, lumière arc-en-ciel. Toutes en pleine illustration.
import { type Art, f, G, RG, R, fond, crete, etoiles, lueur, pleineLune, scint, rayons, braises, plume, aurore, artifice, sapin, personne } from './outils'

const NUIT = ['#04061A', '#0C1238', '#1A1650']
const ARC = ['#FF5E7E', '#FFB443', '#FFF06A', '#5CF0A0', '#4FC3FF', '#8F7BFF']

const a123: Art = (p) =>
  `${fond(p, ['#06081E', '#121638'], 280)}${etoiles(123, 40, 200, 280)}<defs>${G(p + 'v', [[0, '#E6F4FF', 0.5], [1, '#9FD8FF', 0.15]], 0, 0, 1, 1)}</defs><path d="M0 120L96 146" stroke="#FFFFFF" stroke-width="4"/>${lueur(p, 0, 120, 30, '#FFFFFF', 0.6)}` +
  `${ARC.map((c, i) => `<path d="M112 148L200 ${150 + i * 16}L200 ${164 + i * 16}Z" fill="${c}" opacity=".8"/>`).join('')}<path d="M100 96L136 168H64Z" fill="url(#${p}v)" stroke="#E6F8FF" stroke-width="2"/><path d="M100 96L112 168" stroke="#FFFFFF" stroke-width="1" opacity=".6"/>${scint(123, 14, 20, 40, 160, 200)}`

const a124: Art = (p) => {
  const cristal = (x: number, y: number, h: number, w: number, a: number, c1: string, c2: string) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M${-w} 0L${-w} ${-h}L0 ${-h - w * 1.4}L0 0Z" fill="${c1}"/><path d="M0 0L0 ${-h - w * 1.4}L${w} ${-h}L${w} 0Z" fill="${c2}"/><path d="M0 ${-h - w * 1.4}V0" stroke="#FFFFFF" stroke-width=".8" opacity=".6"/></g>`
  return `${fond(p, ['#0A0614', '#1E1036', '#2E1A4A'], 280)}${lueur(p, 100, 190, 100, '#B48CFF', 0.4)}<path d="M0 0H60C40 40 30 80 0 100ZM200 0H140C160 50 170 90 200 110Z" fill="#160C24"/><path d="M0 230C50 220 150 224 200 218V280H0Z" fill="#1A1028"/>` +
    `${cristal(70, 236, 60, 12, -20, '#8A5AE8', '#C9A8FF')}${cristal(130, 238, 70, 13, 18, '#7A4AD8', '#B898FF')}${cristal(100, 240, 110, 18, 0, '#9A6AF8', '#DCC8FF')}${cristal(48, 240, 30, 8, -40, '#6A3AC8', '#A888F0')}${cristal(154, 240, 36, 9, 38, '#6A3AC8', '#A888F0')}${scint(124, 18, 30, 100, 140, 150, '#F4ECFF')}`
}

const a125: Art = (p) =>
  `${fond(p, ['#020206', '#0A0A1A', '#14142A'], 280)}${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="100" cy="216" rx="${16 + i * 18}" ry="${4 + i * 4.5}" fill="none" stroke="#FFD36A" stroke-width="${2 - i * 0.3}" opacity="${(0.9 - i * 0.17).toFixed(2)}"/>`).join('')}${lueur(p, 100, 216, 60, '#FFC24A', 0.35)}` +
  `<defs>${RG(p + 'g', [[0, '#FFFBE0'], [0.5, '#FFD36A'], [1, '#C98A1E']])}</defs><path d="M100 86C112 110 120 124 120 136C120 148 111 156 100 156C89 156 80 148 80 136C80 124 88 110 100 86Z" fill="url(#${p}g)"/><ellipse cx="93" cy="134" rx="4" ry="7" fill="#FFFFFF" opacity=".7"/>${lueur(p, 100, 130, 40, '#FFD36A', 0.4)}<g fill="#FFD36A">${[[80, 200], [120, 198], [94, 194], [108, 202]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/>`).join('')}</g>${scint(125, 10, 30, 60, 140, 200, '#FFF2C0')}`

const a126: Art = (p) =>
  `${fond(p, ['#040A1A', '#0C1A30', '#143040'], 280)}${etoiles(126, 60, 200, 140)}<rect y="190" width="200" height="90" fill="#08141E"/><g stroke="#1E3A2E" stroke-width="3" stroke-linecap="round">${[20, 30, 40, 160, 172, 184].map((x, i) => `<path d="M${x} 280C${x + 2} 240 ${x - 4} 210 ${x + (i % 2 ? 6 : -6)} 170"/>`).join('')}</g>` +
  `${lueur(p, 100, 120, 70, '#FFD36A', 0.55)}<g class="ce-pl1"><ellipse cx="94" cy="114" rx="8" ry="4" fill="#E6F4FF" opacity=".7" transform="rotate(-30 94 114)"/><ellipse cx="106" cy="114" rx="8" ry="4" fill="#E6F4FF" opacity=".7" transform="rotate(30 106 114)"/><ellipse cx="100" cy="122" rx="5" ry="9" fill="#FFD36A"/><circle cx="100" cy="112" r="3.4" fill="#3A2A14"/></g>${lueur(p, 100, 236, 40, '#FFD36A', 0.4)}<ellipse cx="100" cy="236" rx="6" ry="2" fill="#FFE9A0" opacity=".8"/>${scint(126, 14, 10, 40, 180, 150, '#FFF2C0')}`

const a127: Art = (p) => {
  let rosace = ''
  const cols = ['#E5484D', '#2F6BFF', '#F7C531', '#3BB273', '#8F7BFF', '#FF8A3A']
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    rosace += `<path d="M100 110L${f(100 + Math.cos(a - 0.26) * 62)} ${f(110 + Math.sin(a - 0.26) * 62)}A62 62 0 0 1 ${f(100 + Math.cos(a + 0.26) * 62)} ${f(110 + Math.sin(a + 0.26) * 62)}Z" fill="${cols[i % 6]}" opacity=".85" stroke="#1A1424" stroke-width="2.4"/>`
  }
  return `${fond(p, ['#120E1E', '#241C34'], 280)}${rosace}<circle cx="100" cy="110" r="62" fill="none" stroke="#1A1424" stroke-width="5"/><circle cx="100" cy="110" r="20" fill="#FFE08A" stroke="#1A1424" stroke-width="3"/>${lueur(p, 100, 110, 80, '#FFFFFF', 0.3)}` +
    `${ARC.map((c, i) => `<path d="M${70 + i * 10} 160L${40 + i * 22} 280H${58 + i * 22}L${78 + i * 10} 160Z" fill="${c}" opacity=".18"/>`).join('')}<path d="M0 260H200V280H0Z" fill="#0E0A16"/>${scint(127, 12, 20, 20, 160, 240)}`
}

const a128: Art = (p) =>
  `${fond(p, ['#050818', '#101A40', '#1E2A5A'], 280)}${etoiles(128, 50, 200, 200)}${artifice(60, 80, 34, '#FF6BD5', 18)}${artifice(140, 60, 40, '#FFE07A', 20)}${artifice(110, 130, 26, '#5CF0E8', 14)}${artifice(36, 150, 20, '#FFB443', 12)}${artifice(170, 140, 22, '#8F7BFF', 12)}` +
  `${[[60, 80, '#FF6BD5'], [140, 60, '#FFE07A'], [110, 130, '#5CF0E8']].map(([x, y, c]) => lueur(p, x as number, y as number, 40, c as string, 0.25)).join('')}<path d="M0 280V230H14V214H26V230H40V200H56V230H70V218H84V240H100V206H118V236H132V222H150V242H164V210H182V230H200V280Z" fill="#0A0E24"/><g fill="#FFD36A">${[[18, 222], [46, 210], [60, 236], [104, 214], [122, 240], [168, 222], [186, 236]].map(([x, y]) => `<rect x="${x}" y="${y}" width="3" height="3"/>`).join('')}</g>`

const a129: Art = (p) =>
  `${fond(p, ['#0A0E24', '#1E2A50', '#3A4A7A'], 280)}${etoiles(129, 60, 200, 140)}<defs>${RG(p + 'n', [[0, '#FFFFFF'], [0.5, '#F4E6FF'], [0.8, '#D6F0FF'], [1, '#FFD6EC']])}</defs>${lueur(p, 100, 100, 90, '#E6DCFF', 0.4)}<circle cx="100" cy="100" r="48" fill="url(#${p}n)"/><circle cx="84" cy="88" r="8" fill="#C8B8E8" opacity=".3"/><circle cx="114" cy="112" r="6" fill="#B8D8F0" opacity=".3"/>` +
  `<rect y="180" width="200" height="100" fill="#141E3A"/><path d="M80 180L60 280H140L120 180Z" fill="#E6E8FF" opacity=".15"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${f(86 - i * 3)}" y="${186 + i * 13}" width="${f(28 + i * 6)}" height="2" rx="1" fill="#F4F0FF" opacity="${(0.7 - i * 0.07).toFixed(2)}"/>`).join('')}${scint(129, 12, 20, 160, 160, 110, '#FFFFFF')}`

const a130: Art = (p) => {
  let tent = ''
  for (let i = 0; i < 9; i++) tent += `<path d="M${72 + i * 7} 140C${66 + i * 7} 170 ${84 + i * 7} 200 ${72 + i * 7} 240" stroke="${ARC[i % 6]}" stroke-width="${i % 2 ? 1.2 : 2.2}" fill="none" opacity=".75"/>`
  return `${fond(p, ['#020814', '#061830', '#0A2444'], 280)}${braises(130, 20, 0, 100, 200, 180, ['#9FE7FF', '#FFFFFF'])}${lueur(p, 100, 120, 80, '#FF9AD9', 0.35)}${tent}<defs>${G(p + 'm', ARC.map((c, i) => [i / 5, c] as [number, string]), 0, 0, 1, 0)}</defs>` +
    `<g class="ce-pl1"><path d="M62 140C62 100 82 84 100 84C118 84 138 100 138 140C126 134 114 142 100 138C86 142 74 134 62 140Z" fill="url(#${p}m)" opacity=".9"/><path d="M76 108C82 98 92 94 100 94" stroke="#FFFFFF" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/></g>`
}

const a131: Art = (p) => {
  let queue = ''
  for (let i = 0; i < 15; i++) {
    const a = -150 + i * (120 / 14)
    const rad = (a * Math.PI) / 180
    const x = 100 + Math.cos(rad) * 92
    const y = 190 + Math.sin(rad) * 92
    queue += `<path d="M100 190L${f(x)} ${f(y)}" stroke="#2E8A6A" stroke-width="1.6"/>${lueur(p, x, y, 12, '#5CF0E8', 0.5)}<circle cx="${f(x)}" cy="${f(y)}" r="7" fill="#1E6AB8"/><circle cx="${f(x)}" cy="${f(y)}" r="4" fill="#5CF0A0"/><circle cx="${f(x)}" cy="${f(y)}" r="2" fill="#14143A"/>`
  }
  return `${fond(p, ['#04101A', '#0A2030', '#0E3040'], 280)}${queue}<g class="ce-pl1"><path d="M92 250C88 230 90 210 96 196C98 186 96 176 100 168C104 160 112 162 110 172L106 182C108 200 110 224 106 250Z" fill="#2F6BFF"/><path d="M96 196C102 200 106 210 106 220" stroke="#5CF0E8" stroke-width="2" fill="none"/><circle cx="104" cy="166" r="5" fill="#2F6BFF"/><path d="M108 166l6 2 -6 2Z" fill="#F2C24A"/><circle cx="105" cy="165" r="1" fill="#FFFFFF"/>${[0, 1, 2].map((i) => `<path d="M${102 + i * 2} 160l${-2 + i * 2} -8" stroke="#5CF0E8" stroke-width="1"/><circle cx="${100 + i * 4}" cy="151" r="1.6" fill="#5CF0E8"/>`).join('')}</g>${scint(131, 14, 10, 60, 180, 160, '#E6FFF8')}`
}

const a132: Art = (p) => {
  const koi = (a: number) => `<g transform="rotate(${a} 100 140)"><path d="M100 76C120 76 134 90 136 108C130 100 120 96 110 98C102 100 96 94 100 76Z" fill="url(#${p}k)"/><path d="M100 76C94 80 92 88 96 94C88 88 84 80 88 74Z" fill="#FFF0C0"/><path d="M136 108l12 6 -4 -12ZM136 108l6 12 4 -6Z" fill="#FFD36A" opacity=".85"/><circle cx="104" cy="82" r="1.4" fill="#3A2A14"/><path d="M114 86C118 88 122 92 124 96" stroke="#FFFFFF" stroke-width="1.4" fill="none" opacity=".7"/></g>`
  return `${fond(p, ['#020A14', '#06182A', '#0A2238'], 280)}<defs>${G(p + 'k', [[0, '#FFF6D0'], [0.5, '#FFC24A'], [1, '#E5862B']], 0, 0, 1, 1)}</defs>${lueur(p, 100, 140, 90, '#FFC24A', 0.3)}${[0, 1, 2].map((i) => `<circle cx="100" cy="140" r="${60 + i * 22}" fill="none" stroke="#2A5A7A" stroke-width="1" opacity="${(0.6 - i * 0.18).toFixed(2)}"/>`).join('')}` +
    `<g class="ce-tourne" style="transform-origin:100px 140px;animation-duration:60s">${koi(0)}${koi(180)}</g>${[[30, 50, 16], [170, 230, 20], [160, 40, 12], [36, 240, 14]].map(([x, y, r]) => `<path d="M${x} ${y}m${-r} 0a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0M${x} ${y}l${r} -4" fill="#2E8A5A" stroke="#1E6A44" stroke-width="1"/>`).join('')}${scint(132, 10, 20, 40, 160, 200, '#FFF2C0')}`
}

const a133: Art = (p) =>
  `${fond(p, ['#020614', '#081A34', '#10284A'], 280)}${etoiles(133, 90, 200, 160)}${aurore(p, 20, 140, ['#5CF0A0', '#8F7BFF'], 5)}<path d="M0 200L40 160L70 186L110 150L150 184L180 166L200 180V280H0Z" fill="#14203A"/><path d="M110 150L150 184L130 184ZM40 160L70 186L54 186Z" fill="#E6F0FF" opacity=".7"/>` +
  `<rect y="206" width="200" height="74" fill="#1A2E4A"/><path d="M0 206H200" stroke="#9FD8FF" stroke-width="1" opacity=".6"/><g opacity=".35"><path d="M20 216h40M90 230h60M30 250h50M120 260h50" stroke="#5CF0A0" stroke-width="2"/></g>${sapin(20, 208, 26, '#0A1424')}${sapin(184, 208, 30, '#0A1424')}`

const a134: Art = (p) =>
  `${fond(p, ['#05060F', '#10122A'], 280)}${rayons(100, 140, 24, 160, 3, '#FFFFFF', 0.12, true)}${lueur(p, 100, 140, 80, '#BFE8FF', 0.35)}` +
  `<g class="ce-pl1"><path d="M60 120L80 100H120L140 120L100 180Z" fill="#CFEFFF"/><path d="M60 120H140L100 180Z" fill="#9FD8F8"/><path d="M80 100L90 120L100 100L110 120L120 100" fill="none" stroke="#FFFFFF" stroke-width="1"/><path d="M60 120L90 120L100 180ZM110 120L140 120L100 180Z" fill="#7FC8F0"/><path d="M90 120L100 100L110 120Z" fill="#FFFFFF"/><path d="M60 120L80 100L90 120Z" fill="#E6F8FF"/><path d="M90 120L100 180L110 120Z" fill="#B8E4FF"/></g>` +
  `${ARC.map((c, i) => `<path d="M140 120L200 ${96 + i * 8}" stroke="${c}" stroke-width="2" opacity=".6"/>`).join('')}${scint(134, 22, 10, 30, 180, 230)}`

const a135: Art = (p) => {
  let trainees = ''
  for (let i = 0; i < 8; i++) trainees += `<circle cx="100" cy="60" r="${30 + i * 18}" fill="none" stroke="#BFD0FF" stroke-width=".8" stroke-dasharray="${8 + i * 6} ${30 + i * 10}" opacity=".45"/>`
  return `${fond(p, ['#030616', '#0E1640', '#1E2A6A'], 280)}${trainees}<path d="M100 26V94M66 60H134" stroke="#FFFFFF" stroke-width="1.6"/><path d="M100 36V84M76 60H124" stroke="#FFFFFF" stroke-width="4" opacity=".4"/>${lueur(p, 100, 60, 30, '#E6EEFF', 0.9)}<circle cx="100" cy="60" r="4" fill="#FFFFFF"/>` +
    `<path d="M0 230C40 200 100 196 140 210C170 220 190 216 200 210V280H0Z" fill="#E6EEFA"/><path d="M0 248C60 236 140 244 200 236V280H0Z" fill="#C9D6EE"/>${personne(120, 214, 1.5, '#141A3A', 'marche')}${lueur(p, 128, 202, 14, '#FFD36A', 0.8)}<circle cx="128" cy="202" r="2.4" fill="#FFE9A0"/><path d="M118 196l10 6" stroke="#141A3A" stroke-width="1.4"/>`
}

const a136: Art = (p) =>
  `<defs>${G(p + 's', [[0, '#2A2A6A'], [0.5, '#C26AA8'], [0.8, '#FFB08A'], [1, '#FFD8B0']])}</defs><rect width="200" height="280" fill="url(#${p}s)"/>${etoiles(136, 30, 200, 80)}${lueur(p, 100, 176, 70, '#FFC48A', 0.7)}<circle cx="100" cy="178" r="16" fill="#FFF0D0"/>` +
  `<path d="M0 180L30 120L50 140L80 100L110 150L130 130L160 160L180 128L200 150V184H0Z" fill="#F4C6D8"/><path d="M80 100L110 150H90ZM30 120L50 140H38ZM180 128L200 150H186Z" fill="#E09AC0"/><rect y="182" width="200" height="98" fill="#3A3E7A"/><path d="M92 182L70 280H130L108 182Z" fill="#FFD0A8" opacity=".4"/>` +
  `${[[30, 210, 20], [150, 230, 26], [70, 250, 16]].map(([x, y, w]) => `<path d="M${x - w} ${y}L${x - w + 6} ${y - 6}H${x + w - 4}L${x + w} ${y}Z" fill="#F4F0FF"/>`).join('')}${scint(136, 10, 20, 180, 160, 90, '#FFF0F8')}`

const a137: Art = (p) => {
  const bois = (dir: number) => `<path d="M${100 + dir * 6} 92L${100 + dir * 20} 60L${100 + dir * 14} 40L${100 + dir * 30} 24L${100 + dir * 26} 50L${100 + dir * 44} 40L${100 + dir * 34} 64L${100 + dir * 18} 70Z" fill="url(#${p}c)" stroke="#E6FBFF" stroke-width="1"/>`
  return `${fond(p, ['#04102A', '#0A2450', '#123A70'], 280)}${etoiles(137, 50, 200, 120)}${[16, 40, 164, 188].map((x, i) => sapin(x, 250, 100 + (i % 2) * 30, '#0A1E3E')).join('')}<rect y="240" width="200" height="40" fill="#0E2246"/>` +
    `<defs>${G(p + 'c', [[0, '#FFFFFF'], [0.5, '#9FF0FF'], [1, '#4FA8FF']], 0, 0, 1, 1)}</defs>${lueur(p, 100, 120, 80, '#7FE3FF', 0.35)}<g class="ce-pl1">${bois(-1)}${bois(1)}` +
    `<path d="M70 242L74 200C64 196 60 180 66 168C72 156 86 150 96 146L92 120C92 108 98 98 104 98C110 98 114 106 112 116L108 146C124 152 140 162 142 178C144 192 136 200 126 202L130 242H122L116 206H82L78 242Z" fill="#DCEFFF" opacity=".92"/><path d="M104 98C110 98 114 106 112 116L108 140" stroke="#FFFFFF" stroke-width="1.4" fill="none"/><circle cx="106" cy="110" r="1.4" fill="#123A70"/></g>${scint(137, 16, 20, 20, 160, 200, '#E6FBFF')}`
}

const a138: Art = (p) =>
  `${fond(p, ['#020814', '#071C34', '#0C2A4A'], 280)}${etoiles(138, 60, 200, 140)}${aurore(p, 10, 150, ['#5CF0A0', '#FF6BD5'], 5)}<rect y="214" width="200" height="66" fill="#0A1A30"/>` +
  `<g class="ce-pl1"><path d="M60 214C50 180 64 140 96 118C120 102 150 104 160 116C150 118 140 126 136 138C150 134 160 140 162 152C146 150 132 156 124 168C112 186 104 202 102 214Z" fill="#2E4A7A"/><path d="M96 118C120 102 150 104 160 116" stroke="#9FD8FF" stroke-width="2" fill="none"/><path d="M70 200C80 190 90 186 100 186" stroke="#CFE0FF" stroke-width="5" fill="none" opacity=".6"/><circle cx="142" cy="122" r="2" fill="#0A1A30"/></g>` +
  `${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${f(70 + Math.cos(i) * 30)}" cy="${f(214 - Math.abs(Math.sin(i)) * 20)}" r="${3 - i * 0.3}" fill="#FFFFFF" opacity=".8"/>`).join('')}<path d="M40 214q30 -12 70 0q30 10 60 0" stroke="#FFFFFF" stroke-width="2" fill="none" opacity=".7"/>`

const a139: Art = (p) => {
  const lignes = (d: string, i: number) => `<path d="${d}" stroke="${ARC[i % 6]}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/>`
  return `${fond(p, ['#020208', '#0A0A1E'], 280)}${lueur(p, 100, 140, 90, '#8F7BFF', 0.25)}<g class="ce-pl1">` +
    `${lignes('M50 110C50 70 76 52 100 52C124 52 150 70 150 110C150 150 128 176 100 176C72 176 50 150 50 110Z', 4)}${lignes('M56 72L46 46L72 60M144 72L154 46L128 60', 1)}` +
    `${lignes('M70 60l6 18M84 54l2 16M116 54l-2 16M130 60l-6 18M54 96h18M54 110h14M146 96h-18M146 110h-14', 0)}${lignes('M70 98q10 -8 20 0M110 98q10 -8 20 0', 3)}${lignes('M92 130h16l-8 8Z', 5)}${lignes('M78 150q22 14 44 0', 2)}${lignes('M100 138v10', 5)}</g>` +
    `<circle cx="80" cy="98" r="3" fill="#FFF06A"/><circle cx="120" cy="98" r="3" fill="#FFF06A"/>${scint(139, 18, 10, 20, 180, 240, '#FFFFFF')}`
}

const a140: Art = (p) => {
  let corps = ''
  for (let i = 0; i < 22; i++) {
    const t = i / 21
    const a = -Math.PI / 2 + t * Math.PI * 1.75
    corps += `<circle cx="${f(100 + Math.cos(a) * 62)}" cy="${f(130 + Math.sin(a) * 62)}" r="${f(12 - t * 6)}" fill="url(#${p}op)"/>`
  }
  return `${fond(p, ['#06081A', '#141A3A', '#241E4A'], 280)}${etoiles(140, 70, 200, 280)}<defs>${RG(p + 'op', [[0, '#FFFFFF'], [0.4, '#F4E6FF'], [0.7, '#C8F0FF'], [1, '#FFC8E8']])}</defs>${pleineLune(p, 100, 130, 46, '#F6F2FF')}<g class="ce-pl1">${corps}` +
    `<path d="M100 68C110 62 124 62 130 70C124 72 116 74 110 80Z" fill="url(#${p}op)"/><circle cx="122" cy="68" r="1.6" fill="#5A3A8A"/><path d="M108 64l-6 -12 10 8ZM116 62l2 -12 4 10Z" fill="#E6D8FF"/><path d="M130 70C138 72 144 70 150 66" stroke="#C8F0FF" stroke-width="1.4" fill="none"/></g>${scint(140, 16, 10, 30, 180, 220, '#FFF0FF')}`
}

const a141: Art = (p) => {
  let ga = ''
  let dr = ''
  ;[[-78, 62, 11], [-62, 78, 12], [-46, 86, 12], [-30, 80, 11], [-14, 64, 10]].forEach(([a, L, w]) => {
    ga += plume(`url(#${p}f)`, a, L, w, 92, 130)
    dr += plume(`url(#${p}f)`, -a, L, w, 108, 130)
  })
  return `<defs>${G(p + 's', [[0, '#020816'], [0.55, '#0A2A4E'], [1, '#1E5A8A']])}${G(p + 'f', [[0, '#FFFFFF'], [0.45, '#9FF0FF'], [1, '#2F8BFF']])}${G(p + 'c', [[0, '#FFFFFF'], [1, '#7FD8FF']])}</defs><rect width="200" height="280" fill="url(#${p}s)"/>${etoiles(141, 40, 200, 140, '#DFF6FF')}${rayons(100, 140, 24, 190, 4, '#BFF0FF', 0.12, true)}${lueur(p, 100, 140, 115, '#7FD8FF', 0.6)}` +
    `<g class="ce-pl1"><path d="M95 172C82 200 74 230 84 262C90 234 96 208 100 180Z" fill="url(#${p}f)"/><path d="M100 176C95 210 97 242 100 270C103 242 105 210 100 176Z" fill="url(#${p}f)"/><path d="M105 172C118 200 126 230 116 262C110 234 104 208 100 180Z" fill="url(#${p}f)"/><g class="ce-aile g">${ga}</g><g class="ce-aile d">${dr}</g><path d="M100 104C113 118 112 156 100 178C88 156 87 118 100 104Z" fill="url(#${p}c)"/>` +
    `<g transform="translate(100 98)"><path d="M-3 -8L0 -26L3 -8ZM-6 -6L-12 -20L-2 -8ZM6 -6L12 -20L2 -8Z" fill="#DFF6FF"/><circle r="8.5" fill="#E6F8FF"/><circle cx="-3.2" cy="-1" r="1.3" fill="#0A2A4E"/><circle cx="3.2" cy="-1" r="1.3" fill="#0A2A4E"/><path d="M-2.4 3L0 8L2.4 3Z" fill="#2F6BFF"/></g></g>${braises(141, 24, 30, 190, 140, 80, ['#FFFFFF', '#BFF0FF'])}`
}

const a142: Art = (p) => {
  let etoile = ''
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const L = i % 2 ? 40 : 66
    etoile += `<path d="M100 140L${f(100 + Math.cos(a - 0.22) * 18)} ${f(140 + Math.sin(a - 0.22) * 18)}L${f(100 + Math.cos(a) * L)} ${f(140 + Math.sin(a) * L)}Z" fill="${ARC[i % 6]}" opacity=".95"/><path d="M100 140L${f(100 + Math.cos(a + 0.22) * 18)} ${f(140 + Math.sin(a + 0.22) * 18)}L${f(100 + Math.cos(a) * L)} ${f(140 + Math.sin(a) * L)}Z" fill="#FFFFFF" opacity=".55"/>`
  }
  return `${fond(p, ['#020208', '#0E0A24', '#1E1240'], 280)}${etoiles(142, 90, 200, 280)}${rayons(100, 140, 32, 200, 3, '#FFFFFF', 0.14, true)}${lueur(p, 100, 140, 110, '#C8A8FF', 0.45)}<g class="ce-pulse">${lueur(p, 100, 140, 50, '#FFFFFF', 0.6)}</g><g class="ce-pl1">${etoile}<circle cx="100" cy="140" r="10" fill="#FFFFFF"/></g>${scint(142, 26, 10, 20, 180, 240, '#FFFFFF')}`
}

export const ECLAT: Record<number, Art> = { 123: a123, 124: a124, 125: a125, 126: a126, 127: a127, 128: a128, 129: a129, 130: a130, 131: a131, 132: a132, 133: a133, 134: a134, 135: a135, 136: a136, 137: a137, 138: a138, 139: a139, 140: a140, 141: a141, 142: a142 }
void crete
void NUIT
