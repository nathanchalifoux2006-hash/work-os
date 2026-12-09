// Pas de vidéo qui se lance quand la souris passe dessus (YouTube et autres sites) : injecté dans les pages du
// navigateur de WorkOS et dans les onglets du navigateur supervisé (Chrome, Edge, Brave).
// - YouTube : l'aperçu animé des miniatures est caché.
// - Partout : une vidéo muette qui se lance sous la souris sans clic de ta part est remise en pause.
//   Un clic (lecture voulue) n'est jamais bloqué, ni la vidéo principale d'une page lancée par un clic.

export const CODE_SANS_APERCU = `(() => {
  if (window.__workosSansApercu) return true;
  window.__workosSansApercu = true;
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
      const survol = this.matches(':hover') || !!(this.parentElement && this.parentElement.matches(':hover'));
      const sansClic = Date.now() - dernierClic > 1500;
      if (this instanceof HTMLVideoElement && this.muted && survol && sansClic) {
        this.pause();
        return Promise.resolve();
      }
    } catch (e) {}
    return jouer.apply(this, arguments);
  };
  return true;
})()`
