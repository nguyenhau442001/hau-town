/* Thế giới: khu Tân Bình low-poly dựng trên mạng đường thật (map.js, © OpenStreetMap contributors, ODbL).
   Mỗi món đồ chạy hai lượt: lượt quy hoạch lấy va chạm cho cả bản đồ, lượt dựng lưới chỉ làm quanh người chơi.
   Nhà che nhân vật được khoét lỗ ngay trong shader (w.cutaway), camera không cần né. */
window.World=(()=>{
const PI=Math.PI,HP=PI/2,clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
const tc=new THREE.Color(),cc={},rgb=c=>cc[c]??=(tc.set(c),[tc.r,tc.g,tc.b]);
const C=c=>typeof c=='string'?rgb(c):c,shade=(c,k)=>C(c).map(v=>Math.min(1,v*k));

/* ---------- uniform chung ---------- */
const U={night:{value:0},wet:{value:0},pl:{value:new THREE.Vector3()},cut:{value:1},wall:{value:0}};
function patch(m,fleet,nocut){
  m.onBeforeCompile=s=>{s.uniforms.uNight=U.night;s.uniforms.uWet=U.wet;s.uniforms.uPl=U.pl;s.uniforms.uCut=U.cut;s.uniforms.uWall=U.wall;const tex=!!m.map;
    s.vertexShader=(tex?'':'attribute vec3 glow;')+(fleet?'attribute float msk;attribute vec3 iA;attribute vec3 iB;attribute vec3 iC;':'')+'varying vec3 vGl;varying vec3 vW;varying float vUp;\n'+s.vertexShader
      .replace('#include <color_vertex>','#include <color_vertex>\nvGl='+(tex?'vec3(0.)':'glow')+';'+(fleet?'if(msk>2.5)vColor.rgb*=iC;else if(msk>1.5)vColor.rgb*=iB;else if(msk>.5)vColor.rgb*=iA;':''))
      .replace('#include <project_vertex>','#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;vUp=normal.y;');
    s.fragmentShader='varying vec3 vGl;varying vec3 vW;varying float vUp;uniform float uNight,uWet,uCut,uWall;uniform vec3 uPl;\n'+s.fragmentShader
      .replace('#include <clipping_planes_fragment>',fleet||nocut?'':`
        if(uCut>.5&&vW.y>1.15){vec3 a=cameraPosition,ab=uPl-a;float L=dot(ab,ab),D=sqrt(L),t=dot(vW-a,ab)/L,q=1.;
          if(t<.95)q=smoothstep(mix(.8,1.5,max(t,0.)),mix(1.3,2.1,max(t,0.)),length(vW-a-ab*max(t,0.)));
          if(vW.y>2.)q=min(q,smoothstep(.5*D,.62*D,distance(vW,a)));
          if(dot(vW.xz-uPl.xz,normalize(a.xz-uPl.xz))>-.4)q=min(q,1.-uWall);
          if(q<.999&&q<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}`)
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.),vec3(.6,.64,.74),uWet*step(.9,vUp)*step(vW.y,.25));')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+='+(tex?'diffuseColor.rgb*uNight*.62':'vGl*uNight')+';')};
  m.customProgramCacheKey=()=>'w'+(fleet?1:0)+(nocut?1:0)+(m.map?1:0);return m}
const mkMat=(f,n)=>patch(new THREE.MeshLambertMaterial({vertexColors:true}),f,n);

/* ---------- thợ dựng khối ---------- */
const newOut=()=>({p:[],n:[],c:[],g:[],m:[]});
let M=new THREE.Matrix4(),fix=null,cast=true,msk=0,ground=newOut(),gl=null,slim=false,plan=false,cur=null;
const L=new THREE.Matrix4(),E=new THREE.Euler(),v3=()=>new THREE.Vector3(),pt=v3(),NO=[0,0,0];
function at(x,z,ry,fn,y=0){const o=M;M=M.clone().multiply(new THREE.Matrix4().makeRotationY(ry||0).setPosition(x,y,z));const r=fn();M=o;return r}
const VOID=newOut(),out=()=>fix||(plan?VOID:cast?cur.c:cur.d);
const loc=(x,y,z,r)=>{if(r)L.makeRotationFromEuler(E.set(r.rx||0,r.ry||0,r.rz||0,'YXZ'));else L.identity();L.setPosition(x,y,z);return L.premultiply(M)};
function tri(o,a,b,c,ca,cb,cd,g){
  const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z;let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z);if(l<1e-7)return;x/=l;y/=l;z/=l;
  o.p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);o.n.push(x,y,z,x,y,z,x,y,z);o.c.push(...ca,...cb,...cd);o.g.push(...g,...g,...g);o.m.push(msk,msk,msk)}
const quad=(o,a,b,c,d,lo,hi,g)=>{tri(o,a,b,c,lo,lo,hi,g);tri(o,a,c,d,lo,hi,hi,g)};
const BP=Array.from({length:8},v3);
/* hộp: y là đáy. r: {rx,ry,rz, gr: chân tối dần, glow, top: màu mặt trên, bot: có mặt dưới} */
function bx(w,h,d,c,x,y,z,r){if(plan)return;
  const m=loc(x,y,z,r),o=out(x,y,z);c=C(c);const lo=r?.gr?c.map(v=>v*r.gr):c,t=r?.top?C(r.top):c,g=r?.glow?C(r.glow):gl||NO;
  for(let i=0;i<8;i++)BP[i].set(i&1?w/2:-w/2,i&2?h:0,i&4?d/2:-d/2).applyMatrix4(m);const[a,b,e,f,a2,b2,e2,f2]=BP;
  const S=slim&&!r?.full;if(!(S&&h<=.08&&d>.2))quad(o,a2,b2,f2,e2,lo,c,g);if(!S)quad(o,b,a,e,f,lo,c,g);if(!S||d>.09&&h>.08){quad(o,b2,b,f,f2,lo,c,g);quad(o,a,a2,e2,e,lo,c,g)}if(!S||d>.12)quad(o,e2,f2,f,e,t,t,g);
  if(y>2.2||r?.bot)quad(o,a,b,b2,a2,lo,lo,g)}
/* khối tròn xoay: prof [[r,y]..] từ dưới lên, c2 xen kẽ múi */
function rev(prof,n,c,x,y,z,r){if(plan)return;
  const m=loc(x,y,z,r).clone(),o=out(x,y,z),g=r?.glow?C(r.glow):gl||NO,c1=C(c),c2=r?.c2?C(r.c2):c1,P=prof.map(([q,h])=>Array.from({length:n},(_,i)=>v3().set(Math.sin(i/n*2*PI)*q*(r?.sx||1),h,Math.cos(i/n*2*PI)*q*(r?.sz||1)).applyMatrix4(m)));
  for(let j=0;j<prof.length-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n,a=i%2?c1:c2;quad(o,P[j][i],P[j][k],P[j+1][k],P[j+1][i],a,a,g)}}
const cy=(r0,r1,h,c,x,y,z,n=8,r)=>rev([[r0,0],[r1,h],[0,h]],n,c,x,y,z,r);
const icos=[0,1].map(d=>{const g=new THREE.IcosahedronGeometry(1,d);return(g.index?g.toNonIndexed():g).attributes.position.array});
function ball(rx,ry,rz,c,x,y,z,d=0,r){if(plan)return;const m=loc(x,y,z,r).clone(),o=out(x,y,z),q=icos[d],g=r?.glow?C(r.glow):gl||NO,hi=C(c),lo=hi.map(v=>v*(r?.gr||.72));
  const s=[v3(),v3(),v3()];for(let i=0;i<q.length;i+=9){const k=[];for(let j=0;j<3;j++){s[j].set(q[i+j*3]*rx,q[i+j*3+1]*ry,q[i+j*3+2]*rz);const f=clamp(q[i+j*3+1]*.6+.6,0,1);k.push(hi.map((v,e)=>mix(lo[e],v,f)));s[j].applyMatrix4(m)}tri(o,s[0],s[1],s[2],...k,g)}}
function geo(G,c,x,y,z,r){if(plan)return;const m=loc(x,y,z,r).clone(),o=out(x,y,z),q=(G.index?G.toNonIndexed():G).attributes.position.array,g=r?.glow?C(r.glow):NO;c=C(c);for(let i=0;i<q.length;i+=9)tri(o,v3().fromArray(q,i).applyMatrix4(m),v3().fromArray(q,i+3).applyMatrix4(m),v3().fromArray(q,i+6).applyMatrix4(m),c,c,c,g)}
function rod(a,b,w,c){if(plan)return; // thanh nối hai điểm, 3 mặt
  const o=out((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),A=v3().fromArray(a),B=v3().fromArray(b),T=B.clone().sub(A).normalize(),X=v3().set(0,1,0);if(Math.abs(T.y)>.9)X.set(1,0,0);X.cross(T).normalize();const Y=T.clone().cross(X);c=C(c);
  const R=[A,B].map(p=>[0,1,2].map(i=>p.clone().addScaledVector(X,Math.sin(i*2.094)*w).addScaledVector(Y,Math.cos(i*2.094)*w).applyMatrix4(M)));
  for(let i=0;i<3;i++){const k=(i+1)%3;quad(o,R[0][k],R[0][i],R[1][i],R[1][k],c,c,NO)}}
const flat=(x0,z0,x1,z1,c,y=0,o,g=NO)=>{if(plan)return;o=o||out();c=C(c);const q=(x,z)=>v3().set(x,y,z).applyMatrix4(M);quad(o,q(x0,z1),q(x1,z1),q(x1,z0),q(x0,z0),c,c,g)};
const soft=f=>{const o=cast;cast=false;f();cast=o};
function bufs(o){const g=new THREE.BufferGeometry(),f=(k,a,s,T,n)=>{const q=new T(a.length);for(let i=0;i<a.length;i++)q[i]=n?Math.round(clamp(a[i],-1,1)*n):a[i];g.setAttribute(k,new THREE.BufferAttribute(q,s,!!n))};
  f('position',o.p,3,Float32Array);f('normal',o.n,3,Int8Array,127);f('color',o.c,3,Uint16Array,65535);f('glow',o.g,3,Uint8Array,255);return g}

/* ---------- bảng hiệu: một atlas ---------- */
const AT=2048,AH=2560;let atlas,cells,cellX,cellY,cellH,jobs;
function cell(key,w,h,fn){if(cells[key])return cells[key];if(cellX+w>AT){cellX=0;cellY+=cellH;cellH=0}if(cellY+h>AH){console.warn('atlas đầy',key);return Object.values(cells)[0]}
  const x=cellX,y=cellY;cellX+=w;cellH=Math.max(cellH,h);jobs.push([x,y,w,h,fn]);return cells[key]=[(x+1)/AT,1-(y+h-1)/AH,(x+w-1)/AT,1-(y+1)/AH]}
function paint(a,js){const q=a.image.getContext('2d');for(const[x,y,w,h,f]of js){q.save();q.beginPath();q.rect(x,y,w,h);q.clip();q.translate(x,y);f(q,w,h);q.restore()}a.needsUpdate=true}
const FT='"Baloo 2","Trebuchet MS",system-ui,sans-serif';
const txt=(q,s,x,y,sz,c,mw,wt=700)=>{q.font=wt+' '+sz+'px '+FT;q.fillStyle=c;q.textAlign='center';q.textBaseline='middle';q.fillText(s,x,y+sz*.05,mw)};
const hSign=(t,bg,fg,sub)=>cell('h'+t+bg,340,82,(q,w,h)=>{q.fillStyle=bg;q.fillRect(0,0,w,h);q.strokeStyle=fg;q.globalAlpha=.55;q.lineWidth=3;q.strokeRect(6,6,w-12,h-12);q.globalAlpha=1;txt(q,t,w/2,sub?h*.4:h*.52,sub?48:56,fg,w-34);if(sub)txt(q,sub,w/2,h*.79,18,fg,w-40,500)});
const vSign=(t,bg,fg)=>cell('v'+t+bg,100,216,(q,w,h)=>{q.fillStyle=bg;q.fillRect(0,0,w,h);q.strokeStyle=fg;q.lineWidth=4;q.strokeRect(6,6,w-12,h-12);const a=t.split(' '),n=a.length;a.forEach((s,i)=>txt(q,s,w/2,h*(i+.5)/n*.84+h*.08,Math.min(50,180/n),fg,w-22))});
function plate(uv,w,h,x,y,z,r){if(plan)return;const sg=cur.s; // y là tâm
  const m=loc(x,y,z,r),P=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([a,b])=>v3().set(a,b,0).applyMatrix4(m)),n=v3().set(0,0,1).transformDirection(m),T=[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]];
  for(const i of[0,1,2,0,2,3]){sg.p.push(P[i].x,P[i].y,P[i].z);sg.n.push(n.x,n.y,n.z);sg.u.push(...T[i])}}
const board=(uv,w,h,x,y,z,bg)=>{bx(w+.12,h+.12,.1,bg||'#f4f1e8',x,y-h/2-.06,z-.06);plate(uv,w,h,x,y,z+.012)};
/* ---------- dữ liệu khu phố ---------- */
const WALL=['#f7e3b5','#f3c9a8','#bfe0d2','#c5dcf0','#f6d3d0','#e6e0f2','#fdf4df','#d8e8b8','#f2b99a','#a9d3d6','#efe2cf','#f8d98a','#e9b9b4','#cfd8e6'];
const TRIM=['#ffffff','#fff6e2','#e8eef5'],ACC=['#c65b45','#2f7f86','#3f6db3','#d9973a','#5b8f57','#8f5d86'];
const SHOP=[['Cơm tấm','#d8362b','#fff3c4','Sườn, bì, chả'],['Phở bò','#a9271f','#ffe9a8','Tái, nạm, gầu'],['Bánh mì','#f3b229','#7a2417','Nóng giòn'],['Cà phê','#4d2f22','#ffe3b0','Sữa đá, bạc xỉu'],['Tiệm vải','#7b3f8f','#ffffff','Lụa, thun, kaki'],['Tạp hóa','#1f7a4d','#fff7c9','Gì cũng có'],['May đo','#22557f','#ffffff','Sửa quần áo'],['Hớt tóc','#2360a8','#ffffff','Nam, trẻ em'],['Nhà thuốc','#12876f','#ffffff','Mở tới khuya'],['Tiệm vàng','#c21f2f','#ffdf5e','Uy tín'],['Trà sữa','#e87a9a','#ffffff','Trân châu đường đen'],['Giặt ủi','#3aa0c9','#ffffff','Lấy liền'],['Điện nước','#e4702a','#ffffff','Sửa tận nhà'],['Bún bò','#c8442d','#ffe9a8','Đậm vị'],['Giày dép','#34406e','#ffd23f','Đủ size'],['Hoa tươi','#d65a86','#ffffff','Bó, giỏ, lẵng'],['Chè ba màu','#6d8f2e','#fff7c9','Mát lạnh'],['Photocopy','#eeeeee','#24407c','In ấn, đóng cuốn']];
const shopOf=n=>SHOP.find(s=>s[0]==n);
const GOODS=['#e8573f','#ffd23f','#3b86d8','#5fb35a','#ffffff','#f08a2c','#d8648f','#7ad0c8','#8a5fb0'],LEAF=['#5f9e4a','#6fb155','#4c8a45','#84bd5c'],LIT=['#ffd98a','#ffcf73','#ffe6b0','#cfe6ff','#ffc05e'];
const FAB=['#d8364f','#f2a23a','#3f74c4','#58a873','#a95fb5','#f4d35e','#e98ab0','#2f8f97','#f7f1e3','#7d3140'];
let KEEP=[],doors,litter,trees,roofs;
const block=(x0,z0,x1,z1,h=0)=>{if(!plan)return;const a=v3().set((x0+x1)/2,0,(z0+z1)/2).applyMatrix4(M),e=M.elements,s=Math.hypot(e[0],e[2]);addObb(obb(a.x,a.z,e[0]/s,e[2]/s,Math.abs(x1-x0)/2*s,Math.abs(z1-z0)/2*s,h))};
const bc=(x,z,w,d,h=0)=>block(x-w/2,z-d/2,x+w/2,z+d/2,h);
const freeAt=(x,z,r=.7)=>{const q=v3().set(x,0,z).applyMatrix4(M),X=q.x,Z=q.z;return!KEEP.some(k=>Math.hypot(k[0]-X,k[1]-Z)<(k[2]||1.5)+r)};

/* ---------- đồ vật nhỏ ---------- */
function pot(x,z,y=0,s=1,k=0){const c=pick(['#c4633f','#d98a5a','#5c7fa8','#e9e2d2','#8a4a35']);cy(.13*s,.19*s,.28*s,c,x,y,z,7);const l=pick(LEAF);k=k||rnd();
  if(k<.45)ball(.25*s,.28*s,.25*s,l,x,y+.46*s,z);else if(k<.75)for(let i=0;i<5;i++)rev([[.07*s,0],[0,.55*s]],3,l,x,y+.25*s,z,{rx:.55,ry:i*1.257});
  else{ball(.23*s,.22*s,.23*s,l,x,y+.42*s,z);for(let i=0;i<4;i++)ball(.075*s,.075*s,.075*s,pick(['#ff6f91','#ffd23f','#ff8f4a']),x+Math.sin(i*1.7)*.2*s,y+(.5+.05*i)*s,z+Math.cos(i*1.7)*.2*s)}}
const stool=(x,z,c)=>rev([[.17,0],[.13,.3],[0,.3]],6,c,x,0,z);
function table(x,z,c='#3a7fd0',n=3){bx(.7,.05,.7,'#d6dde6',x,.45,z);cy(.06,.05,.45,'#8d95a3',x,0,z,5);cy(.05,.06,.14,'#d6a24a',x+.12,.5,z+.05,6);cy(.05,.06,.14,'#f4f4f0',x-.15,.5,z-.1,6);for(let i=0;i<n;i++){const a=i*2*PI/n+.6;stool(x+Math.sin(a)*.62,z+Math.cos(a)*.62,c)}}
function umbrella(x,z,a,b,r=1.45,h=2.25){cy(.035,.035,h+.25,'#d8dbe0',x,0,z,5);rev([[r,h-.12],[r,h],[r*.62,h+.27],[0,h+.48]],10,a,x,0,z,{c2:b})}
const awn=(w,x,y,z,a,b,d=1.15)=>{const n=Math.max(4,Math.round(w/.42)),q=w/n;for(let i=0;i<n;i++){bx(q,.05,d,i%2?a:b,x-w/2+q*(i+.5),y,z+d/2-.05,{rx:.33});bx(q,.18,.03,i%2?a:b,x-w/2+q*(i+.5),y-.36,z+d-.1)}};
const tin=(w,x,y,z,c,d=1.2,t=.28)=>{bx(w,.05,d,c,x,y,z+d/2-.05,{rx:t});soft(()=>{for(let i=0;i<w/.3-1;i++)bx(.05,.03,d,shade(c,.86),x-w/2+.2+i*.3,y+.045,z+d/2-.05,{rx:t})})};
/* xe máy, mặt hướng +z. p: màu sơn; o.mask: tô theo từng xe trong đội */
function bike(p,o={}){
  const P=f=>{if(o.mask){msk=1;f('#ffffff');msk=0}else f(p)},w=z=>{rev([[.13,-.05],[.27,-.05],[.27,.05],[.13,.05]],8,'#23252e',0,.27,z,{rz:HP});cy(.13,.13,.07,'#b9c0ca',0,.27,z,6,{rz:-HP});cy(.13,.13,.07,'#b9c0ca',0,.27,z,6,{rz:HP})};
  w(.62);w(-.6);
  P(c=>{bx(.13,.14,.62,c,0,.33,.12);bx(.24,.2,.62,c,0,.4,-.45,{rx:.08});bx(.12,.05,.42,c,0,.53,.62);bx(.36,.42,.07,c,0,.36,.4,{rx:-.28});bx(.2,.17,.16,c,0,.8,.43)});
  bx(.24,.09,.74,'#2b2523',0,.57,-.32);bx(.08,.5,.08,'#8b929e',0,.3,.55,{rx:-.3});bx(.58,.045,.05,'#30343f',0,.93,.36);for(const s of[-1,1]){bx(.1,.06,.07,'#15171d',s*.29,.925,.36);bx(.02,.16,.02,'#8b929e',s*.2,.95,.36);bx(.12,.08,.02,'#c9d6e2',s*.22,1.08,.36)}
  bx(.1,.1,.5,'#9aa1ab',.17,.24,-.5,{rx:.1});bx(.14,.1,.04,'#fff6d8',0,.83,.52,{glow:'#fff0c0'});bx(.16,.08,.04,'#d8262a',0,.5,-.79,{glow:'#ff2a22'});bx(.17,.12,.02,'#f4f4f4',0,.33,-.82);
  if(o.box){bx(.56,.5,.5,o.boxc||'#ff8a1f',0,.68,-.66);bx(.58,.05,.52,'#ffffff',0,1.0,-.66)}}
/* xe của người chơi. Chỗ ngồi, tay lái, chỗ để chân cùng vị trí với xe thường để dáng ngồi khớp */
function ride3d(l){const p=l.paint||'#c8433a',k=l.kind;if(k=='camry'||k=='mec')return sedan(p,k=='mec');if(!k||k=='cu')return bike(p,{box:l.box,boxc:l.boxc});
  const dk='#23252e',mt='#b9c0ca',W=(z,r,t)=>{rev([[r*.5,-t],[r,-t],[r,t],[r*.5,t]],14,dk,0,r,z,{rz:HP});for(const s of[-1,1])cy(r*.52,r*.52,t+.02,mt,0,r,z,9,{rz:s*HP})},bar=(w=.58)=>{bx(w,.045,.05,'#30343f',0,.93,.36);for(const s of[-1,1]){bx(.1,.06,.07,'#15171d',s*w/2,.925,.36);bx(.02,.16,.02,'#8b929e',s*.2,.95,.36);bx(.12,.08,.02,'#c9d6e2',s*.22,1.08,.36)}},lamp=(w,h,y,z)=>bx(w,h,.05,'#fff6d8',0,y,z,{glow:'#fff0c0'}),tail=(w,y,z)=>bx(w,.08,.05,'#d8262a',0,y,z,{glow:'#ff2a22'}),plate=()=>bx(.18,.13,.02,'#f4f4f4',0,.33,-.86);
  if(k=='wave'){W(.64,.29,.045);W(-.6,.29,.045);bx(.12,.13,.66,p,0,.33,.1);bx(.23,.19,.66,p,0,.42,-.46,{rx:.16});bx(.05,.06,.6,'#ffffff',.13,.5,-.46,{rx:.16});bx(.05,.06,.6,'#ffffff',-.13,.5,-.46,{rx:.16});bx(.13,.05,.42,p,0,.57,.64);for(const s of[-1,1]){bx(.17,.5,.06,p,s*.13,.32,.42,{rx:-.3,ry:s*.35});bx(.03,.3,.07,'#ffffff',s*.16,.42,.44,{rx:-.3,ry:s*.35})}bx(.26,.2,.2,p,0,.78,.44);lamp(.18,.11,.82,.55);bx(.23,.09,.76,'#2b2523',0,.6,-.34);bx(.07,.5,.07,'#8b929e',0,.3,.56,{rx:-.3});rod([.2,.24,-.1],[.2,.32,-.82],.055,mt);rod([-.13,.62,-.62],[-.13,.68,-.86],.02,mt);rod([.13,.62,-.62],[.13,.68,-.86],.02,mt);bar();tail(.18,.52,-.84);plate()}
  else if(k=='vespa'){W(.6,.23,.055);W(-.56,.23,.055);for(const s of[-1,1])ball(.17,.24,.4,p,s*.13,.44,-.5,1);bx(.34,.34,.66,p,0,.34,-.42);bx(.4,.06,.5,p,0,.22,.12);bx(.3,.02,.44,dk,0,.285,.12);bx(.48,.62,.06,p,0,.26,.42,{rx:-.2});bx(.05,.5,.05,mt,0,.34,.47,{rx:-.2});ball(.13,.17,.24,p,0,.4,.6,1);bx(.24,.17,.18,p,0,.82,.4);cy(.095,.095,.06,'#fff6d8',0,.9,.49,10,{rx:HP,glow:'#fff0c0'});bx(.25,.1,.72,'#8a5a3a',0,.62,-.36);bar(.6);tail(.14,.52,-.88);plate()}
  else{const big=k=='sh',r=big?.33:.27;W(.68,r,.055);W(-.62,r,.06);bx(.36,.09,.44,p,0,.25,.1);bx(.28,.02,.4,dk,0,.345,.1);bx(big?.32:.3,.3,.78,p,0,.34,-.46,{rx:.1});for(const s of[-1,1])bx(.05,.1,.7,big?mt:'#e8433a',s*.16,.44,-.46,{rx:.14});bx(big?.46:.42,.62,.09,p,0,.27,.43,{rx:-.22});bx(big?.3:.34,.16,.1,p,0,.72,.5,{rx:-.3});bx(.14,.05,.42,dk,0,r*2+.02,.68);lamp(big?.26:.34,big?.13:.07,big?.74:.72,.57);if(!big)for(const s of[-1,1])bx(.05,.2,.04,'#fff6d8',s*.17,.52,.52,{rx:-.22,glow:'#fff0c0'});bx(.28,.12,.84,'#2b2523',0,.62,-.36);bx(.07,.4,.07,mt,.06,.3,.62,{rx:-.25});bx(.13,.13,.5,dk,.21,.26,-.6,{rx:.1});for(const s of[-1,1])rod([s*.12,.66,-.7],[s*.1,.74,-.92],.025,mt);if(big)bx(.4,.4,.02,'#cfe4ef',0,.98,.5,{rx:-.25});bar(.62);tail(big?.26:.2,.52,-.88);plate()}
  if(l.box){bx(.56,.5,.5,l.boxc||'#ff8a1f',0,.7,-.72);bx(.58,.05,.52,'#ffffff',0,1.02,-.72)}}
function sedan(p,lux){const L=lux?4.5:4.2,gl='#2f3d50',ch='#d5dbe3',w=1.74;bx(w,.46,L,p,0,.34,0);bx(w-.06,.14,L*.34,p,0,.78,L*.31,{rx:.06});bx(w-.06,.16,L*.2,p,0,.78,-L*.37);
  bx(w-.24,.44,L*.42,gl,0,.84,-.2);bx(w-.26,.44,.5,gl,0,.8,L*.17,{rx:-.72});bx(w-.26,.44,.46,gl,0,.8,-L*.31,{rx:.72});bx(w-.22,.09,L*.36,p,0,1.27,-.22);for(const s of[-1,1]){for(const z of[-.98,-.2,.56])bx(.05,.42,.09,p,s*(w/2-.13),.86,z);bx(.03,.05,L*.8,ch,s*w/2,.62,0);bx(.2,.13,.14,p,s*(w/2+.09),.86,.86);for(const z of[-.25,-1.05])bx(.03,.04,.2,ch,s*(w/2+.005),.7,z)}
  for(const x of[-.79,.79])for(const z of[-L*.3,L*.31]){rev([[0,-.12],[.35,-.12],[.35,.12],[0,.12]],16,'#1c1e26',x,.35,z,{rz:HP});for(const s of[-1,1])cy(.22,.22,.135,ch,x,.35,z,lux?10:7,{rz:s*HP})}
  const f=L/2,g=lux?'#eef1f5':'#3a4150';bx(lux?.8:1.1,lux?.32:.2,.05,g,0,lux?.48:.5,f);for(let i=0;i<(lux?4:3);i++)bx(lux?.7:1,.025,.06,lux?'#5a6373':ch,0,(lux?.53:.53)+i*.06,f+.01);bx(w-.1,.12,.08,lux?ch:p,0,.32,f+.02);
  for(const x of[-.66,.66]){bx(.36,.15,.06,'#fff6d8',x,.62,f,{glow:'#fff0c0'});bx(.4,.13,.06,'#d8262a',x,.64,-f,{glow:'#ff2a22'})}bx(.5,.14,.03,'#ffffff',0,.4,f+.06);bx(.5,.14,.03,'#ffffff',0,.46,-f-.01);bx(w-.1,.12,.08,'#2b2f3a',0,.3,-f)}
function rider(z=-.18,kid,alt){ // người lái đội nón bảo hiểm, đeo khẩu trang
  const s=kid?.8:1,cb=alt||'#ffffff',ch=alt?'#fff3dc':'#ffffff';msk=alt?0:2;bx(.4*s,.5*s,.26*s,cb,0,.68,z,{rx:.06});for(const e of[-1,1])bx(.11,.11,.46,cb,e*.24,.92*s+.02,z+.24,{rx:.2,ry:-e*.06});msk=0;
  for(const e of[-1,1]){bx(.15,.15,.42,'#39415c',e*.14,.6,z+.24);bx(.13,.4,.14,'#39415c',e*.15,.24,z+.42);bx(.13,.08,.24,'#efe9dc',e*.15,.2,z+.48);bx(.1,.09,.1,'#f0c09a',e*.27,.9*s+.02,z+.49)}
  ball(.23,.24,.23,'#f4c8a4',0,1.36*s+.02,z+.02,1,{gr:.95});bx(.3,.17,.12,pick(['#8fc7e8','#f6f3ec']),0,1.18*s+.02,z+.17);
  msk=alt?0:3;rev([[.285,-.05],[.285,.06],[.22,.2],[.1,.28],[0,.3]],10,ch,0,1.42*s+.02,z);msk=0;bx(.34,.03,.12,'#23262f',0,1.43*s+.02,z+.3)}
function car(){msk=1;bx(1.7,.55,3.9,'#ffffff',0,.3,0);bx(1.5,.1,1.95,'#ffffff',0,1.42,-.2);msk=0;bx(1.52,.58,2.3,'#4c6076',0,.85,-.2);
  for(const x of[-.76,.76])for(const z of[-1.15,.75])bx(.06,.6,.09,'#eef1f5',x,.85,z);
  for(const x of[-.78,.78])for(const z of[-1.2,1.2])rev([[0,-.11],[.33,-.11],[.33,.11],[0,.11]],10,'#23252e',x,.33,z,{rz:HP});
  for(const x of[-.6,.6]){bx(.36,.16,.05,'#fff6d8',x,.58,1.95,{glow:'#fff0c0'});bx(.34,.14,.05,'#d8262a',x,.62,-1.97,{glow:'#ff2a22'})}bx(1.72,.1,.1,'#8b929e',0,.32,1.93);bx(.5,.13,.03,'#ffffff',0,.42,1.99)}
const PAINT=['#c8433a','#2b2f3d','#3f74c4','#f4f1ea','#8d1f2a','#5aa08c','#d9a441','#6e7b8c','#e98ab0'];
const parked=(x,z,ry,o={})=>{if(!freeAt(x,z,.6))return;at(x,z,ry,()=>{bike(o.c||pick(PAINT),o);block(-.32,-.85,.32,.85)})};
function shirt(x,y,z,c,ry=0){bx(.5,.55,.04,c,x,y-.55,z,{ry,bot:1});bx(.86,.2,.04,c,x,y-.22,z,{ry})}
function line(x0,z0,x1,z1,h=2.1){ // dây phơi
  for(const[x,z]of[[x0,z0],[x1,z1]]){cy(.045,.045,h,'#8a7a66',x,0,z,5);bc(x,z,.2,.2)}rod([x0,h-.08,z0],[x1,h-.08,z1],.015,'#dcdcdc');
  const n=Math.floor(Math.hypot(x1-x0,z1-z0)/.85),r=-Math.atan2(z1-z0,x1-x0);for(let i=1;i<n;i++){const u=i/n,c=pick(FAB),x=mix(x0,x1,u),z=mix(z0,z1,u);if(rnd()<.62)shirt(x,h-.1,z,c,r);else bx(.55,.75,.03,c,x,h-.86,z,{ry:r,bot:1})}}
function jar(x,z,s=1){rev([[.2*s,0],[.42*s,.28*s],[.4*s,.55*s],[.25*s,.72*s],[.3*s,.78*s],[0,.76*s]],9,'#8d4f35',x,0,z);bc(x,z,.75*s,.75*s)}
function tree(x,z,s=1,sq){if(!freeAt(x,z,.1))return;if(plan)trees.push(inside(x,z));if(sq)flat(x-.55,z-.45,x+.55,z+.45,'#8a6a4c',.014);cy(.17*s,.11*s,2.6*s,'#8b6b52',x,0,z,6);const l=pick(LEAF);ball(1.15*s,.95*s,1.05*s,l,x,3.5*s,z,1);ball(.8*s,.7*s,.8*s,pick(LEAF),x+.75*s,3.1*s,z+.25*s,1);ball(.8*s,.65*s,.75*s,l,x-.75*s,3.2*s,z-.2*s,1);ball(.65*s,.6*s,.65*s,pick(LEAF),x+.1*s,4.25*s,z,1);bc(x,z,.4,.4)}
function palm(x,z,s=1){if(plan)trees.push(inside(x,z));cy(.16,.1,3.4*s,'#9b8468',x,0,z,6);for(let i=0;i<8;i++){const a=i*PI/4;bx(.34,.04,1.2*s,'#5fa04f',x+Math.sin(a)*.55*s,3.45*s,z+Math.cos(a)*.55*s,{ry:a,rx:-.15,bot:1});bx(.24,.04,.95*s,'#4f8f45',x+Math.sin(a)*1.45*s,3.28*s,z+Math.cos(a)*1.45*s,{ry:a,rx:.6,bot:1})}bc(x,z,.4,.4)}
function chick(x,z,a){at(x,z,a,()=>{ball(.13,.12,.17,'#fff6e0',0,.17,0);ball(.07,.08,.07,'#fff6e0',0,.32,.13);bx(.03,.05,.05,'#d8362b',0,.38,.13);bx(.03,.03,.05,'#f0a020',0,.3,.2);bx(.05,.1,.06,'#a8623a',0,.2,-.17)})}
const crate=(x,z,c,y=0,s=1)=>bx(.5*s,.3*s,.38*s,c||pick(['#c79a62','#3f74c4','#d8362b','#b98850']),x,y,z,{ry:rr(-.1,.1)});

/* ---------- nhà ống ---------- */
function win(x,y,z,w,h,fr,ry){const lit=rnd()<.62?pick(LIT):0;const kc=pick(['#6d92b4','#7ea4c2','#58809f']),s=Math.sin(ry||0)*.045,c=Math.cos(ry||0)*.045;at(x+s,z+c,ry||0,()=>{if(plan)return;const o=out(),q=(a,b)=>v3().set(a,b,.012).applyMatrix4(M);quad(o,q(-w/2,0),q(w/2,0),q(w/2,h),q(-w/2,h),C(kc),C(kc),lit?C(lit):NO)},y);soft(()=>{bx(w+.16,h+.16,.07,fr,x,y-.08,z,{ry});bx(.05,h,.02,fr,x+s*1.4,y,z+c*1.4,{ry});bx(w,.05,.02,fr,x+s*1.4,y+h*.55,z+c*1.4,{ry})})}
function rail(w,d,y,k,c){ // lan can: tường thấp hoặc thanh sắt
  if(k){bx(w,.62,.05,c,0,y,d-.04,{bot:1});for(const s of[-1,1])bx(.05,.62,d,c,s*(w/2-.03),y,d/2)}
  else soft(()=>{bx(w,.06,.06,c,0,y+.72,d-.04);bx(w,.04,.04,c,0,y+.14,d-.04);for(let i=0,n=Math.round(w/.27);i<=n;i++)bx(.035,.72,.035,c,-w/2+.03+i*(w-.06)/n,y,d-.04);for(const s of[-1,1]){bx(.05,.05,d,c,s*(w/2-.03),y+.72,d/2);bx(.035,.72,.035,c,s*(w/2-.03),y,d*.4)}})}
function goods(kind,w){ // hàng trong tiệm, sâu 1.4
  const W=w-.6;
  if(/vải|May/.test(kind)){for(let r=0;r<2;r++)for(let i=0;i<W/.24;i++)cy(.1,.1,.85,pick(FAB),-W/2+.12+i*.24,.15+r*1.0,-1.15,6);for(let i=0;i<3;i++)bx(.55,1.2,.05,pick(FAB),-W/2+.5+i*W/3.2,1.15,-.35,{bot:1})}
  else if(/Hoa/.test(kind)){for(let i=0;i<8;i++){const x=-W/2+.2+(i%4)*W/4,z=i<4?-1.1:-.5;cy(.14,.18,.35,'#7fb7c9',x,i<4?.5:.05,z,7);for(let j=0;j<4;j++)ball(.12,.12,.12,pick(['#ff6f91','#ffd23f','#ffffff','#ff8f4a','#d14a7a']),x+rr(-.14,.14),(i<4?.98:.53)+rr(0,.12),z+rr(-.1,.1))}}
  else if(/Cơm|Phở|Bún|Cà|Chè|Trà|Bánh/.test(kind)){bx(W*.55,.85,.5,'#c9d3dc',-W*.2,.02,-.75);bx(W*.5,.5,.42,'#bfe1ee',-W*.2,.87,-.77,{glow:'#ffcf80'});for(let i=0;i<4;i++)bx(.2,.16,.2,pick(['#c8573a','#f0b64a','#7aa84c']),-W*.2-.45+i*.3,.9,-.52);bx(.7,.45,.5,'#c98f5a',W*.32,.02,-.8);stool(W*.32,-.3,'#d8362b');bx(W*.8,.5,.04,'#fff3cf',0,1.9,-1.32,{glow:'#e8b860'})}
  else{for(let r=0;r<3;r++){bx(W,.05,.35,'#b98850',0,.5+r*.55,-1.2);for(let i=0;i<Math.floor(W/.26);i++)bx(.19,rr(.2,.4),.22,pick(GOODS),-W/2+.13+i*.26,.55+r*.55,-1.2)}bx(W*.45,.8,.42,'#d9c09a',W*.22,.02,-.55);bx(.3,.22,.25,'#4d5564',W*.22,.82,-.55)}}
/* mặt tiền ở z=0 nhìn về +z, thân kéo về -d */
function house(x,z,ry,w,d,fl,o={}){slim=o.back===0;at(x,z,ry,()=>{
  const wall=o.wall||pick(WALL),tr=pick(TRIM),ac=pick(ACC),g=2.95,F=2.55,H=g+(fl-1)*F,sh=o.shop;
  if(plan)roofs.push([M.clone(),w,d,wall]);block(-w/2,-d,w/2,0,H+.4);
  if(o.door!==0&&plan)doors.push(v3().set(0,0,1.05).applyMatrix4(M));
  // tầng trệt khoét vào 1.4
  bx(w,g,d-1.4,shade(wall,.96),0,0,-d/2-.7,{gr:.8});for(const s of[-1,1])bx(.2,g,1.4,wall,s*(w/2-.1),0,-.7,{gr:.8});bx(w,.42,1.4,tr,0,g-.42,-.7);flat(-w/2,-d,w/2,0,'#cdb9a0',.02);
  if(sh){bx(w-.4,2.4,.04,'#f1dfbd',0,.05,-1.38,{glow:'#c98a3e'});gl=rgb('#3a2510');soft(()=>o.fill?o.fill():goods(sh[0],w));gl=null;
    const a=o.aw||pick([[sh[1],'#ffffff'],['#e8573f','#fff3dc'],['#2f8f97','#ffffff'],['#3f74c4','#ffffff'],['#f0a93a','#fff6dc']]);if(!o.aw&&rnd()<.25)tin(w-.1,0,2.72,0,pick(['#8fa3b0','#5f8fa8','#b06a52']));else awn(w-.1,0,2.72,0,...a);
    const sw=w-.24,sH=Math.min(.95,sw/4.17);board(hSign(...sh),sw,sH,0,g+.22+sH/2,.17,sh[1])}
  else{ // nhà ở: cửa kéo hoặc cửa gỗ
    const c=pick(['#5d8aa8','#4f8f7b','#a86a4a','#8b98a6','#7d6a9a']);if(rnd()<.6){const n=Math.round((w-.5)/.2);bx(w-.4,2.4,.06,shade(c,.55),0,.05,-.55,{glow:rnd()<.5?'#5a3c18':0});soft(()=>{for(let i=0;i<n;i++)bx(.1,2.4,.05,c,-w/2+.3+i*(w-.5)/n+.05,.05,-.48)});bx(w-.4,.07,.08,shade(c,1.2),0,1.2,-.45)}
    else{bx(w-.4,2.45,.06,shade(wall,.85),0,.02,-.55);bx(1.05,2.1,.08,'#8a5538',-w*.2,.05,-.5);bx(.42,.8,.04,'#6e4029',-w*.2-.24,1.1,-.45);bx(.42,.8,.04,'#6e4029',-w*.2+.24,1.1,-.45);win(w*.24,1.05,-.5,.8,.95,tr)}
    bx(.24,.34,.05,'#2f6fb0',w/2-.1,1.75,.01);if(rnd()<.6)tin(w-.1,0,2.72,0,pick(['#8fa3b0','#7ba0ad','#b06a52','#6d9a80']),.95);bx(w-.3,.1,.5,'#d9cdb9',0,0,.15);if(rnd()<.8){pot(-w/2+.3,.35,0,1.1);if(rnd()<.6)pot(w/2-.3,.35,0,1)}}
  // các tầng trên
  if(fl>1)bx(w,H-g,d,wall,0,g,-d/2,{gr:.94});
  for(let i=1;i<fl;i++){const y=g+(i-1)*F,s1=i==1&&sh,bal=s1?0:rnd()<.72,rc=pick(['#ffffff','#3d4658','#6e8f9c','#c08a3e']);bx(w+.06,.13,.3,i%2?tr:shade(wall,.8),0,y-.06,-.12);
    const up=s1?1.22:.55,wh=s1?1.0:1.35;
    if(bal){bx(w-.08,.14,.85,tr,0,y-.02,.42,{bot:1});rail(w-.12,.85,y+.12,rnd()<.25,rc);const s=rnd()<.5?-1:1;win(s*w*.2,y+.14,.0,.95,1.85,shade(ac,1.1));win(-s*w*.25,y+.75,.0,.7,1,tr);
      if(rnd()<.6)soft(()=>{for(let k=0;k<3;k++)pot(-w/2+.35+k*.42,.6,y+.12,.75)});if(rnd()<.4){soft(()=>rod([-w/2+.1,y+1.9,.5],[w/2-.1,y+1.9,.5],.012,'#dddddd'));for(let k=0;k<3;k++)shirt(-w*.25+k*w*.27,y+1.88,.5,pick(FAB))}}
    else{win(-w*.23,y+up,0,.85,wh,tr);win(w*.23,y+up,0,.85,wh,tr);bx(w-.3,.07,.4,ac,0,y+up+wh+.14,.18,{rx:.2,bot:1})}
    if(rnd()<.45)soft(()=>{const q=(rnd()<.5?-1:1)*(w/2-.45),Y=y+(bal?1.75:s1?1.15:.2);bx(.62,.42,.26,'#e8ebee',q,Y,.14,{bot:1});soft(()=>bx(.34,.32,.02,'#8b949e',q-.08,Y+.05,.28))});
    if(o.back!==0){win(-w*.22,y+.75,-d,.7,.9,tr,PI);win(w*.24,y+.75,-d,.7,.9,tr,PI)}
    if(o.sides)for(const s of[-1,1])for(let k=0;k<(d>6?2:1);k++)win(s*w/2,y+.7,-d*(k+.8)/(d>6?2.4:1.8),.8,1,tr,s*HP)}
  if(o.back!==0){win(-w*.2,1,-d,.7,.9,tr,PI);bx(.85,1.95,.08,'#7d5a44',w*.22,0,-d-.02)}
  if(sh&&fl>2&&rnd()<.6){const X=(rnd()<.5?-1:1)*(w/2-.28);bx(.12,1.72,.72,sh[1],X,g+F*.5+.1,.5,{bot:1});const u=vSign(sh[0],sh[1],sh[2]);plate(u,.7,1.6,X+.075,g+F*.5+.96,.5,{ry:HP});plate(u,.7,1.6,X-.075,g+F*.5+.96,.5,{ry:-HP})}
  if(rnd()<.3){rod([w/2-.2,g+.6,0],[w/2-.2,g+1.5,.75],.022,'#d9c48a');plate(cells.flag,.7,.47,w/2-.18,g+1.18,.62,{ry:HP});plate(cells.flag,.7,.47,w/2-.22,g+1.18,.62,{ry:-HP})}
  // mái: tường chắn, bồn nước, mái tôn, cây
  const rf=pick(['#c9b8a2','#d6c8b4','#bfae9b','#c47a5c']);for(const s of[-1,1]){bx(.12,.5,d,tr,s*(w/2-.06),H,-d/2);bx(w,.5,.12,tr,0,H,s>0?-.06:-d+.06)}bx(w-.2,.04,d-.2,rf,0,H,-d/2);
  if(d>5&&rnd()<.6){bx(w*.75,1.9,d*.32,shade(wall,.92),0,H,-d*.72,{gr:.9});bx(w*.85,.07,d*.4,pick(['#8fa3b0','#b7614a','#7ba0ad']),0,H+1.92,-d*.72,{rx:.1})}
  const tx=rr(-.18,.18)*w,tz=-d*.28;for(const s of[-1,1])bx(.08,.5,.5,'#6c7480',tx+s*.42,H,tz);if(rnd()<.65)rev([[0,-.62],[.36,-.6],[.42,-.5],[.42,.5],[.36,.6],[0,.62]],10,'#d5dce3',tx,H+.88,tz,{rz:-HP});else cy(.45,.42,.95,'#3a78c2',tx,H+.45,tz,10);
  if(rnd()<.7)soft(()=>{for(let i=0;i<3;i++)pot(-w/2+.4+i*(w-.8)/2,-.45,H,.95)});if(rnd()<.35)for(const[a,b]of[[[0,0],[0,1.6]],[[-.4,1.5],[.4,1.5]],[[-.3,1.3],[.3,1.3]]])rod([w*.3+a[0],H+a[1],-d*.5],[w*.3+b[0],H+b[1],-d*.5],.02,'#98a0ab')
});slim=false}
/* nhà cấp bốn trong hẻm */
function low(x,z,ry,w,d,o={}){at(x,z,ry,()=>{const wall=o.wall||pick(WALL),tr=pick(TRIM),h=2.65,r=pick(['#a9563f','#8fa3b0','#5f8fa8','#b9684a','#7ba08a']);if(plan)roofs.push([M.clone(),w,d,r]);block(-w/2,-d,w/2,0,3.3);
  if(plan)doors.push(v3().set(0,0,1.15).applyMatrix4(M));bx(w,h,d,wall,0,0,-d/2,{gr:.74});bx(w+.02,.5,d+.02,shade(wall,.62),0,0,-d/2);
  bx(w+.2,.09,d*.62,r,0,h+.18,-d*.24,{rx:.2});bx(w+.2,.09,d*.5,shade(r,.88),0,h+.2,-d*.77,{rx:-.24});soft(()=>{for(let i=0;i<w/.36;i++)bx(.07,.04,d*.62,shade(r,.82),-w/2+.1+i*.36,h+.26,-d*.24,{rx:.2})});
  const dx=w<2.5?0:-w*.24;if(o.sh){bx(w-.7,2,.05,'#43352c',0,.1,.01,{glow:'#c98a3e'});for(let i=0;i<Math.floor((w-.9)/.3);i++)for(let k=0;k<3;k++)bx(.22,.3,.1,pick(GOODS),-w/2+.6+i*.3,.35+k*.55,.08);const sw=Math.min(w-.4,2.9);board(hSign(...o.sh),sw,sw/4.17,0,2.62,.72,o.sh[1]);tin(w-.1,0,2.2,0,'#7ba0ad',.9)}
  else{bx(1.05,2.05,.08,pick(['#5d8aa8','#4f8f7b','#8a5538','#c98f3a']),dx,.02,.02);bx(.84,.7,.03,shade(wall,.6),dx,1.2,.06,{glow:'#ffc56a'});if(w>2.5){win(w*.22,.95,0,.95,.95,tr);soft(()=>{for(let i=0;i<5;i++)bx(.03,.95,.03,'#4d5664',w*.22-.38+i*.19,.95,.1)})}tin(w<2.5?1.6:w*.5,dx,2.3,0,'#8fa3b0',.75);bx(1.2,.1,.45,'#cbbda8',dx,0,.2)}
  if(!o.bare){pot(w/2-.35,.32,0,1.15);if(w>3.6)pot(w/2-.85,.3,0,.95);if(rnd()<.6)pot(-w/2+.28,.3,0,1)}
  if(rnd()<.5&&w>2.5){bx(.34,.3,.2,'#c21f2f',w/2-.32,1.55,.1,{bot:1});bx(.2,.16,.02,'#ffd23f',w/2-.32,1.6,.21,{glow:'#ff9a3a'})}
})}
/* dãy nhà chạy từ a tới b. face: hướng mặt tiền (s là +z) */
let shopI=0;const nextShop=()=>SHOP[shopI++%SHOP.length];
function row(face,a,b,front,d,list=[],o={}){
  const ns=face=='s'||face=='n',ry={s:0,n:PI,e:HP,w:-HP}[face];let p=a,i=0;
  while(b-p>1){const q0=list[i],left=b-p,w=q0?.w||(left<4.9?left:left<7.6?left/2:rr(3.05,4.05)),c=p+w/2;
    const q={sides:p==a||b-p-w<1,...o,...q0};if(!('shop'in q))q.shop=rnd()<(o.pShop??.68)?nextShop():null;const fl=q.fl||Math.floor(rr(o.f0||2,(o.f1||4)+.99));
    house(ns?c:front,ns?front:c,ry,w-.04,d,fl,q);p+=w;i++}}

/* ---------- sạp chợ, xe đẩy ---------- */
function clothStall(x,z,a,b){at(x,z,0,()=>{bx(2.7,.75,1,'#a9784e',0,0,0,{gr:.8});for(let i=0;i<11;i++)cy(.11,.11,.9,pick(FAB),-1.2+i*.24,.86,-.4+(i%2)*.1,6,{rx:HP});for(let i=0;i<4;i++)bx(.5,.1+i%2*.08,.36,pick(FAB),-1+i*.62,.98,-.25);
  for(const s of[-1,1])for(const q of[-.6,.6])cy(.04,.04,2.35,'#7e8793',s*1.4,0,q,5);awn(3,0,2.45,-.75,a,b,1.5);for(let i=0;i<5;i++)bx(.46,1.15,.04,pick(FAB),-1.1+i*.55,.95,-.56,{bot:1});bc(0,0,3,1.3)})}
function fruitStall(x,z,a,b,sgn){at(x,z,0,()=>{const fr=['#f2762e','#e33d3d','#8cc63f','#ffd23f','#a34fa0','#f3a53a','#5aa845'];for(let r=0;r<2;r++)for(let i=0;i<4;i++){const X=-1.05+i*.7,Y=.62-r*.32,Z=-.2+r*.55,c=pick(fr);bx(.66,Y,.52,'#b98850',X,0,Z,{gr:.8,top:'#7a5636'});soft(()=>{for(let k=0;k<9;k++)ball(.105,.1,.105,c,X-.2+(k%3)*.2,Y+.06+(k==4?.09:0),Z-.16+Math.floor(k/3)*.16)})}
  umbrella(1.1,-.55,a,b,1.5,2.3);if(sgn){board(sgn,1.5,.36,-.55,1.55,-.55,'#fff3dc');for(const s of[-1,1])cy(.03,.03,1.4,'#8a7a66',-.55+s*.7,0,-.62,4)}bc(0,.05,2.85,1.35)})}
function tubStall(x,z,a,b){at(x,z,0,()=>{for(let i=0;i<4;i++){const X=-1.05+i*.7,Z=i%2*.25;cy(.3,.36,.28,pick(['#3f8fd0','#d8443a','#c9ced6']),X,0,Z,9);cy(.31,.31,.02,'#8fd0e8',X,.275,Z,9);for(let k=0;k<3;k++)ball(.07,.05,.17,'#9fb0bd',X+rr(-.12,.12),.31,Z+rr(-.1,.1),0,{ry:rr(0,3)})}bx(1.3,.5,.55,'#c9d3dc',.3,0,-.6);umbrella(-.9,-.55,a,b,1.5,2.25);bc(0,-.1,2.85,1.4)})}
function cart(x,z,ry,uv,c,a,b){at(x,z,ry,()=>{bx(1.7,.55,.75,c,0,.35,0,{gr:.85});bx(1.66,.05,.8,'#dfe6ec',0,.9,0);bx(1.0,.55,.55,'#bfe1ee',-.28,.95,-.02,{glow:'#ffcf80'});bx(1.08,.06,.62,c,-.28,1.5,-.02);for(let i=0;i<4;i++)bx(.18,.13,.2,pick(['#c8573a','#f0b64a','#7aa84c','#e8d6a0']),-.62+i*.23,.97,.18);cy(.18,.2,.24,'#b9c2cc',.6,.95,0,8);for(const s of[-1,1])rev([[0,-.04],[.28,-.04],[.28,.04],[0,.04]],10,'#2b2f3a',s*.6,.28,.4,{rx:HP});plate(uv,1.6,.4,0,.64,.386);umbrella(.75,-.35,a,b,1.35,2.3);bc(0,0,1.8,.95)})}

/* ---------- cột điện, dây ---------- */
const lamp=(x,y,z,r,c=[1,.78,.42])=>{if(plan)return;const p=v3().set(x,y,z).applyMatrix4(M);cur.h.push([p.x,p.y,p.z,r,c])};
function pole(x,z,ry,arm){at(x,z,ry,()=>{cy(.15,.11,6.6,'#a9a69d',0,0,0,7);bx(1.5,.09,.1,'#6f6a62',0,5.95,0);bx(1.2,.09,.1,'#6f6a62',0,5.4,0);for(let i=0;i<4;i++)cy(.05,.04,.14,'#7a3f30',-.6+i*.4,6.04,0,5);bx(.36,.5,.26,'#8f9aa3',0,2.6,.2,{bot:1});bx(.3,.36,.2,'#c9cdd0',0,1.75,.18,{bot:1});
  soft(()=>{for(let k=0;k<4;k++){const r=.24+k*.045,q=[];for(let i=0;i<=8;i++){const a=i/8*2*PI;q.push([Math.cos(a)*r+(k%2?.13:-.12),4.65+k*.11+Math.sin(a)*r,.16+k*.025])}for(let i=0;i<8;i++)rod(q[i],q[i+1],.017,k%2?'#23252e':'#3a3d48')}});bc(0,0,.34,.34)});
  if(arm){const ax=Math.sin(ry)*1.7,az=Math.cos(ry)*1.7;rod([x,5.0,z],[x+ax,5.35,z+az],.045,'#8d95a0');bx(.32,.12,.5,'#6f7884',x+ax,5.28,z+az,{ry});bx(.24,.05,.4,'#fff4d0',x+ax,5.23,z+az,{ry,bot:1,glow:'#ffe2a0'});lamp(x+ax,5.2,z+az,4.6)}}
function wires(a,b,n=8){soft(()=>{for(let k=0;k<n;k++){const o=(k%4-1.5)*.38,y=k<4?6.12:5.42-(k-4)*.13,s=rr(.25,.6)+(k>3?.2:0),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l*o,nz=dx/l*o;let q=null;for(let i=0;i<=8;i++){const u=i/8,p=[a[0]+dx*u+nx,y-s*4*u*(1-u),a[1]+dz*u+nz];if(q)rod(q,p,k>4?.019:.012,'#262a35');q=p}}})}

/* nhà lồng chợ */
function hall(){const cr='#f6dc9b',wh='#fff7e4',tl='#c4573b';block(-12,-12,12,0,7);
    bx(24,2.8,9,shade(cr,.93),0,0,-7.5,{gr:.8});for(const s of[-1,1])bx(.5,2.8,3,cr,s*11.75,0,-1.5,{gr:.8});
    const S=new THREE.Shape();S.moveTo(-12,0);S.lineTo(12,0);S.lineTo(12,2.8);S.lineTo(-12,2.8);S.lineTo(-12,0);const n=7,p=24/n;for(let i=0;i<n;i++){const c=-12+p*(i+.5),r=p/2-.32,h=new THREE.Path();h.moveTo(c-r,.001);h.lineTo(c-r,1.12);h.absarc(c,1.12,r,PI,0,true);h.lineTo(c+r,.001);h.lineTo(c-r,.001);S.holes.push(h)}
    geo(new THREE.ExtrudeGeometry(S,{depth:.45,bevelEnabled:false,curveSegments:7}),cr,0,0,-.45);
    for(let i=0;i<=n;i++){const X=clamp(-12+p*i,-11.6,11.6);bx(.86,.5,.2,'#b85a3d',X,0,.05);bx(.5,.12,.16,wh,X,1.08,.05)}
    // hàng trong vòm
    gl=rgb('#6b4218');cast=false;for(let i=0;i<n;i++){const X=-12+p*(i+.5);bx(p-.2,2.7,.06,pick(['#6e4a37','#5f4a52','#4f5a5a']),X,0,-2.92,{glow:'#8a5a22'});bx(p-.7,.8,.8,pick(['#c79a62','#8fb0a8','#c9836b']),X,0,-1.5);
      if(i%3==0)for(let k=0;k<10;k++)cy(.12,.12,1.2,pick(FAB),X-1.2+k*.27,.85,-1.7+k%2*.2,6);else if(i%3==1)for(let k=0;k<14;k++)ball(.14,.13,.14,pick(['#f2762e','#e33d3d','#8cc63f','#ffd23f']),X-1.1+(k%7)*.36,.9,-1.7+Math.floor(k/7)*.35);else for(let k=0;k<5;k++)shirt(X-1.1+k*.55,2.05,-1.6,pick(FAB));bx(.3,.12,.3,'#fff0c0',X,2.45,-1.4,{bot:1,glow:'#ffd98a'})}gl=null;cast=true;
    bx(24.6,.2,.8,wh,0,2.8,-.1,{bot:1});bx(24.2,1.6,.5,cr,0,3,-.35);bx(24.6,.2,.8,wh,0,4.6,-.2);
    bx(11.2,1.7,.16,'#b3241f',0,2.72,.24,{bot:1});plate(cells.market,10.9,1.55,0,3.57,.335);for(let i=0;i<14;i++)bx(.13,.13,.1,'#ffe7a0',-5.4+i*.83,4.46,.28,{glow:'#ffd06a'});
    for(const s of[-1,1])for(let i=0;i<4;i++){const X=s*(6.7+i*1.5);bx(1,.95,.08,wh,X,3.3,-.1);soft(()=>{bx(.8,.75,.04,'#4f7f86',X,3.4,-.04,{glow:'#ffcf80'});for(let k=0;k<3;k++)bx(.8,.05,.05,wh,X,3.55+k*.2,0)})}
    // mái ngói hai tầng
    const hip=(w,d,h,y,z,iw,c)=>{if(plan)return;const a=[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]],b=[[-iw/2,h,.01+d*.14],[iw/2,h,.01+d*.14],[iw/2,h,-d*.14],[-iw/2,h,-d*.14]],o=out(0,y,z),q=P=>v3().set(P[0],P[1]+y,P[2]+z).applyMatrix4(M),lo=shade(c,.86),hi=C(c);for(let i=0;i<4;i++)quad(o,q(a[i]),q(a[(i+1)%4]),q(b[(i+1)%4]),q(b[i]),lo,hi,NO);quad(o,...b.map(q),hi,hi,NO)};
    hip(25.4,12.6,1.5,4.78,-6,19,tl);bx(18.4,.9,3.6,wh,0,6.1,-6);for(let i=0;i<9;i++)bx(1.5,.5,3.66,'#4f7f86',-8+i*2,6.3,-6,{glow:'#c98a3e'});hip(20,5,1.3,7,-6,16.5,tl);
    soft(()=>{for(let i=0;i<24;i++)bx(.08,.05,4.2,shade(tl,.8),-11.5+i,5.45,-2,{rx:.34})});
    bx(4.6,3.6,2.4,cr,0,4.7,-1.4);bx(5,.25,2.8,wh,0,8.3,-1.4);plate(cells.clock,1.9,1.9,0,6.2,-.18);hip(5.4,3.2,1.6,8.55,-1.4,.6,tl)}
function hemSite(){M=new THREE.Matrix4().makeTranslation(HX,0,HZ);
  low(-50.2,19,0,3.6,4);low(-46.6,19,0,3.5,4,{sh:shopOf('Tạp hóa')});low(-43.75,19,0,2.1,4,{bare:1});low(-35.7,19,0,3.3,4);low(-31,19,0,5.9,4,{sh:shopOf('Giặt ủi')});
  low(-26,19,0,3.9,4);low(-22.1,19,0,3.8,4,{sh:shopOf('Hớt tóc')});low(-18.2,19,0,3.9,4);low(-14.2,19,0,4,4,{sh:shopOf('Bún bò')});low(-10.4,19,0,3.5,4);
  // lối vào hẻm
  for(const z of[19.4,25.7]){cy(.09,.09,3.1,'#7e8793',-7.9,0,z,6);bc(-7.9,z,.24,.24)}at(-7.9,22.55,HP,()=>{bx(6.3,.72,.1,'#21518f',0,2.95,0,{bot:1});plate(cells.hem,5.9,.65,0,3.31,.065);plate(cells.hem,5.9,.65,0,3.31,-.065,{ry:PI})});
  // phòng trọ mở mặt trước
  const X=-40,wl='#bfe0d2';bx(5.1,2.5,.14,wl,X,0,14.98,{gr:.86});for(const s of[-1,1]){bx(.14,2.5,4,wl,X+s*2.5,0,17,{gr:.86});bx(.2,.1,4.1,'#ffffff',X+s*2.5,2.5,17)}bx(5.2,.1,.2,'#ffffff',X,2.5,14.98);
  bx(1.15,1,.06,'#ffffff',X+.3,1.25,15.07);bx(.95,.8,.03,'#8fc6ea',X+.3,1.35,15.1,{glow:'#24407c'});bx(.05,.8,.04,'#ffffff',X+.3,1.35,15.12);
  bx(.9,.02,.55,'#c8433a',X,.02,18.6);bx(.12,.16,.12,'#fff0c0',X-.2,2.25,15.2,{glow:'#ffd98a'});lamp(X,2.1,17,3.4,[.8,.56,.28]);
  block(X-2.6,14.7,X+2.6,16.05,2.5);block(X-2.6,15,X-2.42,19);block(X+2.42,15,X+2.6,19);
  board(hSign('Phòng trọ','#ffffff','#c21f2f'),1.25,.3,X-3.45,1.95,19.12,'#c21f2f');
  // sân chung
  line(-46.5,29.2,-41.5,29.2);line(-26,29.6,-21,29.6);line(-38.5,34.6,-34,34.6);line(-24.5,36.5,-19.5,36.8);
  for(const[x,z,s]of[[-49.8,31,1],[-50.6,31.9,.85],[-49.6,32.2,.7],[-16,30.2,1],[-15,30.8,.8]])jar(x,z,s);
  for(const[x,z,s]of[[-47.5,36.5,1.05],[-28.5,37.8,1.1],[-17.6,34,1],[-39.5,39.6,.95]])tree(x,z,s);palm(-50.3,39,1);palm(-22.5,40.6,1.05);palm(-14.4,38.6,.95);
  table(-36.6,28.6,'#d8362b',4);table(-34.4,38,'#3f74c4',4);bc(-36.6,28.6,1.5,1.5);bc(-34.4,38,1.5,1.5);bx(1.6,.12,.45,'#c6bba9',-44.6,.38,33);for(const s of[-.6,.6])bx(.14,.38,.4,'#a9a091',-44.6+s,0,33);bc(-44.6,33,1.7,.55);
  // giếng, chồng lốp, gà
  cy(.8,.8,.75,'#b7aa98',-31,0,40.4,10);cy(.6,.6,.02,'#3f6f86',-31,.75,40.4,10);bc(-31,40.4,1.7,1.7);for(let i=0;i<3;i++)rev([[.2,0],[.36,0],[.36,.18],[.2,.18]],9,'#2b2f3a',-51,i*.18,27.6);bc(-51,27.6,.75,.75);
  for(const[x,z,a]of[[-43,31.6,1],[-42.2,32.2,3],[-43.6,37.4,5],[-26.4,33.6,2],[-25.6,33.2,4.2],[-31.8,34.8,.4]])chick(x,z,a);
  for(let i=0;i<4;i++)parked(-13.4,27.4+i*1.05,-HP);parked(-24.2,20.1,HP+.05);parked(-48.6,20.3,HP);parked(-12.2,20.3,-HP);
  for(const[x,z]of[[-51.2,20.2],[-9.4,25.5],[-51.3,25.2]]){pot(x,z,0,1.4);bc(x,z,.5,.5)}for(let x=-50;x<-14;x+=4.6)if(freeAt(x,26.6,.3)){pot(x,26.4,0,1.2);pot(x+.5,26.55,0,1);bc(x+.25,26.45,.95,.45)}
  // đồ đạc sát vách nhà trong hẻm
  for(const[x,c]of[[-47.8,'#d8362b'],[-23.6,'#3f74c4'],[-16.6,'#d8362b']]){stool(x,20,c);stool(x+.45,20.15,c);bc(x+.22,20.05,.8,.4)}
  line(-20.4,19.9,-17.4,19.9,1.7);crate(-45.1,19.7);crate(-45.05,19.7,0,.3,.9);bc(-45.1,19.7,.6,.45);crate(-12.7,19.65);bc(-12.7,19.65,.6,.45);
  bx(1.5,.1,.42,'#a9784e',-51,.4,22.6,{ry:HP});for(const e of[-.55,.55])bx(.4,.4,.1,'#8a5d3e',-51,0,22.6+e);bc(-51,22.6,.5,1.6);
  for(const x of[-37.05,-28.05])bx(.5,.35,.05,'#1f6fb0',x+(x<-30?.0:0),1.6,19.06);cy(.24,.28,.7,'#3f8a5a',-27.6,0,19.55,8);cy(.3,.2,.12,'#2f6f47',-27.6,.7,19.55,8);bc(-27.6,19.55,.55,.55);
  // tường rào cuối sân
  for(let x=-52;x<-12.6;x+=3.3){bx(3.3,1,.16,'#d8c8ae',x+1.6,0,42.2,{gr:.8});bx(.26,1.2,.26,'#c4b194',x,0,42.2)}block(-53,42.05,-12,42.5,1);
  row('e',15,43,-52.2,4.6,[],{f0:1,f1:2,pShop:.1,sides:0,back:0});row('e',26.4,43,-8.5,3.9,[],{f0:2,f1:3,pShop:.6});
  pole(-41.8,26.3,PI,0);pole(-27.2,26.3,PI,0);wires([-51.5,26.3],[-41.8,26.3],3);wires([-41.8,26.3],[-27.2,26.3],3);wires([-27.2,26.3],[-10,26.3],3);
  for(const x of[-41.8,-27.2]){rod([x,4.2,26.3],[x,4.5,25.1],.04,'#8d95a0');bx(.26,.1,.36,'#fff4d0',x,4.4,25.05,{bot:1,glow:'#ffe2a0'});lamp(x,4.35,25.05,4.6)}lamp(-15,3,24,4,[.8,.6,.32]);
  for(const s of[-1,1])rev([[.08,0],[.12,.25],[.32,.55]],8,'#9aa3ad',-27.2+s*.2,4.9,26.3,{rz:-s*1.3,rx:.2}); // loa phường
  lit2([[-49,23.6],[-46,21.4],[-43,24.8],[-38.6,25.2],[-31,24.6],[-27.8,21],[-23.4,24.8],[-19.6,21.2],[-17.4,25.2],[-12,24.2],[-6,23],[-46.8,31.6],[-40,31.4],[-34.4,33],[-28.4,34.4],[-22.6,33],[-19,31.6],[-37.2,37],[-43.6,39.6],[-26.4,39.8]]);dr2([[-34.6,30.2],[-22.8,31.4],[-41.4,37],[-16.2,36.4]])}
/* ---------- đồ trong phòng ---------- */
const FURN={nem(x){bx(1.9,.18,1,'#8a5d3e',x-1.42,0,15.6);bx(1.84,.2,.94,'#f4efe4',x-1.42,.18,15.6);bx(1.2,.06,.96,'#5a8fd0',x-1.1,.37,15.6);bx(.42,.12,.7,'#ffffff',x-2.05,.38,15.6)},
  banlam(x){bx(1.25,.06,.62,'#b98850',x+.42,.74,15.45);for(const s of[-1,1])bx(.06,.74,.55,'#8a5d3e',x+.42+s*.56,0,15.45);bx(.45,.3,.03,'#2b2f3d',x+.3,.83,15.35,{rx:-.15,glow:'#6fb4e8'});bx(.45,.02,.26,'#9aa3ad',x+.3,.8,15.55);bx(.2,.1,.26,'#d8364f',x+.85,.8,15.45);stool(x+.42,15.92,'#3f74c4')},
  tu(x){bx(.95,1.9,.6,'#c98f5a',x+1.9,0,15.42,{gr:.88});for(const s of[-1,1]){bx(.43,1.7,.03,'#e0ab74',x+1.9+s*.23,.1,15.73);bx(.03,.2,.04,'#5a3b28',x+1.9+s*.05,.9,15.76)}bx(.5,.26,.4,'#8b6fb0',x+1.9,1.9,15.4)},
  tv(x){bx(.5,.45,1.2,'#8a5d3e',x-2.12,0,17);bx(.07,.62,1.05,'#1f222c',x-2.2,.6,17);bx(.02,.52,.94,'#3f8fc4',x-2.155,.65,17,{glow:'#5fb8f0'})},
  den(x){cy(.16,.13,.05,'#30343f',x+2.05,0,16.6,9);cy(.025,.025,1.35,'#30343f',x+2.05,0,16.6,5);rev([[.27,1.3],[.15,1.65],[0,1.65]],9,'#ffd98a',x+2.05,0,16.6,{glow:'#ffcf70'})},
  quat(x){cy(.2,.18,.06,'#e8ebee',x+1.95,0,17.7,9);cy(.03,.03,.8,'#e8ebee',x+1.95,0,17.7,5);rev([[0,-.03],[.33,-.03],[.33,.03],[0,.03]],12,'#bfe1ee',x+1.9,1,17.7,{rz:HP});for(let i=0;i<3;i++)bx(.04,.28,.12,'#3f74c4',x+1.84,1,17.7,{rx:i*2.094});ball(.08,.08,.08,'#ffffff',x+1.83,1,17.7)},
  cay(x){cy(.2,.27,.4,'#e9e2d2',x+2.05,0,18.45,9);for(let i=0;i<7;i++)rev([[.1,0],[.13,.45],[0,1]],3,LEAF[i%4],x+2.05,.35,18.45,{rx:.42+i%2*.2,ry:i*.9})},
  poster(x){for(const[a,b,y,c,d]of[[-1.75,.62,1.25,'#f2553f','#ffd23f'],[-1.0,.5,1.4,'#2f8f97','#fff3dc']]){bx(b,b*1.35,.02,c,x+a,y,15.06);bx(b*.6,b*.6,.02,d,x+a,y+b*.45,15.075);bx(b*.7,.05,.02,'#ffffff',x+a,y+.12,15.075)}}};
/* ---------- mạng đường thật (map.js) ---------- */
const CLS='pstr',N0=window.MAP,nodes=[],edges=[],inPoly=(x,z,g)=>{let c=false;for(let i=0,j=g.length-1;i<g.length;j=i++){const a=g[i],b=g[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const segD=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,k=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-ax-dx*k,z-az-dz*k)};
const polyD=(x,z,g)=>{let m=1e9;for(let i=0,j=g.length-1;i<g.length;j=i++)m=Math.min(m,segD(x,z,g[i][0],g[i][1],g[j][0],g[j][1]));return m};
const pair=a=>{const r=[];for(let i=0;i<a.length;i+=2)r.push([a[i],a[i+1]]);return r};
const parks=N0.parks.map(p=>pair(p[1])),water=N0.water.map(w=>({n:w[0],g:pair(w[1])})),RING=N0.ring;
for(let i=0;i<N0.n.length;i+=2)nodes.push({x:N0.n[i],z:N0.n[i+1],e:[],trim:0});
N0.e.forEach(([n,k,hw,sw,ow,u,v,mid,ring],i)=>{const P=[[nodes[u].x,nodes[u].z],...pair(mid),[nodes[v].x,nodes[v].z]].filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.05),S=[0];for(let j=1;j<P.length;j++)S.push(S[j-1]+Math.hypot(P[j][0]-P[j-1][0],P[j][1]-P[j-1][1]));
  const e={i,n:N0.names[n],k:typeof k=='number'?CLS[k]:k,hw,sw,ow:ow==1,co:!!ow,u,v,P,S,len:S.at(-1),ring:!!ring,ext:true,t0:.5,t1:.5,zeb:[]};edges.push(e);nodes[u].e.push(e);nodes[v].e.push(e)});
const gateN=new Map(N0.gates.map(g=>[g[0],g]));
{const seen=new Set([0]),q=[0];while(q.length){const n=q.pop();for(const e of nodes[n].e){e.ext=false;const m=e.u==n?e.v:e.u;if(!seen.has(m)){seen.add(m);if(!gateN.has(m))q.push(m)}}}}
/* điểm trên đường ở quãng s: x, z, hướng tx, tz (phải = -tz, tx) */
const PO={x:0,z:0,tx:0,tz:0};function pos(e,s,o=PO){const S=e.S;let j=1;while(j<S.length-1&&S[j]<s)j++;const a=e.P[j-1],b=e.P[j],l=S[j]-S[j-1],k=(s-S[j-1])/l;o.tx=(b[0]-a[0])/l;o.tz=(b[1]-a[1])/l;o.x=a[0]+(b[0]-a[0])*k;o.z=a[1]+(b[1]-a[1])*k;return o}
const side=(e,s,f)=>{const p=pos(e,s,{});return{x:p.x-p.tz*f,z:p.z+p.tx*f,tx:p.tx,tz:p.tz,ry:f>0?Math.atan2(p.tz,-p.tx):Math.atan2(-p.tz,p.tx)}}; // ry nhìn ra lòng đường
/* băm đoạn đường theo ô 8 */
const SH=new Map(),sk=(x,z)=>Math.floor(x/8)*4096+Math.floor(z/8);
for(const e of edges)for(let j=1;j<e.P.length;j++){const a=e.P[j-1],b=e.P[j],m=e.hw+e.sw+4,l=e.S[j]-e.S[j-1],g={e,ax:a[0],az:a[1],tx:(b[0]-a[0])/l,tz:(b[1]-a[1])/l,l,s0:e.S[j-1]};
  for(let x=Math.floor((Math.min(a[0],b[0])-m)/8);x<=Math.floor((Math.max(a[0],b[0])+m)/8);x++)for(let z=Math.floor((Math.min(a[1],b[1])-m)/8);z<=Math.floor((Math.max(a[1],b[1])+m)/8);z++){const cx=x*8+4,cz=z*8+4;if(segD(cx,cz,a[0],a[1],b[0],b[1])>m+5.7)continue;const k=x*4096+z;(SH.get(k)||SH.set(k,[]).get(k)).push(g)}}
const gd=(g,x,z)=>{const dx=x-g.ax,dz=z-g.az,k=clamp(dx*g.tx+dz*g.tz,0,g.l);return Math.hypot(dx-g.tx*k,dz-g.tz*k)};
const corr=(x,z,ext=true,skip)=>{let m=99;for(const g of SH.get(sk(x,z))||[])if((ext||!g.e.ext)&&g.e!==skip)m=Math.min(m,gd(g,x,z)-g.e.hw-g.e.sw);return m};
const roadD=(x,z,skip)=>{let m=99;for(const g of SH.get(sk(x,z))||[])if(g.e!==skip)m=Math.min(m,gd(g,x,z)-g.e.hw);return m};
// phần đầu, cuối mỗi đoạn nằm trong lòng ngã tư
for(const e of edges)for(const end of[0,1]){const n=nodes[end?e.v:e.u];if(n.e.length<2)continue;const oth=new Set(n.e.filter(q=>q!==e));if(n.e.some(q=>q.ring))for(const q of edges)if(q.ring&&q!==e)oth.add(q);let s=.5;const mx=Math.min(16,e.len*.45);
  if(n.e.length>2||e.ring)for(;s<mx;s+=.4){let ok=true;for(const f of[-e.hw,0,e.hw]){const p=side(e,end?e.len-s:s,f);for(const g of SH.get(sk(p.x,p.z))||[])if(oth.has(g.e)&&gd(g,p.x,p.z)<g.e.hw+.25){ok=false;break}if(!ok)break}if(ok)break}
  e[end?'t1':'t0']=s;n.trim=Math.max(n.trim,s)}
/* đèn: mỗi hướng tới hợp lệ một vạch dừng; hai pha theo hướng đường lớn nhất */
const stops=[];N0.signals.forEach((ni,q)=>{const n=nodes[ni],ap=[];for(const e of n.e)for(const d of e.ow?[1]:[1,-1]){if((d>0?e.v:e.u)!=ni)continue;const t=d>0?e.t1:e.t0,back=Math.min(t+3.5,e.len*.72),s=d>0?e.len-back:back,p=pos(e,s,{});ap.push({e,d,s,tr:e.len-back,n:ni,off:q*7.3%28,tx:p.tx*d,tz:p.tz*d,rank:CLS.indexOf(e.k),px:p.x,pz:p.z})}
  ap.sort((a,b)=>a.rank-b.rank);for(const a of ap){a.g=Math.abs(a.tx*ap[0].tx+a.tz*ap[0].tz)>.7?0:1;const h=a.e.hw,c=a.e.ow?0:h/2;a.w=a.e.ow?h:h/2;a.x=a.px-a.tz*c;a.z=a.pz+a.tx*c;a.e['st'+a.d]=a;stops.push(a)}});
let clock=0;const light=(a,o={})=>{const t=(clock+a.off)%28;if(a.g){o.s=t<15?'r':t<25?'g':t<27?'y':'r';o.left=t<15?15-t:t<25?25-t:t<27?27-t:43-t}else{o.s=t<12?'g':t<14?'y':'r';o.left=t<12?12-t:t<14?14-t:28-t}return o};
/* vạch qua đường: đầu các đoạn đủ dài */
for(const e of edges)if(!e.ring&&!e.ext&&e.k!='r'&&e.len>16)for(const end of[0,1]){const n=nodes[end?e.v:e.u];if(n.e.length>2&&e.hw>3){const s=e[end?'t1':'t0']+1.7;if(s<e.len*.45)e.zeb.push(end?e.len-s:s)}}
/* đường ở gần nhất */
const FD={g:null,s:0,d:0,lat:0};function nearE(x,z,ext,hx,hz){let b=null,m=1e9;for(const g of SH.get(sk(x,z))||[]){if(g.e.ext&&!ext)continue;let d=gd(g,x,z),q=d<g.e.hw?d/g.e.hw-2:d-g.e.hw-g.e.sw;if(hx!==undefined&&d<g.e.hw+1){const c=hx*g.tx+hz*g.tz;q-=(g.e.ow?c:Math.abs(c))*1.5}if(q<m){m=q;b=g}}if(!b)return null;const dx=x-b.ax,dz=z-b.az;FD.g=b;FD.s=b.s0+clamp(dx*b.tx+dz*b.tz,0,b.l);FD.lat=-dx*b.tz+dz*b.tx;FD.d=gd(b,x,z);return FD}
const junc=(e,s)=>s<e.t0+.2&&nodes[e.u].e.length>2||s>e.len-e.t1-.2&&nodes[e.v].e.length>2;
/* tìm đường: Dijkstra, đi ngược chiều chỉ khi hết cách */
function route(x0,z0,x1,z1){
  const find=(x,z)=>{let b=null,m=1e9;for(const e of edges){if(e.ext)continue;for(let j=1;j<e.P.length;j++){const d=segD(x,z,e.P[j-1][0],e.P[j-1][1],e.P[j][0],e.P[j][1]);if(d<m){m=d;b=[e,j]}}}const[e,j]=b,a=e.P[j-1],l=e.S[j]-e.S[j-1],tx=(e.P[j][0]-a[0])/l,tz=(e.P[j][1]-a[1])/l;return{e,s:e.S[j-1]+clamp((x-a[0])*tx+(z-a[1])*tz,0,l)}};
  const A=find(x0,z0),B=find(x1,z1),D=new Array(nodes.length).fill(1e9),F=[],done=[],BAD=6,go=(n,d,f)=>{if(d<D[n]){D[n]=d;F[n]=f}};const legs=[];
  let direct=null;if(A.e===B.e&&(!A.e.ow||B.s>=A.s))direct=Math.abs(B.s-A.s);
  if(direct===null||direct>60){go(A.e.v,A.e.len-A.s,[A.e,1,-1]);go(A.e.u,A.s*(A.e.ow?BAD:1)+(A.e.ow?5000:0),[A.e,-1,-1]);
    for(;;){let n=-1,m=1e9;for(let i=0;i<D.length;i++)if(!done[i]&&D[i]<m){m=D[i];n=i}if(n<0)break;done[n]=1;for(const e of nodes[n].e){if(e.ext)continue;if(e.u==n)go(e.v,m+e.len+1,[e,1,n]);if(e.v==n&&(e.u!=n))go(e.u,m+(e.ow?e.len*BAD+5000:e.len+1),[e,-1,n])}}
    const eu=D[B.e.u]+B.s,ev=D[B.e.v]+(B.e.len-B.s)*(B.e.ow?BAD:1)+(B.e.ow?5000:0);if(direct===null||Math.min(eu,ev)<direct){direct=null;let n=eu<=ev?B.e.u:B.e.v;legs.push([B.e,eu<=ev?0:B.e.len,B.s]);for(let k=0;k<200&&n>=0;k++){const[e,d,p]=F[n];if(p<0){legs.push([e,A.s,d>0?e.len:0]);break}legs.push([e,d>0?0:e.len,d>0?e.len:0]);n=p}legs.reverse()}}
  if(direct!==null)legs.push([A.e,A.s,B.s]);
  const out=[];for(const[e,a,b]of legs){const d=b>=a?1:-1,l=Math.abs(b-a),f=(e.ow?0:e.hw*.5)*d,h=Math.min(l*.3,2.5),n=Math.max(1,Math.round(l/4));for(let i=0;i<=n;i++){const p=side(e,a+d*mix(h,l-h,i/n),f),q=out.at(-1);if(!q||Math.hypot(q[0]-p.x,q[1]-p.z)>1.2)out.push([+p.x.toFixed(2),+p.z.toFixed(2)])}}return out}
/* ---------- va chạm: hộp xoay trong lưới băm ---------- */
const obb=(x,z,ux,uz,a,b,h=0)=>({x,z,ux,uz,a,b,h});let OH=new Map();const ok4=(i,j)=>i*4096+j;
const addObb=o=>{const r=Math.abs(o.ux)*o.a+Math.abs(o.uz)*o.b,q=Math.abs(o.uz)*o.a+Math.abs(o.ux)*o.b;for(let i=Math.floor((o.x-r-1)/4);i<=Math.floor((o.x+r+1)/4);i++)for(let j=Math.floor((o.z-q-1)/4);j<=Math.floor((o.z+q+1)/4);j++){const k=ok4(i,j);(OH.get(k)||OH.set(k,[]).get(k)).push(o)}};
const boxes_=(x,z,w,h=0)=>addObb(obb(x,z,1,0,w/2,w/2,h));
const hitAt=(x,z,r,tall)=>{const l=OH.get(ok4(Math.floor(x/4),Math.floor(z/4)));if(l)for(const o of l){if(tall&&o.h<tall)continue;const dx=x-o.x,dz=z-o.z;if(Math.abs(dx*o.ux+dz*o.uz)<o.a+r&&Math.abs(dz*o.ux-dx*o.uz)<o.b+r)return o}return null};
const satHit=(p,q)=>{const dx=q.x-p.x,dz=q.z-p.z;for(const[x,z]of[[p.ux,p.uz],[-p.uz,p.ux],[q.ux,q.uz],[-q.uz,q.ux]]){const R=o=>Math.abs(o.ux*x+o.uz*z)*o.a+Math.abs(o.ux*z-o.uz*x)*o.b;if(Math.abs(dx*x+dz*z)>R(p)+R(q)-.03)return false}return true};
const hitObb=q=>{const r=Math.abs(q.ux)*q.a+Math.abs(q.uz)*q.b,s=Math.abs(q.uz)*q.a+Math.abs(q.ux)*q.b;for(let i=Math.floor((q.x-r)/4);i<=Math.floor((q.x+r)/4);i++)for(let j=Math.floor((q.z-s)/4);j<=Math.floor((q.z+s)/4);j++)for(const o of OH.get(ok4(i,j))||[])if(satHit(q,o))return true;return false};
const walk=(x,z,r)=>{if(corr(x,z,false)<=.15-r)return true;for(const q of zones)if(inPoly(x,z,q.g)&&polyD(x,z,q.g)>=r)return true;return false};
const blocked=(x,z,r=.4)=>!walk(x,z,r)||!!hitAt(x,z,r)||Math.hypot(x-RING[0],z-RING[1])<4.7+r||lakes.some(l=>{const dx=x-l.x,dz=z-l.z,d=Math.hypot(dx,dz);return d<22&&d<lakeR(l,Math.atan2(dx,dz))+.45+r});
/* ---------- món đồ: chạy hai lượt, lượt đầu chỉ lấy va chạm, lượt sau mới dựng lưới ---------- */
const CH=36,grid=new Map();let BB,itemN=0;
const seedOf=(x,z,n)=>(Math.abs(Math.floor(x*91.7)*7919+Math.floor(z*53.3)*104729+n*31)%2147483000)+7;
function item(x,z,fn){const it={s:seedOf(x,z,itemN++),fn},i=Math.floor(x/CH),j=Math.floor(z/CH),k=i*4096+j,g=grid.get(k)||grid.set(k,{x0:i*CH,z0:j*CH,L:[],mesh:null}).get(k);g.L.push(it);run(it,true)}
function run(it,pl){const o=M,s=seed,p=plan,c=cast;M=new THREE.Matrix4();seed=it.s;for(let i=0;i<3;i++)rnd();plan=pl;cast=true;gl=null;it.fn();M=o;seed=s;plan=p;cast=c}
const newCur=()=>({c:newOut(),d:newOut(),s:{p:[],n:[],u:[]},h:[]});
const street=t=>cell('st'+t,296,60,(q,w,h)=>{q.fillStyle='#1d56a5';q.fillRect(0,0,w,h);q.strokeStyle='#ffffff';q.lineWidth=3;q.strokeRect(4,4,w-8,h-8);txt(q,t,w/2,h*.53,35,'#ffffff',w-22)}),gcell=t=>cell('g'+t,500,81,(q,w,h)=>{q.fillStyle='#21518f';q.fillRect(0,0,w,h);txt(q,t,w/2,h*.36,42,'#ffffff',w-24);txt(q,'Sắp mở',w/2,h*.79,25,'#ffd23f',w-24)});

/* ---------- khu dựng tay: hẻm trọ, chợ, công viên ---------- */
const HX=-27.5,HZ=27,MK={x:-10,z:188.7,ry:1.79,k:.78},rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],loc2=(o,x,z)=>[o.x+Math.cos(o.ry)*x+Math.sin(o.ry)*z,o.z-Math.sin(o.ry)*x+Math.cos(o.ry)*z];
// vùng đi được ngoài lòng đường, vỉa hè
const zones=[{n:'Hẻm trọ',g:rect(-79.5,46,-28,53)},{n:'Hẻm trọ',g:rect(-79.5,50,-40,69)},{n:'Phòng trọ',g:rect(-69.95,43,-65.05,49)},{n:'Chợ Tân Bình',g:[[-10,-.2],[10,-.2],[10,17],[-10,17]].map(p=>loc2(MK,...p))},...parks.slice(0,2).map(g=>({n:'Công viên Hoàng Văn Thụ',g,park:true}))];
const scale=(g,k)=>{let x=0,z=0;for(const p of g){x+=p[0]/g.length;z+=p[1]/g.length}return{x,z,g:g.map(p=>[x+(p[0]-x)*k,z+(p[1]-z)*k])}};
const lakes=water.filter(w=>/Hồ/.test(w.n)).map(w=>scale(w.g,.78)).filter(l=>parks.slice(0,2).some(g=>inPoly(l.x,l.z,g))).sort((a,b)=>Math.hypot(a.x-291,a.z+234)-Math.hypot(b.x-291,b.z+234)),LK=lakes[0];
const lakeR=(l,a)=>{const dx=Math.sin(a),dz=Math.cos(a);let m=1;for(let i=0,j=l.g.length-1;i<l.g.length;j=i++){const p=l.g[j],q=l.g[i],ex=q[0]-p[0],ez=q[1]-p[1],D=dx*ez-dz*ex;if(Math.abs(D)<1e-6)continue;const t=((p[0]-l.x)*ez-(p[1]-l.z)*ex)/D,u=((p[0]-l.x)*dz-(p[1]-l.z)*dx)/D;if(t>0&&u>=0&&u<=1)m=Math.max(m,t)}return m};
const ringP=(l,off,n=48)=>Array.from({length:n},(_,i)=>{const a=i/n*2*PI,r=lakeR(l,a)+off;return[l.x+Math.sin(a)*r,l.z+Math.cos(a)*r]});
const COURT=[316,-234],CHESS=[[257.5,-236],[262,-231.5],[262.8,-238]],PLAY=[333.5,-226.5];
const inside=(x,z)=>{pt.set(x,0,z).applyMatrix4(M);return[pt.x,pt.z]},lit2=a=>{if(plan)for(const[x,z]of a)litter.push(inside(x,z))},dr2=a=>{if(plan)for(const[x,z]of a){const p=inside(x,z);doors.push({x:p[0],z:p[1]})}};
const tiles=(x0,z0,x1,z1,s,c,j=.05,y=0)=>{for(let x=x0;x<x1-.01;x+=s)for(let z=z0;z<z1-.01;z+=s)flat(x,z,Math.min(x1,x+s),Math.min(z1,z+s),shade(c[(Math.round((x-x0)/s)+Math.round((z-z0)/s))&1],1+rr(-j,j)),y)};
function hemGround(){at(HX,0,0,()=>at(0,HZ,0,()=>{
  tiles(-52,19,-4.6,26,.875,['#cbbfab','#c6b9a4'],.05,.004);tiles(-52,26,-12.5,42,1.6,['#c5b08d','#c1ab87'],.05,.004);flat(-52,22.35,-4.6,22.65,'#9a9184',.012);for(let x=-51;x<-5;x+=1.1)flat(x,22.4,x+.06,22.6,'#6f685e',.016);
  for(const[x,z,w,d]of[[-49,28,6,3.6],[-44,35,8,6],[-31,37,9,4],[-20,33,7,7],[-18,39.5,8,4],[-49,40,5,3]])rev([[1,.013],[0,.013]],11,'#93b566',x,0,z,{sx:w/2,sz:d/2});
  const w='#f7f2e4',p='#f3a6bd';[[0,0],[0,1],[-.5,2],[.5,2],[0,3],[-.5,4],[.5,4],[0,5]].forEach(([a,b],i)=>{const x=-25.6+b*.62,z=23.9+a*.62,k=i%2?p:w;flat(x-.29,z-.29,x+.29,z-.24,k,.016);flat(x-.29,z+.24,x+.29,z+.29,k,.016);flat(x-.29,z-.29,x-.24,z+.29,k,.016);flat(x+.24,z-.29,x+.29,z+.29,k,.016)});
  for(const[x,z,a]of[[-42.4,23.4,.9],[-20.6,21.7,.7],[-47.6,24.4,.6]])rev([[1,.014],[0,.014]],12,'#8fa9b8',x,0,z,{sx:a,sz:a*.6});
  const X=-40;for(let i=0;i<8;i++)for(let j=0;j<6;j++)flat(X-2.43+i*.6075,15.05+j*.66,X-2.43+(i+1)*.6075,15.05+(j+1)*.66,(i+j)%2?'#f3e6cf':'#d9a382',.018);flat(X-2.5,19.01,X+2.5,19.2,'#b0876a',.02)}))}
function marketGround(){at(MK.x,MK.z,MK.ry,()=>tiles(-10,-.2,10,11,1.45,['#dcb9a0','#d2a98d'],.06,-.002))}
const loop=(P,o,y,c)=>{const n=P.length;for(let i=0;i<n;i++){const k=(i+1)%n;quad(ground,v3().set(P[i][0],y,P[i][1]),v3().set(P[k][0],y,P[k][1]),v3().set(o[k][0],y,o[k][1]),v3().set(o[i][0],y,o[i][1]),C(c),C(c),NO)}};
const fanU=(g,y,c)=>{const S=new THREE.ShapeGeometry(new THREE.Shape(g.map(p=>new THREE.Vector2(p[0],-p[1]))));S.rotateX(-HP);const o=fix;fix=ground;geo(S,c,0,y,0);fix=o};
function strip(P,w,c,y){for(let i=1;i<P.length;i++){const[a,b]=[P[i-1],P[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l*w,nz=(b[0]-a[0])/l*w,q=(p,s)=>v3().set(p[0]+nx*s,y,p[1]+nz*s);quad(ground,q(a,-1),q(a,1),q(b,1),q(b,-1),C(c),C(c),NO);rev([[w,y],[0,y]],10,c,b[0],0,b[1])}}
let PG=[];// cổng công viên trên hàng rào
function parkGround(){parks.forEach((g,i)=>fanU(g,-.02,i<2?'#8fbe60':'#93bd68'));for(const w of water)if(!lakes.some(l=>inPoly(l.x,l.z,w.g)))fanU(w.g,-.018,'#5fa3b5');
  for(const l of lakes){const big=l===LK;if(big)loop(ringP(l,3),ringP(l,1.3),.012,'#c98a6a');loop(ringP(l,.45),ringP(l,-.1),.014,'#d8d2c4');fanU(ringP(l,0),.016,'#5fb0c9');fanU(ringP(l,0).map(p=>[l.x+(p[0]-l.x)*.7,l.z+(p[1]-l.z)*.7]),.02,'#6fc0d6')}
  const near=(q)=>{let b,m=1e9;for(const p of ringP(LK,2.2)){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<m){m=d;b=p}}return b},c='#e3cfae';for(const p of PG)strip([[p.x,p.z],near([p.x,p.z])],1.3,c,.008);strip([near(COURT),COURT,[325,-231],PLAY],1.1,c,.008);strip([near([258,-235]),[260,-234.5]],1.1,c,.008);
  at(...COURT,0,()=>{tiles(-5,-3.4,5,3.4,1,['#4f9d8c','#4a9685'],.03,.016);for(const[a,b,e,d]of[[-4.5,-3,4.5,-2.88],[-4.5,2.88,4.5,3],[-4.5,-3,-4.38,3],[4.38,-3,4.5,3],[-.06,-3,.06,3]])flat(a,b,e,d,'#ffffff',.022)});rev([[4.4,.014],[0,.014]],22,'#f0d59a',PLAY[0],0,PLAY[1]);
  // đảo giữa vòng xoay
  rev([[4.7,0],[4.7,.2],[4.4,.22],[0,.3]],28,'#efe6d2',RING[0],0,RING[1]);rev([[4.2,.24],[0,.45]],26,'#8fbe60',RING[0],0,RING[1])}
/* mặt tiền chợ dựng ở gốc, nhìn về +z */
function marketSite(){at(MK.x,MK.z,MK.ry,()=>{at(0,0,0,()=>{M=M.clone().scale(v3().set(.78,.78,.78));hall()});
  clothStall(-7.6,3.1,'#d8364f','#fff3dc');clothStall(-3.9,3.1,'#3f74c4','#ffffff');fruitStall(4,3.1,'#f2a23a','#fff3dc',hSign('Trái cây','#2f8a46','#fff7c9'));tubStall(7.8,3.1,'#3f8fd0','#ffffff');clothStall(-7.8,7.4,'#2f8f97','#fff3dc');fruitStall(7.6,7.4,'#58a873','#fff3dc',hSign('Rau sạch','#4c8a45','#ffffff'));
  cart(4,7.4,0,hSign(...SHOP[2]),'#f3b229','#e8573f','#ffd23f');table(-3.9,8.6,'#d8362b');bc(-3.9,8.6,1.4,1.4);
  soft(()=>{for(const z of[1.8,5.2,9.6]){let q=null;for(let i=0;i<=14;i++){const u=i/14,p=[-9.6+19.2*u,4.1-3*u*(1-u)+(i%7==0?.35:0),z];if(q)rod(q,p,.014,'#2b2f3a');if(i&&i<14)ball(.09,.11,.09,'#fff3cf',p[0],p[1]-.1,z,0,{glow:'#ffd98a'});q=p}}});lamp(0,3,5,8,[.75,.5,.24]);lamp(6.5,3,5.5,5,[.7,.46,.22]);lamp(-6.5,3,5.5,5.5,[.7,.46,.22]);
  for(const x of[-9.6,9.6]){cy(.08,.08,4.2,'#8a7a66',x,0,5.2,5);bc(x,5.2,.2,.2)}
  lit2([[-1.5,1.6],[1.4,2.4],[-5.6,5.2],[5.8,5.1],[-1,9.6],[1.9,10],[9,9.6]]);dr2([[-5.8,5.3],[2,1.5],[5.9,5.4],[-.8,7],[1,11]])})}
function parkSite(){const[px,pz]=[LK.x,LK.z];
  cy(1.1,1.2,.35,'#d8d2c4',px,0,pz,14);cy(.25,.2,1,'#e9e2d2',px,.35,pz,8);soft(()=>{for(let i=0;i<10;i++){const a=i*PI/5;for(let k=0;k<3;k++)ball(.07,.12,.07,'#e4f6ff',px+Math.sin(a)*(.25+k*.3),1.5+[.35,.4,.05][k],pz+Math.cos(a)*(.25+k*.3),0,{glow:'#5f8fb0'})}for(const[x,z,r]of[[-5,2,.6],[-4,1.4,.45],[5,3,.6],[4,-3.4,.5]]){rev([[r,.03],[0,.05]],9,'#4f9a4c',px+x,0,pz+z);if(r>.5)ball(.17,.15,.17,'#ff9ab8',px+x,.15,pz+z)}});
  for(const[x,z,a,c]of[[-4,-1,.6,'#ffffff'],[4,.6,-1,'#ffd9e6']])at(px+x,pz+z,a,()=>{ball(.75,.42,1.05,c,0,.25,0,1);rod([0,.4,.8],[0,1.15,1.1],.1,c);ball(.17,.16,.2,c,0,1.2,1.15,1);bx(.09,.07,.18,'#f08a2c',0,1.13,1.36);bx(.7,.08,.5,'#a9784e',0,.62,-.1)});
  PG.forEach((g,i)=>at(g.x,g.z,g.ry,()=>{if(!i){for(const s of[-1,1]){bx(.6,3.4,.6,'#efdfbe',s*3.6,0,0,{gr:.85});bx(.85,.25,.85,'#c4573b',s*3.6,3.4,0);bc(s*3.6,0,.7,.7)}bx(8.2,1.1,.3,'#2f7d4f',0,3.65,0,{bot:1});bx(8.6,.16,.6,'#c4573b',0,4.75,0);plate(cells.park,6.6,1,0,4.2,.16);plate(cells.park,6.6,1,0,4.2,-.17,{ry:PI})}
    at(i?2.4:4.6,.8,0,()=>{cy(.04,.04,2.2,'#7e8793',0,0,-.05,5);board(cells.nobike,.72,.72,0,2,.02,'#ffffff');bc(0,0,.2,.2)})}));
  for(const[x,z]of CHESS){cy(.12,.16,.62,'#b9b2a4',x,0,z,7);cy(.62,.62,.09,'#e6dfd0',x,.62,z,12);flat(x-.36,z-.36,x+.36,z+.36,'#c98f5a',.715);soft(()=>{for(let i=0;i<9;i++)cy(.055,.055,.04,i%2?'#d8362b':'#23252e',x-.27+(i%4)*.18,.72,z-.27+Math.floor(i/3)*.24,6)});for(let i=0;i<4;i++){const a=i*HP;cy(.2,.22,.42,'#cfc7b8',x+Math.sin(a)*1.02,0,z+Math.cos(a)*1.02,8)}bc(x,z,1.5,1.5)}
  at(PLAY[0],PLAY[1],0,()=>{bx(1.3,.1,1.3,'#ffd23f',-2.4,1.7,-.6,{bot:1});for(const a of[-1,1])for(const b of[-1,1])bx(.1,2.6,.1,'#3f74c4',-2.4+a*.6,0,-.6+b*.6);rev([[1.05,0],[0,.75]],4,'#e8573f',-2.4,2.6,-.6,{ry:PI/4});bx(.7,.07,2.7,'#e8573f',-2.4,.86,1.2,{rx:.66,bot:1});for(let i=0;i<5;i++)bx(.6,.06,.1,'#8b929e',-2.4,.3+i*.3,-1.45+i*.05);bc(-2.4,.4,1.5,3.8);
    for(const s of[-1,1]){rod([1+s*1.5,0,-1.7],[1+s*1.5,2.3,-1.2],.06,'#58a873');rod([1+s*1.5,0,-.7],[1+s*1.5,2.3,-1.2],.06,'#58a873')}rod([-.5,2.3,-1.2],[2.5,2.3,-1.2],.05,'#58a873');for(const s of[-.7,.7]){for(const e of[-.2,.2])rod([1+s+e,2.3,-1.2],[1+s+e,.6,-1.1],.015,'#8b929e');bx(.5,.06,.22,'#ffd23f',1+s,.55,-1.1,{bot:1})}bc(1,-1.2,3.3,1.1);bx(3,.09,.3,'#e87a9a',1.2,.45,1.5,{rz:.13,bot:1});cy(.16,.1,.5,'#3f74c4',1.2,0,1.5,6);bc(1.2,1.5,3,.4)});
  const bench=(x,z,ry)=>at(x,z,ry,()=>{bx(1.7,.1,.5,'#d9cdb6',0,.42,0,{bot:1});for(const s of[-.6,.6])bx(.18,.42,.45,'#bdb29c',s,0,0);bx(1.7,.45,.09,'#d9cdb6',0,.58,-.22);block(-.85,-.28,.85,.28)}),post=(x,z)=>{cy(.08,.06,3,'#3d5a4a',x,0,z,6);ball(.24,.24,.24,'#fff6dc',x,3.2,z,1,{glow:'#ffe2a0'});lamp(x,3.2,z,4.2);bc(x,z,.25,.25)};
  for(let i=0;i<10;i++){const a=i*PI/5+.3,r=lakeR(LK,a)+5,x=px+Math.sin(a)*r,z=pz+Math.cos(a)*r;if(corr(x,z)>.4&&freeAt(x,z,.4))i%2?post(x,z):bench(x,z,a+PI)}bench(316,-229.6,PI);bench(270,-238,.4);post(309,-238.5);post(324.6,-234);post(256,-229.6);post(266,-236);post(328,-224);
  cart(303.5,-223.2,0,hSign('Kem ống','#e87a9a','#ffffff'),'#e87a9a','#e87a9a','#ffffff');
  lit2([[250,-229],[256,-232],[266,-229],[274,-245],[284,-250],[290,-247.5],[300,-246],[309,-240],[320,-227],[330,-232],[346,-222],[352,-219],[296,-285],[300,-300],[292,-280],[308,-268],[318,-256],[244,-228],[268,-243],[311,-227]]);dr2([[262,-226],[280,-250],[312,-226],[325,-228],[345,-221],[300,-290],[270,-233]])}
/* ---------- quy hoạch: nhà, cột điện, cây, biển tên đường ---------- */
let spots;const isPark=(x,z)=>parks.some(g=>inPoly(x,z,g)),isWater=(x,z)=>water.some(w=>inPoly(x,z,w.g));
const RES=[];// ô dành sẵn, không cho nhà phố lấn vào
const roomFor=(x,z,ry,w,d,pad=0)=>{const c=Math.cos(ry),s=Math.sin(ry),q=obb(x-s*d/2,z-c*d/2,c,-s,w/2-.06,d/2-.04);for(const u of[-1,-.5,0,.5,1])for(const v of[0,.33,.66,1]){const X=x+c*u*w/2-s*v*d,Z=z-s*u*w/2-c*v*d;if(corr(X,Z)<(v?-.02:-.02)+pad||isPark(X,Z)||isWater(X,Z))return false}return!RES.some(r=>satHit(q,r))&&!hitObb(q)};
const roadMark=(e,s0,s1,o0,o1,c,y,st=4)=>{const n=Math.max(1,Math.ceil((s1-s0)/st));let a=null;c=C(c);const br=e.S.filter(s=>s>s0+.05&&s<s1-.05),L=[...new Set([...Array.from({length:n+1},(_,i)=>s0+(s1-s0)*i/n),...br])].sort((p,q)=>p-q);for(const s of L){const p=miter(e,s),b=[v3().set(p.x+p.nx*o0,y,p.z+p.nz*o0),v3().set(p.x+p.nx*o1,y,p.z+p.nz*o1)];if(a)quad(ground,a[0],a[1],b[1],b[0],c,c,NO);a=b}};
function miter(e,s){const j=e.S.findIndex(q=>Math.abs(q-s)<.02),p=pos(e,s,{});let nx=-p.tz,nz=p.tx;if(j>0&&j<e.S.length-1){const q=pos(e,s+.05,{}),x=nx-q.tz,z=nz+q.tx,l=Math.hypot(x,z),k=1/Math.max(.6,(x*nx+z*nz)/l);nx=x/l*k;nz=z/l*k}return{x:p.x,z:p.z,nx,nz}}
function roads(){const S=['#d9c7ab','#d0bda0'];flat(-700,-800,1000,800,'#b9b39e',-.07);
  edges.forEach((e,i)=>{const w=e.hw+e.sw,y=(i%9)*.0006;for(const s of[-1,1]){let k=0;for(let a=0;a<e.len;a+=2.4){roadMark(e,a,Math.min(e.len,a+2.4),s>0?e.hw:-w,s>0?w:-e.hw,shade(S[k++%2],1+rr(-.03,.03)),y,2.4)}roadMark(e,0,e.len,s>0?e.hw-.05:-e.hw-.16,s>0?e.hw+.16:-e.hw+.05,'#f2ead8',.0065)}
    roadMark(e,0,e.len,-e.hw,e.hw,'#5d6270',.01)});
  nodes.forEach((n,i)=>{const h=Math.max(...n.e.map(e=>e.hw)),w=Math.max(...n.e.map(e=>e.hw+e.sw));rev([[w,.0002],[0,.0002]],20,S[0],n.x,0,n.z);rev([[h,.0101],[0,.0101]],20,'#5d6270',n.x,0,n.z)});
  const wh='#eef0ee',ye='#f1c64a';for(const e of edges){if(e.k=='r')continue;const j0=nodes[e.u].e.length>2?e.t0+3.4:0,j1=e.len-(nodes[e.v].e.length>2?e.t1+3.4:0);if(j1-j0<3)continue;
    if(!e.ow){if(e.k=='p'&&!e.co)for(const o of[-.13,.13])roadMark(e,j0,j1,o-.05,o+.05,ye,.016);else for(let s=j0;s<j1-1;s+=2.8)roadMark(e,s,s+1.4,-.06,.06,ye,.016)}
    const ls=e.ow?(e.hw>4?[-1.55,1.55]:[0]):e.hw>5?[-2.75,2.75]:[];if(!e.ring)for(const o of ls)for(let s=j0;s<j1-1;s+=2.8)roadMark(e,s,s+1.4,o-.06,o+.06,wh,.016);
    if(e.ow&&!e.ring&&e.hw>2)for(let s=j0+6;s<j1-3;s+=26){const p=side(e,s,e.hw>4?0:.0001);at(p.x,p.z,Math.atan2(p.tx,p.tz),()=>{for(const X of e.hw>4?[-3,0,3]:[-1.6]){flat(X-.11,-1.2,X+.11,.4,wh,.0165);const y=.0165;tri(ground,v3().set(X-.42,y,.4).applyMatrix4(M),v3().set(X+.42,y,.4).applyMatrix4(M),v3().set(X,y,1.4).applyMatrix4(M),C(wh),C(wh),C(wh),NO)}})}
    for(const s of e.zeb){const p=side(e,s,0);at(p.x,p.z,Math.atan2(p.tx,p.tz),()=>{for(let x=-e.hw+.45;x<e.hw-.3;x+=1.02)flat(x-.02,-1.2,x+.5,1.2,wh,.017)})}}
  for(const a of stops)if(!a.e.ext)at(a.x,a.z,Math.atan2(a.tx,a.tz),()=>flat(-a.w+.12,-.28,a.w-.12,.28,'#ffffff',.018))}
/* điểm đứng của nhân vật */
function places(){const H=(x,z,ry=0)=>({x:x+HX,z:z+HZ,ry}),mk=(x,z,ry=0)=>{const p=loc2(MK,x,z);return{x:p[0],z:p[1],ry:MK.ry+ry}};
  const E=(n,u)=>edges.find(e=>e.n==n&&(e.u==u||e.v==u)),proj=(e,x,z)=>{let b=0,m=1e9;for(let s=0;s<e.len;s+=.5){const p=pos(e,s),d=Math.hypot(p.x-x,p.z-z);if(d<m){m=d;b=s}}return b};
  // Bảy Hiền: ba tiệm nằm phía bắc đường để mặt tiền quay về camera
  const cm=E('Cách Mạng Tháng Tám',0),tc=E('Trường Chinh',0),sv=(e,s,f,o=0)=>{const q=side(e,s,f),n=side(e,s,f-Math.sign(f)*o);return{x:n.x,z:n.z,ry:q.ry}};
  const north=(e,d)=>{const s=e.v==0?e.len-d:d;return[e,s,pos(e,s).tx>0?-1:1]},SP={};
  for(const[k,e,d,n]of[['anhPhat',cm,cm.t1+9,1],['anhTai',cm,cm.t1+16,0],['coBa',tc,tc.t1+9,1]]){const[E1,s,g]=north(e,d);SP[k]=sv(E1,s,g*(e.hw+e.sw-1.42));SP[k].h=[E1,s,g]}
  const hv=edges.filter(e=>e.n=='Hoàng Văn Thụ'&&(e.u==26||e.u==27||e.u==15)),L=(e,x,z)=>{const s=proj(e,x,z);return[e,s]};
  const gp=[[308,-215],[262,-219]].map(([x,z])=>{const[e,s]=L(hv.find(e=>e.u==26),x,z),p=side(e,s,-(e.hw+e.sw+.35));return{x:p.x,z:p.z,ry:p.ry,e,s}}),up=edges.find(e=>e.n=='Phan Đình Giót'&&e.u==6);{const s=proj(up,346,-237),l=side(up,s,-(up.hw+up.sw+.35)),r=side(up,s,up.hw+up.sw+.35),p=inPoly(l.x,l.z,parks[0])?l:r;gp.push({x:p.x,z:p.z,ry:p.ry,e:up,s})}PG=gp;
  const lam=side(gp[0].e,gp[0].s+5.6,-(gp[0].e.hw+1.7));
  const cops=[];for(const n of[0,25,6,60,19,65]){const a=stops.filter(a=>a.n==n&&!a.e.ext).sort((p,q)=>p.rank-q.rank)[0];if(!a)continue;const s=a.s-a.d*3,p=side(a.e,s,a.d*(a.e.hw+a.e.sw-1));cops.push({x:p.x,z:p.z,ry:p.ry})}
  {const e=edges.find(e=>e.n=='Hoàng Văn Thụ'&&e.v==11),p=side(e,e.len-e.t1-4,e.hw+1.7);cops.push({x:p.x,z:p.z,ry:p.ry})}
  const xy=({x,z,ry})=>({x,z,ry});spots={start:H(-37,22),room:H(-40,17.5),baHai:H(-34,21),chuTu:H(-15,22),beNa:H(-30,31),coDieu:mk(-5.6,5.25,-.9),chuBayCa:mk(5.9,5.25,-1.1),anhTai:xy(SP.anhTai),anhPhat:xy(SP.anhPhat),coBa:xy(SP.coBa),anhLam:{x:lam.x,z:lam.z,ry:lam.ry},chiVy:{x:COURT[0]+1.95,z:COURT[1],ry:-HP},kick:{x:COURT[0]-1.95,z:COURT[1],ry:HP},cuSau:{x:259.8,z:-233.6,ry:.3},cops};
  KEEP=[spots.room,spots.start,...Object.entries(spots).filter(([k])=>k!='cops'&&k!='room'&&k!='start').map(q=>q[1]),...cops].map((p,i)=>[p.x,p.z,i<2?1.1:1.5]);return SP}
function pedestrians(){const w=[];const run=(e,g,a=e.t0+5,b=e.len-e.t1-5)=>{const P=[];if(b-a<18)return;for(let s=a;s<=b;s+=Math.min(6,(b-a)/3)){const p=side(e,s,g*(e.hw+e.sw*.52));P.push([+p.x.toFixed(2),+p.z.toFixed(2)])}w.push(P.slice(0,14))};
  const near=(x,z)=>edges.filter(e=>!e.ext&&!e.ring&&e.sw>2.1&&e.len>30).map(e=>{const p=pos(e,e.len/2);return[Math.hypot(p.x-x,p.z-z),e]}).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);
  const used=new Set();for(const[x,z,n]of[[-10,30,2],[0,180,2],[206,-212,3],[300,-215,1],[100,-110,2],[150,60,2],[330,-150,1],[-45,130,1]]){let k=0;for(const e of near(x,z)){if(k>=n)break;if(used.has(e))continue;used.add(e);run(e,k%2?1:-1);k++}}
  for(const f of[2.2,1.9]){const r=ringP(LK,f,24).map(p=>p.map(v=>+v.toFixed(2)));r.push(r[0]);w.push(f>2?r:r.slice().reverse())}w.push([[-52,50.6],[-60,50.2],[-70,50.4],[-77,50]]);spots.walks=w}
function city(SP){
  const reg=(x,z,ry,w,d)=>RES.push(obb(x,z,Math.cos(ry),-Math.sin(ry),w/2,d/2));RES.length=0;reg(-58,55.8,0,44.4,29.4);reg(-33.5,49.5,0,5.6,8.6);{const p=loc2(MK,0,1);reg(p[0],p[1],MK.ry,20.6,20.4)}
  // tiệm có tên của nhân vật
  const bikeShop={door:0,back:0,shop:['Sửa xe','#1f3f8f','#ffd23f','Thay nhớt, vá ruột'],aw:['#3f74c4','#ffd23f'],fill(){bx(4.2,.05,.4,'#8b98a6',0,1.55,-1.2);for(let i=0;i<9;i++)bx(.26,.34,.24,pick(GOODS),-1.9+i*.47,1.6,-1.2);for(let i=0;i<3;i++)rev([[.18,-.07],[.32,-.07],[.32,.07],[.18,.07]],10,'#23252e',-1.7+i*.5,.95,-1.28,{rx:HP});bx(.9,.8,.5,'#d8362b',1.6,.02,-1.05);bx(.9,.05,.5,'#30343f',1.6,.82,-1.05);bx(1.7,.28,.7,'#6c7480',0,.02,-.62);at(0,-.62,HP,()=>bike('#5aa08c'),.3)}},cafe={door:0,back:0,shop:shopOf('Cà phê'),aw:['#7a4a30','#fff3dc']};
  for(const[k,o]of[['anhPhat',bikeShop],['coBa',cafe]]){const[e,s,g]=SP[k].h,p=side(e,s,g*(e.hw+e.sw+.2));for(const d of[8,6,4.5])if(roomFor(p.x,p.z,p.ry,5,d)){item(p.x,p.z,()=>house(p.x,p.z,p.ry,5,d,3,o));break}}
  {const[e,s,g]=SP.anhTai.h,p=side(e,s-g*2.6,g*(e.hw+.5)),q=side(e,s+g*2.6,g*(e.hw+e.sw-1.2));item(p.x,p.z,()=>{at(p.x,p.z,0,()=>{for(const s of[-1,1])cy(.04,.04,1.7,'#7e8793',s*.62,0,-.04,5);board(hSign('Xe ôm','#ffd23f','#1d2a5a','Đi là tới'),1.4,.336,0,1.55,.02,'#1d2a5a');bc(0,0,1.5,.2)});parked(q.x,q.z,q.ry+HP,{c:'#3f74c4'})})}
  // nhà ống theo hai bên đường
  const order=[...edges].filter(e=>!e.ring).sort((a,b)=>CLS.indexOf(a.k)-CLS.indexOf(b.k)||b.len-a.len);
  for(const e of order)for(const g of[-1,1]){seed=1000+e.i*37+(g>0?17:3);let s=.4;const big=e.k=='p'||e.k=='s';while(s<e.len-1.5){const w=rr(3.1,4.3),p=side(e,Math.min(e.len,s+w/2),g*(e.hw+e.sw+.22));let ok=false;if(corr(p.x,p.z)>-.02)for(const d of[8,6,4,2.6])if(roomFor(p.x,p.z,p.ry,w,d)){const sh=!e.ext&&rnd()<(big?.72:e.k=='t'?.55:.3)&&d>3?nextShop():null,fl=Math.floor(rr(2,big?5:4.2));item(p.x,p.z,()=>house(p.x,p.z,p.ry,w-.04,d,fl,{shop:sh,back:0,door:e.ext?0:1}));ok=true;break}
      s+=ok?w:.7}}
  // cột điện, cây, đồ vỉa hè
  for(const e of edges){if(e.ext||e.ring)continue;seed=5000+e.i*91;const a=nodes[e.u].e.length>1?e.t0+5.2:2,b=e.len-(nodes[e.v].e.length>1?e.t1+5.2:2),can=(x,z,r=.3)=>roadD(x,z)>r*.6&&freeAt(x,z,r)&&!PG.some(q=>Math.hypot(q.x-x,q.z-z)<6)&&!stops.some(a=>a.post&&Math.hypot(a.post.x-x,a.post.z-z)<3.2)&&!e.zeb.some(s=>{const p=pos(e,s);return Math.hypot(p.x-x,p.z-z)<e.hw+e.sw+1.5});
    for(const g of[-1,1]){let q=null,k=0;if(e.sw>1.3||g>0)for(let s=a+(g>0?1:4);s<b;s+=8.5,k++){const p=side(e,s,g*(e.hw+Math.min(.5,e.sw*.3)));if(!can(p.x,p.z))continue;
        if(k%2==0){const pr=q;item(p.x,p.z,()=>{pole(p.x,p.z,p.ry,1);if(pr)wires([pr.x,pr.z],[p.x,p.z],e.k=='p'?6:4)});q=p}
        else{q=q;if(e.sw>2)item(p.x,p.z,()=>tree(p.x,p.z,rr(.8,1),1))}}
      if(e.sw>2.1)for(let s=a+rr(1,5);s<b;s+=rr(5,10)){const p=side(e,s,g*(e.hw+e.sw-.62)),t=rnd();if(!can(p.x,p.z,.6))continue;if(t<.45){const n=1+Math.floor(rnd()*4);item(p.x,p.z,()=>{for(let i=0;i<n;i++){const d=i*.78;parked(p.x+p.tx*d,p.z+p.tz*d,p.ry+PI+rr(-.1,.1))}});s+=n*.7}
        else if(t<.6){const c=pick(['#d8362b','#3f74c4']);item(p.x,p.z,()=>{if(freeAt(p.x,p.z,.7)){at(p.x,p.z,p.ry,()=>table(0,0,c));bc(p.x,p.z,1.2,1.2)}})}
        else if(t<.68){const u=pick([hSign(...SHOP[2]),hSign('Nước mía','#6aa52f','#ffffff'),hSign('Xôi mặn','#d8362b','#fff3c4')]);item(p.x,p.z,()=>{if(freeAt(p.x,p.z,1))cart(p.x,p.z,p.ry,u,pick(['#6aa52f','#d8362b','#f3b229']),pick(['#e8573f','#3f8fd0']),'#ffffff')})}
        else if(t<.85){item(p.x,p.z,()=>{pot(p.x,p.z,0,1.25);bc(p.x,p.z,.5,.5)})}}
      for(let s=a;s<b;s+=rr(9,15)){const p=side(e,s,g*(e.hw+e.sw*rr(.35,.6)));litter.push([p.x,p.z])}}}
  // hàng rào công viên
  for(const e of edges)if(!e.ext)for(const g of[-1,1])for(let s=.8;s<e.len;s+=1.6){const p=side(e,s,g*(e.hw+e.sw+.35)),i=side(e,s,g*(e.hw+e.sw+1));if(!inPoly(i.x,i.z,parks[0])||corr(p.x,p.z)<.2||PG.some((q,j)=>Math.hypot(q.x-p.x,q.z-p.z)<(j?2.6:4.3)))continue;item(p.x,p.z,()=>at(p.x,p.z,p.ry,()=>{bx(1.64,.4,.26,'#e6d6b8',0,0,0,{gr:.85});for(const x of[-.4,.4])bx(.09,.75,.09,'#4c7a57',x,.4,0);for(const y of[.62,1.02])bx(1.64,.05,.05,'#4c7a57',0,y,0);bc(0,0,1.7,.24)}))}
  // cây công viên
  seed=777;for(let i=0,n=0;i<2400&&n<150;i++){const x=rr(238,368),z=rr(-328,-212),k=parks[0]&&inPoly(x,z,parks[0]);if(!k&&!inPoly(x,z,parks[1]))continue;if(corr(x,z)<1.2||lakes.some(l=>Math.hypot(x-l.x,z-l.z)<lakeR(l,Math.atan2(x-l.x,z-l.z))+5)||Math.abs(x-COURT[0])<7.5&&Math.abs(z-COURT[1])<5.5||Math.hypot(x-PLAY[0],z-PLAY[1])<6||Math.hypot(x-260,z+235)<5||PG.some(g=>Math.hypot(g.x-x,g.z-z)<5)||hitAt(x,z,1)||trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<3.4))continue;n++;const s=rr(1,1.45),p=rnd()<.12;item(x,z,()=>p?palm(x,z,1.1):tree(x,z,s))}
  // biển tên đường ở ngã tư
  nodes.forEach((n,i)=>{const E1=n.e.filter(e=>!e.ring);if(E1.length<2||n.e.every(e=>e.ext)||n.e.length<3)return;const nm=[...new Set(E1.map(e=>e.n))].slice(0,3),e=E1.find(e=>!e.ext&&e.sw>2)||E1.find(e=>!e.ext);if(!e)return;for(const g of[1,-1]){const at0=e.u==i,s=at0?e.t0+.4:e.len-e.t1-.4,p=side(e,s,g*(e.hw+Math.min(1,e.sw*.6)));if(roadD(p.x,p.z)<.25||hitAt(p.x,p.z,.3))continue;item(p.x,p.z,()=>{cy(.05,.05,2.5+nm.length*.46,'#7e8793',p.x,0,p.z,6);nm.forEach((t,k)=>{const y=2.75+k*.46;bx(2,.42,.06,'#ffffff',p.x,y-.21,p.z,{bot:1});for(const r of[0,PI])plate(street(t),1.94,.37,p.x,y,p.z+(r?-.04:.04),{ry:r})});bc(p.x,p.z,.22,.22)});break}});
  // lòng khu dân cư: mái nhà rẻ tiền và cây
  seed=4242;for(let x=BB.x0-34;x<BB.x1+34;x+=6.3)for(let z=BB.z0-34;z<BB.z1+34;z+=6.3){const X=x+rr(-.5,.5),Z=z+rr(-.5,.5),t=rnd();if(t<.8)for(const w of[6.1,4.4,3.1])if(roomFor(X,Z+w/2,0,w,w,.4)){const h=rr(3,8.5),c=pick(WALL),r=pick(['#a9563f','#8fa3b0','#5f8fa8','#b9684a','#7ba08a','#c9b8a2']),g=rnd();item(X,Z,()=>{bx(w,h,w,shade(c,.9),X,0,Z,{gr:.8});bx(w+.15,.16,w+.15,r,X,h,Z);if(g<.5)bx(w*.45,1.6,w*.4,shade(c,.8),X-w*.15,h+.16,Z-w*.15,{top:r});else cy(.5,.5,1,g<.75?'#d5dce3':'#3a78c2',X+w*.2,h+.16,Z,7);if(w>4)soft(()=>{for(let y=1.4;y<h-1.3;y+=2.4)for(const u of[-.25,.25]){const l=rnd()<.5?pick(LIT):0;bx(.8,1,.04,'#7ea4c2',X+u*w,y,Z+w/2+.01,{glow:l})}});bc(X,Z,w,w,h)});break}
    if(t>=.8&&corr(X,Z)>1.4&&!isPark(X,Z)&&!isWater(X,Z)&&!hitAt(X,Z,1.2)&&!RES.some(r=>satHit(obb(X,Z,1,0,.6,.6),r)))item(X,Z,()=>tree(X,Z,rr(.9,1.3)))}}
function gatesUp(){const out=[];for(const[n,name]of N0.gates){const e=nodes[n].e.find(e=>!e.ext);if(!e)continue;const v=e.v==n,s=v?e.len-1.2:1.2,p=pos(e,s,{}),q=pos(e,v?e.len-4.4:4.4,{}),W=e.hw+e.sw,ry=Math.atan2(p.tx,p.tz);
    const u=gcell(name);item(p.x,p.z,()=>at(p.x,p.z,ry,()=>{const h=e.hw+.4;for(const g of[-1,1]){bx(.45,5.1,.45,'#3f5f8f',g*h,0,0,{gr:.85});bx(.7,.4,.7,'#d9b13a',g*h,0,0)}for(let x=-W+.7;x<W;x+=1.4)at(x,.35,0,()=>{for(const q of[-.5,.5])bx(.08,1.05,.3,'#8b929e',q,0,0);for(const y of[.45,.8])for(let i=0;i<5;i++)bx(.24,.2,.07,i%2?'#ffffff':'#e8432f',-.48+i*.24,y,0)});
      for(const x of[-h*.6,0,h*.6])for(const z of[-.9,.9]){rev([[.24,0],[.24,.04],[.14,.05],[.1,.32]],8,'#ff6a2a',x,0,z);rev([[.1,.32],[.06,.52],[0,.52]],8,'#ffffff',x,0,z)}
      bx(h*2,1.35,.2,'#21518f',0,4,0,{bot:1});for(const y of[3.92,5.35])bx(h*2+.3,.12,.34,'#ffd23f',0,y,0);const w=Math.min(h*2-.6,8);plate(u,w,w/6.2,0,4.68,.115);plate(u,w,w/6.2,0,4.68,-.115,{ry:PI});block(-W-.4,-1.2,W+.4,1.2)}));
    out.push({x:q.x,z:q.z,name})}return out}
/* ---------- xe cộ chạy theo mạng đường ---------- */
const SHIRT=['#ffffff','#5a8fd0','#e98ab0','#58a873','#f2a23a','#8b98a6','#c8433a','#7d6a9a','#2b2f3d','#f4d35e'],COAT=['#7fd0f0','#ffd84a','#f79ab8','#9be08a','#c7a6f0'],HELM=['#ffffff','#c8433a','#3f74c4','#2b2f3d','#ffd23f','#58a873','#e98ab0'];
function traffic(root,mobile,mat){
  const N=mobile?80:130,variants=[[()=>{bike('',{mask:1});rider()},44],[()=>{bike('',{mask:1,box:1,boxc:'#2fae6b'});rider()},20],[()=>{bike('',{mask:1});rider(-.02);rider(-.5,0,'#f3a6bd')},34],[()=>{bike('',{mask:1});rider(-.05);rider(-.36,1,'#ffd23f');bx(.6,.42,.34,'#d8c27a',0,.3,.35)},17],[()=>car(),17]];
  const types=variants.map(([f,n])=>{const o=fix=newOut();M.identity();f();fix=null;const g=bufs(o);g.setAttribute('msk',new THREE.BufferAttribute(new Float32Array(o.m),1));const m=new THREE.InstancedMesh(g,mat,n);for(const k of['iA','iB','iC'])g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(n*3),3));m.count=0;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;root.add(m);const t={m,n,g,i:0,sh:0};m.onBeforeShadow=()=>{m.count=t.sh};m.onAfterShadow=()=>{m.count=t.i};return t});
  const V=[];for(let i=0;i<N;i++){const ty=[0,2,0,1,0,2,3,4][i%8],k=ty==4;V.push({id:i,ty,on:false,s:0,v:0,l:0,tl:0,lean:0,w:0,idle:0,free:0,len:k?4.1:1.85,hw:k?.86:.34,v0:k?rr(6.3,7.3):rr(6.8,9.2),j:rnd(),a:rgb(pick(k?['#ffffff','#c9ced6','#2b2f3d','#c8433a','#3f6db3','#ffffff']:PAINT)),b:rgb(pick(SHIRT)),r:rgb(pick(COAT)),c:rgb(pick(HELM)),x:0,z:0,ry:0,tx:0,tz:1,e:null,d:1,turn:null})}
  const R=Math.random,one=(e,v)=>v.ty==4?e.co:e.ow,OK=(e,v)=>v.ty<4||e.hw>=3.5,offs=(v,e)=>{if(v.ty==4)return e.ow?(v.j<.5?-.42:.42)*e.hw:e.hw*.42;return e.ow?mix(-e.hw+.7,e.hw-.7,v.j):mix(e.hw>5?.7:.6,e.hw-.55,v.j)};
  const spawns=[];for(const e of edges){if(e.ext)continue;for(let s=e.t0+1;s<e.len-e.t1-1;s+=e.k=='p'?6:e.k=='r'?22:9){const p=pos(e,s,{});spawns.push({e,s,x:p.x,z:p.z})}}
  const end=v=>v.e.len-(v.d>0?v.e.t1:v.e.t0),choose=v=>{const ni=v.d>0?v.e.v:v.e.u,n=nodes[ni],P=pos(v.e,v.d>0?v.e.len-.1:.1,{}),tx=P.tx*v.d,tz=P.tz*v.d;let sum=0;const c=[];for(const e of n.e){if(e===v.e||!OK(e,v))continue;for(const d of one(e,v)?[1]:[1,-1]){if((d>0?e.u:e.v)!=ni)continue;const q=pos(e,d>0?.1:e.len-.1,{}),dot=(q.tx*tx+q.tz*tz)*d;if(dot<-.85)continue;const w={p:4,s:3,t:2,r:.5}[e.k]*(1.1+dot)*(v.e.ring&&e.ring?.8:1);sum+=w;c.push([e,d,w])}}let r=R()*sum;for(const q of c)if((r-=q[2])<=0)return q;return c[0]||null};
  const T={},place=v=>{const e=v.e;if(v.turn){const t=v.turn,u=clamp(t.p/t.len,0,1),w=1-u,A=t.q,f=i=>w*w*w*A[0][i]+3*w*w*u*A[1][i]+3*w*u*u*A[2][i]+u*u*u*A[3][i],g=i=>w*w*(A[1][i]-A[0][i])+2*w*u*(A[2][i]-A[1][i])+u*u*(A[3][i]-A[2][i]),dx=g(0),dz=g(1),l=Math.hypot(dx,dz)||1;v.x=f(0);v.z=f(1);v.tx=dx/l;v.tz=dz/l}
    else{pos(e,v.d>0?v.s:e.len-v.s,T);v.tx=T.tx*v.d;v.tz=T.tz*v.d;const o=offs(v,e)+v.l;v.x=T.x-v.tz*o;v.z=T.z+v.tx*o}};
  const enter=v=>{const n=v.nx;if(!n){v.on=false;return}const x=v.x,z=v.z,tx=v.tx,tz=v.tz;v.e=n[0];v.d=n[1];v.s=v.d>0?v.e.t0:v.e.t1;v.l=0;v.turn=null;v.nx=choose(v);place(v);const l=Math.hypot(v.x-x,v.z-z),h=l*.38;if(l>.6)v.turn={p:0,len:l*1.06,q:[[x,z],[x+tx*h,z+tz*h],[v.x-v.tx*h,v.z-v.tz*h],[v.x,v.z]]}};
  let quality=1,p0={x:1e9,z:0};const near=[],O=new THREE.Object3D();O.rotation.order='YXZ';const G=new Map(),gk=(x,z)=>Math.floor(x/9)*4096+Math.floor(z/9);
  const spawn=(p,lo,hi)=>{const v=V[Math.floor(R()*N)];if(v.on)return;for(let k=0;k<14;k++){const q=spawns[Math.floor(R()*spawns.length)],d=Math.hypot(q.x-p.x,q.z-p.z);if(d<lo||d>hi||!OK(q.e,v))continue;v.e=q.e;v.d=one(q.e,v)||R()<.5?1:-1;v.s=v.d>0?q.s:q.e.len-q.s;v.l=0;v.turn=null;place(v);if(V.some(o=>o.on&&Math.abs(o.x-v.x)<6&&Math.hypot(o.x-v.x,o.z-v.z)<(v.len+o.len)/2+2))return;v.on=true;v.v=v.v0*.6;v.idle=v.free=v.w=0;v.ry=Math.atan2(v.tx,v.tz);v.nx=choose(v);return}};
  const L0={};
  function step(dt,rush,rain,p){const want=N*(.5+.34*rush)*quality;if(Math.hypot(p.x-p0.x,p.z-p0.z)>40){for(const v of V)if(Math.hypot(v.x-p.x,v.z-p.z)>75)v.on=false;for(let i=0;i<N*5;i++)if(V.reduce((n,v)=>n+v.on,0)<want)spawn(p,9,66)}p0={x:p.x,z:p.z};
    let on=0;G.clear();for(const v of V)if(v.on){on++;const k=gk(v.x,v.z);(G.get(k)||G.set(k,[]).get(k)).push(v)}if(on<want)spawn(p,50,68);if(on<want*.7)spawn(p,50,68);
    const sp=(1-.35*rush)*(1-.15*rain),zb=!p.riding&&onZebra(p.x,p.z);
    for(const v of V){if(!v.on)continue;if(Math.hypot(v.x-p.x,v.z-p.z)>80){v.on=false;continue}let vm=v.v0*sp*(v.turn?.62:1)*(v.e.k=='r'?.6:1),red=false;
      // xe phía trước và xe cắt ngang
      const cx=Math.floor(v.x/9),cz=Math.floor(v.z/9);v.free-=dt;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const o of G.get((cx+a)*4096+cz+b)||[]){if(o===v||!o.on)continue;const dx=o.x-v.x,dz=o.z-v.z,f=dx*v.tx+dz*v.tz;if(f<=0||f>9)continue;const l=Math.abs(dz*v.tx-dx*v.tz),c=o.tx*v.tx+o.tz*v.tz,sn=Math.sqrt(Math.max(0,1-c*c)),oh=o.hw*Math.abs(c)+o.len/2*sn,ol=o.len/2*Math.abs(c)+o.hw*sn;if(l>v.hw+oh+.1)continue;if(c<-.5&&!v.turn)continue;const bk=-dx*o.tx-dz*o.tz;if(c>=.6&&(f<.5&&l>.3||bk>0&&v.id<o.id||v.free>0&&f<ol+v.len/2+.2))continue;
        if(c<.6){if(v.free>0||v.e.ring&&!o.e.ring)continue;const f2=-dx*o.tx-dz*o.tz;if(f2>0&&f2<6&&v.id<o.id)continue}const g=f-ol-v.len/2-.4;vm=Math.min(vm,Math.max(0,g*1.3+(g>0?o.v*Math.max(0,c)*.4:0)))}
      if(!v.turn){const st=v.e['st'+v.d];if(st){const g=st.tr-.45-(v.s+v.len/2);if(g>-.3){light(st,L0);if(L0.s=='r'||L0.s=='y'&&g>v.v*v.v/11){red=g<14;vm=Math.min(vm,Math.max(0,g*1.5))}}}}
      // không chen vào ngã tư khi đầu ra kẹt; vào vòng xoay thì nhường xe trong vòng
      if(!v.turn&&v.nx){const g0=end(v)-v.s;if(g0<9){const n=v.nx,e=n[0];if(v.nk!==n){v.nk=n;pos(e,n[1]>0?e.t0:e.len-e.t1,T);const o=offs(v,e);v.ex=T.x-T.tz*n[1]*o;v.ez=T.z+T.tx*n[1]*o}let hold=false;const a0=Math.floor(v.ex/9),b0=Math.floor(v.ez/9);for(let a=-1;a<2&&!hold;a++)for(let b=-1;b<2&&!hold;b++)for(const o of G.get((a0+a)*4096+b0+b)||[]){if(o===v||!o.on)continue;const d=Math.hypot(o.x-v.ex,o.z-v.ez);if(e.ring&&!v.e.ring?o.e.ring&&d<4.6&&(v.ex-o.x)*o.tx+(v.ez-o.z)*o.tz>-1:o.e===e&&o.d==n[1]&&o.v<.5&&d<(v.len+o.len)/2+.5){hold=true;break}}
        if(hold&&v.v0<99){const st=v.e['st'+v.d],lim=st&&st.tr-.45>v.s+v.len/2-.3?st.tr-.45:end(v),g=lim-v.s-v.len/2*(lim==end(v)?0:1);v.hd=(v.hd||0)+dt;if(v.hd<14)vm=Math.min(vm,Math.max(0,g*1.5));else if(v.hd>17)v.hd=0}else v.hd=0}}
      // người đi bộ: nhường ở vạch, né khi sát
      {const dx=p.x-v.x,dz=p.z-v.z,ah=dx*v.tx+dz*v.tz-v.len/2,lt=dz*v.tx-dx*v.tz,al=Math.abs(lt);v.tl=0;if(ah<9&&ah>-v.len-.4&&al<5&&!p.riding){if(zb&&ah>.2&&al<4.4)vm=Math.min(vm,Math.max(0,(ah-1.3)*1.2));else if(al<v.hw+1.4&&roadD(p.x,p.z)<0){const m=v.ty==4?.2:1.1,s=lt>0?-1:1;v.tl=clamp(s*(v.hw+1.6-al),-m,m);vm=Math.min(vm,mix(1.8,v.v0*.75,clamp(ah/8,0,1)))}}if(al<v.hw+.45&&ah>-.3&&ah<8)vm=Math.min(vm,Math.max(0,(ah-.8)*1.3))}
      v.v+=clamp(vm-v.v,-11*dt,3.4*dt);if(v.v<.03)v.v=0;if(v.v<.1&&!red){v.idle+=dt;if(v.idle>1.6+v.id%5*.4){v.free=2.4;v.idle=0}if((v.w+=dt)>25&&Math.hypot(v.x-p.x,v.z-p.z)>40)v.on=false}else{v.idle=0;v.w=0}
      const m=v.v*dt,ox=v.tx,oz=v.tz,dv=(v.tl-v.l)*Math.min(1,dt*2.6)*Math.min(1,v.v/2+.1);if(v.turn){v.turn.p+=m;if(v.turn.p>=v.turn.len)v.turn=null;place(v)}else{v.l+=dv;v.s+=m;if(v.s>=end(v)&&(v.nx||v.s>=v.e.len-.5)){place(v);enter(v);if(!v.on)continue}place(v)}
      const w=dt?(ox*v.tz-oz*v.tx)/dt:0;v.lean+=((v.ty==4?0:clamp(w*v.v*.05,-.4,.4))-v.lean)*Math.min(1,dt*6);const ry=Math.atan2(v.tx,v.tz)-(v.turn?0:clamp(dv/(m+.02),-.35,.35));v.ry+=(((ry-v.ry+PI)%(2*PI)+2*PI)%(2*PI)-PI)*Math.min(1,dt*12)}
    for(const t of types)t.i=t.sh=0;near.length=0;const coat=rain>.45;for(const far of[0,1])for(const v of V){if(!v.on)continue;const dx=v.x-p.x,dz=v.z-p.z,q=dx*dx+dz*dz;if(q>3000||q>600!=!!far)continue;const t=types[v.ty];if(t.i>=t.n)continue;if(!far)t.sh++;const i=t.i++;O.position.set(v.x,v.v>.1&&v.ty<4?.012*Math.sin(clock*21+v.s):0,v.z);O.rotation.set(0,v.ry,v.lean);O.updateMatrix();t.m.setMatrixAt(i,O.matrix);t.g.attributes.iA.array.set(v.a,i*3);t.g.attributes.iB.array.set(coat?v.r:v.b,i*3);t.g.attributes.iC.array.set(v.c,i*3);near.push(v)}
    for(const t of types){t.m.count=t.i;t.m.instanceMatrix.needsUpdate=true;for(const k of['iA','iB','iC'])t.g.attributes[k].needsUpdate=true}}
  return{step,V,near,setQ(q){quality=q},hit(x,z){for(const v of near){if(!v.on||v.v<1.3)continue;const dx=x-v.x,dz=z-v.z;if(Math.abs(dx*v.tx+dz*v.tz)<v.len/2+.35&&Math.abs(dz*v.tx-dx*v.tz)<v.hw+.38)return true}return false}}}
const onZebra=(x,z)=>{const q=nearE(x,z);return!!q&&q.d<q.g.e.hw+.5&&q.g.e.zeb.some(s=>Math.abs(s-q.s)<1.6)};
/* ---------- đèn giao thông: mỗi hướng một bộ riêng ---------- */
function signals(root,nc){const A=stops.filter(a=>!a.e.ext),o=fix=newOut(),lens=[],dg=[];M.identity();
  for(const a of A){const p=side(a.e,a.s,a.d*(a.e.hw+.9)),ry=Math.atan2(-a.tx,-a.tz);a.post=p;at(p.x,p.z,ry,()=>{const W=(x,y,z)=>v3().set(x,y,z).applyMatrix4(M),dk='#1d212b',xa=-.9-a.w;
    cy(.13,.1,6.9,'#6c7480',0,0,-.25,7);bx(1.3,3.75,.36,dk,0,1.05,0,{bot:1});for(let i=0;i<3;i++){bx(1.14,.07,.42,dk,0,4.72-i*1.22,.36);lens.push([W(0,4.17-i*1.22,.2),.5,ry,a,i])}
    bx(1.3,1,.3,dk,0,4.95,0,{bot:1});dg.push([W(-.27,5.45,.17),.3,ry,a,0],[W(.27,5.45,.17),.3,ry,a,1]);
    rod([0,6.7,-.25],[xa,6.7,-.25],.07,'#6c7480');bx(4.4,1.1,.32,dk,xa+.1,5.55,0,{bot:1});for(let i=0;i<3;i++)lens.push([W(xa-1.5+i,6.1,.18),.42,ry,a,i]);dg.push([W(xa+1.4,6.1,.18),.24,ry,a,0],[W(xa+1.83,6.1,.18),.24,ry,a,1])});boxes_(p.x+a.tx*.25,p.z+a.tz*.25,.3)}
  fix=null;const h=new THREE.Mesh(bufs(o),nc);h.castShadow=true;root.add(h);const O=new THREE.Object3D(),L=new THREE.InstancedMesh(new THREE.CircleGeometry(1,18),new THREE.MeshBasicMaterial(),lens.length),S=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-HP),new THREE.MeshBasicMaterial({transparent:true,opacity:.8,depthWrite:false}),A.length);
  lens.forEach(([p,r,ry],i)=>{O.position.copy(p);O.rotation.set(0,ry,0);O.scale.setScalar(r);O.updateMatrix();L.setMatrixAt(i,O.matrix);L.setColorAt(i,tc.set('#111'))});A.forEach((a,i)=>{O.position.set(a.x-a.tx*.95,.02,a.z-a.tz*.95);O.rotation.set(0,Math.atan2(a.tx,a.tz),0);O.scale.set(a.w*2-.3,1,1.15);O.updateMatrix();S.setMatrixAt(i,O.matrix);S.setColorAt(i,tc.set('#111'))});L.frustumCulled=S.frustumCulled=false;root.add(L,S);
  const c=document.createElement('canvas');c.width=640;c.height=96;const q=c.getContext('2d');q.fillStyle='#fff';q.font='700 92px "Trebuchet MS",Arial,sans-serif';q.textAlign='center';q.textBaseline='middle';for(let i=0;i<10;i++)q.fillText(i,i*64+32,52,58);
  const g=new THREE.BufferGeometry(),pp=[],uv=new Float32Array(dg.length*12),col=new Float32Array(dg.length*18);for(const[p,r,ry]of dg)for(const i of[0,1,2,0,2,3]){const x=[-1,1,1,-1][i]*r*.85,y=[-1,-1,1,1][i]*r*1.3;pp.push(p.x+Math.cos(ry)*x,p.y+y,p.z-Math.sin(ry)*x)}g.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('color',new THREE.BufferAttribute(col,3));const D=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),vertexColors:true,transparent:true,alphaTest:.35}));D.frustumCulled=false;root.add(D);
  const ON={r:'#ff2a1e',y:'#ffc21a',g:'#1dff78'},OFF={r:'#2a0d0d',y:'#2a210c',g:'#0c2417'};let key='';
  return()=>{const k=A.map(a=>{const q=light(a,a.now||={});q.n=Math.min(99,Math.ceil(q.left));return q.s+q.n}).join();if(k==key)return;key=k;lens.forEach((l,i)=>{const c='ryg'[l[4]];L.setColorAt(i,tc.set(l[3].now.s==c?ON[c]:OFF[c]))});A.forEach((a,i)=>S.setColorAt(i,tc.set(ON[a.now.s])));L.instanceColor.needsUpdate=S.instanceColor.needsUpdate=true;
    dg.forEach((d,i)=>{const n=d[3].now.n,v=d[4]?n%10:Math.floor(n/10),u=[v/10,(v+1)/10,(v+1)/10,v/10],w=[0,0,1,1];tc.set(ON[d[3].now.s]);[0,1,2,0,2,3].forEach((j,t)=>{uv[i*12+t*2]=u[j];uv[i*12+t*2+1]=w[j];col[i*18+t*3]=tc.r;col[i*18+t*3+1]=tc.g;col[i*18+t*3+2]=tc.b})});g.attributes.uv.needsUpdate=g.attributes.color.needsUpdate=true}}
/* ---------- lịch trời ---------- */
// giờ, trời, hemi trên, hemi dưới, cường độ hemi, nắng, cường độ nắng, đêm
const SKY=[[0,'#141a3c','#7f8fe0','#3c3f6b',1.18,'#a9bcff',.62,1],[4.8,'#1c2350','#8595e2','#4a4d78',1.2,'#a9bcff',.62,1],[5.9,'#f0a98c','#e9c3cf','#8d7f92',1.35,'#ffb27a',1.1,.45],[7.2,'#a9dcf5','#fff6ea','#a8a6b8',1.65,'#ffe2b0',2.1,0],[11,'#8fd2f5','#ffffff','#b4b2bd',1.75,'#fff6e2',2.4,0],[15.5,'#9ad4f2','#fff8ec','#b4aeb5',1.7,'#ffeec8',2.3,0],[17.3,'#f7bd84','#ffe0c4','#9d8f9f',1.5,'#ffb46a',2.1,.12],[18.3,'#d9738a','#d8b0dc','#6d638c',1.25,'#ff8f62',1.1,.7],[19.3,'#262b5c','#8c98e6','#4a4d78',1.2,'#a9bcff',.62,1],[24,'#141a3c','#7f8fe0','#3c3f6b',1.18,'#a9bcff',.62,1]].map(r=>r.map(v=>typeof v=='string'?new THREE.Color(v):v));

function build(scene,{mobile=false}={}){
  seed=11;shopI=0;doors=[];litter=[];trees=[];roofs=[];OH=new Map();grid.clear();itemN=0;ground=newOut();cells={};cellX=cellY=cellH=0;jobs=[];M.identity();fix=null;cast=true;msk=0;clock=0;
  const cv=document.createElement('canvas');cv.width=AT;cv.height=AH;atlas=new THREE.CanvasTexture(cv);atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=mobile?2:8;
  cell('park',1000,150,(q,w,h)=>{q.fillStyle='#2f7d4f';q.fillRect(0,0,w,h);q.strokeStyle='#ffe9a8';q.lineWidth=5;q.strokeRect(8,8,w-16,h-16);txt(q,'Công viên Hoàng Văn Thụ',w/2,h*.53,84,'#fff6d8',w-60)});
  cell('nobike',150,150,(q,w,h)=>{q.fillStyle='#ffffff';q.fillRect(0,0,w,h);q.strokeStyle='#d8231f';q.lineWidth=16;q.beginPath();q.arc(75,75,62,0,7);q.stroke();q.strokeStyle='#23252e';q.lineWidth=8;for(const x of[48,102]){q.beginPath();q.arc(x,92,16,0,7);q.stroke()}q.beginPath();q.moveTo(48,92);q.lineTo(70,66);q.lineTo(94,66);q.lineTo(102,92);q.moveTo(90,50);q.lineTo(97,66);q.stroke();q.strokeStyle='#d8231f';q.lineWidth=12;q.beginPath();q.moveTo(31,31);q.lineTo(119,119);q.stroke()});
  cell('market',1090,155,(q,w,h)=>{q.fillStyle='#b3241f';q.fillRect(0,0,w,h);q.strokeStyle='#ffd84a';q.lineWidth=6;q.strokeRect(9,9,w-18,h-18);txt(q,'Chợ Tân Bình',w/2,h*.53,128,'#ffe27a',w-80)});
  cell('clock',170,155,(q,w,h)=>{q.fillStyle='#f6dc9b';q.fillRect(0,0,w,h);const e=(a,b,c)=>{q.fillStyle=c;q.beginPath();q.ellipse(w/2,h/2,a,b,0,0,7);q.fill()};e(80,74,'#8a3a28');e(69,64,'#fffaf0');q.strokeStyle='#2b2f3d';for(let i=0;i<12;i++){const a=i*PI/6;q.lineWidth=5;q.beginPath();q.moveTo(w/2+Math.sin(a)*60,h/2+Math.cos(a)*55);q.lineTo(w/2+Math.sin(a)*50,h/2+Math.cos(a)*46);q.stroke()}q.lineWidth=8;q.beginPath();q.moveTo(w/2-28,h/2-16);q.lineTo(w/2,h/2);q.lineTo(w/2+30,h/2-32);q.stroke()});
  cell('flag',150,100,(q,w,h)=>{q.fillStyle='#d8231f';q.fillRect(0,0,w,h);q.fillStyle='#ffde2e';q.beginPath();for(let i=0;i<10;i++){const a=i*PI/5,r=i%2?12:31;q.lineTo(w/2+Math.sin(a)*r,h/2-Math.cos(a)*r)}q.fill()});
  cell('soon',360,80,(q,w,h)=>{q.fillStyle='#fff8e6';q.fillRect(0,0,w,h);txt(q,'Sắp mở',w/2,h*.52,62,'#d8362b',w-20)});
  cell('hem',800,89,(q,w,h)=>{q.fillStyle='#21518f';q.fillRect(0,0,w,h);q.strokeStyle='#ffffff';q.lineWidth=4;q.strokeRect(6,6,w-12,h-12);txt(q,'Hẻm trọ, khu phố văn hóa',w/2,h*.53,54,'#ffffff',w-40)});
  for(const s of SHOP)hSign(...s);for(const s of SHOP)vSign(s[0],s[1],s[2]);
  const xs=[],zs=[];for(const e of edges)if(!e.ext)for(const p of e.P){xs.push(p[0]);zs.push(p[1])}const bounds=BB={x0:Math.min(...xs)-10,x1:Math.max(...xs)+10,z0:Math.min(...zs)-10,z1:Math.max(...zs)+10};
  // lượt 1: quy hoạch
  const SP=places();fix=ground;plan=false;roads();hemGround();marketGround();parkGround();fix=null;
  const sites=[[hemSite,-58,56,34],[marketSite,-10,190,18],[parkSite,300,-233,48]].map(([fn,x,z,r],i)=>({it:{s:31+i*77,fn},x,z,r}));for(const s of sites)run(s.it,true);
  const root=new THREE.Group();scene.add(root);const mat=mkMat(),gm=mkMat(0,1),fm=mkMat(1),sigUp=signals(root,gm);
  city(SP);const gates=gatesUp();pedestrians();
  const signM=patch(new THREE.MeshLambertMaterial({map:atlas}));{const a=atlas,js=jobs,re=()=>paint(a,js);re();document.fonts?.load?.('700 60px "Baloo 2"','Chợ Tân Bình').then(re).catch(()=>{});document.fonts?.ready?.then(re)}
  const eye=v3().set(0,99,1),tileG=new Map(),big=newOut();{const G=ground;for(let i=0;i<G.p.length;i+=9){const x=(G.p[i]+G.p[i+3]+G.p[i+6])/3,z=(G.p[i+2]+G.p[i+5]+G.p[i+8])/3,w=Math.max(Math.abs(G.p[i]-G.p[i+3]),Math.abs(G.p[i]-G.p[i+6]),Math.abs(G.p[i+2]-G.p[i+5]),Math.abs(G.p[i+2]-G.p[i+8])),k=ok4(Math.floor(x/110),Math.floor(z/110)),o=w>90?big:tileG.get(k)||tileG.set(k,newOut()).get(k);for(const a of['p','n','c','g'])for(let j=0;j<9;j++)o[a].push(G[a][i+j])}}
  const gMesh=o=>{const h=new THREE.Mesh(bufs(o),gm);h.receiveShadow=true;h.renderOrder=-1;h.matrixAutoUpdate=false;root.add(h);return h};let gN=0;for(const o of tileG.values()){gMesh(o);gN+=o.p.length/9}const gd=gMesh(big);gd.frustumCulled=false;gd.onBeforeRender=(_,__,cam)=>{if(cam.isPerspectiveCamera)eye.setFromMatrixPosition(cam.matrixWorld)};
  // quầng đèn
  const gc=document.createElement('canvas');gc.width=gc.height=64;{const q=gc.getContext('2d'),g=q.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.42)');g.addColorStop(.7,'rgba(255,255,255,.09)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,64,64)}
  const gt=new THREE.CanvasTexture(gc),add={map:gt,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false},glowM=new THREE.MeshBasicMaterial({...add,vertexColors:true});glowM.visible=false;
  function meshes(k){const g=new THREE.Group(),m=(G,a,c)=>{const h=new THREE.Mesh(G,a);h.castShadow=!!c;h.receiveShadow=a!==glowM;h.matrixAutoUpdate=false;g.add(h);return h};
    if(k.c.p.length)m(bufs(k.c),mat,1);if(k.d.p.length)g.userData.d=m(bufs(k.d),mat);
    if(k.s.p.length){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(k.s.p,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(k.s.n,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(k.s.u,2));m(G,signM)}
    if(k.h.length){const p=[],u=[],l=[];for(const[x,y,z,r,c]of k.h){for(const i of[0,1,2,0,2,3]){const a=[[-1,1],[1,1],[1,-1],[-1,-1]][i];p.push(x+a[0]*r,.06,z+a[1]*r);u.push((a[0]+1)/2,(a[1]+1)/2);l.push(c[0]*.5,c[1]*.5,c[2]*.5)}for(const i of[0,1,2,0,2,3]){const a=[[-1,-1],[1,-1],[1,1],[-1,1]][i],s=.6;p.push(x+a[0]*s,y+a[1]*s*.8,z+.05-a[1]*s*.6);u.push((a[0]+1)/2,(a[1]+1)/2);l.push(...c.map(v=>v*.5))}}
      const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));G.setAttribute('color',new THREE.Float32BufferAttribute(l,3));m(G,glowM)}
    root.add(g);return g}
  for(const s of sites){cur=newCur();run(s.it,false);s.g=meshes(cur)}
  // lượt 2: dựng ô gần người chơi, chia nhỏ theo thời gian
  const R1=mobile?54:70,R2=R1+24,cd=(g,x,z)=>Math.hypot(Math.max(g.x0-x,0,x-g.x0-CH),Math.max(g.z0-z,0,z-g.z0-CH));let job=null;
  function stream(x,z,ms){const t0=performance.now();for(const g of grid.values())if(g.mesh){const d=cd(g,x,z);if(d>R2){g.mesh.traverse(o=>o.geometry?.dispose());root.remove(g.mesh);g.mesh=null}else if(g.mesh.userData.d)g.mesh.userData.d.visible=d<34}
    for(;;){if(!job){let b=null,m=R1;for(const g of grid.values())if(!g.mesh){const d=cd(g,x,z);if(d<m){m=d;b=g}}if(!b)return;job={g:b,i:0,k:newCur()}}
      cur=job.k;const L=job.g.L;while(job.i<L.length){run(L[job.i++],false);if(performance.now()-t0>ms)return}
      job.g.mesh=meshes(job.k);job=null;if(performance.now()-t0>ms)return}}
  stream(spots.start.x,spots.start.z,420);
  // đèn pha
  const beam=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7,3.8).rotateX(-HP).translate(0,.055,2.5),new THREE.MeshBasicMaterial({...add,color:'#ffe6ae'}),132);beam.frustumCulled=false;beam.count=0;root.add(beam);const O=new THREE.Object3D();
  // ánh sáng
  const hemi=new THREE.HemisphereLight('#ffffff','#a9a8b8',1.7),sun=new THREE.DirectionalLight('#fff3df',2.3);sun.castShadow=true;const sm=mobile?1024:2048,SR=mobile?17:22;sun.shadow.mapSize.set(sm,sm);sun.shadow.radius=3;sun.shadow.normalBias=.04;sun.shadow.bias=-.0004;Object.assign(sun.shadow.camera,{left:-SR,right:SR,top:SR,bottom:-SR,near:1,far:90});root.add(hemi,sun,sun.target);
  const sky=new THREE.Color('#a9dcf5');scene.background=sky;scene.fog=new THREE.Fog('#a9dcf5',42,98);
  // mưa: vệt bám theo người chơi, thêm hạt bắn dưới đất
  const RN_=mobile?500:1000,rp=[],ra=[];for(let i=0;i<RN_;i++){const x=Math.random()*30,y=Math.random()*14,z=Math.random()*30,s=Math.random();if(i%4){rp.push(x,y,z,x,y,z);ra.push(0,s,1,s)}else for(const e of[-1,1]){rp.push(x,0,z,x,0,z);ra.push(2,s,2+e,s)}}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));rg.setAttribute('a',new THREE.Float32BufferAttribute(ra,2));
  const rm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},o:{value:0},c:{value:new THREE.Vector3()},col:{value:new THREE.Color('#dcecff')}},vertexShader:`attribute vec2 a;uniform float t;uniform vec3 c;varying float f;
    void main(){vec3 p=position;f=1.;p.xz=mod(p.xz-c.xz,30.)-15.+c.xz;
    if(a.x>-.5&&a.x<1.5&&(a.x<.5||a.x>.5)&&p.y>=0.&&position.y>0.){p.y=mod(p.y-t*(17.+a.y*6.),14.);p.x+=p.y*.1;if(a.x>.5){p.y+=.62;p.x+=.062;f=.15;}}
    else{float q=fract(t*2.6+a.y),e=a.x-2.;p.x+=e*(.05+.16*q);p.y=.04+abs(e)*.2*sin(q*3.14);f=(1.-q)*.9;}
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:'uniform float o;uniform vec3 col;varying float f;void main(){gl_FragColor=vec4(col,o*f);}'});
  const rainL=new THREE.LineSegments(rg,rm);rainL.frustumCulled=false;rainL.visible=false;rainL.renderOrder=5;root.add(rainL);
  const tf=traffic(root,mobile,fm);
  const room=new THREE.Mesh(new THREE.BufferGeometry(),mat);room.castShadow=true;room.receiveShadow=true;root.add(room);
  function setRoom(ids=[]){const o=fix=newOut();M.makeTranslation(HX,0,HZ);for(const i of ids)FURN[i]?.(-40);fix=null;M.identity();room.geometry.dispose();room.geometry=bufs(o);room.visible=o.p.length>0}setRoom([]);
  // dời hoặc bỏ điểm giao hàng, ve chai lỡ nằm trong vật cản; bỏ bớt cho thưa
  const ok=p=>{for(const r of[0,.35,.7,1.05,1.4])for(let a=0;a<6.2;a+=.785){const x=+(p.x+Math.cos(a)*r).toFixed(2),z=+(p.z+Math.sin(a)*r).toFixed(2);if(!blocked(x,z,.5)&&!KEEP.some(k=>Math.hypot(k[0]-x,k[1]-z)<1.1)&&roadD(x,z)>-.3)return{x,z}}return null};
  const thin=(a,d)=>{const h=new Map(),o=[];for(const q of a){const p=ok(q);if(!p)continue;const i=Math.floor(p.x/d),j=Math.floor(p.z/d);let c=false;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const e of h.get(ok4(i+u,j+v))||[])if(Math.hypot(e.x-p.x,e.z-p.z)<d)c=true;if(c)continue;const k=ok4(i,j);(h.get(k)||h.set(k,[]).get(k)).push(p);o.push(p)}return o};
  // đoạn một chiều chỉ vào hoặc chỉ ra được từ ngoài bản đồ: không đặt điểm giao ở đó
  const reach=f=>{const s=new Set([0]),q=[0];while(q.length){const n=q.pop();for(const e of nodes[n].e){if(e.ext)continue;const m=e.u==n?e.v:e.u;if(e.ow&&(f?e.u:e.v)!=n)continue;if(!s.has(m)){s.add(m);q.push(m)}}}return s},RF=reach(1),RB=reach(0),legal=p=>{const q=nearE(p.x,p.z);return!q||!q.g.e.ow||RF.has(q.g.e.u)&&RB.has(q.g.e.v)};
  const D2=thin(doors.filter(legal),9),L2=thin(litter.map(([x,z])=>({x,z})).filter(legal),2.2),lf=Array(8).fill(2.15),lp=i=>{const a=i/8*2*PI,r=lakeR(LK,a)+lf[i];return{x:+(LK.x+Math.sin(a)*r).toFixed(2),z:+(LK.z+Math.cos(a)*r).toFixed(2)}};for(let k=0;k<12;k++)for(let i=0;i<8;i++){const j=(i+1)%8,p=lp(i),q=lp(j);for(let u=0;u<=1;u+=.04)if(blocked(mix(p.x,q.x,u),mix(p.z,q.z,u),.45)){for(const n of[i,j]){lf[n]+=.25;const c=lp(n);if(blocked(c.x,c.z,.6))lf[n]-=.25}break}}const lap=lf.map((_,i)=>lp(i));
  /* bản đồ nhìn từ trên: nền, công viên, nước, đường theo cấp, tên đường dọc phố */
  const K=mobile?2.2:2.6,mapCanvas=document.createElement('canvas'),mx0=bounds.x0-12,mz0=bounds.z0-12;mapCanvas.width=Math.round((bounds.x1-bounds.x0+24)*K);mapCanvas.height=Math.round((bounds.z1-bounds.z0+24)*K);const toMap=(x,z)=>[(x-mx0)*K,(z-mz0)*K],labels=[];
  {const q=mapCanvas.getContext('2d'),poly=(g,c)=>{q.beginPath();g.forEach(p=>q.lineTo(...toMap(...p)));q.closePath();q.fillStyle=c;q.fill()};q.fillStyle='#eceae4';q.fillRect(0,0,mapCanvas.width,mapCanvas.height);
    parks.forEach(g=>poly(g,'#bfe3b0'));for(const w of water)poly(w.g,'#a5d3e8');poly([[-11,-11],[11,-11],[11,11],[-11,11]].map(p=>loc2(MK,...p)),'#fbdcc0');poly(rect(-79.5,42,-36,70),'#f3e3cf');
    q.lineCap=q.lineJoin='round';const W={p:12,s:8.6,t:7,r:4.6},FC={p:'#ffd98a',s:'#fff0b8',t:'#ffffff',r:'#ffffff'},path=e=>{q.beginPath();e.P.forEach(p=>q.lineTo(...toMap(...p)));q.stroke()},ord=[...edges].sort((a,b)=>CLS.indexOf(b.k)-CLS.indexOf(a.k));
    for(const e of ord){q.strokeStyle=e.k=='p'?'#e0ab4d':'#c9c5bb';q.lineWidth=((e.ring?8:W[e.k])+1.4)*K;path(e)}for(const e of ord){q.strokeStyle=e.ext?'#dedbd3':FC[e.k];q.lineWidth=(e.ring?8:W[e.k])*K;path(e)}
    q.strokeStyle=q.fillStyle='#8a8577';q.lineWidth=1.2;for(const e of edges)if(e.ow&&!e.ext&&!e.ring&&e.len>14)for(let s=e.t0+5;s<e.len-3;s+=22){const p=pos(e,s,{}),a=toMap(p.x-p.tx*2.2,p.z-p.tz*2.2),b=toMap(p.x+p.tx*2.2,p.z+p.tz*2.2),n=[-p.tz,p.tx];q.beginPath();q.moveTo(...a);q.lineTo(...b);q.stroke();q.beginPath();q.moveTo(b[0]+p.tx*3,b[1]+p.tz*3);q.lineTo(b[0]+n[0]*3-p.tx*2,b[1]+n[1]*3-p.tz*2);q.lineTo(b[0]-n[0]*3-p.tx*2,b[1]-n[1]*3-p.tz*2);q.fill()}
    // tên đường đặt dọc theo đoạn dài
    const used=[];for(const n of new Set(edges.map(e=>e.n))){const E1=edges.filter(e=>e.n==n&&!e.ring&&!e.ext).sort((a,b)=>b.len-a.len);if(!E1.length)continue;{const e=E1[0],p=pos(e,e.len/2,{});labels.push({name:n,x:p.x,z:p.z,kind:'street'})}const w0=n.length*(E1[0].k=='p'?6.6:5.6)/K;let cnt=0;
      for(const e of E1){if(cnt>5||cnt&&e.len<w0*.8)break;for(const f of e.len>150?[.2,.5,.8]:e.len>85?[.3,.72]:[.5]){const p=pos(e,e.len*f,{}),c=toMap(p.x,p.z),a=pos(e,Math.max(0,e.len*f-w0/2),{}),b=pos(e,Math.min(e.len,e.len*f+w0/2),{});if(used.some(u=>Math.hypot(u[0]-c[0],u[1]-c[1])<(u[2]==n?150:34)))continue;let r=Math.atan2(b.z-a.z,b.x-a.x);if(r>HP)r-=PI;if(r<-HP)r+=PI;q.save();q.translate(...c);q.rotate(r);q.font=(e.k=='p'?'700 13px ':'600 11px ')+FT;q.textAlign='center';q.textBaseline='middle';q.lineWidth=3.4;q.lineJoin='round';q.strokeStyle='#ffffff';q.strokeText(n,0,.5);q.fillStyle='#4a4740';q.fillText(n,0,.5);q.restore();used.push([...c,n]);cnt++}}}
    for(const[name,x,z]of[['Ngã tư Bảy Hiền',-2,-4],['Chợ Tân Bình',-14,189],['Hẻm trọ',-58,56],['Lăng Cha Cả',RING[0],RING[1]],['Công viên Hoàng Văn Thụ',300,-238]])labels.push({name,x,z,kind:'area'})}
  /* luật đi đường (theo luật của xe máy) */
  const PK='Công viên Hoàng Văn Thụ',RN='Vòng xoay Lăng Cha Cả',inPark=(x,z)=>zones.some(p=>p.park&&inPoly(x,z,p.g));
  function rules(x,z){const q=nearE(x,z);if(!q||q.d>q.g.e.hw+q.g.e.sw+.2){const park=inPark(x,z);return{road:null,name:park?PK:'',dir:null,oneway:false,edge:9,sidewalk:false,zebra:false,junction:false,park}}
    const e=q.g.e,k=e.ow||q.lat>=0?1:-1,on=q.d<=e.hw;return{road:e.i,name:e.ring?RN:e.n,dir:{x:q.g.tx*k,z:q.g.tz*k},oneway:e.ow,edge:q.d/e.hw,sidewalk:!on,zebra:on&&e.zeb.some(s=>Math.abs(s-q.s)<1.5),junction:on&&(junc(e,q.s)||e.ring),park:false}}
  const L1={};function crossed(x0,z0,x1,z1){for(const a of stops){if(a.e.ext||Math.abs(a.x-x1)>9||Math.abs(a.z-z1)>9)continue;const f0=(x0-a.x)*a.tx+(z0-a.z)*a.tz,f1=(x1-a.x)*a.tx+(z1-a.z)*a.tz;if(!(f0<0&&f1>=0&&f0>-3))continue;const l=(z1-a.z)*a.tx-(x1-a.x)*a.tz;if(Math.abs(l)<a.w+.25&&light(a,L1).s=='r')return true}return false}
  /* vạch dừng kế tiếp theo hướng đang chạy */
  function lightAt(x,z,dx,dz){const l=Math.hypot(dx,dz);if(l<1e-3)return null;dx/=l;dz/=l;let nb=null;for(const a of stops){if(a.e.ext||Math.abs(a.x-x)>12||Math.abs(a.z-z)>12||dx*a.tx+dz*a.tz<.6)continue;const f=(a.x-x)*a.tx+(a.z-z)*a.tz;if(f>=0&&f<7&&Math.abs((z-a.z)*a.tx-(x-a.x)*a.tz)<a.w+.25&&(!nb||f<nb[1]))nb=[a,f]}if(nb){const v=light(nb[0]);return{s:v.s,left:v.left,dist:nb[1]}}const q=nearE(x,z,false,dx,dz);if(!q||q.d>q.g.e.hw+q.g.e.sw+.3)return null;let e=q.g.e;const dt=dx*q.g.tx+dz*q.g.tz;if(Math.abs(dt)<.35)return null;let d=dt>0?1:-1;if(e.ow&&d<0)return null;let s=d>0?q.s:e.len-q.s,D=0;
    for(let k=0;k<5&&D<45;k++){const a=e['st'+d];if(a&&!a.e.ext&&a.tr>=s-.05){const r=D+a.tr-s;if(r>45)return null;const v=light(a);return{s:v.s,left:v.left,dist:r}}D+=e.len-s;const n=d>0?e.v:e.u,p=pos(e,d>0?e.len-.05:.05,{}),tx=p.tx*d,tz=p.tz*d;let b=null,m=.45;for(const f of nodes[n].e){if(f===e||f.ext)continue;for(const g of f.ow?[1]:[1,-1]){if((g>0?f.u:f.v)!=n)continue;const o=pos(f,g>0?.05:f.len-.05,{}),c=(o.tx*tx+o.tz*tz)*g;if(c>m){m=c;b=[f,g]}}}if(!b)return null;[e,d]=b;s=0}return null}
  function place(x,z){for(const q of zones)if(!q.park&&inPoly(x,z,q.g)&&corr(x,z)>-.3)return q.n;const q=nearE(x,z);if(q&&q.d<q.g.e.hw+q.g.e.sw+.3)return q.g.e.ring||Math.hypot(x-RING[0],z-RING[1])<14?RN:Math.hypot(x-nodes[0].x,z-nodes[0].z)<13?'Ngã tư Bảy Hiền':q.g.e.n;return inPark(x,z)?PK:q?q.g.e.n:'Tân Bình'}
  /* cập nhật mỗi khung */
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches,A=new THREE.Color(),grey=new THREE.Color('#7f8b9b'),dark=new THREE.Color('#1b2138'),dir=v3(),rt=v3(),up=v3();let lastP=[spots.start.x,spots.start.z],flash=0,tn=6;
  function update(dt,t,{hour=9,rain=0,player={x:0,z:0},rush=0}={}){
    hour=((hour%24)+24)%24;let i=0;while(SKY[i+1][0]<=hour)i++;const a=SKY[i],b=SKY[i+1],k=sst(0,1,(hour-a[0])/(b[0]-a[0])),n=mix(a[7],b[7],k),nl=Math.max(n,rain*.42);
    sky.copy(a[1]).lerp(b[1],k).lerp(A.copy(grey).lerp(dark,n),rain*.8);hemi.color.copy(a[2]).lerp(b[2],k).lerp(A.set('#b9c6da'),rain*.55*(1-n));hemi.groundColor.copy(a[3]).lerp(b[3],k);hemi.intensity=mix(a[4],b[4],k)*(1-.16*rain);sun.color.copy(a[5]).lerp(b[5],k);sun.intensity=mix(a[6],b[6],k)*(1-.78*rain);
    if(rain>.7&&!still&&(tn-=dt)<0){flash=1;tn=9+Math.random()*16}flash=Math.max(0,flash-dt*3.2);hemi.intensity+=flash*.5;
    // nhà chắn giữa camera và nhân vật: cắt ngang cả dãy như nhà búp bê
    {let w=0;const dx=eye.x-player.x,dz=eye.z-player.z,l=Math.hypot(dx,dz);if(l>1&&l<60)for(let d=1;d<l&&!w;d+=.7){const x=player.x+dx*d/l,z=player.z+dz*d/l,y=1+(eye.y-1)*d/l;const b=hitAt(x,z,.55,2.6);if(b&&y<b.h+1)w=1}U.wall.value=clamp(U.wall.value+(w?1:-1)*dt*4,0,1)}
    scene.fog.color.copy(sky);scene.fog.near=mix(42,24,rain);scene.fog.far=mix(98,74,rain);
    U.night.value=nl;U.wet.value=rain;U.pl.value.set(player.x,1,player.z);glowM.opacity=.95*sst(.12,.9,nl);glowM.visible=glowM.opacity>.01;
    // nắng luôn từ phía nam để mặt tiền sáng; đêm là trăng
    if(hour>5.4&&hour<18.8){const u=(hour-5.4)/13.4*PI;dir.set(Math.cos(u)*17,9+15*Math.sin(u),13)}else dir.set(-9,21,12);dir.normalize();
    const px=player.x,pz=player.z-3,tx=2*SR/sm;rt.set(0,1,0).cross(dir).normalize();up.copy(dir).cross(rt);const su=Math.round((px*rt.x+pz*rt.z)/tx)*tx,sv=Math.round((px*up.x+pz*up.z)/tx)*tx,sd=px*dir.x+pz*dir.z;sun.target.position.set(0,0,0).addScaledVector(rt,su).addScaledVector(up,sv).addScaledVector(dir,sd);sun.position.copy(sun.target.position).addScaledVector(dir,42);
    clock+=Math.min(dt,.05);tf.step(Math.min(dt,.05),+rush||0,rain,player);
    sigUp();for(const s of sites){const d=Math.hypot(player.x-s.x,player.z-s.z);s.g.visible=d<s.r+85;if(s.g.userData.d)s.g.userData.d.visible=d<s.r+34}
    stream(player.x,player.z,Math.hypot(player.x-lastP[0],player.z-lastP[1])>25?260:mobile?3:4.5);lastP=[player.x,player.z];
    beam.material.opacity=.5*sst(.15,.8,nl);beam.visible=beam.material.opacity>.01;if(beam.visible){let j=0;for(const v of tf.near){const e=v.ty==4?.6:0;O.position.set(v.x+Math.sin(v.ry)*e,0,v.z+Math.cos(v.ry)*e);O.rotation.set(0,v.ry,0);O.scale.setScalar(e?1.35:1);O.updateMatrix();beam.setMatrixAt(j++,O.matrix)}beam.count=j;beam.instanceMatrix.needsUpdate=true}
    rainL.visible=rain>.03;if(rainL.visible){rm.uniforms.t.value=t%600;rm.uniforms.o.value=.85*rain*(1-.35*n);rm.uniforms.c.value.set(player.x,0,player.z+2)}}
  function setQuality(l){sun.castShadow=!l;tf.setQ(l?.6:1);rg.setDrawRange(0,l?RN_:Infinity)}
  function vehicle(look={}){const o=fix=newOut();M.identity();ride3d(look);fix=null;const g=new THREE.Group(),h=new THREE.Mesh(bufs(o),gm);h.castShadow=true;h.receiveShadow=true;g.add(h);return g}
  ground=newOut();
  return{spots,lap,doors:D2,litter:L2,gates,bounds,mapCanvas,toMap,labels,blocked,rules,crossed,light:lightAt,path:route,place,setRoom,update,hitTraffic:tf.hit,vehicle,setQuality,cutaway:true,setCutaway:v=>{U.cut.value=v?1:0},traffic:tf,stats:()=>({items:itemN,chunks:grid.size,loaded:[...grid.values()].filter(g=>g.mesh).length,atlas:cellY+cellH,groundTris:gN}),net:{nodes,edges,stops,light}}}
return{build};
})();
