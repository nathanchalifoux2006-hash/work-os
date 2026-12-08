// Génère build/icon.png (512×512) à partir du logo WorkOS, avec Electron. Usage : npx electron scripts/generer-icone.cjs
const { app, BrowserWindow } = require('electron')
const { writeFileSync, mkdirSync } = require('fs')
const { join } = require('path')

const html = `<html><body style="margin:0;background:transparent">
<svg width="512" height="512" viewBox="0 0 48 48"><defs>
<linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4F7CFF"/><stop offset=".55" stop-color="#8B5CF6"/><stop offset="1" stop-color="#EC4899"/></linearGradient>
<linearGradient id="g" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".72"/></linearGradient></defs>
<rect x="1" y="1" width="46" height="46" rx="14" fill="url(#f)"/>
<rect x="1" y="1" width="46" height="46" rx="14" fill="none" stroke="#fff" stroke-opacity=".35"/>
<path d="M24 9.5c5.2 7 10.5 12.6 10.5 18.9a10.5 10.5 0 0 1-21 0C13.5 22.1 18.8 16.5 24 9.5z" fill="url(#g)"/>
<path d="M19.2 27.6a5.2 5.2 0 0 0 4.4 5.6" fill="none" stroke="#8B5CF6" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="33.5" cy="12.5" r="2.3" fill="#fff" fill-opacity=".85"/></svg></body></html>`

app.whenReady().then(async () => {
  const w = new BrowserWindow({ width: 512, height: 512, show: false, transparent: true, frame: false, webPreferences: { offscreen: true } })
  await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))
  await new Promise((r) => setTimeout(r, 400))
  const img = await w.webContents.capturePage({ x: 0, y: 0, width: 512, height: 512 })
  const dossier = join(__dirname, '..', 'build')
  mkdirSync(dossier, { recursive: true })
  writeFileSync(join(dossier, 'icon.png'), img.resize({ width: 512, height: 512 }).toPNG())
  console.log('build/icon.png créé')
  app.quit()
})
