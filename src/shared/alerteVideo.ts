// Alerte « C'est de la distraction » posée dans la page YouTube du navigateur supervisé (Chrome, Edge, Brave) :
// la vidéo se met en pause, l'écran pulse en rouge, un son retentit, et un compte à rebours de 15 s s'affiche.
// « Retour » quitte la vidéo ; si tu restes, WorkOS bloque YouTube 30 min (décidé côté WorkOS).

export function codeAlerteVideo(secondes: number, titre: string): string {
  return `(() => {
  if (document.getElementById('workos-alerte')) return true;
  const fin = Date.now() + ${secondes * 1000};
  const v = document.querySelector('video'); if (v) v.pause();
  const bip = (f, d) => { try { const a = new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(); const g = a.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.18, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + d); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d) } catch (e) {} };
  bip(880, 0.25); setTimeout(() => bip(660, 0.35), 220);
  const st = document.createElement('style');
  st.textContent = '@keyframes workosPulse{0%,100%{box-shadow:inset 0 0 120px 40px rgba(232,54,79,.55)}50%{box-shadow:inset 0 0 220px 90px rgba(232,54,79,.85)}}@keyframes workosSecoue{0%,100%{transform:translate(-50%,-50%)}20%{transform:translate(calc(-50% - 10px),-50%)}40%{transform:translate(calc(-50% + 10px),-50%)}60%{transform:translate(calc(-50% - 6px),-50%)}80%{transform:translate(calc(-50% + 6px),-50%)}}';
  document.head.appendChild(st);
  const fond = document.createElement('div');
  fond.id = 'workos-alerte';
  fond.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(15,20,36,.55);backdrop-filter:blur(8px);animation:workosPulse 1s ease-in-out infinite;font-family:Inter,Segoe UI,system-ui,sans-serif';
  const carte = document.createElement('div');
  carte.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:440px;padding:32px;border-radius:30px;text-align:center;color:#0f1424;background:rgba(255,255,255,.92);box-shadow:0 30px 80px -20px rgba(0,0,0,.6);animation:workosSecoue .5s ease-in-out 1';
  const nb = document.createElement('div');
  nb.style.cssText = 'font-size:56px;font-weight:800;color:#E8364F;font-variant-numeric:tabular-nums';
  const h = document.createElement('div'); h.textContent = 'C’est de la distraction, tu reviens ?'; h.style.cssText = 'font-size:22px;font-weight:700;margin:6px 0 8px';
  const t = document.createElement('div'); t.textContent = ${JSON.stringify(titre)}; t.style.cssText = 'font-size:13px;opacity:.6;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  const p = document.createElement('div'); p.textContent = 'Si tu restes sur cette vidéo, YouTube sera bloqué 30 minutes.'; p.style.cssText = 'font-size:14px;font-weight:500;margin-bottom:18px';
  const b = document.createElement('button'); b.textContent = 'Retour'; b.style.cssText = 'border:0;border-radius:999px;height:48px;padding:0 34px;font-size:15px;font-weight:700;color:#fff;background:#0f1424;cursor:pointer';
  b.onclick = () => { fond.remove(); if (history.length > 1) history.back(); else location.href = 'https://www.youtube.com/' };
  carte.append(nb, h, t, p, b); fond.append(carte); document.body.appendChild(fond);
  const maj = () => {
    if (!document.getElementById('workos-alerte')) return;
    const reste = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
    nb.textContent = String(reste);
    const v2 = document.querySelector('video'); if (v2 && !v2.paused) v2.pause();
    if (reste > 0) { if (reste <= 5) bip(520, 0.12); setTimeout(maj, 1000) }
  };
  maj();
  return true;
})()`
}
