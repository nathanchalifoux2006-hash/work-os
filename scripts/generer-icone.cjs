// Génère build/icon.png (512×512) à partir du logo WorkOS, avec Electron. Usage : npx electron scripts/generer-icone.cjs
const { app, BrowserWindow } = require('electron')
const { writeFileSync, mkdirSync } = require('fs')
const { join } = require('path')

const html = `<html><body style="margin:0;background:transparent">
<div style="width:512px;height:512px;border-radius:112px;background:linear-gradient(150deg,#4C82FF,#8B5CF6);display:flex;align-items:center;justify-content:center;box-shadow:inset 0 6px 0 rgba(255,255,255,.35)">
<svg width="300" height="300" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l4.5 12L12 8l4.5 10L21 6"/></svg>
</div></body></html>`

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
