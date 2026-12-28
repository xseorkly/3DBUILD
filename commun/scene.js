// Vue 3D des maquettes. Chaque fichier m/NOM.json contient les pièces (mm, Z vers le haut) et leur mouvement :
// v = mouvement pour un tour de manivelle (d, p : axe ; r : rapport ; t : translation en mm), w = second mouvement (différentiel).
const Maquette3D = (() => {
  const RACINE=new URL('.',document.currentScript.src).href;
  const rad=Math.PI/180, COUL={16:'#e2502f',24:'#f2b430',32:'#2a7fb8',40:'#3f9b8f',48:'#e07fa8'}, STOCK={};
  const dec=(s,T)=>{ const b=atob(s),u=new Uint8Array(b.length); for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i); return new T(u.buffer); };
  function geo(s){
    const q=dec(s.p,Int16Array), p=new Float32Array(q.length); for(let i=0;i<q.length;i++) p[i]=(q[i]+32500)*s.k+s.o[i%3];
    const g=new THREE.BufferGeometry(), ix=dec(s.i,s.w?Uint32Array:Uint16Array);
    g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('normal',new THREE.BufferAttribute(dec(s.n,Int8Array),3,true)); g.setIndex(new THREE.BufferAttribute(ix,1));
    g.addGroup(0,s.g,0); g.addGroup(s.g,ix.length-s.g,1); return g;
  }
  async function charger(nom,info){
    if(STOCK[nom]) return STOCK[nom];
    const d=await new Promise((ok,non)=>{ if(window.MODELES?.[nom]) return ok(window.MODELES[nom]); const s=document.createElement('script'); s.src=RACINE+'m/'+nom+'.js'; s.onload=()=>window.MODELES?.[nom]?ok(window.MODELES[nom]):non(new Error('modèle vide')); s.onerror=()=>non(new Error('modèle introuvable')); document.head.append(s); }); d.G={}; if(d.vars) d.bodies=Object.values(d.vars)[0]; d.P=index(d.bodies); return STOCK[nom]=d;
  }
  const index=l=>{ const p={}; for(const b of l) p[b.id]=b; return p; };
  const T=()=>new THREE.Matrix4();
  const autour=(p,d,a)=>T().makeTranslation(...p).multiply(T().makeRotationAxis(new THREE.Vector3(...d),a*rad)).multiply(T().makeTranslation(-p[0],-p[1],-p[2]));
  // Matrice d'un mouvement v après un angle a de manivelle (en degrés).
  const bouge=(v,a)=>!v?T():v.t?T().makeTranslation(...v.t.map(x=>x*a/360)):autour(v.p,v.d,v.r*a);
  const DOS=[0,-1,0];
  // Lois de mouvement propres à certaines maquettes. Renvoie une fonction angle -> matrice, ou null si la pièce est fixe.
  function loi(nom,b,m){
    if(nom==='planetaire'){
      const c=[0,0,113], id=b.id, sat=/^satellite\[(\d)/.exec(id), porte=/^(porte|axe_s|clip\[[3-6]\]|clip_court)/.test(id), centre=/^(centrale|manivelle|poignee|limiteur|axe_poignee|clip\[2\])/.test(id);
      if(centre) return a=>autour(c,DOS,a);
      if(m.porte){ if(sat) return a=>autour([b.m[12],0,b.m[14]],DOS,-a); if(id==='couronne') return a=>autour(c,DOS,-a/3); return null; }
      if(sat) return a=>autour(c,DOS,a/4).multiply(autour([b.m[12],0,b.m[14]],DOS,-a*.75));
      return porte?a=>autour(c,DOS,a/4):null;
    }
    if(nom==='levage'){ // un tour de commande = 100 mm de cordelette tirée
      const id=b.id, z=k=>a=>T().makeTranslation(0,0,-k*a*100/360);
      if(/^anneau/.test(id)) return z(-1); if(id==='pochon[0]') return z(1);
      if(/^(rea|roulement)\[2\]|^entretoise\[[23]\]|^joue\[[01]\]|^axe_(charge_)?mobile|^pochon\[1\]|^clip\[1[01]\]/.test(id)) return z(.5);
      if(/^(rea|roulement)\[[56]\]|^entretoise\[[45]\]|^entre_deux\[1\]|^joue\[[23]\]|^axe_(charge_)?palan|^pochon\[2\]|^clip\[1[23]\]/.test(id)) return z(.25);
      return null;
    }
    if(m.saute&&!/^(manivelle|poignee|axe_poignee|clip)/.test(b.id)) return null;
    if(m.fixe&&new RegExp(m.fixe).test(b.id)) return null;
    const poignee=b.id==='poignee', v=poignee?nomme(nom,m,'manivelle'):(m.v2?b.v2:b.v);
    if(nom==='differentiel'&&m.bloque&&b.w) return a=>bouge(v,a).multiply(bouge(b.w,a/3));
    return v?a=>bouge(v,a):null;
  }
  const nomme=(nom,m,id)=>{ const b=STOCK[nom].P[id]; return m.v2?b.v2:b.v; };
  function creer(canvas,opt={}){
    const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:!!opt.photo});
    r.outputEncoding=THREE.sRGBEncoding; r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap;
    const sc=new THREE.Scene(), cam=new THREE.PerspectiveCamera(23,1,10,4000); cam.up.set(0,0,1);
    sc.add(new THREE.HemisphereLight(0xffffff,0xc9b8a4,.8));
    const l=new THREE.DirectionalLight(0xffffff,.8); l.position.set(-260,-420,520); l.castShadow=true;
    Object.assign(l.shadow.camera,{left:-260,right:260,top:260,bottom:-260,near:50,far:1400}); l.shadow.mapSize.set(2048,2048); l.shadow.bias=-.0008; l.shadow.normalBias=.6; sc.add(l);
    const sol=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.ShadowMaterial({opacity:.16})); sol.receiveShadow=true; sc.add(sol);
    const M={}, mat=c=>M[c]||(M[c]=new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:.6}));
    let brins=[], monde=null, mobiles=[], angle=0, vise=0, data=null;
    const ajoute=(b,M0,f,forme,coul)=>{ const s=forme||b.s, g=data.G[s]||(data.G[s]=geo(data.shapes[s])), o=new THREE.Mesh(g,[mat(coul||b.c),mat('#5b3a1e')]); o.matrixAutoUpdate=false; o.castShadow=o.receiveShadow=true; monde.add(o); mobiles.push({o,M0,f,id:b.id}); };
    function monter(nom,m={}){
      data=STOCK[nom]; if(data.vars&&m.var!==undefined){ data.bodies=data.vars[m.var]; data.P=index(data.bodies); } brins=[]; if(monde)sc.remove(monde); monde=new THREE.Group(); sc.add(monde); mobiles=[]; const e=m.eclate||0;
      if(nom==='plateau'){ plateau({a:16,b:40,courroie:true,...m}); }
      else for(const b of data.bodies){
        if(m.cache&&new RegExp(m.cache).test(b.id)) continue; if(nom==='levage'&&/^corde/.test(b.id)) continue;
        const M0=T().fromArray(m.v2?b.m2:b.m); if(m.place?.[b.id]) M0.setPosition(...m.place[b.id]);
        if(e&&!/^(avant|platine|socle|patin)/.test(b.id)) M0.premultiply(T().makeTranslation(0,(b.m[13]-8)*e,0));
        ajoute(b,M0,loi(nom,b,m));
      }
      if(nom==='levage') cordes();
      pilote(nom,m); angle=vise=0; poser();
    }
    // Cordelettes du levage : brins droits étirés à la bonne longueur, et demi-tours autour des réas.
    function cordes(){
      const P=data.P, at=id=>P[id].m.slice(12,15), R=20, ma=mat('#c92a1e'), cyl=new THREE.CylinderGeometry(1.3,1.3,1,8), tore=new THREE.TorusGeometry(R,1.3,8,24,Math.PI), Y=new THREE.Vector3(0,1,0);
      const obj=(g,M0,f)=>{ const o=new THREE.Mesh(g,ma); o.matrixAutoUpdate=false; o.castShadow=true; monde.add(o); if(M0) mobiles.push({o,M0,f}); return o; };
      const pt=(x,y,z,k=0)=>({x,y,z,k}); // k : montée par mm de corde tirée
      const brin=(a,b)=>{ const o=obj(cyl); brins.push(d=>{ const A=new THREE.Vector3(a.x,a.y,a.z+a.k*d), B=new THREE.Vector3(b.x,b.y,b.z+b.k*d), v=B.clone().sub(A), L=v.length(); o.matrix.compose(A.add(B).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(Y,v.normalize()),new THREE.Vector3(1,L,1)); }); };
      const arc=(x,y,z,haut,k=0)=>obj(tore,T().makeTranslation(x,y,z).multiply(T().makeRotationX(haut?Math.PI/2:-Math.PI/2)),k?a=>T().makeTranslation(0,0,-k*a*100/360):null);
      const y=-8.5, [f1,,zh]=at('rea[0]'), an=i=>{const q=at(`anneau[${i}]`);return pt(q[0],q[1],q[2],-1)}, po=i=>at(`pochon[${i}]`);
      brin(pt(f1+R,y,po(0)[2],1),pt(f1+R,y,zh)); arc(f1,y,zh,1); brin(pt(f1-R,y,zh),an(0));
      const f2=at('rea[1]')[0], [m2,,z2]=at('rea[2]'); brin(pt(m2-R,y,zh+12),pt(m2-R,y,z2,.5)); arc(m2,y,z2,0,.5); brin(pt(m2+R,y,z2,.5),pt(f2-R,y,zh)); arc(f2,y,zh,1); brin(pt(f2+R,y,zh),an(1));
      const [p3,,zb]=at('rea[5]'), y2=y-10; brin(pt(p3-R+6,y,zh-26),pt(p3-R,y,zb,.25)); arc(p3,y,zb,0,.25); brin(pt(p3+R,y,zb,.25),pt(p3+R,y,zh)); arc(p3,y,zh,1); brin(pt(p3-R,y,zh),pt(p3-R,y2,zb,.25)); arc(p3,y2,zb,0,.25); brin(pt(p3+R,y2,zb,.25),pt(p3+R,y2,zh)); arc(p3,y2,zh,1); brin(pt(p3-R,y2,zh),an(2));
    }
    function plateau(m){ // la planche : on choisit la menante (a), la menée (b) et la courroie
      const P=data.P, e=m.eclate||0, x2=-95+1.25*(m.a+m.b), dx=x2+25, F={16:'roue16',24:'reserve24[0]',32:'reserve32[0]',40:'roue40',48:'reserve48'};
      const pose=(id,x=0,y=0,f,src,z)=>{ const b=P[id], M0=T().fromArray(b.m).premultiply(T().makeTranslation(x,y,0)); ajoute(b,M0,f,src?P[src].s:null,z?COUL[z]:null); };
      const t1=a=>autour([-95,0,110],DOS,a), t2=a=>autour([x2,0,110],DOS,-a*m.a/m.b+180/m.b), t3=a=>autour([x2+110,0,110],DOS,-a*m.a/m.b/2);
      const t2p=a=>autour([x2,0,110],DOS,-a*m.a/m.b);
      for(const b of data.bodies) if(/^(avant|platine|socle|patin)/.test(b.id)||(m.ratelier&&/^(ratelier|reserve|poteau|clip\[[6-9]\])/.test(b.id))) pose(b.id);
      pose('axe_1',0,-e*30); pose('clip[0]',0,e*30); pose('roue16',0,-e*70,t1,F[m.a],m.a);
      if(!m.nu){ pose('limiteur',0,-e*105,t1); pose('manivelle',0,-e*140,t1); pose('axe_poignee',0,-e*130,t1); pose('poignee',0,-e*175,t1); pose('clip[10]',0,-e*190,t1); pose('clip[1]',0,-e*215,e?null:t1); }
      pose('axe_2',dx,-e*30); pose('clip[2]',dx,e*30); pose('roue16',x2+95,-e*70,t2,F[m.b],m.b);
      if(!m.nu){ pose('clip[3]',dx,-e*170); const id=(i,y)=>{const b=P[i];ajoute(b,T().fromArray(b.m).premultiply(T().makeTranslation(dx,y,0)),t2p)}; id('poulie40',-e*105); id('accouplement',-e*140); }
      if(m.courroie){ pose('axe_3',dx,-e*30); pose('clip[4]',dx,e*30); pose('clip[5]',dx,-e*140); pose('courroie',dx,-e*105); pose('poulie80',dx,-e*105,t3); }
    }
    // angle positif = sens des aiguilles d'une montre, vu de face
    function poser(){ for(const m of mobiles){ m.o.matrix.copy(m.M0); if(m.f) m.o.matrix.premultiply(m.f(-angle)); } for(const b of brins) b(angle/3.6); }
    // Manivelle au doigt : on attrape toute pièce qui tourne d'un bloc avec elle (ou un anneau du levage) ; ailleurs, on fait pivoter la vue.
    let axe=null, prise=null, doigts=0; const viseur=new THREE.Raycaster(), V=(x,y,z)=>new THREE.Vector3(x,y,z);
    function pilote(nom,m){
      const f=nom==='plateau'?a=>autour([-95,0,110],DOS,a):nom==='levage'?null:loi(nom,data.P.manivelle,m);
      if(!f){ axe={anneau:true}; for(const k of mobiles) k.menant=/^anneau/.test(k.id||''); return; }
      const M=f(90), q=new THREE.Quaternion().setFromRotationMatrix(M), d=V(q.x,q.y,q.z).normalize(), t=V().setFromMatrixPosition(M);
      axe={d,p:t.clone().add(d.clone().cross(t)).multiplyScalar(.5)};
      const e=f(37).elements; for(const k of mobiles) k.menant=!!k.f&&k.f(37).elements.every((x,i)=>Math.abs(x-e[i])<.01);
    }
    const ecran=(x,y)=>{ const b=canvas.getBoundingClientRect(); return new THREE.Vector2((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2); };
    const rayon=(x,y)=>{ viseur.setFromCamera(ecran(x,y),cam); return viseur.ray; };
    const pixel=v=>{ const b=canvas.getBoundingClientRect(), q=v.clone().project(cam); return [(q.x+1)/2*b.width,(1-q.y)/2*b.height]; };
    function touche(x,y,large){
      if(!monde||!axe) return null; const menants=new Set(mobiles.filter(k=>k.menant).map(k=>k.o));
      for(const R of large?[0,9,18]:[0]) for(let i=0;i<(R?8:1);i++){ rayon(x+R*Math.cos(i*Math.PI/4),y+R*Math.sin(i*Math.PI/4)); const h=viseur.intersectObjects(monde.children,false)[0]; if(h&&menants.has(h.object)) return h.point; }
      return null;
    }
    const plan=(x,y)=>rayon(x,y).intersectPlane(prise.plan,V());
    const lim=()=>opt.limites?.()||[-Infinity,Infinity];
    function saisir(e){
      doigts++; if(prise){ e.stopImmediatePropagation(); return; } if(doigts>1||e.button) return;
      const P=touche(e.clientX,e.clientY,axe?.anneau||e.pointerType!=='mouse'); if(!P) return;
      e.stopImmediatePropagation(); e.preventDefault(); canvas.setPointerCapture(e.pointerId); canvas.style.cursor='grabbing';
      vise=angle; const vers=rayon(e.clientX,e.clientY).direction.clone();
      prise={id:e.pointerId,x:e.clientX,y:e.clientY,cible:angle,a0:angle,P};
      if(axe.anneau){ prise.plan=new THREE.Plane().setFromNormalAndCoplanarPoint(V(vers.x,vers.y,0).normalize(),P); prise.z=plan(e.clientX,e.clientY)?.z??P.z; }
      else if(Math.abs(vers.dot(axe.d))>.3){ prise.plan=new THREE.Plane().setFromNormalAndCoplanarPoint(axe.d,P); prise.r=plan(e.clientX,e.clientY)?.sub(axe.p)??P.clone().sub(axe.p); }
    }
    const plat=v=>v.clone().addScaledVector(axe.d,-v.dot(axe.d));
    function mener(e){
      if(!prise){ if(e.pointerType==='mouse'&&!doigts) survol(e); return; } e.stopImmediatePropagation(); if(e.pointerId!==prise.id) return;
      let d=0; // déplacement en degrés, dans le sens des aiguilles d'une montre vu de face
      if(axe.anneau){ const q=plan(e.clientX,e.clientY); if(q){ d=(prise.z-q.z)*3.6; prise.z=q.z; } }
      else if(prise.plan){ const q=plan(e.clientX,e.clientY)?.sub(axe.p); if(q){ const a=plat(prise.r), b=plat(q); if(b.length()>6){ if(a.length()>6) d=-Math.atan2(a.clone().cross(b).dot(axe.d),a.dot(b))/rad; prise.r=q; } } }
      else { // vue par la tranche : on suit la tangente
        const P=prise.P.clone().sub(axe.p).applyAxisAngle(axe.d,-(vise-prise.a0)*rad).add(axe.p), t=axe.d.clone().cross(P.clone().sub(axe.p)), A=pixel(P), B=pixel(P.clone().addScaledVector(t,.05)), sx=(B[0]-A[0])/.05, sy=(B[1]-A[1])/.05;
        d=-((e.clientX-prise.x)*sx+(e.clientY-prise.y)*sy)/Math.max(sx*sx+sy*sy,1600)/rad; }
      prise.x=e.clientX; prise.y=e.clientY; const [a,b]=lim(); prise.cible=Math.max(a*360-90,Math.min(b*360+90,prise.cible+d));
      angle=vise=Math.max(a*360,Math.min(b*360,prise.cible)); poser(); rendre(); opt.change?.();
    }
    function lacher(e){
      doigts=Math.max(0,doigts-1); if(!prise) return; e.stopImmediatePropagation(); if(e.pointerId!==prise.id) return; prise=null; canvas.style.cursor='';
      const n=Math.round(angle/90)*90; if(!axe.anneau&&n!==angle&&Math.abs(n-angle)<13){ vise=n; der=performance.now(); requestAnimationFrame(pas); opt.change?.(); }
    }
    let attend=false; const survol=e=>{ if(attend)return; attend=true; const {clientX:x,clientY:y}=e; requestAnimationFrame(()=>{ attend=false; if(!prise&&!doigts) canvas.style.cursor=touche(x,y,axe?.anneau)?'pointer':''; }); };
    if(!opt.photo){ canvas.addEventListener('pointerdown',saisir,true); canvas.addEventListener('pointermove',mener,true); for(const n of ['pointerup','pointercancel']) canvas.addEventListener(n,lacher,true); }
    const ctl=new THREE.OrbitControls(cam,canvas); ctl.enablePan=false; ctl.minDistance=250; ctl.maxDistance=2200; ctl.maxPolarAngle=Math.PI*.52;
    function voir(pos,cible,fov){ cam.position.set(...pos); ctl.target.set(...cible); if(fov){cam.fov=fov;cam.updateProjectionMatrix()} ctl.update(); rendre(); }
    function taille(){ const w=canvas.clientWidth,h=canvas.clientHeight; if(!w||!h)return; r.setPixelRatio(opt.photo?2:Math.min(devicePixelRatio,2)); r.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); rendre(); }
    let enCours=false; const rendre=()=>{ if(enCours)return; enCours=true; requestAnimationFrame(()=>{enCours=false; r.render(sc,cam);}); };
    ctl.addEventListener('change',rendre); if(!opt.photo) new ResizeObserver(taille).observe(canvas);
    let der=0; const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
    function pas(t){ const d=Math.min(50,t-der); der=t; const reste=vise-angle; if(!reste)return; const k=calme?Math.abs(reste):d*Math.max(.16,Math.abs(reste)/3000); angle+=Math.sign(reste)*Math.min(Math.abs(reste),k); poser(); rendre(); if(angle!==vise) requestAnimationFrame(pas); }
    function tourner(tours,max=Infinity,min=-max){ const arret=vise===angle, v=Math.max(min*360,Math.min(max*360,vise+tours*360)); if(v===vise)return; vise=v; if(arret){der=performance.now();requestAnimationFrame(pas)} }
    return {monter,voir,taille,tourner,rendu:()=>r.render(sc,cam),aller:a=>{angle=vise=a;poser();r.render(sc,cam)},projeter:(x,y,z)=>{const v=new THREE.Vector3(x,y,z).project(cam);return[(v.x+1)/2,(1-v.y)/2]},centre:()=>axe?.p?pixel(prise?.P?axe.p:(()=>{ const k=mobiles.find(q=>q.menant&&q.id==='poignee')||mobiles.find(q=>q.menant); const y=new THREE.Box3().setFromObject(k.o).min.y; return V(axe.p.x,y,axe.p.z); })()):null,ou:re=>{ const k=mobiles.find(q=>q.menant&&re.test(q.id)); if(!k)return null; const b=new THREE.Box3().setFromObject(k.o), c=b.getCenter(V()); c.y=b.min.y; return pixel(c); },get angle(){return vise}};
  }
  return {creer,charger,geo};
})();
