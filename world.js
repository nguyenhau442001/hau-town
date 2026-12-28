/* Thế giới: dựng khu Tân Bình low-poly, xe cộ, ngày đêm, mưa.
   Lưới tĩnh gộp theo ô, màu nằm ở đỉnh; bảng hiệu dùng chung một atlas; xe dùng InstancedMesh.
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
let M=new THREE.Matrix4(),fix=null,cast=true,msk=0,chunks={},ground=newOut(),far=newOut(),gl=null;
const L=new THREE.Matrix4(),E=new THREE.Euler(),v3=()=>new THREE.Vector3(),pt=v3(),NO=[0,0,0];
function at(x,z,ry,fn,y=0){const o=M;M=M.clone().multiply(new THREE.Matrix4().makeRotationY(ry||0).setPosition(x,y,z));const r=fn();M=o;return r}
const CH=30,out=(x,y,z)=>{if(fix)return fix;pt.set(x,y,z).applyMatrix4(M);const k=clamp(Math.floor((pt.x+60)/CH),0,3)+'_'+clamp(Math.floor((pt.z+60)/CH),0,3)+(cast?'_c':'_d');return chunks[k]??=newOut()};
const loc=(x,y,z,r)=>{if(r)L.makeRotationFromEuler(E.set(r.rx||0,r.ry||0,r.rz||0,'YXZ'));else L.identity();L.setPosition(x,y,z);return L.premultiply(M)};
function tri(o,a,b,c,ca,cb,cd,g){
  const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z;let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z);if(l<1e-7)return;x/=l;y/=l;z/=l;
  o.p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);o.n.push(x,y,z,x,y,z,x,y,z);o.c.push(...ca,...cb,...cd);o.g.push(...g,...g,...g);o.m.push(msk,msk,msk)}
const quad=(o,a,b,c,d,lo,hi,g)=>{tri(o,a,b,c,lo,lo,hi,g);tri(o,a,c,d,lo,hi,hi,g)};
const BP=Array.from({length:8},v3);
/* hộp: y là đáy. r: {rx,ry,rz, gr: chân tối dần, glow, top: màu mặt trên, bot: có mặt dưới} */
function bx(w,h,d,c,x,y,z,r){
  const m=loc(x,y,z,r),o=out(x,y,z);c=C(c);const lo=r?.gr?c.map(v=>v*r.gr):c,t=r?.top?C(r.top):c,g=r?.glow?C(r.glow):gl||NO;
  for(let i=0;i<8;i++)BP[i].set(i&1?w/2:-w/2,i&2?h:0,i&4?d/2:-d/2).applyMatrix4(m);const[a,b,e,f,a2,b2,e2,f2]=BP;
  quad(o,a2,b2,f2,e2,lo,c,g);quad(o,b,a,e,f,lo,c,g);quad(o,b2,b,f,f2,lo,c,g);quad(o,a,a2,e2,e,lo,c,g);quad(o,e2,f2,f,e,t,t,g);
  if(y>2.2||r?.bot)quad(o,a,b,b2,a2,lo,lo,g)}
/* khối tròn xoay: prof [[r,y]..] từ dưới lên, c2 xen kẽ múi */
function rev(prof,n,c,x,y,z,r){
  const m=loc(x,y,z,r).clone(),o=out(x,y,z),g=r?.glow?C(r.glow):gl||NO,c1=C(c),c2=r?.c2?C(r.c2):c1,P=prof.map(([q,h])=>Array.from({length:n},(_,i)=>v3().set(Math.sin(i/n*2*PI)*q*(r?.sx||1),h,Math.cos(i/n*2*PI)*q*(r?.sz||1)).applyMatrix4(m)));
  for(let j=0;j<prof.length-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n,a=i%2?c1:c2;quad(o,P[j][i],P[j][k],P[j+1][k],P[j+1][i],a,a,g)}}
const cy=(r0,r1,h,c,x,y,z,n=8,r)=>rev([[r0,0],[r1,h],[0,h]],n,c,x,y,z,r);
const icos=[0,1].map(d=>{const g=new THREE.IcosahedronGeometry(1,d);return(g.index?g.toNonIndexed():g).attributes.position.array});
function ball(rx,ry,rz,c,x,y,z,d=0,r){const m=loc(x,y,z,r).clone(),o=out(x,y,z),q=icos[d],g=r?.glow?C(r.glow):gl||NO,hi=C(c),lo=hi.map(v=>v*(r?.gr||.72));
  const s=[v3(),v3(),v3()];for(let i=0;i<q.length;i+=9){const k=[];for(let j=0;j<3;j++){s[j].set(q[i+j*3]*rx,q[i+j*3+1]*ry,q[i+j*3+2]*rz);const f=clamp(q[i+j*3+1]*.6+.6,0,1);k.push(hi.map((v,e)=>mix(lo[e],v,f)));s[j].applyMatrix4(m)}tri(o,s[0],s[1],s[2],...k,g)}}
function geo(G,c,x,y,z,r){const m=loc(x,y,z,r).clone(),o=out(x,y,z),q=(G.index?G.toNonIndexed():G).attributes.position.array,g=r?.glow?C(r.glow):NO;c=C(c);for(let i=0;i<q.length;i+=9)tri(o,v3().fromArray(q,i).applyMatrix4(m),v3().fromArray(q,i+3).applyMatrix4(m),v3().fromArray(q,i+6).applyMatrix4(m),c,c,c,g)}
function rod(a,b,w,c){ // thanh nối hai điểm, 3 mặt
  const o=out((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),A=v3().fromArray(a),B=v3().fromArray(b),T=B.clone().sub(A).normalize(),X=v3().set(0,1,0);if(Math.abs(T.y)>.9)X.set(1,0,0);X.cross(T).normalize();const Y=T.clone().cross(X);c=C(c);
  const R=[A,B].map(p=>[0,1,2].map(i=>p.clone().addScaledVector(X,Math.sin(i*2.094)*w).addScaledVector(Y,Math.cos(i*2.094)*w).applyMatrix4(M)));
  for(let i=0;i<3;i++){const k=(i+1)%3;quad(o,R[0][k],R[0][i],R[1][i],R[1][k],c,c,NO)}}
const flat=(x0,z0,x1,z1,c,y=0,o=ground,g=NO)=>{c=C(c);const q=(x,z)=>v3().set(x,y,z).applyMatrix4(M);quad(o,q(x0,z1),q(x1,z1),q(x1,z0),q(x0,z0),c,c,g)};
const soft=f=>{const o=cast;cast=false;f();cast=o};
function bufs(o){const g=new THREE.BufferGeometry(),f=(k,a,s,T,n)=>{const q=new T(a.length);for(let i=0;i<a.length;i++)q[i]=n?Math.round(clamp(a[i],-1,1)*n):a[i];g.setAttribute(k,new THREE.BufferAttribute(q,s,!!n))};
  f('position',o.p,3,Float32Array);f('normal',o.n,3,Int8Array,127);f('color',o.c,3,Uint16Array,65535);f('glow',o.g,3,Uint8Array,255);return g}

/* ---------- bảng hiệu: một atlas ---------- */
const AT=2048;let atlas,sg,cells,cellX,cellY,cellH,jobs;
function cell(key,w,h,fn){if(cells[key])return cells[key];if(cellX+w>AT){cellX=0;cellY+=cellH;cellH=0}if(cellY+h>AT){console.warn('atlas đầy',key);return Object.values(cells)[0]}
  const x=cellX,y=cellY;cellX+=w;cellH=Math.max(cellH,h);jobs.push([x,y,w,h,fn]);return cells[key]=[(x+1)/AT,1-(y+h-1)/AT,(x+w-1)/AT,1-(y+1)/AT]}
function paint(a,js){const q=a.image.getContext('2d');for(const[x,y,w,h,f]of js){q.save();q.beginPath();q.rect(x,y,w,h);q.clip();q.translate(x,y);f(q,w,h);q.restore()}a.needsUpdate=true}
const FT='"Baloo 2","Trebuchet MS",system-ui,sans-serif';
const txt=(q,s,x,y,sz,c,mw,wt=700)=>{q.font=wt+' '+sz+'px '+FT;q.fillStyle=c;q.textAlign='center';q.textBaseline='middle';q.fillText(s,x,y+sz*.05,mw)};
const hSign=(t,bg,fg,sub)=>cell('h'+t+bg,400,96,(q,w,h)=>{q.fillStyle=bg;q.fillRect(0,0,w,h);q.strokeStyle=fg;q.globalAlpha=.55;q.lineWidth=3;q.strokeRect(6,6,w-12,h-12);q.globalAlpha=1;txt(q,t,w/2,sub?h*.4:h*.52,sub?56:66,fg,w-34);if(sub)txt(q,sub,w/2,h*.79,21,fg,w-40,500)});
const vSign=(t,bg,fg)=>cell('v'+t+bg,110,240,(q,w,h)=>{q.fillStyle=bg;q.fillRect(0,0,w,h);q.strokeStyle=fg;q.lineWidth=4;q.strokeRect(6,6,w-12,h-12);const a=t.split(' '),n=a.length;a.forEach((s,i)=>txt(q,s,w/2,h*(i+.5)/n*.84+h*.08,Math.min(56,200/n),fg,w-22))});
function plate(uv,w,h,x,y,z,r){ // y là tâm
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
// chỗ đứng của NPC, chiếu trong phòng, điểm xuất phát: không đặt đồ quanh đây
const KEEP=[[-34,21],[-15,22],[-30,31],[-36,-18],[14,-6.8],[7,-7],[14,6.8],[-24,-18],[-40,17.5,1],[-37,22,1.2]];
let boxes,doors,litter,trees,roofs;
const block=(x0,z0,x1,z1,h=0)=>{const a=v3().set(x0,0,z0).applyMatrix4(M),b=v3().set(x1,0,z1).applyMatrix4(M);boxes.push({x0:Math.min(a.x,b.x),x1:Math.max(a.x,b.x),z0:Math.min(a.z,b.z),z1:Math.max(a.z,b.z),h})};
const bc=(x,z,w,d,h=0)=>block(x-w/2,z-d/2,x+w/2,z+d/2,h);
const freeAt=(x,z,r=.7)=>{pt.set(x,0,z).applyMatrix4(M);const X=pt.x,Z=pt.z;return!KEEP.some(k=>Math.hypot(k[0]-X,k[1]-Z)<(k[2]||1.5)+r)};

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
function tree(x,z,s=1,sq){if(!freeAt(x,z,.1))return;trees.push([x,z]);if(sq)flat(x-.55,z-.45,x+.55,z+.45,'#8a6a4c',.014);cy(.17*s,.11*s,2.6*s,'#8b6b52',x,0,z,6);const l=pick(LEAF);ball(1.15*s,.95*s,1.05*s,l,x,3.5*s,z,1);ball(.8*s,.7*s,.8*s,pick(LEAF),x+.75*s,3.1*s,z+.25*s,1);ball(.8*s,.65*s,.75*s,l,x-.75*s,3.2*s,z-.2*s,1);ball(.65*s,.6*s,.65*s,pick(LEAF),x+.1*s,4.25*s,z,1);bc(x,z,.4,.4)}
function palm(x,z,s=1){trees.push([x,z]);cy(.16,.1,3.4*s,'#9b8468',x,0,z,6);for(let i=0;i<8;i++){const a=i*PI/4;bx(.34,.04,1.2*s,'#5fa04f',x+Math.sin(a)*.55*s,3.45*s,z+Math.cos(a)*.55*s,{ry:a,rx:-.15,bot:1});bx(.24,.04,.95*s,'#4f8f45',x+Math.sin(a)*1.45*s,3.28*s,z+Math.cos(a)*1.45*s,{ry:a,rx:.6,bot:1})}bc(x,z,.4,.4)}
function chick(x,z,a){at(x,z,a,()=>{ball(.13,.12,.17,'#fff6e0',0,.17,0);ball(.07,.08,.07,'#fff6e0',0,.32,.13);bx(.03,.05,.05,'#d8362b',0,.38,.13);bx(.03,.03,.05,'#f0a020',0,.3,.2);bx(.05,.1,.06,'#a8623a',0,.2,-.17)})}
const crate=(x,z,c,y=0,s=1)=>bx(.5*s,.3*s,.38*s,c||pick(['#c79a62','#3f74c4','#d8362b','#b98850']),x,y,z,{ry:rr(-.1,.1)});

/* ---------- nhà ống ---------- */
function win(x,y,z,w,h,fr,ry){const lit=rnd()<.62?pick(LIT):0;const s=Math.sin(ry||0)*.045,c=Math.cos(ry||0)*.045;soft(()=>{bx(w+.16,h+.16,.07,fr,x,y-.08,z,{ry});bx(w,h,.02,pick(['#6d92b4','#7ea4c2','#58809f']),x+s,y,z+c,{ry,glow:lit});bx(.05,h,.02,fr,x+s*1.4,y,z+c*1.4,{ry});bx(w,.05,.02,fr,x+s*1.4,y+h*.55,z+c*1.4,{ry})})}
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
function house(x,z,ry,w,d,fl,o={}){at(x,z,ry,()=>{
  const wall=o.wall||pick(WALL),tr=pick(TRIM),ac=pick(ACC),g=2.95,F=2.55,H=g+(fl-1)*F,sh=o.shop;
  roofs.push([M.clone(),w,d,wall]);block(-w/2,-d,w/2,0,H+.4);
  if(o.door!==0)doors.push(v3().set(0,0,1.05).applyMatrix4(M));
  // tầng trệt khoét vào 1.4
  bx(w,g,d-1.4,shade(wall,.96),0,0,-d/2-.7,{gr:.8});for(const s of[-1,1])bx(.2,g,1.4,wall,s*(w/2-.1),0,-.7,{gr:.8});bx(w,.42,1.4,tr,0,g-.42,-.7);flat(-w/2,-d,w/2,0,'#cdb9a0',.02);
  if(sh){bx(w-.4,2.4,.04,'#f1dfbd',0,.05,-1.38,{glow:'#c98a3e'});gl=rgb('#3a2510');soft(()=>o.fill?o.fill():goods(sh[0],w));gl=null;
    const a=o.aw||pick([[sh[1],'#ffffff'],['#e8573f','#fff3dc'],['#2f8f97','#ffffff'],['#3f74c4','#ffffff'],['#f0a93a','#fff6dc']]);if(!o.aw&&rnd()<.25)tin(w-.1,0,2.72,0,pick(['#8fa3b0','#5f8fa8','#b06a52']));else awn(w-.1,0,2.72,0,...a);
    const sw=w-.24,sH=Math.min(.95,sw/4.17);board(hSign(...sh),sw,sH,0,g+.22+sH/2,.17,sh[1])}
  else{ // nhà ở: cửa kéo hoặc cửa gỗ
    const c=pick(['#5d8aa8','#4f8f7b','#a86a4a','#8b98a6','#7d6a9a']);if(rnd()<.6){const n=Math.round((w-.5)/.2);bx(w-.4,2.4,.06,shade(c,.55),0,.05,-.55,{glow:rnd()<.5?'#5a3c18':0});for(let i=0;i<n;i++)bx(.1,2.4,.05,c,-w/2+.3+i*(w-.5)/n+.05,.05,-.48);bx(w-.4,.07,.08,shade(c,1.2),0,1.2,-.45)}
    else{bx(w-.4,2.45,.06,shade(wall,.85),0,.02,-.55);bx(1.05,2.1,.08,'#8a5538',-w*.2,.05,-.5);bx(.42,.8,.04,'#6e4029',-w*.2-.24,1.1,-.45);bx(.42,.8,.04,'#6e4029',-w*.2+.24,1.1,-.45);win(w*.24,1.05,-.5,.8,.95,tr)}
    bx(.24,.34,.05,'#2f6fb0',w/2-.1,1.75,.01);if(rnd()<.6)tin(w-.1,0,2.72,0,pick(['#8fa3b0','#7ba0ad','#b06a52','#6d9a80']),.95);bx(w-.3,.1,.5,'#d9cdb9',0,0,.15);if(rnd()<.8){pot(-w/2+.3,.35,0,1.1);if(rnd()<.6)pot(w/2-.3,.35,0,1)}}
  // các tầng trên
  if(fl>1)bx(w,H-g,d,wall,0,g,-d/2,{gr:.94});
  for(let i=1;i<fl;i++){const y=g+(i-1)*F,s1=i==1&&sh,bal=s1?0:rnd()<.72,rc=pick(['#ffffff','#3d4658','#6e8f9c','#c08a3e']);bx(w+.06,.13,d+.06,i%2?tr:shade(wall,.8),0,y-.06,-d/2);
    const up=s1?1.22:.55,wh=s1?1.0:1.35;
    if(bal){bx(w-.08,.14,.85,tr,0,y-.02,.42,{bot:1});rail(w-.12,.85,y+.12,rnd()<.25,rc);const s=rnd()<.5?-1:1;win(s*w*.2,y+.14,.0,.95,1.85,shade(ac,1.1));win(-s*w*.25,y+.75,.0,.7,1,tr);
      if(rnd()<.6)for(let k=0;k<3;k++)pot(-w/2+.35+k*.42,.6,y+.12,.75);if(rnd()<.4){soft(()=>rod([-w/2+.1,y+1.9,.5],[w/2-.1,y+1.9,.5],.012,'#dddddd'));for(let k=0;k<3;k++)shirt(-w*.25+k*w*.27,y+1.88,.5,pick(FAB))}}
    else{win(-w*.23,y+up,0,.85,wh,tr);win(w*.23,y+up,0,.85,wh,tr);bx(w-.3,.07,.4,ac,0,y+up+wh+.14,.18,{rx:.2,bot:1})}
    if(rnd()<.45){const q=(rnd()<.5?-1:1)*(w/2-.45),Y=y+(bal?1.75:s1?1.15:.2);bx(.62,.42,.26,'#e8ebee',q,Y,.14,{bot:1});soft(()=>bx(.34,.32,.02,'#8b949e',q-.08,Y+.05,.28))}
    if(o.back!==0){win(-w*.22,y+.75,-d,.7,.9,tr,PI);win(w*.24,y+.75,-d,.7,.9,tr,PI)}
    if(o.sides)for(const s of[-1,1])for(let k=0;k<(d>6?2:1);k++)win(s*w/2,y+.7,-d*(k+.8)/(d>6?2.4:1.8),.8,1,tr,s*HP)}
  if(o.back!==0){win(-w*.2,1,-d,.7,.9,tr,PI);bx(.85,1.95,.08,'#7d5a44',w*.22,0,-d-.02)}
  if(sh&&fl>2&&rnd()<.6){const X=(rnd()<.5?-1:1)*(w/2-.28);bx(.12,1.72,.72,sh[1],X,g+F*.5+.1,.5,{bot:1});const u=vSign(sh[0],sh[1],sh[2]);plate(u,.7,1.6,X+.075,g+F*.5+.96,.5,{ry:HP});plate(u,.7,1.6,X-.075,g+F*.5+.96,.5,{ry:-HP})}
  if(rnd()<.3){rod([w/2-.2,g+.6,0],[w/2-.2,g+1.5,.75],.022,'#d9c48a');plate(cells.flag,.7,.47,w/2-.18,g+1.18,.62,{ry:HP});plate(cells.flag,.7,.47,w/2-.22,g+1.18,.62,{ry:-HP})}
  // mái: tường chắn, bồn nước, mái tôn, cây
  const rf=pick(['#c9b8a2','#d6c8b4','#bfae9b','#c47a5c']);for(const s of[-1,1]){bx(.12,.5,d,tr,s*(w/2-.06),H,-d/2);bx(w,.5,.12,tr,0,H,s>0?-.06:-d+.06)}bx(w-.2,.04,d-.2,rf,0,H,-d/2);
  if(d>5&&rnd()<.6){bx(w*.75,1.9,d*.32,shade(wall,.92),0,H,-d*.72,{gr:.9});bx(w*.85,.07,d*.4,pick(['#8fa3b0','#b7614a','#7ba0ad']),0,H+1.92,-d*.72,{rx:.1})}
  const tx=rr(-.18,.18)*w,tz=-d*.28;for(const s of[-1,1])bx(.08,.5,.5,'#6c7480',tx+s*.42,H,tz);if(rnd()<.65)rev([[0,-.62],[.36,-.6],[.42,-.5],[.42,.5],[.36,.6],[0,.62]],10,'#d5dce3',tx,H+.88,tz,{rz:-HP});else cy(.45,.42,.95,'#3a78c2',tx,H+.45,tz,10);
  if(rnd()<.7)for(let i=0;i<4;i++)pot(-w/2+.4+i*(w-.8)/3,-.45,H,.95);if(rnd()<.35)for(const[a,b]of[[[0,0],[0,1.6]],[[-.4,1.5],[.4,1.5]],[[-.3,1.3],[.3,1.3]]])rod([w*.3+a[0],H+a[1],-d*.5],[w*.3+b[0],H+b[1],-d*.5],.02,'#98a0ab')
})}
/* nhà cấp bốn trong hẻm */
function low(x,z,ry,w,d,o={}){at(x,z,ry,()=>{const wall=o.wall||pick(WALL),tr=pick(TRIM),h=2.65,r=pick(['#a9563f','#8fa3b0','#5f8fa8','#b9684a','#7ba08a']);roofs.push([M.clone(),w,d,r]);block(-w/2,-d,w/2,0,3.3);
  doors.push(v3().set(0,0,1.15).applyMatrix4(M));bx(w,h,d,wall,0,0,-d/2,{gr:.74});bx(w+.02,.5,d+.02,shade(wall,.62),0,0,-d/2);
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
let halos;const lamp=(x,y,z,r,c=[1,.78,.42])=>halos.push([x,y,z,r,c]);
function pole(x,z,ry,arm){at(x,z,ry,()=>{cy(.15,.11,6.6,'#a9a69d',0,0,0,7);bx(1.5,.09,.1,'#6f6a62',0,5.95,0);bx(1.2,.09,.1,'#6f6a62',0,5.4,0);for(let i=0;i<4;i++)cy(.05,.04,.14,'#7a3f30',-.6+i*.4,6.04,0,5);bx(.36,.5,.26,'#8f9aa3',0,2.6,.2,{bot:1});bx(.3,.36,.2,'#c9cdd0',0,1.75,.18,{bot:1});
  soft(()=>{for(let k=0;k<4;k++){const r=.24+k*.045,q=[];for(let i=0;i<=8;i++){const a=i/8*2*PI;q.push([Math.cos(a)*r+(k%2?.13:-.12),4.65+k*.11+Math.sin(a)*r,.16+k*.025])}for(let i=0;i<8;i++)rod(q[i],q[i+1],.017,k%2?'#23252e':'#3a3d48')}});bc(0,0,.34,.34)});
  if(arm){const ax=Math.sin(ry)*1.7,az=Math.cos(ry)*1.7;rod([x,5.0,z],[x+ax,5.35,z+az],.045,'#8d95a0');bx(.32,.12,.5,'#6f7884',x+ax,5.28,z+az,{ry});bx(.24,.05,.4,'#fff4d0',x+ax,5.23,z+az,{ry,bot:1,glow:'#ffe2a0'});lamp(x+ax,5.2,z+az,4.6)}}
function wires(a,b,n=8){soft(()=>{for(let k=0;k<n;k++){const o=(k%4-1.5)*.38,y=k<4?6.12:5.42-(k-4)*.13,s=rr(.25,.6)+(k>3?.2:0),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l*o,nz=dx/l*o;let q=null;for(let i=0;i<=8;i++){const u=i/8,p=[a[0]+dx*u+nx,y-s*4*u*(1-u),a[1]+dz*u+nz];if(q)rod(q,p,k>4?.019:.012,'#262a35');q=p}}})}

/* ---------- dựng phố ---------- */
function cityGround(){
  const tiles=(x0,z0,x1,z1,s,c,j=.06,y=0)=>{for(let x=x0;x<x1-.01;x+=s)for(let z=z0;z<z1-.01;z+=s)flat(x,z,Math.min(x1,x+s),Math.min(z1,z+s),shade(c[(Math.round((x-x0)/s)+Math.round((z-z0)/s))&1],1+rr(-j,j)),y)};
  flat(-130,-120,130,120,'#8f9a86',-.06);
  const A=['#5d6270','#595e6c'];tiles(-100,-5,100,5,5,A,.035);tiles(-5,-100,5,-5,5,A,.035);tiles(-5,5,5,100,5,A,.035);
  // vỉa hè lát gạch
  const S=['#d9c7ab','#cdb99c'];for(const s of[-1,1])for(const e of[-1,1]){tiles(s>0?5:-66,e>0?5:-8.5,s>0?66:-5,e>0?8.5:-5,1.17,S,.05);tiles(s>0?5:-8.5,e>0?8.5:-60,s>0?8.5:-5,e>0?60:-8.5,1.17,S,.05)}
  for(const s of[-1,1])for(const e of[-1,1]){const k='#f2ead8';flat(s>0?8:-66,e*5-.1,s>0?66:-8,e*5+.1,k,.012);flat(s*5-.1,e>0?8:-60,s*5+.1,e>0?60:-8,k,.012)}
  // vạch sơn
  const wh='#eef0ee',ye='#f1c64a';for(const s of[-1,1]){for(let x=10;x<64;x+=2.6){flat(s*x-.7,-2.27,s*x+.7,-2.15,wh,.012);flat(s*x-.7,2.15,s*x+.7,2.27,wh,.012);if(x<58){flat(-2.27,s*x-.7,-2.15,s*x+.7,wh,.012);flat(2.15,s*x-.7,2.27,s*x+.7,wh,.012)}}
    for(const o of[-.13,.13]){flat(s>0?9:-64,o-.05,s>0?64:-9,o+.05,ye,.012);flat(o-.05,s>0?9:-58,o+.05,s>0?58:-9,ye,.012)}
    for(let i=0;i<10;i++){const p=-4.6+i*1.02;flat(s*6.5-1.15,p-.27,s*6.5+1.15,p+.27,wh,.013);flat(p-.27,s*6.5-1.15,p+.27,s*6.5+1.15,wh,.013)}
    flat(s*8.5-.17,s>0?-4.9:.15,s*8.5+.17,s>0?-.15:4.9,wh,.013);flat(s>0?.15:-4.9,s*8.5-.17,s>0?4.9:-.15,s*8.5+.17,wh,.013)}
  // hố ga, vết vá
  for(const[x,z]of[[-20,2.2],[25,-3],[2.5,-24],[-3,30],[40,1.8],[-43,-2.6]]){const o=fix;fix=ground;rev([[.42,.014],[0,.014]],10,'#474b57',x,0,z);fix=o;flat(x+2,z-.7,x+4.6,z+.5,'#50545f',.008)}
  // sân chợ, hẻm, sân chung
  tiles(-45.5,-24,-16.7,-8.5,1.45,['#dcb9a0','#d2a98d'],.06);tiles(-45.5,-41,-43,-24,1.25,['#bdb6a8','#b3ab9d']);tiles(-19,-41,-16.7,-24,1.15,['#bdb6a8','#b3ab9d']);tiles(-43,-41,-19,-36,1.25,['#bdb6a8','#b3ab9d']);
  tiles(-34,8.5,-28,19,1,['#cbbfab','#c6b9a4'],.05);tiles(-52,19,-8.5,26,.875,['#cbbfab','#c6b9a4'],.05);tiles(-52,26,-12.5,42,1.6,['#c5b08d','#c1ab87'],.05);
  flat(-31.18,8.6,-30.82,19.4,'#9a9184',.012);flat(-52,22.35,-8.5,22.65,'#9a9184',.012);for(let x=-51;x<-9;x+=1.1)flat(x,22.4,x+.06,22.6,'#6f685e',.016);
  {const o=fix;fix=ground;for(const[x,z,w,d]of[[-49,28,6,3.6],[-44,35,8,6],[-31,37,9,4],[-20,33,7,7],[-18,39.5,8,4],[-49,40,5,3]])rev([[1,.013],[0,.013]],11,'#93b566',x,0,z,{sx:w/2,sz:d/2});fix=o}
  // vẽ phấn nhảy lò cò, vá xi măng, vũng nước
  {const w='#f7f2e4',p='#f3a6bd';[[0,0],[0,1],[-.5,2],[.5,2],[0,3],[-.5,4],[.5,4],[0,5]].forEach(([a,b],i)=>{const x=-25.6+b*.62,z=23.9+a*.62,k=i%2?p:w;flat(x-.29,z-.29,x+.29,z-.24,k,.016);flat(x-.29,z+.24,x+.29,z+.29,k,.016);flat(x-.29,z-.29,x-.24,z+.29,k,.016);flat(x+.24,z-.29,x+.29,z+.29,k,.016)});
  for(const[x,z,a,b]of[[-45,21.4,2.2,1.2],[-39.8,24,1.5,1.8],[-29.6,20.8,2.4,1],[-18.6,23.8,2,1.3],[-31.9,14.6,1.1,2]])flat(x-a/2,z-b/2,x+a/2,z+b/2,'#b7ab98',.008);
  const o=fix;fix=ground;for(const[x,z,a]of[[-42.4,23.4,.9],[-20.6,21.7,.7],[-29.4,17.4,.6],[-47.6,24.4,.6]])rev([[1,.014],[0,.014]],12,'#8fa9b8',x,0,z,{sx:a,sz:a*.6});fix=o}
  flat(-60,42.3,-8.5,56,'#8fae62',-.02)}
function market(){
  // nhà lồng chợ Tân Bình: hàng vòm, bảng lớn, mái ngói, tháp đồng hồ
  const cr='#f6dc9b',wh='#fff7e4',tl='#c4573b';block(-43,-36,-19,-24,7);roofs.push([new THREE.Matrix4().setPosition(-31,0,-24),24,12,tl]);
  at(-31,-24,0,()=>{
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
    const hip=(w,d,h,y,z,iw,c)=>{const a=[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]],b=[[-iw/2,h,.01+d*.14],[iw/2,h,.01+d*.14],[iw/2,h,-d*.14],[-iw/2,h,-d*.14]],o=out(0,y,z),q=P=>v3().set(P[0],P[1]+y,P[2]+z).applyMatrix4(M),lo=shade(c,.86),hi=C(c);for(let i=0;i<4;i++)quad(o,q(a[i]),q(a[(i+1)%4]),q(b[(i+1)%4]),q(b[i]),lo,hi,NO);quad(o,...b.map(q),hi,hi,NO)};
    hip(25.4,12.6,1.5,4.78,-6,19,tl);bx(18.4,.9,3.6,wh,0,6.1,-6);for(let i=0;i<9;i++)bx(1.5,.5,3.66,'#4f7f86',-8+i*2,6.3,-6,{glow:'#c98a3e'});hip(20,5,1.3,7,-6,16.5,tl);
    soft(()=>{for(let i=0;i<24;i++)bx(.08,.05,4.2,shade(tl,.8),-11.5+i,5.45,-2,{rx:.34})});
    bx(4.6,3.6,2.4,cr,0,4.7,-1.4);bx(5,.25,2.8,wh,0,8.3,-1.4);plate(cells.clock,1.9,1.9,0,6.2,-.18);hip(5.4,3.2,1.6,8.55,-1.4,.6,tl)});
  // cổng vào chợ
  for(const x of[-35.2,-26.8]){bx(.5,3.3,.5,cr,x,0,-9.1,{gr:.8});bx(.7,.25,.7,'#b85a3d',x,0,-9.1);bc(x,-9.1,.6,.6)}bx(9.2,.95,.24,'#b3241f',-31,3.2,-9.1,{bot:1});bx(9.6,.14,.5,'#c4573b',-31,4.15,-9.1);plate(cells.gate,8.9,.83,-31,3.675,-8.965);for(let i=0;i<9;i++)bx(.12,.12,.12,'#ffe7a0',-34.6+i*.9,3.02,-9,{bot:1,glow:'#ffd06a'});
  // sạp
  clothStall(-36.2,-20.6,'#d8364f','#fff3dc');clothStall(-41.2,-20.6,'#3f74c4','#ffffff');clothStall(-42.2,-14.6,'#2f8f97','#fff3dc');clothStall(-37.4,-13.8,'#a95fb5','#ffffff');
  fruitStall(-30.4,-20.8,'#f2a23a','#fff3dc',hSign('Trái cây','#2f8a46','#fff7c9'));tubStall(-24.2,-20.6,'#3f8fd0','#ffffff');fruitStall(-19.4,-20.7,'#e8573f','#fff3dc');fruitStall(-24.6,-13.4,'#58a873','#fff3dc',hSign('Rau sạch','#4c8a45','#ffffff'));
  cart(-19.6,-14.2,0,hSign(...SHOP[2]),'#f3b229','#e8573f','#ffd23f');cart(-37.6,-10.3,0,hSign('Nước mía','#6aa52f','#ffffff'),'#6aa52f','#6aa52f','#ffffff');table(-40.4,-10.2,'#d8362b');table(-41.8,-11.2,'#3f74c4');bc(-41,-10.6,2.6,1.9);
  for(let i=0;i<6;i++)parked(-24.8+i*.95,-9.9,PI+rr(-.08,.08));
  for(const[x,z]of[[-44.6,-19],[-17.4,-17.4],[-44.8,-10]]){crate(x,z);crate(x,z,0,.3,.9);bc(x,z,.6,.5)}tree(-44.4,-12.6,1);tree(-17.6,-11.2,.95);
  for(const[x,z]of[[-42,-40.2],[-33,-40.3],[-25,-40.3]]){bx(.8,.95,.7,'#3f8a5a',x,0,z);bx(.86,.1,.76,'#2f6f47',x,.95,z);bc(x,z,.86,.76)}for(let i=0;i<4;i++)crate(-29.5+i*.62,-36.4);bc(-28.6,-36.4,2.6,.5);
  // dây bóng đèn qua sân chợ
  soft(()=>{for(const z of[-12,-16.8,-22.4]){let q=null;for(let i=0;i<=14;i++){const u=i/14,p=[-44+27*u,4.1-3*u*(1-u)+(i%7==0?.35:0),z];if(q)rod(q,p,.014,'#2b2f3a');if(i&&i<14)ball(.09,.11,.09,'#fff3cf',p[0],p[1]-.1,z,0,{glow:'#ffd98a'});q=p}}});lamp(-31,3.2,-15.5,8,[.75,.5,.24]);lamp(-22,3,-15,5,[.7,.46,.22]);lamp(-39.5,3,-16,5.5,[.7,.46,.22]);
  litter.push([-33.6,-22.8],[-27.6,-22.9],[-39,-17.2],[-33,-12.4],[-28,-16],[-21.6,-16.4],[-30.2,-10.8],[-44,-27],[-44.2,-33],[-38,-38.4],[-30,-38.6],[-21.5,-38.2],[-18,-31],[-40.4,-12.6]);
  doors.push(...[[-39,-22.6],[-33.4,-19.6],[-27.3,-19.4],[-21.8,-18.2],[-34.6,-12.6],[-27.6,-12.6],[-44.2,-30],[-35,-39],[-24,-39],[-17.9,-27],[-22,-15.6]].map(([x,z])=>({x,z})))}
function hem(){
  low(-50.2,19,0,3.6,4);low(-46.6,19,0,3.5,4,{sh:shopOf('Tạp hóa')});low(-43.75,19,0,2.1,4,{bare:1});low(-35.7,19,0,3.3,4);
  low(-26,19,0,3.9,4);low(-22.1,19,0,3.8,4,{sh:shopOf('Hớt tóc')});low(-18.2,19,0,3.9,4);low(-14.2,19,0,4,4,{sh:shopOf('Bún bò')});low(-10.4,19,0,3.5,4);
  // lối vào hẻm
  for(const x of[-33.8,-28.2]){cy(.09,.09,3.1,'#7e8793',x,0,8.9,6);bc(x,8.9,.24,.24)}bx(5.8,.72,.1,'#21518f',-31,2.95,8.9,{bot:1});plate(cells.hem,5.6,.62,-31,3.31,8.83,{ry:PI});plate(cells.hem,5.6,.62,-31,3.31,8.965);
  pot(-33.5,11,0,1.2);pot(-33.5,12.1,0,1);pot(-28.5,15,0,1.3);bc(-33.5,11.5,.6,1.6);bc(-28.5,15,.6,.6);parked(-28.65,12.2,PI,{c:'#3f74c4'});
  // phòng trọ mở mặt trước
  const X=-40,wl='#bfe0d2';bx(5.1,2.5,.14,wl,X,0,14.98,{gr:.86});for(const s of[-1,1]){bx(.14,2.5,4,wl,X+s*2.5,0,17,{gr:.86});bx(.2,.1,4.1,'#ffffff',X+s*2.5,2.5,17)}bx(5.2,.1,.2,'#ffffff',X,2.5,14.98);
  for(let i=0;i<8;i++)for(let j=0;j<6;j++)flat(X-2.43+i*.6075,15.05+j*.66,X-2.43+(i+1)*.6075,15.05+(j+1)*.66,(i+j)%2?'#f3e6cf':'#d9a382',.018);flat(X-2.5,19.01,X+2.5,19.2,'#b0876a',.02);
  bx(1.15,1,.06,'#ffffff',X+.3,1.25,15.07);bx(.95,.8,.03,'#8fc6ea',X+.3,1.35,15.1,{glow:'#24407c'});bx(.05,.8,.04,'#ffffff',X+.3,1.35,15.12);
  bx(.9,.02,.55,'#c8433a',X,.02,18.6);bx(.12,.16,.12,'#fff0c0',X-.2,2.25,15.2,{glow:'#ffd98a'});lamp(X,2.1,17,3.4,[.8,.56,.28]);
  block(X-2.6,14.7,X+2.6,16.05,2.5);block(X-2.6,15,X-2.42,19);block(X+2.42,15,X+2.6,19);roofs.push([new THREE.Matrix4().setPosition(X,0,19),5,4,'#ffd23f']);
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
  row('e',15,43,-52.2,4.6,[],{f0:1,f1:2,pShop:.1,sides:0});row('e',26.4,43,-8.5,3.9,[],{f0:2,f1:3,pShop:.6});
  pole(-41.8,26.3,PI,0);pole(-27.2,26.3,PI,0);pole(-34.6,9.9,0,0);wires([-51.5,26.3],[-41.8,26.3],3);wires([-41.8,26.3],[-27.2,26.3],3);wires([-27.2,26.3],[-10,26.3],3);
  for(const x of[-41.8,-27.2]){rod([x,4.2,26.3],[x,4.5,25.1],.04,'#8d95a0');bx(.26,.1,.36,'#fff4d0',x,4.4,25.05,{bot:1,glow:'#ffe2a0'});lamp(x,4.35,25.05,4.6)}lamp(-15,3,24,4,[.8,.6,.32]);
  for(const s of[-1,1])rev([[.08,0],[.12,.25],[.32,.55]],8,'#9aa3ad',-27.2+s*.2,4.9,26.3,{rz:-s*1.3,rx:.2}); // loa phường
  litter.push([-49,23.6],[-46,21.4],[-43,24.8],[-38.6,25.2],[-31,24.6],[-27.8,21],[-23.4,24.8],[-19.6,21.2],[-17.4,25.2],[-12,24.2],[-31.6,16],[-29.6,10.8],[-46.8,31.6],[-40,31.4],[-34.4,33],[-28.4,34.4],[-22.6,33],[-19,31.6],[-37.2,37],[-43.6,39.6],[-26.4,39.8]);
  doors.push(...[[-31,13],[-34.6,30.2],[-22.8,31.4],[-41.4,37],[-16.2,36.4]].map(([x,z])=>({x,z})))}
function streets(){
  const bikeShop={w:5,fl:3,door:0,shop:['Sửa xe','#1f3f8f','#ffd23f','Thay nhớt, vá ruột'],aw:['#3f74c4','#ffd23f'],fill(){bx(4.2,.05,.4,'#8b98a6',0,1.55,-1.2);for(let i=0;i<9;i++)bx(.26,.34,.24,pick(GOODS),-1.9+i*.47,1.6,-1.2);for(let i=0;i<3;i++)rev([[.18,-.07],[.32,-.07],[.32,.07],[.18,.07]],10,'#23252e',-1.7+i*.5,.95,-1.28,{rx:HP});bx(.9,.8,.5,'#d8362b',1.6,.02,-1.05);bx(.9,.05,.5,'#30343f',1.6,.82,-1.05);bx(1.7,.28,.7,'#6c7480',0,.02,-.62);at(0,-.62,HP,()=>bike('#5aa08c'),.3)}};
  const cafe={w:5,fl:3,door:0,shop:shopOf('Cà phê'),aw:['#7a4a30','#fff3dc']};
  // hai mặt đường ngang
  row('s',8.5,57.5,-8.5,8,[{w:3,fl:4,shop:shopOf('Nhà thuốc')},bikeShop],{f0:2,f1:5});
  row('n',8.5,57.5,8.5,8,[{w:3,fl:3,shop:shopOf('Bánh mì')},cafe],{f0:2,f1:3});
  row('s',-16.6,-8.5,-8.5,8,[{fl:4,shop:shopOf('Tiệm vàng')},{fl:3,shop:shopOf('Trà sữa')}]);row('s',-57.5,-45.5,-8.5,8,[],{f0:2,f1:4});
  row('n',-57.5,-34.05,8.5,6,[],{f0:2,f1:3});row('n',-27.95,-8.5,8.5,6,[],{f0:2,f1:3});
  // hai mặt đường dọc
  row('e',-49.5,-16.5,-8.5,8,[],{f0:2,f1:5});row('w',-49.5,-16.5,8.5,8,[],{f0:2,f1:5});row('w',16.5,49.5,8.5,8,[],{f0:2,f1:4});row('e',43,49.5,-8.5,8,[],{f0:2,f1:3});
  // quanh chợ
  row('e',-41,-16.6,-45.5,7,[],{f0:2,f1:4,pShop:.7});row('s',-45.5,-16.6,-41,7,[],{f0:2,f1:4,pShop:.3});
  block(-57.5,14.4,-52,15.2,3);for(const[a,b]of[[-52,-42.7],[-37.3,-34.05],[-27.95,-8.65]])block(a,14.4,b,15.1,3);
  // cây, cột điện sát lề (chừa lối đi giữa vỉa hè)
  const ph=[-55,-42,-29.5,-17,0,17,29,41,55];for(const s of[-1,1]){let q=null;for(const x of ph){if(!x){q=null;continue}const p=[x,s*5.45];pole(p[0],p[1],s>0?PI:0,1);if(q)wires(q,p,s<0?9:7);q=p}}
  const pv=[-46,-34,-22,-10.4,10.4,22,34,46];for(const s of[-1,1]){let q=null;for(const z of pv){const p=[s*5.45,z];pole(p[0],p[1],s>0?-HP:HP,1);if(q)wires(q,p,Math.abs(q[1]-z)>15?5:8);q=p}}
  wires([-17,-5.45],[-5.45,-10.4],5);wires([5.45,-10.4],[17,-5.45],6);wires([-5.45,-10.4],[5.45,-10.4],5);wires([5.45,10.4],[17,5.45],5);
  for(const x of[-50,-37,-23.5,-12,22.6,35,47.5])tree(x,-5.55,rr(.85,1),1);for(const x of[-52,-46,-38,-24,-12,23,34.6,47])tree(x,5.55,rr(.8,.92),1);for(const z of[-40,-28,-16,16.4,28,40])for(const s of[-1,1])if(!(s<0&&z>18&&z<27))tree(s*5.55,z,rr(.8,.95),1);
  // xe đẩy, bàn ghế, xe đậu sát nhà
  cart(27.2,-7.75,0,hSign(...SHOP[2]),'#f3b229','#e8573f','#fff3dc');cart(44.6,-7.75,0,hSign('Nước mía','#6aa52f','#ffffff'),'#6aa52f','#3f8fd0','#ffffff');cart(-11.6,-7.75,0,hSign('Xôi mặn','#d8362b','#fff3c4'),'#d8362b','#ffd23f','#d8362b');cart(-7.75,-30.4,HP,hSign(...shopOf('Chè ba màu')),'#6d8f2e','#e87a9a','#ffffff');cart(7.75,30.6,-HP,hSign(...SHOP[1]),'#a9271f','#a9271f','#fff3dc');
  for(const[x,z,c]of[[20.6,-7.75,'#d8362b'],[32,-7.75,'#3f74c4'],[38.6,-7.75,'#d8362b'],[18.6,7.8,'#d8362b'],[20.4,7.8,'#d8362b'],[29.6,7.75,'#3f74c4'],[-49,-7.75,'#d8362b'],[-7.75,-22.5,'#3f74c4'],[7.75,-37.2,'#d8362b'],[7.75,20.5,'#3f74c4'],[7.75,42.4,'#d8362b']]){table(x,z,c,3);bc(x,z,1.45,1.2)}
  // biển cà phê quay về phía camera
  at(11.6,5.5,0,()=>{for(const s of[-1,1])bx(.06,1.5,.06,'#6b4632',s*.72,0,0);bx(1.6,.5,.08,'#4d2f22',0,1.05,0);plate(hSign(...SHOP[3]),1.5,.38,0,1.3,.05);plate(hSign(...SHOP[3]),1.5,.38,0,1.3,-.05,{ry:PI});bc(0,0,1.7,.25)});
  for(const[x,z,r,n]of[[23.6,-7.55,PI,3],[35,-7.55,PI,4],[48,-7.55,PI,4],[24,7.55,0,4],[36,7.55,0,3],[50,7.55,0,4],[-55,-7.55,PI,4],[-50,7.55,0,4],[-41,7.55,0,3],[-24,7.55,0,4],[-14,7.55,0,3]])for(let i=0;i<n;i++)parked(x+i*.78,z,r+rr(-.12,.12));
  for(const[s,z,n]of[[-1,-44,4],[-1,-26,3],[1,-28,4],[1,-20,3],[1,24,4],[1,36,3],[-1,31,3],[-1,12,3]])for(let i=0;i<n;i++)parked(s*7.86,z+i*.78,s*HP+rr(-.05,.05));
  // bến xe ôm và tiệm sửa xe
  at(9.6,-5.45,0,()=>{for(const s of[-1,1])cy(.04,.04,1.7,'#7e8793',s*.62,0,-.04,5);board(hSign('Xe ôm','#ffd23f','#1d2a5a','Đi là tới'),1.4,.336,0,1.55,.02,'#1d2a5a');bc(0,0,1.5,.2)});parked(9.35,-7.65,PI,{c:'#3f74c4'});parked(10.15,-7.65,PI,{c:'#c8433a'});umbrella(10.75,-7.7,'#3f74c4','#ffffff',1.15,2.2);
  parked(16.4,-7.5,PI,{c:'#d9a441'});parked(17.2,-7.5,PI,{c:'#2b2f3d'});for(let i=0;i<4;i++)rev([[.2,0],[.34,0],[.34,.17],[.2,.17]],9,'#2b2f3a',11.8,i*.17,-8.05);bc(11.8,-8.05,.7,.7);
  parked(11.6,7.6,0,{c:'#e98ab0'});parked(16.5,7.6,0,{c:'#f4f1ea'});
  // thùng rác, tủ điện, chậu cây
  for(const[x,z]of[[31.5,-5.4],[-33,-5.4],[-20.4,5.45],[44,5.4],[5.4,-19],[-5.4,-37],[5.4,37],[-5.4,34]]){cy(.24,.28,.7,'#3f8a5a',x,0,z,8);cy(.3,.2,.12,'#2f6f47',x,.7,z,8);bc(x,z,.55,.55)}
  for(const[x,z]of[[25.5,-5.4],[-27,-5.4],[-42,5.4]]){if(Math.abs(x+42)<1){continue}bx(.8,1.15,.45,'#9aa7a0',x,0,z);bx(.3,.3,.02,'#ffd23f',x,.6,z+.235);bc(x,z,.85,.5)}
  for(const s of[-1,1])for(const x of[-53,-36.5,-21.5,22,33.6,42.6])if(freeAt(x,s*8.1,.4)&&!boxes.some(b=>x>b.x0-.35&&x<b.x1+.35&&s*7.95>b.z0-.3&&s*7.95<b.z1+.3)){pot(x,s*8.1,0,1.25);bc(x,s*8.1,.5,.5)}}
function gatesBuild(gates){
  for(const g of gates){const v=Math.abs(g.z)>Math.abs(g.x),s=Math.sign(v?g.z:g.x);at(v?0:s*52.6,v?s*46.6:0,v?0:HP,()=>{
    for(const e of[-1,1]){bx(.45,5.1,.45,'#3f5f8f',e*5.6,0,0,{gr:.85});bx(.7,.4,.7,'#d9b13a',e*5.6,0,0);
      for(let k=0;k<2;k++)at(e*(6.35+k*1.25),0,0,()=>{for(const q of[-.5,.5])bx(.08,1.05,.3,'#8b929e',q,0,0);for(const y of[.45,.8])for(let i=0;i<5;i++)bx(.24,.2,.07,i%2?'#ffffff':'#e8432f',-.48+i*.24,y,0)});
      for(const q of[.5,2.1,4.8]){rev([[.24,0],[.24,.04],[.14,.05],[.1,.32]],8,'#ff6a2a',e*q,0,0);rev([[.1,.32],[.06,.52],[0,.52]],8,'#ffffff',e*q,0,0)}}
    bx(11.6,1.35,.2,'#21518f',0,4,0,{bot:1});bx(11.9,.12,.34,'#ffd23f',0,5.35,0);bx(11.9,.1,.34,'#ffd23f',0,3.92,0);const u=cells['g'+g.name];plate(u,8.4,1.2,0,4.68,.115);plate(u,8.4,1.2,0,4.68,-.115,{ry:PI});
    for(const e of[-1,1]){bx(2,.5,.1,'#e8432f',e*6.95,1.07,0);for(const r of[0,PI])plate(cells.soon,1.9,.42,e*6.95,1.32,r?-.06:.06,{ry:r})}
    block(-8.8,-.45,8.8,.45)});
    if(!v)for(const z of[-5.75,5.75])at(s*50.6,z,0,()=>{for(const e of[-1.25,1.25])bx(.08,1.75,.08,'#3f5f8f',e,0,-.06);bx(2.9,.52,.08,'#ffd23f',0,1.17,-.05);for(const q of[0,PI])plate(cells['g'+g.name],2.76,.4,0,1.43,q?-.1:.0,{ry:q});bc(0,0,2.7,.2)})}}
function backdrop(){ // phố nền nhạt màu ngoài biên
  fix=far;const W=['#c9c6bd','#c6cfcf','#d6c9b8','#c3cbd6','#d3c3bd','#cfd2c0'];
  const b=(x,z,w,d,h)=>{const c=pick(W);bx(w,h,d,c,x,0,z,{gr:.85,top:shade(c,.86)});if(rnd()<.6)bx(w*.4,1.2,d*.4,shade(c,.9),x+rr(-.2,.2)*w,h,z);for(let y=1.4;y<h-1;y+=2.5)for(const[s,q]of[[1,0],[-1,PI],[1,HP],[-1,-HP]]){const e=Math.abs(q)==HP,W2=e?d:w;for(let i=0;i<Math.floor(W2/1.9);i++){const u=-W2/2+1+i*1.9,g=rnd()<.45?shade(pick(LIT),.7):NO;at(e?x+s*w/2:x+u,e?z+u:z+s*d/2,q,()=>{const a=(X,Y)=>v3().set(X,Y,.03).applyMatrix4(M);quad(far,a(-.4,y),a(.4,y),a(.4,y+1.1),a(-.4,y+1.1),rgb('#8397a8'),rgb('#93a7b6'),g)})}}};
  for(const s of[-1,1])for(let x=-92;x<92;x+=rr(5,7)){const w=rr(4.5,6);if(x+w/2<-8.6||x-w/2>8.6){b(x,s*rr(60,63),w,7,rr(6,13));if(s<0&&Math.abs(x)>13)b(x+2,-73,w,7,rr(9,19))}}
  for(const s of[-1,1])for(let z=-56;z<56;z+=rr(5,7)){const w=rr(4.5,6);if(z+w/2<-8.6||z-w/2>8.6){b(s*rr(64,66),z,7,w,rr(6,13));if(Math.abs(z)>13)b(s*77,z+2,7,w,rr(9,19))}}
  for(const s of[-1,1]){b(s*98,0,8,22,13);b(0,s*92,22,8,13)}
  for(let x=20.5;x<56;x+=7)for(const s of[-1,1])for(let z=21;z<55;z+=8)if(rnd()<.92)b(x+rr(-.6,.6),s*z,rr(5,6.2),rr(5.5,7),rr(5,s<0?11:8));
  for(let x=-54;x<-20;x+=7)b(x,-53,6,6,rr(6,10));fix=null}
/* ---------- đồ trong phòng ---------- */
const FURN={nem(x){bx(1.9,.18,1,'#8a5d3e',x-1.42,0,15.6);bx(1.84,.2,.94,'#f4efe4',x-1.42,.18,15.6);bx(1.2,.06,.96,'#5a8fd0',x-1.1,.37,15.6);bx(.42,.12,.7,'#ffffff',x-2.05,.38,15.6)},
  banlam(x){bx(1.25,.06,.62,'#b98850',x+.42,.74,15.45);for(const s of[-1,1])bx(.06,.74,.55,'#8a5d3e',x+.42+s*.56,0,15.45);bx(.45,.3,.03,'#2b2f3d',x+.3,.83,15.35,{rx:-.15,glow:'#6fb4e8'});bx(.45,.02,.26,'#9aa3ad',x+.3,.8,15.55);bx(.2,.1,.26,'#d8364f',x+.85,.8,15.45);stool(x+.42,15.92,'#3f74c4')},
  tu(x){bx(.95,1.9,.6,'#c98f5a',x+1.9,0,15.42,{gr:.88});for(const s of[-1,1]){bx(.43,1.7,.03,'#e0ab74',x+1.9+s*.23,.1,15.73);bx(.03,.2,.04,'#5a3b28',x+1.9+s*.05,.9,15.76)}bx(.5,.26,.4,'#8b6fb0',x+1.9,1.9,15.4)},
  tv(x){bx(.5,.45,1.2,'#8a5d3e',x-2.12,0,17);bx(.07,.62,1.05,'#1f222c',x-2.2,.6,17);bx(.02,.52,.94,'#3f8fc4',x-2.155,.65,17,{glow:'#5fb8f0'})},
  den(x){cy(.16,.13,.05,'#30343f',x+2.05,0,16.6,9);cy(.025,.025,1.35,'#30343f',x+2.05,0,16.6,5);rev([[.27,1.3],[.15,1.65],[0,1.65]],9,'#ffd98a',x+2.05,0,16.6,{glow:'#ffcf70'})},
  quat(x){cy(.2,.18,.06,'#e8ebee',x+1.95,0,17.7,9);cy(.03,.03,.8,'#e8ebee',x+1.95,0,17.7,5);rev([[0,-.03],[.33,-.03],[.33,.03],[0,.03]],12,'#bfe1ee',x+1.9,1,17.7,{rz:HP});for(let i=0;i<3;i++)bx(.04,.28,.12,'#3f74c4',x+1.84,1,17.7,{rx:i*2.094});ball(.08,.08,.08,'#ffffff',x+1.83,1,17.7)},
  cay(x){cy(.2,.27,.4,'#e9e2d2',x+2.05,0,18.45,9);for(let i=0;i<7;i++)rev([[.1,0],[.13,.45],[0,1]],3,LEAF[i%4],x+2.05,.35,18.45,{rx:.42+i%2*.2,ry:i*.9})},
  poster(x){for(const[a,b,y,c,d]of[[-1.75,.62,1.25,'#f2553f','#ffd23f'],[-1.0,.5,1.4,'#2f8f97','#fff3dc']]){bx(b,b*1.35,.02,c,x+a,y,15.06);bx(b*.6,b*.6,.02,d,x+a,y+b*.45,15.075);bx(b*.7,.05,.02,'#ffffff',x+a,y+.12,15.075)}}};

/* ---------- xe cộ ---------- */
const SHIRT=['#ffffff','#5a8fd0','#e98ab0','#58a873','#f2a23a','#8b98a6','#c8433a','#7d6a9a','#2b2f3d','#f4d35e'],COAT=['#7fd0f0','#ffd84a','#f79ab8','#9be08a','#c7a6f0'],HELM=['#ffffff','#c8433a','#3f74c4','#2b2f3d','#ffd23f','#58a873','#e98ab0'];
function traffic(root,mobile,mat){
  const AX=[];for(const H of[1,0])for(const d of[1,-1])for(const[o,k]of[[1.3,1],[2.75,0],[3.9,0]])AX.push({H,d,o,k,q:[]});
  const N=mobile?64:100,variants=[[()=>{bike('',{mask:1});rider()},40],[()=>{bike('',{mask:1,box:1,boxc:'#2fae6b'});rider()},16],[()=>{bike('',{mask:1});rider(-.02);rider(-.5,0,'#f3a6bd')},28],[()=>{bike('',{mask:1});rider(-.05);rider(-.36,1,'#ffd23f');bx(.6,.42,.34,'#d8c27a',0,.3,.35)},14],[()=>car(),14]];
  const types=variants.map(([f,n])=>{const o=fix=newOut();M.identity();f();fix=null;const g=bufs(o);g.setAttribute('msk',new THREE.BufferAttribute(new Float32Array(o.m),1));const m=new THREE.InstancedMesh(g,mat,n);for(const k of['iA','iB','iC'])g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(n*3),3));m.count=0;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;root.add(m);return{m,n,g,i:0}});
  const V=[];for(let i=0;i<N;i++){const ty=[0,2,0,1,0,2,3,4][i%8],k=ty==4;V.push({ty,on:false,s:0,v:0,l:0,tl:0,lean:0,w:0,len:k?4.1:1.85,hw:k?.86:.32,v0:k?rr(6.5,7.5):rr(7,9.6),j:k?0:rr(-.3,.3),a:rgb(pick(k?['#ffffff','#c9ced6','#2b2f3d','#c8433a','#3f6db3','#ffffff']:PAINT)),b:rgb(pick(SHIRT)),r:rgb(pick(COAT)),c:rgb(pick(HELM)),x:0,z:0,ry:0})}
  const END=f=>f.H?66:60,put=(v,f,s)=>{v.on=true;v.f=f;v.s=s;v.v=v.v0*.7;v.l=0;f.q.push(v)},lanes=ty=>AX.filter(f=>!!f.k==(ty==4));
  let clock=0,quality=1;const st={h:'g',v:'r'},near=[],O=new THREE.Object3D();O.rotation.order='YXZ';
  const color=t=>{t%=25;return t<10?['g','r']:t<12?['y','r']:t<13.2?['r','r']:t<22?['r','g']:t<23.8?['r','y']:['r','r']};
  const light=(x,z,dx,dz)=>{const H=Math.abs(dx)>Math.abs(dz),d=Math.sign(H?dx:dz),dist=-8.5-d*(H?x:z),k=H?0:1;if(Math.abs(H?z:x)>5||dist<-.2||dist>34)return null;const s=color(clock)[k];let left=0;while(left<25&&color(clock+left)[k]==s)left+=.1;return{s,left,dist}};
  // rải xe lúc đầu
  let k0=0;for(const v of V){if(k0>=N*.5)break;const f=pick(lanes(v.ty)),s=rr(-END(f)+3,END(f)-3);if(Math.abs(s)>11&&!f.q.some(o=>Math.abs(o.s-s)<6)){put(v,f,s);k0++}}for(const f of AX)f.q.sort((a,b)=>b.s-a.s);
  function step(dt,rush,rain,p){
    clock+=dt;[st.h,st.v]=color(clock);const want=N*(.5+.5*rush)*quality,inBox=[0,0];let on=0;for(const v of V)if(v.on){on++;if(Math.abs(v.s)<6.2)inBox[v.f.H]++}
    if(on<want){const v=V[Math.floor(Math.random()*N)];if(!v.on){const f=lanes(v.ty)[Math.floor(Math.random()*(v.ty==4?4:8))],l=f.q.at(-1);if(!l||l.s>-END(f)+7)put(v,f,-END(f))}}
    const sp=(1-.42*rush)*(1-.15*rain);
    for(const f of AX){const sig=f.H?st.h:st.v,c0=f.H?f.d:-f.d,ps=f.d*(f.H?p.x:p.z),pc=f.H?p.z:p.x;
      for(let i=0;i<f.q.length;i++){const v=f.q[i],ld=f.q[i-1];let vm=v.v0*sp;
        if(ld){const g=ld.s-v.s-(ld.len+v.len)/2-.5;vm=Math.min(vm,Math.max(0,g*1.25+(g>0?ld.v*.35:0)))}
        // xe làn bên lấn sang cũng tính là xe trước
        const cc0=c0*(f.o+v.j)+v.l;for(const g of AX)if(g!==f&&g.H==f.H&&g.d==f.d)for(const o of g.q){const e=o.s-v.s;if(e<=0||e>8)continue;if(Math.abs(c0*(g.o+o.j)+o.l-cc0)<v.hw+o.hw+.08){const q=e-(o.len+v.len)/2-.35;vm=Math.min(vm,Math.max(0,q*1.25+(q>0?o.v*.35:0)))}}
        const ds=-8.75-(v.s+v.len/2);if(ds>-.35){const red=sig=='r'||sig=='y'&&ds>v.v*v.v/11;if(red||ds<1.2&&inBox[1-f.H]>0)vm=Math.min(vm,Math.max(0,ds*1.5))}
        // né người đi bộ, nhường khi sát quá
        const base=c0*(f.o+v.j),c=base+v.l,ah=ps-v.s-v.len/2,dl=c-pc;v.tl=0;
        if(ah<8&&ah>-v.len-.5&&Math.abs(dl)<v.hw+1.5&&Math.abs(pc)<5.4){const blk=Math.abs(dl)<v.hw+.45&&v.v<.3;v.w=blk?v.w+dt:Math.max(0,v.w-dt*.4);const side=v.ty==4&&v.w<2.5?0:dl>=0?1:-1,lo=v.ty==4?-.3:.45,hiL=v.ty==4?4.1:4.55;if(!p.riding){if(side)v.tl=clamp(c+side*(v.hw+1.75-Math.abs(dl)),c0>0?lo:-hiL,c0>0?hiL:-lo)-base;vm=Math.min(vm,mix(1.6,v.v0*.75,clamp(ah/8,0,1)))}if(Math.abs(dl)<v.hw+.45&&ah>-.4)vm=Math.min(vm,Math.max(0,(ah-.75)*1.3))}
        v.v+=clamp(vm-v.v,-10*dt,3.6*dt);if(v.v<.02)v.v=0;v.s+=v.v*dt;const dv=(v.tl-v.l)*Math.min(1,dt*2.6)*Math.min(1,v.v/2+.15);v.l+=dv;
        const la=base+v.l;v.x=f.H?f.d*v.s:la;v.z=f.H?la:f.d*v.s;const dy=dt?clamp(dv/(v.v*dt+.01),-.4,.4):0;v.ry=(f.H?f.d*HP:f.d>0?0:PI)+(f.H?-dy:dy)*f.d;v.lean=v.ty==4?0:dy*.5*(f.H?f.d:-f.d)}
      while(f.q[0]&&f.q[0].s>END(f))f.q.shift().on=false}
    // chỉ đẩy lên GPU xe ở gần
    for(const t of types)t.i=0;near.length=0;const coat=rain>.45;for(const v of V){if(!v.on)continue;const dx=v.x-p.x,dz=v.z-p.z;if(dx*dx+dz*dz>1936)continue;const t=types[v.ty];if(t.i>=t.n)continue;const i=t.i++;O.position.set(v.x,v.v>.1&&v.ty<4?.012*Math.sin(clock*21+v.s):0,v.z);O.rotation.set(0,v.ry,v.lean);O.updateMatrix();t.m.setMatrixAt(i,O.matrix);t.g.attributes.iA.array.set(v.a,i*3);t.g.attributes.iB.array.set(coat?v.r:v.b,i*3);t.g.attributes.iC.array.set(v.c,i*3);near.push(v)}
    for(const t of types){t.m.count=t.i;t.m.instanceMatrix.needsUpdate=true;for(const k of['iA','iB','iC'])t.g.attributes[k].needsUpdate=true}}
  return{step,st,V,near,light,setQ(q){quality=q},hit(x,z){for(const v of V){if(!v.on||v.v<1.3)continue;const H=v.f.H,a=Math.abs(H?x-v.x:z-v.z),b=Math.abs(H?z-v.z:x-v.x);if(a<v.len/2+.35&&b<v.hw+.38)return true}return false}}}

/* ---------- lịch trời ---------- */
// giờ, trời, hemi trên, hemi dưới, cường độ hemi, nắng, cường độ nắng, đêm
const SKY=[[0,'#141a3c','#7f8fe0','#3c3f6b',1.18,'#a9bcff',.62,1],[4.8,'#1c2350','#8595e2','#4a4d78',1.2,'#a9bcff',.62,1],[5.9,'#f0a98c','#e9c3cf','#8d7f92',1.35,'#ffb27a',1.1,.45],[7.2,'#a9dcf5','#fff6ea','#a8a6b8',1.65,'#ffe2b0',2.1,0],[11,'#8fd2f5','#ffffff','#b4b2bd',1.75,'#fff6e2',2.4,0],[15.5,'#9ad4f2','#fff8ec','#b4aeb5',1.7,'#ffeec8',2.3,0],[17.3,'#f7bd84','#ffe0c4','#9d8f9f',1.5,'#ffb46a',2.1,.12],[18.3,'#d9738a','#d8b0dc','#6d638c',1.25,'#ff8f62',1.1,.7],[19.3,'#262b5c','#8c98e6','#4a4d78',1.2,'#a9bcff',.62,1],[24,'#141a3c','#7f8fe0','#3c3f6b',1.18,'#a9bcff',.62,1]].map(r=>r.map(v=>typeof v=='string'?new THREE.Color(v):v));

function build(scene,{mobile=false}={}){
  seed=11;shopI=0;boxes=[];doors=[];litter=[];trees=[];roofs=[];halos=[];chunks={};ground=newOut();far=newOut();sg={p:[],n:[],u:[]};cells={};cellX=cellY=cellH=0;jobs=[];M.identity();fix=null;cast=true;msk=0;
  const cv=document.createElement('canvas');cv.width=cv.height=AT;atlas=new THREE.CanvasTexture(cv);atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=mobile?2:8;
  const gates=[{x:50.5,z:0,name:'Công viên Hoàng Văn Thụ'},{x:0,z:-44.5,name:'Sân bay'},{x:-50.5,z:0,name:'Khu văn phòng'},{x:0,z:44.5,name:'Khu Bàu Cát'}];
  cell('market',1090,155,(q,w,h)=>{q.fillStyle='#b3241f';q.fillRect(0,0,w,h);q.strokeStyle='#ffd84a';q.lineWidth=6;q.strokeRect(9,9,w-18,h-18);txt(q,'Chợ Tân Bình',w/2,h*.53,128,'#ffe27a',w-80)});
  cell('clock',170,155,(q,w,h)=>{q.fillStyle='#f6dc9b';q.fillRect(0,0,w,h);const e=(a,b,c)=>{q.fillStyle=c;q.beginPath();q.ellipse(w/2,h/2,a,b,0,0,7);q.fill()};e(80,74,'#8a3a28');e(69,64,'#fffaf0');q.strokeStyle='#2b2f3d';for(let i=0;i<12;i++){const a=i*PI/6;q.lineWidth=5;q.beginPath();q.moveTo(w/2+Math.sin(a)*60,h/2+Math.cos(a)*55);q.lineTo(w/2+Math.sin(a)*50,h/2+Math.cos(a)*46);q.stroke()}q.lineWidth=8;q.beginPath();q.moveTo(w/2-28,h/2-16);q.lineTo(w/2,h/2);q.lineTo(w/2+30,h/2-32);q.stroke()});
  cell('flag',150,100,(q,w,h)=>{q.fillStyle='#d8231f';q.fillRect(0,0,w,h);q.fillStyle='#ffde2e';q.beginPath();for(let i=0;i<10;i++){const a=i*PI/5,r=i%2?12:31;q.lineTo(w/2+Math.sin(a)*r,h/2-Math.cos(a)*r)}q.fill()});
  cell('soon',360,80,(q,w,h)=>{q.fillStyle='#fff8e6';q.fillRect(0,0,w,h);txt(q,'Sắp mở',w/2,h*.52,62,'#d8362b',w-20)});
  cell('gate',1000,93,(q,w,h)=>{q.fillStyle='#b3241f';q.fillRect(0,0,w,h);txt(q,'Chợ Tân Bình kính chào quý khách',w/2,h*.53,60,'#ffe27a',w-40)});
  cell('hem',800,89,(q,w,h)=>{q.fillStyle='#21518f';q.fillRect(0,0,w,h);q.strokeStyle='#ffffff';q.lineWidth=4;q.strokeRect(6,6,w-12,h-12);txt(q,'Hẻm trọ, khu phố văn hóa',w/2,h*.53,54,'#ffffff',w-40)});
  for(const g of gates)cell('g'+g.name,980,140,(q,w,h)=>{q.fillStyle='#21518f';q.fillRect(0,0,w,h);txt(q,g.name,w/2,h*.36,74,'#ffffff',w-30);txt(q,'Sắp mở',w/2,h*.79,42,'#ffd23f',w-30)});
  for(const s of SHOP)hSign(...s);for(const s of SHOP)vSign(s[0],s[1],s[2]);
  cityGround();streets();market();hem();gatesBuild(gates);backdrop();
  // đèn giao thông bốn góc
  // mỗi chiều xe một cây, bên phải ngay vạch dừng, mặt đèn quay về phía người lái, lưng đen
  const TL=[],BAR=[];for(const[px,pz,dx,dz,k]of[[-8.9,5.6,1,0,'h'],[8.9,-5.6,-1,0,'h'],[-5.6,-8.9,0,1,'v'],[5.6,8.9,0,-1,'v']]){const lx=dz,lz=-dx,hx=px+lx*.7,hz=pz+lz*.7,w=dx?.34:1,d=dx?1:.34;
    cy(.11,.09,3.9,'#6c7480',px,0,pz,6);rod([px,3.65,pz],[hx,3.65,hz],.06,'#6c7480');bx(w,2.7,d,'#1b1e27',hx,1.05,hz,{bot:1});bc(px,pz,.4,.4);
    for(let i=0;i<3;i++){TL.push([hx-dx*.2,3.3-i*.85,hz-dz*.2,i,k,dx]);bx(dx?.4:.86,.06,dx?.86:.4,'#1b1e27',hx-dx*.3,3.7-i*.85,hz-dz*.3,{bot:1})}
    BAR.push([dx?px-dx*.05:-dz*2.5,dx?dx*2.5:pz-dz*.05,dx,k])}
  const root=new THREE.Group();scene.add(root);const mat=mkMat(),gm=mkMat(0,1),fm=mkMat(1),stat=(o,m,c,r=true)=>{const h=new THREE.Mesh(bufs(o),m);h.castShadow=c;h.receiveShadow=r;h.matrixAutoUpdate=false;root.add(h);return h};
  const eye=v3().set(0,99,1),gd=stat(ground,gm,false);gd.frustumCulled=false;gd.renderOrder=-1;gd.onBeforeRender=(_,__,cam)=>{if(cam.isPerspectiveCamera)eye.setFromMatrixPosition(cam.matrixWorld)};
  for(const k in chunks)stat(chunks[k],mat,k.endsWith('_c'));stat(far,mat,false,false);
  const sG=new THREE.BufferGeometry();sG.setAttribute('position',new THREE.Float32BufferAttribute(sg.p,3));sG.setAttribute('normal',new THREE.Float32BufferAttribute(sg.n,3));sG.setAttribute('uv',new THREE.Float32BufferAttribute(sg.u,2));const signs=new THREE.Mesh(sG,patch(new THREE.MeshLambertMaterial({map:atlas})));signs.receiveShadow=true;root.add(signs);
  {const a=atlas,js=jobs,re=()=>paint(a,js);re();document.fonts?.load?.('700 60px "Baloo 2"','Chợ Tân Bình').then(re).catch(()=>{});document.fonts?.ready?.then(re)}
  // quầng đèn và vệt sáng dưới đất
  const gc=document.createElement('canvas');gc.width=gc.height=64;{const q=gc.getContext('2d'),g=q.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.42)');g.addColorStop(.7,'rgba(255,255,255,.09)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,64,64)}
  const gt=new THREE.CanvasTexture(gc),gp=[],gu=[],gcol=[];for(const[x,y,z,r,c]of halos){for(const i of[0,1,2,0,2,3]){const a=[[-1,1],[1,1],[1,-1],[-1,-1]][i];gp.push(x+a[0]*r,.06,z+a[1]*r);gu.push((a[0]+1)/2,(a[1]+1)/2);gcol.push(c[0]*.5,c[1]*.5,c[2]*.5)}
    for(const i of[0,1,2,0,2,3]){const a=[[-1,-1],[1,-1],[1,1],[-1,1]][i],s=.6;gp.push(x+a[0]*s,y+a[1]*s*.8,z+.05-a[1]*s*.6);gu.push((a[0]+1)/2,(a[1]+1)/2);gcol.push(...c.map(v=>v*.5))}}
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));gg.setAttribute('uv',new THREE.Float32BufferAttribute(gu,2));gg.setAttribute('color',new THREE.Float32BufferAttribute(gcol,3));
  const add={map:gt,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false},glowM=new THREE.MeshBasicMaterial({...add,vertexColors:true}),glow=new THREE.Mesh(gg,glowM);root.add(glow);
  // đèn pha: vệt sáng trước đầu xe
  const beam=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7,3.8).rotateX(-HP).translate(0,.055,2.5),new THREE.MeshBasicMaterial({...add,color:'#ffe6ae'}),100);beam.frustumCulled=false;beam.count=0;root.add(beam);
  const tl=new THREE.InstancedMesh(new THREE.SphereGeometry(.36,14,10),patch(new THREE.MeshBasicMaterial()),TL.length),O=new THREE.Object3D();tl.frustumCulled=false;TL.forEach((q,i)=>{O.position.set(q[0],q[1],q[2]);O.scale.set(q[5]?.3:1,1,q[5]?1:.3);O.updateMatrix();tl.setMatrixAt(i,O.matrix);tl.setColorAt(i,tc.set('#333333'))});root.add(tl);O.scale.set(1,1,1);
  const bar=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.02,1),patch(new THREE.MeshBasicMaterial()),4);bar.frustumCulled=false;BAR.forEach((q,i)=>{O.position.set(q[0],.03,q[1]);O.scale.set(q[2]?.4:4.6,1,q[2]?4.6:.4);O.updateMatrix();bar.setMatrixAt(i,O.matrix);bar.setColorAt(i,tc.set('#ffffff'))});O.scale.set(1,1,1);root.add(bar);
  // ánh sáng
  const hemi=new THREE.HemisphereLight('#ffffff','#a9a8b8',1.7),sun=new THREE.DirectionalLight('#fff3df',2.3);sun.castShadow=true;const sm=mobile?1024:2048,SR=mobile?17:22;sun.shadow.mapSize.set(sm,sm);sun.shadow.radius=3;sun.shadow.normalBias=.04;sun.shadow.bias=-.0004;Object.assign(sun.shadow.camera,{left:-SR,right:SR,top:SR,bottom:-SR,near:1,far:90});root.add(hemi,sun,sun.target);
  const sky=new THREE.Color('#a9dcf5');scene.background=sky;scene.fog=new THREE.Fog('#a9dcf5',42,98);
  // mưa: vệt bám theo người chơi, thêm hạt bắn dưới đất
  const RN=mobile?500:1000,rp=[],ra=[];for(let i=0;i<RN;i++){const x=Math.random()*30,y=Math.random()*14,z=Math.random()*30,s=Math.random();if(i%4){rp.push(x,y,z,x,y,z);ra.push(0,s,1,s)}else for(const e of[-1,1]){rp.push(x,0,z,x,0,z);ra.push(2,s,2+e,s)}}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));rg.setAttribute('a',new THREE.Float32BufferAttribute(ra,2));
  const rm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},o:{value:0},c:{value:new THREE.Vector3()},col:{value:new THREE.Color('#dcecff')}},vertexShader:`attribute vec2 a;uniform float t;uniform vec3 c;varying float f;
    void main(){vec3 p=position;f=1.;p.xz=mod(p.xz-c.xz,30.)-15.+c.xz;
    if(a.x>-.5&&a.x<1.5&&(a.x<.5||a.x>.5)&&p.y>=0.&&position.y>0.){p.y=mod(p.y-t*(17.+a.y*6.),14.);p.x+=p.y*.1;if(a.x>.5){p.y+=.62;p.x+=.062;f=.15;}}
    else{float q=fract(t*2.6+a.y),e=a.x-2.;p.x+=e*(.05+.16*q);p.y=.04+abs(e)*.2*sin(q*3.14);f=(1.-q)*.9;}
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:'uniform float o;uniform vec3 col;varying float f;void main(){gl_FragColor=vec4(col,o*f);}'});
  const rainL=new THREE.LineSegments(rg,rm);rainL.frustumCulled=false;rainL.visible=false;rainL.renderOrder=5;root.add(rainL);
  const tf=traffic(root,mobile,fm);
  // phòng trọ
  const room=new THREE.Mesh(new THREE.BufferGeometry(),mat);room.castShadow=true;room.receiveShadow=true;root.add(room);
  function setRoom(ids=[]){const o=fix=newOut();M.identity();for(const i of ids)FURN[i]?.(-40);fix=null;room.geometry.dispose();room.geometry=bufs(o);room.visible=o.p.length>0}setRoom([]);
  // dời hoặc bỏ điểm giao hàng, ve chai lỡ nằm trong vật cản
  const bounds={x0:-57,x1:57,z0:-50,z1:50},myBoxes=boxes,tall=boxes.filter(b=>b.h>2.5),inB=(x,z,r)=>myBoxes.some(b=>x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r);
  const ok=p=>{for(const r of[0,.35,.7,1.05,1.4])for(let a=0;a<6.2;a+=.785){const x=+(p.x+Math.cos(a)*r).toFixed(2),z=+(p.z+Math.sin(a)*r).toFixed(2);if((Math.abs(x)<48.6||z>18&&x>-51.4)&&Math.abs(z)<45&&!inB(x,z,.45)&&!KEEP.some(k=>Math.hypot(k[0]-x,k[1]-z)<1.1)&&!(Math.abs(x)<5.1||Math.abs(z)<5.1))return{x,z}}return null};
  const D2=doors.map(ok).filter(Boolean),L2=litter.map(([x,z])=>ok({x,z})).filter(Boolean);
  /* bản đồ nhìn từ trên */
  const K=512/114,mapCanvas=document.createElement('canvas');mapCanvas.width=512;mapCanvas.height=Math.round(100*K);const toMap=(x,z)=>[(x+57)*K,(z+50)*K];
  {const q=mapCanvas.getContext('2d'),R=(x0,z0,x1,z1,c)=>{const a=toMap(x0,z0);q.fillStyle=c;q.fillRect(a[0],a[1],(x1-x0)*K,(z1-z0)*K)};R(-57,-50,57,50,'#b9c2a6');R(-46,-41,-16.6,-8,'#ecc9ac');R(-34,8,-28,20,'#e6dcc8');R(-52,19,-8,26,'#e6dcc8');R(-52,26,-12.4,42,'#c9d79a');R(-57,-8.5,57,8.5,'#efe0c4');R(-8.5,-50,8.5,50,'#efe0c4');R(-57,-5,57,5,'#7c8496');R(-5,-50,5,50,'#7c8496');
    q.setLineDash([9,8]);q.strokeStyle='#f1d27a';q.lineWidth=2;q.beginPath();q.moveTo(0,225);q.lineTo(512,225);q.moveTo(256,0);q.lineTo(256,449);q.stroke();q.setLineDash([]);for(const s of[-1,1])for(let i=0;i<6;i++){const p=-4.4+i*1.6;R(s*6.5-1,p,s*6.5+1,p+.8,'#ffffff');R(p,s*6.5-1,p+.8,s*6.5+1,'#ffffff')}
    for(const[m,w,d,c]of roofs){const a=v3().set(-w/2,0,0).applyMatrix4(m),b=v3().set(w/2,0,-d).applyMatrix4(m),x0=Math.min(a.x,b.x),z0=Math.min(a.z,b.z),x1=Math.max(a.x,b.x),z1=Math.max(a.z,b.z);R(x0,z0,x1,z1,'#6d6a78');R(x0+.18,z0+.18,x1-.18,z1-.18,'#'+tc.setRGB(...C(c)).getHexString())}
    for(const[x,z]of trees){const a=toMap(x,z);q.fillStyle='#5f9e4a';q.beginPath();q.arc(a[0],a[1],4.2,0,7);q.fill()}}
  /* cập nhật mỗi khung */
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches,A=new THREE.Color(),grey=new THREE.Color('#7f8b9b'),dark=new THREE.Color('#1b2138'),dir=v3(),rt=v3(),up=v3();let last='',flash=0,tn=6;
  function update(dt,t,{hour=9,rain=0,player={x:0,z:0},rush=0}={}){
    hour=((hour%24)+24)%24;let i=0;while(SKY[i+1][0]<=hour)i++;const a=SKY[i],b=SKY[i+1],k=sst(0,1,(hour-a[0])/(b[0]-a[0])),n=mix(a[7],b[7],k),nl=Math.max(n,rain*.42);
    sky.copy(a[1]).lerp(b[1],k).lerp(A.copy(grey).lerp(dark,n),rain*.8);hemi.color.copy(a[2]).lerp(b[2],k).lerp(A.set('#b9c6da'),rain*.55*(1-n));hemi.groundColor.copy(a[3]).lerp(b[3],k);hemi.intensity=mix(a[4],b[4],k)*(1-.16*rain);sun.color.copy(a[5]).lerp(b[5],k);sun.intensity=mix(a[6],b[6],k)*(1-.78*rain);
    if(rain>.7&&!still&&(tn-=dt)<0){flash=1;tn=9+Math.random()*16}flash=Math.max(0,flash-dt*3.2);hemi.intensity+=flash*.5;
    // nhà chắn giữa camera và nhân vật: cắt ngang cả dãy như nhà búp bê
    {let w=0;const dx=eye.x-player.x,dz=eye.z-player.z,l=Math.hypot(dx,dz);if(l>1&&l<60)for(let d=1;d<l&&!w;d+=.7){const x=player.x+dx*d/l,z=player.z+dz*d/l,y=1+(eye.y-1)*d/l;for(const b of tall)if(y<b.h+1&&x>b.x0-1.7&&x<b.x1+1.7&&z>b.z0-.6&&z<b.z1+.6){w=1;break}}U.wall.value=clamp(U.wall.value+(w?1:-1)*dt*4,0,1)}
    scene.fog.color.copy(sky);scene.fog.near=mix(42,24,rain);scene.fog.far=mix(98,74,rain);
    U.night.value=nl;U.wet.value=rain;U.pl.value.set(player.x,1,player.z);glowM.opacity=.95*sst(.12,.9,nl);glow.visible=glowM.opacity>.01;
    // nắng luôn từ phía nam để mặt tiền sáng; đêm là trăng
    if(hour>5.4&&hour<18.8){const u=(hour-5.4)/13.4*PI;dir.set(Math.cos(u)*17,9+15*Math.sin(u),13)}else dir.set(-9,21,12);dir.normalize();
    const px=player.x,pz=player.z-3,tx=2*SR/sm;rt.set(0,1,0).cross(dir).normalize();up.copy(dir).cross(rt);const su=Math.round((px*rt.x+pz*rt.z)/tx)*tx,sv=Math.round((px*up.x+pz*up.z)/tx)*tx,sd=px*dir.x+pz*dir.z;sun.target.position.set(0,0,0).addScaledVector(rt,su).addScaledVector(up,sv).addScaledVector(dir,sd);sun.position.copy(sun.target.position).addScaledVector(dir,42);
    tf.step(Math.min(dt,.05),+rush||0,rain,player);
    const key=tf.st.h+tf.st.v;if(key!=last){last=key;TL.forEach((q,j)=>{const on='ryg'[q[3]]==tf.st[q[4]];tl.setColorAt(j,tc.set((on?['#ff3b2f','#ffc62e','#2ee67a']:['#2a1214','#2a2412','#10251a'])[q[3]]))});tl.instanceColor.needsUpdate=true;BAR.forEach((q,j)=>bar.setColorAt(j,tc.set({r:'#ff3b2f',y:'#ffc62e',g:'#2ee67a'}[tf.st[q[3]]])));bar.instanceColor.needsUpdate=true}
    beam.material.opacity=.5*sst(.15,.8,nl);beam.visible=beam.material.opacity>.01;if(beam.visible){let j=0;for(const v of tf.near){const e=v.ty==4?.6:0;O.position.set(v.x+Math.sin(v.ry)*e,0,v.z+Math.cos(v.ry)*e);O.rotation.set(0,v.ry,0);O.scale.setScalar(e?1.35:1);O.updateMatrix();beam.setMatrixAt(j++,O.matrix)}beam.count=j;beam.instanceMatrix.needsUpdate=true}
    rainL.visible=rain>.03;if(rainL.visible){rm.uniforms.t.value=t%600;rm.uniforms.o.value=.85*rain*(1-.35*n);rm.uniforms.c.value.set(player.x,0,player.z+2)}}
  function setQuality(l){sun.castShadow=!l;tf.setQ(l?.6:1);rg.setDrawRange(0,l?RN:Infinity)}
  function vehicle(look={}){const o=fix=newOut();M.identity();bike(look.paint||'#c8433a',{box:look.box,boxc:look.boxc});fix=null;const g=new THREE.Group(),h=new THREE.Mesh(bufs(o),gm);h.castShadow=true;h.receiveShadow=true;g.add(h);return g}
  chunks={};ground=far=sg=null;
  return{boxes:myBoxes,doors:D2,litter:L2,gates,bounds,mapCanvas,toMap,setRoom,update,hitTraffic:tf.hit,vehicle,setQuality,light:tf.light,cutaway:true,setCutaway:v=>{U.cut.value=v?1:0},traffic:tf}}
return{build};
})();
