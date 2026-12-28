/* RPG: luật chơi, không đụng DOM hay THREE. Tiền tính bằng nghìn đồng, giờ là số thực 0..24. */
(function(){
const node=typeof module!='undefined'&&module.exports,D=node?require('./data.js'):window.DATA;
const KEY='tanbinh-rpg',BAK=KEY+'-phong',VER=1,HOUR=30,RENT=150,RENT_DAYS=3,DEBT_CAP=600,BAG=20,LV_MAX=20;
const NPC=Object.keys(D.npcs),STATS=Object.keys(D.stats),MAIN=D.quests.filter(q=>q.main),SIDE=D.quests.filter(q=>!q.main);
const by=(a,id)=>a.find(o=>o.id===id),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const isObj=o=>!!o&&typeof o=='object'&&!Array.isArray(o),pick=a=>a[Math.floor(R.rand()*a.length)%a.length];
const R={s:null,rand:Math.random},subs={};
let pend=null,src='chuTu',rain=false,saveT=0,bumpT=0,lastE=null,lastLine={};

/* ---------- sự kiện ---------- */
R.on=(e,f)=>{(subs[e]=subs[e]||[]).push(f);return()=>{subs[e]=subs[e].filter(x=>x!==f)}};
const emit=(e,d)=>(subs[e]||[]).slice().forEach(f=>f(d)),toast=(text,kind='info')=>emit('toast',{text,kind}),sfx=id=>emit('sfx',{id});
const changed=()=>{if(R.onChange)R.onChange(R.s)};
R.vnd=n=>{n=Math.round(Number(n)||0);return(n<0?'-':'')+String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g,'.')+'k'};
const say=t=>String(t).replace(/\{ten\}/g,()=>R.s.name).replace(/\{no\}/g,()=>R.vnd(R.s.rent.debt));

/* ---------- lưu trữ ---------- */
const store=()=>{try{return globalThis.localStorage||null}catch(e){return null}};
R.save=()=>{if(!R.s)return false;try{store().setItem(KEY,JSON.stringify(R.s));return true}catch(e){return false}};
const read=()=>{try{const t=store().getItem(KEY);return t?sanitize(JSON.parse(t)):null}catch(e){return null}};
/* bản chính hỏng thì lấy bản phòng hờ (chép lúc mở game lần gần nhất) */
const spare=()=>{try{const t=store().getItem(BAK);return t?sanitize(JSON.parse(t)):null}catch(e){return null}},keepSpare=s=>{try{store().setItem(BAK,JSON.stringify(s))}catch(e){}};
R.peek=()=>read()||spare();R.hasSave=()=>!!R.peek();
R.canSave=()=>{try{const g=store(),k=KEY+'-thu';g.setItem(k,'1');const ok=g.getItem(k)=='1';g.removeItem(k);return ok}catch(e){return false}};
/* mã lưu: chép qua máy khác, hoặc cất phòng khi trình duyệt xóa dữ liệu */
R.pack=()=>R.s?'TB1.'+btoa(unescape(encodeURIComponent(JSON.stringify(R.s)))):'';
R.unpack=t=>{let s=null;try{const m=/TB1\.([A-Za-z0-9+/=\s]+)/.exec(String(t));s=m&&sanitize(JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/\s+/g,''))))))}catch(e){}if(!s)return false;R.s=s;resetMem();refresh();keepSpare(s);R.save();return true};
R.load=()=>{const s=R.peek();if(!s)return null;keepSpare(s);R.s=s;resetMem();refresh();return R.s};
R.reset=()=>{R.s=null;resetMem();try{store().removeItem(KEY);store().removeItem(BAK)}catch(e){}};
R.new=p=>{R.s=fresh(isObj(p)?p:{});resetMem();changed();return R.s};
R.onChange=()=>R.save();
function resetMem(){pend=null;saveT=0;bumpT=0;lastE=null;lastLine={};rain=false;src='chuTu'}
const clsOf=id=>by(D.presets.classes,id)||D.presets.classes[0];
const cleanName=n=>(typeof n=='string'?Array.from(n.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g,'').trim()).slice(0,16).join(''):'')||'Tân binh';
function cleanFace(f){const d=D.presets.def,o=isObj(f)?f:{},hex=(v,x)=>/^#[0-9a-f]{6}$/i.test(v)?v:x;
  return{hs:D.presets.hair.some(h=>h.hs===o.hs)?o.hs:d.hs,hair:hex(o.hair,d.hair),skin:hex(o.skin,d.skin),gl:o.gl===undefined?d.gl:o.gl?1:0}}
function fresh(p){
  const c=clsOf(p.cls),s={v:VER,name:cleanName(p.name),cls:c.id,sex:p.sex=='nam'||p.sex=='nu'?p.sex:'',face:cleanFace(p.look),day:1,hour:8.5,money:200,energy:0,level:1,xp:0,points:0,stats:{...c.stats},aff:{},
    own:['ao_cu'],eq:{ao:'ao_cu',non:null,kinh:null,toc:null},bag:{},bike:{own:[],paint:null},xe:{own:['cu'],on:'cu'},visit:{},love:{st:'',who:null,at:'',due:0,score:0,n:0,ghost:0,sad:false,day:0,swipe:0,seek:''},room:[],scrap:0,rent:{next:1+RENT_DAYS,debt:0,credit:0},title:'tanbinh',
    q:{main:0,step:0,n:0,side:{}},flags:{},job:null,pos:null,buff:0,full:0,daily:{day:1,greet:[],chat:[],com:false,sell:false},hag:{},ev:{},evJob:0,law:{pts:12,warned:[],n:0,paid:0,day:0,beg:0,clean:0},count:{jobs:0,late:0,scrap:0,earned:0,sleep:0,kick:0,run:0}};
  NPC.forEach(n=>s.aff[n]=n=='chuTu'?8:5);s.energy=maxE(s);return s}
/* dựng lại từ bản mới, chỉ nhận giá trị hợp lệ của bản lưu */
function sanitize(o){
  if(!isObj(o)||!isObj(o.stats)||!(Number(o.v)<=VER))return null;
  const s=fresh({name:o.name,cls:o.cls,look:o.face,sex:o.sex}),num=(v,a,b,d)=>typeof v=='number'&&isFinite(v)?clamp(v,a,b):d,int=(v,a,b,d)=>Math.round(num(v,a,b,d));
  const ids=(a,list)=>Array.isArray(a)?[...new Set(a.filter(i=>typeof i=='string'&&by(list,i)))]:[],sub=k=>isObj(o[k])?o[k]:{};
  s.day=int(o.day,1,99999,1);s.hour=num(o.hour,0,23.999,8.5);s.money=int(o.money,0,9999999,0);s.level=int(o.level,1,LV_MAX,1);s.points=int(o.points,0,60,0);
  STATS.forEach(k=>s.stats[k]=int(o.stats[k],1,10,s.stats[k]));NPC.forEach(n=>s.aff[n]=int(sub('aff')[n],0,100,s.aff[n]));
  s.own=['ao_cu',...ids(o.own,D.clothes).filter(i=>i!='ao_cu')];
  for(const k in s.eq){const id=sub('eq')[k],c=by(D.clothes,id);if(c&&c.slot==k&&s.own.includes(id))s.eq[k]=id}
  D.food.forEach(f=>{const n=int(sub('bag')[f.id],0,9,0);if(n)s.bag[f.id]=n});
  s.bike.own=ids(sub('bike').own,D.bike);const pt=by(D.bike,sub('bike').paint);if(pt&&pt.kind=='son'&&s.bike.own.includes(pt.id))s.bike.paint=pt.id;
  s.room=ids(o.room,D.room);s.scrap=int(o.scrap,0,BAG,0);
  const r=sub('rent');s.rent={next:int(r.next,s.day+1,s.day+RENT_DAYS,s.day+RENT_DAYS),debt:int(r.debt,0,DEBT_CAP,0),credit:int(r.credit,0,RENT,0)};
  const q=sub('q');s.q.main=int(q.main,0,MAIN.length,0);const m=MAIN[s.q.main];
  if(m){s.q.step=int(q.step,0,m.steps.length-1,0);s.q.n=int(q.n,0,99,0)}
  if(isObj(q.side))SIDE.forEach(d=>{const e=has(q.side,d.id)&&q.side[d.id];if(isObj(e))s.q.side[d.id]={step:int(e.step,0,d.steps.length-1,0),n:int(e.n,0,99,0),done:e.done===true}});
  for(const k in sub('flags'))if(FLAGS.has(k)&&o.flags[k]===true)s.flags[k]=true;
  const p=o.pos;if(isObj(p)&&isFinite(p.x)&&isFinite(p.z)&&typeof p.x=='number'&&typeof p.z=='number'){if(p.m===2)s.pos={x:clamp(p.x,-2000,2000),z:clamp(p.z,-2000,2000),m:2,cv:p.cv===true}}
  {const x=sub('xe');s.xe.own=['cu',...ids(x.own,D.xe).filter(i=>i!='cu')];if(s.xe.own.includes(x.on))s.xe.on=x.on;Object.keys(D.places).forEach(k=>{const v=sub('visit')[k];if(isObj(v))s.visit[k]={n:int(v.n,0,99999,0),day:int(v.day,0,s.day,0),today:int(v.today,0,9,0)}})}
  {const l=sub('love'),w=by(D.crush,l.who),st=['hop','hen','cho','yeu'].includes(l.st)&&w?l.st:'';if(!(st=='hen'&&!['cafe','karaoke'].includes(l.at)))Object.assign(s.love,{st,who:st?w.id:null,at:st=='hen'?l.at:''});Object.assign(s.love,{due:num(l.due,0,s.day*24+s.hour+12,0),score:int(l.score,0,4,0),n:st?int(l.n,0,3,0):0,ghost:int(l.ghost,0,9999,0),sad:!!l.sad,day:int(l.day,0,s.day,0),swipe:int(l.swipe,0,9,0),seek:['nam','nu','caHai'].includes(l.seek)?l.seek:''})}
  {const j=sub('job'),t=isObj(j.to)?j.to:{},ok=v=>typeof v=='number'&&isFinite(v);if(ok(t.x)&&ok(t.z)&&ok(j.left)&&ok(j.time)&&ok(j.pay)&&has(GOODS,j.src)){const time=int(j.time,60,600,60);s.job={to:{x:clamp(t.x,-2000,2000),z:clamp(t.z,-2000,2000)},time,left:num(j.left,-40,time,0),pay:int(j.pay,0,400,0),food:GOODS[j.src].includes(j.food)?j.food:GOODS[j.src][0],src:j.src}}}
  s.buff=num(o.buff,0,s.day*24+s.hour+6,0);s.full=num(o.full,0,100,0);
  const d=sub('daily'),npcs=a=>Array.isArray(a)?NPC.filter(n=>a.includes(n)):[];if(d.day===s.day)s.daily={day:s.day,greet:npcs(d.greet),chat:npcs(d.chat),com:!!d.com,sell:!!d.sell,...(d.kick?{kick:true}:{}),...(d.run?{run:true}:{})};
  D.clothes.forEach(c=>{const h=has(sub('hag'),c.id)&&o.hag[c.id];if(!isObj(h)||h.day!==s.day)return;const fl=num(h.floor,Math.ceil(c.price*.6),c.price,c.price);
    s.hag[c.id]={day:s.day,floor:Math.round(fl),ask:int(h.ask,Math.round(fl),c.price,c.price),mood:int(h.mood,0,100,30),rounds:int(h.rounds,0,12,0),last:int(h.last,0,c.price,0),used:Array.isArray(h.used)?['khen','bodi'].filter(u=>h.used.includes(u)):[],over:!!h.over,deal:typeof h.deal=='number'&&h.deal>0?int(h.deal,Math.round(fl),c.price,c.price):0}});
  const lw=sub('law');s.law={pts:int(lw.pts,0,12,12),warned:Array.isArray(lw.warned)?Object.keys(D.law).filter(k=>lw.warned.includes(k)):[],n:int(lw.n,0,99999,0),paid:int(lw.paid,0,9999999,0),day:int(lw.day,0,s.day,0),beg:int(lw.beg,0,s.day,0),clean:int(lw.clean,0,9999,0)};
  D.events.forEach(e=>{const v=int(sub('ev')[e.id],0,s.day,0);if(v)s.ev[e.id]=v});
  for(const k in s.count)s.count[k]=int(sub('count')[k],0,9999999,0);s.evJob=int(o.evJob,0,s.count.jobs,0);
  s.title=titleOf(s).id;const prev=R.s;R.s=s;s.xp=int(o.xp,0,Math.max(0,R.xpNeed()-1),0);s.energy=num(o.energy,0,maxE(s)+12,maxE(s));R.s=prev;return s}
const FLAGS=new Set();
(function walk(o){if(!o||typeof o!='object')return;if(typeof o.flag=='string')FLAGS.add(o.flag);for(const k in o)walk(o[k])})(D.scenes);

/* ---------- chỉ số ---------- */
const absH=s=>s.day*24+s.hour;
function statOf(s,k){let v=s.stats[k]||0;for(const sl in s.eq){const c=by(D.clothes,s.eq[sl]);if(c&&c.stat[k])v+=c.stat[k]}
  if(k=='duyen'&&s.room.includes('tv'))v++;if(k=='lanhLoi'){if(s.room.includes('banlam'))v++;if(s.buff>absH(s))v++}return v}
const maxE=s=>60+statOf(s,'theLuc')*8;
R.stat=k=>R.s?statOf(R.s,k):0;R.maxEnergy=()=>R.s?maxE(R.s):100;
R.xpNeed=()=>50+35*((R.s?R.s.level:1)-1);
R.skillRank=id=>{const k=by(D.skills,id);return k&&R.s?k.lv.filter(l=>R.s.level>=l).length:0};
const titleOf=s=>D.titles.filter(t=>s.q.main>=t.quest).pop();
R.titleName=()=>R.s?titleOf(R.s).name:'';
R.clock=()=>{const h=R.s?R.s.hour:0,m=Math.floor(h*60+1e-6);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
R.isRush=()=>{const h=R.s?R.s.hour:0;return h>=7&&h<9||h>=17&&h<19};
R.look=()=>{const s=R.s;if(!s)return{...D.presets.def,...by(D.clothes,'ao_cu').look};const o={...s.face};['ao','toc','kinh','non'].forEach(k=>{const c=by(D.clothes,s.eq[k]);if(c)Object.assign(o,c.look)});return o};
R.bikeLook=()=>{const b=R.s?R.s.bike:{own:[],paint:null},p=by(D.bike,b.paint);const x=R.xe();return{kind:x.id,paint:p&&!x.car?p.paint:x.paint,box:!x.car&&b.own.includes('thung')}};
R.xe=()=>by(D.xe,R.s?R.s.xe.on:'cu')||D.xe[0];
R.speed=(riding,wet=rain)=>{const s=R.s;if(!s)return riding?9:5;const tired=s.energy<=0,slow=R.stuffed()?.88:1;
  if(!riding)return slow*(5+statOf(s,'theLuc')*.12)*(s.cls=='thethao'?1.15:1)*(tired?.7:1);
  const b=s.bike.own,g=R.xe().car?1:Math.min(1,(b.includes('lop')?.96:.84)+R.skillRank('tayLaiMua')*.03);
  return Math.min(14,9+R.xe().top+(R.xe().car?0:1)*((b.includes('may1')?1.2:0)+(b.includes('may2')?1.8:0)))*(wet?g:1)*(tired?.85:1)};

/* ---------- cộng trừ ---------- */
const canPay=n=>R.s.money>=n;
function money(d){const s=R.s;d=Math.round(d);if(!d)return;const b=s.money;s.money=Math.max(0,b+d);if(d>0){s.count.earned+=d;sfx('coin')}emit('money',{money:s.money,d:s.money-b})}
function energy(d,over=0){const s=R.s,m=maxE(s);s.energy=clamp(s.energy+d,0,Math.max(m+over,s.energy));tellE()}
function tellE(){const e=Math.ceil(R.s.energy);if(e!==lastE){lastE=e;emit('energy',{energy:R.s.energy,max:maxE(R.s)})}}
function aff(id,d){const s=R.s;if(has(s.aff,id))s.aff[id]=clamp(s.aff[id]+d,0,100)}
function xp(n){const s=R.s;if(n<=0||s.level>=LV_MAX)return;s.xp+=Math.round(n*(s.room.includes('den')?1.08:1));
  while(s.level<LV_MAX&&s.xp>=R.xpNeed()){s.xp-=R.xpNeed();s.level++;s.points++;s.energy=Math.max(s.energy,maxE(s));tellE();
    const up=D.skills.filter(k=>k.lv.includes(s.level)).map(k=>({name:k.name,rank:R.skillRank(k.id)}));emit('level',{level:s.level,skills:up});sfx('level')}
  if(s.level>=LV_MAX)s.xp=0}
function apply(fx){if(!fx)return'';const s=R.s;let more='';
  if(fx.money)money(fx.money);if(fx.energy)energy(fx.energy);if(fx.credit)credit(fx.credit);if(fx.points)s.points+=fx.points;
  if(fx.flag)s.flags[fx.flag]=true;if(fx.unflag)delete s.flags[fx.unflag];
  for(const n in fx.aff||{})aff(n,fx.aff[n]);
  if(fx.luck&&R.rand()<fx.luck.p){money(fx.luck.money);more=fx.luck.text}
  if(fx.xp)xp(fx.xp);return more}
/* tóm tắt hệ quả để người chơi thấy lựa chọn có giá trị */
function sum(fx,cost){const o=[];let m=(fx&&fx.money||0)-(cost||0);if(m)o.push((m>0?'+':'')+R.vnd(m));for(const n in fx&&fx.aff||{})if(fx.aff[n])o.push(D.npcs[n].name+' '+(fx.aff[n]>0?'+':'')+fx.aff[n]);if(o.length)toast(o.slice(0,3).join(' · ')+(o.length>3?' …':''),m<0||o.some(t=>/ -\d/.test(t))?'info':'good')}

/* ---------- thời gian ---------- */
R.tick=(dt,e={})=>{const s=R.s;if(!s||!(dt>0))return;dt=Math.min(dt,5);rain=!!e.rain;bumpT=Math.max(0,bumpT-dt);
  s.full=Math.max(0,s.full-dt/HOUR*14);s.hour+=dt/HOUR;if(s.hour>=24){s.hour-=24;newDay()}
  if(s.love.st=='cho'&&absH(s)>=s.love.due)reply();
  if(e.moving){const k=(1-.1*R.skillRank('daiSuc'))*(s.cls=='thethao'?.85:1)*(s.room.includes('cay')?.92:1);energy(-dt*(e.riding?.022:.055)*k)}
  else if(s.energy<maxE(s)*.25)energy(dt*.15); // đứng thở, không bao giờ kẹt ở 0
  if(s.job){s.job.left-=dt;if(s.job.left<-40)R.failJob()}
  saveT+=dt;if(saveT>3){saveT=0;changed()}};
function credit(n){const r=R.s.rent;const d=Math.min(r.debt,n);r.debt-=d;r.credit=Math.min(RENT,r.credit+n-d)}
const rentCost=()=>R.s.flags.ketGiuHem?100:RENT;
function newDay(){const s=R.s,r=s.rent;s.day++;if(s.law.pts>0)s.law.pts=Math.min(12,s.law.pts+1);s.daily={day:s.day,greet:[],chat:[],com:false,sell:false};s.hag={};
  if(r.debt>0)aff('baHai',-2);
  if(s.day>=r.next){r.next=s.day+RENT_DAYS;const c=rentCost(),u=Math.min(c,r.credit);r.credit-=u;const was=r.debt;r.debt=Math.min(DEBT_CAP,r.debt+c-u);
    emit('rent',{debt:r.debt,due:c-u});
    if(!r.debt)toast('Tới kỳ tiền phòng, tiền đóng trước vừa đủ.','good');
    else if(was<300&&r.debt>=300)toast('Nợ '+R.vnd(r.debt)+'. Bà Hai cúp quạt, ngủ hồi ít sức hơn.','bad');
    else if(was<450&&r.debt>=450)toast('Nợ '+R.vnd(r.debt)+'. Từ giờ bà Hai xin chú Tư giữ lại một phần tiền công.','bad');
    else toast('Tới kỳ tiền phòng. Còn thiếu bà Hai '+R.vnd(r.debt)+'.','bad')}
  changed()}
R.sleep=()=>{const s=R.s;if(!s)return{ok:false,text:''};const nap=s.hour>=5&&s.hour<17,m=maxE(s),low=s.rent.debt>=300;let text,event=null;
  if(nap){s.hour+=3;s.full=Math.max(0,s.full-42);energy(m*.45*(s.room.includes('quat')&&!low?1.5:1));text='Bạn chợp mắt ba tiếng.'}
  else{const late=s.hour>=17;s.hour=6.5;s.full=0;if(late)newDay();const bonus=s.room.includes('nem')?12:0;
    if(low)energy(Math.max(0,m*.7-s.energy));else{energy(m,bonus)}
    text=low?'Quạt bị cúp, nóng quá ngủ chập chờn.':'Sáng rồi. Mùi sườn nướng bay vô tận phòng.'}
  s.count.sleep++;sfx('sleep');progress('sleep');if(!nap)event=rollEvent('sleep');changed();return{ok:true,nap,text,energy:s.energy,event}};

/* ---------- mua sắm ---------- */
const LIST={clothes:D.clothes,food:D.food,bike:D.bike,xe:D.xe,room:D.room};
R.foods=n=>D.food.filter(f=>!n||f.at.includes(n));
R.discount=(kind,it)=>{if(typeof it=='string')it=by(LIST[kind]||[],it);if(!it)return 0;const s=R.s;let k=1;if(!s)return it.price;
  if(kind=='food')k-=(s.q.main>=5?.2:s.q.main>=4?.1:0);
  if(kind=='clothes')k-=(s.room.includes('tu')?.05:0)+(s.aff.coDieu>=60?.05:0);
  if(kind=='bike'||kind=='xe')k-=(s.flags.giamXe?.1:0)+(s.aff.anhTai>=60?.05:0);
  return Math.max(1,Math.round(it.price*k))};
R.buy=(kind,id,price)=>{const s=R.s,it=s&&LIST[kind]&&by(LIST[kind],id),no=text=>{toast(text,'bad');return{ok:false,text,price:0}};
  if(!it||it.start)return no('Món này không có bán.');
  const owned=kind=='clothes'?s.own.includes(id):kind=='bike'?s.bike.own.includes(id):kind=='xe'?s.xe.own.includes(id):kind=='room'?s.room.includes(id):(s.bag[id]||0)>=9;
  if(owned)return no(kind=='food'?'Bịch đồ ăn đầy rồi.':'Bạn có món này rồi.');
  if(it.need&&s.level<it.need)return no('Cần cấp '+it.need+' mới mua được.');
  if(it.req&&!s.bike.own.includes(it.req))return no('Phải làm "'+by(D.bike,it.req).name+'" trước.');
  let p=R.discount(kind,it);const h=s.hag[id];
  if(kind=='clothes'&&price!==undefined&&h&&h.deal&&h.day==s.day&&h.deal===price)p=Math.min(p,h.deal);
  if(!canPay(p))return no('Còn thiếu '+R.vnd(p-s.money)+' nữa.');
  money(-p);
  if(kind=='clothes'){s.own.push(id);s.eq[it.slot]=id;aff('coDieu',2);delete s.hag[id];clampE()}
  if(kind=='food')s.bag[id]=(s.bag[id]||0)+1;
  if(kind=='bike'){s.bike.own.push(id);if(it.kind=='son')s.bike.paint=id;aff('anhTai',2)}
  if(kind=='xe'){s.xe.own.push(id);s.xe.on=id;aff('anhTai',4)}
  if(kind=='room')s.room.push(id);
  sfx('buy');const text='Đã mua '+it.name+' với giá '+R.vnd(p)+'.';toast(text,'good');refresh();changed();return{ok:true,text,price:p}};
const clampE=()=>{R.s.energy=Math.min(R.s.energy,maxE(R.s)+12);tellE()};
R.equip=id=>{const s=R.s,c=by(D.clothes,id),b=by(D.bike,id);if(!s)return{ok:false,on:false,text:''};
  if(b&&b.kind=='son'&&s.bike.own.includes(id)){s.bike.paint=s.bike.paint==id?null:id;changed();return{ok:true,on:!!s.bike.paint,text:s.bike.paint?'Đã đổi màu xe.':'Trả xe về màu cũ.'}}
  if(s.xe.own.includes(id)){s.xe.on=id;changed();return{ok:true,on:true,text:'Từ giờ chạy '+by(D.xe,id).name+'.'}}
  if(!c||!s.own.includes(id))return{ok:false,on:false,text:'Bạn chưa có món này.'};
  const off=s.eq[c.slot]==id&&c.slot!='ao';s.eq[c.slot]=off?null:id;clampE();changed();return{ok:true,on:!off,text:(off?'Đã cởi ':'Đã mặc ')+c.name+'.'}};
/* độ no 0..100: hai dĩa cơm liền là căng bụng, khoảng 3 tiếng mới ăn tiếp một dĩa được, nước thì vẫn uống được */
R.stuffed=()=>!!R.s&&R.s.full>=90;
R.belly=()=>{const f=R.s?R.s.full:0;return f>=90?'No căng bụng':f>=50?'No vừa':f>=20?'Lưng lửng':'Đang đói'};
R.eat=id=>{const s=R.s,f=by(D.food,id);if(!s||!f)return{ok:false,text:'Không có món này.',energy:0};
  if(!f.drink&&s.full+f.fill>112){const text=R.stuffed()?'No căng bụng rồi, nuốt hết nổi. Nghỉ chừng '+Math.ceil((s.full+f.fill-112)/14)+' tiếng nữa ăn tiếp.':'Bụng còn no, ăn '+f.name.toLowerCase()+' không hết đâu. Chờ chừng '+Math.ceil((s.full+f.fill-112)/14)+' tiếng nữa.';toast(text,'info');return{ok:false,text,energy:s.energy}}
  if(s.energy>=maxE(s)&&!f.buff){const text='No rồi, để dành lát ăn.';toast(text);return{ok:false,text,energy:s.energy}}
  if(s.bag[id]>0){if(!--s.bag[id])delete s.bag[id]}
  else{const p=R.discount('food',f);if(!canPay(p)){const text='Còn thiếu '+R.vnd(p-s.money)+' nữa.';toast(text,'bad');return{ok:false,text,energy:s.energy}}money(-p)}
  s.full=Math.min(100,s.full+f.fill);energy(f.energy);if(f.buff)s.buff=absH(s)+f.buff;sfx('eat');const text=f.name+': +'+f.energy+' năng lượng.'+(!f.drink&&R.stuffed()?' No căng bụng, đi hơi ì.':'');toast(text,'good');changed();return{ok:true,text,energy:s.energy}};
R.spend=k=>{const s=R.s;if(!s||!STATS.includes(k))return{ok:false,text:''};if(s.points<1)return{ok:false,text:'Chưa có điểm chỉ số.'};if(s.stats[k]>=10)return{ok:false,text:D.stats[k].name+' đã tối đa.'};
  s.points--;s.stats[k]++;if(k=='theLuc')energy(8);changed();return{ok:true,text:D.stats[k].name+' tăng lên '+s.stats[k]+'.'}};

/* ---------- trả giá: người bán bực thì mức chịu bán cao lên ---------- */
R.haggle=id=>{const s=R.s,it=by(D.clothes,id);if(!s||!it||it.start||s.own.includes(id))return null;
  const P=R.discount('clothes',it),duyen=statOf(s,'duyen'),buon=s.cls=='danbuon',X=D.haggle;let h=s.hag[id],first=!h;
  if(!h)h=s.hag[id]={day:s.day,floor:Math.round(P*clamp(.8-duyen*.012+(R.rand()-.5)*.06,.62,.85)),ask:P,mood:Math.round(clamp(42+duyen*3+s.aff.coDieu/8+(buon?10:0),0,88)),rounds:5+(buon?1:0)+R.skillRank('chemGio'),last:0,used:[],over:false,deal:0};
  const line=(k,n)=>pick(X[k]).replace(/\{gia\}/g,()=>R.vnd(n)),lim=()=>h.floor+(h.ask-h.floor)*(h.mood>=65?0:h.mood>=35?.18:.4);
  const ses={id,item:it,list:P,text:'',tactics:[]};
  const out=(ok,text,x={})=>{ses.ask=h.ask;ses.mood=h.mood;ses.rounds=h.rounds;ses.over=h.over;ses.text=text;
    const good=h.mood>=50;ses.tactics=[{id:'khen',label:'Khen một câu',hint:'Cơ hội '+khen()+'%, nghe lọt tai thì cô vui hơn',used:h.used.includes('khen')},{id:'bodi',label:'Giả bộ bỏ đi',hint:good?'Cô đang vui, chắc sẽ kêu lại':'Liều: 35% được kêu lại',used:h.used.includes('bodi')}];
    return{ok,price:ok||x.final?h.deal:h.ask,text,mood:h.mood,ask:h.ask,rounds:h.rounds,over:h.over,...x}};
  const khen=()=>Math.round(clamp(40+duyen*7,20,92));
  const deal=n=>{h.deal=n;h.ask=n;h.over=true;const t=line(h.mood>=65?'happyOk':'ok',n);changed();return out(true,t)};
  const mad=()=>{h.over=true;h.deal=0;h.ask=P;changed();return out(false,line('mad',P))};
  const closed=()=>h.deal?out(true,line('dealt',h.deal)):out(false,line('closed',P));
  const last=()=>{h.over=true;h.deal=h.ask;changed();return out(false,line('final',h.ask),{final:true})};
  ses.take=()=>h.over?closed():deal(h.ask);
  ses.offer=n=>{if(h.over)return closed();n=Math.round(Number(n));if(!isFinite(n)||n<=0)return out(false,line('bad',h.ask));
    if(n>=h.ask)return deal(h.ask);
    if(n>=lim())return deal(n);
    h.rounds--;const gap=(lim()-n)/P,rep=n<=h.last;let k;h.last=Math.max(h.last,n);
    if(rep){k='same';h.mood-=15}
    else if(gap<.08){k='close';h.mood+=2;h.ask=Math.round(h.ask-(h.ask-lim())*.5)}
    else if(gap<.24){k='mid';h.mood-=7;h.ask=Math.round(h.ask-(h.ask-lim())*.28)}
    else{k='low';h.mood-=26}
    h.mood=clamp(h.mood,0,100);if(!h.mood)return mad();if(h.rounds<=0)return last();changed();return out(false,line(k,h.ask))};
  ses.use=t=>{if(h.over)return closed();if(!['khen','bodi'].includes(t)||h.used.includes(t))return out(false,'Chiêu này xài rồi cưng ơi.');h.used.push(t);
    if(t=='khen'){const ok=R.rand()*100<khen();h.mood=clamp(h.mood+(ok?16:-8),1,100);changed();return out(false,ok?'Cưng khéo miệng ghê! Nói tiếp đi chị nghe.':'Khen vậy chị nghe sáng giờ sáu người rồi.')}
    if(h.mood>=50||R.rand()<.35){h.ask=Math.round(h.ask-(h.ask-h.floor)*.5);changed();return out(false,'Ê ê quay lại! '+R.vnd(h.ask)+', chưa thấy ai đi lẹ vậy.')}
    return mad()};
  if(first){changed();out(false,line('open',P))}else if(h.over)closed();else out(false,line('mid',h.ask));
  return ses};

/* ---------- giao hàng, ve chai ---------- */
const GOODS={chuTu:['Cơm tấm sườn','Cơm tấm bì chả','Hai phần canh chua','Cơm gà xối mỡ','Năm phần cơm văn phòng'],anhPhat:['Hồ sơ gấp','Thùng phụ tùng','Bó hoa sinh nhật','Chìa khóa bỏ quên','Bánh kem, đừng nghiêng']};
R.startJob=(doors,x,z,o={})=>{const s=R.s;if(!s||s.job||!Array.isArray(doors))return null;const from=has(GOODS,o.src)?o.src:src,ds=doors.filter(d=>d&&isFinite(d.x)&&isFinite(d.z)).map(d=>({x:d.x,z:d.z,d:Math.hypot(d.x-x,d.z-z)}));
  let c=ds.filter(d=>d.d>=35&&d.d<=130);if(!c.length)c=ds.filter(d=>d.d>8);if(!c.length)c=ds;if(!c.length)return null;
  let t=pick(c),dist=0;for(let i=0;i<8;i++){const q=i?pick(c):t,l=Math.max(q.d,+(o.dist&&o.dist(q.x,q.z))||0);if(!i||l<dist){t=q;dist=l}if(dist<=240)break}/* né chỗ phải chạy vòng quá xa */
  const gap=from=='anhPhat';let pay=11+dist*.17,k=1+titleOf(s).pay;
  if(s.cls=='taixe')k+=.1;if(s.bike.own.includes('thung'))k+=.1;if(o.rain)k+=.25+R.skillRank('tayLaiMua')*.08;if(o.rush)k+=.15;if(gap)k+=.3;if(s.flags.ketDoiXe)k+=.1;if(s.aff[from]>=50)k+=.05;
  const time=Math.max(60,Math.round((dist/4+50)*(1+statOf(s,'lanhLoi')*.025+R.skillRank('duongTat')*.1)*(gap?.85:1)*(o.rain?1.15:1)));
  s.job={to:{x:t.x,z:t.z},time,left:time,pay:Math.round(pay*k),food:pick(GOODS[from]),src:from};changed();return s.job};
R.finishJob=()=>{const s=R.s,j=s&&s.job;if(!j)return null;const late=j.left<0,tired=s.energy<=0;s.job=null;let pay=j.pay*(late?.5:1)*(tired?.75:1),tip=0;
  if(!late&&j.left/j.time>.35)tip=Math.round(j.pay*(.08+.06*R.skillRank('khachQuen'))+R.rand()*3);
  pay=Math.max(5,Math.round(pay))+tip;let keep=0;if(s.rent.debt>=450)keep=Math.min(s.rent.debt,Math.round(pay*.25));
  s.rent.debt-=keep;energy(-5*(1-.1*R.skillRank('daiSuc')));money(pay-keep);s.count.jobs++;if(late)s.count.late++;else aff(j.src,1);
  const text=(late?'Trễ rồi, khách trả '+R.vnd(pay):'Giao xong, nhận '+R.vnd(pay))+(tip?' (boa '+R.vnd(tip)+')':'')+(keep?', bà Hai giữ '+R.vnd(keep)+' trừ nợ':'')+'.';
  toast(text,late?'bad':'money');xp(late?6:12);s.law.clean++;progress('deliver');progress('clean');const event=rollEvent('job');changed();return{ok:true,pay:pay-keep,tip,late,text,event}};
R.failJob=()=>{const s=R.s;if(!s||!s.job)return null;aff(s.job.src,-2);s.job=null;const text='Đơn bị hủy. Khách đặt chỗ khác rồi.';toast(text,'bad');sfx('bad');changed();return{ok:false,text}};
R.bump=()=>{const s=R.s;if(!s||bumpT>0)return null;bumpT=2;const c=by(D.clothes,s.eq.non),d=c&&c.safe?4:8;energy(-d);if(s.job)s.job.left-=4;
  const text='Va quẹt! Mất '+d+' năng lượng'+(s.job?', trễ thêm 4 giây':'')+'.';toast(text,'bad');sfx('bad');changed();return{energy:-d,text}};
R.pickScrap=()=>{const s=R.s;if(!s)return{ok:false,n:0,text:''};if(s.scrap>=BAG){const text='Bịch đầy rồi, đem bán cho chú Bảy ở chợ đi.';toast(text,'bad');return{ok:false,n:s.scrap,text}}
  s.scrap++;s.count.scrap++;energy(-.6);sfx('pick');const text='Lượm được '+pick(['vỏ lon','xấp giấy báo','chai nhựa','thùng giấy','miếng nhôm'])+' ('+s.scrap+'/'+BAG+').',n=s.scrap;toast(text);progress('scrap');xp(1);changed();return{ok:true,n,text}};
const scrapPrice=n=>Math.max(1,Math.round(n*2*(1+.2*R.skillRank('matTinh')+(R.s.flags.moiBay?.2:0))));

/* ---------- luật giao thông ---------- */
const police='anhLam';const COP='Cảnh sát giao thông';
R.hasHelmet=()=>!!R.s&&D.clothes.some(c=>c.helmet&&R.s.own.includes(c.id));
/* đang chạy xe thì đội mũ đã mua */
R.rideLook=()=>{const l=R.look(),w=R.s&&by(D.clothes,R.s.eq.non);if(w&&w.helmet||!R.hasHelmet())return l;const c=D.clothes.filter(c=>c.helmet&&R.s.own.includes(c.id)).pop();return{...l,...c.look}};
R.canRide=()=>!R.s||R.s.law.pts>0;
const settle=(money0,pts)=>{const s=R.s,l=s.law;l.n++;l.clean=0;active().forEach(a=>{if(a.q.steps[a.st.step].type=='clean')a.st.n=0});if(money0){l.paid+=Math.min(money0,s.money);money(-money0)}l.pts=Math.max(0,l.pts-pts);pend=null;
  if(!l.pts)toast('Bằng lái hết điểm. Đi bộ tới chốt công viên gặp anh Lâm học lại luật.','bad');changed()};
/* bị bắt lỗi: trả về hội thoại, null nếu không có lỗi này */
R.caught=type=>{const s=R.s,w=has(D.law,type)&&D.law[type];if(!s||!w||pend)return null;const l=s.law;sfx('whistle');
  if(!l.warned.includes(type)){l.warned.push(type);changed();return mk(null,'Tuýt! '+w.warn,[bye('Dạ, em nhớ rồi')],COP)}
  const again=l.day==s.day,fine=Math.round(w.fine*(again?1.5:1)),pts=w.pts;l.day=s.day;pend={fine,pts};const ptx=pts?', trừ '+pts+' điểm bằng lái':'';
  const end=t=>mk(null,t+(pts?' Bằng lái còn '+s.law.pts+'/12 điểm.':''),[bye('Dạ, em xin lỗi')],COP);
  return mk(null,(type=='bang'?'Tuýt! ':'Tuýt! Dừng xe. ')+w.say+' Lỗi: '+w.name.toLowerCase()+', phạt '+R.vnd(fine)+ptx+'.'+(again?' Hôm nay em vi phạm rồi nên phạt nặng hơn.':''),[
    {label:'Em nộp phạt '+R.vnd(fine),hint:canPay(fine)?undefined:'Không đủ tiền',disabled:!canPay(fine),kind:'job',do:()=>{settle(fine,pts);return end('Biên bản đây, em ký tên. Chạy cẩn thận nghen.')}},
    {label:'Anh ơi, em xin lỗi, em sẽ sửa',hint:l.beg==s.day?'Hôm nay xin một lần rồi':'Duyên '+statOf(s,'duyen')+', cơ hội '+chance({stat:'duyen',need:7})+'%. Hụt thì vẫn phạt',disabled:l.beg==s.day,kind:'quest',do:()=>{l.beg=s.day;
      if(R.rand()*100<chance({stat:'duyen',need:7})){settle(0,Math.min(1,pts));return end('Thái độ vậy là được. Lần này anh chỉ nhắc, nhớ giùm anh.')}
      const p=Math.min(fine,s.money);settle(p,pts);if(p<fine)energy(-15);return end(p<fine?'Xin lỗi thì tốt, mà luật là luật. Thiếu tiền thì đứng phụ anh dọn rào chắn.':'Xin lỗi thì tốt, mà luật là luật. Anh vẫn lập biên bản.')}},
    {label:'Em đứng phụ điều tiết giao thông trừ phạt',hint:'Tốn 20 năng lượng'+(s.job?', trễ đơn 15 giây':'')+(pts?', vẫn trừ điểm':''),kind:'job',do:()=>{energy(-20);if(s.job)s.job.left-=15;settle(0,pts);aff(police,3);return end('Đứng một buổi mới biết đứng đường cực cỡ nào ha. Cảm ơn em.')}}],COP)};
/* đóng hội thoại giữa chừng thì vẫn bị phạt */
R.settleFine=()=>{if(!pend||!R.s)return;const f=Math.min(pend.fine,R.s.money),short=f<pend.fine;settle(f,pend.pts);if(short)energy(-15);toast('Đã lập biên bản phạt '+R.vnd(f)+'.','bad')};
function quiz(){const qs=D.quiz.slice();for(let i=qs.length-1;i>0;i--){const j=Math.floor(R.rand()*(i+1))%(i+1);[qs[i],qs[j]]=[qs[j],qs[i]]}let ok=0;
  const ask=(i,pre='')=>{const[q,a,why]=qs[i],o=a.map((t,k)=>[t,!k]);for(let k=2;k>0;k--){const j=Math.floor(R.rand()*(k+1))%(k+1);[o[k],o[j]]=[o[j],o[k]]}
    return mk(police,pre+'Câu '+(i+1)+'/3: '+q,o.map(([t,good])=>({label:t,kind:'quest',do:()=>{if(good)ok++;const m=(good?'Đúng. ':'Sai rồi. ')+why+' ';return i<2?ask(i+1,m):done(m)}})))};
  const done=m=>{const s=R.s,pass=ok>=2;if(pass){const was=s.law.pts;s.law.pts=Math.min(12,Math.max(8,was+3));xp(8);progress('quiz')}changed();
    return mk(police,m+(pass?'Đúng '+ok+'/3 câu, đạt. Bằng lái của em giờ '+s.law.pts+'/12 điểm.':'Mới đúng '+ok+'/3 câu. Coi lại rồi thi tiếp nghen.'),pass?[bye('Dạ cảm ơn anh')]:[{label:'Cho em thi lại',kind:'quest',do:()=>quiz()},bye('Để em học thêm')])};
  return ask(0)}
/* ---------- chơi ở công viên ---------- */
R.finishKick=n=>{const s=R.s;if(!s)return;energy(-4);const first=!s.daily.kick,cash=first&&n>=5?Math.min(40,n*2):0;if(cash){s.daily.kick=true;money(cash)}xp(Math.min(24,n));if(n>=4)aff('chiVy',1);s.count.kick=Math.max(s.count.kick||0,n);if(n>=8)progress('kick');
  const text=n?'Đá được '+n+' cái'+(cash?', chị Vy thưởng '+R.vnd(cash):'')+'. Kỷ lục: '+s.count.kick+'.':'Trượt trái đầu rồi, làm lại nghen.';toast(text,n>=5?'good':'info');changed();return{ok:n>=8,text}};
R.lapLen=74;R.runTime=()=>Math.round(R.lapLen/R.speed(false,false)*1.45);
R.finishRun=ok=>{const s=R.s;if(!s)return;energy(-6);if(ok){const first=!s.daily.run;s.daily.run=true;s.count.run=(s.count.run||0)+1;xp(first?20:8);aff('cuSau',2);progress('run');let t='Kịp giờ! Cụ Sáu vỗ tay.';if(first&&s.count.run%4==0&&s.stats.theLuc<10){s.stats.theLuc++;t+=' Chạy đều nên Thể lực +1.'}toast(t,'good')}else toast('Hết giờ rồi. Cụ Sáu nói: nghỉ mệt đi rồi chạy lại.','info');changed();return{ok}};

/* ---------- nhiệm vụ ---------- */
function active(){const s=R.s,o=[];if(!s)return o;const m=MAIN[s.q.main];if(m)o.push({q:m,st:s.q});SIDE.forEach(q=>{const e=s.q.side[q.id];if(e&&!e.done)o.push({q,st:e})});return o}
/* ở trong công viên thì ưu tiên hiện việc của công viên */
function lead(){const s=R.s,a=active(),cv=s&&s.pos&&s.pos.cv&&a.find(o=>!o.q.main&&D.npcs[o.q.npc].area=='cv');return cv||a[0]}
function count(a){const s=R.s,t=a.q.steps[a.st.step];return t.type=='buy'?s.own.length-1:t.type=='upgrade'?s.bike.own.length:t.type=='decor'?s.room.length:a.st.n}
function advance(a){const s=R.s,q=a.q,t=q.steps[a.st.step];a.st.n=0;if(t.type=='scrap')s.scrap=Math.max(0,s.scrap-t.n);
  if(a.st.step+1<q.steps.length){a.st.step++;emit('quest',{id:q.id,title:q.title,text:q.steps[a.st.step].text,state:'step'});return}
  const w=q.reward||{};if(q.main){s.q.main++;s.q.step=0;s.q.n=0}else a.st.done=true;
  emit('quest',{id:q.id,title:q.title,text:'Hoàn thành: '+q.title,state:'done'});sfx('quest');if(w.money)money(w.money);
  toast('Xong "'+q.title+'"'+(w.money?', thưởng '+R.vnd(w.money):'')+'.','good');if(w.xp)xp(w.xp);
  if(q.main){const n=titleOf(s);if(n.id!=s.title){s.title=n.id;emit('title',{id:n.id,name:n.name,desc:n.desc})}
    const m=MAIN[s.q.main];if(m)emit('quest',{id:m.id,title:m.title,text:m.steps[0].text,state:'new'})}}
/* bước nào đủ điều kiện sẵn thì tự qua */
function refresh(){for(let g=0;g<40;g++){const a=active().find(a=>{const t=a.q.steps[a.st.step];return t.type!='talk'&&count(a)>=t.n});if(!a)return;advance(a)}}
function progress(type){active().forEach(a=>{if(a.q.steps[a.st.step].type==type)a.st.n++});refresh()}
const prog=a=>{const t=a.q.steps[a.st.step];return t.type=='talk'||t.n<2?'':Math.min(t.n,count(a))+'/'+t.n};
R.questLine=()=>{const a=lead();return a?{title:a.q.title,text:a.q.steps[a.st.step].text,progress:prog(a)}:{title:'Thổ địa Tân Bình',text:'Rảnh thì chạy đơn, ghé thăm bà con.',progress:''}};
R.target=()=>{const s=R.s;if(!s)return null;if(s.job)return{place:'delivery'};const a=lead();if(!a)return null;const t=a.q.steps[a.st.step];
  return t.npc?{npc:t.npc}:t.type=='deliver'?{npc:'chuTu'}:t.type=='scrap'?{place:'scrap'}:t.type=='buy'?{npc:'coDieu'}:t.type=='upgrade'?{npc:'anhTai'}:{place:'room'}};
R.quests=()=>{const s=R.s;if(!s)return[];const row=(q,st,done)=>({id:q.id,main:q.main,title:q.title,text:q.text,state:done?'done':'active',steps:q.steps.map((t,i)=>({text:t.text,done:done||i<st.step,current:!done&&i==st.step,progress:!done&&i==st.step?prog({q,st}):''}))});
  return[...MAIN.slice(0,s.q.main+1).map((q,i)=>row(q,s.q,i<s.q.main)).reverse().sort((a,b)=>(a.state=='done')-(b.state=='done')),...SIDE.filter(q=>s.q.side[q.id]).map(q=>row(q,s.q.side[q.id],s.q.side[q.id].done))]};
function rollEvent(on){const s=R.s,n=s.count.jobs;if(n-s.evJob<3||R.rand()>.3)return null;const c=D.events.filter(e=>e.on==on&&n>=e.min&&(!e.rain||rain)&&!(s.ev[e.id]>s.day-5));if(!c.length)return null;const e=pick(c);s.ev[e.id]=s.day;s.evJob=n;return scene(e.id,null)}

/* ---------- hội thoại ---------- */
const mk=(npc,text,choices,name)=>({name:name||(npc?D.npcs[npc].name:''),npc:npc||null,text:say(text),choices});
const bye=(label='Dạ, con đi đây')=>({label,kind:'bye',do:()=>null});
/* ---------- đi học, đi làm, đi chơi, gọi xe ---------- */
// tua giờ trong game; qua nửa đêm thì sang ngày mới như bình thường
function skip(h){const s=R.s;s.full=Math.max(0,s.full-h*14);s.hour+=h;while(s.hour>=24){s.hour-=24;newDay()}}
const openNow=p=>{const h=R.s.hour;return h>=p.open[0]&&h<p.open[1]||h+24<p.open[1]};
const hh=h=>(h%24)+' giờ';
R.place=id=>{const s=R.s,p=has(D.places,id)&&D.places[id];if(!s||!p)return null;const node=(t,c)=>mk(null,t,c,p.name),out=bye('Thôi, bữa khác');
  if(s.job)return node('Đang cầm đơn của khách mà. Giao xong rồi hãy ghé.',[bye('Ừ, đi giao đã')]);
  if(!openNow(p))return node('Cửa đóng rồi. Mở từ '+hh(p.open[0])+' tới '+hh(p.open[1])+'.',[bye('Bữa khác vậy')]);
  if(s.love.st=='hen'&&s.love.at==id)return date(p);
  const v=s.visit[id]??={n:0,day:0,today:0};if(v.day!=s.day){v.day=s.day;v.today=0}
  const go=(o)=>()=>{if(!canPay(o.cost||0)||s.energy<(o.tire||0))return node('Giờ chưa được rồi.',[out]);if(o.cost)money(-o.cost);energy((o.up||0)-(o.tire||0));v.n++;v.today++;skip(o.h);const t=o.done();sfx(o.cost?'buy':'money');changed();const n=node(t,[bye('Về thôi')]);n.fade={text:R.clock(),sub:o.sub};return n};
  const ch=(label,hint,o)=>({label,hint:!canPay(o.cost||0)?'Thiếu '+R.vnd(o.cost-s.money):s.energy<(o.tire||0)?'Mệt quá, cần '+o.tire+' năng lượng':hint,disabled:!canPay(o.cost||0)||s.energy<(o.tire||0),kind:o.kind||'quest',do:go(o)});
  if(id=='truong'){if(v.today>=2)return node('Hôm nay học hai ca rồi. Chữ nó tràn ra ngoài bây giờ.',[bye('Mai học tiếp')]);
    return node('Cô giáo người Quảng dạy giọng Mỹ. Vô lớp nghen? Học đủ 3 buổi là Lanh lợi +1.',[ch('Vô lớp','2 tiếng, 40k, 12 năng lượng',{cost:40,tire:12,h:2,sub:'Học bài...',done(){xp(14);let t=pick(['Hôm nay học "Where are you from". Cả lớp đồng thanh: Tân Bình!','Bạn đọc chữ "schedule" bốn kiểu, cô nói kiểu nào cũng dũng cảm.','Bài nghe nói về thời tiết London. Ngoài trời Sài Gòn 36 độ.']);if(v.n%3==0&&s.stats.lanhLoi<10){s.stats.lanhLoi++;t+=' Đủ 3 buổi, Lanh lợi +1!'}return t}}),out])}
  if(id=='congty'){if(v.today)return node('Hôm nay làm rồi. Sếp nói về đi, đừng làm mấy bạn khác áp lực.',[bye('Mai gặp lại')]);
    const pay=120+statOf(s,'lanhLoi')*8+statOf(s,'duyen')*4;return node('Công ty cần người làm nửa ngày: nhập liệu, họp, rồi họp về cuộc họp.',[ch('Vô làm','4 tiếng, 25 năng lượng, lương '+R.vnd(pay),{tire:25,h:4,kind:'job',sub:'Làm việc...',done(){money(pay);s.count.earned+=pay;xp(18);return pick(['Bạn nhập 400 dòng, trúng 399. Dòng còn lại là tên sếp.','Máy in kẹt giấy, bạn vỗ một cái nó chạy. Cả phòng gọi bạn là kỹ sư.','Họp hai tiếng, chốt được giờ họp tiếp theo.'])+' Nhận '+R.vnd(pay)+'.'}}),out])}
  const kara=id=='karaoke',cost=kara?70:45,pals=NPC.filter(n=>n!=police&&(kara||n!='beNa')).sort((a,b)=>s.aff[b]-s.aff[a]).slice(0,6),two=[];for(let i=0;i<2&&pals.length;i++)two.push(pals.splice(Math.floor(R.rand()*pals.length)%pals.length,1)[0]);
  const party=n=>kara?ch(n?'Rủ '+D.npcs[n].name+' đi hát':'Hát một mình',(n?'2 tiếng, ':'1 tiếng, ')+R.vnd(n?cost+30:cost)+', 8 năng lượng',{cost:n?cost+30:cost,tire:8,h:n?2:1,sub:'Hát cho đã...',done(){xp(n?14:8);if(n)aff(n,6);const w=n&&D.npcs[n].name;return n?pick([w+' giành micro từ bài đầu tới bài cuối. Máy chấm 98 điểm, tai bạn chấm khác.',w+' chọn bài buồn, hát xong cười hả hê.','Hai người song ca lệch nhau nửa nhịp mà không ai chịu nhường.']):'Bạn hát mười bài liền, chỉ có con thằn lằn vỗ tay.'}})
    :ch(n?'Mời '+D.npcs[n].name+' uống nước':'Ngồi một mình',(n?'1 tiếng rưỡi, ':'1 tiếng, ')+R.vnd(n?cost*2:cost)+', +18 năng lượng',{cost:n?cost*2:cost,up:18,h:n?1.5:1,sub:'Ngồi máy lạnh...',done(){xp(n?10:6);if(n)aff(n,5);s.buff=absH(s)+3;const w=n&&D.npcs[n].name;return(n?pick([w+' chụp ly nước mười hai tấm rồi mới uống.',w+' khen ngon, xong hỏi: sao mắc bằng dĩa cơm vậy?']):pick(['Bạn ngồi góc cửa sổ, ngắm xe kẹt mà thấy bình yên lạ.','Bàn bên đang họp nhóm, bạn nghe ké được nguyên cái kế hoạch.']))+' Tỉnh táo 3 tiếng, Lanh lợi +1.'}});
  return node(kara?'Phòng còn trống, máy lạnh mát rượi. Đi với ai đây?':'Quán đông mà thơm mùi trà. Ngồi với ai đây?',[...two.map(party),party(null),out])};
const RPG_clock=()=>R.clock();
/* hẹn hò: quẹt, hợp, hẹn, đi, rồi chờ tin nhắn. Buổi đầu với ai cũng bị ghost; sau đó còn tùy duyên */
let lastC='';const APP='Quẹt Quẹt',who=()=>by(D.crush,R.s.love.who);
R.dating=()=>{const s=R.s,l=s.love,w=who(),n=(t,c)=>mk(null,t,c,APP),out=bye('Cất điện thoại');if(!s)return null;if(l.day!=s.day){l.day=s.day;l.swipe=0}
  const at=id=>({label:'Hẹn ở '+D.places[id].name,hint:'Mở từ '+hh(D.places[id].open[0])+' tới '+hh(D.places[id].open[1])+', nhớ đem chừng 100k',kind:'quest',do:()=>{l.st='hen';l.at=id;changed();return n(w.name+': "Ok, vậy gặp ở '+D.places[id].name+' nha!" Tới nơi rồi bấm vô quán là gặp.',[bye('Đi thay đồ')])}}),drop={label:'Thôi, hủy hợp',kind:'bye',do:()=>{Object.assign(l,{st:'',who:null,n:0});changed();return n('Đã hủy hợp. Biển còn nhiều cá.',[bye('Ừ')])}};
  if(l.st=='hop')return n((l.n?w.name+' muốn gặp lại bạn. ':'Hợp rồi! '+w.name+', '+w.age+' tuổi: "Chào bạn, ăn cơm chưa?" ')+'Hẹn ở đâu?',[at('cafe'),at('karaoke'),drop,out]);
  if(l.st=='hen')return n('Bạn có hẹn với '+w.name+' ở '+D.places[l.at].name+'. Đừng để người ta chờ.',[drop,out]);
  if(l.st=='cho')return n('Bạn: "Về tới nhà chưa?" Trạng thái: đã xem. Bạn: "Bữa nay vui ghê!" Trạng thái: đang gõ... rồi thôi.',[bye('Úp điện thoại xuống bàn')]);
  if(l.st=='yeu')return n(w.name+': "Nhớ ăn uống đàng hoàng nha." Hai người đang quen nhau. App hỏi có muốn gỡ app không.',[{label:'Nhắn: đang nhớ nè',hint:l.swipe?'Hôm nay nhắn rồi':'+10 năng lượng',disabled:!!l.swipe,kind:'quest',do:()=>{l.swipe=1;energy(10);changed();return n(w.name+' thả tim liền trong một giây. Không ghost.',[bye('Cười một mình')])}},drop,out]);
  if(l.swipe>=5)return n('Hết lượt quẹt hôm nay rồi. App khuyên bạn ra ngoài gặp người thật.'+(l.ghost?' Số lần bị ghost: '+l.ghost+'.':''),[out]);
  const ask=(t,list,set)=>n(t,[...list.map(([v,label])=>({label,kind:'quest',do:()=>{set(v);changed();return R.dating()}})),out]);
  if(!s.sex)return ask('Tạo hồ sơ hẹn hò. Bạn là...',[['nam','Nam'],['nu','Nữ']],v=>s.sex=v);
  if(!l.seek)return ask('Bạn muốn gặp ai?',[['nu','Bạn nữ'],['nam','Bạn nam'],['caHai','Ai cũng được']],v=>l.seek=v);
  const fit=R.matches(),again=fit.filter(c=>c.id!=lastC),c=pick(again.length?again:fit);lastC=c.id;return n(c.name+', '+c.age+' tuổi. '+c.bio,[{label:'Quẹt phải',hint:'Còn '+(5-l.swipe)+' lượt hôm nay',kind:'quest',do:()=>{l.swipe++;const ok=R.rand()*100<45+statOf(s,'duyen')*4;if(!ok){changed();return n(c.name+' chưa quẹt lại. Có khi người ta bận rửa chén.',[{label:'Quẹt tiếp',kind:'quest',do:()=>R.dating()},out])}Object.assign(l,{st:'hop',who:c.id,n:0,score:0});sfx('level');changed();return R.dating()}},{label:'Quẹt trái',kind:'quest',do:()=>{l.swipe++;changed();return R.dating()}},{label:'Đổi người muốn gặp',hint:'Đang tìm: '+{nu:'bạn nữ',nam:'bạn nam',caHai:'ai cũng được'}[l.seek],do:()=>{l.seek='';changed();return R.dating()}},out])};
/* chỉ hiện người đúng giới tính mình tìm, và người đó cũng tìm giới tính của mình */
R.matches=()=>D.crush.filter(c=>(R.s.love.seek=='caHai'||c.sex==R.s.love.seek)&&(c.seek=='caHai'||c.seek==R.s.sex));
function date(p){const s=R.s,l=s.love,w=who(),cost=100,n=(t,c)=>mk(null,t,c,w.name);
  if(!canPay(cost)||s.energy<8)return n(w.name+' nhắn đang tới. Mà bạn '+(canPay(cost)?'mệt quá rồi, cần 8 năng lượng.':'còn thiếu '+R.vnd(cost-s.money)+' để trả tiền nước cho đàng hoàng.'),[bye('Ra ngoài xoay xở đã')]);
  const Q=[['"Bình thường rảnh bạn hay làm gì?"',{nghe:['Kể ngắn thôi, rồi hỏi lại bạn ấy','Bạn ấy kể một hơi mười phút, mắt sáng rỡ.'],hoi:['Hỏi: bạn đoán thử coi?','Bạn ấy đoán sai bét, hai đứa cười.'],gion:['Mình hay đếm lô cốt trên đường','Bạn ấy phì cười, suýt sặc nước.']}],['Phục vụ đem nhầm ly. Không khí hơi khựng.',{nghe:['Từ tốn đổi ly giúp bạn ấy','Bạn ấy nói: tinh tế ghê.'],hoi:['Hỏi bạn ấy muốn uống thử ly lạ không','Uống thử, dở, nhưng có chuyện để kể.'],gion:['Nói ly này chắc là định mệnh','Bạn ấy lắc đầu cười: sến quá!']}]];l.score=0;
  const ask=(i,pre)=>{const[t,o]=Q[i];return n(pre+t,Object.entries(o).map(([k,[lb,re]])=>({label:lb,kind:'quest',do:()=>{const hit=k==w.like||l.n>0&&k=='nghe';l.score+=hit?2:1;return i<1?ask(1,re+' '):end(re+' ')}})))};
  const end=pre=>{money(-Math.min(cost,s.money));energy(-8);skip(2);xp(16);l.st='cho';l.at='';l.n++;l.due=absH(s)+2+R.rand()*4;sfx('buy');changed();const e=n(pre+w.name+' vẫy tay: "Bữa nay vui thiệt! Về tới nhà nhắn mình nha."',[bye('Đi về mà lòng phơi phới')]);e.fade={text:R.clock(),sub:'Hai tiếng trôi cái vèo...'};return e};
  return ask(0,(l.n?'Buổi hẹn thứ '+(l.n+1)+'. ':w.name+' tới trễ mười phút, đẹp hơn hình. '))}
function reply(){const s=R.s,l=s.love,w=who(),ghosted=l.n<=1&&l.ghost==0||R.rand()*100<Math.max(20,78-l.score*9-statOf(s,'duyen')*3-(l.n-1)*15);
  if(ghosted){l.ghost++;l.sad=true;const nm=w.name;Object.assign(l,{st:'',who:null,n:0});energy(-8);sfx('bad');toast(pick([nm+' đã xem tin nhắn. Rồi thôi. Bạn vừa bị ghost.','Ảnh đại diện của '+nm+' thành hình xám. Bạn vừa bị ghost.',nm+' đăng story đi Đà Lạt, tin nhắn của bạn vẫn "đã xem". Bị ghost rồi.'])+' Lần thứ '+l.ghost+'. Kể cô Ba hoặc chú Tư nghe cho nhẹ lòng.','bad')}
  else if(l.n>=3){l.st='yeu';xp(40);sfx('level');toast(w.name+': "Mình quen nhau nha?" Không bị ghost, có người thương rồi!','good')}
  else{l.st='hop';toast(w.name+' nhắn lại: "Bữa nào đi tiếp nha!" Mở điện thoại hẹn buổi thứ '+(l.n+1)+'.','good')}changed()}
/* gọi xe: kind 'may' hoặc 'oto' */
R.fare=(dist,kind,o={})=>Math.round((kind=='oto'?15+dist*.07:8+dist*.04)*(o.rain?1.2:1)*(o.rush?1.15:1));
R.hail=(dist,kind,o={})=>{const s=R.s,no=text=>{toast(text,'bad');return{ok:false,text}};if(!s||!(dist>=0))return{ok:false,text:''};if(s.job)return no('Đang cầm đơn của khách, giao xong rồi hãy gọi xe.');const p=R.fare(dist,kind,o);if(!canPay(p))return no('Còn thiếu '+R.vnd(p-s.money)+' tiền xe.');money(-p);skip(Math.min(1.2,.1+dist/700));changed();
  return{ok:true,price:p,text:pick(kind=='oto'?['Bác tài mở nhạc bolero, máy lạnh số bốn.','Xe êm quá, bạn ngủ gục đúng khúc hay.']:['Anh tài xế hỏi: đi đường tắt nghen? Bạn chưa kịp trả lời.','Anh tài xế kể hết chuyện đời trong ba cái đèn đỏ.','Mũ bảo hiểm mượn hơi rộng, che luôn nửa mặt.'])}};
const isPeer=n=>['anhLam','chiVy','anhTai','anhPhat','coDieu','beNa'].includes(n),byeFor=n=>bye(n=='beNa'?'Bái bai Na':isPeer(n)?'Thôi em đi nha':'Dạ, con đi đây');
function chance(c){const s=R.s;return Math.round(clamp(50+(statOf(s,c.stat)-c.need)*15+R.skillRank('chemGio')*7+(c.aff?s.aff[c.aff]/5:0),10,95))}
function scene(id,after){const s=R.s,c=D.scenes[id],alt=(c.alt||[]).find(a=>s.flags[a.flag]),npc=c.npc;
  const ch=c.choices.filter(o=>!o.when||s.flags[o.when]).map(o=>{const h=[];if(o.check)h.push(D.stats[o.check.stat].name+' '+statOf(s,o.check.stat)+', cơ hội '+chance(o.check)+'%');if(o.hint)h.push(o.hint);if(o.tire&&!/năng lượng/.test(o.hint||''))h.push('Tốn '+o.tire+' năng lượng');
    let disabled=false;if(o.cost&&!canPay(o.cost)){disabled=true;h.push('Không đủ tiền')}else if(o.tire&&s.energy<o.tire){disabled=true;h.push('Đang mệt quá')}
    return{label:o.label,hint:h.join(' · ')||undefined,disabled,kind:'quest',do:()=>{
      if(o.cost&&!canPay(o.cost)||o.tire&&s.energy<o.tire)return scene(id,after);
      const good=!o.check||R.rand()*100<chance(o.check),fx=good?o.fx:o.failFx;if(o.cost)money(-o.cost);if(o.tire)energy(-o.tire);
      const more=apply(fx);sum(fx,o.cost);const text=(good?o.ok:o.fail)+(more?' '+more:'');if(after)after();
      return mk(npc,(o.check?(good?'[Thành công] ':'[Hụt rồi] '):'')+text,[bye(npc?'Dạ':'Đi tiếp')],c.title)}}});
  if(npc)ch.push({label:'Để nói chuyện khác đã',kind:'bye',do:()=>hub(npc)});
  return mk(npc,alt?alt.text:c.text,ch,c.title)}
function idle(npc){const s=R.s,h=s.hour,tm=h>=5&&h<11?'sang':h<14&&h>=11?'trua':h>=14&&h<18?'chieu':'toi',a=s.aff[npc],pool=[];
  D.lines[npc].forEach(l=>{const w=l.when;if(w.time&&w.time!=tm||w.rain&&!rain||w.rush&&!R.isRush()||w.debt&&!(s.rent.debt>0)||w.affMin&&a<w.affMin||w.affMax!==undefined&&a>w.affMax||w.qMin&&s.q.main<w.qMin||w.flag&&!s.flags[w.flag]||l.t===lastLine[npc])return;
    for(let i=0,n=Object.keys(w).length?(w.rain||w.debt||w.flag?4:3):1;i<n;i++)pool.push(l.t)});
  return lastLine[npc]=pick(pool.length?pool:[D.lines[npc][0].t])}
function daily(npc,k,n){const l=R.s.daily[k];if(l.includes(npc))return;l.push(npc);aff(npc,n)}
const jobChoice=(from,label)=>R.s.job?{label,hint:'Đang có đơn dở tay',disabled:true,kind:'job',do:()=>null}:{label,hint:from=='anhPhat'?'Tiền cao hơn, giờ gấp hơn':'Giao đúng giờ để có tiền boa',kind:'job',do:()=>{src=from;return{open:'delivery',src:from}}};
function hub(npc,text){const s=R.s,c=[],add=(label,hint,kind,f,disabled)=>c.push({label,hint:hint||undefined,kind,disabled:!!disabled,do:f}),back=t=>hub(npc,t),x=s.rent;
  SIDE.filter(q=>q.npc==npc&&s.q.main>=q.after&&!s.q.side[q.id]).forEach(q=>add(q.ask,'Việc phụ: '+q.title,'quest',()=>mk(npc,q.intro,[
    {label:'Nhận lời',kind:'quest',do:()=>{s.q.side[q.id]={step:0,n:0,done:false};emit('quest',{id:q.id,title:q.title,text:q.steps[0].text,state:'new'});refresh();return null}},{label:'Để bữa khác',kind:'bye',do:()=>back()}])));
  if(npc=='baHai'){
    if(x.debt>0){add('Con gửi bà tiền phòng '+R.vnd(x.debt),canPay(x.debt)?'Trả hết nợ':'Không đủ tiền','shop',()=>{const d=x.debt;if(!canPay(d))return back();money(-d);x.debt=0;aff(npc,4);return back('Đủ rồi. Bà gạch sổ cái rẹt, nghe đã lỗ tai ghê.')},!canPay(x.debt));
      if(s.money>=10&&!canPay(x.debt)){const n=Math.floor(s.money/20)*10||10;add('Con trả trước '+R.vnd(n),'Còn lại nợ '+R.vnd(x.debt-n),'shop',()=>{money(-n);x.debt-=n;aff(npc,1);return back('Ừ, có trả là bà vui. Còn {no} nghen.')})}
      add('Con dọn hẻm trừ nợ',s.energy<20?'Đang mệt quá':'Tốn 20 năng lượng, bớt '+R.vnd(Math.min(40,x.debt)),'job',()=>{energy(-20);x.debt=Math.max(0,x.debt-40);return back(x.debt?'Sạch bong. Bà trừ bốn chục, còn {no}.':'Sạch bong, sổ cũng sạch luôn. Hết nợ rồi đó con.')},s.energy<20)}
    else if(x.credit<rentCost()){const n=rentCost()-x.credit;add('Con đóng trước '+R.vnd(n),canPay(n)?'Kỳ tới là ngày '+x.next:'Không đủ tiền','shop',()=>{money(-n);x.credit+=n;aff(npc,2);return back('Đóng trước luôn hả? Con mới lên mà dễ thương dữ.')},!canPay(n))}}
  if(npc=='chuTu'){c.push(jobChoice(npc,'Có đơn nào hông chú?'));add('Con ăn cơm','Xem món','shop',()=>({open:'food',npc}));
    if(s.money<20&&s.energy<30&&!s.daily.com)add('Chú ơi, con hết tiền rồi','Mỗi ngày một lần','shop',()=>{s.daily.com=true;energy(35);return back('Hết tiền chớ đâu có hết bụng. Cơm cháy với mỡ hành nè, ăn đi rồi chạy đơn.')})}
  if(npc=='beNa')add('Chỗ nào có ve chai vậy Na?','Lượm rồi bán cho chú Bảy ở chợ','job',()=>({open:'scrap'}));
  if(npc=='coDieu')add('Cho em coi đồ','Có thể trả giá từng món','shop',()=>({open:'shop',npc}));
  if(npc=='anhTai')add('Coi xe giùm em','Nâng cấp và sơn xe','shop',()=>({open:'garage',npc}));
  if(npc=='anhPhat'){if(s.q.main>2||s.q.main==2&&s.q.step>0)c.push(jobChoice(npc,'Có đơn gấp hông anh?'));else add('Có đơn gấp hông anh?','Phải quen mặt ở ngã tư trước','job',()=>null,true)}
  if(npc=='coBa')add('Cô cho con gọi món','Xem món','shop',()=>({open:'food',npc}));
  if(npc=='chuBayCa')add(s.scrap?'Con bán '+s.scrap+' món ve chai':'Chú có mua ve chai hông?',s.scrap?'Nhận '+R.vnd(scrapPrice(s.scrap)):'Bịch đang trống, lượm thêm đi','shop',()=>{const n=s.scrap,p=scrapPrice(n);if(!n)return back();s.scrap=0;money(p);if(!s.daily.sell){s.daily.sell=true;aff(npc,2)}return back('Cân rồi, '+R.vnd(p)+'. Kim cân đứng im nghen, không phải chú giữ đâu.')},!s.scrap);
  if(npc=='anhLam'){const l=s.law;add(l.pts?'Em muốn ôn lại luật':'Cho em thi lại bằng lái','Bằng lái còn '+l.pts+'/12 điểm. Đúng 2/3 câu được cộng điểm','quest',()=>quiz());add('Khu này hay phạt lỗi gì vậy anh?','Xem mức phạt','shop',()=>back(Object.values(D.law).map(w=>w.name+' '+R.vnd(w.fine)+(w.pts?', trừ '+w.pts+' điểm':'')).join('. ')+'. Lỗi đầu tiên anh chỉ nhắc.'))}
  if(npc=='chiVy')add('Đá vài trái đi chị','Bấm đúng lúc cầu rơi tới chân','job',()=>rain?back('Mưa vầy cầu ướt nhẹp, chờ tạnh đi em.'):{open:'kick'},s.energy<4);
  if((npc=='coBa'||npc=='chuTu')&&s.love.sad)add('Con mới bị người ta ghost','Được an ủi, +12 năng lượng','quest',()=>{s.love.sad=false;energy(12);aff(npc,3);changed();return back(npc=='coBa'?pick(['Trời, vậy là nó mất phước chớ con mất gì. Uống ly trà đá cô mời, uống xong quên.','Cô bán cà phê hai mươi năm, thấy mấy đứa bị ghost ngồi đúng cái ghế đó. Đứa nào giờ cũng có đôi hết.']):pick(['Ghost là ma hả? Ở hẻm này chú chỉ sợ hết sườn, không sợ ma.','Buồn thì buồn, cơm vẫn phải ăn. Chú thêm cho miếng bì, khỏi tính tiền.']))});
  if(npc=='cuSau')add('Cụ bấm giờ cho con chạy','Một vòng hồ, '+R.runTime()+' giây, chạy bộ','job',()=>({open:'run'}),s.energy<6);
  if(!s.daily.chat.includes(npc))add(isPeer(npc)?'Tám chút coi':'Con ghé thăm chút thôi','Thân thiết +2','bye',()=>{daily(npc,'chat',2);return back()});
  c.push(byeFor(npc));return mk(npc,text||idle(npc),c)}
R.talk=npc=>{const s=R.s;if(!s||!has(D.npcs,npc))return null;daily(npc,'greet',s.room.includes('poster')?2:1);changed();
  const a=active().find(a=>{const t=a.q.steps[a.st.step];return t.type=='talk'&&t.npc==npc});if(!a)return hub(npc);
  const at=a.st.step;return scene(a.q.steps[at].scene,()=>{if(a.st.step==at&&!a.st.done&&active().some(b=>b.q==a.q)){advance(a);refresh()}})};
R.choose=c=>{if(!R.s||!c||c.disabled||c.used||typeof c.do!='function')return null;c.used=true;const r=c.do();changed();return r===undefined?null:r};
R.data=D;R.KEY=KEY;
if(node)module.exports=R;else window.RPG=R;
})();
