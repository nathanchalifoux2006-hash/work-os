// Génère build/icon.png (512×512) à partir du logo WorkOS « Deux vitres », avec Electron. Usage : npx electron scripts/generer-icone.cjs
const { app, BrowserWindow } = require('electron')
const { writeFileSync, mkdirSync } = require('fs')
const { join } = require('path')

const html = `<html><body style="margin:0;background:transparent">
<svg width="512" height="512" viewBox="0 0 168 168"><defs>
<linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5B9BFF"/><stop offset=".55" stop-color="#2F6BFF"/><stop offset="1" stop-color="#1D4ED8"/></linearGradient>
<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>
<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".6"/></linearGradient></defs>
<rect x="4" y="4" width="160" height="160" rx="44" fill="url(#f)"/>
<rect x="4" y="4" width="160" height="160" rx="44" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>
<rect x="34" y="40" width="58" height="88" rx="16" fill="url(#a)" stroke="#fff" stroke-opacity=".7" stroke-width="2.5" transform="rotate(-12 63 84)"/>
<rect x="76" y="40" width="58" height="88" rx="16" fill="url(#b)" stroke="#fff" stroke-width="2.5" transform="rotate(12 105 84)"/>
<path d="M44 66 L60 110 L84 74 L108 110 L124 66" fill="none" stroke="#1E3A8A" stroke-opacity=".85" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg></body></html>`

app.whenReady().then(async () => {
  const w = new BrowserWindow({ width: 512, height: 512, show: false, transparent: true, frame: false, webPreferences: { offscreen: true } })
  await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))
  await new Promise((r) => setTimeout(r, 400))
  const img = await w.webContents.capturePage({ x: 0, y: 0, width: 512, height: 512 })
  const dossier = join(__dirname, '..', 'build')
  mkdirSync(dossier, { recursive: true })
  writeFileSync(join(dossier, 'icon.png'), img.resize({ width: 512, height: 512 }).toPNG())
  // copie pour l'icône près de l'horloge (WorkOS en arrière-plan)
  mkdirSync(join(__dirname, '..', 'assets', 'icones'), { recursive: true })
  writeFileSync(join(__dirname, '..', 'assets', 'icones', 'workos.png'), img.resize({ width: 256, height: 256 }).toPNG())
  console.log('build/icon.png créé')
  app.quit()
})
