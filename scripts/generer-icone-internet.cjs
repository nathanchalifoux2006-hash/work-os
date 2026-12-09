// Génère assets/icones/internet.png (256×256) : l'icône de l'app « Internet » de WorkOS (globe blanc sur le bleu
// WorkOS, deux vitres en filigrane). Usage : npx electron scripts/generer-icone-internet.cjs
const { app, BrowserWindow } = require('electron')
const { writeFileSync, mkdirSync } = require('fs')
const { join } = require('path')

const html = `<html><body style="margin:0;background:transparent">
<svg width="256" height="256" viewBox="0 0 168 168"><defs>
<linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4FD1FF"/><stop offset=".5" stop-color="#2F6BFF"/><stop offset="1" stop-color="#1D4ED8"/></linearGradient></defs>
<rect x="4" y="4" width="160" height="160" rx="44" fill="url(#f)"/>
<rect x="4" y="4" width="160" height="160" rx="44" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>
<g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round">
<circle cx="84" cy="84" r="46"/><path d="M38 84h92"/><path d="M84 38c-16 14-22 30-22 46s6 32 22 46"/><path d="M84 38c16 14 22 30 22 46s-6 32-22 46"/>
<path d="M46 60h76M46 108h76" stroke-opacity=".7" stroke-width="5"/></g></svg></body></html>`

app.whenReady().then(async () => {
  const w = new BrowserWindow({ width: 256, height: 256, show: false, transparent: true, frame: false, webPreferences: { offscreen: true } })
  await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))
  await new Promise((r) => setTimeout(r, 400))
  const img = await w.webContents.capturePage({ x: 0, y: 0, width: 256, height: 256 })
  const dossier = join(__dirname, '..', 'assets', 'icones')
  mkdirSync(dossier, { recursive: true })
  writeFileSync(join(dossier, 'internet.png'), img.resize({ width: 256, height: 256 }).toPNG())
  console.log('assets/icones/internet.png créé')
  app.quit()
})
