// Série Atelier (Création) : bois chaud, cuivre, lumière de lampe, nuit bleue.
import { type Art, f, G, R, fond, lueur, etoiles, rayons, engrenage, ombre, braises, scint, personne } from './outils'

const MUR = ['#2E2540', '#4A3A5C']
const BOIS = (y: number) => `<rect y="${y}" width="200" height="${135 - y}" fill="#8A5A3B"/><rect y="${y}" width="200" height="3" fill="#A8744E"/>`

const a76: Art = (p) => {
  const r = R(76)
  let copeaux = ''
  for (let i = 0; i < 5; i++) {
    const x = 40 + r() * 60
    const y = 96 + r() * 20
    copeaux += `<path d="M${f(x)} ${f(y)}q6 -8 12 0q-6 6 -12 0Z" fill="#E8C79A"/><path d="M${f(x)} ${f(y)}q6 -8 12 0" stroke="#F2A33A" stroke-width="1" fill="none"/>`
  }
  return `${fond(p, ['#FBF6EC', '#F1E8D6'])}<g stroke="#D8E2F0" stroke-width=".8">${[20, 34, 48, 62, 76, 90, 104, 118].map((y) => `<path d="M0 ${y}H200"/>`).join('')}</g><path d="M22 0V135" stroke="#F2B8B8" stroke-width="1"/>${ombre(110, 96, 60, 0.15)}` +
    `<g transform="rotate(-28 110 70)"><rect x="50" y="62" width="110" height="16" fill="#F7C531"/><rect x="50" y="62" width="110" height="5" fill="#FFD95A"/><rect x="50" y="73" width="110" height="5" fill="#E0A81E"/><rect x="160" y="62" width="14" height="16" fill="#C9CCD6"/><rect x="174" y="62" width="12" height="16" rx="3" fill="#F28A9A"/><path d="M50 62L28 70L50 78Z" fill="#F2D7B0"/><path d="M34 68L28 70L34 72Z" fill="#2A2A33"/></g>${copeaux}`
}

const a77: Art = (p) =>
  `${fond(p, ['#14102A', '#2A2048'])}${rayons(100, 56, 16, 90, 4, '#FFE9A8', 0.14)}${lueur(p, 100, 56, 60, '#FFD86B', 0.6)}<defs>${G(p + 'v', [[0, '#FFFBE6', 0.95], [1, '#FFE08A', 0.75]])}</defs>` +
  `<path d="M100 18C80 18 68 34 68 50C68 64 80 72 86 82V92H114V82C120 72 132 64 132 50C132 34 120 18 100 18Z" fill="url(#${p}v)"/><path d="M100 40l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1Z" fill="none" stroke="#E5862B" stroke-width="1.6" stroke-linejoin="round"/><path d="M92 82V60M108 82V60" stroke="#E5862B" stroke-width="1"/>` +
  `<rect x="86" y="92" width="28" height="6" rx="2" fill="#A0A4B8"/><rect x="87" y="98" width="26" height="5" rx="2" fill="#8A8EA4"/><rect x="88" y="103" width="24" height="5" rx="2" fill="#A0A4B8"/><path d="M94 108h12l-3 6h-6Z" fill="#5A5E72"/><path d="M80 32q6 -8 14 -10" stroke="#fff" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/>`

const a78: Art = (p) =>
  `${fond(p, ['#F3E6D6', '#E6D2BA'])}${ombre(100, 112, 70, 0.18)}<path d="M40 70C40 40 80 26 120 30C160 34 176 56 168 80C162 100 140 104 128 96C118 90 110 100 112 108C114 118 100 124 84 120C56 114 40 96 40 70Z" fill="#C99566"/><path d="M50 72C50 48 84 36 118 40" stroke="#DDB083" stroke-width="2" fill="none"/><ellipse cx="138" cy="82" rx="8" ry="6" fill="#E6D2BA"/>` +
  `${[[66, 60, '#E5484D'], [86, 46, '#F7C531'], [110, 44, '#2F6BFF'], [134, 52, '#3BB273'], [150, 64, '#7C4DFF'], [72, 86, '#FFFFFF'], [96, 100, '#F28A3A']].map(([x, y, c]) => `<path d="M${x} ${y}c6 -4 12 0 10 6c-2 6 -12 6 -12 0c-2 -2 -2 -4 2 -6Z" fill="${c}"/>`).join('')}` +
  `<g transform="rotate(30 150 30)"><rect x="140" y="-10" width="5" height="70" rx="2" fill="#B5543A"/><rect x="139" y="56" width="7" height="8" fill="#C9CCD6"/><path d="M139 64h7l-2 10h-3Z" fill="#2A2A33"/></g>`

const a79: Art = (p) =>
  `${fond(p, MUR)}<rect x="130" y="14" width="56" height="54" rx="2" fill="#16224A"/>${etoiles(79, 14, 56, 54, '#fff', 14).replace(/cx="(\d+(?:\.\d)?)"/g, (_m, x) => `cx="${f(130 + +x)}"`)}<path d="M158 14V68M130 41H186" stroke="#3B3052" stroke-width="3"/>` +
  `${BOIS(100)}<path d="M84 34L40 108H170L124 34Z" fill="#FFE7A8" opacity=".12"/>${lueur(p, 104, 104, 46, '#FFD98A', 0.55)}<path d="M70 106L136 100L144 112L66 116Z" fill="#FBF7EE"/>` +
  `<rect x="34" y="102" width="26" height="5" rx="2" fill="#2E2A3A"/><path d="M46 102L60 66L94 44" stroke="#3A3650" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="60" cy="66" r="3.5" fill="#5A5672"/><path d="M84 36L106 30L114 50L96 56Z" fill="#E5484D"/><ellipse cx="105" cy="52" rx="10" ry="3" fill="#FFF3C4" transform="rotate(-18 105 52)"/>`

const a80: Art = (p) =>
  `${fond(p, ['#2E3446', '#4A5268'])}<defs>${G(p + 'c', [[0, '#F2C28A'], [1, '#B8743A']], 0, 0, 1, 1)}${G(p + 'a', [[0, '#E3E6EE'], [1, '#8E94A8']], 0, 0, 1, 1)}</defs>` +
  `<g transform="translate(70 70)"><g class="ce-tourne" style="animation-duration:24s">${engrenage(0, 0, 30, 12, `url(#${p}c)`, '#2E3446')}</g></g><g transform="translate(130 50)"><g class="ce-tourne-inv" style="animation-duration:16s">${engrenage(0, 0, 20, 9, `url(#${p}a)`, '#2E3446')}</g></g><g transform="translate(140 104)"><g class="ce-tourne-inv" style="animation-duration:14s">${engrenage(0, 0, 16, 8, `url(#${p}a)`, '#2E3446')}</g></g><circle cx="70" cy="70" r="4" fill="#F2C28A"/>`

const a81: Art = (p) =>
  `${fond(p, ['#2B1E4A', '#5A3A8A', '#9A5AB8'])}${[0, 1, 2].map((i) => `<path d="M${40 - i * 12} ${50 - i * 6}a${36 + i * 14} ${36 + i * 14} 0 0 0 0 ${44 + i * 12}M${160 + i * 12} ${50 - i * 6}a${36 + i * 14} ${36 + i * 14} 0 0 1 0 ${44 + i * 12}" stroke="#E6CCFF" stroke-width="2" fill="none" opacity="${(0.6 - i * 0.18).toFixed(2)}"/>`).join('')}` +
  `<path d="M60 76C60 40 140 40 140 76" stroke="#1E1A2E" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M60 76C60 40 140 40 140 76" stroke="#3A3450" stroke-width="3" fill="none"/><rect x="48" y="68" width="22" height="34" rx="9" fill="#1E1A2E"/><rect x="130" y="68" width="22" height="34" rx="9" fill="#1E1A2E"/><rect x="54" y="72" width="12" height="26" rx="6" fill="#FF6BD5"/><rect x="134" y="72" width="12" height="26" rx="6" fill="#FF6BD5"/>` +
  `<g fill="#FFFFFF"><path d="M96 30v16a4 4 0 1 1 -2 -3V30h10v4Z" opacity=".9"/><path d="M118 20v12a3.5 3.5 0 1 1 -2 -3V20h8v3Z" opacity=".7"/></g>`

const a82: Art = (p) =>
  `${fond(p, ['#1E1416', '#3A2420'])}${lueur(p, 100, 70, 70, '#FF8A3A', 0.4)}<rect y="112" width="200" height="23" fill="#2A1C18"/><path d="M60 112L66 98H134L140 112Z" fill="#3A3438"/><path d="M50 98H130C140 98 150 92 160 86L166 86C160 96 150 104 138 106H66C58 106 52 104 50 98Z" fill="#5A5460"/><path d="M50 90H140C148 90 156 86 164 82V90C156 96 148 98 140 98H50Z" fill="#7A7480"/><rect x="74" y="98" width="52" height="4" fill="#4A4450"/>` +
  `<rect x="84" y="86" width="44" height="5" rx="2" fill="#FF7A2A"/><rect x="84" y="86" width="44" height="2" rx="1" fill="#FFD08A"/>` +
  `<g transform="rotate(-38 104 50)"><rect x="100" y="14" width="6" height="52" rx="2" fill="#7A5236"/><rect x="88" y="8" width="30" height="13" rx="2" fill="#3A3640"/></g>${braises(82, 18, 80, 60, 60, 30, ['#FFD36A', '#FF8A3A', '#FFF2C0'])}${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M106 84l${f(Math.cos(i - 2.6) * 26)} ${f(Math.sin(i - 2.6) * 18 - 8)}" stroke="#FFC24A" stroke-width="1.4" stroke-linecap="round"/>`).join('')}`

const a83: Art = (p) =>
  `${fond(p, ['#2A2E44', '#454C68'])}${rayons(136, 34, 12, 40, 3, '#FFFFFF', 0.4)}${lueur(p, 136, 34, 20, '#FFFFFF', 0.9)}${ombre(100, 112, 64, 0.3)}` +
  `<rect x="44" y="50" width="112" height="60" rx="8" fill="#2A2A30"/><rect x="44" y="50" width="112" height="16" rx="8" fill="#C9CCD6"/><rect x="44" y="58" width="112" height="8" fill="#C9CCD6"/><rect x="58" y="40" width="26" height="12" rx="3" fill="#2A2A30"/><rect x="128" y="44" width="16" height="8" rx="2" fill="#C9CCD6"/>` +
  `<circle cx="100" cy="84" r="24" fill="#16161C"/><circle cx="100" cy="84" r="18" fill="#3A3F5A"/><circle cx="100" cy="84" r="11" fill="#1C2340"/><circle cx="94" cy="78" r="4" fill="#9FB8FF" opacity=".7"/><circle cx="104" cy="90" r="2" fill="#FFFFFF" opacity=".5"/><rect x="138" y="72" width="10" height="7" rx="1" fill="#E5484D"/>`

const a84: Art = (p) =>
  `${fond(p, MUR)}${BOIS(100)}<rect x="40" y="16" width="120" height="74" rx="5" fill="#1A1A22"/><defs><clipPath id="${p}e"><rect x="45" y="21" width="110" height="64"/></clipPath></defs><g clip-path="url(#${p}e)">${fond(p + 'e', ['#7FC8FF', '#CFF0FF'], 135)}<path d="M45 70L80 50L104 62L130 44L155 60V85H45Z" fill="#5BBF6A"/><path d="M45 78Q100 70 155 78V85H45Z" fill="#4A9A56"/><rect x="96" y="54" width="10" height="10" fill="#F2A33A"/><path d="M94 54l7 -6 7 6Z" fill="#E5484D"/><circle cx="70" cy="40" r="6" fill="#FFF4C0"/></g><rect x="92" y="90" width="16" height="10" fill="#2A2A33"/>` +
  `<path d="M64 116C64 106 76 102 86 106H114C124 102 136 106 136 116C136 128 126 132 118 124H82C74 132 64 128 64 116Z" fill="#3B3F55"/><circle cx="80" cy="114" r="5" fill="#2A2E40"/><path d="M78 114h4M80 112v4" stroke="#9FA3CC" stroke-width="1.4"/><circle cx="118" cy="111" r="2" fill="#E5484D"/><circle cx="124" cy="116" r="2" fill="#3BB273"/><circle cx="112" cy="116" r="2" fill="#2F6BFF"/><circle cx="118" cy="121" r="2" fill="#F7C531"/>`

const a85: Art = (p) =>
  `${fond(p, ['#1A1C2E', '#2E3250'])}${ombre(100, 118, 70, 0.35)}<rect x="30" y="30" width="140" height="86" rx="8" fill="#22242E"/><rect x="38" y="38" width="124" height="70" rx="3" fill="#2E3040"/><circle cx="166" cy="73" r="2" fill="#4A4E62"/>` +
  `<path d="M48 92C70 50 100 96 124 62C132 52 140 50 148 52" stroke="#7FE3FF" stroke-width="2.4" fill="none" stroke-linecap="round"/>${lueur(p, 148, 52, 12, '#7FE3FF', 0.9)}<g transform="rotate(40 150 52)"><rect x="147" y="0" width="7" height="52" rx="3" fill="#E6E8F2"/><path d="M147 52h7l-3.5 7Z" fill="#3A3F5A"/><rect x="147" y="10" width="7" height="6" fill="#9FA3CC"/></g>`

const a86: Art = (p) =>
  `${fond(p, ['#0E0E16', '#1E1E2C'])}<path d="M170 0L200 0L130 135L60 135Z" fill="#FFF3D0" opacity=".14"/>${lueur(p, 100, 90, 56, '#FFF3D0', 0.45)}${ombre(100, 118, 54, 0.4)}` +
  `<rect x="56" y="70" width="88" height="46" rx="3" fill="#1E1E24"/><path d="M60 80H140M60 92H140M60 104H140" stroke="#C9CCD6" stroke-width=".8" opacity=".6"/>` +
  `<g transform="rotate(-14 56 66)"><rect x="56" y="56" width="90" height="12" fill="#F4F2F8"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${60 + i * 18} 56l10 0l-8 12h-10Z" fill="#1E1E24"/>`).join('')}</g><rect x="56" y="66" width="88" height="6" fill="#F4F2F8"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${60 + i * 18} 66l10 0l-4 6h-10Z" fill="#1E1E24"/>`).join('')}<circle cx="58" cy="68" r="2.4" fill="#C9CCD6"/>`

const a87: Art = (p) =>
  `${fond(p, ['#1E2A48', '#3E4E7A'])}<g stroke="#5A6A98" stroke-width="2">${[20, 60, 100, 140, 180].map((x) => `<path d="M${x} 0V60"/>`).join('')}<path d="M0 20H200M0 40H200M0 60H200"/></g>${etoiles(87, 14, 200, 60)}<rect y="60" width="200" height="75" fill="#2A2238"/>` +
  `${lueur(p, 100, 90, 50, '#FFE7A8', 0.35)}<path d="M40 100C40 80 60 72 90 72C120 72 136 64 156 64C168 64 172 74 168 84C164 94 150 100 140 100Z" fill="#0E0C14"/><path d="M90 72L150 30" stroke="#0E0C14" stroke-width="2.4"/><path d="M60 72L150 30L156 64" fill="#16131E"/><rect x="40" y="100" width="128" height="8" fill="#0E0C14"/><path d="M44 100h120" stroke="#F4F2F8" stroke-width="2.4" stroke-dasharray="3 1.4"/><rect x="50" y="108" width="5" height="24" fill="#0E0C14"/><rect x="150" y="108" width="5" height="24" fill="#0E0C14"/>` +
  `<g fill="#FFE7A8">${[[60, 50], [76, 36], [98, 24], [120, 44]].map(([x, y], i) => `<path d="M${x} ${y}v-10h${i % 2 ? 8 : 0}" stroke="#FFE7A8" stroke-width="1.4" fill="none"/><ellipse cx="${x - 2}" cy="${y}" rx="3" ry="2.2"/>`).join('')}</g>`

const a88: Art = (p) =>
  `${fond(p, ['#2A2236', '#3E3250'])}<rect x="132" y="12" width="56" height="60" fill="#0E1838"/>${etoiles(88, 10, 56, 30, '#fff', 12).replace(/cx="(\d+(?:\.\d)?)"/g, (_m, x) => `cx="${f(132 + +x)}"`)}<path d="M132 72V56h8V44h8v12h6V36h10v20h8V48h10v24Z" fill="#1A2448"/><g fill="#FFD36A">${[[142, 58], [158, 48], [168, 60], [176, 54]].map(([x, y]) => `<rect x="${x}" y="${y}" width="2.4" height="2.4"/>`).join('')}</g><path d="M160 12V72M132 42H188" stroke="#4A3E5E" stroke-width="2.4"/>` +
  `<rect x="10" y="14" width="110" height="64" fill="#5A4A3A"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => [0, 1, 2, 3].map((j) => `<circle cx="${18 + i * 15}" cy="${22 + j * 16}" r="1" fill="#3A2E24"/>`).join('')).join('')}` +
  `<path d="M24 24h6v34h-6Z" fill="#C9CCD6"/><path d="M22 20h10v6H22Z" fill="#7A5236"/><path d="M44 22l20 4 -2 10 -20 -4Z" fill="#A0A4B8"/><path d="M44 22l-6 6" stroke="#7A5236" stroke-width="3"/><circle cx="84" cy="34" r="10" fill="none" stroke="#C9963E" stroke-width="3"/><path d="M100 22v40M96 26h8" stroke="#C9CCD6" stroke-width="3"/>` +
  `${BOIS(96)}${lueur(p, 64, 96, 50, '#FFD98A', 0.45)}<path d="M40 96L58 72L82 66" stroke="#3A3650" stroke-width="3" fill="none"/><path d="M78 60L94 58L96 72L82 74Z" fill="#F2A33A"/><rect x="100" y="86" width="44" height="10" rx="2" fill="#D9C9A8"/><path d="M108 86l6 -10 6 10Z" fill="#7FA8FF"/><rect x="40" y="88" width="30" height="8" rx="1" fill="#3B6EA8"/>`

const a89: Art = (p) =>
  `${fond(p, ['#140A08', '#2E140C', '#4A1E10'], 280)}${lueur(p, 110, 190, 120, '#FF7A2A', 0.55)}${rayons(112, 186, 20, 120, 3, '#FFB347', 0.12, true)}<rect y="236" width="200" height="44" fill="#1E0E08"/>` +
  `<path d="M70 236L78 216H150L158 236Z" fill="#2A2228"/><path d="M60 216H150C160 216 172 206 180 198H186C180 212 168 222 152 224H76C66 224 60 222 60 216Z" fill="#3E363E"/><path d="M60 206H156C164 206 172 200 180 194V198C172 206 164 210 156 210H60Z" fill="#544A54"/>` +
  `<rect x="96" y="200" width="62" height="6" rx="2" fill="#FF6A1A"/><rect x="96" y="200" width="62" height="2.4" rx="1" fill="#FFE0A0"/>${lueur(p, 126, 202, 30, '#FFC24A', 0.9)}` +
  `<g fill="#120806"><circle cx="58" cy="108" r="11"/><path d="M46 122C46 116 52 114 58 114C66 114 74 118 74 126L78 196H40Z"/><path d="M42 196L36 236H50L56 200ZM68 196L76 236H90L80 196Z"/><path d="M70 126L104 150L98 158L66 140Z"/></g><g transform="rotate(-50 104 152)"><rect x="100" y="110" width="7" height="46" rx="2" fill="#2A1A14"/><rect x="88" y="104" width="30" height="12" rx="2" fill="#3A2E2E"/></g>` +
  `${braises(89, 30, 70, 150, 110, 60, ['#FFD36A', '#FF8A3A', '#FFF2C0'])}`

const a90: Art = (p) => {
  let spirale = ''
  for (let i = 0; i <= 50; i++) {
    const t = i / 50
    const a = t * 7
    const r = 4 + t * 52
    spirale += `${i ? 'L' : 'M'}${f(104 + Math.cos(a) * r)} ${f(186 + Math.sin(a) * r * 0.6)}`
  }
  return `${fond(p, ['#0A0E2A', '#1A1E52', '#2A1E5A'], 280)}${etoiles(90, 90, 200, 280)}${lueur(p, 104, 186, 70, '#8F7BFF', 0.35)}<path d="${spirale}" stroke="#7FA8FF" stroke-width="9" fill="none" opacity=".35" stroke-linecap="round"/><path d="${spirale}" stroke="#E6EEFF" stroke-width="2" fill="none" opacity=".7"/>${lueur(p, 104, 186, 14, '#FFFFFF', 1)}` +
    `<path d="M104 150C100 130 106 112 112 96" stroke="#1E2A7A" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M112 96C118 70 138 40 168 20C164 50 150 80 124 104Z" fill="#F4F2FA"/><path d="M112 96C126 74 146 46 168 20" stroke="#C9CCE8" stroke-width="1.2" fill="none"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${f(118 + i * 8)} ${f(88 - i * 11)}l${f(-6 + i)} -8" stroke="#C9CCE8" stroke-width="1"/>`).join('')}<path d="M104 150l-2 8 4 -2Z" fill="#1E2A7A"/>${scint(90, 20, 20, 120, 160, 140, '#E6EEFF')}`
}

export const ATELIER: Record<number, Art> = { 76: a76, 77: a77, 78: a78, 79: a79, 80: a80, 81: a81, 82: a82, 83: a83, 84: a84, 85: a85, 86: a86, 87: a87, 88: a88, 89: a89, 90: a90 }
void personne
