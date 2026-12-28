{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], M=window.MAQUETTES, CLE='maquettes-atelier-v1';
let e={o:'debut',m:'inversion',i:0,p:'AT',f:{}}; try{ const x=JSON.parse(localStorage.getItem(CLE)); if(x&&M[x.m]) e={...e,...x,f:x.f||{}}; }catch{}
const garder=()=>{ try{ localStorage.setItem(CLE,JSON.stringify(e)) }catch{} };
const h=/^#(debut|fabriquer|monter|acheter)(?:-(\w+))?(?:-(\d+))?$/.exec(location.hash); if(h){ e.o=h[1]; if(M[h[2]]){ e.m=h[2]; e.i=h[3]?+h[3]-1:0; } }
let v=null, charge='', demande=0;
function piece(id){ return M[e.m].p[id]; }
function etape(i,jouer=true){
  const m=M[e.m]; e.i=i=Math.max(0,Math.min(m.st.length-1,i)); const s=m.st[i], E=v.etats()[i]; garder(); lien();
  $('#num').textContent=`Étape ${i+1} sur ${m.st.length}`; $('#titre').textContent=s.t; $('#note').replaceChildren(...s.n.map(x=>Object.assign(document.createElement('li'),{textContent:x})));
  $('#prec').disabled=!i; $('#suiv').disabled=i===m.st.length-1; $('#alerte').hidden=i+1!==m.lim; $$('#points button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
  const n=new Map(); E.neuf.forEach(id=>{ const [t,,f]=piece(id), k=t+f; n.has(k)?n.get(k).q++:n.set(k,{t,f,q:1}); });
  $('#tprendre').textContent=n.size?'Pièces à prendre':'Aucune nouvelle pièce'; $('#pieces').replaceChildren(...[...n.values()].map(x=>{ const g=document.createElement('figure'); g.innerHTML=`<img src="${window.PIECES[x.f]||''}" alt="" width="200" height="150"><b>${x.q} ×</b> `; g.append(x.t); return g; }));
  $('#rejouer').disabled=$('#eclater').disabled=!E.moves.length; if(jouer) v.jouer(i);
}
async function monter(){
  const id=++demande, m=e.m, c=$('#charge'); $('#points').replaceChildren(...M[m].st.map((s,k)=>{ const b=document.createElement('button'); b.textContent=k+1; b.title=s.t; b.setAttribute('aria-label',`Étape ${k+1} : ${s.t}`); b.onclick=()=>v&&charge===e.m&&etape(k); return b; }));
  if(v&&charge===m){ etape(e.i); return; } c.hidden=false; c.textContent='Chargement de la maquette';
  try{ v=v||Montage.creer($('#scene'),{auto:true}); await v.charger(m,M[m],n=>{ if(id===demande) c.textContent=`Chargement : ${(n/1e6).toFixed(1).replace('.',',')} Mo`; }); if(id!==demande)return; charge=m; c.hidden=true; etape(e.i); }
  catch(x){ console.error(x); if(id===demande) c.textContent="La vue 3D ne s'affiche pas sur cet appareil. Le PDF contient les mêmes étapes en images."; }
}
const lien=()=>{ try{ history.replaceState(null,'','#'+e.o+(e.o==='fabriquer'||e.o==='monter'?'-'+e.m:'')+(e.o==='monter'?'-'+(e.i+1):'')) }catch{} };
function montrer(){
  $$('.onglets button').forEach(b=>{ b.setAttribute('aria-pressed',b.dataset.o===e.o); b.setAttribute('aria-selected',b.dataset.o===e.o) }); for(const o of ['debut','fabriquer','monter','acheter']) $('#o-'+o).hidden=o!==e.o;
  $('#choixmaq').hidden=!(e.o==='fabriquer'||e.o==='monter'); $('#maq').value=e.m; $$('.gam').forEach(a=>a.hidden=a.id!=='g-'+e.m); if(e.o==='monter') monter(); lien(); garder();
}
$$('.onglets button').forEach(b=>b.onclick=()=>{ e.o=b.dataset.o; montrer(); }); $('#maq').onchange=x=>{ e.m=x.target.value; e.i=0; montrer(); };
const pret=()=>v&&charge===e.m; $('#prec').onclick=()=>pret()&&etape(e.i-1); $('#suiv').onclick=()=>pret()&&etape(e.i+1); $('#rejouer').onclick=()=>pret()&&v.jouer(e.i); $('#eclater').onclick=()=>pret()&&v.eclater(e.i);
document.addEventListener('keydown',k=>{ if(e.o!=='monter'||/SELECT|INPUT/.test(k.target.tagName)||!pret())return; if(k.key==='ArrowRight')etape(e.i+1); if(k.key==='ArrowLeft')etape(e.i-1); });
$$('[data-f]').forEach(c=>{ c.checked=!!e.f[c.dataset.f]; const t=c.closest('tr'); t.classList.toggle('ok',c.checked); c.onchange=()=>{ e.f[c.dataset.f]=c.checked; t.classList.toggle('ok',c.checked); garder(); }; });
const pays=()=>{ $$('[data-p]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===e.p)); for(const p of ['FR','AT']) $$('.achats .'+p).forEach(t=>t.hidden=e.p!=='tous'&&e.p!==p); }; $$('[data-p]').forEach(b=>b.onclick=()=>{ e.p=b.dataset.p; pays(); garder(); }); pays();
montrer();
}
