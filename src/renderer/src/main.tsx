import { createRoot } from 'react-dom/client'
import './styles.css'
import { App } from './App'
import { Vues } from './Vues'

// Une même interface sert plusieurs fenêtres : l'accueil (#/), la mini-barre (#/minibarre), le panneau IA détaché (#/ia).
const vue = location.hash.replace(/^#\/?/, '').split('?')[0]
createRoot(document.getElementById('racine')!).render(vue ? <Vues vue={vue} /> : <App />)
