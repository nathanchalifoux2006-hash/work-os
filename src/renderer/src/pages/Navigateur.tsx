// Navigateur intégré : onglets simples, précédent / suivant, barre d'adresse. Seul navigateur en mode verrouillé.
// Toujours monté (caché quand on est sur un autre onglet) pour garder les pages ouvertes.

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Verre } from '../composants/Verre'
import { Icone } from '../composants/Icone'
import { api, ecouter, formatMinuteur } from '../lib/api'
import { jouer } from '../lib/sons'
import { demanderJeton, maj, toast, useMagasin } from '../lib/store'

interface Onglet {
  id: number
  url: string
  titre: string
  icone?: string
}

type WebView = HTMLElement & {
  loadURL: (u: string) => Promise<void>
  goBack: () => void
  goForward: () => void
  canGoBack: () => boolean
  canGoForward: () => boolean
  reload: () => void
  getURL: () => string
  getWebContentsId: () => number
  executeJavaScript: (code: string) => Promise<unknown>
}

let compteur = 1
const verdicts = new Map<string, 'tuto' | 'musique' | 'divertissement' | 'incertain'>()

function versUrl(saisie: string) {
  const s = saisie.trim()
  if (/^https?:\/\//i.test(s)) return s
  if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(s)) return 'https://' + s
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(s)
}

function domaine(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

export function Navigateur({ visible, fenetre = false }: { visible: boolean; fenetre?: boolean }) {
  const demande = useMagasin((e) => e.urlNavigateur)
  const objectif = useMagasin((e) => e.etat?.session?.objectif?.texte)
  const youtubeBloque = useMagasin((e) => e.etat?.youtubeBloqueJusqua ?? 0)
  const [onglets, setOnglets] = useState<Onglet[]>([])
  const [actif, setActif] = useState(0)
  const [adresse, setAdresse] = useState('')
  const [bloque, setBloque] = useState<Record<number, string | null>>({})
  // Analyse des sites inconnus : raison d'un blocage, page en cours d'analyse, question quand WorkOS n'est pas sûr
  const [raisons, setRaisons] = useState<Record<number, { texte?: string; corrigeable?: boolean; revenu?: boolean } | undefined>>({})
  const [analyse, setAnalyse] = useState<Record<number, string | null>>({})
  const [question, setQuestion] = useState<{ ongletId: number; domaine: string; raison: string } | null>(null)
  // Après un verdict « divertissement », WorkOS revient en arrière derrière l'écran de blocage :
  // ces navigations-là (jusqu'à l'heure notée) ne doivent pas effacer le blocage.
  const retourAuto = useRef(new Map<number, number>())
  const [alerte, setAlerte] = useState<{ ongletId: number; url: string; reste: number; douce: boolean } | null>(null)
  const vues = useRef(new Map<number, WebView>())
  const [, maintenant] = useState(0)

  // Ouvre une adresse demandée ailleurs dans l'app (catégorie École, musique web, IA, installation…)
  useEffect(() => {
    if (!demande) return
    ouvrir(demande, true)
    maj({ urlNavigateur: null })
  }, [demande])

  useEffect(() => {
    const off = [
      ecouter('site-bloque', (d: { url: string; domaine: string; raison?: string; corrigeable?: boolean; wcId?: number }) => {
        jouer('erreur')
        const id = ongletDe(d.wcId)
        setRaisons((r) => ({ ...r, [id]: { texte: d.raison, corrigeable: d.corrigeable } }))
        setAnalyse((a) => ({ ...a, [id]: null }))
        setBloque((b) => ({ ...b, [id]: d.domaine || d.url }))
      }),
      ecouter('site-analyse', (d: { domaine: string; wcId?: number }) => {
        const id = ongletDe(d.wcId)
        setAnalyse((a) => ({ ...a, [id]: d.domaine }))
        // la page tarde à se charger : on la montre quand même après 8 s
        setTimeout(() => setAnalyse((a) => (a[id] === d.domaine ? { ...a, [id]: null } : a)), 8000)
      }),
      ecouter('site-verdict', (d: { domaine: string; usage: 'travail' | 'divertissement' | 'incertain'; raison: string; wcId?: number }) => {
        const id = ongletDe(d.wcId)
        setAnalyse((a) => ({ ...a, [id]: null }))
        if (d.usage === 'travail') {
          toast(`${d.domaine} : site de travail ✓`, 'succes')
          return
        }
        if (d.usage === 'incertain') {
          setQuestion({ ongletId: id, domaine: d.domaine, raison: d.raison })
          return
        }
        jouer('erreur')
        quitterVersBlocage(id, d.domaine, d.raison, true)
      }),
      ecouter('nouvel-onglet', (d: { url: string }) => ouvrir(d.url, true)),
      ecouter('youtube-ferme', () => fermerYoutube())
      // les téléchargements s'affichent dans l'étagère (composants/Etagere.tsx)
    ]
    return () => off.forEach((f) => f())
  }, [])

  const actifRef = useRef(actif)
  actifRef.current = actif
  const ongletActif = onglets.find((o) => o.id === actif)

  /** Onglet d'une page (par l'identifiant de son contenu web), sinon l'onglet affiché. */
  function ongletDe(wcId?: number): number {
    if (wcId !== undefined)
      for (const [id, el] of vues.current) {
        try {
          if (el.getWebContentsId() === wcId) return id
        } catch {
          /* webview pas encore prêt */
        }
      }
    return actifRef.current
  }

  /** Divertissement : l'écran de blocage s'affiche tout de suite, et l'onglet quitte la page derrière (le son s'arrête). */
  function quitterVersBlocage(id: number, domaine: string, raison: string | undefined, corrigeable: boolean) {
    if ((retourAuto.current.get(id) ?? 0) > Date.now()) return // déjà en train de quitter la page
    retourAuto.current.set(id, Date.now() + 3000)
    setRaisons((r) => ({ ...r, [id]: { texte: raison, corrigeable, revenu: true } }))
    setBloque((b) => ({ ...b, [id]: domaine }))
    const el = vues.current.get(id)
    if (el?.canGoBack()) el.goBack()
    else el?.loadURL('about:blank').catch(() => {})
  }

  async function classer(domaine: string, usage: 'travail' | 'divertissement') {
    jouer('tick')
    await api('sites:choisir', domaine, usage)
    const q = question
    setQuestion(null)
    if (usage === 'travail') {
      toast(`${domaine} classé travail`, 'succes')
      if (q && bloque[q.ongletId]) {
        setBloque((b) => ({ ...b, [q.ongletId]: null }))
        vues.current.get(q.ongletId)?.loadURL('https://' + domaine).catch(() => {})
      }
    } else if (q) quitterVersBlocage(q.ongletId, domaine, 'Classé par toi', false)
  }

  useEffect(() => {
    if (ongletActif) setAdresse(ongletActif.url)
  }, [actif])

  // Compte à rebours de l'avertissement YouTube
  useEffect(() => {
    if (!alerte) return
    if (alerte.reste <= 0) {
      if (!alerte.douce) {
        api('youtube:penaliser', alerte.url).then((r) => {
          jouer('erreur')
          toast(`YouTube est bloqué ${r.minutes} min. Retourne créer !`, 'erreur')
        })
      }
      setAlerte(null)
      return
    }
    // alerte forte : la vidéo reste en pause, un son marque les 5 dernières secondes
    if (!alerte.douce) {
      vues.current.get(alerte.ongletId)?.executeJavaScript("document.querySelector('video') && document.querySelector('video').pause()").catch(() => {})
      if (alerte.reste <= 5) jouer('tick')
    }
    const t = setTimeout(() => setAlerte((a) => a && { ...a, reste: a.reste - 1 }), 1000)
    return () => clearTimeout(t)
  }, [alerte])

  useEffect(() => {
    if (!youtubeBloque) return
    const t = setInterval(() => maintenant((x) => x + 1), 1000)
    return () => clearInterval(t)
  }, [youtubeBloque])

  // Signale le site affiché (pour le temps par site, phase 5)
  useEffect(() => {
    const t = setInterval(() => {
      if (visible && ongletActif && !document.hidden) api('navigateur:actif', domaine(ongletActif.url)).catch(() => {})
    }, 5000)
    return () => clearInterval(t)
  }, [visible, ongletActif?.url])

  function ouvrir(url: string, nouvelOnglet: boolean) {
    const u = versUrl(url)
    if (!nouvelOnglet && ongletActif) {
      vues.current.get(ongletActif.id)?.loadURL(u).catch(() => {})
      setBloque((b) => ({ ...b, [ongletActif.id]: null }))
      return
    }
    // réutilise un onglet déjà ouvert sur le même site
    const existant = onglets.find((o) => domaine(o.url) === domaine(u) && domaine(u) !== 'youtube.com')
    if (existant && nouvelOnglet) {
      setActif(existant.id)
      vues.current.get(existant.id)?.loadURL(u).catch(() => {})
      return
    }
    const id = compteur++
    setOnglets((o) => [...o, { id, url: u, titre: domaine(u) }])
    setActif(id)
    setAdresse(u)
  }

  function fermer(id: number) {
    jouer('pop')
    vues.current.delete(id)
    setOnglets((o) => {
      const reste = o.filter((x) => x.id !== id)
      if (actif === id) setActif(reste[reste.length - 1]?.id ?? 0)
      return reste
    })
  }

  function fermerYoutube() {
    setAlerte(null)
    setOnglets((o) => {
      const reste = o.filter((x) => !/youtube\.com/.test(domaine(x.url)) || /^music\./.test(domaine(x.url)))
      for (const x of o) if (!reste.includes(x)) vues.current.delete(x.id)
      setActif(reste[reste.length - 1]?.id ?? 0)
      return reste
    })
  }

  function brancher(o: Onglet, el: WebView | null) {
    if (!el || vues.current.get(o.id) === el) return
    vues.current.set(o.id, el)
    const majOnglet = (p: Partial<Onglet>) => setOnglets((l) => l.map((x) => (x.id === o.id ? { ...x, ...p } : x)))
    const nav = (e: any) => {
      majOnglet({ url: e.url })
      if (o.id === actifRef.current) setAdresse(e.url)
      // retour arrière fait par WorkOS après un verdict « divertissement » : le blocage reste affiché
      if ((retourAuto.current.get(o.id) ?? 0) > Date.now()) return
      setRaisons((r) => ({ ...r, [o.id]: undefined }))
      setBloque((b) => ({ ...b, [o.id]: null }))
      setQuestion((q) => (q?.ongletId === o.id ? null : q))
    }
    el.addEventListener('did-navigate', nav)
    el.addEventListener('did-navigate-in-page', (e: any) => e.isMainFrame && nav(e))
    el.addEventListener('page-title-updated', (e: any) => majOnglet({ titre: e.title }))
    el.addEventListener('page-favicon-updated', (e: any) => majOnglet({ icone: e.favicons?.[0] }))
    el.addEventListener('ipc-message', async (e: any) => {
      if (e.channel === 'youtube-video') {
        const v = e.args[0]
        const r = await api('youtube:verdict', v)
        verdicts.set(v.url, r.verdict)
        if (r.verdict === 'divertissement') {
          jouer('erreur')
          api('youtube:avertir', v.url)
          setAlerte({ ongletId: o.id, url: v.url, reste: r.avertissement, douce: false })
        } else if (r.verdict === 'incertain') setAlerte({ ongletId: o.id, url: v.url, reste: 6, douce: true })
        else setAlerte((a) => (a?.ongletId === o.id ? null : a))
      }
      if (e.channel === 'youtube-lecture') {
        const v = e.args[0]
        if (verdicts.get(v.url) === 'tuto') api('youtube:tuto', { url: v.url, titre: v.titre, secondes: 5 }).catch(() => {})
      }
    })
  }

  function retourDepuisAlerte() {
    jouer('pop')
    const el = alerte && vues.current.get(alerte.ongletId)
    if (el?.canGoBack()) el.goBack()
    else el?.loadURL('https://www.youtube.com/').catch(() => {})
    setAlerte(null)
  }

  async function accesTemporaire(d: string) {
    const j = await demanderJeton(`Accès temporaire à ${d}`)
    if (!j) return
    try {
      const minutes = await api('sites:temporaire', d, j)
      toast(`${d} autorisé ${minutes} min`, 'succes')
      setBloque((b) => ({ ...b, [actif]: null }))
      ouvrir('https://' + d, false)
    } catch (e) {
      toast((e as Error).message, 'erreur')
    }
  }

  const resteYoutube = Math.max(0, Math.round((youtubeBloque - Date.now()) / 1000))

  return (
    <div className="flex flex-col gap-3" style={{ display: visible ? 'flex' : 'none', height: fenetre ? '100%' : 'calc(100vh - 150px)' }}>
      <Verre rayon={22} className="flex items-center gap-2 p-2">
        <button className="btn-verre w-9 h-9 flex items-center justify-center p-0" aria-label="Précédent" onClick={() => ongletActif && vues.current.get(ongletActif.id)?.goBack()}>
          <Icone nom="retour" taille={16} />
        </button>
        <button className="btn-verre w-9 h-9 flex items-center justify-center p-0" aria-label="Suivant" onClick={() => ongletActif && vues.current.get(ongletActif.id)?.goForward()}>
          <Icone nom="avance" taille={16} />
        </button>
        <button className="btn-verre w-9 h-9 flex items-center justify-center p-0" aria-label="Recharger" onClick={() => ongletActif && vues.current.get(ongletActif.id)?.reload()}>
          <Icone nom="rafraichir" taille={15} />
        </button>
        <form
          className="flex-1 min-w-0"
          onSubmit={(e) => {
            e.preventDefault()
            ouvrir(adresse, !ongletActif)
          }}
        >
          <input className="champ w-full text-[13px] py-2" value={adresse} onChange={(e) => setAdresse(e.target.value)} onFocus={(e) => e.target.select()} placeholder="Adresse d’un site autorisé, ou un tuto à chercher sur YouTube" aria-label="Barre d’adresse" />
        </form>
        <button className="btn-noir w-9 h-9 flex items-center justify-center p-0" aria-label="Nouvel onglet" title="Nouvel onglet" onClick={() => ouvrir('https://www.youtube.com/', true)}>
          <Icone nom="plus" taille={16} couleur="currentColor" />
        </button>
      </Verre>

      {onglets.length > 0 && (
        <div className="flex gap-1 overflow-x-auto pb-1">
          {onglets.map((o) => (
            <div
              key={o.id}
              className="flex items-center gap-2 h-9 pl-3 pr-1 rounded-full text-[12px] cursor-pointer flex-none max-w-[220px]"
              style={{ background: o.id === actif ? 'var(--verre-haut)' : 'var(--piste)', border: '1px solid var(--verre-bord)', fontWeight: o.id === actif ? 600 : 500 }}
              onClick={() => (jouer('tick'), setActif(o.id))}
            >
              {o.icone ? <img src={o.icone} alt="" className="w-4 h-4" /> : <Icone nom="globe" taille={13} />}
              <span className="truncate">{o.titre || domaine(o.url)}</span>
              <button className="border-0 bg-transparent p-1 rounded-full" aria-label="Fermer l’onglet" onClick={(e) => (e.stopPropagation(), fermer(o.id))}>
                <Icone nom="fermer" taille={11} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="relative flex-1 rounded-[24px] overflow-hidden verre">
        {onglets.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3" style={{ color: 'var(--texte2)' }}>
            <Icone nom="globe" taille={40} couleur="var(--texte2)" />
            <span className="text-[15px]">Tape l’adresse d’un site autorisé ou cherche un tuto.</span>
          </div>
        )}
        {onglets.map((o) => (
          <webview
            key={o.id}
            ref={(el: any) => brancher(o, el)}
            src={o.url}
            partition="persist:navigateur"
            style={{ position: 'absolute', inset: 0, visibility: o.id === actif && !bloque[o.id] && !analyse[o.id] ? 'visible' : 'hidden' }}
          />
        ))}

        <AnimatePresence>
          {analyse[actif] && !bloque[actif] && (
            <motion.div key="analyse" className="absolute inset-0 flex items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ background: 'var(--fond)' }}>
              <Verre rayon={28} className="px-8 py-6 flex items-center gap-4">
                <motion.span className="w-10 h-10 rounded-full flex-none" style={{ border: '3px solid var(--piste)', borderTopColor: 'var(--accent)' }} animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }} />
                <span className="flex flex-col">
                  <b className="text-[15px]">Analyse de {analyse[actif]}…</b>
                  <span className="text-[13px]" style={{ color: 'var(--texte2)' }}>
                    WorkOS vérifie si c’est un site de travail ou de divertissement.
                  </span>
                </span>
              </Verre>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {question && question.ongletId === actif && !bloque[actif] && (
            <motion.div key="question" className="absolute top-4 left-1/2 z-10" initial={{ opacity: 0, y: -12, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: -12, x: '-50%' }}>
              <Verre rayon={20} className="pl-5 pr-2 py-2 flex items-center gap-3 text-[14px]">
                <Icone nom="cible" taille={16} couleur="#E5A50A" />
                <span>
                  <b>{question.domaine}</b>, c’est pour quoi ?
                </span>
                <button className="btn-noir h-9 px-4 text-[13px]" onClick={() => classer(question.domaine, 'travail')}>
                  Travail
                </button>
                <button className="btn-verre h-9 px-4 text-[13px]" onClick={() => classer(question.domaine, 'divertissement')}>
                  Divertissement
                </button>
                <button className="border-0 bg-transparent p-2" aria-label="Plus tard" title="Plus tard (permis 2 h)" onClick={() => setQuestion(null)}>
                  <Icone nom="fermer" taille={12} />
                </button>
              </Verre>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {bloque[actif] && (
            <motion.div key="bloque" className="absolute inset-0 flex items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ background: 'var(--fond)' }}>
              <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}>
                <Verre rayon={32} className="p-10 flex flex-col items-center gap-4 text-center" style={{ width: 480 }}>
                  <motion.div animate={{ rotate: [0, -8, 8, -4, 0] }} transition={{ duration: 0.6, delay: 0.2 }} className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(232,54,79,.12)' }}>
                    <Icone nom="cadenas" taille={30} couleur="#E8364F" />
                  </motion.div>
                  <h2 className="m-0 text-[26px] font-bold">Site bloqué</h2>
                  <span className="text-[15px] font-semibold rounded-full px-4 py-1" style={{ background: 'var(--piste)' }}>
                    {bloque[actif]}
                  </span>
                  {raisons[actif]?.texte && (
                    <p className="m-0 text-[14px] font-medium" style={{ color: '#C2334D' }}>
                      Divertissement · {raisons[actif]!.texte}
                    </p>
                  )}
                  <p className="m-0 text-[14px]" style={{ color: 'var(--texte2)' }}>
                    {objectif ? (
                      <>
                        Rappel de ton objectif : <b style={{ color: 'var(--texte)' }}>{objectif}</b>
                      </>
                    ) : (
                      raisons[actif]?.texte ? 'Reviens à ta création !' : 'Ce site n’est pas dans ta liste. Reviens à ta création !'
                    )}
                  </p>
                  <div className="flex gap-2">
                    <button
                      className="btn-noir souleve h-11 px-6 text-[14px]"
                      onClick={() => {
                        setBloque((b) => ({ ...b, [actif]: null }))
                        // déjà revenu à la page d'avant (blocage après analyse) : on la montre simplement
                        if (raisons[actif]?.revenu) return setRaisons((r) => ({ ...r, [actif]: undefined }))
                        const el = ongletActif && vues.current.get(ongletActif.id)
                        if (el?.canGoBack()) el.goBack()
                        else if (ongletActif) fermer(ongletActif.id)
                      }}
                    >
                      Retour
                    </button>
                    {raisons[actif]?.corrigeable && (
                      <button
                        className="btn-verre souleve h-11 px-5 text-[14px]"
                        onClick={async () => {
                          const d = bloque[actif]!
                          jouer('tick')
                          await api('sites:choisir', d, 'travail')
                          toast(`${d} classé travail`, 'succes')
                          setBloque((b) => ({ ...b, [actif]: null }))
                          vues.current.get(actif)?.loadURL('https://' + d).catch(() => {})
                        }}
                      >
                        C’est pour mon travail
                      </button>
                    )}
                    {!/youtube\.com$/.test(bloque[actif] ?? '') && !raisons[actif]?.corrigeable && (
                      <button className="btn-verre souleve h-11 px-5 text-[14px]" onClick={() => accesTemporaire(bloque[actif]!)}>
                        Accès temporaire (mot de passe)
                      </button>
                    )}
                  </div>
                  {/youtube\.com$/.test(bloque[actif] ?? '') && resteYoutube > 0 && (
                    <span className="text-[13px]" style={{ color: '#C2334D' }}>
                      YouTube est bloqué encore {formatMinuteur(resteYoutube)}
                    </span>
                  )}
                </Verre>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {alerte && alerte.ongletId === actif && (
            <motion.div key="alerte" className="absolute inset-0 flex items-center justify-center" style={{ background: alerte.douce ? 'transparent' : 'rgba(15,20,36,.45)', backdropFilter: alerte.douce ? undefined : 'blur(10px)', pointerEvents: alerte.douce ? 'none' : 'auto' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {/* effet visuel : le bord de l'écran pulse en rouge */}
              {!alerte.douce && (
                <motion.div className="absolute inset-0 pointer-events-none" animate={{ boxShadow: ['inset 0 0 120px 40px rgba(232,54,79,.5)', 'inset 0 0 220px 90px rgba(232,54,79,.85)', 'inset 0 0 120px 40px rgba(232,54,79,.5)'] }} transition={{ duration: alerte.reste <= 5 ? 0.6 : 1.1, repeat: Infinity }} />
              )}
              {alerte.douce ? (
                <Verre rayon={20} className="absolute top-4 left-1/2 -translate-x-1/2 px-5 py-3 text-[14px] flex items-center gap-3" style={{ pointerEvents: 'auto' }}>
                  <Icone nom="cible" taille={16} couleur="#E5A50A" /> Hmm, ça ressemble à de la distraction. Reste concentré !
                </Verre>
              ) : (
                <motion.div initial={{ x: 0 }} animate={{ x: [0, -12, 12, -8, 8, -4, 0] }} transition={{ duration: 0.5 }}>
                <Verre rayon={30} className="p-8 flex flex-col items-center gap-4 text-center" style={{ width: 440 }}>
                  <motion.span key={alerte.reste} className="text-[52px] font-bold" style={{ fontVariantNumeric: 'tabular-nums', color: '#E8364F' }} initial={{ scale: 1.4, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }}>
                    {alerte.reste}
                  </motion.span>
                  <h2 className="m-0 text-[22px] font-bold">C’est de la distraction, tu reviens ?</h2>
                  <p className="m-0 text-[14px] font-medium" style={{ color: 'var(--texte)' }}>
                    Si tu restes sur cette vidéo, YouTube sera bloqué 30 minutes.
                  </p>
                  <button className="btn-noir souleve h-12 px-8 text-[15px]" onClick={retourDepuisAlerte}>
                    Retour
                  </button>
                </Verre>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  )
}
