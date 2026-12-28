{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
async function copier(t,b){ let ok=false; try{ await navigator.clipboard.writeText(t); ok=true }catch{ const a=document.createElement('textarea'); a.value=t; document.body.append(a); a.select(); try{ ok=document.execCommand('copy') }catch{} a.remove(); } const x=b.dataset.x||(b.dataset.x=b.textContent); b.textContent=ok?'Copié':'Sélectionnez et copiez'; setTimeout(()=>b.textContent=x,1800); }
$$('.pr button').forEach(b=>b.onclick=()=>copier($('p',b.parentNode).textContent,b));
// Fabrique à prompts
const f=$('#fab'), v=n=>f.elements[n].value.trim().replace(/[.\s]+$/,''), coches=n=>$$(`[name=${n}]:checked`,f).map(i=>i.value), liste=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' et '+l.at(-1);
function ecrire(){
  const o=v('objet')||'[ton objet]', l=[`Avec 3D Builds, conçois ${o}.`]; if(v('but')) l.push(`À quoi ça sert : ${v('but')}.`); l.push(`Qui l'utilise : ${f.elements.qui.value}.`); if(v('cotes')) l.push(`Cotes à respecter : ${v('cotes')}.`);
  const m=coches('faire'); if(m.length) l.push(`Fabrication : ${liste(m)}.`); if(v('contrainte')) l.push(`Contraintes : ${v('contrainte')}.`);
  l.push("Avant de commencer, pose-moi les questions dont la réponse changerait ton dessin."); const r=coches('recevoir'); if(r.length) l.push(`Donne-moi : ${liste(r)}.`); l.push("À la fin, dis-moi ce que tu as vérifié et ce que tu n'as pas pu vérifier."); $('#sortie').value=l.join('\n'); }
f.oninput=ecrire; f.onsubmit=e=>e.preventDefault(); $('#copier').onclick=e=>copier($('#sortie').value,e.target); ecrire();
// Une seule rubrique à la fois
const S=$$('main>section'), tete=$('.tete');
function aller(premier){ const id=location.hash.slice(1), x=id?document.getElementById(id):null, s=x?.closest('main>section')||S[0]; S.forEach(q=>q.hidden=q!==s); tete.hidden=s!==S[0]; $$('.menu a').forEach(a=>{ const o=a.hash==='#'+s.id; o?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'); if(o) a.parentNode.scrollLeft=a.offsetLeft-60; }); if(x&&x!==s) x.scrollIntoView(); else if(!premier||id) scrollTo(0,0); }
addEventListener('hashchange',()=>aller()); aller(true);
// Maquette de l'accueil
if($('#scene')){
const c=$('#scene'), dit=$('#dit'); try{ const v3=Maquette3D.creer(c); Maquette3D.charger('banc').then(()=>{ v3.monter('banc',{}); v3.taille(); const cadre=()=>{ if(!c.clientWidth) return; const k=Math.max(1,1.3/(c.clientWidth/c.clientHeight))*1.12; v3.voir([-240*k,-20-590*k,98+200*k],[0,-20,98]); }; cadre(); addEventListener('hashchange',()=>requestAnimationFrame(()=>{ v3.taille(); if(!vu) cadre(); vu=vu||!!c.clientWidth; })); let vu=!!c.clientWidth; dit.textContent='Attrape la manivelle orange et tourne. Touche à côté pour voir la maquette de tous les côtés.'; }).catch(()=>dit.textContent="La maquette 3D ne s'est pas chargée."); }catch{ dit.textContent="Cet appareil n'affiche pas la 3D. Les images et les PDF restent disponibles."; }
}
}
