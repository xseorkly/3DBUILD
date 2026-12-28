{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const NS='http://www.w3.org/2000/svg', CLE='engrenages-planche-v1';
// ---------- Maquettes : montages, hauteur visée, pas de la manivelle ----------
const S=(a,b,c=false)=>({a,b,courroie:c});
const MAQ={
  plateau:{z:88,modes:{e4:['Avec courroie',S(16,40,true)],e1:['16 et 40 dents',S(16,40)],t24:['16 et 24',S(16,24)],t32:['16 et 32',S(16,32)],t48:['16 et 48',S(16,48)],e3:['32 et 16',S(32,16)],e3b:['48 et 16',S(48,16)]}},
  banc:{z:98,grand:10,modes:{v:['Banc',{}]}},
  planetaire:{z:108,grand:4,modes:{c:['Couronne bloquée',{}],p:['Croix bloquée',{porte:true,cache:'goupille'}],n:['Sans la manivelle',{cache:'^(manivelle|poignee|limiteur|axe_poignee|clip.2.|clip.1.)'}]}},
  cremaillere:{z:92,max:.4722,pas:[[.25,'1/4 de tour ↻'],[-.25,'1/4 de tour ↺'],[.125,'1/8 ↻'],[-.125,'1/8 ↺']],modes:{v:['Crémaillère',{}]}},
  dentures:{z:96,modes:{v:['Toutes les pièces',{}],n:['Sans la manivelle',{cache:'^(manivelle|poignee|limiteur|axe_poignee|clip.8.)'}]}},
  differentiel:{z:92,grand:6,modes:{d:['Ligne droite',{}],b:['Roue de derrière bloquée',{bloque:true,cache:'goupille'}],n:['Voir l\'intérieur',{cache:'^(sortie.1|demi_couronne.1|manivelle|poignee|limiteur|axe_poignee|clip)'}]}},
  boite:{z:98,modes:{1:['Levier en arrière',{}],2:['Levier en avant',{v2:true}]}}
};
// ---------- État : réponses et dessins, gardés sur cet appareil seulement ----------
let etat={champs:{},traits:{},cycle:'cycle3',maq:'plateau'};
const lire=()=>{ try{ return JSON.parse(localStorage.getItem(CLE)) }catch{ return null } };
const garder=()=>{ try{ localStorage.setItem(CLE,JSON.stringify(etat)) }catch{} };
// ---------- Dessin sur les schémas ----------
let outil=matchMedia('(pointer:coarse)').matches?'main':'stylo', couleur='#c92a1e';
const F={}; // id -> calque svg
const chemin=p=>'M'+p.map(q=>q.join(' ')).join('L')+(p.length===1?'l.01 0':'');
function forme(t){
  if(t.o==='h'||t.o==='a'){
    const k=t.o==='h'?1:-1, r=14, a=(-90-55*k)*Math.PI/180, b=(-90+55*k)*Math.PI/180, [x,y]=t.p[0];
    const X=q=>x+r*Math.cos(q), Y=q=>y+r*Math.sin(q), tx=-Math.sin(b)*k, ty=Math.cos(b)*k, nx=Math.cos(b), ny=Math.sin(b);
    const g=document.createElementNS(NS,'g');
    g.innerHTML=`<path d="M${X(a)} ${Y(a)}A${r} ${r} 0 0 ${k>0?1:0} ${X(b)} ${Y(b)}" fill="none" stroke="${t.c}" stroke-width="2.6"/><path d="M${X(b)+tx*7} ${Y(b)+ty*7}L${X(b)+nx*4.5} ${Y(b)+ny*4.5}L${X(b)-nx*4.5} ${Y(b)-ny*4.5}Z" fill="${t.c}"/>`;
    return g;
  }
  const e=document.createElementNS(NS,'path');
  for(const [k,v] of Object.entries({d:chemin(t.p),fill:'none',stroke:t.c,'stroke-width':t.o==='feutre'?9:1.8,'stroke-opacity':t.o==='feutre'?.4:1,'stroke-linecap':'round','stroke-linejoin':'round'})) e.setAttribute(k,v);
  return e;
}
function redessiner(id){ F[id]?.replaceChildren(...(etat.traits[id]||[]).map(forme)); }
const COULEURS=/^#[0-9a-f]{6}$/i;
function propre(e){ // un état relu ne contient que des nombres et des couleurs attendus
  const r={champs:{},traits:{},cycle:e?.cycle==='cycle4'?'cycle4':'cycle3',maq:MAQ[e?.maq]?e.maq:'plateau'};
  for(const k in e?.champs||{}) r.champs[k]=typeof e.champs[k]==='boolean'?e.champs[k]:String(e.champs[k]);
  for(const k in e?.traits||{}) r.traits[k]=(e.traits[k]||[]).filter(t=>['stylo','feutre','h','a'].includes(t.o)&&COULEURS.test(t.c)).map(t=>({o:t.o,c:t.c,p:t.p.map(q=>[+q[0]||0,+q[1]||0])}));
  return r;
}
let dernier=null;
for(const f of $$('.fig[data-id]')){
  const id=f.dataset.id, svg=$('svg',f), g=document.createElementNS(NS,'g'); svg.append(g); F[id]=g;
  let t=null, ptr=null;
  const pt=e=>{ const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [Math.round(q.x*10)/10,Math.round(q.y*10)/10]; };
  const gommer=p=>{ const l=etat.traits[id]||[], n=l.filter(s=>!s.p.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<((s.o==='h'||s.o==='a')?16:6))); if(n.length!==l.length){etat.traits[id]=n;redessiner(id);garder()} };
  svg.addEventListener('pointerdown',e=>{ if(outil==='main'||ptr!==null||e.button)return; e.preventDefault(); ptr=e.pointerId; svg.setPointerCapture(ptr); dernier=id; const p=pt(e);
    if(outil==='gomme'){gommer(p);return}
    t={o:outil,c:couleur,p:[p]}; (etat.traits[id]||(etat.traits[id]=[])).push(t); g.append(forme(t)); if(outil==='h'||outil==='a'){t=null;garder()} });
  svg.addEventListener('pointermove',e=>{ if(e.pointerId!==ptr)return; const p=pt(e); if(outil==='gomme'){gommer(p);return} if(!t)return; const q=t.p[t.p.length-1]; if(Math.hypot(p[0]-q[0],p[1]-q[1])>.8){t.p.push(p);g.lastChild.setAttribute('d',chemin(t.p))} });
  for(const n of ['pointerup','pointercancel']) svg.addEventListener(n,e=>{ if(e.pointerId!==ptr)return; ptr=null;t=null;garder(); });
}
const majOutils=()=>{ $$('[data-outil]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.outil===outil)); $$('[data-coul]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.coul===couleur)); document.body.classList.toggle('dessine',outil!=='main'); };
$$('[data-outil]').forEach(b=>b.onclick=()=>{outil=b.dataset.outil;majOutils()});
$$('[data-coul]').forEach(b=>b.onclick=()=>{couleur=b.dataset.coul;if(outil==='gomme'||outil==='main')outil='stylo';majOutils()});
$('#annuler').onclick=()=>{ if(dernier&&etat.traits[dernier]?.length){etat.traits[dernier].pop();redessiner(dernier);garder()} };
majOutils();
// ---------- Champs ----------
const champs=$$('[data-k]');
const haut=e=>{ if(e.tagName==='TEXTAREA'&&e.offsetParent){e.style.height='auto';e.style.height=e.scrollHeight+2+'px'} };
champs.forEach(e=>e.addEventListener('input',()=>{ if(e.type==='radio')etat.champs[e.name]=e.value; else etat.champs[e.id]=e.value; haut(e); garder(); }));
function remplir(){ champs.forEach(e=>{ if(e.type==='radio')e.checked=etat.champs[e.name]===e.value; else e.value=etat.champs[e.id]||''; haut(e)}); Object.keys(F).forEach(redessiner); }
// ---------- Choix de la fiche : maquette et cycle ----------
const article=()=>$(`#f-${etat.maq}-${etat.cycle}`);
function fiche(maq,cyc,ecrire=true){
  const change=maq!==etat.maq||!enPlace; etat.maq=maq; etat.cycle=cyc; enPlace=true;
  $$('.niveau').forEach(n=>n.hidden=n!==article()); $$('[data-cycle]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cycle===cyc)); $$('[data-maq]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.maq===maq));
  $$('[data-k]',article()).forEach(haut); if(change) ouvrir(maq); if(ecrire){garder(); history.replaceState(null,'',`#${maq}-${cyc}`);}
}
let enPlace=false;
$$('[data-cycle]').forEach(b=>b.onclick=()=>fiche(etat.maq,b.dataset.cycle));
$$('[data-maq]').forEach(b=>b.onclick=()=>fiche(b.dataset.maq,etat.cycle));
const lien=()=>{ const h=location.hash.slice(1), m=/^([a-z]+)-(cycle[34])$/.exec(h); return m&&MAQ[m[1]]?[m[1],m[2]]:/^cycle[34]$/.test(h)?[etat.maq,h]:null; };
addEventListener('hashchange',()=>{const l=lien();if(l)fiche(...l,false)});
// Effacer la fiche ouverte, avec une confirmation dans la page
const eff=$('#effacer'); let sur=0;
eff.onclick=()=>{ if(!sur){sur=setTimeout(()=>{sur=0;eff.textContent='Effacer cette fiche'},4000);eff.textContent='Toucher encore pour effacer';return} clearTimeout(sur);sur=0;eff.textContent='Effacer cette fiche'; vider(); garder(); remplir(); };
function vider(){ $$('[data-k]',article()).forEach(e=>{delete etat.champs[e.type==='radio'?e.name:e.id]}); $$('.fig[data-id]',article()).forEach(f=>{delete etat.traits[f.dataset.id]}); }
// ---------- PDF ----------
const info=$('#info'); let depot=null;
const nuage=window.claude?.use?window.claude.use('downloads').then(d=>depot=d).catch(()=>null):null;
async function pdf(vierge){
  const n=article(), blocs=$$('.bloc',n).filter(b=>!b.classList.contains('ecran')), garde=etat;
  $$('.pdf').forEach(b=>b.disabled=true);
  try{
    if(vierge){etat={champs:{},traits:{},cycle:garde.cycle,maq:garde.maq};remplir()}
    const doc=new jspdf.jsPDF({unit:'mm',format:'a4',compress:true}), L=186, X=12, H=297-24; let y=12;
    for(let i=0;i<blocs.length;i++){
      info.textContent=`Préparation du PDF : ${i+1} sur ${blocs.length}`;
      const c=await html2canvas(blocs[i],{scale:2,backgroundColor:'#ffffff',windowWidth:900,logging:false,onclone:(d,el)=>{ d.documentElement.dataset.theme='light'; const f=el.closest('.feuille'); f.style.cssText='width:760px;max-width:none;padding:0;margin:0'; el.querySelectorAll('.ecran').forEach(e=>e.remove());
        el.querySelectorAll('textarea,input:not([type=radio])').forEach(e=>{const v=d.createElement('div');v.className='copie '+(e.tagName==='TEXTAREA'?'lignes':'case');v.textContent=e.value||'\u00a0'; v.style.width=e.style.width;if(e.tagName==='TEXTAREA')v.style.minHeight=(e.rows*30)+'px';e.replaceWith(v)}); }});
      let w=L,h=c.height*L/c.width; if(h>H){w*=H/h;h=H}
      if(y+h>297-12&&y>12){doc.addPage();y=12}
      doc.addImage(c.toDataURL('image/jpeg',.88),'JPEG',X,y,w,h); y+=h+4;
    }
    const nom=`engrenages-${etat.maq}-${etat.cycle}${vierge?'-vierge':''}.pdf`;
    if(nuage) await nuage;
    if(window.claude){ if(!depot) throw {code:'absent'}; await depot.save({filename:nom,data:doc.output('blob')}); } else doc.save(nom);
    info.textContent='PDF prêt.';
  }catch(e){ info.textContent=e?.code==='declined'?'Enregistrement annulé.':"Le PDF ne peut pas être enregistré ici. Ouvre la page dans un navigateur, ou utilise la fiche papier."; if(!e?.code)console.error(e); }
  finally{ if(vierge){etat=garde;remplir()} $$('.pdf').forEach(b=>b.disabled=false); }
}
$('#pdf').onclick=()=>pdf(false); $('#vierge').onclick=()=>pdf(true);
// ---------- 3D ----------
let v3=null, choix='', demande=0;
const lance=[[1,'1 tour ↻'],[-1,'1 tour ↺']];
function ouvrir(maq,mode){
  const q=MAQ[maq], m=$('#modes'), t=$('#tourne'); choix=mode||q.debut||Object.keys(q.modes)[0];
  t.innerHTML=(q.pas||[...lance,[q.grand||5,`${q.grand||5} tours ↻`]]).map(([n,l])=>`<button data-t="${n}">${l}</button>`).join('')+`<span>${q.cm?'Corde tirée':'Manivelle'} : <b id="tours">0</b></span>`+'<button data-vue="face">De face</button><button data-vue="biais">En perspective</button>';
  m.innerHTML=Object.keys(q.modes).length>1?Object.entries(q.modes).map(([k,[l]])=>`<button data-m="${k}">${l}</button>`).join(''):'';
  $$('[data-t]').forEach(b=>b.onclick=()=>{ if(!v3)return; v3.tourner(+b.dataset.t,q.max,q.min); compteur(); });
  $$('[data-vue]').forEach(b=>b.onclick=()=>v3&&vue(maq,b.dataset.vue)); $$('[data-m]').forEach(b=>b.onclick=()=>monter(maq,b.dataset.m));
  charger(maq);
}
const compteur=()=>{ if(MAQ[etat.maq].cm){ $('#tours').textContent=Math.round(v3.angle/36)+' cm'; return } const n=v3.angle/360, a=Math.abs(n), e=Math.floor(a); if(Math.abs(a*8-Math.round(a*8))>1e-6||a*8%8>4){ $('#tours').textContent=a.toFixed(1).replace('.',',')+(a>=1.95?' tours ':' tour ')+(n<0?'↺':'↻'); return } const f={0:'',.125:'1/8',.25:'1/4',.375:'3/8',.5:'1/2'}[a-e]||''; $('#tours').textContent=((e||!f)?e+(e>1?' tours ':' tour '):'')+(f?f+(e?'':f==='1/2'?' tour ':' de tour '):'')+(n<0?'↺':n>0?'↻':''); };
function monter(maq,k){ choix=k; $$('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===k)); v3.monter(maq,MAQ[maq].modes[k][1]); const sans=/manivelle/.test(MAQ[maq].modes[k][1].cache||''); $('#geste').textContent=(MAQ[maq].cm?'Attrape un anneau orange et tire-le vers le bas.':sans?'La manivelle est enlevée : attrape la pièce qui était juste derrière elle pour la tourner.':'Attrape la manivelle orange pour la tourner.')+' Touche à côté pour faire pivoter la maquette.'; v3.taille(); compteur(); }
function vue(maq,n){ const q=MAQ[maq], c=[0,-20,q.z], d=n==='face'?[0,-690,55]:[-240,-590,200], s=$('#scene'), k=Math.max(1,1.35/(s.clientWidth/s.clientHeight))*1.12*(q.loin||1); v3.voir(d.map((x,i)=>c[i]+x*k),c); }
async function charger(maq){
  const id=++demande, m=$('#charge'); m.hidden=false; m.textContent='Chargement de la maquette';
  try{
    await Maquette3D.charger(maq,n=>{ if(id===demande) m.textContent=`Chargement de la maquette : ${(n/1e6).toFixed(1).replace('.',',')} Mo`; });
    if(id!==demande)return; v3||(v3=Maquette3D.creer($('#scene'),{limites:()=>{ const q=MAQ[etat.maq], M=q.max??1e6; return [q.min??-M,M]; },change:compteur})); monter(maq,choix); vue(maq,'biais'); m.hidden=true;
  }catch(e){ console.error(e); if(id===demande) m.textContent="La vue 3D ne s'affiche pas sur cet appareil. Les fiches, elles, fonctionnent."; }
}
$$('[data-voir]').forEach(b=>b.onclick=()=>{ const [q,k]=b.dataset.voir.split(':'); choix=k; if(v3) monter(q,k); $('#vue3d').scrollIntoView({behavior:'smooth'}); });
// ---------- Démarrage ----------
const demarrer=d=>{ etat=propre(d?.etat||lire()); remplir(); fiche(...(lien()||[etat.maq,etat.cycle]),false); };
window.claude?.hot?.snapshot?.(()=>({etat}));
window.claude?.hot?.ready?window.claude.hot.ready(demarrer):demarrer({});
}
