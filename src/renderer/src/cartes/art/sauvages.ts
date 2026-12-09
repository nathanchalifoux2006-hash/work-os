// Série Esprits sauvages (Courage) : savane dorée, ocre, couchant.
import { type Art, f, G, R, fond, soleil, crete, sapin, lueur, etoiles, herbe, ombre, pleineLune, scint, rayons, braises } from './outils'

const SAVANE = ['#F39A5E', '#F9C98A', '#FDE6B8']

const a91: Art = (p) =>
  `${fond(p, ['#CFE6C0', '#F2F4DE'])}${lueur(p, 160, 20, 60, '#FFF6D0', 0.7)}<rect y="92" width="200" height="43" fill="#8A6A48"/>${herbe(911, 94, 60, '#6E9A48', 16)}${ombre(96, 106, 30, 0.25)}` +
  `<path d="M54 64C70 36 120 30 150 48C130 50 110 60 96 78C84 78 66 74 54 64Z" fill="#5FB04A"/><path d="M56 64C80 56 110 50 148 48" stroke="#8FD068" stroke-width="1.4" fill="none"/><path d="M96 78V92" stroke="#3E7A30" stroke-width="2"/>` +
  `<g fill="#2A1A14"><ellipse cx="82" cy="98" rx="7" ry="5"/><ellipse cx="94" cy="97" rx="5" ry="4"/><circle cx="103" cy="95" r="4.5"/><path d="M76 100l-6 6M80 102l-2 8M90 101l2 8M96 100l6 7M86 100l-4 8M98 99l6 4" stroke="#2A1A14" stroke-width="1.4" fill="none"/><path d="M104 91l3 -8M106 92l6 -6" stroke="#2A1A14" stroke-width="1" fill="none"/></g>`

const a92: Art = (p) => {
  let hex = ''
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) hex += `<path d="M${f(10 + i * 34 + (j % 2) * 17)} ${f(10 + j * 28)}l8 -5 8 5v10l-8 5 -8 -5Z" fill="#F2B43A" stroke="#D18A1E" stroke-width="1.2" opacity=".55"/>`
  return `${fond(p, ['#FBD889', '#F8C45A'])}${hex}` +
    `<g transform="translate(70 92)">${[0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="${f(Math.cos((i * Math.PI) / 3) * 14)}" cy="${f(Math.sin((i * Math.PI) / 3) * 14)}" rx="10" ry="7" fill="#F27AA8" transform="rotate(${i * 60} ${f(Math.cos((i * Math.PI) / 3) * 14)} ${f(Math.sin((i * Math.PI) / 3) * 14)})"/>`).join('')}<circle r="7" fill="#F7D046"/></g><path d="M70 106V135" stroke="#4E8A3A" stroke-width="3"/>` +
    `<g transform="translate(128 54) rotate(-14)"><ellipse cx="-4" cy="-12" rx="9" ry="12" fill="#E6F4FF" opacity=".8" transform="rotate(-30 -4 -12)"/><ellipse cx="6" cy="-12" rx="8" ry="11" fill="#E6F4FF" opacity=".7" transform="rotate(20 6 -12)"/><ellipse rx="15" ry="10" fill="#F7C531"/><path d="M-6 -9v18M2 -10v20M10 -8v16" stroke="#2A1E14" stroke-width="3.4"/><circle cx="-15" cy="-1" r="6.5" fill="#2A1E14"/><path d="M15 0l7 0" stroke="#2A1E14" stroke-width="2"/><path d="M-18 -6l-4 -6M-14 -6l-2 -7" stroke="#2A1E14" stroke-width="1"/></g>`
}

const a93: Art = (p) =>
  `${fond(p, ['#9FD3E8', '#E9F5E6'])}${crete(931, 78, 4, '#A8CF8A')}<path d="M0 100C60 92 140 96 200 90V135H0Z" fill="#8FBF6A"/><path d="M70 135C90 112 130 100 200 96" stroke="#E2C89A" stroke-width="16" fill="none"/>` +
  `<circle cx="160" cy="56" r="20" fill="#5E9A4E"/><rect x="158" y="62" width="5" height="26" fill="#6B4A34"/><g fill="#C9B8A8"><ellipse cx="170" cy="88" rx="11" ry="6"/><circle cx="160" cy="86" r="4"/><path d="M158 82l-6 -8 3 9ZM161 82l-2 -10 3 9Z"/></g><text x="176" y="74" font-family="sans-serif" font-size="8" fill="#6B5A4A">z</text><text x="182" y="66" font-family="sans-serif" font-size="6" fill="#6B5A4A">z</text>` +
  `${ombre(72, 120, 30, 0.25)}<path d="M50 116C50 92 94 92 94 116Z" fill="#8A6A3A"/>${[[58, 108], [72, 102], [86, 108], [65, 114], [79, 114]].map(([x, y]) => `<path d="M${x - 6} ${y}l6 -5 6 5 -2 5h-8Z" fill="#A8864E" stroke="#6E5028" stroke-width=".8"/>`).join('')}<path d="M94 112C100 108 106 108 108 112C106 116 100 117 94 116Z" fill="#A8A86A"/><circle cx="103" cy="111" r="1" fill="#1E1E14"/><path d="M56 116v6M88 116v6" stroke="#A8A86A" stroke-width="4" stroke-linecap="round"/>`

const a94: Art = (p) =>
  `${fond(p, ['#BFE6D2', '#EEF8EE'])}${lueur(p, 40, 30, 50, '#FFFBE0', 0.7)}<path d="M150 135C152 110 146 90 150 70" stroke="#4E8A3A" stroke-width="3" fill="none"/><path d="M150 100C160 92 172 94 176 98C168 104 158 104 150 100Z" fill="#5FA04A"/>` +
  `<path d="M150 70C140 66 134 54 140 46L150 56L160 46C166 54 160 66 150 70Z" fill="#E5484D"/><path d="M140 46C138 36 146 30 150 34C154 30 162 36 160 46L150 56Z" fill="#F0605A"/>` +
  `<g transform="translate(96 66)"><ellipse cx="-6" cy="-10" rx="18" ry="5" fill="#BFE8D8" opacity=".6" transform="rotate(-50 -6 -10)"/><ellipse cx="4" cy="-12" rx="16" ry="4.5" fill="#BFE8D8" opacity=".5" transform="rotate(-30 4 -12)"/><path d="M-16 6C-10 -4 4 -6 14 0C16 6 10 12 0 12C-8 12 -14 10 -16 6Z" fill="#2FA86A"/><path d="M-4 10C2 12 10 10 14 4" stroke="#7FE0B0" stroke-width="2" fill="none"/><circle cx="14" cy="-2" r="6" fill="#2FA86A"/><path d="M19 -3L44 -8" stroke="#2A2A22" stroke-width="1.6"/><circle cx="16" cy="-3" r="1.2" fill="#14140E"/><path d="M-16 6l-14 6 4 -8Z" fill="#1E7A4A"/></g>`

const a95: Art = (p) => {
  const r = R(95)
  let feuilles = ''
  for (let i = 0; i < 22; i++) feuilles += `<ellipse cx="${f(r() * 200)}" cy="${f(96 + r() * 39)}" rx="${f(5 + r() * 4)}" ry="${f(2 + r() * 2)}" fill="${['#D9762E', '#B8541E', '#E8A03A', '#8A4A1E'][i % 4]}" transform="rotate(${f(r() * 180)} ${f(100)} ${f(110)})"/>`
  let piques = ''
  for (let i = 0; i < 18; i++) {
    const a = Math.PI + (i / 17) * Math.PI * 0.95
    piques += `<path d="M${f(96 + Math.cos(a) * 20)} ${f(100 + Math.sin(a) * 18)}L${f(96 + Math.cos(a) * 34)} ${f(100 + Math.sin(a) * 30)}" stroke="#4A3626" stroke-width="2.4" stroke-linecap="round"/>`
  }
  return `${fond(p, ['#E8C89A', '#F5DDB8'])}<rect y="96" width="200" height="39" fill="#A8743E"/>${feuilles}${ombre(100, 112, 34, 0.25)}${piques}<path d="M62 106C62 80 80 70 98 70C116 70 128 82 128 100C128 108 124 112 116 112H70C64 112 62 110 62 106Z" fill="#6B5036"/><path d="M116 100C124 96 136 98 142 104C136 110 124 112 116 108Z" fill="#D9B48A"/><circle cx="142" cy="104" r="2.4" fill="#1E140C"/><circle cx="128" cy="101" r="1.6" fill="#1E140C"/>`
}

const a96: Art = (p) =>
  `${fond(p, ['#A9D6E8', '#E9F4EA'])}${[20, 52, 160, 186].map((x, i) => sapin(x, 72, 40 + (i % 2) * 10, '#3E7A5A')).join('')}<rect y="72" width="200" height="63" fill="#5EA8C9"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${30 + i * 4}" y="${72 + i * 6}" width="${140 - i * 8}" height="7" rx="3.5" fill="${i % 2 ? '#7A5236' : '#8E6440'}"/>`).join('')}<path d="M0 104C50 100 150 108 200 104V135H0Z" fill="#3E8AAE"/>` +
  `<g transform="translate(110 104)"><ellipse cx="-24" cy="4" rx="12" ry="5" fill="#4A3A2E" transform="rotate(-10)"/><ellipse rx="20" ry="12" fill="#7A5236"/><circle cx="18" cy="-8" r="9" fill="#7A5236"/><circle cx="22" cy="-10" r="1.4" fill="#14100C"/><rect x="24" y="-6" width="3" height="4" fill="#FFF4E0"/><circle cx="14" cy="-15" r="2.4" fill="#6B4A34"/><rect x="0" y="-20" width="40" height="5" rx="2.5" fill="#A0784E" transform="rotate(-8)"/></g>`

const a97: Art = (p) =>
  `${fond(p, ['#8FA8D8', '#DCE6F4'])}${[20, 60, 150, 186].map((x, i) => sapin(x, 92, 56 + (i % 2) * 12, '#3E5E7A', '#F2F6FF')).join('')}<path d="M0 92C60 86 140 90 200 84V135H0Z" fill="#F4F7FC"/>${ombre(100, 120, 40, 0.18)}` +
  `<g fill="#C9A886"><path d="M64 118C60 100 70 88 92 88H124C136 88 142 98 140 112L138 118Z"/><rect x="70" y="108" width="7" height="14" rx="3"/><rect x="84" y="110" width="7" height="12" rx="3"/><rect x="118" y="108" width="7" height="14" rx="3"/><rect x="130" y="110" width="7" height="12" rx="3"/><path d="M64 100C56 98 52 90 56 86C60 92 64 94 68 94Z"/></g>${[[80, 96], [96, 94], [110, 98], [124, 96], [88, 104]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#7A5A3E"/>`).join('')}` +
  `<g transform="translate(140 78)"><path d="M-14 2C-16 -12 -6 -18 0 -18C8 -18 16 -12 14 2C12 10 6 12 0 12C-6 12 -12 10 -14 2Z" fill="#C9A886"/><path d="M-12 -12L-14 -26L-6 -16ZM12 -12L14 -26L6 -16Z" fill="#B89070"/><path d="M-14 -26v-5M14 -26v-5" stroke="#2A1E14" stroke-width="1.6"/><path d="M-13 4L-20 10M13 4L20 10" stroke="#F4EDE4" stroke-width="2.4"/><ellipse cx="-5" cy="-4" rx="2.6" ry="2" fill="#E8C24A"/><ellipse cx="5" cy="-4" rx="2.6" ry="2" fill="#E8C24A"/><circle cx="-5" cy="-4" r="1.1" fill="#14100C"/><circle cx="5" cy="-4" r="1.1" fill="#14100C"/><path d="M-2 3h4l-2 2Z" fill="#6B3A2E"/></g>`

const a98: Art = (p) =>
  `${fond(p, ['#8FC9DE', '#E2F2EC'])}${[16, 40, 166, 188].map((x, i) => sapin(x, 60, 46 + (i % 2) * 8, '#3E6E5A')).join('')}<path d="M70 0H130V70H70Z" fill="#CFEFFF"/><path d="M76 0V70M90 0V70M104 0V70M118 0V70" stroke="#FFFFFF" stroke-width="2" opacity=".7"/><path d="M60 70H140L150 80H50Z" fill="#7A8A8E"/><rect y="78" width="200" height="57" fill="#4E9AB8"/>${[0, 1, 2].map((i) => `<path d="M${50 + i * 40} ${92 + i * 10}q10 -4 20 0" stroke="#CFEFFF" stroke-width="1.6" fill="none"/>`).join('')}` +
  `<g fill="#5A3E2A"><path d="M70 120C66 98 76 82 96 80C114 78 126 90 124 110L122 124H72Z"/><circle cx="104" cy="70" r="13"/><circle cx="95" cy="60" r="4.5"/><circle cx="113" cy="60" r="4.5"/><path d="M80 96L70 80M120 96L132 78" stroke="#5A3E2A" stroke-width="9" stroke-linecap="round"/></g><ellipse cx="108" cy="76" rx="5" ry="4" fill="#8A6A4E"/><circle cx="108" cy="74" r="1.6" fill="#14100C"/><circle cx="100" cy="68" r="1.3" fill="#14100C"/><circle cx="110" cy="68" r="1.3" fill="#14100C"/>` +
  `<g transform="translate(134 64) rotate(-30)"><path d="M-14 0C-6 -7 8 -7 14 0C8 7 -6 7 -14 0Z" fill="#F28A7A"/><path d="M-14 0l-7 -5v10Z" fill="#E06A5A"/><circle cx="9" cy="-1" r="1" fill="#14100C"/></g>`

const a99: Art = (p) =>
  `${fond(p, ['#6FA2D8', '#C9DCF2', '#F2F6FB'])}${crete(991, 118, 6, '#9AB0D0')}<g stroke="#FFFFFF" stroke-width="1.4" opacity=".7" stroke-linecap="round">${[[30, 20], [44, 12], [26, 40], [52, 30], [36, 56]].map(([x, y]) => `<path d="M${x} ${y}l30 24"/>`).join('')}</g>` +
  `<g transform="translate(112 74) rotate(40)"><path d="M-30 0C-20 -8 10 -10 30 -2C34 0 34 2 30 4C10 10 -20 8 -30 0Z" fill="#5A4A3E"/><path d="M-10 -6C0 -16 14 -16 22 -10L12 -2ZM-10 6C0 16 14 16 22 10L12 2Z" fill="#4A3C32"/><path d="M-8 2C4 6 16 6 26 2" stroke="#D9C9B0" stroke-width="3" fill="none"/><circle cx="26" cy="-1" r="5.5" fill="#4A3C32"/><path d="M31 -1l6 2 -6 2Z" fill="#E8B43A"/><circle cx="28" cy="-2" r="1.4" fill="#F7D046"/><path d="M-30 0l-8 -4v8Z" fill="#3A2E26"/></g>`

const a100: Art = (p) =>
  `${fond(p, ['#E9714E', '#F6A96A', '#FCD99A'])}${soleil(p, 140, 74, 22, '#FFF0C0', '#FFC27A')}<rect y="96" width="200" height="39" fill="#B8743A"/>${herbe(1001, 100, 60, '#8A5428', 10)}` +
  `<g fill="#3A1E1A"><path d="M40 96C40 72 48 56 50 40L56 40C58 56 66 72 66 96Z"/><path d="M53 44C40 36 24 38 16 30M53 44C66 34 84 34 92 26M53 40V22M53 44C44 30 40 24 36 14" stroke="#3A1E1A" stroke-width="3" fill="none"/><ellipse cx="22" cy="28" rx="14" ry="5"/><ellipse cx="86" cy="24" rx="16" ry="5"/><ellipse cx="53" cy="18" rx="12" ry="4"/></g>` +
  `<g fill="#2A1A18"><path d="M96 98C94 80 106 70 126 70C146 70 156 80 154 98Z"/><rect x="100" y="94" width="8" height="18" rx="2"/><rect x="112" y="96" width="8" height="16" rx="2"/><rect x="132" y="94" width="8" height="18" rx="2"/><rect x="144" y="96" width="8" height="16" rx="2"/><path d="M98 80C88 80 84 86 84 96C84 102 86 108 90 110" stroke="#2A1A18" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M104 74C96 74 92 82 96 90Z"/><path d="M152 84l6 6" stroke="#2A1A18" stroke-width="2"/></g>` +
  `<g fill="#2A1A18"><path d="M160 104C160 94 166 88 176 88C186 88 190 94 190 104Z"/><rect x="164" y="100" width="5" height="10"/><rect x="182" y="100" width="5" height="10"/><path d="M162 94C156 94 154 98 154 104" stroke="#2A1A18" stroke-width="3" fill="none"/></g>`

const a101: Art = (p) =>
  `${fond(p, ['#D9534A', '#F39A5E', '#FDE0A8'])}${soleil(p, 60, 80, 26, '#FFF0C4', '#FFB87A')}<rect y="100" width="200" height="35" fill="#A65A2E"/><path d="M60 135L80 92L150 86L180 135Z" fill="#5A2E22"/><path d="M80 92L150 86" stroke="#8A4A32" stroke-width="2"/>` +
  `<g><path d="M94 88C94 76 104 70 120 70H144C154 70 160 78 158 88Z" fill="#C9862E"/><path d="M150 88h-8v-6h8ZM104 88h-8v-5h8Z" fill="#B0701E"/><path d="M158 80C166 78 170 72 168 66" stroke="#C9862E" stroke-width="3" fill="none"/><circle cx="168" cy="64" r="3" fill="#6B3A1E"/>` +
  `<circle cx="102" cy="66" r="18" fill="#8A4A1E"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<path d="M102 66L${f(102 + Math.cos(i * 0.63) * 22)} ${f(66 + Math.sin(i * 0.63) * 22)}" stroke="#7A3E16" stroke-width="5" stroke-linecap="round"/>`).join('')}<ellipse cx="98" cy="70" rx="9" ry="10" fill="#D9963A"/><path d="M92 76h10l-5 4Z" fill="#3A1E14"/><circle cx="94" cy="66" r="1.3" fill="#1E120C"/><circle cx="102" cy="66" r="1.3" fill="#1E120C"/></g>`

const a102: Art = (p) => {
  const r = R(102)
  let grass = ''
  for (let i = 0; i < 40; i++) {
    const x = r() * 200
    grass += `<path d="M${f(x)} 135C${f(x + (r() - 0.5) * 10)} ${f(110 - r() * 30)} ${f(x + (r() - 0.5) * 20)} ${f(80 - r() * 30)} ${f(x + (r() - 0.5) * 30)} ${f(60 - r() * 30)}" stroke="${['#C9A23A', '#A8822A', '#E2BE5A'][i % 3]}" stroke-width="${f(2 + r() * 2)}" fill="none" stroke-linecap="round"/>`
  }
  return `${fond(p, ['#E8C46A', '#F4DE98'])}<g transform="translate(100 82)"><path d="M-36 -6C-36 -32 -20 -44 0 -44C20 -44 36 -32 36 -6C36 18 20 34 0 34C-20 34 -36 18 -36 -6Z" fill="#E8862A"/><path d="M-30 -28L-38 -44L-20 -36ZM30 -28L38 -44L20 -36Z" fill="#E8862A"/><path d="M-20 10C-14 24 14 24 20 10C14 30 -14 30 -20 10Z" fill="#FFF4E4"/><path d="M-26 0C-18 6 -10 6 -4 2C-10 12 -20 12 -26 0ZM26 0C18 6 10 6 4 2C10 12 20 12 26 0Z" fill="#FFF4E4"/>` +
    `${[-24, -14, 14, 24].map((x) => `<path d="M${x} -40l${x > 0 ? -4 : 4} 12" stroke="#1E140C" stroke-width="3" stroke-linecap="round"/>`).join('')}<path d="M-4 -44v14M4 -44v14M-34 -14h10M34 -14h-10M-32 -4h8M32 -4h-8" stroke="#1E140C" stroke-width="3" stroke-linecap="round"/><ellipse cx="-12" cy="-12" rx="6" ry="4" fill="#C9F06A"/><ellipse cx="12" cy="-12" rx="6" ry="4" fill="#C9F06A"/><ellipse cx="-12" cy="-12" rx="1.4" ry="3.6" fill="#14100C"/><ellipse cx="12" cy="-12" rx="1.4" ry="3.6" fill="#14100C"/><path d="M-5 4h10l-5 5Z" fill="#E86A8A"/></g>${grass}`
}

const a103: Art = (p) => {
  const aile = `<path d="M0 0C-14 -8 -34 -12 -56 -8C-70 -6 -82 -2 -94 -6C-88 2 -80 6 -70 8C-78 12 -84 16 -88 22C-78 22 -68 18 -60 16C-64 22 -66 28 -66 34C-56 26 -44 20 -30 16C-20 14 -10 12 0 12Z"/>`
  return `${fond(p, ['#F08A5A', '#F9C98A', '#FDEBC8'])}<path d="M0 135V40L30 46L40 70L30 100L44 135Z" fill="#B8502E"/><path d="M200 135V30L170 40L160 72L172 100L156 135Z" fill="#A8462A"/><path d="M0 40L30 46L40 70M200 30L170 40L160 72" stroke="#D9764E" stroke-width="2" fill="none"/><path d="M44 135L40 110L100 104L160 110L156 135Z" fill="#8A3A22"/><path d="M70 135C90 118 110 118 130 135" stroke="#5EA8C9" stroke-width="5" fill="none"/>` +
    `<g transform="translate(100 58)" fill="#4A3426">${aile}<g transform="scale(-1 1)">${aile}</g><ellipse cx="0" cy="12" rx="9" ry="17" fill="#5A3E2E"/><path d="M-8 24L-6 40L0 36L6 40L8 24Z" fill="#F4ECE0"/><circle cy="-6" r="7.5" fill="#F4ECE0"/><path d="M2 -4l6 3 -5 3Z" fill="#E8B43A"/><circle cx="2" cy="-7" r="1.2" fill="#14100C"/></g>`
}

const a104: Art = (p) =>
  `<defs>${G(p + 's', [[0, '#5A2A3E'], [0.45, '#D96A4A'], [0.8, '#F9B86A'], [1, '#FDE0A8']])}</defs><rect width="200" height="280" fill="url(#${p}s)"/>${soleil(p, 96, 196, 40, '#FFF0C4', '#FFC27A')}${rayons(96, 196, 16, 180, 6, '#FFE9A8', 0.12, true)}<rect y="234" width="200" height="46" fill="#8A4A2A"/>` +
  `<g class="ce-pl1" fill="#2A1218"><path d="M62 176C46 184 38 204 42 230C34 214 32 196 40 182C46 172 56 168 64 168Z"/><ellipse cx="100" cy="168" rx="44" ry="21" transform="rotate(-38 100 168)"/><path d="M116 152C122 134 128 118 138 104L154 114C144 126 138 142 132 160Z"/><ellipse cx="154" cy="110" rx="17" ry="8.5" transform="rotate(40 154 110)"/><path d="M140 98l1 -13 7 11Z"/>` +
  `<path d="M120 142C112 128 116 112 128 98C126 112 130 124 138 134C130 130 126 136 120 142Z" fill="#3E1A24"/><path d="M76 186L70 238H80L88 196Z"/><path d="M92 194L98 238H108L104 190Z"/><path d="M128 152C142 148 154 156 156 170L148 174C146 164 140 160 130 162Z"/><path d="M120 162C134 164 142 176 140 190L132 190C132 180 128 174 118 172Z"/>` +
  `<rect x="68" y="236" width="13" height="4" rx="1"/><rect x="96" y="236" width="13" height="4" rx="1"/><circle cx="160" cy="108" r="1.2" fill="#FFE3A0"/></g>${braises(104, 26, 20, 200, 160, 70, ['#FFE3A0', '#FFC24A'])}`

const a105: Art = (p) => {
  const pts: [number, number][] = [[60, 200], [70, 160], [88, 140], [96, 110], [110, 90], [126, 70], [140, 60], [138, 84], [150, 96], [136, 104], [124, 120], [130, 150], [118, 180], [110, 210], [84, 206]]
  let lignes = ''
  for (let i = 0; i < pts.length; i++) {
    const [a, b] = pts[i]
    const [c, d] = pts[(i + 1) % pts.length]
    lignes += `<path d="M${a} ${b}L${c} ${d}"/>`
  }
  return `${fond(p, ['#04071E', '#0E1648', '#1E2A6A'], 280)}${etoiles(105, 140, 200, 280)}${pleineLune(p, 50, 60, 18, '#EAF0FF')}<g stroke="#BFD0FF" stroke-width="1.2" opacity=".8">${lignes}<path d="M96 110L124 120M88 140L130 150M126 70L132 50M140 60L148 44"/></g>` +
    `${pts.map(([x, y], i) => `<g class="ce-scint" style="animation-delay:${(-(i % 5) * 0.5).toFixed(1)}s">${lueur(p, x, y, 6, '#E6EEFF', 0.8)}</g><circle cx="${x}" cy="${y}" r="${i % 3 ? 1.6 : 2.4}" fill="#FFFFFF"/>`).join('')}<path d="M138 44C150 30 160 26 170 24" stroke="#BFD0FF" stroke-width="1" stroke-dasharray="2 4" fill="none" opacity=".7"/>${scint(105, 12, 10, 10, 180, 260, '#FFFFFF')}`
}

export const SAUVAGES: Record<number, Art> = { 91: a91, 92: a92, 93: a93, 94: a94, 95: a95, 96: a96, 97: a97, 98: a98, 99: a99, 100: a100, 101: a101, 102: a102, 103: a103, 104: a104, 105: a105 }
void SAVANE
