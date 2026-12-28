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
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.3,240),W=World.build(sc,{mobile}),S=W.spots;

/* ---------- nhân vật ---------- */
const disc=new THREE.CircleGeometry(.42,20).rotateX(-Math.PI/2),discM=new THREE.MeshBasicMaterial({color:'#141a30',transparent:true,opacity:.26,depthWrite:false});
const me=new THREE.Group();sc.add(me);const halo=new THREE.PointLight('#ffdfb0',0,8,1.4);sc.add(halo);let body=null,bike=null,bikeKey='';
const P={x:S.start.x,z:S.start.z,ry:0,vx:0,vz:0,riding:false,w:0,act:'idle',actT:0,stun:0,goal:null,stuck:0};
function wear(look){if(body){me.remove(body);disposeAvatar(body)}body=avatar(look,'full');me.add(body)}
let trying=false,lookKey='',roomKey='';
// đồ, xe, nội thất đổi ở bảng nào thì ngoài phố cũng đổi theo
function sync(){if(!RPG.s)return;const r=RPG.s.room.join();if(r!=roomKey){roomKey=r;W.setRoom(RPG.s.room)}if(trying)return;const l=P.riding?RPG.rideLook():RPG.look(),k=JSON.stringify(l);if(k!=lookKey){lookKey=k;wear(l)}setBike()}
function setBike(){const b=RPG.bikeLook?RPG.bikeLook():{paint:'#c8433a',box:false},k=JSON.stringify(b);if(k==bikeKey)return;bikeKey=k;if(bike)me.remove(bike);bike=W.vehicle(b);bike.visible=P.riding;me.add(bike)}
const folk=Object.entries(DATA.npcs).map(([id,n],i)=>{const o=S[id],g=avatar({...n.look,act:n.act||n.look.act},'stand',i+1),k=n.scale||1;g.scale.multiplyScalar(k);g.position.set(o.x,.02,o.z);g.rotation.y=o.ry||0;
  g.add(new THREE.Mesh(disc,discM));sc.add(g);return{id,n,g,x:o.x,z:o.z,r:o.ry||0,h:2.05*k}});
// các chốt công an: thấy lỗi trong tầm mắt là thổi còi
const COP={k:1,tor:'#d8b25a',up:'#d8b25a',fo:0,col:'#d8b25a',pants:'#c9a24c',hair:'#26222b',hs:'short',hat:'helmet',hatc:'#ffffff'};
const COPS=S.cops.map((c,i)=>{const g=avatar({...COP,skin:['#e0ad84','#f3cba9','#d9a57c'][i%3]},'stand',20+i);g.position.set(c.x,.02,c.z);g.rotation.y=c.ry||0;g.add(new THREE.Mesh(disc,discM));sc.add(g);folk.push({id:'cop'+i,cop:true,n:{name:'cảnh sát giao thông'},g,x:c.x,z:c.z,r:c.ry||0,h:2.05});return{x:c.x,z:c.z,see:24}});
COPS.push({x:S.anhLam.x,z:S.anhLam.z,see:26});
// người qua đường: đi tới lui theo vỉa hè, lối công viên
const WL=[{hs:'long',tor:'#f3b6c6',up:'#f3b6c6',col:'#f3b6c6',pants:'#46507a',hair:'#3b2a26'},{k:2,tor:'#dfe8f5',up:'#dfe8f5',col:'#dfe8f5',pants:'#33415f',hat:'helmet',hatc:'#3b7bff'},{hs:'bun',tor:'#a686c9',up:'#a686c9',col:'#a686c9',pants:'#a686c9',hat:'la'},{tor:'#f2a03f',up:'#f2a03f',col:'#f2a03f',pants:'#3c4a63',hat:'cap',hatc:'#1f8f83'},{hs:'bun',tor:'#7cc3a2',up:'#7cc3a2',col:'#7cc3a2',pants:'#4a4f63'},{hs:'short',tor:'#ffffff',up:'#ffffff',col:'#ffffff',pants:'#25345c',gl:1},{hs:'long',tor:'#e8573f',up:'#e8573f',col:'#e8573f',pants:'#2b2c36'},{hs:'short',tor:'#5a8fd0',up:'#5a8fd0',col:'#ffffff',pants:'#4a4038'},{hs:'bun',tor:'#ffd23f',up:'#ffd23f',col:'#ffd23f',pants:'#3c4a63'}];
// chỗ đi học, đi làm, đi chơi: bảng tên đứng trước cửa nhà thật gần tọa độ đã chọn
const spots=Object.entries(DATA.places).map(([id,p])=>{let b=W.doors[0],m=1e9;for(const d of W.doors){const l=Math.hypot(d.x-p.x,d.z-p.z);if(l<m){m=l;b=d}}
  const c=document.createElement('canvas');c.width=512;c.height=224;const tx=new THREE.CanvasTexture(c),draw=()=>{const q=c.getContext('2d');q.clearRect(0,0,512,224);q.fillStyle=p.color;q.strokeStyle='#ffffff';q.lineWidth=12;q.beginPath();q.roundRect(10,10,492,180,34);q.fill();q.stroke();q.fillStyle='#ffffff';q.beginPath();q.moveTo(236,190);q.lineTo(256,218);q.lineTo(276,190);q.fill();q.textAlign='center';q.textBaseline='middle';q.font='800 76px "Baloo 2",system-ui,sans-serif';q.fillText(p.sign,256,82,460);q.fillStyle='#ffe27a';q.font='700 42px "Baloo 2",system-ui,sans-serif';q.fillText(p.sub,256,148,460);tx.needsUpdate=true};draw();document.fonts?.load?.('800 76px "Baloo 2"','Hé Lô').then(draw).catch(()=>{});tx.colorSpace=THREE.SRGBColorSpace;
  const g=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthWrite:false}));g.scale.set(3.3,1.44,1);g.position.set(b.x,3.7,b.z);const o=new THREE.Mesh(new THREE.RingGeometry(.8,1.02,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:p.color,transparent:true,opacity:.85,depthWrite:false}));o.position.set(b.x,.07,b.z);sc.add(g,o);W.labels.push({name:p.sign,x:b.x,z:b.z,kind:'area'});return{id,p,g,o,x:b.x,z:b.z}});
const crowd=S.walks.map((p,i)=>{const g=avatar(WL[i%WL.length],'walk',i+9);g.traverse(o=>o.castShadow=false);g.add(new THREE.Mesh(disc,discM));sc.add(g);const c=[0];for(let k=1;k<p.length;k++)c.push(c[k-1]+Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]));return{g,p,c,l:c[c.length-1],d:i*7,s:1.3+i%9*.12,k:0,J:g.userData.J}});

/* ---------- mốc chỉ đường, ve chai ---------- */
const pinM=new THREE.MeshBasicMaterial({color:'#ffd23f'}),pin=new THREE.Mesh(new THREE.ConeGeometry(.26,.5,4).rotateX(Math.PI),pinM);sc.add(pin);
const ringM=new THREE.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:.75,depthWrite:false,side:2}),ring=new THREE.Mesh(new THREE.RingGeometry(1.1,1.45,36).rotateX(-Math.PI/2),ringM);sc.add(ring);
const arrow=new THREE.Mesh(new THREE.ConeGeometry(.16,.5,3).rotateX(Math.PI/2),pinM);sc.add(arrow);
const tap=new THREE.Mesh(new THREE.RingGeometry(.22,.34,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.8,depthWrite:false}));tap.visible=false;sc.add(tap);
const N=10,junk=[],junkI=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.13,.42,8),new THREE.MeshLambertMaterial({color:'#8fe0ff',emissive:'#2b7fa8',emissiveIntensity:.5}),N),O=new THREE.Object3D();junkI.frustumCulled=false;sc.add(junkI);
// ve chai mọc quanh người chơi, xa quá thì dời lại gần
const litter=()=>{const n=W.litter.length;for(let i=0;i<120;i++){const q=W.litter[Math.floor(Math.random()*n)],l=Math.hypot(q.x-P.x,q.z-P.z);if((l>9&&l<60||i>90)&&!junk.some(j=>j.x==q.x&&j.z==q.z))return{x:q.x,z:q.z,wait:0}}return{...W.litter[0],wait:0}};
for(let i=0;i<Math.min(N,W.litter.length-1);i++)junk.push(litter());

/* ---------- va chạm ---------- */
const hit=(x,z,r=.4)=>W.blocked(x,z,r)||folk.some(f=>Math.abs(f.x-x)<1.2&&Math.hypot(f.x-x,f.z-z)<r+.32);
// đang chạy xe thì đầu xe (hoặc đuôi khi lùi) cũng không được chui vô tường
function step(dx,dz){const n=Math.ceil(Math.hypot(dx,dz)/.3)||1,f=Math.sign(dx*Math.sin(P.ry)+dz*Math.cos(P.ry))||1,C=big(),L=C?1.3:.62,r=C?.8:.3,ex=P.riding?Math.sin(P.ry)*L*f:0,ez=P.riding?Math.cos(P.ry)*L*f:0,tip=P.riding&&[r,C?.6:.12].find(q=>!W.blocked(P.x+ex,P.z+ez,q)),mid=C&&!hit(P.x,P.z,.8)?.8:.4,no=(x,z)=>hit(x,z,mid)||tip&&W.blocked(x+ex,z+ez,tip);let moved=0;
  for(let i=0;i<n;i++){const x=P.x+dx/n,z=P.z+dz/n;if(!no(x,z)){P.x=x;P.z=z;moved++}else if(Math.abs(dx)>Math.abs(dz)*.08&&!no(x,P.z)){P.x=x;moved+=.5}else if(Math.abs(dz)>Math.abs(dx)*.08&&!no(P.x,z)){P.z=z;moved+=.5}
    else for(const a of W.blocked(x,z,mid)?[.6,-.6,1.15,-1.15]:[.6,-.6,1.15,-1.15,1.5,-1.5]){const c=Math.cos(a),s=Math.sin(a),e=Math.max(c,.4)/n,X=P.x+(dx*c+dz*s)*e,Z=P.z+(dz*c-dx*s)*e;if(!no(X,Z)){P.x=X;P.z=Z;moved+=.5;break}}} // chạm xéo thì trượt qua, đâm thẳng mặt người thì lách
  return moved/n}
// xe cộ, người qua đường là vật cứng: đẩy người chơi ra, trả về độ mạnh cú đụng
function crash(){let hard=0;const sn=Math.sin(P.ry),cs=Math.cos(P.ry),C=big(),R0=C?.84:.36,pts=C?[1.3,0,-1.3]:P.riding?[.58,0,-.58]:[0];
  const push=(nx,nz,d,ox,oz)=>{const x=P.x+nx*d,z=P.z+nz*d;if(!hit(x,z)){P.x=x;P.z=z}else if(!hit(x,P.z))P.x=x;else if(!hit(P.x,z))P.z=z;const into=-((P.vx-ox)*nx+(P.vz-oz)*nz),own=-(P.vx*nx+P.vz*nz);hard=Math.max(hard,into);if(own>0){const k=Math.min(1,own/(Math.hypot(P.vx,P.vz)||1));if(P.riding){const q=1-k*1.15;P.vx*=q;P.vz*=q}else{P.vx+=nx*own;P.vz+=nz*own}}};
  for(const v of W.traffic.near){if(!v.on||Math.abs(v.x-P.x)>5||Math.abs(v.z-P.z)>5)continue;const tx=Math.sin(v.ry),tz=Math.cos(v.ry),hl=v.len/2;
    for(const o of pts){const dx=P.x+sn*o-v.x,dz=P.z+cs*o-v.z,a=dx*tx+dz*tz,b=dx*tz-dz*tx,ca=Math.max(-hl,Math.min(hl,a)),cb=Math.max(-v.hw,Math.min(v.hw,b));let ea=a-ca,eb=b-cb,l=Math.hypot(ea,eb),d=R0-l;if(d<=0)continue;
      if(l<1e-4){const pa=hl-Math.abs(a),pb=v.hw-Math.abs(b);if(pb<pa){ea=0;eb=Math.sign(b)||1;d=R0+pb}else{eb=0;ea=Math.sign(a)||1;d=R0+pa}}else{ea/=l;eb/=l}
      push(ea*tx+eb*tz,ea*tz-eb*tx,d+.01,v.tx*v.v,v.tz*v.v);if(a>-.2)v.v=0;else v.v*=.6}}
  for(const c of crowd){if(!(c.near<2))continue;const p=c.g.position;for(const o of pts){const dx=P.x+sn*o-p.x,dz=P.z+cs*o-p.z,l=Math.hypot(dx,dz)||.01,d=R0+.28-l;if(d>0)push(dx/l,dz/l,d+.01,0,0)}}
  // xoay tại chỗ mà đầu hay đuôi xe chạm tường thì nhích xe ra
  const tl=C?1.3:.62,tr=C?.6:.12;if(P.riding)for(const q of[1,-1])for(let i=0;i<4&&W.blocked(P.x+sn*tl*q,P.z+cs*tl*q,tr);i++){const x=P.x-sn*.06*q,z=P.z-cs*.06*q;if(hit(x,z))break;P.x=x;P.z=z}
  return hard}
function free(){if(!hit(P.x,P.z))return;for(let r=.4;r<12;r+=.4)for(let a=0;a<6.28;a+=.4){const x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r;if(!hit(x,z)){P.x=x;P.z=z;return}}P.x=S.start.x;P.z=S.start.z}

/* ---------- điều khiển ---------- */
let lookT=0,lift=0,liftX=0,yaw=0,pitch=.56,zoom=1,playing=false,rain=0,rainT=0,rainNext=90+Math.random()*120,t=0;
const keys=new Set(),typing=e=>/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
const DIR={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
addEventListener('keydown',e=>{if(!playing||UI.busy()||typing(e)||e.ctrlKey||e.metaKey||e.altKey)return;if(DIR[e.code]){keys.add(e.code);P.goal=null;e.preventDefault()}
  if(e.repeat)return;if(e.code=='KeyE'||e.code=='Enter'&&e.target.tagName!='BUTTON'){e.preventDefault();act()}if(e.code=='KeyF')ride();if(e.code=='KeyG')hail();if(e.code=='Space'&&e.target.tagName!='BUTTON'){e.preventDefault();kick?hitCau():emote('jump')}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
const pt=new Map();let mv=0,pinch=0;const ray=new THREE.Raycaster(),floor=new THREE.Plane(new THREE.Vector3(0,1,0),0);
cv.addEventListener('pointerdown',e=>{if(!pt.size)mv=0;pt.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{const o=pt.get(e.pointerId);if(!o)return;const x=e.clientX-o[0],y=e.clientY-o[1];pt.set(e.pointerId,[e.clientX,e.clientY]);
  if(pt.size==2){const[a,b]=[...pt.values()],l=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)setZoom(zoom*pinch/l);pinch=l;mv=99}else{mv+=Math.abs(x)+Math.abs(y);if(mv>8){lookT=1.6;yaw-=x*.006;pitch=Math.max(.3,Math.min(1.2,pitch+y*.004))}}});
const up=e=>{const had=pt.delete(e.pointerId);if(!had||e.type!='pointerup'||mv>8||pt.size)return;tapAt(e.clientX,e.clientY)};
function tapAt(cx,cy){if(!playing||UI.busy())return;const r=cv.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((cx-r.left)/r.width*2-1,1-(cy-r.top)/r.height*2),cam);const q=ray.ray.intersectPlane(floor,new THREE.Vector3());if(!q||Math.hypot(q.x-P.x,q.z-P.z)>45)return;
  P.goal=[q.x,q.z];P.stuck=0;tap.position.set(q.x,.09,q.z);tap.visible=true}
for(const n of['touchstart','touchmove'])cv.addEventListener(n,e=>e.preventDefault(),{passive:false});
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
const setZoom=z=>zoom=Math.max(.45,Math.min(1.7,z));cv.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(e.deltaY*.0012))},{passive:false});

// ô tô to hơn: cần chỗ trống mới lên được
const big=()=>P.riding&&!!RPG.xe().car,fits=a=>[1.25,0,-1.25].every(o=>!hit(P.x+Math.sin(a)*o,P.z+Math.cos(a)*o,.82));
function ride(){if(!playing||UI.busy()||kick||run)return;if(!P.riding&&!RPG.canRide())return UI.toast('Bằng lái hết điểm rồi. Tới chốt công viên gặp anh Lâm học lại luật.','bad');if(!P.riding&&RPG.xe().car){const q=W.rules(P.x,P.z),d=q.dir?Math.atan2(q.dir.x,q.dir.z):P.ry,a=[d,d+Math.PI,P.ry,P.ry+Math.PI/2].find(fits);if(a===undefined)return UI.toast('Chỗ này chật, ô tô vô không lọt. Ra đường lớn rồi lên xe.','bad');P.ry=a;yaw=a+Math.PI}P.riding=!P.riding;watch.t={};hudT=0;setBike();bike.visible=P.riding;P.act='idle';P.w=0}
function emote(id){if(!playing||P.riding||kick)return;P.act=id;P.actT=id=='jump'?.62:2.6;P.goal=null}
/* ---------- tương tác ---------- */
let focus=null;
function find(){let b=null,m=2.6;const c=(o,x,z,r=2.6)=>{const l=Math.hypot(x-P.x,z-P.z);if(l<r&&l<m){m=l;b=o}};
  for(const f of folk)if(!f.cop)c({k:'npc',id:f.id,f,label:'Nói chuyện với '+f.n.name},f.x,f.z);
  for(const s of spots)c({k:'place',s,label:'Vô '+s.p.name},s.x,s.z,2.4);
  c({k:'room',label:'Vào phòng'},S.room.x,S.room.z,2);
  junk.forEach((j,i)=>{if(!j.wait)c({k:'junk',i,label:P.riding?'Xuống xe nhặt ve chai':'Nhặt ve chai'},j.x,j.z,P.riding?2.6:1.7)});
  for(const g of W.gates)c({k:'gate',g,label:'Xem bảng thông báo'},g.x,g.z,4.5);return b}
function act(){if(!playing||UI.busy())return;if(kick)return hitCau();if(!focus)return;const f=focus;keys.clear();P.goal=null;P.vx=P.vz=0;
  if(f.k=='npc'){f.f.face=Math.atan2(P.x-f.f.x,P.z-f.f.z);P.ry=f.f.face+Math.PI;talk(RPG.talk(f.id))}
  else if(f.k=='room')UI.open('room',{});
  else if(f.k=='place'){if(P.riding)ride();talk(RPG.place(f.s.id))}
  else if(f.k=='junk'){if(P.riding)ride();const r=RPG.pickScrap();if(r&&r.ok)junk[f.i].wait=25+Math.random()*30}
  else UI.toast(f.g.name+' đang rào lại, mai mốt mới mở.','info')}
function talk(n){if(!n)return UI.close();if(n.fade){const f=n.fade;n.fade=null;UI.close();return UI.fade(()=>{},{icon:'sun',text:f.text,sub:f.sub,done:()=>talk(n)})}if(n.open)return openFrom(n);UI.dialog(n,c=>talk(RPG.choose(c)),()=>{})}
// gọi xe: trả tiền, tua chút thời gian, xuống ngay chỗ cần tới
function hail(){if(!playing||UI.busy()||kick||run)return;const D=[['hem','Hẻm trọ','Về nhà',S.start],['cho','Chợ Tân Bình','Sạp cô Diệu, chú Bảy',S.coDieu],['bay','Ngã tư Bảy Hiền','Anh Tài, anh Phát, cô Ba',S.anhPhat],['cv','Công viên Hoàng Văn Thụ','Đá cầu, chạy bộ',S.anhLam],...spots.map(s=>[s.id,s.p.name,s.p.desc,s])].map(([id,name,sub,q])=>({id,name,sub,q,dist:Math.hypot(q.x-P.x,q.z-P.z)*1.3})).filter(d=>d.dist>26);
  const now={rain:rain>.4,rush:rush()};UI.open('hail',{list:D,now,date:()=>talk(RPG.dating()),go(id,kind){const d=D.find(d=>d.id==id),r=RPG.hail(d.dist,kind,now);if(!r.ok)return;if(P.riding){P.riding=false;setBike();bike.visible=false}
    UI.fade(()=>{P.x=d.q.x;P.z=d.q.z+(d.q.ry===undefined?0:1.7);P.vx=P.vz=0;P.goal=null;free();watch.px=P.x;watch.pz=P.z;watch.t={};look.set(P.x,1.2,P.z)},{icon:kind=='oto'?'car':'bike',text:'Tới nơi rồi',sub:r.text})}})}
function openFrom(r){if(r.open=='kick'||r.open=='run'){UI.close();return r.open=='kick'?startKick():startRun()}if(r.open=='delivery'){UI.close();startJob(r)}else UI.open(r.open,r)}
function startJob(r){if(!RPG.startJob(W.doors,P.x,P.z,{rain:rain>.4,rush:rush(),src:r.src,dist:pathLen}))UI.toast('Giao xong đơn đang cầm đã.','info')}
const pathLen=(x,z)=>{let l=0,a=P.x,b=P.z;for(const[c,d]of[...trip(P.x,P.z,x,z),[x,z]]){l+=Math.hypot(c-a,d-b);a=c;b=d}return l};
const later=n=>{if(n)setTimeout(()=>{if(!UI.busy())talk(n)},900)};
const hour=()=>RPG.s?.hour??9,rush=()=>{const h=hour();return h>=7&&h<9||h>=17&&h<19},job=()=>RPG.s?.job;
function target(){if(job())return job().to;if(run)return W.lap[run.i%8];if(kick)return null;const q=RPG.target();if(!q)return null;if(q.npc){const f=folk.find(f=>f.id==q.npc);return f&&{x:f.x,z:f.z,npc:f}}if(q.place=='room')return{x:S.room.x,z:S.room.z};
  if(q.place=='delivery'){const f=folk.find(f=>f.id=='chuTu');return{x:f.x,z:f.z,npc:f}}
  if(q.place=='scrap'){let b=null,m=1e9;for(const j of junk)if(!j.wait){const l=Math.hypot(j.x-P.x,j.z-P.z);if(l<m){m=l;b=j}}return b}return null}

/* ---------- luật giao thông: mỗi khung hình xem người chơi có phạm lỗi không ---------- */
const watch={t:{},cool:{},px:P.x,pz:P.z};let here={};
const zone=()=>Math.hypot(P.x-S.anhLam.x,P.z-S.anhLam.z)<90; // quanh công viên: chỗ nào cũng có công an
const seen=()=>zone()||COPS.some(c=>Math.hypot(c.x-P.x,c.z-P.z)<c.see);
function caught(type,cd=14){watch.cool[type]=cd;watch.t={};const n=RPG.caught(type);if(!n)return;keys.clear();P.goal=null;P.vx=P.vz=0;UI.dialog(n,c=>talk2(RPG.choose(c)),()=>RPG.settleFine())}
function talk2(n){if(!n)return UI.close();UI.dialog(n,c=>talk2(RPG.choose(c)),()=>RPG.settleFine())}
function patrol(dt,sp){
  const w=watch,x=P.x,z=P.z,ox=w.px,oz=w.pz,q=here=W.rules(x,z);w.px=x;w.pz=z;for(const k in w.cool)w.cool[k]=Math.max(0,w.cool[k]-dt);
  if(UI.busy()||kick||Math.hypot(x-ox,z-oz)>2)return;const hold=(k,on,s,cd)=>{w.t[k]=on?(w.t[k]||0)+dt:Math.max(0,(w.t[k]||0)-dt*1.5);if(on&&w.t[k]>s&&!w.cool[k]&&seen()){caught(k,cd);return true}};
  const on=!!q.road&&q.edge<1&&!q.sidewalk&&!q.park;
  if(!P.riding){hold('bang',on&&!q.junction&&!q.zebra&&q.edge<.85,.7,25);return}
  if(W.crossed(ox,oz,x,z)&&!w.cool.den)return caught('den'); // camera ở đèn đỏ luôn thấy
  if(hold('cv',q.park,.5))return;
  const al=q.dir&&sp>2.5?(P.vx*q.dir.x+P.vz*q.dir.z)/sp:0;
  if(hold('nguoc',on&&!q.junction&&al<-.75&&(q.oneway||q.edge>.12),1.3))return;
  if(hold('le',q.sidewalk&&!q.junction&&sp>4&&Math.abs(al)>.75,1.6))return;
  hold('mu',!RPG.xe().car&&!RPG.hasHelmet()&&on&&sp>1&&COPS.some(c=>Math.hypot(c.x-x,c.z-z)<13),.4,70)}

/* ---------- đèn xanh mà đứng lì: người phía sau bóp kèn, càm ràm ---------- */
const say=(()=>{const c=document.createElement('canvas');c.width=640;c.height=150;const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:false,depthWrite:false}));s.scale.set(4.4,1.03,1);s.visible=false;s.renderOrder=9;sc.add(s);let v=null,left=0;
  return{at(o,t){v=o;left=1.9;const q=c.getContext('2d');q.clearRect(0,0,640,150);q.font='800 50px "Baloo 2",system-ui,sans-serif';const w=Math.min(620,q.measureText(t).width+60);q.fillStyle='#ffffff';q.strokeStyle='#121d45';q.lineWidth=8;q.beginPath();q.roundRect(320-w/2,8,w,96,30);q.fill();q.stroke();q.beginPath();q.moveTo(300,100);q.lineTo(320,140);q.lineTo(344,100);q.fill();q.fillStyle='#c81e2b';q.textAlign='center';q.textBaseline='middle';q.fillText(t,320,60,580);tx.needsUpdate=true},
    step(dt){if((left-=dt)<=0||!v||!v.on){s.visible=false;return}s.visible=true;s.position.set(v.x,(v.ty==4?2.5:2.7)+(still?0:.06*Math.sin(t*18)*(left>1.4)),v.z)}}})();
const wait={t:0,n:0};
function honk(dt,sp){say.step(dt);const w=wait;if(!P.riding||sp>.7||UI.busy()){if(sp>.7||!P.riding)w.t=w.n=0;return}
  const fx=Math.sin(P.ry),fz=Math.cos(P.ry),l=W.light(P.x,P.z,fx,fz);if(!l||l.s!='g'||l.dist>16){w.t=0;return}
  if((w.t+=dt)<(w.n?2.1:1.4))return;let b=null,m=11;for(const v of W.traffic.near){if(!v.on)continue;const dx=v.x-P.x,dz=v.z-P.z,f=-(dx*fx+dz*fz),s=Math.abs(dx*fz-dz*fx);if(f>.5&&f<m&&s<3.2&&v.tx*fx+v.tz*fz>.6){m=f;b=v}}
  if(!b)return;w.t=0;const L=DATA.honk[Math.min(2,Math.floor(w.n/2))];say.at(b,L[Math.floor(Math.random()*L.length)]);UI.sfx('honk');if(++w.n==5)UI.toast('Cả hàng xe bấm còi. Quê quá, chạy lẹ đi!','bad')}

/* ---------- đá cầu, chạy vòng hồ ---------- */
let kick=null,run=null;const cau=new THREE.Group();{const f=new THREE.Mesh(new THREE.ConeGeometry(.14,.34,6,1,true).rotateX(Math.PI),new THREE.MeshLambertMaterial({color:'#ff6f91',side:2,emissive:'#7a2438'})),b=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.07,10),new THREE.MeshLambertMaterial({color:'#ffd23f'}));f.position.y=.2;cau.add(f,b);cau.scale.setScalar(1.35);cau.visible=false;sc.add(cau)}
const aim=new THREE.Mesh(new THREE.RingGeometry(.86,1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.95,depthWrite:false}));aim.visible=false;sc.add(aim);
const spot=aim.clone();spot.material=new THREE.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:.95,depthWrite:false});sc.add(spot);
function startKick(){if(job())return UI.toast('Giao xong đơn đang cầm rồi hãy chơi.','info');if(P.riding)ride();kick={n:0,u:0,mine:false,d:1.1,end:0};P.x=S.kick.x;P.z=S.kick.z;P.ry=Math.atan2(S.chiVy.x-P.x,S.chiVy.z-P.z);P.vx=P.vz=0;P.goal=null;yaw=P.ry+Math.PI+.55;UI.toast('Vòng trắng khít vòng vàng thì bấm Đá!','info')}
function hitCau(){const k=kick;if(!k||!k.mine||k.end)return;const left=(1-k.u)*k.d,win=.3+RPG.stat('lanhLoi')*.012;P.act='kick';P.actT=.28;
  if(left>win){k.end=.9;UI.toast('Đá sớm quá!','bad');return}k.n++;UI.sfx('kick');k.mine=false;k.u=0;k.d=Math.max(.72,1.15-k.n*.025)}
function stepKick(dt){const k=kick,K=S.kick,V=S.chiVy,m=(f,q)=>[K.x+(V.x-K.x)*f,q,K.z+(V.z-K.z)*f],A=m(.13,.55),B=m(.87,.55);if(k.end){k.end-=dt;cau.position.y=Math.max(.1,cau.position.y-dt*3);if(k.end<=0){kick=null;cau.visible=aim.visible=spot.visible=false;RPG.finishKick(k.n)}return}
  k.u+=dt/k.d;const u=Math.min(1,k.u),a=k.mine?B:A,b=k.mine?A:B;cau.visible=true;cau.position.set(a[0]+(b[0]-a[0])*u,a[1]+4*2.3*u*(1-u),a[2]+(b[2]-a[2])*u);cau.rotation.y+=dt*9;
  aim.visible=k.mine;spot.visible=true;spot.position.set(K.x,.08,K.z);spot.scale.setScalar(.75);aim.position.set(K.x,.09,K.z);aim.scale.setScalar(.75+1.9*(1-u));
  if(!k.mine&&k.u>=1){k.mine=true;k.u=0}else if(k.mine&&k.u>1+.16/k.d){k.end=.8;UI.toast('Hụt rồi! Cầu chạm đất.','bad')}}
RPG.lapLen=W.lap.reduce((l,p,i)=>{const q=W.lap[(i+1)%8];return l+Math.hypot(p.x-q.x,p.z-q.z)},0);
function startRun(){if(job())return UI.toast('Giao xong đơn đang cầm rồi hãy chạy.','info');if(P.riding)ride();run={i:0,left:RPG.runTime()+8,total:RPG.runTime()+8};UI.toast('Chạy theo vòng vàng quanh hồ!','info')}
function stepRun(dt){const r=run,q=W.lap[r.i%8];r.left-=dt;if(Math.hypot(q.x-P.x,q.z-P.z)<2.1){r.i++;UI.sfx('pick');if(r.i>=9){run=null;RPG.finishRun(true);emote('jump');return}}if(r.left<=0){run=null;RPG.finishRun(false)}}

/* ---------- khung hình ---------- */
const look=new THREE.Vector3(P.x,1.2,P.z);let dist=13,bump=0,gait=0,hudT=0,camAt=null;
const turn=(a,b,k)=>a+(((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI)*k;
function size(){const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;R.setSize(r.width,r.height,false);cam.aspect=r.width/r.height;cam.fov=cam.aspect<.8?46:38;cam.updateProjectionMatrix()}
// lái xe: tiến là chạy thẳng theo đầu xe, trái phải là bẻ lái, kéo ngược là thắng rồi lùi. Có đích thì tự hướng về đích
function steer(x,z,top,far,dt){const wet=rain>.4,m=(2.9-1.5*Math.min(1,Math.hypot(P.vx,P.vz)/12))*(big()?.72:1);let v=P.vx*Math.sin(P.ry)+P.vz*Math.cos(P.ry),want=0,w=0,rate=1.2;
  if(P.goal){const d=turn(0,Math.atan2(x,z)-P.ry,1);w=Math.max(-m,Math.min(m,d*2.8));want=top*Math.min(1,Math.hypot(x,z))*(1-.6*Math.min(1,Math.abs(d)/1.3))*Math.max(.25,Math.min(1,far/5))}
  // cần cảm ứng: đẩy hướng nào xe chạy hướng đó, kéo thẳng xuống là thắng rồi lùi
  else if(UI.stick.on){const l=Math.min(1,Math.hypot(x,z));if(l>.15){if(z>0&&Math.abs(x)<z*.45)want=v>.5?0:-2.4*l;
    else{const lane=z<0&&Math.abs(x)<-z*.22;let d=turn(0,yaw+Math.PI-(lane?0:Math.atan2(x,-z))-P.ry,1);if(lane&&v>1.5&&here.road&&here.dir&&!here.junction){let q=turn(0,Math.atan2(here.dir.x,here.dir.z)-P.ry,1);if(Math.abs(q)>Math.PI/2)q-=Math.sign(q)*Math.PI;if(Math.abs(q)<.35&&Math.abs(d)<.5)d=q}
      w=Math.max(-m,Math.min(m,d*2.4));want=top*l*(1-.5*Math.min(1,Math.abs(d)/1.4))}}}
  else{const dz0=q=>Math.abs(q)<.2?0:Math.sign(q)*(Math.min(1,Math.abs(q))-.2)/.8,sx=dz0(x),sy=dz0(z);
    if(sy>0&&sy>=Math.abs(sx)*.6){want=v>.5?0:-2.4*sy;w=-sx*m*(v<-.1?-1:1)}else if(sx||sy){want=top*Math.max(-sy,Math.abs(sx)*.6)*(1-.3*Math.abs(sx));w=-sx*m}
    // thả lái: gần song song với đường thì tự nắn cho thẳng
    if(!sx&&v>1.5&&here.road&&here.dir&&!here.junction){let d=turn(0,Math.atan2(here.dir.x,here.dir.z)-P.ry,1);if(Math.abs(d)>Math.PI/2)d-=Math.sign(d)*Math.PI;if(Math.abs(d)<.4)w=d*2}}
  rate=want<=0&&v>.5&&want<v?(x||z?wet?3:4.5:1.2):want<v?3:wet?1.2:1.7;
  P.w+=(w-P.w)*(1-Math.exp(-dt*8));P.ry+=P.w*dt*Math.min(1,.35+Math.abs(v)/3);v+=(want-v)*(1-Math.exp(-dt*rate));if(!want&&Math.abs(v)<.12)v=0;P.vx=Math.sin(P.ry)*v;P.vz=Math.cos(P.ry)*v;
  // camera theo đuôi xe, trừ lúc người chơi đang tự xoay
  lookT=Math.max(0,lookT-dt);if(!lookT&&v>.8)yaw=turn(yaw,P.ry+Math.PI,1-Math.exp(-dt*(UI.stick.on?1.5:2.6)*Math.min(1,v/4)))}
function move(dt){
  let x=0,z=0;const busy=!playing||UI.busy()||kick;if(busy){keys.clear();P.goal=null}else{for(const k of keys)if(DIR[k]){x+=DIR[k][0];z+=DIR[k][1]}x+=UI.stick.x;z+=UI.stick.y}
  let l=Math.hypot(x,z),far=9;if(l>.12&&P.riding)P.goal=null;else if(l>.12){P.goal=null;const s=Math.sin(yaw),c=Math.cos(yaw);[x,z]=[x*c+z*s,z*c-x*s];if(l>1){x/=l;z/=l}}
  else if(P.goal){x=P.goal[0]-P.x;z=P.goal[1]-P.z;l=Math.hypot(x,z);far=l;if(l<(P.riding?1.3:.35)){P.goal=null;x=z=0}else{const s=Math.min(1,l/1.2);x=x/l*s;z=z/l*s}}else x=z=0;
  if(!P.goal)tap.visible=false;
  P.stun=Math.max(0,P.stun-dt);bump=Math.max(0,bump-dt);const v=RPG.speed(P.riding,rain>.4)*(P.stun?.25:1),k=1-Math.exp(-dt*12);
  if(P.riding)steer(x,z,v,far,dt);else{lookT=Math.max(0,lookT-dt);if(UI.stick.on&&!lookT&&UI.stick.y<.35&&Math.hypot(P.vx,P.vz)>1.5)yaw=turn(yaw,P.ry+Math.PI,1-Math.exp(-dt*.6));P.vx+=(x*v-P.vx)*k;P.vz+=(z*v-P.vz)*k}const sp=Math.hypot(P.vx,P.vz);
  if(sp>.15){const m=step(P.vx*dt,P.vz*dt);if(m<.4){P.vx*=.6;P.vz*=.6;if(P.goal&&(P.stuck+=dt)>.6)P.goal=null}else P.stuck=0;if(!P.riding)P.ry=turn(P.ry,Math.atan2(P.vx,P.vz),1-Math.exp(-dt*10));if(P.act!='jump'){P.act='idle'}}
  const hard=playing?crash():0;if(P.riding&&hard>3&&!bump){bump=2.5;P.stun=.8;RPG.bump()}
  P.actT-=dt;if(P.actT<=0&&P.act!='idle')P.act='idle';return sp}
// chỉ đường theo phố thật: tính lại mỗi giây, mũi tên nhắm điểm cách chừng 9 bước
// nhìn thẳng có vướng gì không; và tìm lối né tường trên lưới 1 bước, chỉ dùng cho quãng ngắn
const wall=(x,z,r,bx,bz)=>W.blocked(x,z,r)||folk.some(f=>Math.abs(f.x-x)<1&&Math.hypot(f.x-x,f.z-z)<r+.32&&Math.hypot(f.x-bx,f.z-bz)>1.5);
const wide=()=>big()?.8:.42,reach=()=>big()?4.4:1.6; // ô tô cần lối rộng hơn, và chỉ cần tới gần
const clear=(ax,az,bx,bz,r=wide())=>{const l=Math.hypot(bx-ax,bz-az);for(let d=.35;d<l-.7;d+=.35)if(wall(ax+(bx-ax)*d/l,az+(bz-az)*d/l,r,bx,bz))return false;return true};
// thử lối thoáng trước, không có mới đi sát tường
function detour(ax,az,bx,bz,max=90){return lane(ax,az,bx,bz,max,wide()+.25)||lane(ax,az,bx,bz,max,wide()+.03)}
function lane(ax,az,bx,bz,max,rw){const K=(i,j)=>i*512+j,from=new Map([[K(256,256),-1]]),at=k=>[ax+(k>>9)-256,az+(k&511)-256],near=reach();let q=[K(256,256)],end=-1;
  for(let d=0;d<max&&q.length&&end<0;d++){const n=[];for(const k of q){const[x,z]=at(k);if(Math.hypot(x-bx,z-bz)<near){end=k;break}for(const o of[512,-512,1,-1]){const e=k+o;if(from.has(e))continue;const[a,b]=at(e);if(wall(a,b,rw,bx,bz))continue;from.set(e,k);n.push(e)}}q=n}
  if(end<0)return null;const p=[];for(let k=end;k!=-1;k=from.get(k))p.unshift(at(k));p.push([bx,bz]);const o=[p[0]];let i=0;while(i<p.length-1){let j=Math.min(p.length-1,i+40);while(j>i+1&&!clear(p[i][0],p[i][1],p[j][0],p[j][1],rw-.03))j--;o.push(p[j]);i=j}return o.slice(1)}
// lối đi bộ từ một chỗ ra tới lòng đường gần nhất (không xuyên nhà), xếp từ ngoài đường vô
const ways=new Map();
function entry(x,z,keep){const id=x+','+z+big();if(ways.has(id))return ways.get(id);const o=exit(x,z,keep,wide()+.25)||exit(x,z,keep,wide()+.03);if(keep)ways.set(id,o);return o}
function exit(x,z,keep,rw){const K=(i,j)=>i*512+j,from=new Map([[K(256,256),-1]]),at=k=>[x+(k>>9)-256,z+(k&511)-256];let q=[K(256,256)],end=-1;if(keep&&big())for(let i=-4;i<5;i++)for(let j=-4;j<5;j++){const e=K(256+i,256+j);if((i||j)&&Math.hypot(i,j)<4.4&&!W.blocked(x+i,z+j,rw)){from.set(e,K(256,256));q.push(e)}}
  for(let d=0;d<170&&q.length&&end<0;d++){const n=[];for(const k of q){const[a,b]=at(k);if(W.rules(a,b).road){end=k;break}for(const o of[512,-512,1,-1]){const e=k+o;if(from.has(e))continue;const[u,v]=at(e);if(W.blocked(u,v,rw))continue;from.set(e,k);n.push(e)}}q=n}
  let o=null;if(end>=0){const p=[];for(let k=end;k!=-1;k=from.get(k))p.push(at(k));o=[p[0]];let i=0;while(i<p.length-1){let j=Math.min(p.length-1,i+40);while(j>i+1&&!clear(p[i][0],p[i][1],p[j][0],p[j][1],rw-.03))j--;o.push(p[j]);i=j}}
  return o}
// đường đi trọn vẹn: ra đường, theo phố, rồi vô tới cửa
function trip(ax,az,bx,bz){const A=W.rules(ax,az).road?null:entry(ax,az),B=entry(bx,bz,true),a=A?A[0]:[ax,az],b=B?B[0]:[bx,bz];return[...(A?A.slice(0,-1).reverse():[]),...(W.path(a[0],a[1],b[0],b[1])||[]).map(q=>Array.isArray(q)?q:[q.x,q.z]),...(B?B.slice(0,-1):[])]}
function plan(g){const l=Math.hypot(g.x-P.x,g.z-P.z);if(run)return[];const road=P.riding&&here.road,see=l<60&&clear(P.x,P.z,g.x,g.z);if(see&&(l<16||!road))return[];
  let p=trip(P.x,P.z,g.x,g.z);let len=0,a=[P.x,P.z];for(const q of[...p,[g.x,g.z]]){len+=Math.hypot(q[0]-a[0],q[1]-a[1]);a=q}
  if(l<60&&!road||l<45&&(len>2.2*l||!p.length)){const d=detour(P.x,P.z,g.x,g.z,Math.min(110,len*1.3));if(d)return d}
  // đoạn ra tới đường và đoạn từ đường vô tới nơi: né tường
  let i=0;while(i<p.length-1&&Math.hypot(p[i][0]-P.x,p[i][1]-P.z)<4)i++;if(p.length&&!clear(P.x,P.z,...p[i])){const d=detour(P.x,P.z,...p[i]);if(d)p=[...d,...p.slice(i+1)]}
  const e=p[p.length-1];if(e&&!clear(e[0],e[1],g.x,g.z)){const d=detour(e[0],e[1],g.x,g.z);if(d)p.push(...d)}return p}
// giữ một lộ trình và đi tới đâu tính tới đó; chỉ tính lại khi đổi đích, đi lạc, hoặc bị khuất
let aimAt=null,route=[],trail=[],leg=0,routeT=0,routeK='';
const off=(a,b)=>{const x=b[0]-a[0],z=b[1]-a[1],u=Math.max(0,Math.min(1,((P.x-a[0])*x+(P.z-a[1])*z)/(x*x+z*z||1)));return Math.hypot(a[0]+x*u-P.x,a[1]+z*u-P.z)};
function guide(g,dt){const k=g.x+','+g.z+P.riding+big(),see=q=>clear(P.x,P.z,q[0],q[1],wide()-.04),far=q=>Math.hypot(q[0]-P.x,q[1]-P.z);
  if((routeT-=dt)<0||k!=routeK){routeT=1;const q=trail[leg];if(k!=routeK||!q||off(trail[leg-1],q)>4||far(q)<14&&!see(q)){routeK=k;trail=[[P.x,P.z],...plan(g),[g.x,g.z]];leg=1}}
  while(leg<trail.length-1){const q=trail[leg],n=trail[leg+1],l=far(q),past=(P.x-q[0])*(n[0]-q[0])+(P.z-q[1])*(n[1]-q[1])>0;if(l<(P.riding?1.4:.6)||(far(n)<=13||l<2.5||past&&l<9)&&see(n))leg++;else break}
  route=trail.slice(leg);return trail[leg]}
function frame(dt){t+=dt;
  const sp=move(dt),mvg=sp>.5;gait=mvg?gait+dt*(.6+sp*.1):0; // nhịp chân cộng dồn: đổi tốc độ không làm chân nhảy cóc
  if(playing&&!UI.busy()){if(kick)stepKick(dt);if(run)stepRun(dt)}
  if(playing){patrol(dt,sp);honk(dt,sp);rainNext-=dt;if(rainNext<0&&!rainT){rainT=55+Math.random()*45;UI.toast('Mưa rồi! Đường trơn, chạy chậm thôi.','info')}if(rainT){rainT=Math.max(0,rainT-dt);if(!rainT)rainNext=170+Math.random()*200}
    if(!UI.busy()){RPG.tick(dt,{moving:mvg,riding:P.riding,rain:rain>.4});const j=job();if(j&&Math.hypot(j.to.x-P.x,j.to.z-P.z)<(big()?5:2.2)){const r=RPG.finishJob();emote('jump');later(r&&r.event)}}
    if(RPG.s)RPG.s.pos={x:P.x,z:P.z,m:2,cv:zone()}}
  rain+=((rainT>0?1:0)-rain)*Math.min(1,dt*.6);
  me.position.set(P.x,0,P.z);me.rotation.y=P.ry;
  if(body){const a=P.riding?'ride':P.act!='idle'?P.act:mvg?'walk':'idle';animate(body,P.act=='jump'?.62-P.actT>0?(.62-P.actT)*.66:0:mvg&&!P.riding?gait:t,1-Math.exp(-dt*14),a);body.position.y=P.riding?.12:0;body.visible=!big();
    me.rotation.z=P.riding&&!still?Math.max(-.3,Math.min(.3,(big()?.25:-1)*P.w*.15*Math.min(1,sp/7))):0}
  for(const f of folk){const l=Math.hypot(f.x-P.x,f.z-P.z);f.g.visible=l<48;if(l>7)f.face=undefined;f.g.rotation.y=turn(f.g.rotation.y,f.face??f.r,1-Math.exp(-dt*6));if(!still)f.g.scale.y=f.g.scale.x*(1+.012*Math.sin(t*2.2+f.x))}
  for(const c of crowd){const wait=c.near<1.1;if(!wait)c.d+=c.s*dt;const u=c.d%(2*c.l),back=u>c.l,v=back?2*c.l-u:u;let k=c.k;while(k<c.p.length-2&&v>c.c[k+1])k++;while(k>0&&v<c.c[k])k--;c.k=k;
    const a=c.p[k],b=c.p[k+1],f=(v-c.c[k])/(c.c[k+1]-c.c[k]||1),gx=a[0]+(b[0]-a[0])*f,gz=a[1]+(b[1]-a[1])*f,r=Math.atan2(b[0]-a[0],b[1]-a[1])+(back?Math.PI:0);
    c.g.position.set(gx,.02,gz);c.g.rotation.y=turn(c.g.rotation.y,r,Math.min(1,dt*6));c.near=Math.hypot(gx-P.x,gz-P.z);const vis=c.near<28;c.g.visible=vis;
    if(vis){const s=wait?0:Math.sin(c.d*4.4)*.55;c.J.legL.rotation.x=s;c.J.legR.rotation.x=-s;c.J.armL.rotation.x=-s;c.J.armR.rotation.x=s;c.J.armL.rotation.z=-.15;c.J.armR.rotation.z=.15}}
  junk.forEach((j,i)=>{if(j.wait&&(j.wait-=dt)<=0||Math.hypot(j.x-P.x,j.z-P.z)>85)junk[i]=j=litter();O.position.set(j.x,j.wait?-5:.3+.08*Math.sin(t*3+i),j.z);O.rotation.set(.5,t+i,0);O.updateMatrix();junkI.setMatrixAt(i,O.matrix)});junkI.instanceMatrix.needsUpdate=true;
  // mốc
  const jb=playing&&job(),g=playing?target():null;if(!g)route=[];pin.visible=ring.visible=!!g;arrow.visible=false;
  if(g){const h=g.npc?g.npc.h+.75:jb?2.6:1.3;pin.position.set(g.x,h+(still?0:.14*Math.sin(t*4)),g.z);pin.rotation.y=t;ring.position.set(g.x,.08,g.z);const s=jb?1.35:.8;ring.scale.set(s,1,s);
    const l=Math.hypot(g.x-P.x,g.z-P.z);if(l<=3)aimAt=null;else{const q=aimAt=guide(g,dt),a=Math.atan2(q[0]-P.x,q[1]-P.z);arrow.visible=true;arrow.position.set(P.x+Math.sin(a)*1.35,.25,P.z+Math.cos(a)*1.35);arrow.rotation.y=a}}
  W.update(dt,t,{hour:hour(),rain,player:{x:P.x,z:P.z,riding:P.riding},rush:rush()});
  {const h=hour(),n=Math.max(0,Math.min(1,h>12?(h-17.3)/1.2:(6.2-h)/1));halo.intensity=9*n;halo.position.set(P.x+Math.sin(yaw)*1.8,2.8,P.z+Math.cos(yaw)*1.8)}
  camera(dt);
  if(playing){focus=find();UI.prompt(UI.busy()?null:kick?'Đá! ('+kick.n+')':focus?focus.label:null);if((hudT-=dt)<0){hudT=.12;sync();UI.hud(RPG.s,{rain:rain>.4,rush:rush(),riding:P.riding,light:P.riding&&W.light?W.light(P.x,P.z,Math.sin(P.ry),Math.cos(P.ry)):null,place:W.place(P.x,P.z)});UI.job(jb?{left:jb.left,total:jb.time,pay:jb.pay}:run?{left:run.left,total:run.total,pay:0,label:'Chạy bộ, mốc '+Math.min(9,run.i+1)+'/9'}:null);
    P.yaw=yaw;UI.minimap(W,P,[...folk.filter(f=>!f.cop).map(f=>({x:f.x,z:f.z,kind:'npc'})),...(g?[{x:g.x,z:g.z,kind:jb||run?'job':'quest'}]:[])],route)}}
  R.render(sc,cam)}
function camera(dt){
  const intro=!playing||trying,sm=cam.aspect<.8,D0=intro?(sm?6.6:5.4):13*zoom*(big()?1.35:P.riding?1.15:1),e=intro?.16:pitch,ya=intro?0:yaw;
  const k=1-Math.exp(-dt*(intro?4:9));look.x+=(P.x-look.x)*k;look.z+=(P.z-look.z)*k;look.y+=((intro?.85:1.2)-look.y)*k;
  const dx=Math.sin(ya)*Math.cos(e),dy=Math.sin(e),dz=Math.cos(ya)*Math.cos(e);
  dist+=(D0-dist)*(1-Math.exp(-dt*3));
  {const i=UI.inset(),q=Math.min(1,dt*7);liftX+=(i.right/2-liftX)*q;lift+=(i.bottom/2-lift)*q;
    if(lift>.5||liftX>.5){const w=stage.clientWidth,h=stage.clientHeight;cam.setViewOffset(w,h,liftX,lift,w,h)}else if(cam.view)cam.clearViewOffset()}
  cam.position.set(look.x+dx*dist,look.y+dy*dist,look.z+dz*dist);cam.lookAt(look)}

/* ---------- vào game ---------- */
// vào game thì nhìn về phía thoáng, ưu tiên phía có việc: đẩy cần lên là đi được ngay
function open_(){const g=target();let b=0,m=-1;for(let i=0;i<24;i++){const a=i*Math.PI/12;let l=0;while(l<12&&!hit(P.x+Math.sin(a)*(l+.5),P.z+Math.cos(a)*(l+.5),.5))l+=.5;const s=l+(g&&l>3?4*Math.cos(a-Math.atan2(g.x-P.x,g.z-P.z)):0);if(s>m){m=s;b=a}}return b}
function begin(){trying=false;lookKey=roomKey='';sync();free();P.riding=false;setBike();bike.visible=false;P.vx=P.vz=0;P.goal=null;P.ry=open_();yaw=P.ry+Math.PI;playing=true;mark();navigator.storage?.persist?.()?.catch?.(()=>{});document.activeElement?.blur?.()}
UI.onPreview=l=>{trying=!!l;lookKey='';if(l)wear(l);else if(!RPG.s)wear(firstLook())};
// thoát ra, chuyển app hay tắt máy là lưu liền; máy yếu tự tải lại trang thì chơi tiếp luôn, khỏi về màn hình đầu
const ON='tbtb-dang-choi',old=RPG.peek(),firstLook=()=>{const s=old;if(!s)return DATA.presets.def;const o={...s.face};for(const k of['ao','toc','kinh','non']){const c=DATA.clothes.find(c=>c.id==s.eq[k]);if(c)Object.assign(o,c.look)}return o};
const mark=()=>{try{sessionStorage.setItem(ON,String(Date.now()))}catch(e){}};setInterval(()=>{if(playing&&!document.hidden)mark()},20000);
const keepNow=()=>{if(!playing||!RPG.s)return;RPG.s.pos={x:P.x,z:P.z,m:2,cv:zone()};if(RPG.save())mark()};
addEventListener('pagehide',keepNow);document.addEventListener('visibilitychange',()=>{if(document.hidden)keepNow()});
let lost=false;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;keepNow();const back=()=>setTimeout(()=>{if(lost&&!document.hidden)location.reload()},1500);document.hidden?document.addEventListener('visibilitychange',back):back()});cv.addEventListener('webglcontextrestored',()=>{lost=false});
UI.init({onAction:act,onTap:tapAt,onRide:ride,onHail:hail,onEmote:emote,getMap:()=>W,
  onStart(p){if(p)RPG.new(p);else if(!RPG.load()&&!RPG.s)return;const q=!p&&RPG.s.pos;P.x=q?q.x:S.start.x;P.z=q?q.z:S.start.z;watch.px=P.x;watch.pz=P.z;look.set(P.x,1.2,P.z);begin()}});
RPG.on('toast',e=>UI.toast(e.text,e.kind));
let slow=0,n=0,low=false,last=0;
function adapt(dt){if(document.hidden||low)return;n++;slow+=dt;if(n<90)return;if(slow/n>.03){if(ratio>1){ratio=1;R.setPixelRatio(1);size()}else{low=true;W.setQuality(true)}}n=slow=0}
new ResizeObserver(size).observe(stage);size();
wear(firstLook());free();
let now=0;try{now=+sessionStorage.getItem(ON)||0;sessionStorage.removeItem(ON)}catch(e){}
UI.start(old,Date.now()-now<18e5);
R.setAnimationLoop(ms=>{const raw=(ms-last)/1000,dt=Math.min(.05,raw);last=ms;if(raw<.5)adapt(raw);frame(dt)});
window.__game={pathLen,P,W,R,sc,cam,folk,frame,hit,watch,wait,get here(){return here},get route(){return route},get aim(){return aimAt},crowd,get kick(){return kick},get run(){return run},get job(){return job()},set rain(v){rainT=v},view(y,p,z){yaw=y;pitch=p;zoom=z}};
})();
