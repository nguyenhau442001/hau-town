/* Giao diện: màn hình đầu, tạo nhân vật, HUD, hội thoại, các bảng, âm thanh. Chỉ nói chuyện với game.js qua callback. */
const UI=(()=>{
const doc=document,root=doc.documentElement,still=matchMedia('(prefers-reduced-motion:reduce)');
const put=(e,kids)=>{for(const k of kids.flat(9))if(k!=null&&k!==false&&k!==''&&k!==0)e.append(k.nodeType?k:doc.createTextNode(k));return e};
/* h('div.a.b',{thuộc tính},...con): chữ luôn đi qua text node nên tên người chơi an toàn */
function h(sel,p,...kids){
  const[tag,...c]=sel.split('.'),e=doc.createElement(tag||'div');if(c.length)e.className=c.join(' ');if(tag=='button')e.type='button';
  if(p&&(p.nodeType||typeof p!='object'||Array.isArray(p))){kids.unshift(p);p=null}
  for(const k in p||{}){const v=p[k];if(v==null||v===false)continue;if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k=='class')e.className+=' '+v;else if(k=='css')for(const s in v)e.style.setProperty(s,v[s]);else e.setAttribute(k,v===true?'':v)}
  return put(e,kids)}
const NS='http://www.w3.org/2000/svg';
function svg(inner,cls='i',box='0 0 24 24'){const e=doc.createElementNS(NS,'svg');e.setAttribute('viewBox',box);e.setAttribute('class',cls);e.setAttribute('aria-hidden','true');e.innerHTML=inner;return e}
const I={
  bolt:'<path d="M13 2 5 13.500h6L10 22l9-12h-6.500z" fill="#ffd23f"/>',user:'<circle cx="12" cy="8" r="4.500"/><path d="M4 21c.8-4.500 4-6.500 8-6.500s7.200 2 8 6.500"/>',
  book:'<path d="M5 4h11.500A2.500 2.500 0 0 1 19 6.500V20H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8.500h6"/>',shirt:'<path d="m8 3-5.500 3.500L5 11l2-1v11h10V10l2 1 2.500-4.500L16 3c-.6 1.800-2.100 3-4 3S8.600 4.800 8 3z"/>',
  map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',gear:'<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>',back:'<path d="m14.500 5-7 7 7 7"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',check:'<path d="m5 12.500 4.500 4.500L19 7.500"/>',ring:'<circle cx="12" cy="12" r="6.500"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
  sun:'<circle cx="12" cy="12" r="4.500" fill="currentColor"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300 19 19M19 5l-1.700 1.700M6.700 17.300 5 19"/>',moon:'<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z" fill="currentColor"/>',
  rain:'<path d="M7 15a4.500 4.500 0 1 1 .8-8.900A5.500 5.500 0 0 1 18.300 8 3.600 3.600 0 0 1 17.500 15zM8 18.500l-1 3M13 18.500l-1 3M18 18.500l-1 3"/>',
  heart:'<path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/>',phone:'<rect x="6.500" y="2.500" width="11" height="19" rx="2.500"/><path d="M10.500 18.500h3"/>',car:'<path d="M3 16v-3.500l2-1 2-4.500h9l3 4.500 2 1V16z"/><circle cx="7.500" cy="16.500" r="2"/><circle cx="16.500" cy="16.500" r="2"/>',
  bike:'<circle cx="5.500" cy="17" r="3.500"/><circle cx="18.500" cy="17" r="3.500"/><path d="M9 17h6l3-7-2-4h-2.500M16 10l-4 2.500H4.500L6 9.500h5"/>',foot:'<circle cx="13" cy="4.500" r="2.200"/><path d="m9 21 2.500-6.500L8.500 12l1-4.500 4 .5 1.500 3 3.500 1M12 14l3.500 2.500L16 21M9.500 7.500 6 10v3"/>',
  smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.800 2.400 2.600 4 2.600s3-.8 4-2.600M9 9.200v.6M15 9.200v.6"/>',bed:'<path d="M3 19V6M3 15h18v4M21 15v-2.500a3 3 0 0 0-3-3h-7V15M7 12.300v0"/>'};
const ic=n=>svg(I[n]);
const coin=()=>h('span.coin',{'aria-hidden':'true'},'đ');
const vnd=n=>RPG.vnd(n),S=()=>RPG.s,by=(a,id)=>(a||[]).find(x=>x.id==id);
const statName=k=>DATA.stats?.[k]?.name||{theLuc:'Thể lực',duyen:'Duyên',lanhLoi:'Lanh lợi'}[k]||k;
const statTags=o=>Object.entries(o||{}).filter(e=>e[1]).map(([k,v])=>h('span.tag.'+(v>0?'up':'down'),(v>0?'+':'−')+Math.abs(v)+' '+statName(k)));

/* ---------- cài đặt + âm thanh ---------- */
const KEY='tbtb-ui';let set={sound:true,low:false};try{set={...set,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(set))}catch(e){}};
let ac=null;
const wake=()=>{if(!set.sound)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state=='suspended')ac.resume()}catch(e){}};
// mỗi nốt: [tần số, trễ, dài, kiểu sóng, to, trượt tới]
const SFX={honk:[[415,0,.13,'square',.05],[523,0,.13,'square',.035],[415,.19,.42,'square',.05],[523,.19,.42,'square',.035]],whistle:[[2100,0,.16,'square',.05,2350],[2350,.18,.42,'square',.06,2050]],kick:[[240,0,.07,'triangle',.2,420]],tap:[[520,0,.05,'triangle',.12]],open:[[380,0,.07,'triangle',.13,560]],close:[[480,0,.07,'triangle',.1,320]],type:[[300,0,.02,'triangle',.03]],
  coin:[[988,0,.07,'square',.05],[1319,.07,.22,'square',.05]],buy:[[660,0,.07,'triangle',.16],[880,.07,.07,'triangle',.16],[1175,.14,.18,'triangle',.14]],good:[[587,0,.1,'triangle',.15],[880,.09,.18,'triangle',.15]],
  bad:[[220,0,.14,'sawtooth',.06,150],[165,.12,.2,'sawtooth',.06,110]],quest:[[523,0,.1,'triangle',.16],[659,.1,.1,'triangle',.16],[784,.2,.26,'triangle',.16]],
  level:[[523,0,.12,'triangle',.18],[659,.11,.12,'triangle',.18],[784,.22,.12,'triangle',.18],[1047,.33,.45,'triangle',.2],[523,.33,.45,'sine',.12]],
  eat:[[260,0,.06,'square',.06,180],[300,.13,.06,'square',.06,190],[240,.26,.08,'square',.06,160]],sleep:[[440,0,.35,'sine',.12,330],[330,.35,.6,'sine',.1,220]],pick:[[620,0,.05,'triangle',.15,900],[930,.05,.08,'triangle',.12]]};
function sfx(id){if(!set.sound||!ac||ac.state!='running')return;const t=ac.currentTime+.005;for(const[f,d,l,w,g,to]of SFX[id]||SFX.tap){const o=ac.createOscillator(),v=ac.createGain();o.type=w;o.frequency.setValueAtTime(f,t+d);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d+l);
  v.gain.setValueAtTime(.0001,t+d);v.gain.exponentialRampToValueAtTime(g,t+d+.008);v.gain.exponentialRampToValueAtTime(.0001,t+d+l);o.connect(v).connect(ac.destination);o.start(t+d);o.stop(t+d+l+.02)}}

/* ---------- hình món đồ (vẽ tay bằng SVG) ---------- */
const O='stroke="#33222e" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"',art=s=>svg(s,'a','0 0 48 48');
const hex=(c,d='#9db4d8')=>/^#[0-9a-f]{3,8}$/i.test(c||'')?c:d;
function clothPic(it){const l=it.look||{},c=l.up=='stripe'?'#c4d9f3':hex(l.up||l.tor);
  if(it.slot=='kinh')return art(`<g ${O} fill="#bfe4ff"><circle cx="14" cy="25" r="9"/><circle cx="34" cy="25" r="9"/><path d="M23 24q1-2 2 0M5 23l-3-3M43 23l3-3" fill="none"/></g>`);
  if(it.slot=='toc')return art(`<g ${O}><circle cx="24" cy="27" r="14" fill="#ffdcc2"/><path d="M9 28C6 12 15 6 25 6s18 7 14 22c-2-6-4-9-7-10-6 3-14 3-19 1-2 2-3 5-4 9z" fill="${hex(l.hair,'#3f3a4a')}"/>${l.hs=='bun'?`<circle cx="24" cy="6" r="5" fill="${hex(l.hair,'#3f3a4a')}"/>`:''}</g>`);
  if(it.slot=='non')return art(l.hat=='la'?`<g ${O}><path d="M24 8 44 33q-20 8-40 0z" fill="${hex(l.hatc,'#f1dfae')}"/><path d="M15 20q9 4 18 0M9.500 27q14.500 6 29 0" fill="none" stroke-width="1.300"/></g>`:l.hat=='helmet'?`<g ${O}><path d="M7 31a17 19 0 0 1 34 0z" fill="${hex(l.hatc)}"/><path d="M5 31h38v4H5z" fill="#fff"/></g>`:`<g ${O}><path d="M9 30a15 17 0 0 1 30 0z" fill="${hex(l.hatc||l.hat)}"/><path d="M27 28c9-1 16 1 19 5-6 2-13 1-20-2z" fill="${hex(l.hatc)}"/></g>`);
  const k=l.k,sel=l.up=='stripe'?'<path d="M18 20v20M30 20v20" stroke="#fff" fill="none"/>':'',in2=hex(l.tor,c),coll=k==0?`<path d="M24 12v29" fill="none"/><path d="M19 9l5 9 5-9" fill="${in2}"/>`:k==2?`<path d="M18 8l6 6 6-6M24 14v27" fill="none"/><path d="M24 21v.1M24 28v.1M24 35v.1" stroke-width="3"/>`:`<path d="M18 8l6 7 6-7" fill="${hex(l.col,c)}"/>`;
  return art(`<g ${O} fill="${c}"><path d="M17 7 5 14l5 10 4-2v19h20V22l4 2 5-10-12-7q-3 4-7 4t-7-4z"/>${sel}${coll}</g>`)}
const pics={
  bowl:'<path d="M6 23h36c0 10-7 17-18 17S6 33 6 23z" fill="#fff"/><path d="M8 23q4-8 16-8t16 8z" fill="#f2a03f"/><path d="m29 15 9-10M33 17l9-9" fill="none"/>',
  bread:'<path d="M6 30C4 22 12 11 25 9s18 5 17 11-10 14-20 16S7 35 6 30z" fill="#eeb055"/><path d="m16 18 5 7M24 14l5 8M32 12l3 6" fill="none"/>',cup:'<path d="M12 14h24l-3 28H15z" fill="#a8683c"/><path d="M10 14h28M13.500 25h21" fill="none"/><path d="M27 14l3-10h5" fill="none"/>',
  rice:'<ellipse cx="24" cy="32" rx="20" ry="8" fill="#fff"/><path d="M10 30q3-14 14-14t14 14z" fill="#fff7e2"/><path d="M26 18q10-3 12 7l-9 3z" fill="#c8703a"/>',
  nem:'<path d="M5 26h38v9H5z" fill="#f28fa5"/><path d="M8 26v-5h11v5M5 35v4M43 35v4" fill="#fff"/>',quat:'<circle cx="24" cy="18" r="13" fill="#dff1ff"/><path d="M24 18c-7-9 3-12 4-6s-1 5-4 6zc9 6 0 12-4 8s1-6 4-8z" fill="#7fc4f2"/><path d="M24 31v8M14 42h20" fill="none"/>',cay:'<path d="M15 30h18l-3 13H18z" fill="#c8703a"/><path d="M24 30C10 28 8 18 9 13c9 0 14 6 15 17zM24 30c0-14 5-21 15-23 2 12-4 20-15 23z" fill="#5fb870"/>',
  den:'<path d="M14 21 19 7h10l5 14z" fill="#ffd23f"/><path d="M24 21v18M15 41h18" fill="none"/>',tv:'<rect x="5" y="12" width="38" height="25" rx="4" fill="#33415f"/><path d="M9 16h30v17H9z" fill="#8fe0ff"/><path d="m18 5 6 7 6-7M14 37v5M34 37v5" fill="none"/>',poster:'<path d="M10 6h28v36H10z" fill="#fff"/><path d="M14 10h20v18H14z" fill="#7fc4f2"/><path d="m14 28 7-9 5 6 3-3 5 6zM15 34h18" fill="#5fb870"/>',
  tu:'<path d="M9 5h30v36H9z" fill="#d69c5f"/><path d="M24 5v36M20 22v4M28 22v4M12 41v3M36 41v3" fill="none"/>',banlam:'<path d="M4 20h40v5H4z" fill="#d69c5f"/><path d="M8 25v18M40 25v18M26 25h12v9H26z" fill="#f1cf9f"/><path d="M12 20v-9h14v9z" fill="#8fe0ff"/>',
  may:'<path d="M12 18h20l5 5v14H12z" fill="#aab6d3"/><path d="M17 18v-6h11v6M12 24H5v8h7M37 27h6M18 24v7M24 24v7M30 24v7" fill="none"/>',box:'<path d="M7 16h34v25H7z" fill="#f2a03f"/><path d="M5 9h38v8H5zM19 24h10" fill="#ffc46b"/>',phu:'<circle cx="24" cy="24" r="17" fill="#46507a"/><circle cx="24" cy="24" r="8" fill="#dfe8f5"/><path d="M24 16v16M16 24h16" fill="none"/>'};
const pic=n=>art(`<g ${O}>${pics[n]||pics.box}</g>`);
const foodPic=it=>{const s=(it.id+' '+it.name).toLowerCase();return pic(/cà phê|ca ?phe|trà|tra|nước|nuoc|sữa|sua/.test(s)?'cup':/bánh mì|banhmi/.test(s)?'bread':/cơm|com|xôi/.test(s)?'rice':'bowl')};
const carP='<path d="M5 29q0-5 6-5l5-7q1-2 4-2h10q3 0 5 2l5 7q4 1 4 6v5H5z" fill="PP"/><path d="m17 24 4-6h4v6zM28 18h3l5 6h-8z" fill="#bfe1ee"/><circle cx="14" cy="35" r="4.500" fill="#2b2f3d"/><circle cx="35" cy="35" r="4.500" fill="#2b2f3d"/>',bikeP='<circle cx="12" cy="34" r="6.500" fill="#fff"/><circle cx="37" cy="34" r="6.500" fill="#fff"/><path d="M12 34l4-11h14l5 4 2 7H24l-3-5h-5z" fill="PP"/><path d="M14 21h12M33 27l-2-11h-5" fill="none"/>';
const xePic=i=>art(`<g ${O}>${(i.car?carP:bikeP).replace('PP',hex(i.paint))}</g>`);
const bikePic=it=>it.kind=='son'?art(`<g ${O}><path d="M10 16h28v24q-14 5-28 0z" fill="#dfe8f5"/><ellipse cx="24" cy="16" rx="14" ry="6" fill="${hex(it.paint)}"/><path d="M30 20v9q3 3 5 0v-11z" fill="${hex(it.paint)}"/></g>`):pic(it.box?'box':it.kind);
function facePic(m){const e=m>=65?'<path d="M19 27q3-5 6 0M39 27q3-5 6 0M20 38q12 14 24 0z" fill="#fff"/>':m>=35?'<path d="M22 25v4M42 25v4M22 41h20" fill="none"/>':'<path d="m18 21 8 4M46 21l-8 4M22 28v3M42 28v3M22 45q10-9 20 0" fill="none"/>';
  return svg(`<g stroke="#33222e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="28" fill="${m>=65?'#ffe07a':m>=35?'#ffe9c4':'#ffb3a3'}"/>${e}</g>`,'face','0 0 64 64')}
function hearts(v){const e=h('span.hearts',{role:'img','aria-label':'Thân thiết '+Math.round(v)+' trên 100'});for(let i=0;i<5;i++){const f=Math.max(0,Math.min(1,v/20-i)),w=(3+18*f).toFixed(1),id='hc'+(++uid),d='M12 20.500S3.500 15.500 3.500 9.300A4.500 4.500 0 0 1 12 7.200a4.500 4.500 0 0 1 8.500 2.100c0 6.200-8.500 11.200-8.500 11.200z';
  e.append(svg(`<clipPath id="${id}"><path d="M0 0h${w}v24H0z"/></clipPath><path d="${d}" fill="#e8475f" stroke="none" clip-path="url(#${id})"/><path d="${d}" fill="none"/>`))}return e}
let uid=0;

/* ---------- trạng thái chung ---------- */
let cfg={},ui,el={},modal=null,veil=null,fading=false,lastP=null,lastM=[],cur=null,talkEnd=null,back=null,curName='';
const stick={x:0,y:0,on:false},cache=new Map();
const diff=(k,v,fn)=>{if(cache.get(k)!==v){cache.set(k,v);fn(v)}};
const busy=()=>!!(modal||veil||fading||cur);
const flag=()=>{ui.classList.toggle('busy',busy());ui.classList.toggle('panelled',!!modal&&modal.classList.contains('panel'));if(busy()){el.emotes.hidden=true;el.smile.setAttribute('aria-expanded','false');drop()}};
let pvT=0;const preview=l=>{clearTimeout(pvT);pvT=setTimeout(()=>api.onPreview?.(l),40)}; // dựng lại nhân vật hơi nặng nên gom lại
const focusables=e=>[...e.querySelectorAll('button:not(:disabled),input,[tabindex="0"]')].filter(x=>x.offsetParent!==null&&x.tabIndex>=0);
const top=()=>veil||modal||cur;

function buildHud(){
  const c=h('canvas',{width:288,height:288}),db=(n,name,label,key,go)=>h('button',{'data-go':name,'aria-keyshortcuts':key,onclick:()=>open(go||name)},ic(n),label,h('kbd',{'aria-hidden':'true'},key));
  ui=h('div',{id:'ui'},
    el.hud=h('div.hud',{},
      h('div.tl',{},
        h('button.plate',{onclick:()=>open('stats'),'aria-label':'Xem nhân vật'},el.lv=h('span.lv',{},el.lvN=h('b'),el.lvB=h('i',{hidden:true},'+')),h('span.who',{},el.nm=h('strong'),el.en=h('span.en',{},ic('bolt'),h('span.bar',{},el.enB=h('i')),el.enN=h('span')))),
        el.cash=h('div.cash',{},coin(),el.mon=h('span')),
        el.job=h('div.job',{hidden:true},el.jT=h('b'),el.jF=h('span'),el.jP=h('em'),h('span.bar',{},el.jB=h('i'))),
        el.quest=h('button.quest',{hidden:true,onclick:()=>open('journal')},el.qT=h('strong'),el.qP=h('em'),el.qX=h('span'))),
      h('div.tr',{},h('button.mini',{onclick:()=>open('map'),'aria-label':'Mở bản đồ'},c),el.place=h('div.place',{hidden:true}),el.clock=h('div.clock',{},el.cI=h('span'),el.cT=h('b'),el.cP=h('span'),el.cD=h('strong'),el.cR=h('small')),el.rush=h('div.rush',{hidden:true},'Giờ cao điểm')),el.light=h('div.light',{hidden:true},el.liN=h('b'),el.liT=h('span')),
      el.dock=h('div.dock',{role:'group','aria-label':'Sổ tay'},db('user','stats','Nhân vật','C'),db('book','journal','Nhiệm vụ','J'),db('shirt','wardrobe','Tủ đồ','T'),db('map','map','Bản đồ','M'),db('gear','settings','Cài đặt','Esc')),
      el.pad=h('div.pad',{'aria-hidden':'true'}),el.stick=h('div.stick',{'aria-hidden':'true'},el.knob=h('i')),
      h('div.acts',{},
        el.prompt=h('button.prompt',{hidden:true,onclick:()=>{sfx('tap');cfg.onAction?.()}},h('kbd',{'aria-hidden':'true'},'E'),el.pL=h('span')),
        el.emotes=h('div.emotes',{hidden:true,role:'group','aria-label':'Biểu cảm'},EM.map((m,i)=>h('button',{onclick:()=>{emote(m[0])}},h('kbd',{'aria-hidden':'true'},i+1),m[1]))),
        h('div',{},el.smile=h('button.round',{'aria-expanded':'false',onclick:()=>{const o=el.emotes.hidden;el.emotes.hidden=!o;el.smile.setAttribute('aria-expanded',o);sfx('tap')}},ic('smile'),'Chào'),
          el.ride=h('button.round',{'aria-pressed':'false',onclick:()=>{sfx('tap');cfg.onRide?.()}},el.rI=h('span',ic('bike')),el.rL=h('span','Lên xe'),h('kbd',{'aria-hidden':'true'},'F')),h('button.round',{onclick:()=>{sfx('tap');cfg.onHail?.()}},h('span',ic('phone')),h('span.fit','Điện thoại'),h('kbd',{'aria-hidden':'true'},'G'))))),
    el.toasts=h('div.toasts',{role:'status','aria-live':'polite'}));
  el.mini=c;(doc.getElementById('stage')||doc.body).append(ui);
  // cần điều khiển
  // chạm đâu ở góc trái dưới thì cần nằm ở đó; chạm nhẹ rồi thả thì coi như bấm xuống đường
  let id=null,c0=[0,0],p0=[0,0],moved=false;const R=()=>el.stick.offsetWidth/2-24,mv=e=>{let x=(e.clientX-c0[0])/R(),y=(e.clientY-c0[1])/R();const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}if(Math.hypot(e.clientX-p0[0],e.clientY-p0[1])>7)moved=true;stick.x=x;stick.y=y;el.knob.style.transform=`translate(${x*R()}px,${y*R()}px)`};
  drop=()=>{id=null;stick.on=false;stick.x=stick.y=0;el.knob.style.transform=el.stick.style.transform='';el.stick.classList.remove('on')};
  const down=e=>{if(id!=null||busy())return;id=e.pointerId;const t=e.currentTarget;try{t.setPointerCapture(id)}catch(x){}el.stick.style.transform='';const r=el.stick.getBoundingClientRect(),w=r.width/2,cx=r.left+w,cy=r.top+w;p0=[e.clientX,e.clientY];
    if(Math.hypot(e.clientX-cx,e.clientY-cy)<=w){c0=[cx,cy];moved=true}else{c0=[Math.max(w+6,e.clientX),Math.min(innerHeight-w-6,e.clientY)];moved=false;el.stick.style.transform=`translate(${c0[0]-cx}px,${c0[1]-cy}px)`}
    stick.on=true;el.stick.classList.add('on');mv(e);e.preventDefault()};
  for(const t of[el.stick,el.pad]){t.addEventListener('pointerdown',down);t.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});for(const n of['pointerup','pointercancel','lostpointercapture'])t.addEventListener(n,e=>{if(e.pointerId!==id)return;const tap=n=='pointerup'&&!moved;drop();if(tap)cfg.onTap?.(e.clientX,e.clientY)});
    // iPhone: giữ lâu sẽ bôi chọn chữ rồi cướp mất ngón tay, nên chặn từ gốc
    for(const n of['touchstart','touchmove'])t.addEventListener(n,e=>e.preventDefault(),{passive:false})}
  addEventListener('blur',()=>drop());for(const n of['gesturestart','contextmenu'])doc.addEventListener(n,e=>{if(!/INPUT|TEXTAREA/.test(e.target.tagName))e.preventDefault()});
  const touch=()=>root.classList.add('touch');if(matchMedia('(pointer:coarse)').matches)touch();else addEventListener('touchstart',touch,{once:true,passive:true});
}
let drop=()=>{};
const EM=[['wave','Vẫy tay'],['dance','Nhún nhảy'],['jump','Nhảy lên'],['fold','Khoanh tay']];
function emote(id){el.emotes.hidden=true;el.smile.setAttribute('aria-expanded','false');sfx('tap');cfg.onEmote?.(id)}

/* ---------- HUD ---------- */
const pct=v=>Math.max(0,Math.min(1,v||0));
function hud(s,x={}){if(!s||!ui)return;
  diff('nm',s.name,v=>el.nm.textContent=v||'Tân binh');diff('lv',s.level,v=>el.lvN.textContent=v);diff('xp',Math.round(100*pct(s.xp/RPG.xpNeed())),v=>el.lv.style.setProperty('--p',v));diff('pt',s.points>0,v=>el.lvB.hidden=!v);
  const mx=RPG.maxEnergy(),en=Math.round(s.energy);diff('en',en+'/'+mx,v=>{el.enN.textContent=v;el.enB.style.transform=`scaleX(${pct(en/mx)})`;el.en.classList.toggle('low',en<mx*.2)});
  diff('mo',s.money,v=>{el.mon.textContent=vnd(v);if(cache.has('mo1')){el.cash.classList.remove('pop');void el.cash.offsetWidth;el.cash.classList.add('pop')}cache.set('mo1',1)});
  const q=RPG.questLine();diff('q',q?[q.title,q.text,q.progress].join('|'):'',()=>{el.quest.hidden=!q||!q.title;if(q){el.qT.textContent=q.title;el.qX.textContent=q.text||'';el.qP.textContent=q.progress||''}});
  diff('pl',x.place||'',v=>{el.place.hidden=!v;el.place.textContent=v});  diff('li',x.light?x.light.s+Math.ceil(x.light.left):'',v=>{el.light.hidden=!v;if(v){el.light.dataset.s=v[0];el.liN.textContent=v.slice(1);const[a,b]={r:['Đèn đỏ',', dừng trước vạch'],y:['Đèn vàng',', chuẩn bị dừng'],g:['Đèn xanh',', đi được']}[v[0]];el.liT.replaceChildren(a,h('i',b))}});diff('ti',RPG.clock(),v=>el.cT.textContent=v);diff('bu',s.hour<5||s.hour>=22?'khuya':s.hour<11?'sáng':s.hour<13?'trưa':s.hour<18?'chiều':'tối',v=>el.cP.textContent=v);diff('dy',s.day,v=>el.cD.replaceChildren('Ngày thứ '+v,h('i',' ở trọ')));
  const rt=s.rent||{},dl=rt.next-s.day;diff('rt',rt.debt>0?'Nợ tiền trọ '+vnd(rt.debt):dl<=1?'Mai đóng tiền trọ':'Tiền trọ: '+dl+' ngày nữa',v=>el.cR.textContent=v);diff('rd',rt.debt>0,v=>el.cR.classList.toggle('due',v));
  diff('sky',x.rain?'rain':s.hour>=6&&s.hour<18?'sun':'moon',v=>{el.cI.replaceChildren(ic(v),h('span.sr',{rain:'Trời mưa',sun:'Ban ngày',moon:'Ban đêm'}[v]))});
  diff('ru',!!x.rush,v=>el.rush.hidden=!v);diff('ri',!!x.riding,v=>{el.ride.setAttribute('aria-pressed',v);el.rI.replaceChildren(ic(v?'foot':'bike'));el.rL.textContent=v?'Xuống xe':'Lên xe'})}
const prompt=l=>diff('pr',l||'',v=>{el.prompt.hidden=!v;if(v)el.pL.textContent=v});
function job(j){diff('jb',!!j,v=>{el.job.hidden=!v;el.hud.classList.toggle('jobbing',v)});if(!j)return;const l=j.left,a=Math.ceil(Math.abs(l));
  diff('jt',(l<0?'-':'')+a,()=>el.jT.textContent=(l<0?'−':'')+Math.floor(a/60)+':'+String(a%60).padStart(2,'0'));diff('jl',l<10,v=>el.job.classList.toggle('late',v));diff('jw',Math.round(100*pct(l/j.total)),v=>el.jB.style.transform=`scaleX(${v/100})`);
  diff('jf',l<0?'Trễ rồi, giao lẹ!':j.label||'Giao '+(j.food||S()?.job?.food||'hàng'),v=>el.jF.textContent=v);diff('jp',j.pay,v=>el.jP.textContent=v?vnd(v):'')}
const MK={npc:'#fff',quest:'#ffd23f',job:'#ffd23f',scrap:'#8fe0ff'};
function dot(g,x,y,k,r){g.beginPath();g.arc(x,y,k=='npc'?r*.62:r,0,7);g.fillStyle=MK[k]||'#fff';g.fill();g.lineWidth=r*.36;g.strokeStyle='#121d45';g.stroke()}
function arrow(g,x,y,ry,r){g.save();g.translate(x,y);g.rotate(Math.PI-ry);g.beginPath();g.moveTo(0,-r*1.35);g.lineTo(r,r);g.lineTo(0,r*.45);g.lineTo(-r,r);g.closePath();g.fillStyle='#e8475f';g.strokeStyle='#fff';g.lineWidth=r*.4;g.lineJoin='round';g.stroke();g.fill();g.restore()}
let lastR=[];
function way(g,pts,at,w){if(!pts||pts.length<2)return;g.beginPath();pts.forEach((q,i)=>{const[x,y]=at(q[0],q[1]);i?g.lineTo(x,y):g.moveTo(x,y)});g.lineJoin=g.lineCap='round';g.strokeStyle='#fff';g.lineWidth=w*1.7;g.stroke();g.strokeStyle='#2f6bff';g.lineWidth=w;g.stroke()}
function minimap(w,p,ms=[],rt=[]){lastP=p;lastM=ms;lastR=rt;if(!w?.mapCanvas||busy())return;const g=el.mini.getContext('2d'),N=288,[a,b]=w.toMap(p.x,p.z),k=N/Math.abs(w.toMap(p.riding?90:64,0)[0]-w.toMap(0,0)[0]);
  g.fillStyle='#e9ecef';g.fillRect(0,0,N,N);const yw=p.yaw||0,cs=Math.cos(yw),sn=Math.sin(yw),rot=(x,y)=>[N/2+x*cs-y*sn,N/2+x*sn+y*cs];g.save();g.translate(N/2,N/2);g.rotate(yw);g.drawImage(w.mapCanvas,-a*k,-b*k,w.mapCanvas.width*k,w.mapCanvas.height*k);g.restore();
  way(g,rt,(x,z)=>{const q=w.toMap(x,z);return rot((q[0]-a)*k,(q[1]-b)*k)},9);
  for(const m of ms){const q=w.toMap(m.x,m.z);let[x,y]=rot((q[0]-a)*k,(q[1]-b)*k);const far=m.kind!='npc',c=N/2-22;if(far){const l=Math.max(Math.abs(x-N/2),Math.abs(y-N/2));if(l>c){x=N/2+(x-N/2)*c/l;y=N/2+(y-N/2)*c/l}}dot(g,x,y,m.kind,far?14:13)}
  arrow(g,N/2,N/2,(p.ry||0)-yw,14);
  // chữ B: hướng bắc
  const[nx,ny]=rot(0,-N/2+26);g.beginPath();g.arc(nx,ny,17,0,7);g.fillStyle='#121d45';g.fill();g.fillStyle='#fff';g.font='800 22px "Baloo 2",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('B',nx,ny+2)}

/* ---------- thông báo ---------- */
const said=new Map();
function toast(text,kind='info'){if(!text||!ui)return;const now=performance.now();if(now-(said.get(text)??-1e9)<1500)return;said.set(text,now);if(said.size>40)said.clear();
  const t=h('div.toast.'+(/^[a-z]+$/.test(kind)?kind:'info'),{},h('span',text));el.toasts.append(t);while(el.toasts.children.length>3)el.toasts.firstChild.remove();setTimeout(()=>t.remove(),2600+Math.min(2600,text.length*32))}
const queue=[];let shown=false;
function banner(big,lines=[]){queue.push([big,lines]);if(!shown)nextBanner()}
function nextBanner(){const b=queue.shift();if(!b){shown=false;return}shown=true;const e=h('div.banner',{role:'status'},h('strong',b[0]),b[1].filter(Boolean).map(t=>h('p',t)));ui.append(e);setTimeout(()=>{e.remove();nextBanner()},2600+b[1].length*500)}
const levelUp=e=>{const n=e.level??e;banner('Lên cấp '+n,['Thêm 1 điểm chỉ số để dành cho bạn',...(e.skills||[]).map(k=>'Kỹ năng '+k.name+(k.rank?' bậc '+k.rank:''))])};
function fade(cb,o={}){if(fading){cb?.();return}fading=true;flag();const f=h('div.fade',{role:'status'});ui.append(f);void f.offsetWidth;f.classList.add('on');const T=still.matches?60:420;
  setTimeout(()=>{try{cb?.()}catch(e){console.error(e)}const v=k=>typeof o[k]=='function'?o[k]():o[k],t=v('text');if(t)put(f,[ic(v('icon')||'sun'),h('b',t),v('sub')&&h('p',v('sub'))]);
    setTimeout(()=>{f.classList.remove('on');setTimeout(()=>{f.remove();fading=false;flag();o.done?.()},T)},t?1500:160)},T)}
function confirmBox({title,text,yes='Đồng ý',no='Thôi',bad},cb){const old=doc.activeElement,end=ok=>{veil.remove();veil=null;flag();old?.isConnected&&old.focus();if(ok)cb?.()};veil=h('div.veil',{},h('div.ask',{role:'alertdialog','aria-modal':'true','aria-labelledby':'askT','aria-describedby':'askX'},h('h2',{id:'askT'},title),h('p',{id:'askX'},text),h('div.row',{},h('button.btn',{onclick:()=>end(false)},no),h('button.btn.'+(bad?'bad':'main'),{onclick:()=>end(true)},yes))));
  veil.end=end;ui.append(veil);flag();veil.querySelector('button').focus()}

/* ---------- hội thoại ---------- */
let typeT=0,full=null;
function endTalk(){if(!cur)return;clearInterval(typeT);full=null;cur.remove();cur=null;const f=talkEnd;talkEnd=null;flag();f?.()}
function dialog(node,onChoice,onClose){if(!node)return close();if(modal)close();
  const fresh=!cur;clearInterval(typeT);cur?.remove();talkEnd=onClose||null;const text=String(node.text||''),list=node.choices?.length?node.choices:[{label:'Chào nhé',bye:1}],aff=node.npc!=null&&S()?.aff?.[node.npc];
  const a=h('span'),b=h('span.un'),say=h('div.say',{onclick:()=>full?.()},h('p.sr',{id:'talkX'},text),h('p',{'aria-hidden':'true'},a,b));
  const pick=(c,i)=>{if(c.disabled)return;sfx('tap');if(c.bye&&!c.do)return endTalk();const me=cur;onChoice?.(c,i);if(cur===me)endTalk()}; // không ai mở gì thêm thì khép lại, khỏi kẹt
  const box=cur=h('div.talk',{role:'dialog','aria-modal':'true','aria-labelledby':'talkN','aria-describedby':'talkX'},h('div.name',{},h('h2',{id:'talkN'},node.name||'Chuyện dọc đường'),typeof aff=='number'&&hearts(aff)),say,
    h('div.picks',{},list.map((c,i)=>h('button.pick',{class:c.kind=='quest'?'quest-k':'',disabled:c.disabled,onclick:()=>pick(c,i)},i<9&&h('kbd',{'aria-hidden':'true'},i+1),h('span',c.label,c.hint&&h('small',c.hint)),c.disabled&&ic('lock')))));
  ui.append(box);flag();if(fresh)sfx('open');
  let n=still.matches?1e6:0;const show=()=>{a.textContent=text.slice(0,n);b.textContent=text.slice(n);if(n>=text.length){clearInterval(typeT);full=null}};
  full=()=>{n=1e6;show()};show();if(n<text.length)typeT=setInterval(()=>{n+=2;if(n%6==0)sfx('type');show()},26);
  if(say.scrollHeight>say.clientHeight+2)say.tabIndex=0;(box.querySelector('.pick:not(:disabled)')||box).focus({preventScroll:true})}
/* chạy trọn một nhánh hội thoại, dùng cho sự kiện sau khi ngủ */
function talk(node){if(!node)return close();if(node.open)return cfg.onOpen?cfg.onOpen(node):P[node.open]?open(node.open,node):close();dialog(node,c=>talk(RPG.choose(c)))}

/* ---------- khung bảng ---------- */
const TABS=[['stats','user','Nhân vật'],['journal','book','Nhiệm vụ'],['wardrobe','shirt','Tủ đồ'],['map','map','Bản đồ'],['settings','gear','Cài đặt']];
let render=null,panelEnd=null;
/* view(): {title, body:[...], foot:[...]|null}; gọi render() để vẽ lại mà giữ chỗ cuộn và focus */
function panel({name,tabs,cls='',view,onBack,onX}){
  const id='pT',title=h('h2',{id,tabindex:'-1'}),money=h('span'),cash=h('span.cash',{},coin(),money),body=h('div.body'),foot=h('div.foot');
  const box=h('section.panel',{class:cls,role:'dialog','aria-modal':'true','aria-labelledby':id},
    h('div.head',{},onBack&&h('button.icon',{'aria-label':'Quay lại',onclick:onBack},ic('back')),title,S()&&!onX?cash:null,h('button.icon',{'aria-label':'Đóng',onclick:()=>onX?onX():close()},ic('x'))),
    tabs&&h('div.tabs',{role:'tablist'},TABS.map(([n,i,l])=>h('button',{role:'tab','aria-selected':String(n==name),tabindex:n==name?0:-1,'data-f':'tab-'+n,onclick:()=>{if(n!=name)open(n,{},true)}},ic(i),l,n=='stats'&&S()?.points>0&&h('i.dot')))),
    body,foot);
  render=()=>{const f=box.contains(doc.activeElement)&&doc.activeElement.dataset.f,y=body.scrollTop,v=view();title.textContent=v.title;if(S())money.textContent=vnd(S().money);body.replaceChildren();put(body,[v.body]);foot.replaceChildren();foot.hidden=!v.foot;if(v.foot)put(foot,[v.foot]);body.scrollTop=y;v.after?.();if(v.foot)body.querySelector('.item[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
    if(f){const g=box.querySelector(`[data-f="${CSS.escape(f)}"]:not(:disabled)`);(g||title).focus({preventScroll:true})}};
  modal=box;curName=name;ui.append(box);render();flag();return box}
function open(name,args={},tab){if(!ui)return;if(name=='haggle'&&args.id==null&&args.item==null)return;const mk=P[name];if(!mk)return close();
  endTalk();const had=!!modal;if(!had)back=doc.activeElement?.matches?.('#ui :focus-visible')?doc.activeElement:null;
  if(modal){modal.remove();modal=null;const f=panelEnd;panelEnd=null;f?.()}
  panelEnd=args.onClose||null;const box=mk(args);if(!box)return;sfx(had?'tap':'open');if(had)box.style.animation='none';
  (tab&&box.querySelector('[aria-selected=true]')||box.querySelector('h2')).focus({preventScroll:true})}
function close(){if(cur)endTalk();if(!modal)return;modal.remove();modal=null;render=null;curName='';const f=panelEnd;panelEnd=null;flag();preview(null);sfx('close');if(back?.isConnected)back.focus();else doc.activeElement?.blur?.();back=null;f?.()}

/* kệ hàng dùng chung: chọn một món thì phần chân bảng hiện chi tiết và nút */
const shelf=(groups,sel,pickIt)=>groups.filter(g=>g[1].length).map(([t,items])=>h('section.items',{},t&&h('h3',t),items.map(o=>h('button.item',{class:o.off?'off':'','aria-pressed':String(sel==o.id),'data-f':'it-'+o.id,onclick:()=>{sfx('tap');pickIt(o.id)}},h('span.pic',o.pic),h('span',{},h('strong',o.name),h('span.tags',{},o.tags)),h('span.price',o.price)))));
const act=(r,ok)=>{if(r){toast(r.text,r.ok?'good':'bad');if(r.ok)ok?.(r);else sfx('bad')}render?.()};
const priceTag=(kind,it)=>{const p=RPG.discount(kind,it);return p<it.price?[h('s',vnd(it.price)),vnd(p)]:vnd(p)};
const lockTag=n=>h('span.tag.gold','Cần cấp '+n);
const buyBtn=(p,label,go,key='buy')=>{const lack=p-S().money;return h('button.btn.main',{'data-f':key,disabled:lack>0,onclick:go},lack>0?'Còn thiếu '+vnd(lack):label)};
const npcName=(id,d)=>{const n=DATA.npcs?.[id]?.name;return n?n[0].toLowerCase()+n.slice(1):d};
const SLOT={ao:'Áo quần',non:'Nón',kinh:'Kính',toc:'Tóc'},dealOf=id=>{const g=S().hag?.[id];return g?.deal&&g.day==S().day?g.deal:null};
const tryOn=it=>preview({...RPG.look(),...it.look});

const P={
  shop(a){let sel=a.sel||null,slot=a.slot||'';if(sel)tryOn(by(DATA.clothes,sel));
    const choose=id=>{sel=sel==id?null:id;sel?tryOn(by(DATA.clothes,sel)):preview(null);render()};
    return panel({name:'shop',view(){const s=S(),all=DATA.clothes.filter(c=>!c.start&&(!slot||c.slot==slot)),it=by(DATA.clothes,sel),own=id=>s.own.includes(id),need=it&&it.need>s.level;
      const d=it&&dealOf(it.id),p=it&&(d??RPG.discount('clothes',it));
      return{title:'Sạp '+npcName(a.npc||'coDieu','cô Diệu'),body:[h('div.chips',{role:'group','aria-label':'Lọc loại đồ'},[['','Tất cả'],...Object.entries(SLOT)].map(([k,l])=>h('button',{'aria-pressed':String(slot==k),'data-f':'sl-'+k,onclick:()=>{slot=k;sfx('tap');render()}},l))),
        shelf([['',all.map(c=>({id:c.id,name:c.name,pic:clothPic(c),off:c.need>s.level,tags:[statTags(c.stat),c.need>s.level&&lockTag(c.need)],price:own(c.id)?h('small','Đã có'):dealOf(c.id)?[h('s',vnd(c.price)),vnd(dealOf(c.id))]:priceTag('clothes',c)}))]],sel,choose)],
        foot:it?[h('h3',it.name),h('p.sub',it.desc),own(it.id)?h('p.sub','Bạn có món này rồi, vô tủ đồ để thay.'):need?h('p.sub','Lên cấp '+it.need+' mới mua được món này. Cứ ngắm thử đi.'):h('div.row',{},d==null&&h('button.btn',{'data-f':'hag',onclick:()=>open('haggle',{id:it.id,npc:a.npc,slot})},'Trả giá'),buyBtn(p,'Mua '+vnd(p),()=>act(d!=null?RPG.buy('clothes',it.id,d):RPG.buy('clothes',it.id),()=>{sel=null;preview(null)})))]:[h('p.sub','Chạm vào một món để mặc thử.')]}}})},

  haggle(a){const id=a.id??a.item?.id??a.item,it=by(DATA.clothes,id),H=RPG.haggle(id);if(!it||!H)return open('shop',a);tryOn(it);
    const lo=Math.max(5,Math.ceil(H.list*.4/5)*5);let last=H.over?H.take():null,val=Math.max(lo,Math.round(H.ask*.75/5)*5);const toShop=()=>open('shop',{npc:a.npc,slot:a.slot,sel:id});
    const done=r=>{last=r;if(r.ok)sfx('good');else sfx(r.over?'bad':'tap');render()};
    return panel({name:'haggle',cls:'fit',onBack:toShop,view(){
      const ask=last?.ask??H.ask,mood=last?.mood??H.mood,over=last?.over??H.over,rounds=last?.rounds??H.rounds,ok=last?.ok,fin=last?.final??H.final,hi=Math.max(lo,Math.floor(ask/5)*5);val=Math.max(lo,Math.min(hi,val));
      let out,go,sl;const upd=v=>{val=Math.max(lo,Math.min(hi,v));out.textContent=vnd(val);go.textContent='Trả '+vnd(val);sl.value=val;sl.setAttribute('aria-valuetext',vnd(val))};
      const f=ok?[h('div.row',{},h('button.btn',{'data-f':'later',onclick:toShop},'Để sau'),buyBtn(last.price,'Mua '+vnd(last.price),()=>act(RPG.buy('clothes',id,last.price),()=>setTimeout(close)))) ]
        :over?[h('div.row',{},h('button.btn',{'data-f':'later',onclick:toShop},'Thôi, đi coi món khác'),fin&&h('button.btn.main',{'data-f':'take',onclick:()=>done(H.take())},'Mua giá chót'))]
        :[h('div.row',{},h('button.btn',{'data-f':'take',onclick:()=>done(H.take())},'Lấy giá '+vnd(ask)),go=h('button.btn.main',{'data-f':'offer',onclick:()=>done(H.offer(val))}))];
      const b=[h('div.mood',{},facePic(mood),h('div.grow',{css:{flex:'1'}},h('h3',it.name),h('span.bar',{class:mood<35?'low':'',role:'img','aria-label':'Tâm trạng '+Math.round(mood)+' trên 100'},h('i',{css:{transform:`scaleX(${pct(mood/100)})`,background:mood>=65?'#2fb67c':mood>=35?'#ffd23f':'#bf2f38'}})),h('p.sub',(mood>=65?'Đang vui':mood>=35?'Bình thường':'Hơi bực rồi nghen')+(ok?'':over?', hết lượt trả giá':', còn '+rounds+' lượt trả giá')))),
        h('p.bubble',{'aria-live':'polite'},last?.text||H.text||'Đồ đẹp mà rẻ rề, coi đi con.'),
        h('div.deal',{},h('div',{},h('span.sub',ok?'Giá niêm yết':'Người bán đòi'),h('b',vnd(ok?H.list:ask))),h('div.you',{},h('span.sub',ok?'Chốt được':'Bạn trả'),out=h('b',ok?vnd(last.price):over?'—':vnd(val)))),
        !over&&!ok&&h('div.row',{},h('button.btn.icon',{'aria-label':'Bớt 5k','data-f':'less',onclick:()=>upd(val-5)},ic('minus')),sl=h('input',{type:'range',min:lo,max:hi,step:5,'aria-label':'Giá bạn trả','data-f':'range',oninput:e=>upd(+e.target.value)}),h('button.btn.icon',{'aria-label':'Thêm 5k','data-f':'more',onclick:()=>upd(val+5)},ic('plus'))),
        !over&&!ok&&H.tactics?.length&&h('div.tac',{},H.tactics.map(t=>h('button',{'data-f':'t-'+t.id,disabled:t.used,onclick:()=>done(H.use(t.id))},t.label,h('small',t.used?'Dùng rồi':t.hint))))];
      return{title:'Trả giá',body:b,foot:f,after:()=>{if(sl)upd(val)}}}})},

  wardrobe(){return panel({name:'wardrobe',tabs:true,view(){const s=S(),o=DATA.clothes.filter(c=>s.own.includes(c.id));
    return{title:'Tủ đồ',body:[shelf(Object.entries(SLOT).map(([k,l])=>[l,o.filter(c=>c.slot==k).map(c=>{const on=s.eq[k]==c.id;return{id:c.id,name:c.name,pic:clothPic(c),tags:statTags(c.stat),price:on?h('span.tag.gold','Đang mặc'):h('small','Mặc')}})]),null,id=>{const r=RPG.equip(id);if(r&&!r.ok)toast(r.text,'bad');preview(null);render()}),
      o.length<3&&h('p.sub','Tủ còn trống trơn. Ghé sạp '+npcName('coDieu','cô Diệu')+' trong chợ kiếm thêm bộ nữa nghen.')]}}})},

  /* gọi xe: a.list=[{id,name,sub,dist}], a.go(id,kind) */
  hail(a){let kind='may',sel=null;return panel({name:'hail',view(){const o=a.now||{},s=S(),it=by(a.list,sel),f=i=>RPG.fare(i.dist,kind,o);
    return{title:'Điện thoại, gọi xe Gờ Ráp',body:[a.date&&h('button.btn',{'data-f':'date',css:{width:'100%'},onclick:()=>{close();a.date()}},ic('heart'),' Mở app hẹn hò Quẹt Quẹt'),h('div.row',{},[['may','Xe máy','bike'],['oto','Ô tô','car']].map(([k,l,i])=>h('button.btn'+(kind==k?'.main':''),{css:{flex:'1'},'data-f':'k-'+k,'aria-pressed':String(kind==k),onclick:()=>{kind=k;sfx('tap');render()}},ic(i),' '+l))),(o.rain||o.rush)&&h('p.sub',o.rain?'Trời mưa, giá cao hơn chút.':'Giờ cao điểm, giá cao hơn chút.'),
      h('ul.list',{},a.list.map(i=>h('li',{},h('span.grow',{},h('strong',i.name),h('p.sub',i.sub)),h('button.btn'+(f(i)>s.money?'':'.main'),{'data-f':'g-'+i.id,disabled:f(i)>s.money,'aria-label':'Tới '+i.name+', '+vnd(f(i)),onclick:()=>{close();a.go(i.id,kind)}},vnd(f(i))))))]}}})},

  garage(a){let sel=null;const T={may:'Máy móc',phu:'Phụ tùng',son:'Màu sơn'};return panel({name:'garage',view(){const s=S(),b=s.bike,has=id=>b.own.includes(id),xe=by(DATA.xe,sel),it=by(DATA.bike,sel);
    const why=i=>has(i.id)?'':i.need>s.level?'Cần cấp '+i.need:i.req&&!has(i.req)?'Cần '+(by(DATA.bike,i.req)?.name||'').toLowerCase()+' trước':'';
    return{title:'Tiệm '+npcName(a.npc||'anhTai','anh Tài'),body:shelf([['Xe để chạy',DATA.xe.map(i=>{const own=s.xe.own.includes(i.id),lk=!own&&i.need>s.level;return{id:i.id,name:i.name,pic:xePic(i),off:lk,tags:lk?h('span.tag.gold','Cần cấp '+i.need):i.top>0&&h('span.tag.up','Tốc độ +'+String(i.top).replace('.',',')),price:own?h('small',s.xe.on==i.id?'Đang chạy':'Đã có'):priceTag('xe',i)}})],...Object.entries(T).map(([k,l])=>[l,DATA.bike.filter(i=>i.kind==k).map(i=>({id:i.id,name:i.name,pic:bikePic(i),off:!!why(i),tags:why(i)&&h('span.tag.gold',why(i)),price:has(i.id)?h('small',b.paint==i.id?'Đang sơn':'Đã có'):priceTag('bike',i)}))])],sel,id=>{sel=sel==id?null:id;render()}),
      foot:xe?[h('h3',xe.name),h('p.sub',xe.desc),s.xe.own.includes(xe.id)?s.xe.on==xe.id?h('p.sub','Bạn đang chạy xe này.'):h('button.btn.main',{'data-f':'buy',onclick:()=>act(RPG.equip(xe.id))},'Chạy xe này'):xe.need>s.level?h('p.sub','Cần cấp '+xe.need+'.'):buyBtn(RPG.discount('xe',xe),'Mua, '+vnd(RPG.discount('xe',xe)),()=>act(RPG.buy('xe',xe.id)))]:it?[h('h3',it.name),h('p.sub',it.desc),has(it.id)?it.kind=='son'&&b.paint!=it.id?h('button.btn.main',{'data-f':'buy',onclick:()=>act(RPG.equip(it.id))},'Sơn lại màu này'):it.kind=='son'?h('button.btn',{'data-f':'buy',onclick:()=>act(RPG.equip(it.id))},'Trả về màu cũ'):h('p.sub','Xe bạn đang xài món này.'):why(it)?h('p.sub',why(it)+'.'):buyBtn(RPG.discount('bike',it),'Lắp vô, '+vnd(RPG.discount('bike',it)),()=>act(RPG.buy('bike',it.id)))]:[h('p.sub','Chọn một món để coi nó giúp gì cho xe.')]}}})},

  food(a){let sel=null;return panel({name:'food',view(){const s=S(),L=RPG.foods(a.npc)||[],it=by(L,sel),n=i=>s.bag?.[i.id]||0;
    return{title:'Quán '+npcName(a.npc,'nước'),body:[energyRow(),h('p.sub',{},'Bụng: ',h('strong',RPG.belly())),shelf([['',L.map(i=>({id:i.id,name:i.name,pic:foodPic(i),tags:[h('span.tag.up','+'+i.energy+' năng lượng'),n(i)>0&&h('span.tag','Trong túi: '+n(i))],price:priceTag('food',i)}))]],sel,id=>{sel=sel==id?null:id;render()})],
      foot:it?[h('h3',it.name),h('p.sub',it.desc),h('div.row',{},h('button.btn',{'data-f':'bag',disabled:RPG.discount('food',it)>s.money,onclick:()=>act(RPG.buy('food',it.id))},'Mua để dành'),n(it)?h('button.btn.main',{'data-f':'eat',onclick:()=>act(RPG.eat(it.id))},'Ăn phần trong túi'):buyBtn(RPG.discount('food',it),'Ăn liền, '+vnd(RPG.discount('food',it)),()=>act(RPG.eat(it.id)),'eat'))]:[h('p.sub','Chọn món rồi ăn tại chỗ hoặc mua để dành.')]}}})},

  room(){let sel=null;return panel({name:'room',view(){const s=S(),it=by(DATA.room,sel),has=id=>s.room.includes(id),nap=s.hour>=5&&s.hour<17;
    return{title:'Phòng trọ',body:[energyRow(),h('div.row',{},h('button.btn.main.grow',{'data-f':'sleep',onclick:sleep},ic('bed'),nap?'Chợp mắt 3 tiếng':'Ngủ tới sáng'),h('button.btn.grow',{'data-f':'ward',onclick:()=>open('wardrobe')},ic('shirt'),'Thay đồ')),h('p.sub',rentText()),
      shelf([['Sắm đồ cho phòng',DATA.room.map(i=>({id:i.id,name:i.name,pic:pic(i.id),off:i.need>s.level&&!has(i.id),tags:i.need>s.level&&!has(i.id)&&lockTag(i.need),price:has(i.id)?h('small','Đã có'):priceTag('room',i)}))]],sel,id=>{sel=sel==id?null:id;render()})],
      foot:it?[h('h3',it.name),h('p.sub',it.desc),has(it.id)?null:it.need>s.level?h('p.sub','Lên cấp '+it.need+' mới mua được.'):buyBtn(RPG.discount('room',it),'Mua '+vnd(RPG.discount('room',it)),()=>act(RPG.buy('room',it.id)))]:null}}})},

  stats(){return panel({name:'stats',tabs:true,cls:'tall',view(){const s=S(),need=RPG.xpNeed(),bag=Object.entries(s.bag||{}).filter(e=>e[1]>0),skills=DATA.skills||[];
    return{title:s.name||'Tân binh',body:[
      h('div',{},h('div.row',{},h('strong.grow',RPG.titleName()),h('span','Cấp '+s.level)),h('span.bar',{css:{height:'12px',margin:'5px 0 3px'},role:'img','aria-label':'Kinh nghiệm'},h('i',{css:{transform:`scaleX(${pct(s.xp/need)})`,background:'#ffd23f'}})),h('p.sub',Math.round(s.xp)+'/'+need+' kinh nghiệm. '+rentText())),
      h('section.items',{},h('div.row',{},h('h3.grow','Chỉ số'),s.points>0&&h('span.tag.gold','Còn '+s.points+' điểm để cộng')),['theLuc','duyen','lanhLoi'].map(k=>{const b=s.stats[k],t=Math.round(RPG.stat(k));
        return h('div.stat',{},h('div',{},h('div.row',{},h('strong.grow',statName(k)),h('strong',b+(t!=b?(t>b?' + ':' − ')+Math.abs(t-b):''))),h('div.pips',{'aria-hidden':'true'},Array.from({length:10},(_,i)=>h('i',{class:i<b?'f':i<t?'x':''}))),h('p.sub',DATA.stats?.[k]?.desc)),s.points>0&&b<10&&h('button.plus',{'aria-label':'Cộng 1 điểm '+statName(k),'data-f':'sp-'+k,onclick:()=>{act(RPG.spend(k),()=>sfx('good'))}},ic('plus')))})),
      s.law&&h('section',{},h('div.row',{},h('h3.grow','Bằng lái xe'),h('span.tag'+(s.law.pts<5?'.gold':''),s.law.pts+'/12 điểm')),h('p.sub',(s.law.n?'Bị phạt '+s.law.n+' lần, tổng '+vnd(s.law.paid)+'. ':'Chưa bị phạt lần nào. ')+(RPG.hasHelmet()?'Đã có mũ bảo hiểm.':'Chưa có mũ bảo hiểm.'))),
      h('section',{},h('h3','Trong túi'),bag.length||s.scrap?h('ul.list',{},bag.map(([id,n])=>{const f=by(DATA.food,id);return f&&h('li',{},h('span.pic',foodPic(f)),h('span.grow',{},h('strong',f.name),h('p.sub',n+' phần, +'+f.energy+' năng lượng')),h('button.btn',{'data-f':'e-'+id,'aria-label':'Ăn '+f.name,onclick:()=>act(RPG.eat(id))},'Ăn'))}),s.scrap>0&&h('li',{},h('span.grow',{},h('strong','Ve chai'),h('p.sub',s.scrap+' món, đem bán lấy tiền')))):h('p.sub','Chưa có gì. Mua sẵn đồ ăn phòng khi xuống sức.')),
      skills.length&&h('section',{},h('h3','Kỹ năng'),h('ul.list',{},skills.map(k=>{const r=RPG.skillRank(k.id),nx=k.lv?.[r];return h('li',{},h('span.grow',{},h('strong',k.name),h('p.sub',k.desc),nx&&h('p.sub',(r?'Bậc tiếp theo ở cấp ':'Mở ở cấp ')+nx)),h('span.rank',{role:'img','aria-label':'Bậc '+r+' trên '+(k.lv?.length||3)},(k.lv||[1,2,3]).map((_,i)=>h('i',{class:i<r?'f':''}))))}))),
      h('section',{},h('h3','Hàng xóm'),h('ul.list',{},Object.entries(DATA.npcs||{}).map(([id,n])=>h('li',{},h('span.grow',{},h('strong',n.name),h('p.sub',n.role)),hearts(s.aff?.[id]||0)))))]}}})},

  journal(){return panel({name:'journal',tabs:true,cls:'tall',view(){const q=RPG.quests()||[],one=(x,i)=>h('article.q',{class:x.state=='active'&&!i?'now':''},h('div.row',{},h('h3.grow',x.title),x.main&&h('span.tag.gold','Chuyện chính')),x.state=='active'&&x.text&&h('p.sub',x.text),x.state=='active'&&x.steps?.length&&h('ol',{},x.steps.map(t=>h('li',{class:t.done?'d':t.current?'c':''},ic(t.done?'check':'ring'),h('span',{css:{flex:'1'}},t.text,t.done&&h('span.sr',' (xong)')),t.progress&&h('strong',t.progress))))),A=q.filter(x=>x.state=='active').sort((a,b)=>!!b.main-!!a.main),D=q.filter(x=>x.state=='done');
    return{title:'Nhiệm vụ',body:[A.length?A.map(one):h('p.sub','Đang rảnh. Đi một vòng hỏi thăm hàng xóm, thế nào cũng có người cần giúp.'),D.length&&h('section',{},h('h3','Đã xong'),h('ul.list',{},D.map(x=>h('li',{},ic('check'),h('span.grow',x.title)))))]}}})},

  map(){mapV=null;return panel({name:'map',tabs:true,cls:'wide',view(){const w=cfg.getMap?.(),c=h('canvas',{role:'img','aria-label':'Bản đồ đường phố Tân Bình'});let v=null;const b=(l,i,f)=>h('button.btn',{'aria-label':l,title:l,onclick:()=>v&&v[f]()},ic(i));
    return{title:'Bản đồ',body:w?.mapCanvas?[h('div.map',{},c,h('div.zoom',{},b('Phóng to','plus','in'),b('Thu nhỏ','minus','out'),b('Về chỗ của bạn','ring','home'))),h('ul.legend',{},[['#e8475f','Bạn'],['#ffd23f','Chỗ cần tới'],['#2f6bff','Đường đi'],['#fff','Hàng xóm'],['#c3c9da','Sắp mở']].map(([k,l])=>h('li',{},h('i',{css:{background:k}}),l))),h('p.sub',{},'Dữ liệu đường phố: ',h('a',{href:'https://www.openstreetmap.org/copyright',target:'_blank',rel:'noopener'},'© Những người đóng góp OpenStreetMap'))]:h('p.sub','Bản đồ đang vẽ dở, bạn quay lại sau nghen.'),after:()=>{if(w?.mapCanvas)v=drawMap(c,w)}}}})},

  settings(){return panel({name:'settings',tabs:true,cls:'tall',view(){const sw=(k,l,d,go)=>h('button.switch',{role:'switch','aria-checked':String(!!set[k]),'data-f':'sw-'+k,onclick:()=>{set[k]=!set[k];keep();go?.(set[k]);sfx('tap');render()}},h('span',l,h('small',d)),h('i'));
    return{title:'Cài đặt',body:[h('div',{},sw('sound','Âm thanh','Tiếng tiền rơi, lên cấp, bấm nút',on=>on&&wake()),sw('low','Đồ họa nhẹ','Bật khi máy nóng hoặc giật',on=>{cfg.getMap?.()?.setQuality?.(on);cfg.onSetting?.('low',on)})),
      h('dl.keys',{},[[['W','A','S','D'],'Đi lại, hoặc bấm chuột lên đường'],[['E'],'Nói chuyện, nhặt đồ'],[['F'],'Lên, xuống xe'],[['G'],'Điện thoại: gọi xe, hẹn hò'],[['Space'],'Nhảy'],[['1','2','3','4'],'Biểu cảm, hoặc chọn câu trả lời'],[['C','J','T','M'],'Nhân vật, nhiệm vụ, tủ đồ, bản đồ'],[['Esc'],'Đóng bảng']].flatMap(([k,l])=>[h('dt',k.map(x=>h('kbd',x))),h('dd',l)])),
      h('section',{},h('h3','Bản lưu'),h('p.sub',RPG.canSave()?'Game tự lưu liên tục trên trình duyệt này. Xóa dữ liệu trình duyệt là mất, nên thỉnh thoảng cất một mã lưu.':'Trình duyệt này không cho lưu, thoát ra là mất. Chép mã lưu trước khi nghỉ.'),h('button.btn',{'data-f':'code',onclick:()=>{modal.remove();codeBox(()=>open('settings'),()=>{cache.clear();cfg.onStart?.(null)})}},'Mã lưu')),
      h('button.btn',{css:{color:'var(--bad)'},'data-f':'reset',onclick:()=>confirmBox({title:'Chơi lại từ đầu?',text:'Tiền, đồ đạc, cấp độ và nhiệm vụ của '+(S()?.name||'bạn')+' sẽ mất hết, không lấy lại được.',yes:'Xóa, chơi lại',no:'Giữ lại',bad:true},()=>{RPG.reset();if(cfg.onReset)cfg.onReset();else location.reload()})},'Chơi lại từ đầu')]}}})}
};
const energyRow=()=>{const s=S(),m=RPG.maxEnergy();return h('div.en',{class:s.energy<m*.2?'low':'',css:{'font-size':'15px'}},ic('bolt'),h('span.bar',{},h('i',{css:{transform:`scaleX(${pct(s.energy/m)})`}})),'Năng lượng '+Math.round(s.energy)+'/'+m)};
const rentText=()=>{const s=S(),r=s.rent||{},d=r.next-s.day;return r.debt>0?'Đang nợ tiền trọ '+vnd(r.debt)+'.':isFinite(d)?d<=0?'Hôm nay tới hạn tiền trọ.':'Còn '+d+' ngày tới hạn tiền trọ.':''};
function sleep(){let r;close();fade(()=>{r=RPG.sleep()},{icon:()=>r?.nap?'sun':'sun',text:()=>r?.ok?(r.nap?RPG.clock():'Ngày thứ '+S().day+' ở trọ'):'',sub:()=>r?.text,done(){if(!r?.ok)toast(r?.text||'Chưa ngủ được.','bad');if(r?.event)talk(r.event)}})}
/* bản đồ lớn: kéo để xem, chụm hoặc lăn chuột để phóng */
let mapV=null;
function drawMap(c,w){const m=w.mapCanvas,dpr=Math.min(2,devicePixelRatio||1),g=c.getContext('2d'),pts=new Map();let pin=0;
  const box=c.getBoundingClientRect(),CW=c.width=Math.round(box.width*dpr),CH=c.height=Math.round(box.height*dpr),fit=Math.min(CW/m.width,CH/m.height),unit=Math.abs(w.toMap(1,0)[0]-w.toMap(0,0)[0]);
  const home=()=>{const q=lastP?w.toMap(lastP.x,lastP.z):[m.width/2,m.height/2];mapV={x:q[0],y:q[1],k:Math.max(fit,CW/(unit*260))}};if(!mapV)home();
  const paint=()=>{const v=mapV;v.k=Math.max(fit,Math.min(fit*14,v.k));const lim=(q,l,s)=>s/v.k>=l?l/2:Math.max(s/v.k/2,Math.min(l-s/v.k/2,q));v.x=lim(v.x,m.width,CW);v.y=lim(v.y,m.height,CH);
    const at=(x,z)=>{const q=w.toMap(x,z);return[(q[0]-v.x)*v.k+CW/2,(q[1]-v.y)*v.k+CH/2]};
    g.fillStyle='#e9ecef';g.fillRect(0,0,CW,CH);g.imageSmoothingQuality='high';g.drawImage(m,CW/2-v.x*v.k,CH/2-v.y*v.k,m.width*v.k,m.height*v.k);way(g,lastR,at,5*dpr);
    const used=[],label=(t,x,z,bg,fg,f)=>{f*=dpr;g.font=`700 ${f}px "Baloo 2",system-ui,sans-serif`;const[a,b]=at(x,z),W=g.measureText(t).width+f*.9,H=f*1.42;if(a<-W||a>CW+W||b<-H||b>CH+H||used.some(u=>Math.abs(u[0]-a)<(u[2]+W)/2&&Math.abs(u[1]-b)<(u[3]+H)/2))return;used.push([a,b,W,H]);
      g.fillStyle=bg;g.strokeStyle='#fff';g.lineWidth=2*dpr;g.beginPath();g.roundRect(a-W/2,b-H/2,W,H,f*.45);g.stroke();g.fill();g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.fillText(t,a,b+f*.06)};
    for(const q of w.labels||[])if(q.kind=='area')label(q.name,q.x,q.z,'#1b4fa8','#fff',13);for(const q of w.gates||[])label(q.name,q.x,q.z,'#c3c9da','#121d45',11);
    for(const n of lastM)if(n.kind=='npc')dot(g,...at(n.x,n.z),'npc',8*dpr);for(const n of lastM)if(n.kind!='npc')dot(g,...at(n.x,n.z),n.kind,8*dpr);if(lastP)arrow(g,...at(lastP.x,lastP.z),lastP.ry||0,10*dpr)};
  const zoom=(f,x=CW/2,y=CH/2)=>{const v=mapV,k=Math.max(fit,Math.min(fit*14,v.k*f));v.x+=(x-CW/2)*(1/v.k-1/k);v.y+=(y-CH/2)*(1/v.k-1/k);v.k=k;paint()},loc=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*dpr,(e.clientY-r.top)*dpr]};
  c.onpointerdown=e=>{pts.set(e.pointerId,loc(e));pin=0;try{c.setPointerCapture(e.pointerId)}catch{}};c.onpointerup=c.onpointercancel=e=>{pts.delete(e.pointerId);pin=0};
  c.onpointermove=e=>{const o=pts.get(e.pointerId);if(!o)return;const q=loc(e);pts.set(e.pointerId,q);if(pts.size==2){const[a,b]=[...pts.values()],l=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pin)zoom(l/pin,(a[0]+b[0])/2,(a[1]+b[1])/2);pin=l}else{mapV.x-=(q[0]-o[0])/mapV.k;mapV.y-=(q[1]-o[1])/mapV.k;paint()}};
  c.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),...loc(e))};paint();return{in:()=>zoom(1.5),out:()=>zoom(1/1.5),home(){home();paint()}}}

/* ---------- màn hình đầu, tạo nhân vật ---------- */
const inApp=/FBAN|FBAV|FB_IAB|Instagram|Zalo|TikTok|musical_ly|BytedanceWebview|Line\/|MicroMessenger/i.test(navigator.userAgent);
function start(old,now){const hasSave=!!old;ui.classList.add('titled');const leave=p=>{modal?.remove();modal=null;ui.classList.remove('titled');flag();doc.activeElement?.blur?.();cache.clear();cfg.onStart?.(p);if(!RPG.canSave())toast('Trình duyệt này không cho lưu game, chắc đang ở chế độ ẩn danh. Thoát ra là mất. Vô Cài đặt chép mã lưu để giữ lại.','bad')};
  if(hasSave&&now)return leave(null);
  const home=()=>{modal?.remove();const fresh=()=>create(home,leave);
    modal=h('div.title',{role:'dialog','aria-label':'Màn hình chính'},h('div.sign',{},h('h1',{},h('span','Tân Binh '),h('span','Tân Bình')),h('p','Hai trăm ngàn, một chiếc xe cà tàng và một phòng trọ trong hẻm.')),
      h('div.menu',{},hasSave&&h('button.btn.main',{onclick:()=>leave(null)},h('span.go',{},'Chơi tiếp',h('small',old.name+', ngày thứ '+old.day+', cấp '+old.level+', '+vnd(old.money)))),h('button.btn',{class:hasSave?'':'main',onclick:()=>hasSave?confirmBox({title:'Bắt đầu lại?',text:'Bản lưu cũ sẽ bị thay bằng nhân vật mới ngay khi bạn bấm vô hẻm.',yes:'Tạo nhân vật mới',no:'Giữ bản cũ'},fresh):fresh()},hasSave?'Chơi mới':'Dọn vô hẻm'),h('button.btn.slim',{onclick:()=>{modal.remove();codeBox(home,()=>leave(null))}},'Tôi có mã lưu'),inApp&&h('p.note','Bạn đang mở trong ứng dụng khác nên bản lưu dễ mất. Bấm nút ba chấm, chọn mở bằng Safari hoặc Chrome để chơi lâu dài.')));
    ui.append(modal);flag();modal.querySelector('button').focus()};home()}
/* chép mã ra, dán mã vô */
function codeBox(back,done){let txt='',err='';const mine=RPG.pack();const copy=async()=>{const a=modal.querySelector('#mine');let ok=false;try{await navigator.clipboard.writeText(mine);ok=true}catch(e){a.focus();a.select();try{ok=doc.execCommand('copy')}catch(x){}}toast(ok?'Đã chép mã. Dán vô ghi chú hoặc gửi cho chính mình để cất.':'Chưa chép được. Bạn giữ vô ô mã rồi chọn Sao chép.',ok?'good':'bad')};
  const inp=h('textarea',{id:'maLuu',rows:4,autocomplete:'off',spellcheck:'false',placeholder:'TB1...','data-f':'ma',oninput:e=>txt=e.target.value});
  const use=()=>{if(!RPG.unpack(txt)){err='Mã này chưa đúng. Chép lại nguyên dòng, bắt đầu bằng TB1.';sfx('bad');return render()}modal?.remove();modal=null;flag();done();toast('Đã mở bản lưu của '+S().name+'.','good')};
  panel({name:'code',onX:back,view:()=>({title:'Mã lưu',body:[mine&&h('div.field',{},h('label',{for:'mine'},'Mã của bạn'),h('p.sub','Cất mã này để chơi tiếp trên máy khác, hoặc khi trình duyệt bị xóa dữ liệu.'),h('textarea',{id:'mine',rows:3,readonly:true},mine),h('button.btn.main',{'data-f':'chep',onclick:copy},'Chép mã')),
    h('div.field',{},h('label',{for:'maLuu'},'Dán mã để chơi tiếp'),mine&&h('p.sub','Nhân vật đang chơi sẽ bị thay bằng nhân vật trong mã.'),inp,err&&h('p.err',{role:'alert'},err),h('button.btn',{'data-f':'dung',onclick:use},'Dùng mã này'))]})}).querySelector('h2').focus()}
function create(home,leave){modal?.remove();const R=DATA.presets,d=R.def||{},pickR=a=>a[Math.floor(Math.random()*a.length)];let name='',sex='',hairSet=false,cls=R.classes[0].id,L={hs:d.hs??R.hair[0].hs,hair:d.hair??R.hairColor[0].hex,skin:d.skin??R.skin[0].hex,gl:d.gl??0};
  const base=DATA.clothes.find(c=>c.start)?.look||{},show=()=>preview({...base,...L});
  const radio=(label,wrap,list,val,on,kid)=>h('div.field',{},h('label',{},label),h('div.'+wrap,{role:'radiogroup','aria-label':label,onkeydown:e=>{const k={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!k)return;e.preventDefault();const i=(list.findIndex(o=>o[0]==val())+k+list.length)%list.length;on(list[i][0]);render();ui.querySelectorAll(`[data-g="${label}"]`)[i].focus()}},list.map((o,i)=>h('button',{role:'radio','aria-checked':String(o[0]==val()),'data-g':label,'data-f':label+i,tabindex:o[0]==val()||!i&&!list.some(q=>q[0]==val())?0:-1,...(o[2]||{}),onclick:()=>{on(o[0]);sfx('tap');render()}},kid?kid(o,i):o[1]))));
  const inp=h('input',{type:'text',id:'pcName',maxlength:16,autocomplete:'off',spellcheck:'false',placeholder:'Tân binh',enterkeyhint:'done','data-f':'name',oninput:e=>name=e.target.value,onkeydown:e=>{if(e.key=='Enter')inp.blur()}});
  const upd=k=>v=>{L[k]=v;show()},go=()=>{const n=[...name.trim().replace(/\s+/g,' ')].slice(0,16).join('')||'Tân binh';leave({name:n,sex,cls,look:{...L}})};
  const sw=a=>a.map(o=>[o.hex,'',{'aria-label':o.name,title:o.name,css:{'--c':o.hex}}]);
  const box=panel({name:'create',onX:()=>{preview(null);home()},view:()=>({title:'Bạn là ai?',body:[h('div.field',{},h('label',{for:'pcName'},'Tên nhân vật'),inp),
      radio('Giới tính','chips',[['nam','Nam'],['nu','Nữ']],()=>sex,v=>{sex=v;if(!hairSet){L.hs=v=='nu'?'long':'short';show()}}),
      radio('Trước đây bạn làm gì?','cls',R.classes.map(c=>[c.id,c]),()=>cls,v=>cls=v,o=>[h('strong',o[1].name),h('span.sub',o[1].desc),h('span.tags',{},Object.entries(o[1].stats||{}).map(([k,v])=>h('span.tag',statName(k)+' '+v))),o[1].perk&&h('span.sub',o[1].perk)]),
      radio('Kiểu tóc','chips',R.hair.map(o=>[o.hs,o.name]),()=>L.hs,v=>{hairSet=true;upd('hs')(v)}),radio('Màu tóc','swatches',sw(R.hairColor),()=>L.hair,upd('hair'),()=>''),radio('Màu da','swatches',sw(R.skin),()=>L.skin,upd('skin'),()=>''),radio('Kính','chips',R.glasses.map(o=>[o.gl,o.name]),()=>L.gl,upd('gl'))],
    foot:h('div.row',{},h('button.btn',{'data-f':'rnd',onclick:()=>{hairSet=true;L={hs:pickR(R.hair).hs,hair:pickR(R.hairColor).hex,skin:pickR(R.skin).hex,gl:pickR(R.glasses).gl};sfx('pick');show();render()}},'Đổi đại'),h('button.btn.main',{'data-f':'go',onclick:go},'Vô hẻm thôi'))})});
  show();box.querySelector('h2').focus()}

/* ---------- bàn phím ---------- */
function key(e){wake();if(e.ctrlKey||e.metaKey||e.altKey)return;const t=top(),text=/INPUT|TEXTAREA/.test(e.target.tagName)&&e.target.type!='range';
  if(e.key=='Tab'&&t){const f=focusables(t);if(!f.length)return;const i=f.indexOf(doc.activeElement);if(e.shiftKey?i<=0:i==f.length-1||i<0){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}return}
  if(e.repeat){if(t&&(e.key=='Enter'||e.key=='Escape'))e.preventDefault();return}
  if(e.key=='Escape'){if(fading)return;e.preventDefault();if(veil)veil.end(false);else if(cur){if(full)full();else{sfx('close');endTalk()}}else if(modal){(modal.querySelector('.head .icon[aria-label="Quay lại"]')||modal.querySelector('.head .icon'))?.click()}else if(!el.emotes.hidden)emote0();else open('settings');return}
  if(text||fading||veil)return;const n=/^(Digit|Numpad)([1-9])$/.exec(e.code)?.[2];
  if(cur){const b=[...cur.querySelectorAll('.pick')];if(n){b[n-1]?.click();e.preventDefault()}else if(e.key=='ArrowDown'||e.key=='ArrowUp'){e.preventDefault();const f=b.filter(x=>!x.disabled),i=f.indexOf(doc.activeElement);f[(i+(e.key=='ArrowDown'?1:-1)+f.length)%f.length]?.focus()}return}
  if(modal){const r=e.target.getAttribute?.('role')=='tab'&&{ArrowRight:1,ArrowLeft:-1}[e.key];if(r){const i=TABS.findIndex(x=>x[0]==curName);open(TABS[(i+r+TABS.length)%TABS.length][0],{},true);e.preventDefault();return}
    if(HOT[e.code]&&TABS.some(x=>x[0]==curName)){HOT[e.code]==curName?close():open(HOT[e.code],{},true)}return}
  if(ui.classList.contains('titled'))return;if(HOT[e.code])open(HOT[e.code]);else if(n&&EM[n-1])emote(EM[n-1][0])}
const HOT={KeyC:'stats',KeyJ:'journal',KeyT:'wardrobe',KeyM:'map'},emote0=()=>{el.emotes.hidden=true;el.smile.setAttribute('aria-expanded','false')};

/* phần màn hình bị bảng che (px) để camera dời nhân vật vào chỗ trống */
function inset(){const r={left:0,right:0,bottom:0},b=modal&&modal.classList.contains('panel')?modal:cur;if(!b||!b.isConnected)return r;const W=innerWidth,H=innerHeight;if(b==cur||b.offsetWidth>W*.8)r.bottom=H-b.getBoundingClientRect().top;else r.right=W-b.offsetLeft;return r}

const api={
  init(o){cfg=o||{};if(ui)return;buildHud();addEventListener('keydown',key);addEventListener('pointerdown',wake,true);
    RPG.on('level',levelUp);RPG.on('title',e=>banner(e.name,['Danh hiệu mới',e.desc]));RPG.on('sfx',e=>sfx(e?.id||e));if(set.low)setTimeout(()=>cfg.getMap?.()?.setQuality?.(true))},
  start,hud,toast,dialog,talk,open,close,busy,prompt,stick,minimap,job,fade,sfx,inset,banner,levelUp,confirm:confirmBox,haggle:(id,npc)=>open('haggle',{id,npc}),onPreview:null,settings:set};
return api})();
if(typeof window!='undefined')window.UI=UI;
