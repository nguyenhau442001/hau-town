/* Lõi game: khung hình, camera, đi lại, va chạm, tương tác. Nội dung ở data.js, luật chơi ở rpg.js. */
(()=>{
if(!window.World){document.querySelector('#stage').innerHTML='<div style="position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:24px"><h1>Tân Binh Tân Bình</h1><p>Khu phố đang xây, bạn quay lại sau chút nhé.</p></div>';return}
const $=s=>document.querySelector(s),stage=$('#stage'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mobile=matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<500;
let R;try{R=new THREE.WebGLRenderer({antialias:!mobile,powerPreference:'high-performance'})}catch(e){}
if(!R){stage.innerHTML='<p style="padding:24px">Trình duyệt này chưa bật được WebGL nên chưa chơi được. Bạn thử Chrome, Edge hoặc Safari bản mới nhé.</p>';return}
R.shadowMap.enabled=true;R.shadowMap.type=mobile?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;
let ratio=Math.min(mobile?1.5:1.75,devicePixelRatio);R.setPixelRatio(ratio);
stage.prepend(R.domElement);const cv=R.domElement;cv.setAttribute('aria-hidden','true');
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.3,240),W=World.build(sc,{mobile});

/* ---------- nhân vật ---------- */
const disc=new THREE.CircleGeometry(.42,20).rotateX(-Math.PI/2),discM=new THREE.MeshBasicMaterial({color:'#141a30',transparent:true,opacity:.26,depthWrite:false});
const me=new THREE.Group();sc.add(me);const halo=new THREE.PointLight('#ffdfb0',0,8,1.4);sc.add(halo);let body=null,bike=null,bikeKey='';
const P={x:-37,z:22,ry:0,vx:0,vz:0,riding:false,w:0,act:'idle',actT:0,stun:0,goal:null,stuck:0};
function wear(look){if(body){me.remove(body);disposeAvatar(body)}body=avatar(look,'full');me.add(body)}
let trying=false,lookKey='',roomKey='';
// đồ, xe, nội thất đổi ở bảng nào thì ngoài phố cũng đổi theo
function sync(){if(!RPG.s)return;const r=RPG.s.room.join();if(r!=roomKey){roomKey=r;W.setRoom(RPG.s.room)}if(trying)return;const l=RPG.look(),k=JSON.stringify(l);if(k!=lookKey){lookKey=k;wear(l)}setBike()}
function setBike(){const b=RPG.bikeLook?RPG.bikeLook():{paint:'#c8433a',box:false},k=JSON.stringify(b);if(k==bikeKey)return;bikeKey=k;if(bike)me.remove(bike);bike=W.vehicle(b);bike.visible=P.riding;me.add(bike)}
const folk=Object.entries(DATA.npcs).map(([id,n],i)=>{const g=avatar({...n.look,act:n.act||n.look.act},'stand',i+1),k=n.scale||1;g.scale.multiplyScalar(k);g.position.set(n.x,.02,n.z);g.rotation.y=n.ry||0;
  g.add(new THREE.Mesh(disc,discM));sc.add(g);return{id,n,g,x:n.x,z:n.z,r:n.ry||0,h:2.05*k}});
// người qua đường: đi tới lui giữa hai điểm trên vỉa hè
const WALK=[[-49,-6.7,-12,-6.7],[17,6.4,49,6.4],[49,-6.4,17,-6.4],[6.7,14,6.7,42],[-50,24.6,-19,24.6],[-6.7,-42,-6.7,-12]];
const WL=[{hs:'long',tor:'#f3b6c6',up:'#f3b6c6',col:'#f3b6c6',pants:'#46507a',hair:'#3b2a26'},{k:2,tor:'#dfe8f5',up:'#dfe8f5',col:'#dfe8f5',pants:'#33415f',hat:'helmet',hatc:'#3b7bff'},{hs:'bun',tor:'#a686c9',up:'#a686c9',col:'#a686c9',pants:'#a686c9',hat:'la'},{tor:'#f2a03f',up:'#f2a03f',col:'#f2a03f',pants:'#3c4a63',hat:'cap',hatc:'#1f8f83'},{hs:'bun',tor:'#7cc3a2',up:'#7cc3a2',col:'#7cc3a2',pants:'#4a4f63'},{hs:'short',tor:'#ffffff',up:'#ffffff',col:'#ffffff',pants:'#25345c',gl:1}];
const crowd=WALK.map((p,i)=>{const g=avatar(WL[i],'walk',i+9);g.add(new THREE.Mesh(disc,discM));sc.add(g);return{g,p,l:Math.hypot(p[2]-p[0],p[3]-p[1]),d:i*7,s:1.3+i*.12,J:g.userData.J}});

/* ---------- mốc chỉ đường, ve chai ---------- */
const pinM=new THREE.MeshBasicMaterial({color:'#ffd23f'}),pin=new THREE.Mesh(new THREE.ConeGeometry(.26,.5,4).rotateX(Math.PI),pinM);sc.add(pin);
const ringM=new THREE.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:.75,depthWrite:false,side:2}),ring=new THREE.Mesh(new THREE.RingGeometry(1.1,1.45,36).rotateX(-Math.PI/2),ringM);sc.add(ring);
const arrow=new THREE.Mesh(new THREE.ConeGeometry(.16,.5,3).rotateX(Math.PI/2),pinM);sc.add(arrow);
const tap=new THREE.Mesh(new THREE.RingGeometry(.22,.34,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.8,depthWrite:false}));tap.visible=false;sc.add(tap);
const N=10,junk=[],junkI=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.13,.42,8),new THREE.MeshLambertMaterial({color:'#8fe0ff',emissive:'#2b7fa8',emissiveIntensity:.5}),N),O=new THREE.Object3D();junkI.frustumCulled=false;sc.add(junkI);
const litter=()=>{for(let i=0;i<50;i++){const q=W.litter[Math.floor(Math.random()*W.litter.length)];if(!junk.some(j=>j.x==q.x&&j.z==q.z))return{x:q.x,z:q.z,wait:0}}return{...W.litter[0],wait:0}};
for(let i=0;i<Math.min(N,W.litter.length-1);i++)junk.push(litter());

/* ---------- va chạm ---------- */
const near=(b,x,z,r)=>x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r;
const hit=(x,z,r=.4)=>x<W.bounds.x0+r||x>W.bounds.x1-r||z<W.bounds.z0+r||z>W.bounds.z1-r||W.boxes.some(b=>near(b,x,z,r))||folk.some(f=>Math.hypot(f.x-x,f.z-z)<r+.32);
function step(dx,dz){const n=Math.ceil(Math.hypot(dx,dz)/.3)||1;let moved=0;for(let i=0;i<n;i++){const x=P.x+dx/n,z=P.z+dz/n;
  if(!hit(x,z)){P.x=x;P.z=z;moved++}else if(!hit(x,P.z)){P.x=x;moved+=.5}else if(!hit(P.x,z)){P.z=z;moved+=.5}}return moved/n}
function free(){if(!hit(P.x,P.z))return;for(let r=.4;r<12;r+=.4)for(let a=0;a<6.28;a+=.4){const x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r;if(!hit(x,z)){P.x=x;P.z=z;return}}}

/* ---------- điều khiển ---------- */
let lookT=0,lift=0,liftX=0,yaw=0,pitch=.56,zoom=1,playing=false,rain=0,rainT=0,rainNext=90+Math.random()*120,t=0;
const keys=new Set(),typing=e=>/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
const DIR={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
addEventListener('keydown',e=>{if(!playing||UI.busy()||typing(e)||e.ctrlKey||e.metaKey||e.altKey)return;if(DIR[e.code]){keys.add(e.code);P.goal=null;e.preventDefault()}
  if(e.repeat)return;if(e.code=='KeyE'||e.code=='Enter'&&e.target.tagName!='BUTTON'){e.preventDefault();act()}if(e.code=='KeyF')ride();if(e.code=='Space'&&e.target.tagName!='BUTTON'){e.preventDefault();emote('jump')}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
const pt=new Map();let mv=0,pinch=0;const ray=new THREE.Raycaster(),floor=new THREE.Plane(new THREE.Vector3(0,1,0),0);
cv.addEventListener('pointerdown',e=>{if(!pt.size)mv=0;pt.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{const o=pt.get(e.pointerId);if(!o)return;const x=e.clientX-o[0],y=e.clientY-o[1];pt.set(e.pointerId,[e.clientX,e.clientY]);
  if(pt.size==2){const[a,b]=[...pt.values()],l=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)setZoom(zoom*pinch/l);pinch=l;mv=99}else{mv+=Math.abs(x)+Math.abs(y);if(mv>8){lookT=1.6;yaw-=x*.006;pitch=Math.max(.3,Math.min(1.2,pitch+y*.004))}}});
const up=e=>{const had=pt.delete(e.pointerId);if(!had||e.type!='pointerup'||mv>8||pt.size||!playing||UI.busy())return;const r=cv.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);const q=ray.ray.intersectPlane(floor,new THREE.Vector3());if(!q||Math.hypot(q.x-P.x,q.z-P.z)>45)return;
  P.goal=[q.x,q.z];P.stuck=0;tap.position.set(q.x,.09,q.z);tap.visible=true};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
const setZoom=z=>zoom=Math.max(.45,Math.min(1.7,z));cv.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(e.deltaY*.0012))},{passive:false});

function ride(){if(!playing||UI.busy())return;P.riding=!P.riding;setBike();bike.visible=P.riding;P.act='idle';P.w=0}
function emote(id){if(!playing||P.riding)return;P.act=id;P.actT=id=='jump'?.62:2.6;P.goal=null}
/* ---------- tương tác ---------- */
let focus=null;
function find(){let b=null,m=2.6;const c=(o,x,z,r=2.6)=>{const l=Math.hypot(x-P.x,z-P.z);if(l<r&&l<m){m=l;b=o}};
  for(const f of folk)c({k:'npc',id:f.id,f,label:'Nói chuyện với '+f.n.name},f.x,f.z);
  c({k:'room',label:'Vào phòng'},-40,17.5,2);
  junk.forEach((j,i)=>{if(!j.wait)c({k:'junk',i,label:'Nhặt ve chai'},j.x,j.z,1.7)});
  for(const g of W.gates)c({k:'gate',g,label:'Xem bảng thông báo'},g.x,g.z,4.5);return b}
function act(){if(!playing||UI.busy()||!focus)return;const f=focus;keys.clear();P.goal=null;P.vx=P.vz=0;
  if(f.k=='npc'){f.f.face=Math.atan2(P.x-f.f.x,P.z-f.f.z);P.ry=f.f.face+Math.PI;talk(RPG.talk(f.id))}
  else if(f.k=='room')UI.open('room',{});
  else if(f.k=='junk'){const r=RPG.pickScrap();if(r&&r.ok)junk[f.i].wait=25+Math.random()*30}
  else UI.toast(f.g.name+' đang rào lại, mai mốt mới mở.','info')}
function talk(n){if(!n)return UI.close();if(n.open)return openFrom(n);UI.dialog(n,c=>talk(RPG.choose(c)),()=>{})}
function openFrom(r){if(r.open=='delivery'){UI.close();startJob(r)}else UI.open(r.open,r)}
function startJob(r){if(!RPG.startJob(W.doors,P.x,P.z,{rain:rain>.4,rush:rush(),src:r.src}))UI.toast('Giao xong đơn đang cầm đã.','info')}
const later=n=>{if(n)setTimeout(()=>{if(!UI.busy())talk(n)},900)};
const hour=()=>RPG.s?.hour??9,rush=()=>{const h=hour();return h>=7&&h<9||h>=17&&h<19},job=()=>RPG.s?.job;
function target(){if(job())return job().to;const q=RPG.target();if(!q)return null;if(q.npc){const f=folk.find(f=>f.id==q.npc);return f&&{x:f.x,z:f.z,npc:f}}if(q.place=='room')return{x:-40,z:17.5};
  if(q.place=='delivery'){const f=folk.find(f=>f.id=='chuTu');return{x:f.x,z:f.z,npc:f}}
  if(q.place=='scrap'){let b=null,m=1e9;for(const j of junk)if(!j.wait){const l=Math.hypot(j.x-P.x,j.z-P.z);if(l<m){m=l;b=j}}return b}return null}

/* ---------- khung hình ---------- */
const look=new THREE.Vector3(P.x,1.2,P.z);let dist=13,bump=0,hudT=0,camAt=null;
const turn=(a,b,k)=>a+(((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI)*k;
function size(){const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;R.setSize(r.width,r.height,false);cam.aspect=r.width/r.height;cam.fov=cam.aspect<.8?46:38;cam.updateProjectionMatrix()}
// lái xe: xe chỉ chạy theo hướng đầu xe, bẻ lái từ từ, cua gắt thì tự giảm tốc; kéo ngược là thắng rồi lùi
function steer(x,z,top,back,far,dt){const wet=rain>.4,l=Math.min(1,Math.hypot(x,z));let v=P.vx*Math.sin(P.ry)+P.vz*Math.cos(P.ry),want=0,w=0,rate=1.2;
  if(l>.12){const d=turn(0,Math.atan2(x,z)-P.ry,1);
    if(back){want=v>.5?0:-2.2;rate=wet?3:4.5}
    else{const m=3.3-1.5*Math.min(1,Math.abs(v)/12);w=Math.max(-m,Math.min(m,d*2.8));want=top*l*(1-.5*Math.min(1,Math.abs(d)/1.6))*Math.max(.25,Math.min(1,far/5));rate=want<v?3:wet?1.2:1.7}}
  P.w+=(w-P.w)*(1-Math.exp(-dt*9));P.ry+=P.w*dt*Math.min(1,.35+Math.abs(v)/3);v+=(want-v)*(1-Math.exp(-dt*rate));if(!l&&Math.abs(v)<.12)v=0;P.vx=Math.sin(P.ry)*v;P.vz=Math.cos(P.ry)*v;
  // camera từ từ xoay theo đuôi xe, trừ lúc người chơi đang tự xoay
  lookT=Math.max(0,lookT-dt);if(!still&&!lookT&&v>1.5&&!back)yaw=turn(yaw,P.ry+Math.PI,1-Math.exp(-dt*1.6*Math.min(1,v/6)))}
function move(dt){
  let x=0,z=0;const busy=!playing||UI.busy();if(busy){keys.clear();P.goal=null}else{for(const k of keys)if(DIR[k]){x+=DIR[k][0];z+=DIR[k][1]}x+=UI.stick.x;z+=UI.stick.y}
  let l=Math.hypot(x,z),back=l>.12&&z/l>.8,far=9;if(l>.12){P.goal=null;const s=Math.sin(yaw),c=Math.cos(yaw);[x,z]=[x*c+z*s,z*c-x*s];if(l>1){x/=l;z/=l}}
  else if(P.goal){x=P.goal[0]-P.x;z=P.goal[1]-P.z;l=Math.hypot(x,z);far=l;if(l<(P.riding?1.3:.35)){P.goal=null;x=z=0}else{const s=Math.min(1,l/1.2);x=x/l*s;z=z/l*s}}else x=z=0;
  if(!P.goal)tap.visible=false;
  P.stun=Math.max(0,P.stun-dt);bump=Math.max(0,bump-dt);const v=RPG.speed(P.riding,rain>.4)*(P.stun?.25:1),k=1-Math.exp(-dt*12);
  if(P.riding)steer(x,z,v,back,far,dt);else{P.vx+=(x*v-P.vx)*k;P.vz+=(z*v-P.vz)*k}const sp=Math.hypot(P.vx,P.vz);
  if(sp>.15){const m=step(P.vx*dt,P.vz*dt);if(m<.4){P.vx*=.6;P.vz*=.6;if(P.goal&&(P.stuck+=dt)>.6)P.goal=null}else P.stuck=0;if(!P.riding)P.ry=turn(P.ry,Math.atan2(P.vx,P.vz),1-Math.exp(-dt*10));if(P.act!='jump'){P.act='idle'}}
  if(P.riding&&sp>2&&!bump&&W.hitTraffic(P.x,P.z)){bump=2.5;P.stun=1.1;RPG.bump()}
  P.actT-=dt;if(P.actT<=0&&P.act!='idle')P.act='idle';return sp}
function frame(dt){t+=dt;
  const sp=move(dt),mvg=sp>.5;
  if(playing){rainNext-=dt;if(rainNext<0&&!rainT){rainT=55+Math.random()*45;UI.toast('Mưa rồi! Đường trơn, chạy chậm thôi.','info')}if(rainT){rainT=Math.max(0,rainT-dt);if(!rainT)rainNext=170+Math.random()*200}
    if(!UI.busy()){RPG.tick(dt,{moving:mvg,riding:P.riding,rain:rain>.4});const j=job();if(j&&Math.hypot(j.to.x-P.x,j.to.z-P.z)<2.2){const r=RPG.finishJob();emote('jump');later(r&&r.event)}}
    if(RPG.s)RPG.s.pos={x:P.x,z:P.z}}
  rain+=((rainT>0?1:0)-rain)*Math.min(1,dt*.6);
  me.position.set(P.x,0,P.z);me.rotation.y=P.ry;
  if(body){const a=P.riding?'ride':P.act!='idle'?P.act:mvg?'walk':'idle';animate(body,P.act=='jump'?.62-P.actT>0?(.62-P.actT)*.66:0:mvg&&!P.riding?t*(.6+sp*.1):t,1-Math.exp(-dt*14),a);body.position.y=P.riding?.12:0;
    me.rotation.z=P.riding&&!still?Math.max(-.3,Math.min(.3,-P.w*.15*Math.min(1,sp/7))):0}
  for(const f of folk){const l=Math.hypot(f.x-P.x,f.z-P.z);f.g.visible=l<48;if(l>7)f.face=undefined;f.g.rotation.y=turn(f.g.rotation.y,f.face??f.r,1-Math.exp(-dt*6));if(!still)f.g.scale.y=f.g.scale.x*(1+.012*Math.sin(t*2.2+f.x))}
  for(const c of crowd){const wait=Math.hypot(c.g.position.x-P.x,c.g.position.z-P.z)<1.1;if(!wait)c.d+=c.s*dt;const u=c.d%(2*c.l),f=u<c.l?u/c.l:2-u/c.l,p=c.p,r=Math.atan2(p[2]-p[0],p[3]-p[1])+(u<c.l?0:Math.PI);
    c.g.position.set(p[0]+(p[2]-p[0])*f,.02,p[1]+(p[3]-p[1])*f);c.g.rotation.y=turn(c.g.rotation.y,r,Math.min(1,dt*6));const vis=Math.hypot(c.g.position.x-P.x,c.g.position.z-P.z)<38;c.g.visible=vis;
    if(vis){const s=wait?0:Math.sin(c.d*4.4)*.55;c.J.legL.rotation.x=s;c.J.legR.rotation.x=-s;c.J.armL.rotation.x=-s;c.J.armR.rotation.x=s;c.J.armL.rotation.z=-.15;c.J.armR.rotation.z=.15}}
  junk.forEach((j,i)=>{if(j.wait&&(j.wait-=dt)<=0)junk[i]=j=litter();O.position.set(j.x,j.wait?-5:.3+.08*Math.sin(t*3+i),j.z);O.rotation.set(.5,t+i,0);O.updateMatrix();junkI.setMatrixAt(i,O.matrix)});junkI.instanceMatrix.needsUpdate=true;
  // mốc
  const jb=playing&&job(),g=playing?target():null;pin.visible=ring.visible=!!g;arrow.visible=false;
  if(g){const h=g.npc?g.npc.h+.75:jb?2.6:1.3;pin.position.set(g.x,h+(still?0:.14*Math.sin(t*4)),g.z);pin.rotation.y=t;ring.position.set(g.x,.08,g.z);const s=jb?1.35:.8;ring.scale.set(s,1,s);
    const l=Math.hypot(g.x-P.x,g.z-P.z);if(l>6){const a=Math.atan2(g.x-P.x,g.z-P.z);arrow.visible=true;arrow.position.set(P.x+Math.sin(a)*1.35,.25,P.z+Math.cos(a)*1.35);arrow.rotation.y=a}}
  W.update(dt,t,{hour:hour(),rain,player:{x:P.x,z:P.z,riding:P.riding},rush:rush()});
  {const h=hour(),n=Math.max(0,Math.min(1,h>12?(h-17.3)/1.2:(6.2-h)/1));halo.intensity=9*n;halo.position.set(P.x+Math.sin(yaw)*1.8,2.8,P.z+Math.cos(yaw)*1.8)}
  camera(dt);
  if(playing){focus=find();UI.prompt(UI.busy()||!focus?null:focus.label);if((hudT-=dt)<0){hudT=.12;sync();UI.hud(RPG.s,{rain:rain>.4,rush:rush(),riding:P.riding,light:P.riding&&W.light?W.light(P.x,P.z,Math.sin(P.ry),Math.cos(P.ry)):null});UI.job(jb?{left:jb.left,total:jb.time,pay:jb.pay}:null);
    P.yaw=yaw;UI.minimap(W,P,[...folk.map(f=>({x:f.x,z:f.z,kind:'npc'})),...(g?[{x:g.x,z:g.z,kind:jb?'job':'quest'}]:[])])}}
  R.render(sc,cam)}
function camera(dt){
  const intro=!playing||trying,sm=cam.aspect<.8,D0=intro?(sm?6.6:5.4):13*zoom*(P.riding?1.15:1),e=intro?.16:pitch,ya=intro?0:yaw;
  const k=1-Math.exp(-dt*(intro?4:9));look.x+=(P.x-look.x)*k;look.z+=(P.z-look.z)*k;look.y+=((intro?.85:1.2)-look.y)*k;
  const dx=Math.sin(ya)*Math.cos(e),dy=Math.sin(e),dz=Math.cos(ya)*Math.cos(e);let free=D0;
  // nhà che thì kéo camera lại gần
  const bs=W.cutaway?[]:W.boxes.filter(b=>b.h>1.5&&near(b,look.x+dx*D0/2,look.z+dz*D0/2,D0/2+1));
  for(let d=1.5;d<D0&&free==D0;d+=.3){const x=look.x+dx*d,y=look.y+dy*d,z=look.z+dz*d;for(const b of bs)if(y<b.h+.3&&near(b,x,z,.25)){free=Math.max(2.6,d-.4);break}}
  dist+=(free-dist)*(1-Math.exp(-dt*(free<dist?14:3)));
  {const i=UI.inset(),q=Math.min(1,dt*7);liftX+=(i.right/2-liftX)*q;lift+=(i.bottom/2-lift)*q;
    if(lift>.5||liftX>.5){const w=stage.clientWidth,h=stage.clientHeight;cam.setViewOffset(w,h,liftX,lift,w,h)}else if(cam.view)cam.clearViewOffset()}
  cam.position.set(look.x+dx*dist,look.y+dy*dist,look.z+dz*dist);cam.lookAt(look)}

/* ---------- vào game ---------- */
function begin(){trying=false;lookKey=roomKey='';sync();free();yaw=0;playing=true;P.ry=0;document.activeElement?.blur?.()}
UI.onPreview=l=>{trying=!!l;lookKey='';if(l)wear(l);else if(!RPG.s)wear(DATA.presets.def)};
UI.init({onAction:act,onRide:ride,onEmote:emote,getMap:()=>W,
  onStart(p){if(p)RPG.new(p);else if(!RPG.load())return;const q=!p&&RPG.s.pos;P.x=q?q.x:-37;P.z=q?q.z:22;begin()}});
RPG.on('toast',e=>UI.toast(e.text,e.kind));
let slow=0,n=0,low=false,last=0;
function adapt(dt){if(document.hidden||low)return;n++;slow+=dt;if(n<90)return;if(slow/n>.03){if(ratio>1){ratio=1;R.setPixelRatio(1);size()}else{low=true;W.setQuality(true)}}n=slow=0}
new ResizeObserver(size).observe(stage);size();
wear(DATA.presets.def);free();
UI.start(RPG.hasSave());
R.setAnimationLoop(ms=>{const raw=(ms-last)/1000,dt=Math.min(.05,raw);last=ms;if(raw<.5)adapt(raw);frame(dt)});
window.__game={P,W,R,sc,cam,folk,frame,hit,get job(){return job()},set rain(v){rainT=v},view(y,p,z){yaw=y;pitch=p;zoom=z}};
})();
