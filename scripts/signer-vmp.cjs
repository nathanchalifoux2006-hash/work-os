// Signature VMP (Verified Media Path) de WorkOS, avant l'installateur (electron-builder « afterSign »).
// Pas « afterPack » : electron-builder modifie ensuite WorkOS.exe (icône, version), ce qui rendait la signature invalide.
// Spotify refuse les licences Widevine d'une app non signée : chaque morceau saute puis la lecture se bloque sans son.
// Service gratuit de castLabs (EVS). Une seule fois, crée le compte : python -m castlabs_evs.account signup
// Ensuite chaque « npm run dist » signe WorkOS tout seul.

const { execFileSync } = require('child_process')

exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'win32') return
  try {
    execFileSync('python', ['-m', 'castlabs_evs.vmp', '--no-ask', 'sign-pkg', ctx.appOutDir], { stdio: 'inherit' })
    execFileSync('python', ['-m', 'castlabs_evs.vmp', 'verify-pkg', ctx.appOutDir], { stdio: 'inherit' })
  } catch (e) {
    const msg = '\n*** WorkOS n’est PAS signé VMP : Spotify sautera les morceaux. Crée le compte castLabs EVS (gratuit) : python -m castlabs_evs.account signup ***\n'
    if (process.env.WORKOS_SANS_VMP) return console.warn(msg)
    throw new Error(msg)
  }
}
