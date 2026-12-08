// Contenu du panneau IA : onglets Claude / ChatGPT / Gemini (versions web, session gardée), capture d'écran, détacher.

import { useEffect, useRef, useState } from 'react'
import { Icone } from '../composants/Icone'
import { api } from '../lib/api'
import { jouer } from '../lib/sons'
import { toast } from '../lib/store'
import type { Assistant } from '../../../shared/types'

type WebView = HTMLElement & { getWebContentsId: () => number; reload: () => void; focus: () => void }

export function PanneauIA({ flottant, fermer, detacher, masquer }: { flottant?: boolean; fermer?: () => void; detacher?: () => void; masquer?: (m: boolean) => void }) {
  const [assistants, setAssistants] = useState<Assistant[]>([])
  const [actif, setActif] = useState(() => localStorage.getItem('ia:actif') || 'claude')
  const [charges, setCharges] = useState<Set<string>>(new Set())
  const [capture, setCapture] = useState<string | null>(null)
  const vues = useRef(new Map<string, WebView>())

  useEffect(() => {
    api('ia:liste').then((l) => l && setAssistants(l))
    if (new URLSearchParams(location.hash.split('?')[1]).get('id')) setActif(new URLSearchParams(location.hash.split('?')[1]).get('id')!)
  }, [])

  useEffect(() => {
    localStorage.setItem('ia:actif', actif)
    setCharges((c) => new Set([...c, actif]))
  }, [actif])

  async function capturer() {
    jouer('pop')
    masquer?.(true)
    try {
      const apercu = await api('ia:capturer')
      setCapture(apercu)
      const v = vues.current.get(actif)
      if (v) {
        v.focus()
        await api('ia:coller', v.getWebContentsId())
      }
      toast('Capture collée dans la conversation : pose ta question !', 'succes')
    } catch (e) {
      toast((e as Error).message, 'erreur')
    } finally {
      masquer?.(false)
      setTimeout(() => setCapture(null), 2500)
    }
  }

  const a = assistants.find((x) => x.id === actif)

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2" style={flottant ? ({ WebkitAppRegion: 'drag' } as any) : undefined}>
        <div className="flex gap-1 rounded-full p-1" style={{ background: 'var(--piste)', WebkitAppRegion: 'no-drag' } as any}>
          {assistants.map((x) => (
            <button
              key={x.id}
              className="border-0 rounded-full h-8 px-3 text-[12px] flex items-center gap-1"
              style={{ background: x.id === actif ? '#fff' : 'transparent', fontWeight: x.id === actif ? 600 : 500, color: x.id === actif ? '#0F1424' : 'var(--texte2)' }}
              onClick={() => (jouer('onglet'), setActif(x.id))}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: x.couleur }} />
              {x.nom}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-1" style={{ WebkitAppRegion: 'no-drag' } as any}>
          <button className="btn-verre h-8 px-3 text-[12px] flex items-center gap-1" title="Capture l’écran (sans ce panneau) et la colle dans la conversation" onClick={capturer}>
            <Icone nom="capture" taille={14} /> Capture
          </button>
          {!flottant && detacher && (
            <button className="btn-verre w-8 h-8 flex items-center justify-center p-0" title="Détacher en fenêtre flottante (au-dessus d’Unreal ou de Blender)" aria-label="Détacher" onClick={detacher}>
              <Icone nom="detacher" taille={14} />
            </button>
          )}
          <button className="btn-verre w-8 h-8 flex items-center justify-center p-0" aria-label="Recharger" title="Recharger" onClick={() => vues.current.get(actif)?.reload()}>
            <Icone nom="rafraichir" taille={13} />
          </button>
          <button className="btn-verre w-8 h-8 flex items-center justify-center p-0" aria-label="Fermer" onClick={() => (flottant ? api('ia:fermer-detache') : fermer?.())}>
            <Icone nom="fermer" taille={13} />
          </button>
        </div>
      </div>
      <div className="relative flex-1 mx-2 mb-2 rounded-[18px] overflow-hidden" style={{ background: '#fff' }}>
        {assistants
          .filter((x) => charges.has(x.id))
          .map((x) => (
            <webview
              key={x.id}
              ref={(el: any) => el && vues.current.set(x.id, el)}
              src={x.url}
              partition="persist:ia"
              allowpopups={true}
              style={{ position: 'absolute', inset: 0, visibility: x.id === actif ? 'visible' : 'hidden' }}
            />
          ))}
        {!a && <div className="p-6 text-[14px]">Aucun assistant configuré (config/ia.json).</div>}
        {capture && <img src={capture} alt="Capture" className="absolute right-3 bottom-3 w-40 rounded-xl shadow-lg border-2 border-white" />}
      </div>
    </div>
  )
}
