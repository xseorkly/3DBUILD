{
const $=(s,e=document)=>e.querySelector(s), $$=(s,e=document)=>[...e.querySelectorAll(s)];
const CLE='formation-dessin'; let M={}; try{ M=JSON.parse(localStorage.getItem(CLE))||{}; }catch{}
const sauver=()=>{ try{ localStorage.setItem(CLE,JSON.stringify(M)); }catch{} };
const S=$$('main>section'), D=$$('.diapo'); let retour='depart';
const ici=(l,h,centre)=>$$(l).forEach(a=>{ const o=a.hash===h; o?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'); if(o&&a.parentNode.scrollWidth>a.parentNode.clientWidth) a.parentNode.scrollLeft=a.offsetLeft-60; });
function aller(premier){
  const id=decodeURIComponent(location.hash.slice(1)), dm=id.match(/^bilan-(\d)(?:-(\d+))?$/); D.forEach(d=>d.hidden=true); document.body.style.overflow='';
  if(dm){ ouvrirDiapo(+dm[1],+(dm[2]||1)); if(!premier) return; }
  const x=!dm&&id?document.getElementById(id):null, s=x?.closest('main>section')||S[0]; if(!dm) retour=id||'depart';
  S.forEach(q=>q.hidden=q!==s); const pans=$$('.pan',s); let p=null; if(pans.length){ p=x?.closest('.pan')||pans[0]; pans.forEach(q=>q.hidden=q!==p); ici('#'+s.id+' .ong a','#'+p.id); }
  ici('.cote a','#'+(s.dataset.menu||s.id)); if(s.id==='carnet') papier();
  if(x&&x!==s&&x!==p){ const d=x.closest('details'); if(d) d.open=true; x.scrollIntoView(); } else if(!premier||id) scrollTo(0,0);
  if(s.id==='a1') essai();
}
addEventListener('hashchange',()=>aller());
document.addEventListener('click',e=>{ const a=e.target.closest('a[href^="#"]'); if(a&&a.hash===location.hash) aller(); });
// Écrits et choix
$$('textarea[name],input[name],select[name]').forEach(t=>{ t.value=M[t.name]||''; t.addEventListener('input',()=>{ M[t.name]=t.value; sauver(); }); });
const comp=$('[name=a4-comp]'), ligne=()=>{ $('#ligne').hidden=!comp.value; $$('#ligne dl').forEach(d=>d.hidden=d.dataset.c!==comp.value); }; comp.addEventListener('input',ligne); ligne();
let histoire=!!M.histoire;
function peindre(){
  $$('.chx').forEach(c=>$$('button',c).forEach(b=>b.setAttribute('aria-pressed',M[c.dataset.k]===b.textContent)));
  $$('.pro').forEach(p=>{ const v=M[$('.chx',p).dataset.k], r=$('.res',p); r.hidden=!v; if(v) $('.dit-r',p).textContent=v===r.dataset.r?'C’est aussi ce que l’étude trouve.':'L’étude trouve autre chose.'; });
  $$('.vrai').forEach(v=>v.hidden=!histoire);
  $$('#carnet .aff').forEach((d,i)=>{ const a=M['avant'+i], b=M['apres'+i]; $('.m',d).textContent=!b?'':!a?'Vous n’aviez pas répondu au début.':a===b?'Même réponse qu’au début.':`Au début, vous aviez répondu « ${a} ». Quel argument vous a fait bouger ?`; });
  const l=['Inès','Karim','Lou'].map((n,i)=>{ const v=[1,2,3].map(k=>M[`a2-n${k}-${['ines','karim','lou'][i]}`]); return v.every(Boolean)?`<p><b>${n}</b> : ${v.map(x=>x.toLowerCase()).join(', puis ')}</p>`:''; }).join(''); $('#evol').innerHTML=l?'<h3>Votre avis, au fil du dossier</h3>'+l:'';
}
$$('.chx button').forEach(b=>b.addEventListener('click',()=>{ const k=b.parentNode.dataset.k; if(M[k]===b.textContent) delete M[k]; else M[k]=b.textContent; sauver(); peindre(); }));
$('#histoire').addEventListener('click',()=>{ histoire=true; M.histoire=1; sauver(); peindre(); $('.vrai').scrollIntoView({block:'center'}); });
peindre();
// Banc d'essai : l'axe passe si sa hauteur est inférieure au passage entre deux trous
const cv=$('#cv'), rD=$('#rD'), rH=$('#rH'), fr=x=>x.toFixed(1).replace('.',','); let pos=0, dy=0, anim=0;
const passage=()=>{ const r=rD.value/2; return r>5?2*Math.sqrt(r*r-25):0; }, saute=()=>+rH.value<passage();
function essai(){ const w=cv.clientWidth, h=cv.clientHeight; if(!w) return; const e=Math.min(devicePixelRatio||1,2); cv.width=w*e; cv.height=h*e; const c=cv.getContext('2d'); c.scale(e,e);
  const D=+rD.value, r=D/2, H=Math.min(+rH.value,D-.1), k=Math.min(w/62,h/25), X=x=>w/2+x*k, Y=y=>h/2-(h>240?8:4)+y*k;
  c.fillStyle='#dcb98a'; c.fillRect(0,0,w,h); c.fillStyle='#fff'; for(let i=-2;i<3;i++){ c.beginPath(); c.arc(X(i*10),Y(0),r*k,0,7); c.fill(); }
  const ra=r-.05, plat=H-ra, m=Math.sqrt(Math.max(0,ra*ra-plat*plat)); c.fillStyle='#d9600a'; c.beginPath(); const a=Math.atan2(plat,-m), b=Math.atan2(plat,m); c.arc(X(pos),Y(dy),ra*k,a,b); c.closePath(); c.fill();
  const p=passage(); c.strokeStyle='#14302d'; c.lineWidth=2; if(p){ c.setLineDash([5,4]); c.beginPath(); c.moveTo(X(5),Y(-p/2)); c.lineTo(X(5),Y(p/2)); c.stroke(); c.setLineDash([]); }
  c.fillStyle='#14302d'; c.font='600 15px Lexend,Verdana,sans-serif'; c.textAlign='center'; c.fillText(p?`passage : ${fr(p)} mm`:'les trous ne se touchent pas',w/2,h-12); $('#oD').textContent=fr(D)+' mm'; $('#oH').textContent=fr(+rH.value)+' mm'; }
const remettre=()=>{ cancelAnimationFrame(anim); pos=dy=0; rH.max=(rD.value-.1).toFixed(1); $('#verdict').textContent=''; essai(); };
[rD,rH].forEach(r=>r.addEventListener('input',remettre)); addEventListener('resize',essai);
$('#pousser').addEventListener('click',()=>{ remettre(); const ok=saute(), D=+rD.value, H=+rH.value, vers=-(H/2-(D/2-.05)), t0=performance.now(), calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const fin=()=>{ $('#verdict').textContent=ok?`L’axe change de trou. Il mesure ${fr(H)} mm, le passage ${fr(passage())} mm.`:passage()?`L’axe reste en place. Il dépasse le passage de ${fr(H-passage())} mm. Cette marge vous suffit-elle ?`:'L’axe reste en place : il y a du bois entre les trous. Mais il est devenu fin. Tiendra-t-il ?'; };
  if(calme){ if(ok) pos=10; essai(); return fin(); }
  const pas=t=>{ const u=Math.min(1,(t-t0)/1100); if(ok){ dy=vers*Math.min(1,u*3)*Math.min(1,(1-u)*4); pos=10*Math.max(0,Math.min(1,(u-.33)/.42)); } else { pos=1.1*Math.max(0,Math.sin(u*Math.PI*4))*(passage()?1:.15); } essai(); if(u<1) anim=requestAnimationFrame(pas); else { pos=ok?10:0; dy=0; essai(); fin(); } }; anim=requestAnimationFrame(pas); });
// La maquette, chargée seulement quand on ouvre le volet
const c3=$('#scene'), dit=$('#dit'); let fait=false; c3.closest('details').addEventListener('toggle',e=>{ if(!e.target.open||fait) return; fait=true; try{ const v=Maquette3D.creer(c3); Maquette3D.charger('plateau').then(()=>{ v.monter('plateau',{}); v.taille(); const k=Math.max(1,1.3/(c3.clientWidth/c3.clientHeight))*1.08; v.voir([-230*k,-20-560*k,100+190*k],[0,-20,92]); dit.textContent='Attrapez la manivelle orange et tournez. Touchez à côté pour voir la planche de tous les côtés.'; }).catch(()=>dit.textContent='La maquette 3D ne s’est pas chargée. Le plan suffit pour la suite.'); }catch{ dit.textContent='Cet appareil n’affiche pas la 3D. Le plan suffit pour la suite.'; } });
// Carnet
const titres=Object.fromEntries($$('main>section').map(s=>[s.id,$('h1',s)?.textContent])); 
function recueil(a){ const o=[]; (a?[document.getElementById(a)]:S.filter(s=>s.id!=='situer'&&s.id!=='carnet')).forEach(s=>{ const l=[]; $$('.chx,textarea[name],input[name],select[name]',s).forEach(e=>{ const k=e.dataset.k||e.name, v=(M[k]||'').trim(); if(v) l.push([e.dataset.t,v]); }); if(l.length) o.push([titres[s.id],l]); }); return o; }
function papier(){ const p=$('#papier'), r=recueil(); p.replaceChildren(); if(!r.length){ p.innerHTML='<p>Rien d’écrit pour le moment.</p>'; return; } r.forEach(([t,l])=>{ const h=document.createElement('h3'), d=document.createElement('dl'); h.textContent=t; l.forEach(([a,b])=>{ const x=document.createElement('dt'), y=document.createElement('dd'); x.textContent=a; y.textContent=b; d.append(x,y); }); p.append(h,d); }); }
const texte=a=>recueil(a).map(([t,l])=>t.toUpperCase()+'\n\n'+l.map(([a,b])=>a+'\n'+b).join('\n\n')).join('\n\n\n');
$('#copier').addEventListener('click',async()=>{ const t=texte(); let ok=false; if(!t){ $('#etat').textContent='Le carnet est vide.'; return; } try{ await navigator.clipboard.writeText(t); ok=true; }catch{ const z=document.createElement('textarea'); z.value=t; document.body.append(z); z.select(); try{ ok=document.execCommand('copy'); }catch{} z.remove(); } $('#etat').textContent=ok?'Copié. Collez-le dans un mail ou un document.':'La copie n’a pas marché sur cet appareil. Sélectionnez le texte à la main.'; });
$('#imprimer').addEventListener('click',()=>{ papier(); document.body.classList.add('impr'); print(); }); addEventListener('afterprint',()=>document.body.classList.remove('impr'));
$('#effacer').addEventListener('click',e=>{ const b=e.currentTarget; if(!b.dataset.s){ b.dataset.s=1; b.textContent='Confirmer : tout effacer'; return; } M={}; histoire=false; sauver(); $$('textarea[name],input[name],select[name]').forEach(t=>t.value=''); ligne(); peindre(); papier(); delete b.dataset.s; b.textContent='Tout effacer'; $('#etat').textContent='Tout est effacé.'; });
// Envoi au formateur, seulement si une adresse est donnée dans envoi.js
if(window.ENVOI?.adresse) $$('.env').forEach(d=>{ d.hidden=false; const b=$('button',d), e=$('span',d); b.addEventListener('click',async()=>{ const a=b.dataset.a, l=recueil(a)[0]; if(!l){ e.textContent='Rien à envoyer pour le moment.'; return; } b.disabled=true; e.textContent='Envoi en cours'; try{ await fetch(window.ENVOI.adresse,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify({code:window.ENVOI.code,atelier:l[0],groupe:M[a+'-groupe']||'',reponses:l[1]})}); e.textContent='Envoyé.'; }catch{ e.textContent='L’envoi n’est pas parti. Copiez votre carnet, puis réessayez.'; } b.disabled=false; }); });
// Diaporamas des bilans
let dia=null, num=1;
function ouvrirDiapo(n,k){ dia=$('#bilan-'+n); if(!dia) return; const l=$$('.dia',dia); num=Math.max(1,Math.min(l.length,k)); dia.hidden=false; document.body.style.overflow='hidden'; l.forEach((d,i)=>d.hidden=i!==num-1); $('.cmd span',dia).textContent=`Bilan ${n}, ${num} sur ${l.length}`; cadrer(); }
function cadrer(){ if(!dia||dia.hidden) return; const h=innerHeight-$('.cmd',dia).offsetHeight, k=Math.min(innerWidth/1280,h/720); $('.scn',dia).style.transform=`translate(${-640*k}px,${(h-720*k)/2}px) scale(${k})`; }
const vers=d=>{ const n=dia.dataset.n, k=Math.max(1,Math.min($$('.dia',dia).length,num+d)); history.replaceState(null,'','#bilan-'+n+'-'+k); ouvrirDiapo(+n,k); }, fermer=()=>{ if(document.fullscreenElement) document.exitFullscreen(); const n=dia.dataset.n; dia.hidden=true; location.hash='a'+n+'-bilan'; };
addEventListener('resize',cadrer); document.addEventListener('fullscreenchange',cadrer);
addEventListener('keydown',e=>{ if(!dia||dia.hidden) return; if(['ArrowRight','PageDown'].includes(e.key)||(e.key===' '&&e.target.tagName!=='BUTTON')){ e.preventDefault(); vers(1); } else if(['ArrowLeft','PageUp'].includes(e.key)){ e.preventDefault(); vers(-1); } else if(e.key==='Escape') fermer(); });
D.forEach(d=>{ let x0=null; $$('.cmd button',d).forEach(b=>b.addEventListener('click',()=>({fin:fermer,av:()=>vers(-1),ap:()=>vers(1),plein:()=>{ try{ document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()?.catch(()=>{}); }catch{} }})[b.dataset.c]())); $$('.votes button',d).forEach(b=>b.addEventListener('click',()=>{ const n=$('b',b); n.textContent=(+n.textContent+1)%31; })); const s=$('.scn',d); s.addEventListener('pointerdown',e=>x0=e.clientX); s.addEventListener('pointerup',e=>{ if(x0!==null&&Math.abs(e.clientX-x0)>50) vers(e.clientX<x0?1:-1); x0=null; }); });
aller(true);
}
