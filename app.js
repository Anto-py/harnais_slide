// harnais_slide : navigation, étapes, sélecteurs, copie, archives, vue d'ensemble, mémoire.
// Le texte des slides vient de index.html (généré par construire.py), celui des prompts
// et des skills de kit.js. Rien ici n'écrit de contenu : ce script ne fait que montrer,
// cacher, copier et empaqueter.
(() => {
  'use strict';

  const corps = document.body;
  const scene = document.getElementById('scene');
  const ordre = [...document.querySelectorAll('.slide')];
  const parCode = new Map(ordre.map(s => [s.dataset.code.toUpperCase(), s]));
  const MEMOIRE = 'harnais_slide';

  // ---------- Mémoire du navigateur : échec silencieux (navigation privée) ----------

  const memoire = (() => { try { return JSON.parse(localStorage.getItem(MEMOIRE)) || {}; } catch (e) { return {}; } })();
  const garder = () => { try { localStorage.setItem(MEMOIRE, JSON.stringify(memoire)); } catch (e) { /* rien n'est retenu, tout fonctionne */ } };

  // ---------- Mise à l'échelle du cadre de maquette (1310 × 700) ----------

  // Une seule vue, projetée et suivie : le cadre, ajusté à la fenêtre (réserve du bas
  // comprise), la remplit seul à l'arrivée ; le panneau suit dessous et la page défile.
  const LARGEUR = 1310, HAUTEUR = 700;
  function mettreAEchelle() {
    const bandeau = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bandeau-h')) || 58;
    const hauteur = window.innerHeight - bandeau - 48 - 56;
    const style = getComputedStyle(scene);
    const largeur = scene.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const echelle = Math.min(largeur / LARGEUR, hauteur / HAUTEUR, 2.4);
    document.documentElement.style.setProperty('--slide-scale', Math.max(echelle, .1).toFixed(4));
  }
  new ResizeObserver(mettreAEchelle).observe(document.documentElement);
  document.addEventListener('fullscreenchange', mettreAEchelle);

  // ---------- Étapes au clic ----------

  const nbEtapes = slide => Math.max(0, ...[...slide.querySelectorAll('[data-etape]')].map(e => Number(e.dataset.etape) || 0));
  function poserVu(slide, vu) {
    slide.dataset.vu = vu;
    slide.querySelectorAll('[data-etape]').forEach(e => e.classList.toggle('etape-cachee', Number(e.dataset.etape) > vu));
  }

  // ---------- Aller à une slide ----------

  let courant = null;
  const precedent = document.getElementById('precedent');
  const suivant = document.getElementById('suivant');
  const retour = document.getElementById('retour-detour');
  const compteur = document.getElementById('counter');
  const progression = document.getElementById('progress');
  const navParties = document.getElementById('chapter-nav');

  // saut : entre dans l'historique (partie, menu, lien, champ, vue d'ensemble) ;
  // sinon l'avance remplace l'entrée courante. sens 'arriere' : toutes les étapes révélées.
  function aller(code, { saut = false, sens = 'avant', historique = true } = {}) {
    const slide = parCode.get(String(code).toUpperCase());
    if (!slide) return false;
    const depart = courant;
    if (historique) {
      const etatPrecedent = history.state || {};
      if (saut && depart && depart !== slide) {
        history.pushState({ code: slide.dataset.code, depuis: depart.dataset.code }, '', '#' + slide.id);
      } else {
        history.replaceState({ code: slide.dataset.code, depuis: etatPrecedent.depuis || null }, '', '#' + slide.id);
      }
    }
    afficher(slide, sens);
    return true;
  }

  function afficher(slide, sens = 'avant') {
    const focusDansAncienne = courant && courant.contains(document.activeElement);
    if (courant && courant !== slide) courant.classList.remove('active', 'joue');
    courant = slide;
    slide.classList.add('active');
    // Les animations rejouent à chaque arrivée : on retire puis repose .joue.
    slide.classList.remove('joue');
    void slide.offsetWidth;
    slide.classList.add('joue');
    poserVu(slide, sens === 'arriere' ? nbEtapes(slide) : 0);

    const code = slide.dataset.code;
    const i = ordre.indexOf(slide);
    compteur.textContent = slide.dataset.partie === 'couverture' ? '–' : code;
    progression.style.width = (ordre.length > 1 ? (i / (ordre.length - 1)) * 100 : 0) + '%';
    precedent.disabled = i === 0;
    suivant.disabled = i === ordre.length - 1;

    document.querySelectorAll('.partie').forEach(p => p.classList.toggle('active', p.dataset.partie === slide.dataset.partie));
    document.querySelectorAll('.partie-menu a').forEach(a => a.setAttribute('aria-current', String(a.dataset.aller === code)));
    const partieActive = navParties.querySelector('.partie.active');
    if (partieActive) {
      const n = navParties.getBoundingClientRect(), p = partieActive.getBoundingClientRect();
      if (p.left < n.left || p.right > n.right) navParties.scrollLeft += p.left - n.left - 24;
    }

    const depuis = (history.state || {}).depuis;
    // Un saut depuis la couverture n'est pas un détour : rien à quoi revenir.
    retour.hidden = !depuis || depuis === code || !parCode.has(depuis.toUpperCase()) || parCode.get(depuis.toUpperCase()).dataset.partie === 'couverture';
    if (!retour.hidden) {
      retour.querySelector('.retour-code').textContent = depuis;
      retour.setAttribute('aria-label', 'Revenir à ' + depuis);
    }

    memoire.slide = code;
    garder();
    // Premier temps : chaque slide s'ouvre sur son cadre seul.
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (focusDansAncienne) scene.focus({ preventScroll: true });
  }

  function avancer() {
    const vu = Number(courant.dataset.vu) || 0;
    if (vu < nbEtapes(courant)) { poserVu(courant, vu + 1); return; }
    const i = ordre.indexOf(courant);
    if (i < ordre.length - 1) aller(ordre[i + 1].dataset.code);
  }

  function reculer() {
    const vu = Number(courant.dataset.vu) || 0;
    if (vu > 0) { poserVu(courant, vu - 1); return; }
    const i = ordre.indexOf(courant);
    if (i > 0) aller(ordre[i - 1].dataset.code, { sens: 'arriere' });
  }

  precedent.addEventListener('click', reculer);
  suivant.addEventListener('click', avancer);
  retour.addEventListener('click', () => history.back());

  // Précédent et Suivant du navigateur : on affiche sans rien pousser.
  window.addEventListener('popstate', e => {
    const code = (e.state && e.state.code) || codeDuHash();
    const slide = code && parCode.get(code.toUpperCase());
    if (slide) afficher(slide);
  });

  // Tout lien ou bouton qui porte data-aller est un saut.
  document.addEventListener('click', e => {
    const cible = e.target.closest('[data-aller]');
    if (!cible) return;
    e.preventDefault();
    fermerMenus();
    aller(cible.dataset.aller, { saut: true });
  });

  // Sur une slide à étapes, un clic sur le cadre révèle l'étape suivante, jamais la slide
  // suivante : un clic égaré du participant ne le fait pas changer de slide.
  scene.addEventListener('click', e => {
    if (!courant) return;
    const vu = Number(courant.dataset.vu) || 0;
    if (vu >= nbEtapes(courant)) return;
    if (e.target.closest('a, button, input, summary, details')) return;
    if (e.target.closest('.slide.active .slide-frame')) poserVu(courant, vu + 1);
  });

  // ---------- Menus des parties ----------

  function fermerMenus(sauf) {
    document.querySelectorAll('.partie-menu-bouton').forEach(b => {
      if (b === sauf) return;
      b.setAttribute('aria-expanded', 'false');
      document.getElementById(b.getAttribute('aria-controls')).hidden = true;
    });
  }
  document.querySelectorAll('.partie-menu-bouton').forEach(bouton => {
    bouton.addEventListener('click', e => {
      e.stopPropagation();
      const menu = document.getElementById(bouton.getAttribute('aria-controls'));
      const ouvrir = menu.hidden;
      fermerMenus(bouton);
      menu.hidden = !ouvrir;
      bouton.setAttribute('aria-expanded', String(ouvrir));
      if (ouvrir) {
        const gauche = bouton.closest('.partie').getBoundingClientRect().left;
        menu.style.left = Math.max(8, Math.min(gauche, window.innerWidth - menu.offsetWidth - 8)) + 'px';
      }
    });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.partie-menu, .partie-menu-bouton')) fermerMenus(); });
  navParties.addEventListener('scroll', () => fermerMenus());

  // ---------- Champ « Aller à » ----------

  const formulaire = document.getElementById('aller-a');
  const champ = document.getElementById('aller-champ');
  const message = document.getElementById('aller-message');
  let minuterieMessage;
  formulaire.addEventListener('submit', e => {
    e.preventDefault();
    const code = champ.value.trim().toUpperCase().replace(/\s+/g, '');
    if (code && aller(code, { saut: true })) {
      champ.value = '';
      message.textContent = '';
      champ.blur();
      return;
    }
    champ.classList.remove('tremble');
    void champ.offsetWidth;
    champ.classList.add('tremble');
    message.textContent = 'Code inconnu, par exemple M4';
    clearTimeout(minuterieMessage);
    minuterieMessage = setTimeout(() => { message.textContent = ''; }, 3500);
  });
  champ.addEventListener('animationend', () => champ.classList.remove('tremble'));

  // ---------- Sélecteurs système et agent ----------

  function choisir(quoi, valeur) {
    if (!['systeme', 'agent'].includes(quoi)) return;
    corps.dataset[quoi] = valeur;
    memoire[quoi] = valeur;
    garder();
    document.querySelectorAll(`[data-choix="${quoi}"]`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.valeur === valeur)));
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-choix]');
    if (b) choisir(b.dataset.choix, b.dataset.valeur);
  });

  // ---------- Copie ----------

  function signalerCopie(bouton) {
    if (!bouton.dataset.libelle) bouton.dataset.libelle = bouton.textContent;
    bouton.textContent = 'Copié ✓';
    bouton.classList.add('copie-ok');
    clearTimeout(bouton._minuterie);
    bouton._minuterie = setTimeout(() => { bouton.textContent = bouton.dataset.libelle; bouton.classList.remove('copie-ok'); }, 2000);
  }

  // Copie refusée : le texte se montre, sélectionné, avec la consigne du clavier.
  function replierManuel(bouton, element) {
    const details = element.closest('details');
    if (details) details.open = true;
    const selection = window.getSelection();
    const plage = document.createRange();
    plage.selectNodeContents(element);
    selection.removeAllRanges();
    selection.addRange(plage);
    const conteneur = bouton.closest('.carte, .phrase, .commande');
    if (conteneur && !conteneur.querySelector('.consigne-copie')) {
      const p = document.createElement('p');
      p.className = 'consigne-copie';
      p.textContent = 'Faites Cmd+C (Mac) ou Ctrl+C (Windows)';
      conteneur.append(p);
    }
  }

  function remplirPrompt(pre) {
    if (!pre.textContent) pre.textContent = (window.PROMPTS || {})[pre.dataset.prompt] || '';
  }

  function copier(bouton, texte, element) {
    const repli = () => replierManuel(bouton, element);
    if (!navigator.clipboard || !window.isSecureContext) { repli(); return; }
    navigator.clipboard.writeText(texte).then(() => signalerCopie(bouton), repli);
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-copier], [data-copier-prompt]');
    if (!b) return;
    if (b.dataset.copierPrompt) {
      const carte = b.closest('.carte');
      const pre = carte.querySelector('pre[data-prompt]');
      remplirPrompt(pre);
      copier(b, pre.textContent, pre);
    } else {
      const element = b.closest('.phrase, .commande').querySelector('.a-copier');
      copier(b, element.textContent, element);
    }
  });
  document.querySelectorAll('details.carte-texte').forEach(d => d.addEventListener('toggle', () => { if (d.open) remplirPrompt(d.querySelector('pre')); }));

  // ---------- Archives .zip des skills ----------
  // Reprise de l'explainer (harnais_edulab) : archive sans compression, fabriquée dans le
  // navigateur. Trois parties : chaque fichier précédé de son en-tête, le répertoire, la fin.
  function archiver(fichiers) {
    const enc = new TextEncoder(), j = new Date();
    const heure = j.getHours() << 11 | j.getMinutes() << 5 | j.getSeconds() >> 1;
    const jour = (j.getFullYear() - 1980) << 9 | (j.getMonth() + 1) << 5 | j.getDate();
    const somme = o => { let c = -1; for (const b of o) { c ^= b; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; };
    // Chaque champ est un couple [taille en octets, valeur], écrit petit bout en premier.
    const bloc = (champs, ...suite) => {
      const v = new DataView(new ArrayBuffer(champs.reduce((n, [t]) => n + t, 0)));
      let i = 0;
      for (const [t, x] of champs) { if (t === 2) v.setUint16(i, x, true); else v.setUint32(i, x, true); i += t; }
      return [new Uint8Array(v.buffer), ...suite];
    };
    const corpsZip = [], repertoire = [];
    let place = 0;
    for (const [chemin, texte] of Object.entries(fichiers)) {
      const nom = enc.encode(chemin), contenu = enc.encode(texte);
      const commun = [[2, 20], [2, 0x0800], [2, 0], [2, heure], [2, jour], [4, somme(contenu)], [4, contenu.length], [4, contenu.length], [2, nom.length], [2, 0]];
      corpsZip.push(...bloc([[4, 0x04034b50], ...commun], nom, contenu));
      repertoire.push(...bloc([[4, 0x02014b50], [2, 20], ...commun, [2, 0], [2, 0], [2, 0], [4, 0], [4, place]], nom));
      place += 30 + nom.length + contenu.length;
    }
    const taille = repertoire.reduce((n, o) => n + o.length, 0), n = Object.keys(fichiers).length;
    return new Blob([...corpsZip, ...repertoire, ...bloc([[4, 0x06054b50], [2, 0], [2, 0], [2, n], [2, n], [4, taille], [4, place], [2, 0]])], { type: 'application/zip' });
  }

  // Les fichiers d'une skill sont rangés sous le nom de son dossier, dans l'archive.
  const fichiersDe = nom => Object.fromEntries(Object.entries((window.SKILLS || {})[nom] || {}).map(([chemin, texte]) => [nom + '/' + chemin, texte]));

  function telecharger(bouton, fichiers, nomArchive) {
    const ancien = bouton.parentElement.querySelector('.echec-archive');
    if (ancien) ancien.remove();
    try {
      if (!Object.keys(fichiers).length) throw new Error('archive vide');
      const lien = document.createElement('a');
      lien.href = URL.createObjectURL(archiver(fichiers));
      lien.download = nomArchive;
      document.body.append(lien);
      lien.click();
      lien.remove();
      setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
    } catch (erreur) {
      const p = document.createElement('p');
      p.className = 'echec-archive';
      p.setAttribute('role', 'alert');
      p.textContent = 'Téléchargement impossible, rechargez la page';
      bouton.parentElement.append(p);
    }
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-telecharger], [data-telecharger-tout]');
    if (!b) return;
    if (b.dataset.telecharger) {
      telecharger(b, fichiersDe(b.dataset.telecharger), b.dataset.telecharger + '.zip');
    } else {
      const tout = Object.assign({}, ...Object.keys(window.SKILLS || {}).map(fichiersDe));
      telecharger(b, tout, 'skills_harnais.zip');
    }
  });

  // ---------- Vue d'ensemble ----------

  const vue = document.getElementById('vue-ensemble');
  const lignes = document.getElementById('vue-ensemble-lignes');
  const boutonVue = document.getElementById('vue-ensemble-bouton');

  function construireVue() {
    if (lignes.childElementCount) return;
    const parties = new Map();
    for (const slide of ordre) {
      if (!parties.has(slide.dataset.partie)) parties.set(slide.dataset.partie, { nom: slide.dataset.chapterLabel, slides: [] });
      parties.get(slide.dataset.partie).slides.push(slide);
    }
    for (const { nom, slides } of parties.values()) {
      const ligne = document.createElement('section');
      ligne.className = 'ligne-partie';
      ligne.innerHTML = `<h3 class="ligne-partie-nom"></h3><div class="miniatures"></div>`;
      ligne.querySelector('h3').textContent = nom;
      const rangee = ligne.querySelector('.miniatures');
      for (const slide of slides) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'miniature';
        b.dataset.code = slide.dataset.code;
        b.setAttribute('aria-label', slide.getAttribute('aria-label'));
        const cadre = document.createElement('div');
        cadre.className = 'miniature-cadre';
        const clone = slide.querySelector('.slide-frame').cloneNode(true);
        clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        // Copiée à la première ouverture : la slide en cours peut avoir des étapes cachées.
        clone.querySelectorAll('.etape-cachee').forEach(el => el.classList.remove('etape-cachee'));
        clone.setAttribute('inert', '');
        cadre.append(clone);
        const etiquette = document.createElement('span');
        etiquette.className = 'code';
        etiquette.textContent = slide.dataset.partie === 'couverture' ? 'Couverture' : slide.dataset.code;
        b.append(cadre, etiquette);
        rangee.append(b);
      }
      lignes.append(ligne);
    }
  }

  function ouvrirVue() {
    construireVue();
    fermerMenus();
    vue.hidden = false;
    boutonVue.setAttribute('aria-expanded', 'true');
    corps.style.overflow = 'hidden';
    let actuelle = null;
    vue.querySelectorAll('.miniature').forEach(m => {
      const est = m.dataset.code === courant.dataset.code;
      m.setAttribute('aria-current', String(est));
      if (est) actuelle = m;
    });
    if (actuelle) { actuelle.focus({ preventScroll: true }); actuelle.scrollIntoView({ block: 'center', inline: 'center' }); }
  }
  function fermerVue() {
    if (vue.hidden) return;
    vue.hidden = true;
    boutonVue.setAttribute('aria-expanded', 'false');
    corps.style.overflow = '';
    boutonVue.focus({ preventScroll: true });
  }
  boutonVue.addEventListener('click', () => (vue.hidden ? ouvrirVue() : fermerVue()));
  document.getElementById('vue-ensemble-fermer').addEventListener('click', fermerVue);
  vue.addEventListener('click', e => {
    const m = e.target.closest('.miniature');
    if (!m) return;
    fermerVue();
    aller(m.dataset.code, { saut: true });
  });

  // ---------- Plein écran ----------

  const boutonPleinEcran = document.getElementById('fullscreen');
  function basculerPleinEcran() {
    const el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const demande = el.requestFullscreen || el.webkitRequestFullscreen;
      if (demande) Promise.resolve(demande.call(el)).catch(() => {});
    }
  }
  boutonPleinEcran.addEventListener('click', basculerPleinEcran);
  document.addEventListener('fullscreenchange', () => {
    const plein = Boolean(document.fullscreenElement);
    boutonPleinEcran.querySelector('i').className = plein ? 'fa-solid fa-compress' : 'fa-solid fa-expand';
    boutonPleinEcran.setAttribute('aria-label', plein ? 'Quitter le plein écran (F)' : 'Plein écran (F)');
  });

  // ---------- Clavier ----------

  const enSaisie = cible => cible.closest('input, textarea, select, [contenteditable="true"], .selecteur');
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') {
      fermerMenus();
      fermerVue();
      message.textContent = '';
      if (document.activeElement === champ) champ.blur();
      return;
    }
    if (enSaisie(e.target)) return;
    if (!vue.hidden) {
      if (e.key === 'o' || e.key === 'O') { e.preventDefault(); fermerVue(); }
      return;
    }
    const surCommande = e.target.closest('button, a, summary');
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': e.preventDefault(); avancer(); break;
      case 'ArrowLeft': case 'PageUp': e.preventDefault(); reculer(); break;
      case ' ': if (surCommande) return; e.preventDefault(); avancer(); break;
      case 'Home': e.preventDefault(); aller(ordre[0].dataset.code, { saut: true }); break;
      case 'End': e.preventDefault(); aller(ordre[ordre.length - 1].dataset.code, { saut: true }); break;
      case 'f': case 'F': e.preventDefault(); basculerPleinEcran(); break;
      case 'o': case 'O': e.preventDefault(); ouvrirVue(); break;
    }
  });

  // ---------- Balayage tactile ----------

  let toucher = null;
  scene.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || e.target.closest('pre, .miniatures, input')) { toucher = null; return; }
    toucher = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  scene.addEventListener('touchend', e => {
    if (!toucher) return;
    const dx = e.changedTouches[0].clientX - toucher.x, dy = e.changedTouches[0].clientY - toucher.y;
    toucher = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? avancer : reculer)();
  });

  // ---------- Démarrage ----------

  function codeDuHash() {
    const id = decodeURIComponent(location.hash.slice(1)).toLowerCase();
    const slide = id && ordre.find(s => s.id === id);
    return slide ? slide.dataset.code : null;
  }

  // Code mémorisé disparu après une reconstruction : première slide de sa partie, sinon couverture.
  function codeMemorise() {
    const code = memoire.slide && String(memoire.slide).toUpperCase();
    if (!code) return null;
    if (parCode.has(code)) return code;
    const prefixe = code.replace(/\d+$/, '');
    const premiere = ordre.find(s => new RegExp('^' + prefixe + '\\d+$').test(s.dataset.code));
    return premiere ? premiere.dataset.code : null;
  }

  if (memoire.systeme) choisir('systeme', memoire.systeme);
  if (memoire.agent) choisir('agent', memoire.agent);
  mettreAEchelle();
  const depart = codeDuHash() || codeMemorise() || ordre[0].dataset.code;
  history.replaceState({ code: depart, depuis: null }, '', '#' + parCode.get(depart.toUpperCase()).id);
  afficher(parCode.get(depart.toUpperCase()));

  // Pour les contrôles automatiques (capturer.mjs) : rien d'autre ne s'en sert.
  window.harnais = { aller, choisir, ouvrirVue, fermerVue, avancer, reculer, courant: () => courant };
})();
