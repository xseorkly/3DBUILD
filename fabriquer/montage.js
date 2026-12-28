// Visionneuse de montage : chaque étape fait arriver les pièces une par une, dans l'ordre et depuis le bon côté.
const Montage=(()=>{
  const DIR={'+x':[1,0,0],'-x':[-1,0,0],'+y':[0,1,0],'-y':[0,-1,0],'+z':[0,0,1],'-z':[0,0,-1]}, ax=d=>'xyz'.indexOf(d[1]), sg=d=>d[0]==='+'?1:-1;
  const VUE={avant:[-.36,-.88,.31],derriere:[.5,.8,.33],dessous:[-.4,-.72,-.56]};
  const cote=d=>d==='+y'?'derriere':d==='-z'?'dessous':'avant';
  function etats(M){ // regroupe les pièces au fil des étapes
    const st=M.st, quandAjout={}; st.forEach((s,i)=>s.m.forEach((x,k)=>{ if(x.add&&!(x.add in quandAjout)) quandAjout[x.add]=i; }));
    const gr={}, vu=new Set(); let dernier=null; const out=[];
    st.forEach((s,i)=>{
      const neuf=[], moves=[], touche=new Set();
      const voir=id=>{ if(!vu.has(id)){ vu.add(id); neuf.push(id); gr[id]=gr[id]||[id]; } };
      s.m.forEach(x=>{
        if(quandAjout[x.on]!==i) voir(x.on); else gr[x.on]=gr[x.on]||[x.on];
        touche.add(x.on); if(!x.add) return; voir(x.add); touche.add(x.add);
        const A=gr[x.add], B=gr[x.on]; if(A===B){ return; }
        moves.push({ids:[...A],add:x.add,from:x.from,slide:x.slide,glue:x.glue,by:x.by}); const C=[...B,...A]; C.forEach(id=>gr[id]=C);
      });
      let vis; if(touche.size){ const c=[...touche].map(id=>gr[id]).sort((a,b)=>b.length-a.length); vis=[...new Set(c.flat())].filter(id=>vu.has(id)); dernier=c[0]; }
      else vis=dernier?[...gr[dernier[0]]].filter(id=>vu.has(id)):[];
      out.push({vis,neuf,moves});
    });
    return out;
  }
  function creer(canvas,opt={}){
    const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true}); r.outputEncoding=THREE.sRGBEncoding; r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap;
    const sc=new THREE.Scene(), cam=new THREE.PerspectiveCamera(23,1,10,6000); cam.up.set(0,0,1);
    sc.add(new THREE.HemisphereLight(0xffffff,0xc9b8a4,.85)); const l=new THREE.DirectionalLight(0xffffff,.75); sc.add(l,l.target);
    const V=(a)=>new THREE.Vector3(...a), T=()=>new THREE.Matrix4(), mats={}, mat=(c,p)=>{ const k=c+p; if(!mats[k]){ const q=new THREE.Color(c).convertSRGBToLinear(); if(p) q.lerp(new THREE.Color('#e4ded4').convertSRGBToLinear(),.62); mats[k]=new THREE.MeshStandardMaterial({color:q,roughness:.65,side:THREE.DoubleSide}); } return mats[k]; };
    let M,D,E,G={},corps={},monde=null,objs={},boite={},etape=0,anim=null,libre=false;
    const ctl=THREE.OrbitControls?new THREE.OrbitControls(cam,canvas):null; if(ctl){ ctl.enablePan=false; ctl.minDistance=120; ctl.maxDistance=3500; ctl.addEventListener('start',()=>{libre=true}); ctl.addEventListener('change',()=>rendre()); }
    const cible=new THREE.Vector3();
    let att=false; const net=()=>{ l.position.copy(cam.position).add(V([-120,60,320])); l.target.position.copy(ctl?ctl.target:cible); l.target.updateMatrixWorld(); r.render(sc,cam); }, rendre=()=>{ if(att)return; att=true; requestAnimationFrame(()=>{att=false;net()}); };
    async function charger(nom,def,info){ D=await Maquette3D.charger(nom,info); M=def; const b=def.var!=null&&D.vars?D.vars[def.var]:D.bodies; corps={}; b.forEach(x=>corps[x.id]=/^corde_/.test(x.id)?{...x,c:'#c92a1e'}:x); for(const k in arete) delete arete[k]; E=etats(M); boite={}; G=D.G; }
    const arete={}, fil=(s,p)=>{ const g=arete[s]||(arete[s]=new THREE.EdgesGeometry(geo(s),32)); return new THREE.LineSegments(g,p?traitP:traitN); }, traitN=new THREE.LineBasicMaterial({color:0x4a3b2a,transparent:true,opacity:.55}), traitP=new THREE.LineBasicMaterial({color:0x8a7c6a,transparent:true,opacity:.45});
    const geo=s=>G[s]||(G[s]=Maquette3D.geo(D.shapes[s]));
    const bb=id=>{ if(!boite[id]){ const g=geo(corps[id].s); if(!g.boundingBox)g.computeBoundingBox(); boite[id]=g.boundingBox.clone().applyMatrix4(T().fromArray(corps[id].m)); } return boite[id]; };
    const union=ids=>{ const b=new THREE.Box3(); ids.forEach(i=>b.union(bb(i))); return b; };
    function eclate(e){ // écart de chaque groupe pour la vue éclatée : dans l'ordre, sans se chevaucher
      const bouge=new Set(e.moves.flatMap(m=>m.ids)), fixes=e.vis.filter(i=>!bouge.has(i)), poses=fixes.map(i=>({b:bb(i),d:null})), res=[];
      e.moves.forEach(m=>{ const a=ax(m.from), s=sg(m.from), g=union(m.ids), o=[0,1,2].filter(k=>k!==a), c='xyz'; let d=m.glue?34:30;
        for(const p of poses){ if(p.d&&p.d!==m.from) continue; if(o.some(k=>Math.min(g.max[c[k]],p.b.max[c[k]])-Math.max(g.min[c[k]],p.b.min[c[k]])<=.5)) continue; const bout=s>0?p.b.max[c[a]]:-p.b.min[c[a]], debut=s>0?g.min[c[a]]:-g.max[c[a]]; if(bout-debut>d-(p.d?12:12)) d=bout-debut+(p.d?12:14); }
        d=Math.min(d,190); const off=V(DIR[m.from]).multiplyScalar(d); poses.push({b:g.clone().translate(off),d:m.from}); res.push(off); });
      return res;
    }
    function construire(i){ etape=i; if(monde)sc.remove(monde); monde=new THREE.Group(); sc.add(monde); objs={}; const e=E[i], neuf=new Set([...e.neuf,...e.moves.flatMap(m=>m.ids)]), rien=!e.moves.length&&!e.neuf.length;
      e.vis.forEach(id=>{ const b=corps[id], o=new THREE.Mesh(geo(b.s),[mat(b.c,!rien&&!neuf.has(id)),mat('#5b3a1e',!rien&&!neuf.has(id))]); o.matrixAutoUpdate=false; o.matrix.fromArray(b.m); if(!/^corde_/.test(id)) o.add(fil(b.s,!rien&&!neuf.has(id))); monde.add(o); objs[id]=o; }); return e; }
    const place=(ids,off)=>ids.forEach(id=>{ const o=objs[id]; if(o) o.matrix.copy(T().makeTranslation(off.x,off.y,off.z).multiply(T().fromArray(corps[id].m))); });
    const pointille=new THREE.MeshBasicMaterial({color:0xd9600a,depthTest:false,transparent:true});
    function traits(e,off,b){ const ep=b.getSize(V([0,0,0])).length()/520, Y=V([0,1,0]); e.moves.forEach((m,k)=>{ const L=off[k].length(); if(L<1)return; const c=union([m.add]).getCenter(V([0,0,0])), d=off[k].clone().normalize(), pas=ep*7; for(let x=pas/2;x<L;x+=pas){ const o=new THREE.Mesh(new THREE.CylinderGeometry(ep,ep,pas*.55,6),pointille); o.position.copy(c).addScaledVector(d,x); o.quaternion.setFromUnitVectors(Y,d); o.renderOrder=9; monde.add(o); } }); }
    function cadrer(b,cotev,doux){ const c=b.getCenter(V([0,0,0])), d=V(VUE[cotev]).normalize(), h=Math.tan(cam.fov*Math.PI/360), q=new THREE.Vector3().crossVectors(d,V([0,0,1])).normalize(), u=new THREE.Vector3().crossVectors(q,d).normalize(); let dist=0;
      for(let i=0;i<8;i++){ const p=V([i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z]).sub(c), z=p.dot(d); dist=Math.max(dist,z+Math.abs(p.dot(q))/(h*cam.aspect),z+Math.abs(p.dot(u))/h); }
      const pos=c.clone().addScaledVector(d,dist*1.1); if(!doux){ cam.position.copy(pos); cible.copy(c); if(ctl){ctl.target.copy(c);ctl.update()} else cam.lookAt(c); } return {pos,c}; }
    const etendue=(e,off)=>{ const b=union(e.vis); e.moves.forEach((m,k)=>b.union(union(m.ids).translate(off[k]))); return b; };
    function taille(w,h,pr){ w=w||canvas.clientWidth; h=h||canvas.clientHeight; if(!w||!h)return; r.setPixelRatio(pr||Math.min(devicePixelRatio,2)); r.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); }
    const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
    function jouer(i,fini){ // animation d'une étape
      if(anim)cancelAnimationFrame(anim.f); taille(); const e=construire(i); libre=false; const off=eclate(e), b=etendue(e,off), calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
      if(!e.moves.length||calme){ cadrer(b,e.moves.length?cote(e.moves[0].from):'avant'); if(calme&&e.moves.length){ e.moves.forEach((m,k)=>place(m.ids,off[k])); traits(e,off,b); } net(); fini?.(); return; }
      let c0=cote(e.moves[0].from); cadrer(b,c0); const arrivee=e.moves.map((m,k)=>{ const s=m.slide?V(m.slide):V([0,0,0]); return {loin:off[k].clone().add(s),pres:s}; }); // la pièce arrive décalée puis glisse à sa place
      e.moves.forEach(m=>m.ids.forEach(id=>objs[id].visible=false)); const prevus=[]; let t=350; e.moves.forEach((m,k)=>{ const v=cote(m.from), p=prevus[k-1]; let tour=0; if(v!==(p?p.v:c0)) tour=650; prevus.push({v,tour,t0:t,t1:t+tour,t2:t+tour+850,t3:t+tour+850+(m.slide?350:0)}); t=prevus[k].t3+180; });
      const deb=performance.now(), moi=anim={}, dep=e.moves.map(()=>null); let q=-1;
      const pas=n=>{ if(anim!==moi)return; const h=n-deb; e.moves.forEach((m,k)=>{ const p=prevus[k]; if(h<p.t0)return;
          if(p.tour&&h<=p.t1+60&&!libre){ dep[k]=dep[k]||{a:cam.position.clone(),b:ctl?ctl.target.clone():cible.clone(),v:cadrer(b,p.v,true)}; const w=ease((h-p.t0)/p.tour), c=dep[k].b.clone().lerp(dep[k].v.c,w), A=dep[k].a.clone().sub(dep[k].b), B=dep[k].v.pos.clone().sub(dep[k].v.c), a0=Math.atan2(A.y,A.x); let da=Math.atan2(B.y,B.x)-a0; da=(da+3*Math.PI)%(2*Math.PI)-Math.PI; const ra=Math.hypot(A.x,A.y), rb=Math.hypot(B.x,B.y), R=ra+(rb-ra)*w, an=a0+da*w; cam.position.set(c.x+R*Math.cos(an),c.y+R*Math.sin(an),c.z+A.z+(B.z-A.z)*w); if(ctl){ctl.target.copy(c);ctl.update()} else {cible.copy(c);cam.lookAt(c)} }
          if(h<p.t1)return; m.ids.forEach(id=>objs[id].visible=true); const w=ease((h-p.t1)/(p.t2-p.t1)), a=arrivee[k], o=a.loin.clone().lerp(a.pres,w); if(m.slide&&h>p.t2) o.copy(a.pres).multiplyScalar(1-ease((h-p.t2)/350)); place(m.ids,o); if(k!==q){q=k;opt.piece?.(m,k)} });
        net(); if(h<t) anim.f=requestAnimationFrame(pas); else { e.moves.forEach(m=>place(m.ids,V([0,0,0]))); net(); anim=null; fini?.(); } };
      anim.f=requestAnimationFrame(pas);
    }
    function eclater(i,cotev){ if(anim){cancelAnimationFrame(anim.f);anim=null} taille(); const e=construire(i), off=eclate(e); e.moves.forEach((m,k)=>place(m.ids,off[k])); const bt=etendue(e,off); traits(e,off,bt); cadrer(bt,cotev||(e.moves.length?cote(e.moves[0].from):'avant')); net(); }
    const cotes=i=>{ const c=[...new Set(E[i].moves.map(m=>cote(m.from)))]; return c.length?c:['avant']; };
    function vignette(id){ if(monde)sc.remove(monde); monde=new THREE.Group(); sc.add(monde); const b=corps[id], o=new THREE.Mesh(geo(b.s),[mat(b.c,false),mat('#5b3a1e',false)]); o.matrixAutoUpdate=false; o.matrix.fromArray(b.m); o.add(fil(b.s,false)); monde.add(o); cadrer(union([id]),'avant'); net(); }
    if(opt.auto) new ResizeObserver(()=>{ taille(); rendre(); }).observe(canvas);
    return {charger,jouer,eclater,cotes,vignette,taille,etats:()=>E,cam};
  }
  return {creer,etats};
})();
