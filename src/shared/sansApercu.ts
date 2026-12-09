// Pas de vidéo qui se lance quand la souris passe dessus (YouTube et autres sites) : injecté dans les pages du
// navigateur de WorkOS et dans les onglets du navigateur supervisé (Chrome, Edge, Brave).
// - YouTube : l'aperçu animé des miniatures est caché.
// - Partout : une vidéo muette qui se lance sous la souris sans clic de ta part est remise en pause.
//   Un clic (lecture voulue) n'est jamais bloqué, ni la vidéo principale d'une page lancée par un clic.

export const CODE_SANS_APERCU = `(() => {
  if (window.__workosSansApercu) return true;
  window.__workosSansApercu = true;
  // Jamais sur les sites de musique : leur lecteur utilise une vidéo muette cachée ; la bloquer faisait sauter
  // les morceaux en boucle puis couper le son (Spotify, YouTube Music, Deezer, SoundCloud, Apple Music, Tidal…).
  if (/(^|\\.)(open\\.spotify\\.com|music\\.youtube\\.com|deezer\\.com|soundcloud\\.com|music\\.apple\\.com|tidal\\.com|music\\.amazon\\.[a-z.]+|qobuz\\.com|pandora\\.com|bandcamp\\.com)$/.test(location.hostname)) return true;
  if (/(^|\\.)youtube\\.com$/.test(location.hostname)) {
    // remis en place si la page le retire (chargement, navigation interne de YouTube)
    const css = () => {
      if (document.getElementById('workos-sans-apercu') || !document.head) return;
      const s = document.createElement('style');
      s.id = 'workos-sans-apercu';
      s.textContent = 'ytd-video-preview, #video-preview, #mouseover-overlay, ytd-moving-thumbnail-renderer, ytd-thumbnail-overlay-loading-preview-renderer, .ytp-inline-preview-ui { display: none !important; }';
      document.head.appendChild(s);
    };
    css();
    document.addEventListener('DOMContentLoaded', css);
    setInterval(css, 1500);
  }
  let dernierClic = 0;
  addEventListener('pointerdown', () => (dernierClic = Date.now()), true);
  addEventListener('keydown', () => (dernierClic = Date.now()), true);
  const jouer = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    try {
      // seulement une vraie vignette vidéo visible à l'écran, sous la souris (pas un lecteur caché)
      const r = this.getBoundingClientRect();
      const visible = r.width >= 80 && r.height >= 45 && getComputedStyle(this).visibility !== 'hidden';
      const survol = this.matches(':hover');
      const sansClic = Date.now() - dernierClic > 1500;
      if (this instanceof HTMLVideoElement && this.muted && visible && survol && sansClic) {
        this.pause();
        return Promise.resolve();
      }
    } catch (e) {}
    return jouer.apply(this, arguments);
  };
  return true;
})()`

// YouTube et YouTube Music mettent la lecture en pause au bout d'un moment (« Vidéo en pause. Continuer à
// regarder ? ») quand la page te croit absent, par exemple quand la musique joue dans un panneau caché.
// On garde la page « active » et on répond Oui à cette question seulement (jamais aux autres confirmations).
export const CODE_RESTER_ACTIF = `(() => {
  if (window.__workosResterActif || !/(^|\\.)youtube\\.com$/.test(location.hostname)) return true;
  window.__workosResterActif = true;
  const question = /continue watching|still watching|still listening|continuer (à|a) (regarder|écouter)|vous (regardez|écoutez) toujours|video paused|vid(é|e)o (mise )?en pause/i;
  setInterval(() => {
    try { window._lact = Date.now(); } catch (e) {}
    const boites = document.querySelectorAll('ytmusic-you-there-renderer, yt-confirm-dialog-renderer, tp-yt-paper-dialog');
    for (const b of boites) {
      if (!b.getClientRects().length || !question.test(b.textContent || '')) continue;
      const bouton = b.querySelector('#confirm-button button, #confirm-button, tp-yt-paper-button, button');
      if (bouton) {
        bouton.click();
        const v = document.querySelector('video');
        if (v && v.paused) v.play().catch(() => {});
      }
    }
  }, 4000);
  return true;
})()`
