// Série Sommets (Persévérance) : bleu glacier, lavande, neige.
import { type Art, f, G, R, fond, soleil, crete, montagne, nuage, personne, etoiles, lueur, sapin, oiseau, aurore, herbe, ombre } from './outils'

const CIEL = ['#8FB0E6', '#C9DAF3', '#EEF3FB']
const MONTS = (seed = 0) => `${montagne(50 + seed, 92, 120, 62, '#9DB0D8', '#8296C4', '#F5F8FF')}${montagne(150 - seed, 96, 130, 72, '#8A9ED0', '#6E82B8', '#F5F8FF')}`

const a16: Art = (p) =>
  `${fond(p, CIEL)}${MONTS()}<path d="M0 96C40 88 80 100 120 94C160 88 180 96 200 92V135H0Z" fill="#E7EEF9" opacity=".9"/>${crete(161, 104, 4, '#8E9CB8')}<path d="M0 118L90 108L200 116V135H0Z" fill="#6D7A93"/>` +
  `${ombre(64, 116, 22, 0.3)}<ellipse cx="64" cy="112" rx="20" ry="6" fill="#B7BCC8"/><ellipse cx="64" cy="102" rx="15" ry="5.5" fill="#A2A8B6"/><ellipse cx="65" cy="93" rx="11" ry="4.6" fill="#C3C8D2"/><ellipse cx="64" cy="85.5" rx="8" ry="3.8" fill="#9FA6B4"/><ellipse cx="64.5" cy="79.5" rx="5" ry="2.8" fill="#CBD0D9"/>` +
  `<path d="M100 135C110 124 130 118 160 114" stroke="#A9B3C7" stroke-width="5" fill="none" stroke-linecap="round"/>`

const a17: Art = (p) =>
  `${fond(p, CIEL)}${montagne(60, 70, 110, 50, '#A7B8DD', '#8EA2CC', '#F5F8FF')}${montagne(150, 70, 110, 56, '#A0B2DA', '#8599C6', '#F5F8FF')}<path d="M-10 135L70 66L105 60L140 68L210 135Z" fill="#7F93C0"/><path d="M105 60L140 68L210 135H130Z" fill="#6A7FAE"/>` +
  `<path d="M60 135L110 124L70 112L118 102L84 92L114 82L98 72L106 62" stroke="#E8EEF9" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="114" cy="82" r="1.8" fill="#E5484D"/>${personne(114, 82, 0.4, '#2B2F4A')}`

const a18: Art = (p) => {
  let petales = ''
  for (let i = 0; i < 8; i++) petales += `<path d="M0 0C4 -6 4 -16 0 -22C-4 -16 -4 -6 0 0Z" fill="#F7F8FA" stroke="#D9DEE8" stroke-width=".6" transform="translate(100 74) rotate(${i * 45})"/>`
  return `${fond(p, ['#7FA8DE', '#C8DAF3'])}${montagne(40, 80, 90, 40, '#B2C2E3', '#98ABD4', '#F5F8FF')}${montagne(170, 84, 100, 48, '#A9BADF', '#8FA3CE', '#F5F8FF')}<path d="M0 135L0 96C30 84 50 100 64 92L78 135Z" fill="#76788A"/><path d="M200 135V90C170 84 150 98 132 94L118 135Z" fill="#6A6C7E"/><path d="M78 135L64 92M118 135L132 94" stroke="#9A9CAC" stroke-width="1.2"/>` +
    `<path d="M100 84C96 100 102 116 98 135" stroke="#8FA08A" stroke-width="3" fill="none"/><path d="M99 108C88 104 80 108 76 114C86 116 94 114 99 108ZM100 118C110 112 120 116 124 120C114 124 106 122 100 118Z" fill="#B8C4B2"/>${petales}<circle cx="100" cy="74" r="6" fill="#F2D24A"/><g fill="#D9B32E">${[[-2, -2], [2, -1], [0, 2], [-3, 2], [3, 3]].map(([x, y]) => `<circle cx="${100 + x}" cy="${74 + y}" r="1.2"/>`).join('')}</g>`
}

const a19: Art = (p) =>
  `${fond(p, ['#9BB7E6', '#DCE6F7'])}${MONTS(6)}<path d="M0 100C60 90 140 96 200 88V135H0Z" fill="#F3F6FC"/><path d="M0 100C60 90 140 96 200 88" stroke="#C9D6EE" stroke-width="1.5" fill="none"/>${ombre(110, 124, 26, 0.12)}` +
  `<path d="M118 126L96 54" stroke="#3B3F55" stroke-width="4" stroke-linecap="round"/><path d="M80 56C88 50 100 48 112 52L110 57C100 54 90 56 82 60Z" fill="#5B6178"/><path d="M80 56l-6 6 4 1 4-4Z" fill="#3B3F55"/><rect x="113" y="104" width="8" height="10" rx="1" fill="#E5484D" transform="rotate(-17 117 109)"/>` +
  `<g fill="none" stroke="#F2A33A" stroke-width="2.4"><ellipse cx="62" cy="118" rx="22" ry="7"/><ellipse cx="62" cy="114" rx="18" ry="6"/><ellipse cx="62" cy="110.5" rx="14" ry="5"/></g><path d="M84 118C96 120 100 126 110 128" stroke="#F2A33A" stroke-width="2.4" fill="none"/>`

const a20: Art = (p) =>
  `${fond(p, ['#1F2A5A', '#47548F', '#8A8FC4'])}${etoiles(20, 40, 200, 60)}${montagne(60, 96, 150, 64, '#5D6AA6', '#4A5590', '#DCE3F7')}${montagne(170, 96, 120, 56, '#56629E', '#454F88', '#DCE3F7')}<path d="M0 104C60 94 140 98 200 92V135H0Z" fill="#E3E9F8"/>` +
  `${sapin(28, 112, 34, '#2C3A5E', '#E3E9F8')}${sapin(176, 110, 30, '#2C3A5E', '#E3E9F8')}${lueur(p, 100, 100, 40, '#FFD98A', 0.5)}` +
  `<path d="M72 112V92L100 74L128 92V112Z" fill="#7C7387"/><path d="M66 94L100 68L134 94L128 96L100 76L72 96Z" fill="#F4F7FE"/><rect x="110" y="70" width="7" height="12" fill="#6A6273"/><rect x="92" y="90" width="16" height="14" rx="1" fill="#FFCF6A"/><path d="M100 90v14M92 97h16" stroke="#7C7387" stroke-width="1.5"/><g fill="#E8E2EE" opacity=".6">${[0, 1, 2].map((i) => `<circle cx="${114 + i * 3}" cy="${64 - i * 8}" r="${3 + i * 1.5}"/>`).join('')}</g><path d="M60 112H140" stroke="#C9D3EC" stroke-width="2"/>`

const a21: Art = (p) => {
  const haut = `${montagne(56, 76, 110, 52, '#9DB0DB', '#8298C9', '#F5F8FF')}${montagne(148, 76, 120, 60, '#8EA3D3', '#7489BE', '#F5F8FF')}${sapin(20, 76, 22, '#3E5E6E')}${sapin(34, 77, 16, '#3E5E6E')}${sapin(182, 76, 20, '#3E5E6E')}`
  return `${fond(p, ['#9EB9E8', '#E4ECF9'])}${haut}<rect y="76" width="200" height="59" fill="#7E97C9"/><g transform="translate(0 152) scale(1 -1)" opacity=".45">${haut}</g><rect y="76" width="200" height="59" fill="#5D79B4" opacity=".35"/><g stroke="#E8EFFA" stroke-width="1" opacity=".55"><path d="M30 90h30M120 100h46M60 112h40"/></g><path d="M0 120C50 116 90 124 200 118V135H0Z" fill="#4E6077"/>`
}

const a22: Art = (p) =>
  `${fond(p, CIEL)}${MONTS(-10)}${crete(221, 98, 4, '#C9D3E6')}<path d="M0 135V96L70 92L104 104L118 135Z" fill="#6E6A78"/><path d="M0 96L70 92L104 104" stroke="#9B98A6" stroke-width="1.5" fill="none"/>` +
  `<g fill="#8A6E58"><path d="M38 90C38 78 46 72 60 72C72 72 78 78 78 90Z"/><rect x="42" y="86" width="4" height="8"/><rect x="50" y="86" width="4" height="7"/><rect x="66" y="86" width="4" height="8"/><rect x="73" y="86" width="4" height="7"/><path d="M76 78C80 70 86 68 90 70L92 78C88 80 82 82 78 82Z"/></g><path d="M88 70C80 56 66 52 58 58C68 56 78 62 84 72Z" fill="#5A4A3E" stroke="#3E3229" stroke-width="1.2"/><path d="M90 71C84 60 74 58 70 62C76 62 82 66 86 72Z" fill="#6E5B4C"/><circle cx="88" cy="73" r="1" fill="#1E1812"/><path d="M90 79l2 4 -3 -1Z" fill="#E9DFD2"/>`

const a23: Art = (p) =>
  `${fond(p, ['#0E1433', '#26305E', '#4A4F86'])}${etoiles(23, 70, 200, 90)}<path d="M-10 60C50 30 150 20 210 50" stroke="#C8C9F0" stroke-width="18" opacity=".07" fill="none"/>${montagne(60, 100, 160, 72, '#2E3866', '#232C55', '#C9D2F0')}${montagne(160, 100, 140, 60, '#283260', '#1F284F', '#C9D2F0')}<path d="M0 106C60 98 140 102 200 98V135H0Z" fill="#D7DEF2"/>` +
  `${lueur(p, 100, 104, 34, '#FFB35C', 0.6)}<path d="M76 116L100 86L124 116Z" fill="#F2913A"/><path d="M100 86L124 116H108Z" fill="#D2702A"/><path d="M95 116L100 100L105 116Z" fill="#FFE2A8"/><path d="M60 116H140" stroke="#C3CCE6" stroke-width="2"/>`

const a24: Art = (p) =>
  `${fond(p, CIEL)}${montagne(30, 135, 140, 110, '#7C8FBE', '#647AAE', '#F5F8FF')}${montagne(180, 135, 150, 120, '#7186B8', '#5A6FA4', '#F5F8FF')}${crete(241, 120, 4, '#4E5F87')}${sapin(80, 130, 18, '#3C566A')}${sapin(118, 132, 14, '#3C566A')}` +
  `<path d="M-5 30L205 78" stroke="#2C3045" stroke-width="1.2"/><path d="M-5 36L205 84" stroke="#2C3045" stroke-width=".8"/><path d="M104 54V62" stroke="#2C3045" stroke-width="1.5"/><rect x="96" y="50" width="16" height="5" rx="1.5" fill="#3B3F55"/><rect x="90" y="62" width="28" height="22" rx="4" fill="#E5484D"/><rect x="93" y="66" width="22" height="9" rx="2" fill="#CFE3F5"/><path d="M104 66v9" stroke="#E5484D" stroke-width="1.4"/><rect x="90" y="80" width="28" height="4" rx="1" fill="#B9353A"/>`

const a25: Art = (p) =>
  `${fond(p, ['#6F95D6', '#B9CDEE', '#EEF3FB'])}${montagne(160, 100, 120, 50, '#A9BBE0', '#90A5D0', '#F5F8FF')}<path d="M-10 135L40 70L84 58L130 48L176 66L210 135Z" fill="#F7F9FD"/><path d="M130 48L176 66L210 135H140Z" fill="#D6E0F2"/><path d="M40 70L84 58L130 48L176 66" stroke="#B5C4E2" stroke-width="1.5" fill="none"/>` +
  `${personne(64, 64.5, 0.95, '#2B2F4A', 'marche')}${personne(100, 55, 0.95, '#2B2F4A', 'marche')}${personne(140, 52, 0.95, '#2B2F4A', 'marche')}<path d="M66 54C78 60 88 48 98 45M102 45C114 50 126 42 138 42" stroke="#E5484D" stroke-width="1" fill="none"/>`

const a26: Art = (p) =>
  `${fond(p, ['#7EA7E2', '#CFE0F6'])}<defs>${G(p + 'gl', [[0, '#E9F7FF'], [0.5, '#7FD3F7'], [1, '#2B8BC9']])}</defs><path d="M0 40L30 30L46 48L70 36L76 135H0Z" fill="#E7F1FB"/><path d="M200 34L176 28L156 46L130 38L124 135H200Z" fill="#DCEAF8"/>` +
  `<path d="M76 135L70 36L86 52L100 40L114 54L130 38L124 135Z" fill="url(#${p}gl)"/><path d="M86 52L94 135M114 54L108 135M100 40V135" stroke="#BFE8FF" stroke-width="1.2" opacity=".7"/>${lueur(p, 100, 110, 34, '#CFF2FF', 0.6)}` +
  `<path d="M0 40L30 30L46 48L70 36" stroke="#FFFFFF" stroke-width="2" fill="none"/><path d="M200 34L176 28L156 46L130 38" stroke="#FFFFFF" stroke-width="2" fill="none"/><path d="M20 60L40 64L30 90M160 70L180 64L186 96" stroke="#A9C8EA" stroke-width="1.2" fill="none"/>`

const a27: Art = (p) => {
  const cols = ['#E5484D', '#F59E0B', '#F7D046', '#3BB273', '#2F6BFF', '#7C4DFF']
  return `${fond(p, ['#6E7FA8', '#A9BCDD', '#E3EAF5'])}${nuage(40, 26, 18, '#5D6688', 0.85)}${nuage(170, 20, 22, '#5D6688', 0.85)}${cols.map((c, i) => `<path d="M${30 + i * 4} 120A${70 - i * 4} ${70 - i * 4} 0 0 1 ${170 - i * 4} 120" stroke="${c}" stroke-width="4" fill="none" opacity=".75"/>`).join('')}` +
    `${montagne(30, 110, 100, 50, '#7F93BF', '#6880B0', '#F5F8FF')}${montagne(176, 110, 110, 56, '#788CBA', '#6179AB', '#F5F8FF')}<path d="M0 110C60 100 140 104 200 100V135H0Z" fill="#5E9A5B"/><path d="M0 122C70 114 130 120 200 112V135H0Z" fill="#4C8549"/><path d="M90 135C96 124 108 118 120 112" stroke="#9FC8E8" stroke-width="3" fill="none"/>`
}

const a28: Art = (p) => {
  const r = R(28)
  let fissures = ''
  for (let i = 0; i < 8; i++) fissures += `<path d="M${f(20 + r() * 80)} ${f(r() * 135)}l${f(r() * 10 - 5)} ${f(10 + r() * 14)}l${f(r() * 8 - 4)} ${f(8 + r() * 10)}" stroke="#2E2936" stroke-width="1" fill="none"/>`
  return `${fond(p, ['#9DB9E8', '#D8E4F6'])}<path d="M120 135L150 60L200 70V135Z" fill="#7E8EB2" opacity=".5"/>${crete(281, 118, 3, '#5E7D55')}${[130, 150, 168, 182].map((x, i) => `<circle cx="${x}" cy="${120 + (i % 2) * 2}" r="3" fill="#3E5E40"/>`).join('')}<path d="M140 135C150 128 160 126 175 124" stroke="#8FC1E3" stroke-width="2" fill="none"/>` +
    `<path d="M0 0H110C104 30 118 60 106 90C100 110 112 124 108 135H0Z" fill="#5A5266"/><path d="M110 0C104 30 118 60 106 90C100 110 112 124 108 135H96C100 110 92 90 98 60C102 30 96 10 98 0Z" fill="#6E6680"/>${fissures}` +
    `<path d="M104 0V44" stroke="#F2A33A" stroke-width="1.2"/>${personne(110, 66, 1.3, '#E5484D', 'grimpe')}<path d="M108 52l3 -3" stroke="#2B2F4A" stroke-width="2"/>`
}

const a29: Art = (p) => {
  const nuages = (y: number, col: string, seed: number) => {
    const r = R(seed)
    let d = `M0 ${y}`
    let x = 0
    while (x < 200) {
      const w = 18 + r() * 22
      d += `q${f(w / 2)} ${f(-(6 + r() * 8) * 2)} ${f(w)} 0`
      x += w
    }
    return `<path d="${d}L${f(x)} 280L0 280Z" fill="${col}"/>`
  }
  return `<defs>${G(p + 's', [[0, '#3C5BA6'], [0.5, '#9FB6E6'], [0.8, '#FFD9A0'], [1, '#FFE9C2']])}${G(p + 'dr', [[0, '#5B9BFF'], [1, '#1D4ED8']], 0, 0, 1, 0)}</defs><rect width="200" height="280" fill="url(#${p}s)"/>${soleil(p, 160, 190, 22, '#FFF4D0', '#FFD08A')}` +
    `${nuages(200, '#FFE7C2', 291)}${nuages(222, '#F6CFA2', 292)}<path d="M20 280L100 96L116 120L128 108L190 280Z" fill="#6C7DAA"/><path d="M100 96L116 120L128 108L190 280H118L106 170Z" fill="#53628F"/><path d="M100 96L112 126L104 122L96 132L92 116Z" fill="#F5F8FF"/>${nuages(250, '#FFF3DE', 293)}` +
    `<path d="M100 96V52" stroke="#3B3F55" stroke-width="2.4"/><path d="M100 54C112 50 122 58 136 54C130 62 132 70 136 76C122 80 112 72 100 76Z" fill="url(#${p}dr)"/><path d="M110 60l4 10 4-10M120 62l3 8" stroke="#fff" stroke-width="1.6" fill="none" opacity=".85"/>${personne(92, 104, 1.1, '#2B2F4A', 'bras')}`
}

const a30: Art = (p) =>
  `${fond(p, ['#071230', '#14306A', '#2B4E8C'], 280)}${etoiles(30, 90, 200, 160)}${aurore(p, 30, 120, ['#5CF0B0', '#8F7BFF'], 5)}` +
  `<path d="M-10 280L100 110L210 280Z" fill="#2A3D6E"/><path d="M100 110L210 280H120L104 200Z" fill="#1E2E58"/><path d="M100 110L124 150L112 146L104 160L96 146L84 152Z" fill="#E9F1FF"/>` +
  `<g stroke="#DCE8FF" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"><path d="M86 176q6 4 12 0M104 176q6 4 12 0"/><path d="M92 196q8 6 16 0"/></g>${montagne(30, 280, 90, 70, '#22335E', '#1A2850', '#C9D6F0')}${montagne(176, 280, 90, 80, '#22335E', '#1A2850', '#C9D6F0')}${sapin(60, 278, 26, '#0F1C3A')}${sapin(140, 278, 30, '#0F1C3A')}`

export const SOMMETS: Record<number, Art> = { 16: a16, 17: a17, 18: a18, 19: a19, 20: a20, 21: a21, 22: a22, 23: a23, 24: a24, 25: a25, 26: a26, 27: a27, 28: a28, 29: a29, 30: a30 }
void oiseau
void herbe
void soleil
