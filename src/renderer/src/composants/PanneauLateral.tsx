// Panneaux intégrés à droite : Musique (Spotify, Apple Music, YouTube Music…) et Messages (Instagram sans Reels, Snapchat…).
// Comme pour les IA : les services tournent DANS WorkOS, avec leur session gardée (connexion une seule fois).
// Les pages restent chargées quand le panneau est fermé : la musique continue de jouer.
// - À la première ouverture, on demande quelles applis montrer (modifiable ensuite : bouton ⚙ du panneau).
// - Les pages sont zoomées pour tenir dans le panneau (Spotify, Apple Music… sont pensés pour un grand écran).
// - Messages : ★ épingle la conversation ouverte, pour la rouvrir d'un clic (ici et dans la barre du bas).

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Icone } from './Icone'
import { api, ecouter, initiales } from '../lib/api'
import { jouer } from '../lib/sons'
import { maj, toast, useMagasin, VIDE, VIDE_OBJ } from '../lib/store'

interface Service {
  id: string
  nom: string
  sousTitre?: string
  url?: string
  web?: string
  couleur: string
  logoCouleur?: string
}

export interface Conversation {
  id: string
  nom: string
  service: string
  url: string
}

type WebView = HTMLElement & { reload: () => void; loadURL: (u: string) => Promise<void>; getURL: () => string; setZoomFactor: (z: number) => void }

const CONFIG = {
  // largeur « de bureau » visée : la page est réduite pour que cette largeur tienne dans le panneau
  musique: { titre: 'Musique', config: 'musique', partition: 'persist:musique', icone: 'note', largeurPage: 1000 },
  messages: { titre: 'Messages', config: 'messages', partition: 'persist:messages', icone: 'message', largeurPage: 820 }
} as const

/** Ajuste le zoom d'une page pour que sa mise en page « grand écran » tienne dans la largeur disponible. */
function ajusterZoom(el: WebView, largeurPage: number) {
  const w = el.getBoundingClientRect().width
  if (!w) return
  try {
    el.setZoomFactor(Math.max(0.6, Math.min(1, w / largeurPage)))
  } catch {
    /* page pas encore prête */
  }
}

function Choix({ type, services, actifs, fermer }: { type: 'musique' | 'messages'; services: Service[]; actifs: string[] | undefined; fermer?: () => void }) {
  const [sel, setSel] = useState<Set<string>>(new Set(actifs ?? []))
  const panneaux = useMagasin((e) => e.reglages.panneaux ?? VIDE_OBJ)
  async function valider() {
    if (!sel.size) return toast('Choisis au moins une appli.', 'info')
    jouer('coche')
    await api('reglages:modifier', { panneaux: { ...panneaux, [type]: services.filter((s) => sel.has(s.id)).map((s) => s.id) } })
    fermer?.()
  }
  return (
    <div className="absolute inset-0 z-10 flex flex-col gap-4 p-6 overflow-y-auto" style={{ background: 'color-mix(in srgb, var(--fond) 94%, transparent)' }}>
      <div>
        <h3 className="m-0 text-[18px] font-bold">{type === 'musique' ? 'Quelles applis de musique utilises-tu ?' : 'Quelles messageries utilises-tu ?'}</h3>
        <p className="m-0 mt-1 text-[13px]" style={{ color: 'var(--texte2)' }}>
          Seules celles-ci seront affichées. Tu pourras changer avec le bouton ⚙ du panneau.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {services.map((s) => {
          const coche = sel.has(s.id)
          return (
            <button
              key={s.id}
              className="border-0 rounded-2xl p-3 flex items-center gap-3 text-left"
              style={{ background: coche ? 'color-mix(in srgb, var(--accent) 14%, transparent)' : 'var(--piste)', outline: coche ? '2px solid var(--accent)' : 'none' }}
              onClick={() => (jouer('tick'), setSel((x) => (x.has(s.id) ? new Set([...x].filter((y) => y !== s.id)) : new Set([...x, s.id]))))}
              aria-pressed={coche}
            >
              <span className="w-9 h-9 rounded-xl flex items-center justify-center overflow-hidden flex-none" style={{ background: s.logoCouleur ? '#fff' : s.couleur }}>
                {s.logoCouleur ? <img src={s.logoCouleur} alt="" className="w-6 h-6 object-contain" /> : <span className="text-[11px] font-bold text-white">{initiales(s.nom)}</span>}
              </span>
              <span className="text-[14px] font-semibold flex-1">{s.nom}</span>
              <span className="w-5 h-5 rounded-full flex items-center justify-center flex-none" style={{ background: coche ? 'var(--accent)' : 'transparent', border: coche ? 'none' : '2px solid var(--texte2)' }}>
                {coche && <Icone nom="coche" taille={12} couleur="#fff" epaisseur={3} />}
              </span>
            </button>
          )
        })}
      </div>
      <div className="flex gap-2 justify-end">
        {fermer && actifs && (
          <button className="btn-verre h-10 px-4 text-[14px]" onClick={fermer}>
            Annuler
          </button>
        )}
        <button className="btn-noir h-10 px-5 text-[14px]" onClick={valider}>
          Valider
        </button>
      </div>
    </div>
  )
}

export function Panneau({ type, ouvert, integre }: { type: 'musique' | 'messages'; ouvert: boolean; integre?: boolean }) {
  const c = CONFIG[type]
  const [tous, setTous] = useState<Service[]>([])
  const actifs: string[] | undefined = useMagasin((e) => e.reglages.panneaux?.[type])
  const conversations: Conversation[] = useMagasin((e) => e.reglages.conversations ?? VIDE)
  const [choisir, setChoisir] = useState(false)
  const demande = useMagasin((e) => e.choisirApps === type)
  useEffect(() => {
    if (demande) {
      setChoisir(true)
      maj({ choisirApps: null })
    }
  }, [demande])
  const services = actifs?.length ? tous.filter((s) => actifs.includes(s.id)) : tous
  const choisi = useMagasin((e) => e.ongletPanneau[type])
  const [charges, setCharges] = useState<Set<string>>(new Set())
  const vues = useRef(new Map<string, WebView>())
  const actif = services.some((s) => s.id === choisi) ? choisi : services[0]?.id

  useEffect(() => {
    api('config', c.config).then(async (cfg) => {
      const liste: Service[] = cfg?.services ?? []
      for (const s of liste) s.logoCouleur = await api('logo:couleur', s.id).catch(() => undefined)
      setTous(liste)
    })
  }, [])

  useEffect(() => {
    if (ouvert && actif && actifs?.length) setCharges((x) => (x.has(actif) ? x : new Set([...x, actif])))
  }, [ouvert, actif, actifs])

  // Service demandé (ex. un logo de la carte Musique de l'accueil)
  useEffect(() => ecouter('panneau:service', (s: string) => maj((e) => ({ ongletPanneau: { ...e.ongletPanneau, [type]: s } }))), [])

  // Conversation épinglée ouverte depuis la barre du bas
  useEffect(
    () =>
      ecouter('ouvrir-conversation', (cv: Conversation) => {
        if (type !== 'messages') return
        maj((e) => ({ panneau: 'messages', ongletPanneau: { ...e.ongletPanneau, messages: cv.service } }))
        setCharges((x) => new Set([...x, cv.service]))
        setTimeout(() => vues.current.get(cv.service)?.loadURL(cv.url).catch(() => {}), 300)
      }),
    []
  )

  // Le zoom suit la largeur du panneau
  useEffect(() => {
    const f = () => vues.current.forEach((el) => ajusterZoom(el, c.largeurPage))
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])

  async function epingler() {
    const el = actif && vues.current.get(actif)
    if (!el) return
    const url = el.getURL()
    // nom de la conversation : titre de la page (ex. « (2) Léa • Instagram » → « Léa »)
    const nom = String((el as any).getTitle?.() ?? '')
      .replace(/^\(\d+\)\s*/, '')
      .replace(/\s*[•|·–-]\s.*$/, '')
      .trim()
      .slice(0, 28)
    const cv: Conversation = { id: String(Date.now()), nom: nom || services.find((s) => s.id === actif)?.nom || 'Conversation', service: actif!, url }
    await api('reglages:modifier', { conversations: [...conversations.filter((x) => x.url !== url), cv].slice(-8) })
    jouer('coche')
    toast('Conversation épinglée : elle est aussi dans la barre du bas.', 'succes')
  }

  async function retirer(id: string) {
    jouer('tick')
    await api('reglages:modifier', { conversations: conversations.filter((x) => x.id !== id) })
  }

  const s = services.find((x) => x.id === actif)
  const premiereFois = tous.length > 0 && !actifs
  return (
    <motion.div
      className={integre ? 'h-screen flex flex-col' : 'verre fixed z-[58] flex flex-col'}
      style={
        integre
          ? { background: 'color-mix(in srgb, var(--fond) 40%, transparent)' }
          : { right: 24, top: 96, bottom: 24, width: type === 'musique' ? 'min(760px, 56vw)' : 'min(640px, 50vw)', borderRadius: 28, background: 'color-mix(in srgb, var(--fond) 86%, transparent)', backdropFilter: 'blur(30px) saturate(180%)', pointerEvents: ouvert ? 'auto' : 'none' }
      }
      initial={false}
      animate={ouvert || integre ? { x: 0, opacity: 1 } : { x: 820, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      aria-hidden={!ouvert}
    >
      <div className="flex items-center gap-2 px-4 pt-4 pb-2">
        <Icone nom={c.icone} taille={18} couleur="var(--accent)" />
        <h2 className="m-0 text-[17px] font-bold">{c.titre}</h2>
        {s?.sousTitre && (
          <span className="text-[12px]" style={{ color: 'var(--texte2)' }}>
            · {s.sousTitre}
          </span>
        )}
        <div className="ml-auto flex gap-1">
          {type === 'messages' && actifs?.length ? (
            <button className="btn-verre h-8 px-3 flex items-center gap-1 text-[12px] font-semibold" title="Épingler cette conversation" onClick={epingler}>
              ★ Épingler
            </button>
          ) : null}
          <button className="btn-verre w-8 h-8 flex items-center justify-center p-0" aria-label="Choisir les applis" title="Choisir les applis affichées" onClick={() => (jouer('pop'), setChoisir(true))}>
            <Icone nom="reglages" taille={14} />
          </button>
          <button className="btn-verre w-8 h-8 flex items-center justify-center p-0" aria-label="Recharger" title="Recharger" onClick={() => actif && vues.current.get(actif)?.reload()}>
            <Icone nom="rafraichir" taille={13} />
          </button>
          <button className="btn-verre w-8 h-8 flex items-center justify-center p-0" aria-label="Fermer le panneau" title={type === 'musique' ? 'Fermer (la musique continue)' : 'Fermer'} onClick={() => (jouer('whoosh'), integre ? api('flottant:fermer', type) : maj({ panneau: null }))}>
            <Icone nom="fermer" taille={13} />
          </button>
        </div>
      </div>
      <div className="flex gap-1 px-3 pb-2 overflow-x-auto">
        {services.map((x) => (
          <button
            key={x.id}
            className="flex-none border-0 rounded-full h-9 pl-1 pr-3 flex items-center gap-2 text-[12px]"
            style={{ background: x.id === actif ? 'var(--bouton)' : 'var(--piste)', color: x.id === actif ? 'var(--bouton-texte)' : 'var(--texte)', fontWeight: x.id === actif ? 600 : 500 }}
            onClick={() => (jouer('onglet'), maj((e) => ({ ongletPanneau: { ...e.ongletPanneau, [type]: x.id } })))}
          >
            <span className="w-7 h-7 rounded-full flex items-center justify-center overflow-hidden" style={{ background: x.logoCouleur ? '#fff' : x.couleur }}>
              {x.logoCouleur ? <img src={x.logoCouleur} alt="" className="w-5 h-5 object-contain" /> : <span className="text-[10px] font-bold text-white">{initiales(x.nom)}</span>}
            </span>
            {x.nom}
          </button>
        ))}
      </div>
      {type === 'messages' && conversations.length > 0 && (
        <div className="flex gap-1 px-3 pb-2 overflow-x-auto">
          {conversations.map((cv) => (
            <span key={cv.id} className="flex-none flex items-center rounded-full text-[12px] font-medium" style={{ background: 'var(--piste)' }}>
              <button className="border-0 bg-transparent pl-3 pr-1 h-8 flex items-center gap-1" onClick={() => (jouer('pop'), maj((e) => ({ ongletPanneau: { ...e.ongletPanneau, messages: cv.service } })), setCharges((x) => new Set([...x, cv.service])), setTimeout(() => vues.current.get(cv.service)?.loadURL(cv.url).catch(() => {}), 200))}>
                ★ {cv.nom}
              </button>
              <button className="border-0 bg-transparent w-7 h-8 flex items-center justify-center p-0 opacity-50 hover:opacity-100" aria-label={`Retirer ${cv.nom}`} onClick={() => retirer(cv.id)}>
                <Icone nom="fermer" taille={10} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="relative flex-1 mx-3 mb-3 rounded-[20px] overflow-hidden" style={{ background: '#fff' }}>
        {services
          .filter((x) => charges.has(x.id))
          .map((x) => (
            <webview
              key={x.id}
              ref={(el: any) => {
                if (!el || vues.current.get(x.id) === el) return
                vues.current.set(x.id, el)
                el.addEventListener('dom-ready', () => ajusterZoom(el, c.largeurPage))
              }}
              src={x.url ?? x.web}
              partition={c.partition}
              allowpopups={true}
              style={{ position: 'absolute', inset: 0, visibility: x.id === actif ? 'visible' : 'hidden' }}
            />
          ))}
        <AnimatePresence>
          {(premiereFois || choisir) && tous.length > 0 && (
            <motion.div key="choix" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Choix type={type} services={tous} actifs={actifs} fermer={() => setChoisir(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

export function PanneauxLateraux() {
  const panneau = useMagasin((e) => e.panneau)
  const [vus, setVus] = useState<Set<string>>(new Set())
  useEffect(() => {
    if (panneau) setVus((v) => (v.has(panneau) ? v : new Set([...v, panneau])))
  }, [panneau])
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && panneau && maj({ panneau: null })
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [panneau])
  return (
    <>
      {vus.has('musique') && <Panneau type="musique" ouvert={panneau === 'musique'} />}
      {/* toujours monté (sans rien charger) : il reçoit les conversations ouvertes depuis la barre du bas */}
      <Panneau type="messages" ouvert={panneau === 'messages'} />
    </>
  )
}
