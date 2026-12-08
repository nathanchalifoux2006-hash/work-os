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
}

let compteur = 1
const verdicts = new Map<string, 'tuto' | 'divertissement' | 'incertain'>()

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

export function Navigateur({ visible }: { visible: boolean }) {
  const demande = useMagasin((e) => e.urlNavigateur)
  const objectif = useMagasin((e) => e.etat?.session?.objectif?.texte)
  const youtubeBloque = useMagasin((e) => e.etat?.youtubeBloqueJusqua ?? 0)
  const [onglets, setOnglets] = useState<Onglet[]>([])
  const [actif, setActif] = useState(0)
  const [adresse, setAdresse] = useState('')
  const [bloque, setBloque] = useState<Record<number, string | null>>({})
  const [alerte, setAlerte] = useState<{ ongletId: number; url: string; reste: number; douce: boolean } | null>(null)
  const [telechargements, setTelechargements] = useState<Record<number, any>>({})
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
      ecouter('site-bloque', (d: { url: string; domaine: string }) => {
        jouer('erreur')
        setBloque((b) => ({ ...b, [actifRef.current]: d.domaine || d.url }))
      }),
      ecouter('nouvel-onglet', (d: { url: string }) => ouvrir(d.url, true)),
      ecouter('youtube-ferme', () => fermerYoutube()),
      ecouter('telechargement', (d) => {
        setTelechargements((t) => ({ ...t, [d.id]: { ...t[d.id], ...d } }))
        if (d.etat === 'fini') {
          jouer('succes')
          toast(`Téléchargé : ${d.nom}`, 'succes')
        }
      })
    ]
    return () => off.forEach((f) => f())
  }, [])

  const actifRef = useRef(actif)
  actifRef.current = actif
  const ongletActif = onglets.find((o) => o.id === actif)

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
      setBloque((b) => ({ ...b, [o.id]: null }))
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
  const dl = Object.values(telechargements).filter((t: any) => t.etat !== 'ferme')

  return (
    <div className="flex flex-col gap-3" style={{ display: visible ? 'flex' : 'none', height: 'calc(100vh - 150px)' }}>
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
            style={{ position: 'absolute', inset: 0, visibility: o.id === actif && !bloque[o.id] ? 'visible' : 'hidden' }}
          />
        ))}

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
                  <p className="m-0 text-[14px]" style={{ color: 'var(--texte2)' }}>
                    {objectif ? (
                      <>
                        Rappel de ton objectif : <b style={{ color: 'var(--texte)' }}>{objectif}</b>
                      </>
                    ) : (
                      'Ce site n’est pas dans ta liste. Reviens à ta création !'
                    )}
                  </p>
                  <div className="flex gap-2">
                    <button
                      className="btn-noir souleve h-11 px-6 text-[14px]"
                      onClick={() => {
                        setBloque((b) => ({ ...b, [actif]: null }))
                        const el = ongletActif && vues.current.get(ongletActif.id)
                        if (el?.canGoBack()) el.goBack()
                        else if (ongletActif) fermer(ongletActif.id)
                      }}
                    >
                      Retour
                    </button>
                    {!/youtube\.com$/.test(bloque[actif] ?? '') && (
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
            <motion.div key="alerte" className="absolute inset-0 flex items-center justify-center" style={{ background: alerte.douce ? 'transparent' : 'rgba(15,20,36,.35)', backdropFilter: alerte.douce ? undefined : 'blur(10px)', pointerEvents: alerte.douce ? 'none' : 'auto' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {alerte.douce ? (
                <Verre rayon={20} className="absolute top-4 left-1/2 -translate-x-1/2 px-5 py-3 text-[14px] flex items-center gap-3" style={{ pointerEvents: 'auto' }}>
                  <Icone nom="cible" taille={16} couleur="#E5A50A" /> Hmm, je ne suis pas sûr que ce soit un tuto. Reste concentré !
                </Verre>
              ) : (
                <Verre rayon={30} className="p-8 flex flex-col items-center gap-4 text-center" style={{ width: 440 }}>
                  <span className="text-[44px] font-bold" style={{ fontVariantNumeric: 'tabular-nums', color: '#E8364F' }}>
                    {alerte.reste}
                  </span>
                  <h2 className="m-0 text-[22px] font-bold">Ce n’est pas un tuto, tu reviens ?</h2>
                  <p className="m-0 text-[14px]" style={{ color: 'var(--texte2)' }}>
                    Si tu restes sur cette vidéo, YouTube se ferme et sera bloqué un moment.
                  </p>
                  <button className="btn-noir souleve h-12 px-8 text-[15px]" onClick={retourDepuisAlerte}>
                    Retour
                  </button>
                </Verre>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {dl.length > 0 && (
          <motion.div className="fixed right-8 bottom-28 z-50 flex flex-col gap-2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {dl.map((t: any) => (
              <Verre key={t.id} rayon={18} className="px-4 py-3 flex items-center gap-3 text-[13px]" style={{ width: 340 }}>
                <Icone nom="fichier" taille={16} />
                <div className="flex-1 min-w-0">
                  <div className="truncate font-semibold">{t.nom}</div>
                  <div style={{ color: 'var(--texte2)' }}>{t.etat === 'fini' ? 'Téléchargé dans Téléchargements\\WorkOS' : t.etat === 'echec' ? 'Échec du téléchargement' : `${Math.round(((t.recu ?? 0) / Math.max(1, t.total ?? 1)) * 100)} %`}</div>
                </div>
                {t.etat === 'fini' && (
                  <button className="btn-noir h-8 px-3 text-[12px]" onClick={() => api('navigateur:ouvrir-fichier', t.chemin)}>
                    Ouvrir
                  </button>
                )}
                <button className="border-0 bg-transparent p-1" aria-label="Fermer" onClick={() => setTelechargements((x) => ({ ...x, [t.id]: { ...x[t.id], etat: 'ferme' } }))}>
                  <Icone nom="fermer" taille={12} />
                </button>
              </Verre>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
