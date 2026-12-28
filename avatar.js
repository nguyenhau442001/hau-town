/* Nhân vật chibi: dựng hình, thay đồ, động tác.
   look: k kiểu áo (0 áo khoác, 1 polo, 2 sơ mi), tor/up/fo/col/pants màu, hair màu tóc,
   hs kiểu tóc ('' nam, 'bun', 'long', 'short'), gl có kính, hat ('la', 'cap', 'helmet'), hatc màu nón */
const D=Math.PI/180,V=(x,y,z)=>new THREE.Vector3(x,y,z);
let GQ=1,FACES=null; // GQ: độ mịn lưới, giảm khi dựng NPC
const BODY={id:'anime',R:.355,d:[.95,1.03,.95],taper:.2,puff:.02,leg:.68,tor0:.6,rw:[.215,.212],arm:[.08,.062,.25],lr:.108,skin:'#ffdcc2',hair:'#3f3a4a',
  k:1,tor:'#2b2d38',up:'#2b2d38',fo:0,col:'#2b2d38',pants:'#f4efe4',gl:0,hs:'',hat:''};
/* ---------- hình khối ---------- */
function grid(fn,nu,nv,wrap){ // lưới tham số, tự lật mặt cho đúng hướng ra ngoài
  nu=Math.max(8,Math.round(nu*GQ));nv=Math.max(6,Math.round(nv*GQ));const p=[],ix=[],uv=[],cu=wrap?nu:nu+1;
  for(let j=0;j<=nv;j++)for(let i=0;i<cu;i++){const q=fn(i/nu,j/nv);p.push(q.x,q.y,q.z);uv.push(i/nu,j/nv)}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*cu+i,b=j*cu+(i+1)%cu,c=a+cu,d=b+cu;ix.push(a,b,c,b,d,c)}
  return fin(p,ix,uv,!wrap);
}
function fin(p,ix,uv,open){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();
  const c=g.boundingBox.getCenter(V(0,0,0)),n=g.attributes.normal,P=g.attributes.position;
  if(open)c.set(0,c.y,0);
  let s=0;for(let i=0;i<P.count;i++)s+=n.getX(i)*(P.getX(i)-c.x)+n.getY(i)*(P.getY(i)-c.y)+n.getZ(i)*(P.getZ(i)-c.z);
  if(s<0){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}g.setIndex(ix);g.computeVertexNormals()}
  return g;
}
function merge(gs){const p=[],n=[],ix=[];let o=0;for(const g of gs){const P=g.attributes.position;p.push(...P.array);n.push(...g.attributes.normal.array);for(const i of g.index.array)ix.push(i+o);o+=P.count}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);return g}
function limb(r0,r1,len){return grid((u,v)=>{const a=u*2*Math.PI;let y,r;
  if(v<.25){const t=v/.25*Math.PI/2;r=r0*Math.sin(t);y=r0*Math.cos(t)}else if(v>.75){const t=(v-.75)/.25*Math.PI/2;r=r1*Math.cos(t);y=-len-r1*Math.sin(t)}
  else{const t=(v-.25)/.5;r=r0+(r1-r0)*t;y=-len*t}return V(Math.sin(a)*r,y,Math.cos(a)*r)},20,20,true)}
function blob(rx,ry,rz,floor=-9){return grid((u,v)=>{const a=u*2*Math.PI,b=v*Math.PI;return V(Math.sin(a)*Math.sin(b)*rx,Math.max(floor,Math.cos(b)*ry),Math.cos(a)*Math.sin(b)*rz)},28,18,true)}
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
function surf(st,az,el,k=1){ // mặt đầu: az, el theo độ
  const a=az*D,e=el*D,y=Math.sin(e);let x=Math.sin(a)*Math.cos(e),z=Math.cos(a)*Math.cos(e);
  if(y<0){const t=Math.pow(-y,1.4);x*=1-st.taper*t;z*=1-st.taper*.35*t}
  x*=1+st.puff*Math.exp(-(((y+.3)/.28)**2));
  return V(x*st.d[0],y*st.d[1],z*st.d[2]).multiplyScalar(st.R*k)}
function lock(st,pts,w){ // một lọn tóc bám theo mặt đầu
  const c=new THREE.CatmullRomCurve3(pts.map(p=>surf(st,p[0],p[1],1.03+(p[2]||0)))),W=w*st.R;
  return grid((u,v)=>{const p=c.getPoint(v),T=c.getTangent(v),N=p.clone().normalize();N.addScaledVector(T,-N.dot(T)).normalize();
    const B=T.clone().cross(N),q=Math.min(1,Math.sqrt(v/.14))*Math.pow(Math.max(0,1-Math.pow(v,2.1)),.8),a=u*2*Math.PI;
    return p.addScaledVector(B,Math.cos(a)*W*q).addScaledVector(N,Math.sin(a)*W*.42*q)},12,18,true)}
function hairGeo(st){ // rẽ ngôi bên trái ảnh, phần trên phồng và vuốt sang phải
  const at=(az,T)=>{for(let i=1;i<T.length;i++)if(az<=T[i][0]){const a=T[i-1],b=T[i];return a[1]+(b[1]-a[1])*sm(a[0],b[0],az)}return T.at(-1)[1]};
  const T=[[-180,-40],[-125,-34],[-104,4],[-84,6],[-79,-9],[-71,-7],[-62,22],[-46,42],[5,41],[34,30],[58,14],[71,-7],[79,-9],[84,6],[104,4],[125,-34],[180,-40]];
  const g=[grid((u,v)=>{const az=u*360-180,l=at(az,T);if(v>.95)return surf(st,az,l-1,.97);const el=90-(90-l)*(v/.95);return surf(st,az,el,1.03+(st.flat?.02:.17)*sm(48,74,el)+.035*Math.sin(v*3))},90,26,true)];
  if(st.hs)return merge(g);
  const L=(w,...p)=>g.push(lock(st,p,w));
  // mái vuốt từ ngôi sang phải
  L(.17,[-45,41,.0],[-24,53,.2],[12,49,.21],[40,28,.12],[57,4,.03]);
  L(.2,[-46,50,.02],[-24,68,.27],[24,64,.27],[58,38,.17],[76,8,.06]);
  L(.22,[-50,58,.04],[-26,78,.3],[44,72,.31],[74,42,.2],[92,8,.08]);
  L(.23,[-60,66,.06],[-60,86,.31],[84,76,.31],[96,42,.2],[108,2,.08]);
  L(.1,[-40,48,.06],[-10,62,.29],[30,58,.3],[62,30,.17]);
  // cánh tóc bên trái vuốt ra sau
  L(.13,[-45,43,.0],[-61,36,.09],[-74,22,.11],[-86,6,.04]);
  L(.17,[-46,54,.03],[-66,50,.15],[-86,30,.17],[-102,3,.06]);
  L(.2,[-54,64,.05],[-80,60,.2],[-106,36,.18],[-120,-4,.07]);
  L(.15,[58,34,.06],[78,24,.11],[96,2,.05]);
  for(let a=112;a<=250;a+=19)L(.21,[a,82,.19],[a,48,.17],[a+2,6,.1],[a+(a%2?5:-4),-37,.0]);
  return merge(g)}

/* ---------- mặt vẽ tay ---------- */
function face(st,mood){
  const c=document.createElement('canvas');c.width=1024;c.height=768;const x=c.getContext('2d'),X=a=>(a+62)/124*1024,Y=e=>(34-e)/84*768,k=8.6;
  const el=(a,e,rx,ry,f)=>{x.fillStyle=f;x.beginPath();x.ellipse(X(a),Y(e),rx*k,ry*k,0,0,7);x.fill()};
  const ln=(w,col,...p)=>{x.strokeStyle=col;x.lineWidth=w*k;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(X(p[0]),Y(p[1]));x.quadraticCurveTo(X(p[2]),Y(p[3]),X(p[4]),Y(p[5]));x.stroke()};
  const ink='#2a1d22',id=st.id,E=-7;
  for(const s of[-1,1]){
    const g=x.createRadialGradient(X(s*31),Y(-22),2,X(s*31),Y(-22),8*k),q=id=='clay'?'#e9806e':'#ff8d7d';g.addColorStop(0,q+(id=='clay'?'99':'70'));g.addColorStop(1,q+'00');x.fillStyle=g;x.fillRect(0,0,1024,768);
    const a=s*20;
    // chân mày: mảnh, thoải, hơi nhạt
    ln(2,'#4a3a3c',a-s*8,8.4,a+s*1,12.6,a+s*9.5,8.6);
    if(mood=='shut')ln(1.6,ink,a-7,E-1,a,E-4,a+7,E-1);
    else if(mood=='joy')ln(1.9,ink,a-7,E-3,a,E+7,a+7,E-3);
    else{ // mắt hẹp, mí trên phẳng
      const w=id=='clay'?6.2:7.6,h=id=='clay'?4.6:5.8;
      x.save();x.beginPath();x.moveTo(X(a-w),Y(E-.6));x.bezierCurveTo(X(a-w*.6),Y(E+h*1.02),X(a+w*.6),Y(E+h*1.02),X(a+w),Y(E+(s>0?.4:-.6)));x.bezierCurveTo(X(a+w*.6),Y(E-h*1.15),X(a-w*.6),Y(E-h*1.15),X(a-w),Y(E-.6));x.closePath();x.fillStyle='#fffaf6';x.fill();x.clip();
      const g=x.createLinearGradient(0,Y(E+5),0,Y(E-6));g.addColorStop(0,'#1f1110');g.addColorStop(1,id=='anime'?'#7a4526':'#3d241c');el(a,E+.2,id=='clay'?4.4:5,id=='clay'?5:5.9,g);el(a,E+.3,2.2,2.8,'#120a0a');x.restore();
      el(a-1.9,E+2.2,1.35,1.5,'#fff');if(id!='clay')el(a+1.9,E-2.4,.7,.8,'#ffffffcc');
      ln(1.55,ink,a-s*w,E-.4,a-s*.5,E+h*1.75,a+s*(w+.7),E+.2);
      ln(.6,'#b27a66',a-s*4,E+7,a,E+8,a+s*6,E+5.6)}
  }
  // miệng cười lộ răng
  const m=-26,w=mood=='joy'?10.5:10.2,d=mood=='joy'?13:9;
  x.save();x.beginPath();x.moveTo(X(-w),Y(m+1.2));x.quadraticCurveTo(X(0),Y(m-1.6),X(w),Y(m+1.2));x.quadraticCurveTo(X(0),Y(m-d*1.5),X(-w),Y(m+1.2));x.closePath();x.fillStyle='#8a3230';x.fill();x.clip();
  if(mood=='joy')el(0,m-7.2,5,3,'#ef8480');
  x.fillStyle='#fffdf8';x.beginPath();x.moveTo(X(-w),Y(m+3));x.lineTo(X(w),Y(m+3));x.lineTo(X(w*.8),Y(m-2.6));x.quadraticCurveTo(X(0),Y(m-5.2),X(-w*.8),Y(m-2.6));x.fill();x.restore();
  ln(.8,'#a8524a',-w,m+1.2,0,m-1.6,w,m+1.2);ln(1.15,'#d5746a',-w*.62,m-d*.52,0,m-d*.98,w*.62,m-d*.52);
  for(const s of[-1,1])ln(.7,'#c98a72',s*(w+1),m+2.6,s*(w+2),m+1.2,s*(w+1.2),m-.4);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function draw(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function stripe(rep){const c=document.createElement('canvas');c.width=64;c.height=8;const x=c.getContext('2d');x.fillStyle='#f8fafd';x.fillRect(0,0,64,8);x.fillStyle='#7f9dc6';x.fillRect(18,0,26,8);const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.repeat.x=rep;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const ramp=new THREE.DataTexture(new Uint8Array([165,165,165,255,222,222,222,255,255,255,255,255,255,255,255,255]),4,1);ramp.minFilter=ramp.magFilter=THREE.NearestFilter;ramp.needsUpdate=true;
const ol=new THREE.MeshBasicMaterial({color:'#33222e',side:THREE.BackSide});ol.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normalize(normal)*.0085;')};
const mat=(st,c)=>new THREE.MeshToonMaterial({color:c,gradientMap:ramp}),bakeM=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:ramp,side:2});
/* ---------- dựng nhân vật ---------- */
function build(look,n=0){
  const st={...BODY,...look},capped=st.hat=='cap'||st.hat=='helmet';if(capped&&!st.hs)st.hs='short';st.flat=capped;
  const root=new THREE.Group(),two=m=>{m.side=2;return m},M={skin:mat(st,st.skin),hair:mat(st,st.hair),shoe:mat(st,'#fbf8f1'),sole:mat(st,'#d9d3c6'),dark:mat(st,'#23242e'),metal:mat(st,'#6d7385'),coat:two(mat(st,'#e6d6bb')),btn:mat(st,'#d3d8e2'),mole:mat(st,'#5b3328')};
  const fab=(c,rep)=>{if(!c)return M.skin;const m=two(mat(st,c=='stripe'?'#ffffff':c));if(c=='stripe')m.map=stripe(rep);return m};
  const W=[st].map(o=>({tor:fab(o.tor,15),up:fab(o.up,6),fo:fab(o.fo,6),col:fab(o.col,1),pants:fab(o.pants,1)})),parts=[],only=[];
  const add=(par,g,m,x=0,y=0,z=0,o=1)=>{if(st.id=='clay')lump(g);const h=new THREE.Mesh(g,M[m]||W[0][m]);if(!M[m])parts.push([h,m]);h.position.set(x,y,z);h.castShadow=true;h.receiveShadow=st.id!='anime';h.userData.n=n;par.add(h);if(st.id=='anime'&&o)h.add(new THREE.Mesh(g,ol));return h};
  const G=(par,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);par.add(g);return g};
  const hip=G(root,0,st.leg,0),J={hip},[rb,rt]=st.rw,H=st.tor0;
  for(const s of[-1,1]){const l=J[s<0?'legL':'legR']=G(hip,s*rb*.5,.02,0);
    add(l,limb(st.lr,st.lr*1.02,st.leg-.17),'pants');
    add(l,blob(st.lr*1.02,.1,st.lr*1.65,-.04),'shoe',0,-st.leg+.07,.045);add(l,blob(st.lr*1.1,.032,st.lr*1.75),'sole',0,-st.leg+.028,.045,0)}
  // thân: vai rộng hơn eo một chút
  const prof=t=>rb*(1-.05*Math.sin(t*3.1))+(rt*1.06-rb)*sm(.2,.9,t);
  const ts=(a,v,k=1)=>{let r,y;if(v<.1){const q=v/.1*Math.PI/2;r=rb*Math.sin(q);y=-.05}else if(v>.8){const q=(v-.8)/.2*Math.PI/2;r=prof(1)*(.42+.58*Math.cos(q));y=H-.06+.085*Math.sin(q)}else{const t=(v-.1)/.7;r=prof(t);y=-.05+(H-.01)*t}return V(Math.sin(a)*r*k,y,Math.cos(a)*r*.78*k)};
  const tor=J.tor=G(hip,0,0,0),pa=(a0,a1,v0,v1,k,nu=30,nv=16)=>grid((u,v)=>ts(a0+(a1-a0)*u,v0+(v1-v0)*v,k),nu,nv,false);
  add(tor,grid((u,v)=>ts(u*2*Math.PI-Math.PI,v),60,30,false),'tor');
  only.push([add(tor,pa(-Math.PI,Math.PI,.02,.25,1.03,40,8),'pants'),[0,2]]);
  only.push([add(tor,pa(-Math.PI,Math.PI,.215,.26,1.05,40,4),'dark',0,0,0,0),[0,2]]);
  // cổ, chữ V, nốt ruồi
  add(tor,limb(rt*.46,rt*.5,.12),'skin',0,H+.1,0,0);
  add(tor,grid((u,v)=>ts((u-.5)*1.15*v,.79+.17*v,1.025),12,8,false),'skin',0,0,0,0).material=two(mat(st,st.skin));
  add(tor,blob(.0065,.0065,.004),'mole',rt*.17,H+.045,rt*.5,0);
  for(let i=0;i<3;i++)add(tor,blob(.011,.011,.006),'btn',0,H*(.68-.17*i)-.03,0,0).position.z=ts(0,.1+.7*((H*(.68-.17*i)+.02)/(H-.01)),1.01).z;
  // cổ áo: hai ve, nhọn dần ra trước
  const collar=(m,r0,out,drop,op,y)=>add(tor,grid((u,v)=>{const a=op+(2*Math.PI-2*op)*u,f=Math.pow(Math.abs(Math.cos(a/2)),3),w=.55+f*.75,r=r0+v*out*w;return V(Math.sin(a)*r,y-v*drop*w+.012*Math.sin(v*3.1),Math.cos(a)*r*.86)},44,8,false),m,0,0,0,0);
  collar('col',rt*.56,.075,.085,.34,H+.068);
  // áo khoác mở, dây kéo
  const jo=.44,jk=[add(tor,grid((u,v)=>{const e=Math.min(1,14*Math.min(v,1-v)+.55);return ts(jo+(2*Math.PI-2*jo)*u,.115+.83*v,1.1+.08*(1-v)*e)},56,24,false),'coat'),collar('coat',rt*.66,.135,.13,.42,H+.07)];
  for(const s of[-1,1]){const p=[];for(let i=0;i<=10;i++)p.push(ts(s*jo,.12+.076*i,1.115+.07*(1-i/10)));jk.push(add(tor,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),30,.0085,8),'dark',0,0,0,0))}
  const pk=[];for(let i=0;i<=6;i++)pk.push(ts(.62+.07*i,.56,1.15));jk.push(add(tor,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pk),12,.005,6),'dark',0,0,0,0));
  only.push(...jk.map(j=>[j,[0]]));
  // tay
  const [a0,a1,al]=st.arm,fl=al*.8;
  const slv=(p0,p1,len)=>grid((u,v)=>{const a=u*2*Math.PI-Math.PI;let y,r;if(v<.25){const t=v/.25*Math.PI/2;r=p0*Math.sin(t);y=p0*Math.cos(t)}else if(v>.8){const t=(v-.8)/.2*Math.PI/2;r=p1*Math.cos(t);y=-len-p1*.7*Math.sin(t)}else{const t=(v-.25)/.55;r=p0+(p1-p0)*t;y=-len*t}return V(Math.sin(a)*r,y,Math.cos(a)*r)},26,20,false);
  for(const s of[-1,1]){const k=s<0?'L':'R',sh=J['arm'+k]=G(tor,s*(rt*.98),H-.085,0);add(sh,slv(a0,a0*.94,al),'up');
    const e=J['elb'+k]=G(sh,0,-al,0);add(e,slv(a0*.86,a1*.98,fl),'fo');
    only.push([add(e,limb(a0*1.06,a0*1.06,.012),'up',0,.03,0),[1,2]]);
    only.push([add(e,blob(a1*1.16,.022,a1*1.16),'fo',0,-fl-.012,0,0),[0]]);
    add(e,blob(a1*.98,a1*1.12,a1*.8),'skin',0,-fl-a1*1.15,0);add(e,blob(a1*.32,a1*.6,a1*.32),'skin',-s*a1*.55,-fl-a1*1,a1*.6);
    if(st.gl&&s<0){const y=-fl-.002;const b=add(e,new THREE.TorusGeometry(a1*1.14,.014,8,28),'dark',0,y,0,0);b.rotation.x=Math.PI/2;b.scale.z=1.7;const f=add(e,new THREE.CylinderGeometry(.036,.036,.016,26),'dark',-a1*.55,y,a1*1.12,0);f.rotation.set(Math.PI/2,0,.45,'YXZ');f.rotation.y=-.45}}
  // đầu
  const hd=J.head=G(tor,0,H+.075,0),hc=G(hd,0,st.R*st.d[1]*.95,.015);
  add(hc,grid((u,v)=>surf(st,u*360,90-v*180),56,40,true),'skin').receiveShadow=false;
  for(const s of[-1,1]){const e=add(hc,blob(st.R*.075,st.R*.2,st.R*.13),'skin');e.position.copy(surf(st,s*88,-10,1.05));e.rotation.set(0,s*.5,-s*.2);
    const q=add(hc,blob(st.R*.03,st.R*.12,st.R*.07),'skin',0,0,0,0);q.material=mat(st,'#eaa184');q.position.copy(surf(st,s*85,-9,1.09));q.rotation.copy(e.rotation)}
  // mũi: sống mũi + đầu mũi rộng
  const nr=st.R*(st.id=='anime'?.85:1);
  {const g=merge([grid((u,v)=>{const a=u*2*Math.PI,t=v*Math.PI;return V(Math.sin(a)*Math.sin(t)*nr*.082,Math.cos(t)*nr*.058,Math.cos(a)*Math.sin(t)*nr*.075)},20,14,true),grid((u,v)=>{const a=u*2*Math.PI,t=v*Math.PI;return V(Math.sin(a)*Math.sin(t)*nr*.038,nr*.085+Math.cos(t)*nr*.12,-nr*.025+Math.cos(a)*Math.sin(t)*nr*.05)},16,12,true)]);const o=add(hc,g,'skin',0,0,0,0);o.castShadow=false;o.receiveShadow=false;o.position.copy(surf(st,0,-17,1.0))}
  J.tex=FACES??={open:face(st,'open'),shut:face(st,'shut'),joy:face(st,'joy')};
  J.face=new THREE.Mesh(grid((u,v)=>surf(st,-62+u*124,-50+v*84,1.004),48,36,false),new THREE.MeshBasicMaterial({map:J.tex.open,transparent:true,depthWrite:false,side:2}));hc.add(J.face);
  add(hc,hairGeo(st),'hair');
  // kính nửa gọng: viền trên đậm, dưới kim loại mảnh
  if(st.gl){
  const gl=J.glass=G(hc,0,0,0),la=st.R*.265,lb=st.R*.2,cv3=(p,r,c)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p,!!c),c?64:30,r,8,!!c);
  const pw=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e),rim=t=>{const y=pw(Math.sin(t),.62)*lb;return V(pw(Math.cos(t),.62)*la*(y<0?1+.13*y/lb:1),y,0)};
  for(const s of[-1,1]){const p=surf(st,s*20,-7.5,1.1),e=G(gl,p.x,p.y,p.z);e.rotation.y=s*.2;
    const all=[],top=[];for(let i=0;i<40;i++)all.push(rim(i/40*2*Math.PI));for(let i=0;i<=20;i++)top.push(rim(-.06+i/20*(Math.PI+.12)));
    add(e,cv3(all,st.R*.019,1),'metal',0,0,0,0);add(e,cv3(top,st.R*.034),'dark',0,0,.002,0);add(e,blob(st.R*.035,st.R*.035,st.R*.03),'dark',s*la*1.03,lb*.72,0,0);
    const lens=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(all.map(q=>new THREE.Vector2(q.x,q.y)))),new THREE.MeshBasicMaterial({color:'#dff0ff',transparent:true,opacity:.13,depthWrite:false}));e.add(lens);
    const o=V(s*la*1.05,lb*.72,-.004).applyEuler(e.rotation).add(p),z=surf(st,s*86,-2,1.07);
    add(gl,cv3([o,surf(st,s*62,-2,1.1),z],st.R*.02),'metal',0,0,0,0);
    if(s>0){const q=V(-la*.98,lb*.35,0).applyEuler(e.rotation).add(p);add(gl,cv3([q,V(0,q.y+.012,q.z+.012),V(-q.x,q.y,q.z)],st.R*.022),'metal',0,0,0,0)}}
  }
  // tóc nữ, nón
  const R0=st.R;
  if(st.hs=='bun'&&!capped)add(hc,blob(R0*.42,R0*.38,R0*.4),'hair',0,R0*1.12,-R0*.45);
  if(st.hs=='long')add(hc,blob(R0*.82,R0*1.15,R0*.42),'hair',0,-R0*.45,-R0*.72);
  if(st.hat){M.hat=two(mat(st,st.hatc||'#efdcab'));M.hat2=mat(st,'#23242e');
    if(st.hat=='la')add(hc,grid((u,v)=>{const a=u*2*Math.PI;return V(Math.sin(a)*v*R0*1.7,R0*(1.7-1.25*v),Math.cos(a)*v*R0*1.7)},36,8,true),'hat');
    else{add(hc,grid((u,v)=>{const a=u*2*Math.PI,b=v*Math.PI*.52;return V(Math.sin(a)*Math.sin(b)*R0*1.15,R0*.18+Math.cos(b)*R0*1.04,Math.cos(a)*Math.sin(b)*R0*1.17)},36,14,true),'hat');
      if(st.hat=='cap')add(hc,blob(R0*.72,R0*.07,R0*.62),'hat',0,R0*.27,R0*1.12).rotation.x=.22;else add(hc,new THREE.TorusGeometry(R0*1.15,R0*.05,8,36),'hat2',0,R0*.17,0).rotation.x=Math.PI/2}}
  only.forEach(([h,l])=>{if(!l.includes(st.k))h.parent.remove(h)});
  root.userData={st,J,P:{},blink:n*.7,act:'idle'};return root}

/* gộp mọi khối cùng một khớp thành 1 lưới màu + 1 lưới viền để giảm draw call */
function bake(root,joints,shadow){
  root.updateMatrixWorld(true);const set=new Set(joints);
  for(const j of joints){const inv=j.matrixWorld.clone().invert(),A={p:[],n:[],c:[],i:[]},B={p:[],n:[],i:[]},dead=[];
    const push=(T,g,m,col)=>{const q=g.clone().applyMatrix4(m),P=q.attributes.position,o=T.p.length/3;for(const x of P.array)T.p.push(x);for(const x of q.attributes.normal.array)T.n.push(x);if(col)for(let i=0;i<P.count;i++)T.c.push(col.r,col.g,col.b);for(const i of g.index.array)T.i.push(i+o)};
    const walk=o=>{for(const h of o.children){if(set.has(h))continue;if(!h.isMesh){walk(h);continue}const m=h.material;if(m==ol)continue;
      if(m.transparent&&!m.map){dead.push(h);continue}if(m.map)continue;
      const rel=inv.clone().multiply(h.matrixWorld);push(A,h.geometry,rel,m.color);if(h.children.some(q=>q.material==ol))push(B,h.geometry,rel);dead.push(h)}};
    walk(j);dead.forEach(h=>h.parent.remove(h));
    const mk=(T,m,s)=>{if(!T.p.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(T.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(T.n,3));if(T.c)g.setAttribute('color',new THREE.Float32BufferAttribute(T.c,3));g.setIndex(T.i);const h=new THREE.Mesh(g,m);h.castShadow=s;j.add(h)};
    mk(A,bakeM,shadow);mk(B,ol,false)}
  return root}
const limbs=J=>[J.hip,J.legL,J.legR,J.tor,J.armL,J.armR,J.elbL,J.elbR,J.head];
/* full: khớp cử động đủ (người chơi). walk: chỉ tay chân. Còn lại: tượng đứng yên, 1 lưới */
function avatar(look,mode,n=0){
  GQ=mode=='full'?.75:.5;const r=build(look,n),J=r.userData.J;GQ=1;
  if(mode=='full')bake(r,limbs(J),true);
  else if(mode=='walk')bake(r,[r,J.legL,J.legR,J.armL,J.armR],false);
  else{animate(r,n,1,look.act||'idle');bake(r,[r],false)}
  r.scale.setScalar(.8);return r}
function disposeAvatar(r){r.traverse(o=>{if(o.isMesh)o.geometry.dispose()})}

/* ---------- động tác ---------- */
function pose(a,t,n){const s=Math.sin,q=t+n*.6,p={y:0,sq:1+.012*s(q*2.2),arL:0,arR:0,azL:.2,azR:.2,exL:-.18,exR:-.18,ezR:0,ezL:0,eyL:0,eyR:0,ayR:0,lL:0,lR:0,hx:.015*s(q*2.2),hy:.12*s(q*.7),hz:.04*s(q*.9),tz:.015*s(q*1.1)};
  if(a=='fold'){p.arL=-.85;p.arR=-1.32;p.azL=.02;p.azR=-.02;p.exL=p.exR=0;p.ezL=1.5;p.ezR=-1.5;p.eyL=-.3;p.eyR=.34;p.hz=.05}
  if(a=='wave'){p.azR=1.75;p.ayR=-.75;p.exR=0;p.ezR=.85+.35*s(q*8);p.hz=-.1+.03*s(q*4);p.hy=.05;p.tz=-.05}
  if(a=='jump'){const u=(q*1.5)%1,h=u<.62?Math.sin(u/.62*Math.PI):0;p.y=.45*h;p.sq=u<.62?1+.05*h:1-.1*Math.sin((u-.62)/.38*Math.PI);p.azL=p.azR=1.3+1*h;p.exL=p.exR=0;p.lL=-.35*h;p.lR=.35*h;p.hx=-.1*h;p.hy=0}
  if(a=='walk'){const w=q*10;p.lL=.7*s(w);p.lR=-.7*s(w);p.arL=-.75*s(w);p.arR=.75*s(w);p.exL=p.exR=-.6;p.y=.04*Math.abs(Math.cos(w));p.tz=.04*s(w);p.hz=-.04*s(w);p.hy=0}
  if(a=='ride'){p.lL=p.lR=-1.05;p.arL=p.arR=-1.05;p.azL=p.azR=.12;p.exL=p.exR=-.25;p.hy=0;p.hx=-.03;p.y=.02*s(q*9)}
  if(a=='kick'){p.lR=-1.25;p.azL=1.1;p.azR=.9;p.tz=.08;p.hx=.2;p.hy=0}
  if(a=='fish'){p.arL=p.arR=-.8;p.azL=p.azR=.02;p.exL=p.exR=-.45;p.hx=.12;p.hy=0}
  if(a=='dance'){const w=q*7;p.y=.08*Math.abs(s(w));p.azL=1.2+.7*s(w);p.azR=1.2-.7*s(w);p.ezL=.5;p.ezR=.5;p.exL=p.exR=0;p.tz=.14*s(w);p.hz=-.16*s(w);p.lL=.25*s(w);p.lR=-.25*s(w)}
  return p}
function animate(c,t,k,act){const{J,P,st}=c.userData,n=pose(act,t,c.userData.blink);for(const i in n)P[i]=i in P?P[i]+(n[i]-P[i])*k:n[i];
  J.hip.position.y=st.leg+P.y;J.tor.scale.set(1/Math.sqrt(P.sq),P.sq,1/Math.sqrt(P.sq));J.tor.rotation.z=P.tz;
  J.armL.rotation.set(P.arL,0,-P.azL);J.armR.rotation.set(P.arR,P.ayR,P.azR);J.elbL.rotation.set(P.exL,P.eyL,P.ezL);J.elbR.rotation.set(P.exR,P.eyR,P.ezR);
  J.legL.rotation.x=P.lL;J.legR.rotation.x=P.lR;J.head.rotation.set(P.hx,P.hy,P.hz);
  const m=act=='jump'||act=='wave'||act=='dance'?'joy':(t+c.userData.blink)%3.6<.13?'shut':'open';if(J.face.material.map!==J.tex[m])J.face.material.map=J.tex[m]}
