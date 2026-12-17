import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* ================= DATA =================
   كل البيانات من ملف office.json (جنب الصفحة). غيّر الملف وارفعه تاني، والصفحة بتقراه كل دقيقة.
   events: آخر حدث لكل إيجنت (حسب t) هو اللي بيحدد مكانه وحالته. */
const AGENTS = [
  { id:'karim',   name:'Karim',  role:'داتا السوق',    color:'#3a7be0', hair:'#1f1a1a', g:'m', desk:[-7.05,-3.65] },
  { id:'mona',    name:'Mona',   role:'الأخبار والإفصاحات', color:'#ef6fa8', hair:'#3b2a22', g:'f', desk:[-4.23,-3.65] },
  { id:'tarek',   name:'Tarek',  role:'التحليل الفني',  color:'#27b3a6', hair:'#5a3322', g:'m', desk:[-1.41,-3.65] },
  { id:'dina',    name:'Dina',   role:'كتابة التقرير', color:'#8e5bd6', hair:'#2e1d3a', g:'f', desk:[ 1.41,-3.65] },
  { id:'hossam',  name:'Hossam', role:'مدير أول',      color:'#e0a92d', hair:'#1a1514', g:'m', desk:[ 4.23,-3.65] },
  { id:'adel',    name:'Adel',   role:'HR · بيتابع تسليم الفريق والأخطاء، وبيحدد التوظيف من الدليل، وبيجري المقابلات · التعيين يحتاج موافقة المدير', color:'#e07a3a', hair:'#2a2018', g:'m', desk:[ 7.05,-3.65] },
  { id:'fawzy',   name:'Fawzy',  role:'إدارة المخاطر', color:'#4fb3d6', hair:'#1f1a1a', g:'m', desk:[-7.05,-0.85] },
  { id:'nada',    name:'Nada',   role:'سكانر الفرص', color:'#7cb342', hair:'#3b2a22', g:'f', desk:[-3.525,-0.85] },
  { id:'joe',     name:'Joe',    role:'التنبيهات', color:'#d6564f', hair:'#241c18', g:'m', desk:[0,-0.85] },
  { id:'fatima',  name:'Fatima', role:'الباك تست', color:'#ba68c8', hair:'#2e1d3a', g:'f', desk:[ 3.525,-0.85] },
  { id:'nour',   name:'Nour',   role:'الحوكمة', color:'#795548', hair:'#3a2a1e', g:'f', desk:[ 7.05,-0.85] },
  { id:'salma',  name:'Salma',  role:'تحسين تجربة التطبيق', color:'#e0538a', hair:'#3b2a22', g:'f', desk:[ 0,1.95] },
  { id:'mariam', name:'Mariam', role:'أبحاث تطبيقات عالمية', color:'#00b8a9', hair:'#241c18', g:'f', desk:[-7.05,1.95] },
];
const STATE = {
  working:{c:'#2fbf71', f:'شغّالة', m:'شغّال'},
  meeting:{c:'#f0a92a', f:'في اجتماع', m:'في اجتماع'},
  waiting:{c:'#98a2b3', f:'مستنية', m:'مستني'},
  done:{c:'#3b82f6', f:'خلّصت', m:'خلّص'},
  notstarted:{c:'#e5534b', f:'لسه ما بدأتش', m:'لسه ما بدأش'},
};
const STAGES = [['written','مكتوب'],['filmed','قيد المراجعة'],['published','اتسلّم']];
let DATA = null;
const DEPT={karim:'Data',mona:'News',tarek:'Analysis',dina:'Reports',hossam:'Manager',adel:'HR',fawzy:'Risk',nada:'Scanner',joe:'Alerts',fatima:'Backtest',nour:'Governance',salma:'UX',mariam:'UX'}; const ALIAS={}; const LINKSLUG={}; const slug=id=>id;
function norm(o){ if(Array.isArray(o)) return o.map(norm); if(o&&typeof o==='object'){ const r={}; for(const k in o){ const v=o[k]; r[k]=(['agent','from','proposed_by','by'].includes(k)&&typeof v==='string')?(ALIAS[v]||v):(k==='with'&&Array.isArray(v)?v.map(x=>ALIAS[x]||x):norm(v)); } return r; } return o; }

async function loadData(){
  const keepStocks = (typeof STK_UNLOCK!=='undefined' && STK_UNLOCK && DATA && DATA.stocks) ? DATA.stocks : null;
  try{ const r = await fetch('office.json?'+Date.now()); DATA = norm(await r.json()); }
  catch(e){ DATA = DATA || {meta:{status:'مفيش بيانات',sample:true},events:[],board:[]}; }
  try{ const rs = await fetch('https://borsa-bebasata.pages.dev/stocks.json?'+Date.now()); if(rs.ok){ const sj = await rs.json(); DATA.stocks = sj; if(keepStocks) DATA.stocksMasked = sj; } }catch(e){}
  if(keepStocks) DATA.stocks = keepStocks;
  try{ const rp = await fetch('https://my-trades.pages.dev/private.json?'+Date.now()); if(rp.ok){ DATA.priv = await rp.json(); } }catch(e){}
  try{ const ra = await fetch('analysis.json?'+Date.now()); if(ra.ok) ANALYSIS = await ra.json(); }catch(e){}
}
function newestUpdate(){ const c=[]; try{ const st=DATA&&DATA.stocks; if(st){ if(st.updated) c.push(st.updated); if(st.intraday&&st.intraday.ts) c.push(st.intraday.ts); } }catch(e){} try{ if(DATA&&DATA.meta&&DATA.meta.updated) c.push(DATA.meta.updated); }catch(e){} const t=c.map(x=>Date.parse(x)).filter(n=>!isNaN(n)); return t.length?new Date(Math.max.apply(null,t)):null; }
function ageBadge(){ const u=newestUpdate(); if(!u) return ''; const mins=Math.round((Date.now()-u.getTime())/60000); const tz={timeZone:'Africa/Cairo'}; const same=u.toLocaleDateString('en-CA',tz)===new Date().toLocaleDateString('en-CA',tz); const hm=u.toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:'Africa/Cairo'}); const when=same?hm:u.toLocaleDateString('ar-EG',{day:'numeric',month:'long',timeZone:'Africa/Cairo'})+' '+hm; return '<span class="badge '+(same?'live':'old')+'">بيانات حقيقية · آخر تحديث '+when+'</span>'; }
function dayLabel(ts){ const d=new Date(ts); const today=new Date(); const y=new Date(Date.now()-864e5); const same=(a,b)=>a.toDateString()===b.toDateString(); const hm=d.toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Africa/Cairo'}); const day=same(d,today)?'النهاردة':same(d,y)?'امبارح':d.toLocaleDateString('ar-EG',{day:'numeric',month:'long',timeZone:'Africa/Cairo'}); return [day,hm]; }
function renderLog(){ const el=document.getElementById('v-log'); if(!el) return; const evs=(DATA.events||[]).filter(e=>e.ts).sort((a,b)=>String(b.ts).localeCompare(String(a.ts))).slice(0,150); if(!evs.length){ el.innerHTML='<p style="color:#9fb0cf;text-align:center;margin-top:40px">لسه مفيش سجل</p>'; return; } let html='', cur=''; for(const e of evs){ const [day,hm]=dayLabel(e.ts); if(day!==cur){ cur=day; html+=`<h3>${day}</h3>`; } const a=AGENTS.find(x=>x.id===e.agent); const s=STATE[e.state]||STATE.working; html+=`<div class="logrow"><span class="dot" style="background:${a?a.color:'#888'}"></span><div><b>${a?a.name:e.agent}</b> <span class="lg-st" style="color:${s.c}">${(a&&a.g==='f')?s.f:s.m}</span><div class="lg-tx">${e.text||''}${e.with?' · مع '+e.with.map(w=>(AGENTS.find(x=>x.id===w)||{name:w}).name).join('، '):''}</div></div><span class="tm">${hm}${e.approx?' ~':''}</span></div>`; } el.innerHTML=html; }
const nm=id=>(AGENTS.find(x=>x.id===id)||{name:id}).name;
const emptyMsg=t=>`<p style="color:#9fb0cf;text-align:center;margin:36px 10px">${t}</p>`;
function renderTop(){
  // current work
  const w=(DATA.work||[]).filter(x=>(x.progress==null||x.progress<100));
  for(const a of AGENTS){ if(!w.some(x=>x.agent===a.id)){ const ev=latest(a.id); if(['working','meeting'].includes(ev.state)) w.push({agent:a.id,task:ev.text||'',progress:null}); } }
  let s='';
  for(const a of AGENTS){ const it=w.filter(x=>x.agent===a.id); if(!it.length) continue; for(const x of it){ const p=x.progress; s+=`<div class="card"><div class="row"><div class="av" style="background:${a.color}"></div><div><div class="nm">${a.name}</div><div class="rl">${a.role}</div></div></div><div class="wk">${x.task||''}</div><div class="pr"><i style="width:${p==null?0:p}%"></i></div><div class="pn">${p==null?'النسبة غير محددة':p+'%'}</div></div>`; } }
  document.getElementById('v-work').innerHTML=s||emptyMsg('مفيش شغل شغّال دلوقتي');
  // idle
  const busy=new Set(w.map(x=>x.agent)); const idle=AGENTS.filter(a=>!busy.has(a.id)&&!['working','meeting'].includes(latest(a.id).state));
  document.getElementById('v-idle').innerHTML=(idle.length?idle.map(a=>`<div class="card"><div class="row"><div class="av" style="background:${a.color}"></div><div><div class="nm">${a.name}</div><div class="rl">${a.role}</div></div></div><div class="stt"><span class="dot" style="background:#98a2b3"></span><b>فاضي${a.g==='f'?'ة':''}</b> · ${latest(a.id).text||''}</div></div>`).join(''):emptyMsg('كل الفريق مشغول دلوقتي'))+`<p class="cap">الفريق: ${AGENTS.length-idle.length} من ${AGENTS.length} مشغولين</p>`;
  // outputs
  const o=(DATA.outputs||[]).slice().sort((a,b)=>String(b.ts).localeCompare(String(a.ts))); let so=''; let cur='';
  for(const x of o){ const [day,hm]=x.ts?dayLabel(x.ts):['',''] ; if(day!==cur){cur=day; so+=`<h3>${day}</h3>`;} so+=`<div class="logrow"><span class="dot" style="background:${(AGENTS.find(a=>a.id===x.agent)||{}).color||'#888'}"></span><div><b>${nm(x.agent)}</b><div class="lg-tx">${x.title||''}${x.link?` · <a href="${x.link}" target="_blank" rel="noopener" style="color:#f0cf7a">فتح</a>`:''}</div></div><span class="tm">${hm}</span></div>`; }
  document.getElementById('v-out').innerHTML=so||emptyMsg('لسه مفيش مخرجات مسجّلة');
  // pending
  const pend=(DATA.pending||[]).filter(x=>x.status!=='done'); const hires=(DATA.positions||[]).filter(x=>x.status==='proposed');
  const decs=Object.assign({},...(DATA.decisions||[]).map(d=>({[d.id]:d})), myDec());
  let sp='';
  for(const x of pend){
    if(x.type==='video'||x.type==='idea'){ const isI=x.type==='idea'; let d=decs[x.id]; if(d){ const st=x.ts?Date.parse(x.ts):0; const stale=d.vts?(d.vts!==x.ts):(d.local||!d.ts||(st&&Date.parse(d.ts)<st)); if(stale) d=null; } const pv=isI?(x.img?`<img src="${x.img}" alt="قبل وبعد" loading="lazy" style="width:100%;border-radius:12px;margin:8px 0;display:block">`:''):x.video?`<video class="rv" src="${x.video}" controls playsinline webkit-playsinline preload="metadata"${x.poster?` poster="${x.poster}"`:''}></video>`:(x.preview?`<a class="go" href="${x.preview}" target="_blank" rel="noopener" style="margin:8px 0 0">شاهد الفيديو</a>`:'<div class="pn">الفيديو لسه ما اترفعش للمعاينة</div>');
      let act; if(d&&d.decision){ act=`<div class="ans">${d.decision==='approve'?(isI?'✅ تم، اتسجل قرارك — وافقت على الفكرة. بنبدأ التنفيذ':'✅ تم، اتسجل قرارك — وافقت. الفيديو في طريقه ليك على واتساب'):'✏️ تم، اتسجل قرارك — رفضت وطلبت تعديل: '+(d.comment||'').replace(/</g,'&lt;')}</div>`; }
      else act=`<textarea data-c="${x.id}" rows="2" placeholder="تعليق أو التعديل المطلوب (لو هترفض)">${(DRAFT[x.id]||'').replace(/</g,'&lt;')}</textarea><div class="bt"><button class="go ok" data-d="approve" data-id="${x.id}">موافق</button><button class="go no" data-d="reject" data-id="${x.id}">ارفض وعدّل</button></div><div class="pn" id="dm-${x.id}"></div>`;
      sp+=`<div class="card vid"><div class="nm">${isI?'💡':'🎬'} ${x.title||''}</div><div class="rl">${x.detail||''}</div>${pv}<div class="pn">من ${nm(x.from)} · ${isI?'فكرة لتحسين التطبيق':'مراجعة فيديو'}</div>${act}</div>`; }
    else sp+=`<div class="card"><div class="nm">${x.title||''}</div><div class="rl">${x.detail||''}</div><div class="pn">من ${nm(x.from)} · في انتظار قرارك</div></div>`; }
  for(const x of hires){ let d=decs[x.id]; if(d){ const st=x.ts?Date.parse(x.ts):0; const stale=d.vts?(d.vts!==x.ts):(d.local||!d.ts||(st&&Date.parse(d.ts)<st)); if(stale) d=null; }
    let act; if(d&&d.decision){ act=`<div class="ans">${d.decision==='approve'?'✅ تم، اتسجل قرارك — وافقت على التعيين. بننفّذ':'✏️ تم، اتسجل قرارك — رفضت التعيين: '+(d.comment||'').replace(/</g,'&lt;')}</div>`; }
    else act=`<textarea data-c="${x.id}" rows="2" placeholder="تعليق (لو هترفض)">${(DRAFT[x.id]||'').replace(/</g,'&lt;')}</textarea><div class="bt"><button class="go ok" data-d="approve" data-id="${x.id}">موافق</button><button class="go no" data-d="reject" data-id="${x.id}">ارفض</button></div><div class="pn" id="dm-${x.id}"></div>`;
    sp+=`<div class="card hire"><div class="nm">🧑‍💼 طلب توظيف: ${x.name||''} (${x.role||''})</div><div class="rl">${x.reason||''}</div><div class="pn">اقتراح من ${nm(x.proposed_by)} · التعيين مش بيتنفّذ غير بعد موافقتك</div>${act}</div>`; }
  const pe=document.getElementById('v-pend'); if(!(pe.contains(document.activeElement)&&document.activeElement.tagName==='TEXTAREA')&&!(pe.querySelector('video')&&[...pe.querySelectorAll('video')].some(v=>!v.paused))){ pe.innerHTML=(sp||emptyMsg('مفيش حاجة مستنية موافقتك'))+'<p class="cap">قرارك بيوصل للشركة وبيتنفّذ.</p>'; }
  // positions + hiring
  renderPosWithHiring();
  // meetings
  const mt=(DATA.meetings||[]).slice().sort((a,b)=>String(b.ts).localeCompare(String(a.ts))); let sm='',cm='';
  for(const x of mt){ const [day,hm]=dayLabel(x.ts); if(day!==cm){cm=day; sm+=`<h3>${day}</h3>`;} sm+=`<div class="card"><div class="nm">${x.title||''}</div><div class="rl">${hm} · ${(x.with||[]).map(nm).join('، ')}</div>${(x.decisions||[]).length?'<ul class="dec">'+x.decisions.map(d=>`<li>${d}</li>`).join('')+'</ul>':'<div class="pn">مفيش قرارات مسجّلة</div>'}</div>`; }
  document.getElementById('v-meet').innerHTML=sm||emptyMsg('لسه مفيش اجتماعات مسجّلة');
  // ideas
  const ist={proposed:['مقترحة','#f0a92a'],approved:['موافق عليها','#2fbf71'],in_work:['بتتنفذ','#3a7be0'],rejected:['اترفضت','#e5534b']};
  const id=(DATA.ideas||[]).slice().sort((a,b)=>String(b.ts).localeCompare(String(a.ts)));
  document.getElementById('v-idea').innerHTML=id.map(x=>{const t=ist[x.status]||ist.proposed; return `<div class="card"><div class="row"><div class="nm" style="flex:1">${x.title||''}</div><span class="chip" style="border-color:${t[1]};color:${t[1]}">${t[0]}</span></div>${x.note?`<div class="rl" style="margin-top:6px">${x.note}</div>`:''}</div>`}).join('')||emptyMsg('لسه مفيش أفكار مسجّلة');
  // goals
  const gl=(DATA.goals||[]); document.getElementById('v-goal').innerHTML=(gl.map(x=>{const a=AGENTS.find(z=>z.id===x.agent)||{name:x.agent,color:'#888',role:''}; const p=x.progress; return `<div class="card"><div class="row"><div class="av" style="background:${a.color}"></div><div><div class="nm">${a.name}</div><div class="rl">${a.role}</div></div></div><div class="wk">${x.goal||''}</div><div class="pr"><i style="width:${p==null?0:p}%"></i></div><div class="pn">${p==null?'التقدّم غير محدد':p+'%'}${x.week?' · '+x.week:''}</div></div>`}).join('')||emptyMsg('أهداف الأسبوع بتتحط هنا مع المراجعة الأسبوعية يوم الخميس'));
  renderAsk();
  updateBell(pend.length+hires.length);
}
const DRAFT={};
function myDec(){ try{return JSON.parse(localStorage.getItem('officeDec')||'{}')}catch(e){return {}} }
async function sendDecision(id,decision,comment){
  let pin=localStorage.getItem('officePin'); if(pin===null){ pin=prompt('رمز الأمان (لو اتفقت عليه). سيبه فاضي لو مفيش')||''; localStorage.setItem('officePin',pin); }
  const r=await fetch(ASK_URL,{method:'POST',headers:{Title:'office-decision'},body:JSON.stringify({type:'decision',id,decision,comment,pin,ts:new Date().toISOString()})}); if(!r.ok) throw 0;
  const a=myDec(); const it=((DATA&&DATA.pending)||[]).find(p=>p.id===id); a[id]={id,decision,comment,vts:it?it.ts:null,ts:new Date().toISOString(),local:!it}; localStorage.setItem('officeDec',JSON.stringify(a)); }
document.addEventListener('input',e=>{ const c=e.target.dataset&&e.target.dataset.c; if(c) DRAFT[c]=e.target.value; });
document.addEventListener('click',async e=>{ const b=e.target.closest&&e.target.closest('button[data-d]'); if(!b) return; if(navigator.vibrate){try{navigator.vibrate(b.dataset.d==='approve'?25:[15,30,15]);}catch(err){}} const id=b.dataset.id, dec=b.dataset.d; const ta=document.querySelector(`textarea[data-c="${id}"]`); const comment=(ta&&ta.value.trim())||''; const msg=document.getElementById('dm-'+id);
  if(dec==='reject'&&!comment){ msg.textContent='اكتب التعديل المطلوب الأول'; return; }
  b.disabled=true; msg.textContent='بيتبعت...'; try{ await sendDecision(id,dec,comment); renderTop(); }catch(err){ b.disabled=false; msg.textContent='ما اتبعتش. جرّب تاني'; } });
const ASK_URL='https://ntfy.sh/egal-office-q-1a71c131fd0aa1e6';
// hiring candidates (HR Adel) — AI staff, two working styles per role
const HIRE_COMPANY='my-trades', HIRE_HR='Adel';
const HIRE_ROLES=[
 {id:'risk',role:'إدارة المخاطر (Risk)',rec:'B',hired:{candidate:'B',name:'Fawzy'},A:{score:22,sum:''},B:{score:24,sum:'ستوب 1.5x/2x ATR، بيحسب الكوريليشن بين الأسهم، ولفت إن ستوب ORAS وTALM واقعين تحت الدعم.'}},
 {id:'scanner',role:'سكانر الفرص (Scanner)',rec:'B',hired:{candidate:'B',name:'Nada'},A:{score:21,sum:''},B:{score:24,sum:'بيستبعد أسهم التوصيات الحالية من النتايج، وبيحذّر لو قطاع واحد متركّز في الترشيحات.'}},
 {id:'alerts',role:'التنبيهات (Alerts)',rec:'B',hired:{candidate:'B',name:'Joe'},A:{score:23,sum:''},B:{score:24,sum:'بفر ATR حوالين المستوى، تأكيد بالفوليوم، وتنبيه لما السعر يقرب من مستوى مهم.'}},
 {id:'backtest',role:'الباك تست (Backtest)',rec:'B',hired:{candidate:'B',name:'Fatima'},A:{score:23,sum:''},B:{score:24,sum:'بيختبر صف بصف، وبيرصد مشاكل جودة الداتا جنب النتايج.'}},
 {id:'gov',role:'Corporate Governance Specialist',rec:'B',hired:{candidate:'B',name:'Nour'},A:{score:'22/25',sum:'محافظ، أدلة فقط: طابَق site/report/tracker ورصد الفروق الحقيقية واقترح 3 تحسينات.'},B:{score:'24/25',sum:'مخاطر مرتبة بالأثر، فصل الحقيقة عن الاستنتاج، عمود exit_price/exit_date في شيت المتابعة، و3 بوابات جودة (G1-G3).'}}
];
const hireDrafts={};
function myHires(){ try{ return JSON.parse(localStorage.getItem('hirePicks')||'{}'); }catch(e){ return {}; } }
async function sendHire(role,candidate,name){
  const r=await fetch(ASK_URL,{method:'POST',headers:{Title:'office-hire'},body:JSON.stringify({type:'hire',company:HIRE_COMPANY,role,candidate,name:name||'',ts:new Date().toISOString()})});
  if(!r.ok) throw 0;
}
function renderPosWithHiring(){
  const el=document.getElementById('v-pos'); if(!el) return;
  const pos=(DATA.positions||[]); const stl={proposed:['مقترح','#f0a92a'],approved:['اتوافق عليه','#2fbf71'],rejected:['اترفض','#e5534b'],hired:['اتعيّن ✅','#2fbf71']};
  const picks=myHires();
  let h='<div class="card" style="border-color:#f0a92a"><div class="nm">🤖 توظيف أيجنتس AI جديدة</div><div class="rl">المرشحين دول أيجنتس AI، وكل دور ليه مرشحين بأسلوبي شغل مختلفين. '+HIRE_HR+' (HR) قيّمهم من شغلهم الفعلي، والتوصية مكتوبة على كل دور. اختار اللي يناسبك، ولو حابب اكتب اسم للموظف الجديد.</div></div>';
  let open=0;
  for(const R of HIRE_ROLES){
    if(R.hired) continue;
    open++;
    const pk=picks[R.id];
    if(R.tbd){ h+='<div class="card"><div class="row"><div><div class="nm">'+R.role+'</div><div class="rl">المرشحين جايين من '+HIRE_HR+' (HR) — هيتعرضوا هنا أول ما يوصلوا.</div></div><span class="chip" style="border-color:#f0a92a;color:#f0a92a">قريبًا</span></div></div>'; continue; }
    h+='<div class="card"><div class="row"><div><div class="nm">'+R.role+'</div><div class="rl">من مقابلات '+HIRE_HR+' · توصية HR: مرشح '+R.rec+'</div></div>'+(pk?'<span class="chip" style="border-color:#2fbf71;color:#2fbf71">'+(R.hired?'اتعيّنت ':'اخترت ')+pk.candidate+(pk.name?' · '+String(pk.name).replace(/</g,'&lt;'):'')+'</span>':'')+'</div>';
    for(const c of ['A','B']){ const C=R[c]; const isRec=R.rec===c;
      h+='<div style="background:#0e1e3d;border:1px solid '+(isRec?'#2fbf71':'#1b3466')+';border-radius:10px;padding:8px 10px;margin:6px 0"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><div class="nm">مرشح '+c+' '+(isRec?'<span class="sb s-published">توصية HR</span>':'')+'</div><div class="rl">تقييم HR: '+C.score+'</div>'+(C.sum?'<div class="wk">'+C.sum+'</div>':'')+'</div>'+(pk?'':'<button class="go" style="border:0;padding:6px 14px;font-size:12.5px;flex:none" data-hire="'+R.id+'|'+c+'">اختار '+c+'</button>')+'</div></div>'; }
    if(!pk) h+='<input id="hn-'+R.id+'" type="text" placeholder="اسم الموظف الجديد (اختياري)" style="margin-top:2px" value="'+(hireDrafts['hn-'+R.id]||'').replace(/"/g,'&quot;')+'">';
    h+='</div>';
  }
  if(!open) h+='<div class="card"><div class="rl">كل الأدوار اتملت. أي وظيفة جديدة هتظهر هنا أول ما HR يجهّز المرشحين.</div></div>';
  h+='<h3>الوظايف المقترحة من الفريق</h3>';
  h+=pos.map(x=>{const t=stl[x.status]||stl.proposed; return `<div class="card"><div class="row"><div><div class="nm">${x.status==='hired'&&x.hired_name?x.hired_name:(x.name||'')}</div><div class="rl">${x.role||''}</div></div><span class="chip" style="border-color:${t[1]};color:${t[1]}">${t[0]}</span></div><div class="wk">${x.reason||''}</div><div class="pn">اقتراح من ${nm(x.proposed_by)}</div></div>`}).join('')||emptyMsg('مفيش وظايف مفتوحة. لما الشغل يزيد عن طاقة الفريق، المدير بيقترح أيجنت جديد هنا.');
  el.innerHTML=h;
  el.querySelectorAll('[data-hire]').forEach(b=>b.onclick=async()=>{
    const parts=b.dataset.hire.split('|'); const rid=parts[0], c=parts[1]; const R=HIRE_ROLES.find(x=>x.id===rid);
    const inp=el.querySelector('#hn-'+rid); const name=inp?inp.value.trim():'';
    if(!confirm('متأكد إنك عايز تعيّن مرشح '+c+' في دور '+R.role+'؟')) return;
    b.disabled=true;
    el.querySelectorAll('input[id^="hn-"]').forEach(i=>hireDrafts[i.id]=i.value);
    try{ await sendHire(R.role,c,name); const p=myHires(); p[rid]={candidate:c,name:name}; localStorage.setItem('hirePicks',JSON.stringify(p)); delete hireDrafts['hn-'+rid]; renderPosWithHiring(); }
    catch(e){ b.disabled=false; alert('ما اتبعتش. جرّب تاني'); }
  });
}
function myQs(){ try{return JSON.parse(localStorage.getItem('officeQs')||'[]')}catch(e){return []} }
function renderAsk(){ const el=document.getElementById('v-ask'); if(!el) return; const qa=DATA.qa||[]; const mine=myQs();
  let list=''; for(const q of mine.slice().reverse()){ const a=qa.find(z=>z.id===q.id); list+=`<div class="card"><div class="rl">سؤالك</div><div class="wk">${q.text.replace(/</g,'&lt;')}</div>${a&&a.answer?`<div class="ans"><b>Hossam:</b> ${a.answer}</div>`:'<div class="pn">اتبعت. مستني ردّ Hossam</div>'}</div>`; }
  { const mineIds=new Set(mine.map(q=>q.id)); const past=qa.filter(z=>!mineIds.has(z.id)&&z.answer).sort((a,b)=>String(b.ts||'').localeCompare(String(a.ts||'')));
    for(const z of past){ list+=`<div class="card"><div class="rl">سؤال سابق</div><div class="wk">${String(z.question||z.text||'').replace(/</g,'&lt;')}</div><div class="ans"><b>Hossam:</b> ${String(z.answer).replace(/</g,'&lt;')}</div></div>`; } }
  if(!el.querySelector('form')) el.innerHTML='<form id="askf"><div class="rl" style="margin:4px 2px 8px">اكتب سؤالك لـ Hossam (المدير). الرد بيظهر هنا تحت لما ترد، وممكن ياخد وقت.</div><textarea id="askt" rows="3" placeholder="اكتب سؤالك هنا"></textarea><button type="submit" class="go" style="border:0;margin-top:8px">ابعت</button><div id="askm" class="pn"></div></form><div id="askl"></div>';
  el.querySelector('#askl').innerHTML=list;
  const f=el.querySelector('#askf'); if(!f.onsubmit) f.onsubmit=async e=>{ e.preventDefault(); const t=el.querySelector('#askt').value.trim(); if(!t) return; const id='q'+Date.now().toString(36); const msg=el.querySelector('#askm'); msg.textContent='بيتبعت...'; try{ const r=await fetch(ASK_URL,{method:'POST',headers:{Title:'office-question'},body:JSON.stringify({id,agent:'hossam',text:t,ts:new Date().toISOString()})}); if(!r.ok) throw 0; const a=myQs(); a.push({id,text:t}); localStorage.setItem('officeQs',JSON.stringify(a)); el.querySelector('#askt').value=''; msg.textContent='اتبعت'; renderAsk(); }catch(err){ msg.textContent='ما اتبعتش. جرّب تاني'; } }; }
function latest(id){
  const evs = (DATA.events||[]).filter(e=>e.agent===id).sort((a,b)=>String(a.ts||a.t).localeCompare(String(b.ts||b.t)));
  return evs[evs.length-1] || {state:'notstarted',place:'desk',text:'لسه ما بدأ',t:''};
}

/* ================= THREE SETUP ================= */
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 120);
camera.position.set(5.6, 16.0, 15.0);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.0, 0.0, 0.2);
controls.enableDamping = true; controls.dampingFactor = .08;
controls.minPolarAngle = .35; controls.maxPolarAngle = 1.3;
controls.minDistance = 6; controls.maxDistance = 40; controls.enablePan = true; controls.screenSpacePanning=false;
controls.minAzimuthAngle = -0.2; controls.maxAzimuthAngle = 1.4;

const hemi = new THREE.HemisphereLight(0xdff1ff, 0xa9c98a, 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6); sun.position.set(7,12,6);
sun.castShadow = true; sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:40});
sun.shadow.bias=-0.0004; sun.shadow.normalBias=0.03; sun.shadow.radius=4; scene.add(sun);
const lamps=[]; // warm night lights
for(const [x,z] of [[-1.9,-1.2],[0.5,-1.2],[2.8,1.4],[-2.5,2.2]]){ const l=new THREE.PointLight(0xffc477,0,7,1.6); l.position.set(x,2.1,z); scene.add(l); lamps.push(l); }
const glowMats=[]; // emissive windows / screens

const M = {};
function mat(color, o={}){ const k=color+JSON.stringify(o); return M[k] ||= new THREE.MeshStandardMaterial(Object.assign({color,roughness:.75,metalness:0},o)); }
function box(p,w,h,d,color,x,y,z,r=0.03,o={}){
  const m = new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2-.001,h/2-.001,d/2-.001)), typeof color==='string'?mat(color,o):color);
  m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; p.add(m); return m;
}
function cyl(p,rt,rb,h,color,x,y,z,seg=20,o={}){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg), mat(color,o)); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; p.add(m); return m;
}
function sph(p,r,color,x,y,z,sx=1,sy=1,sz=1,o={}){
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,18), mat(color,o)); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow=true; m.receiveShadow=true; p.add(m); return m;
}
const NAVY='#16295a', GOLD='#d4a843', CREAM='#f3e7cf', WHITE='#fbfbf8';

/* ---------- base diorama ---------- */
const world = new THREE.Group(); scene.add(world);
box(world,20,0.7,15,'#8a6a49',0,-0.5,0,0.25);
box(world,20,0.22,15,'#7dc46b',0,-0.1,0,0.1);
// grass tufts / flowers
const rng = (()=>{let s=7;return()=> (s=(s*16807)%2147483647)/2147483647})();
for(let i=0;i<60;i++){ const x=(rng()-.5)*19, z=(rng()-.5)*14; if(Math.abs(x)<8.9&&Math.abs(z)<5.1) continue; sph(world,.06+rng()*.05,['#ffffff','#ffd24a','#ff8fb1','#b9a3ff'][i%4],x,.02,z); }
// path of stepping stones from the office door toward front-right
for(let i=0;i<4;i++) box(world,.7,.05,.5,'#d8cdb8',7.1+i*.4,.03,5.3+i*.55-(i%2)*.15,.08);
// pond
cyl(world,1.25,1.3,.12,'#b9a98d',6.8,.0,-4.8,32);
cyl(world,1.1,1.1,.13,'#59b8e8',6.8,.02,-4.8,32,{roughness:.15,metalness:.1});
cyl(world,.22,.22,.02,'#6bc46a',6.5,.1,-4.6,16); cyl(world,.16,.16,.02,'#6bc46a',7.1,.1,-5.0,16);
// trees
function tree(x,z,s=1,col='#4fae59'){ const g=new THREE.Group(); g.position.set(x,0,z); g.scale.setScalar(s); world.add(g);
  cyl(g,.12,.18,.9,'#7a5435',0,.45,0,10); sph(g,.8,col,0,1.4,0,1,1,1); sph(g,.55,'#5fc068',.35,1.95,.1); sph(g,.5,'#46a352',-.35,1.8,-.2); }
tree(-6,-5,1.15); tree(7.7,-6.4,1.0,'#5bb85d'); tree(-6.2,5.4,1.1); tree(6.3,5.3,.9,'#3f9d55'); tree(-4.8,5.5,.8,'#5bb85d');
// lamp post
cyl(world,.04,.05,1.5,'#33415f',4.6,.75,5.7,8); sph(world,.14,'#fff3b0',4.6,1.6,5.7,1,1,1,{emissive:'#ffdf80',emissiveIntensity:.6});
// bench on grass
box(world,1.1,.08,.35,'#a97b50',-7.5,.4,5.4,.02); box(world,1.1,.35,.06,'#a97b50',-7.5,.65,5.25,.02); for(const dx of[-.45,.45]) box(world,.06,.4,.3,'#33415f',-7.5+dx,.2,5.4,.02);

/* ---------- office ---------- */
const office = new THREE.Group(); office.position.y=.1; world.add(office);
box(office,17.4,.14,9.8,CREAM,0,-.07,0,.04);
for(let i=-7;i<=7;i++){ box(office,.02,.005,9.8,'#e3d6b8',i*1.1,0.003,0,0); }
for(let i=-3;i<=3;i++){ box(office,17.4,.005,.02,'#e3d6b8',0,0.003,i*1.3,0); }
// walls (back, left)
box(office,17.6,2.5,.2,WHITE,0,1.25,-4.8,.02); box(office,17.6,.22,.24,NAVY,0,.11,-4.8,.02); box(office,17.6,.06,.24,GOLD,0,.25,-4.8,0);
box(office,.2,2.5,9.8,WHITE,-8.6,1.25,0,.02); box(office,.24,.22,9.8,NAVY,-8.6,.11,0,.02); box(office,.24,.06,9.8,GOLD,-8.6,.25,0,0);
box(office,17.6,.1,.26,NAVY,0,2.5,-4.8,.02); box(office,.26,.1,9.8,NAVY,-8.6,2.5,0,.02);
function windowAt(parent,x,y,z,ry){ const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry; parent.add(g);
  const gl=mat('#8fd0ff',{emissive:'#ffe7a8',emissiveIntensity:0,roughness:.2}); glowMats.push([gl,'#ffe7a8']);
  box(g,1.3,1.0,.06,WHITE,0,0,0,.02); box(g,1.15,.86,.08,gl,0,0,0,.01); box(g,.04,.86,.1,WHITE,0,0,0,0); box(g,1.15,.04,.1,WHITE,0,0,0,0); box(g,1.5,.07,.16,WHITE,0,-.55,.04,.02); }
for(const x of [-7.05,-4.23,-1.41,1.41,4.23,7.05]) windowAt(office,x,1.5,-4.67,0);
for(const z of [-2.6,0.6]) windowAt(office,-8.47,1.5,z,Math.PI/2);
// clock
{ const g=new THREE.Group(); g.position.set(-8.45,2.0,-1.0); g.rotation.y=Math.PI/2; office.add(g); cyl(g,.26,.26,.05,'#ffffff',0,0,0,24).rotation.x=Math.PI/2; box(g,.02,.18,.02,NAVY,0,.07,.04,0); box(g,.14,.02,.02,NAVY,.05,0,.04,0); }
// rugs
{ const r=cyl(office,3.5,3.5,.02,'#2a4a86',-3.5,.012,2.9,48); r.scale.set(.52,1,.5); r.receiveShadow=true; r.scale.set(1.1,1,.62); }
cyl(office,1.55,1.55,.02,'#d9b657',-0.6,.012,3.2,40); cyl(office,1.25,1.25,.022,'#f2dc9c',-0.6,.014,3.2,40);

/* desk set */
function chair(p,x,z,ry=0){ const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; p.add(g);
  cyl(g,.04,.04,.3,'#2b2f3a',0,.23,0,8); for(let i=0;i<5;i++){ const a=i/5*Math.PI*2; box(g,.34,.03,.05,'#2b2f3a',Math.cos(a)*.15,.07,Math.sin(a)*.15,.01).rotation.y=-a; }
  box(g,.52,.1,.5,NAVY,0,.45,0,.05); box(g,.5,.55,.08,NAVY,0,.78,.24,.05); return g; }
function desk(p,x,z,accent){ const g=new THREE.Group(); g.position.set(x,0,z); p.add(g);
  box(g,1.5,.07,.75,'#f4efe6',0,.72,0,.03); box(g,1.52,.03,.77,accent,0,.685,0,.01);
  for(const sx of[-.68,.68]) box(g,.06,.68,.65,'#e2d8c5',sx,.34,0,.02);
  box(g,1.3,.3,.04,'#e2d8c5',0,.5,-.3,.01);
  // monitor
  const scr=mat('#bfe3ff',{emissive:'#6fb8ff',emissiveIntensity:.35,roughness:.3}); glowMats.push([scr,'#7fc0ff',.35]);
  box(g,.62,.4,.04,'#222a3a',0,1.05,-.2,.02); box(g,.56,.34,.02,scr,0,1.05,-.17,.01); cyl(g,.03,.05,.16,'#222a3a',0,.84,-.2,8); box(g,.26,.02,.14,'#222a3a',0,.76,-.2,.01);
  for(let i=0;i<3;i++) box(g,.3-i*.06,.025,.005,i%2?accent:'#ffffff',-.06+i*.02,1.1-i*.07,-.155,0);
  // keyboard, mug, papers
  box(g,.38,.02,.12,'#d6dae4',-.05,.76,.12,.01); cyl(g,.06,.055,.1,'#ffffff',.52,.81,.05,14); cyl(g,.05,.05,.02,'#6b4a2f',.52,.865,.05,14);
  box(g,.22,.015,.3,'#ffffff',-.55,.76,.1,0).rotation.y=.25; box(g,.22,.015,.3,'#fff5c9',-.52,.775,.12,0).rotation.y=-.1;
  return g; }
// open area desks
const accents={karim:'#3a7be0',mona:'#ef6fa8',tarek:'#27b3a6',dina:'#8e5bd6',hossam:'#e0a92d',adel:'#e07a3a',fawzy:'#4fb3d6',nada:'#7cb342',joe:'#d6564f',fatima:'#ba68c8',nour:'#795548',salma:'#e0538a',mariam:'#00b8a9'};
for(const a of AGENTS){ desk(office,a.desk[0],a.desk[1],accents[a.id]); chair(office,a.desk[0],a.desk[1]+.78,Math.PI); a.seat=[a.desk[0],a.desk[1]+.78]; a.door=[a.desk[0], a.desk[1]<-2?-2.3:0.5]; }
// glass offices: one closed room per department
const ROOMS=[[-7.05,'A','داتا'],[-4.23,'A','أخبار'],[-1.41,'A','تحليل'],[1.41,'A','تقارير'],[4.23,'A','إدارة'],[7.05,'A','HR'],[-7.05,'B','مخاطر'],[-3.525,'B','سكانر'],[0,'B','تنبيهات'],[3.525,'B','باك تست'],[7.05,'B','حوكمة']];
const ROOMC={A:-3.5,B:-0.7};
function namePlateTex(txt){ const cv=document.createElement('canvas'); cv.width=256; cv.height=64; const c=cv.getContext('2d'); c.fillStyle='#16295a'; c.fillRect(0,0,256,64); c.strokeStyle='#d4a843'; c.lineWidth=4; c.strokeRect(3,3,250,58); c.fillStyle='#f5d78a'; c.font='bold 26px sans-serif'; c.direction='rtl'; c.textAlign='center'; c.fillText(txt,128,42); const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; return t; }
function glassRoom(cx,cz,name,back){ const gm=new THREE.MeshPhysicalMaterial({color:'#b8e2ff',transparent:true,opacity:.22,roughness:.05,metalness:0,side:THREE.DoubleSide});
  const g=new THREE.Group(); office.add(g); const w=1.9,d=1.9,h=1.6,fz=cz+d/2,dw=.62,seg=(w-dw)/2;
  const gl=(ww,x,z,ry=0)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(ww,h,.04),gm); m.position.set(x,h/2+.05,z); m.rotation.y=ry; g.add(m); };
  if(back) gl(w,cx,cz-d/2);
  gl(d,cx-w/2,cz,Math.PI/2); gl(d,cx+w/2,cz,Math.PI/2);
  gl(seg,cx-w/2+seg/2,fz); gl(seg,cx+w/2-seg/2,fz);
  for(const [px,pz] of [[cx-w/2,cz-d/2],[cx+w/2,cz-d/2],[cx-w/2,fz],[cx+w/2,fz],[cx-dw/2,fz],[cx+dw/2,fz]]) box(g,.06,h+.1,.06,NAVY,px,(h+.1)/2,pz,.015);
  box(g,w,.05,.06,NAVY,cx,h+.08,fz,.015); if(back) box(g,w,.05,.06,NAVY,cx,h+.08,cz-d/2,.015);
  box(g,.06,.05,d,NAVY,cx-w/2,h+.08,cz,.015); box(g,.06,.05,d,NAVY,cx+w/2,h+.08,cz,.015);
  const pl=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.28),new THREE.MeshStandardMaterial({map:namePlateTex(name),roughness:.5})); pl.position.set(cx,h+.26,fz+.03); g.add(pl); }
for(const r of ROOMS) glassRoom(r[0],ROOMC[r[1]],r[2],r[1]==='B');
// boss corner
desk(office,-3.5,2.6,GOLD); box(office,.8,.02,.5,'#d4a843',-3.5,.768,2.55,.01); chair(office,-3.5,3.38,Math.PI);
box(office,1.5,.03,.04,GOLD,-3.5,.9,2.25,0);
const nameplate=box(office,.34,.07,.03,GOLD,-3.05,.8,2.35,.01);
// meeting room: glass + frame
{ const gm=new THREE.MeshPhysicalMaterial({color:'#b8e2ff',transparent:true,opacity:.28,roughness:.05,metalness:0,side:THREE.DoubleSide});
  const mr=new THREE.Group(); office.add(mr);
  const glass=(w,h,x,y,z,ry=0)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.04),gm); m.position.set(x,y,z); m.rotation.y=ry; mr.add(m); };
  glass(3.2,1.6,4.4,.9,.5); glass(2.6,1.6,2.8,.9,1.8,Math.PI/2);
  for(const [x,z] of [[2.8,.5],[2.8,3.1],[6.0,.5]]) box(mr,.07,1.7,.07,NAVY,x,.85,z,.02);
  box(mr,3.2,.06,.07,NAVY,4.4,1.72,.5,.02); box(mr,.07,.06,2.6,NAVY,2.8,1.72,1.8,.02);
  // table
  cyl(office,1.05,1.05,.07,'#f6f1e7',4.4,.74,1.8,40); cyl(office,.09,.12,.7,'#c8bda8',4.4,.37,1.8,12); cyl(office,.45,.5,.04,'#c8bda8',4.4,.03,1.8,24);
  box(office,.4,.01,.3,'#ffffff',4.15,.785,1.7,0).rotation.y=.3; cyl(office,.06,.05,.09,'#ef6fa8',4.65,.83,1.95,12);
  // meeting chairs seats
}
const TABLE=[4.4,1.8], SEATR=1.25;
const seatPos=i=>{ const a=Math.PI*.5 + i*(Math.PI*2/6) + .4; return {x:TABLE[0]+Math.cos(a)*SEATR, z:TABLE[1]+Math.sin(a)*SEATR, ry:Math.atan2(-Math.cos(a),-Math.sin(a))}; };
for(let i=0;i<6;i++){ const s=seatPos(i); const c=chair(office,s.x,s.z,s.ry+Math.PI); }
// TV in meeting room
box(office,1.3,.75,.05,'#1d2433',4.4,1.45,.62,.02); box(office,1.2,.65,.02,mat('#2e5fa8',{emissive:'#3b82f6',emissiveIntensity:.3}),4.4,1.45,.65,.01); 
// common areas: lounge, kitchen, reception
function sofa(x,z,ry,c1,c2){ const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; office.add(g);
  box(g,1.9,.32,.8,c1,0,.26,0,.1); box(g,1.9,.55,.2,c2,0,.6,-.32,.1); box(g,.2,.5,.8,c2,-.95,.4,0,.08); box(g,.2,.5,.8,c2,.95,.4,0,.08);
  box(g,.55,.14,.55,'#f0cf7a',-.4,.5,.05,.06).rotation.z=.1; box(g,.5,.14,.5,'#ef6fa8',.45,.5,.06,.06).rotation.z=-.1; return g; }
function armchair(x,z,ry,c1,c2){ const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; office.add(g);
  box(g,.85,.32,.8,c1,0,.26,0,.1); box(g,.85,.55,.2,c2,0,.6,-.32,.1); box(g,.18,.5,.8,c2,-.34,.4,0,.08); box(g,.18,.5,.8,c2,.34,.4,0,.08); return g; }
// lounge
sofa(-1.0,2.35,0,'#3a7be0','#2f66c4'); sofa(-1.0,4.05,Math.PI,'#25a89b','#1f9488'); armchair(0.75,3.2,-Math.PI/2,'#e0a92d','#c08d1f');
{ const t=new THREE.Group(); t.position.set(-1.0,0,3.2); office.add(t); cyl(t,.42,.42,.05,'#f6f1e7',0,.38,0,24); cyl(t,.06,.06,.36,'#c8bda8',0,.18,0,8); box(t,.3,.04,.2,'#8e5bd6',.05,.43,0,.01).rotation.y=.3; cyl(t,.04,.04,.07,'#ffffff',-.15,.45,.1,10); }
cyl(office,.05,.07,1.5,'#33415f',2.0,.75,4.35,8); sph(office,.16,'#fff3b0',2.0,1.6,4.35,1,1,1,{emissive:'#ffdf80',emissiveIntensity:.6});
// kitchen
box(office,.55,.9,2.4,'#dfe6f2',-8.15,.45,3.1,.03); box(office,.57,.05,2.42,NAVY,-8.15,.92,3.1,.02);
box(office,.5,.5,.4,'#2a2f3d',-8.15,1.19,2.3,.04); box(office,.08,.08,.02,'#e5534b',-8.0,1.25,2.42,.01);
cyl(office,.05,.04,.08,'#ffffff',-8.15,1.0,3.3,10); cyl(office,.05,.04,.08,'#ffffff',-8.15,1.0,3.5,10);
box(office,.65,1.6,.55,'#e8edf5',-7.5,.8,1.75,.04); box(office,.06,.5,.06,'#c9d2e2',-7.2,1.0,1.8,.01);
box(office,.4,.9,.3,'#dfe6f2',-7.6,.45,4.4,.03);
{ const t=new THREE.Group(); t.position.set(-6.2,0,3.2); office.add(t); cyl(t,.55,.55,.06,'#f6f1e7',0,.72,0,32); cyl(t,.07,.09,.7,'#c8bda8',0,.36,0,12); cyl(t,.3,.34,.04,'#c8bda8',0,.03,0,24); cyl(t,.09,.09,.02,'#6b4a2f',.15,.77,.1,12); cyl(t,.09,.09,.02,'#ffffff',-.12,.77,-.08,12); }
for(const [sx,sz] of [[-6.9,2.55],[-5.5,2.55],[-6.2,3.95]]){ cyl(office,.22,.22,.07,NAVY,sx,.5,sz,16); cyl(office,.05,.05,.45,'#2b2f3a',sx,.25,sz,8); }
{ const p=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.28),new THREE.MeshStandardMaterial({map:namePlateTex('المطبخ'),roughness:.5})); p.position.set(-8.46,1.9,3.1); p.rotation.y=Math.PI/2; office.add(p); }
// reception
box(office,1.7,.12,.7,'#f4efe6',6.9,.78,3.5,.03); box(office,1.7,.66,.12,NAVY,6.9,.39,3.82,.02); box(office,.12,.66,.7,NAVY,6.11,.39,3.5,.02); box(office,.12,.66,.7,NAVY,7.69,.39,3.5,.02);
box(office,.4,.3,.03,'#222a3a',6.6,1.05,3.55,.02); cyl(office,.06,.05,.09,'#ef6fa8',7.3,.9,3.45,12);
chair(office,6.9,4.3,Math.PI); chair(office,6.3,2.35,0); chair(office,7.5,2.35,0);
{ const p=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.28),new THREE.MeshStandardMaterial({map:namePlateTex('الاستقبال'),roughness:.5})); p.position.set(6.9,.5,3.9); office.add(p); }
plant(8.2,2.5,.9);
// whiteboard on left wall with real board titles
let wbTex; const wbCanvas=document.createElement('canvas'); wbCanvas.width=512; wbCanvas.height=320; wbTex=new THREE.CanvasTexture(wbCanvas); wbTex.colorSpace=THREE.SRGBColorSpace; wbTex.anisotropy=4;
{ const g=new THREE.Group(); g.position.set(5.9,1.5,1.8); g.rotation.y=-Math.PI/2; office.add(g);
  box(g,1.9,1.2,.06,'#c9d2e2',0,0,0,.03); const p=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.1),new THREE.MeshStandardMaterial({map:wbTex,roughness:.5})); p.position.z=.04; g.add(p); box(g,1.2,.04,.08,'#c9d2e2',0,-.64,.06,.01); box(g,.07,.95,.07,NAVY,-.8,-1.08,0,.01); box(g,.07,.95,.07,NAVY,.8,-1.08,0,.01); }
function drawBoard(){ const c=wbCanvas.getContext('2d'); c.fillStyle='#ffffff'; c.fillRect(0,0,512,320); c.fillStyle='#16295a'; c.font='bold 30px sans-serif'; c.direction='rtl'; c.textAlign='right'; c.fillText('خطة الفيديوهات',492,44);
  const cols={written:'#cfe0ff',filmed:'#ffe9a8',published:'#bdf1d6'}; const items=(DATA.board||[]).slice(0,5);
  items.forEach((it,i)=>{ const col=i%2, row=Math.floor(i/2); const x=262*(1-col)+12, y=64+row*84; c.fillStyle=cols[it.stage]||'#eee'; c.fillRect(x,y,236,72); c.fillStyle='#14233f'; c.font='bold 20px sans-serif'; c.textAlign='right'; const words=it.title; c.fillText(words.length>20?words.slice(0,20)+'…':words, x+224, y+30); c.font='16px sans-serif'; c.fillStyle='#51607e'; c.fillText((STAGES.find(s=>s[0]===it.stage)||[0,''])[1], x+224, y+58); }); wbTex.needsUpdate=true; }
// bookshelf & coffee on back wall
{ const g=new THREE.Group(); g.position.set(-2.6,0,4.4); g.rotation.y=Math.PI; office.add(g); box(g,1.3,1.9,.32,'#b98a5e',0,.95,0,.03);
  for(let r=0;r<4;r++){ box(g,1.2,.03,.3,'#9a6f46',0,.25+r*.45,.0,0); let x=-.55; for(let i=0;i<7;i++){ const w=.08+((i*7+r*3)%4)*.03, h=.28+((i*5+r)%3)*.05; box(g,w,h,.2,['#ef6fa8','#3a7be0','#e0a92d','#27b3a6','#8e5bd6','#e5534b','#ffffff'][(i+r*2)%7],x+w/2,.28+r*.45+h/2-.02,.03,.01); x+=w+.02; } } }

// plants
function plant(x,z,s=1){ const g=new THREE.Group(); g.position.set(x,0,z); g.scale.setScalar(s); office.add(g); cyl(g,.2,.15,.3,'#e8d9bf',0,.15,0,14); for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; sph(g,.2,i%2?'#3fa05a':'#56b96b',Math.cos(a)*.14,.55+(i%3)*.12,Math.sin(a)*.14,1,1.5,1); } }
plant(-4.6,0.9); plant(2.6,4.3,1.2); plant(-4.7,3.9,.9); plant(0.5,0.9,.8);
// entrance mat
box(office,1.2,.02,.7,'#2a4a86',6.9,.01,4.5,.01);

/* ================= CHARACTERS ================= */
function makeChar(color, hairColor, opts={}){
  const g=new THREE.Group(); const body=new THREE.Group(); g.add(body);
  const skin=opts.skin||'#f2c9a0';
  const shirt=mat(color);
  // torso
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.2,.28,6,16),shirt); torso.position.y=.62; torso.castShadow=true; body.add(torso);
  // collar
  if(opts.suit){ box(body,.14,.18,.02,'#ffffff',0,.72,.19,.01); box(body,.05,.2,.02,'#c0392b',0,.66,.2,.005); }
  // head
  const head=new THREE.Group(); head.position.y=1.1; body.add(head);
  const skull=new THREE.Mesh(new THREE.SphereGeometry(.3,28,22),mat(skin)); skull.scale.set(1.05,1,1); skull.castShadow=true; head.add(skull);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.325,28,22,0,Math.PI*2,0,Math.PI*.55),mat(hairColor)); hair.rotation.x=-.35; hair.position.set(0,.02,-.03); hair.scale.set(1.05,1.02,1.05); hair.castShadow=true; head.add(hair);
  // back hair (long)
  if(opts.long){ const bh=new THREE.Mesh(new THREE.SphereGeometry(.3,20,16),mat(hairColor)); bh.scale.set(1.05,1.1,.7); bh.position.set(0,-.1,-.12); bh.castShadow=true; head.add(bh); }
  if(opts.hijab){ }
  // face
  for(const sx of[-1,1]){ sph(head,.045,'#2a2230',sx*.11,.0,.285,1,1.25,.5); sph(head,.014,'#ffffff',sx*.11+.012,.02,.305); sph(head,.05,'#ff9f9a',sx*.19,-.09,.24,1,.6,.5,{transparent:true,opacity:.55}); }
  const smile=new THREE.Mesh(new THREE.TorusGeometry(.05,.012,6,14,Math.PI),mat('#8a3b3b')); smile.rotation.z=Math.PI; smile.position.set(0,-.1,.288); head.add(smile);
  // arms (pivot at shoulder)
  const arms=[]; for(const sx of[-1,1]){ const ap=new THREE.Group(); ap.position.set(sx*.25,.82,0); body.add(ap); const a=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.22,4,10),shirt); a.position.y=-.14; a.castShadow=true; ap.add(a); sph(ap,.07,skin,0,-.31,0); arms.push(ap); }
  // legs standing
  const legsS=new THREE.Group(); body.add(legsS); for(const sx of[-1,1]){ cyl(legsS,.075,.07,.36,'#2b3a5e',sx*.1,.18,0,10); box(legsS,.13,.07,.2,'#ffffff',sx*.1,.04,.04,.03); }
  // legs seated
  const legsT=new THREE.Group(); body.add(legsT); for(const sx of[-1,1]){ box(legsT,.14,.14,.34,'#2b3a5e',sx*.1,.33,.15,.06); cyl(legsT,.07,.065,.34,'#2b3a5e',sx*.1,.14,.31,10); box(legsT,.13,.07,.2,'#ffffff',sx*.1,.0,.35,.03); }
  g.userData={body,head,arms,legsS,legsT,pose:'stand'};
  setPose(g,'stand'); return g; }
function setPose(g,p){ const u=g.userData; u.pose=p; u.legsS.visible=p!=='sit'; u.legsT.visible=p==='sit'; u.body.position.y = p==='sit'?.09:.33; }
const CH={}; // by agent id
const labels=document.getElementById('labels');
function makeLabel(id){ const d=document.createElement('a'); d.className='pill'; d.target='_blank'; d.rel='noopener'; d.innerHTML='<i></i><span class="n"></span><em class="dp"></em><small></small>'; labels.appendChild(d); return d; }
for(const a of AGENTS){ const g=makeChar(a.color,a.hair,{long:a.g==='f'}); office.add(g); CH[a.id]={g,a,pos:new THREE.Vector3(a.seat[0],0,a.seat[1]),path:[],target:null,pose:'sit',face:Math.PI,label:makeLabel(a.id),state:null,seatIdx:0}; g.position.copy(CH[a.id].pos); g.rotation.y=Math.PI; setPose(g,'sit'); }
// Mohamed (boss), always at his desk
const boss=makeChar('#1c2740','#1a1514',{suit:true,skin:'#e7b88a'}); boss.position.set(-3.5,0,3.38); boss.rotation.y=Math.PI; setPose(boss,'sit'); office.add(boss);
const bossLabel=makeLabel('boss'); bossLabel.querySelector('i').style.background='#d4a843'; bossLabel.querySelector('.n').textContent='ME'; bossLabel.querySelector('small').textContent='المدير';

const COFFEE=[[-6.9,2.6],[-5.5,2.6],[-6.2,3.95]]; const BOSS_SPOTS=[[-4.5,3.1],[-2.5,3.1],[-4.3,2.2],[-2.7,2.2],[-3.5,1.9]];
const AISLE=[0.4,1.2];
function destFor(id,ev,idxInGroup){
  if(ev.state==='meeting'||ev.place==='table'){ const s=seatPos(CH[id].meetIdx??0); return {x:s.x,z:s.z,pose:'sit',face:s.ry}; }
  if(ev.place==='mohamed'){ const p=BOSS_SPOTS[idxInGroup%BOSS_SPOTS.length]; return {x:p[0],z:p[1],pose:'stand',face:Math.atan2(-3.5-p[0],3.38-p[1])}; }
  if(ev.state==='waiting'){ const p=COFFEE[idxInGroup%COFFEE.length]; return {x:p[0],z:p[1],pose:'stand',face:Math.PI*.9}; }
  const a=CH[id].a; return {x:a.seat[0],z:a.seat[1],pose:'sit',face:Math.PI};
}
function applyState(initial){
  let meet=0, mo=0, wc=0;
  for(const a of AGENTS){
    const c=CH[a.id], ev=latest(a.id); c.ev=ev;
    if(ev.state==='meeting'||ev.place==='table') c.meetIdx=meet++;
    const grp = ev.place==='mohamed'?mo++:(ev.state==='waiting'?wc++:0);
    const d=destFor(a.id,ev,grp); const key=[d.x.toFixed(2),d.z.toFixed(2)].join();
    if(c.destKey!==key){ c.destKey=key; c.dest=d; 
      const cur=c.pos, atDesk=Math.hypot(cur.x-a.seat[0],cur.z-a.seat[1])<.1;
      const path=[]; if(c.pose==='sit'&&(d.x!==a.seat[0]||d.z!==a.seat[1])||atDesk){ path.push([a.seat[0], a.seat[1]+.7]); if(a.door) path.push(a.door); } path.push(AISLE); path.push([d.x,d.z]);
      if(d.pose==='sit'&&Math.hypot(d.x-a.seat[0],d.z-a.seat[1])<.1){ path.length=0; if(!atDesk){ path.push(AISLE); if(a.door) path.push(a.door); } path.push([a.seat[0],a.seat[1]+.7]); path.push([d.x,d.z]); }
      c.path=path.map(p=>new THREE.Vector3(p[0],0,p[1]));
      if(c.path.length && !(c.pose==='stand'&&false)) { if(c.pose==='sit'){ setPose(c.g,'stand'); c.pose='stand'; } }
    }
    const L=c.label; L.querySelector('i').style.background=STATE[ev.state].c; L.querySelector('.n').textContent=a.name; L.querySelector('.dp').textContent=DEPT[a.id]||''; L.querySelector('small').textContent=ev.text||'';
  }
  document.getElementById('status').innerHTML=(DATA.meta.status||'')+(DATA.meta.sample?'<span class="badge">بيانات تجريبية</span>':ageBadge());
  drawBoard(); renderTeam(); renderBoard(); renderLog(); renderTop(); renderStocks(); renderRecs(); renderAnalysis(); renderMore();
}
const clock=new THREE.Clock(); const SPEED=1.7; let time=0;
function updateChars(dt){ time+=dt;
  for(const id in CH){ const c=CH[id], g=c.g, u=g.userData; let moving=false;
    if(c.path.length){ const t=c.path[0]; const dx=t.x-c.pos.x, dz=t.z-c.pos.z, d=Math.hypot(dx,dz); const st=SPEED*dt;
      if(d<=st){ c.pos.x=t.x; c.pos.z=t.z; c.path.shift(); if(!c.path.length) arrive(c); } else { c.pos.x+=dx/d*st; c.pos.z+=dz/d*st; const ty=Math.atan2(dx,dz); let df=ty-g.rotation.y; df=Math.atan2(Math.sin(df),Math.cos(df)); g.rotation.y+=df*Math.min(1,dt*10); moving=true; } }
    else { let df=c.dest.face-g.rotation.y; df=Math.atan2(Math.sin(df),Math.cos(df)); g.rotation.y+=df*Math.min(1,dt*8); }
    g.position.x=c.pos.x; g.position.z=c.pos.z;
    const ph=time*10+id.length;
    if(moving){ u.body.position.y=.33+Math.abs(Math.sin(ph))*.05; u.arms[0].rotation.x=Math.sin(ph)*.7; u.arms[1].rotation.x=-Math.sin(ph)*.7; u.legsS.children.forEach((m,i)=>{ if(m.isMesh) m.rotation.x=Math.sin(ph+(i>1?Math.PI:0))*.0; }); }
    else if(c.pose==='sit'){ const working=c.ev&&c.ev.state==='working'; u.body.position.y=.09+Math.sin(time*1.8+id.length)*.008; u.arms[0].rotation.x=-1.25+(working?Math.sin(time*14+1)*.12:0); u.arms[1].rotation.x=-1.25+(working?Math.sin(time*14)*.12:0); u.head.rotation.x=working?Math.sin(time*1.3)*.04:0; }
    else { u.body.position.y=.33+Math.sin(time*2+id.length)*.01; u.arms[0].rotation.x=Math.sin(time*1.5)*.06; u.arms[1].rotation.x=-Math.sin(time*1.5)*.06; }
  }
  // boss subtle typing
  const bu=boss.userData; bu.arms[0].rotation.x=-1.25+Math.sin(time*9)*.08; bu.arms[1].rotation.x=-1.25+Math.sin(time*9+1)*.08; bu.body.position.y=.09+Math.sin(time*1.6)*.008;
}
function arrive(c){ const d=c.dest; setPose(c.g,d.pose); c.pose=d.pose; if(d.pose==='sit') c.g.userData.body.position.y=.09; }

/* ================= UI ================= */
/* ===== EGX report company: stocks tab ===== */
function myStockActs(){ try{ return JSON.parse(localStorage.getItem('stockActs')||'[]'); }catch(e){ return []; } }
async function sendStock(action,ticker,extra){
  const r=await fetch(ASK_URL,{method:'POST',headers:{Title:'office-stock'},body:JSON.stringify(Object.assign({type:'stock',action,ticker,ts:new Date().toISOString()},extra||{}))});
  if(!r.ok) throw 0; }

/* ===== التوصيات والتحليل ===== */
let ANALYSIS=null;
const escH=s=>String(s==null?'':s).replace(/</g,'&lt;');
function stanceStyle(t){ t=String(t||''); if(t.includes('شراء')) return 'background:#124a35;color:#8ff0c2'; if(t.includes('بيع')||t.includes('تجنب')) return 'background:#4a1f22;color:#ffb0a8'; return 'background:#4a3a10;color:#f0cf7a'; }
function indCell(label,value,status,stColor){
  return `<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 8px"><div style="color:#9fb0cf;font-size:10.5px">${label}</div><div dir="ltr" style="font-weight:700;font-size:13px;margin-top:1px;text-align:right">${value}</div>${status?`<div style="font-size:10.5px;color:${stColor||'#9fb0cf'};margin-top:1px">${status}</div>`:''}</div>`;
}
function rsiStat(v){ if(v==null) return ['','#9fb0cf']; if(v>=70) return ['تشبع شرائي','#ffb0a8']; if(v<=30) return ['تشبع بيعي','#8ff0c2']; return ['محايد','#9fb0cf']; }
function chip(x,kind){ const c=kind==='sup'?'background:#0f3a2c;color:#8ff0c2;border:1px solid #1d5c43':'background:#3d1a1e;color:#ffb0a8;border:1px solid #6b2a30'; return `<span dir="ltr" style="${c};border-radius:99px;padding:2px 9px;font-size:11.5px;font-weight:600">${x}</span>`; }
function stockCard(x){
  const ind=x.indicators||{};
  const macdDir=ind.MACD?(ind.MACD.dir==='bullish'?['شرائي','#8ff0c2']:['هابط','#ffb0a8']):['','#9fb0cf'];
  const [rsiT,rsiC]=rsiStat(ind.RSI14);
  const tw=takeaway(x);
  const trend=x.trend_60d==='up'?['صاعد','#8ff0c2']:x.trend_60d==='down'?['هابط','#ffb0a8']:['عرضي','#f0cf7a'];
  const scoreCol=(x.score||0)>=5?'#8ff0c2':(x.score||0)>=3.5?'#f0cf7a':'#ffb0a8';
  const stats=`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px">`
    +`<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 4px;text-align:center"><div style="color:#9fb0cf;font-size:10.5px">الإقفال</div><div dir="ltr" style="font-weight:700;font-size:14px">${x.close??'-'}</div><div style="color:#9fb0cf;font-size:9px;margin-top:2px">${priceNote()}</div></div>`
    +`<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 4px;text-align:center"><div style="color:#9fb0cf;font-size:10.5px">التقييم</div><div dir="ltr" style="font-weight:700;font-size:14px;color:${scoreCol}">${x.score!=null?x.score+'/10':'-'}</div></div>`
    +`<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 4px;text-align:center"><div style="color:#9fb0cf;font-size:10.5px">الترند ٦٠ يوم</div><div style="font-weight:700;font-size:13px;color:${trend[1]};margin-top:2px">${trend[0]}</div>${spark60(x.ticker)}</div>`
    +`</div>`;
  const grid=`<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:6px">`
    +indCell('RSI (14)', ind.RSI14??'-', rsiT, rsiC)
    +indCell('MACD', ind.MACD?ind.MACD.value:'-', macdDir[0], macdDir[1])
    +indCell('Stochastic %K/%D', ind.Stoch?(ind.Stoch.K+' / '+ind.Stoch.D):'-', ind.Stoch&&ind.Stoch.K>=80?'تشبع شرائي':'', ind.Stoch&&ind.Stoch.K>=80?'#ffb0a8':'#9fb0cf')
    +`<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 8px"><div style="color:#9fb0cf;font-size:10.5px">الخلاصة</div><div style="font-weight:700;font-size:12px;margin-top:3px;line-height:1.5;color:${tw[1]}">${tw[0]}</div></div>`
    +`</div>`;
  const sr=`<div style="margin-top:8px;display:flex;flex-direction:column;gap:5px">`
    +`<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap"><span style="color:#9fb0cf;font-size:11px;min-width:46px">الدعم</span>${(x.support||[]).slice().sort((a,b)=>b-a).map(v=>chip(v,'sup')).join('')||'<span class="rl">-</span>'}</div>`
    +`<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap"><span style="color:#9fb0cf;font-size:11px;min-width:46px">المقاومة</span>${(x.resistance||[]).slice().sort((a,b)=>a-b).map(v=>chip(v,'res')).join('')||'<span class="rl">-</span>'}</div>`
    +`</div>`;
  const lines=(x.analysis_ar&&x.analysis_ar.length)?`<details style="margin-top:8px"><summary style="cursor:pointer;color:#f0cf7a;font-size:12px">تفاصيل التحليل</summary><div style="margin-top:5px;display:flex;flex-direction:column;gap:4px">${x.analysis_ar.map(t=>`<div class="wk" style="font-size:12px;line-height:1.7">${escH(t)}</div>`).join('')}</div></details>`:'';
  const tv=x.tradingview?`<a href="${escH(x.tradingview)}" target="_blank" rel="noopener" style="display:inline-block;margin-top:8px;color:#0b1b3a;background:#d4a843;border-radius:99px;padding:5px 14px;font-size:11.5px;font-weight:700;text-decoration:none">الشارت على TradingView</a>`:'';
  return `<div class="card" style="padding:12px">`
    +`<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">`
    +`<span class="sb" style="${stanceStyle(x.stance)};flex-shrink:0">${escH((x.stance||'').replace(/\s*\(.*?\)\s*/g,''))}</span>`
    +`<div style="flex:1;min-width:110px"><b dir="ltr" style="font-size:15px">${escH(x.ticker)}</b> <span class="rl" style="font-size:12px">${escH(x.name_ar||'')}</span></div>`
    +`</div>${stats}${grid}${sr}${lines}${tv}</div>`;
}
function trend7(t){
  const arr=((DATA&&DATA.stocks&&DATA.stocks.closes_7d)||{})[t]||[];
  if(arr.length<2) return {lbl:'لسه بتتجمّع',col:'#9fb0cf',sub:arr.length+'/2 يوم'};
  const first=arr[0][1], last=arr[arr.length-1][1];
  if(!first||!last) return {lbl:'-',col:'#9fb0cf',sub:''};
  const pct=(last-first)/first*100;
  const r=pct>1?{lbl:'صاعد',col:'#8ff0c2'}:pct<-1?{lbl:'هابط',col:'#ffb0a8'}:{lbl:'عرضي',col:'#f0cf7a'};
  r.sub=(pct>0?'+':'')+pct.toFixed(1)+'% · '+arr.length+' أيام';
  return r;
}
function spark7(t){
  const arr=((DATA&&DATA.stocks&&DATA.stocks.closes_7d)||{})[t]||[];
  if(arr.length<2) return '';
  const vs=arr.map(p=>p[1]);
  const mn=Math.min(...vs), mx=Math.max(...vs), rg=(mx-mn)||1;
  const pts=vs.map((v,i)=>((i/(vs.length-1))*88).toFixed(1)+','+(20-((v-mn)/rg)*18).toFixed(1)).join(' ');
  const up=vs[vs.length-1]>=vs[0];
  return `<svg width="90" height="22" viewBox="0 0 90 22" style="display:block;margin:4px auto 0"><polyline points="${pts}" fill="none" stroke="${up?'#8ff0c2':'#ffb0a8'}" stroke-width="1.6"/></svg>`;
}
function spark60(t){
  const arr=((DATA&&DATA.stocks&&DATA.stocks.closes_60d)||{})[t]||[];
  if(arr.length<20) return '';
  const vs=arr.map(p=>p[1]);
  const mn=Math.min(...vs), mx=Math.max(...vs), rg=(mx-mn)||1;
  const pts=vs.map((v,i)=>((i/(vs.length-1))*88).toFixed(1)+','+(20-((v-mn)/rg)*18).toFixed(1)).join(' ');
  const up=vs[vs.length-1]>=vs[0];
  return `<svg width="90" height="22" viewBox="0 0 90 22" style="display:block;margin:4px auto 0"><polyline points="${pts}" fill="none" stroke="${up?'#8ff0c2':'#ffb0a8'}" stroke-width="1.6"/></svg>`;
}
function watchCells(w){
  const t7w=trend7(w.stock);
  const an=((typeof ANALYSIS!=='undefined'&&ANALYSIS&&ANALYSIS.stocks)||[]).find(s=>s.ticker===w.stock);
  let tw;
  if(an&&typeof takeaway==='function') tw=takeaway(an);
  else{
    const arr=((DATA&&DATA.stocks&&DATA.stocks.closes_7d)||{})[w.stock]||[];
    if(arr.length>=2){
      const f=arr[0][1], l=arr[arr.length-1][1], p=(l-f)/f*100;
      const dir=p>1?'صاعد ':p<-1?'هابط ':'عرضي ';
      tw=[dir+Math.abs(p).toFixed(1)+'% في آخر '+arr.length+' جلسات', p>1?'#8ff0c2':p<-1?'#ffb0a8':'#f0cf7a'];
    } else tw=['لسه بتتجمّع','#9fb0cf'];
  }
  return `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:8px">`
   +`<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 4px;text-align:center"><div style="color:#9fb0cf;font-size:10.5px">الترند ٧ أيام</div><div style="font-weight:700;font-size:13px;color:${t7w.col};margin-top:2px">${t7w.lbl}</div><div dir="ltr" style="color:#9fb0cf;font-size:9px;margin-top:2px">${t7w.sub}</div>${spark7(w.stock)}</div>`
   +`<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 8px"><div style="color:#9fb0cf;font-size:10.5px">الخلاصة</div><div style="font-weight:700;font-size:12px;margin-top:3px;line-height:1.5;color:${tw[1]}">${tw[0]}</div></div>`
   +`</div>`;
}
function takeaway(x){
  const ind=x.indicators||{}; const rsi=ind.RSI14; const macdBull=!!(ind.MACD&&ind.MACD.dir==='bullish');
  const k=ind.Stoch&&ind.Stoch.K; const close=x.close;
  const sup=(x.support||[]).slice().sort((a,b)=>b-a);
  const res=(x.resistance||[]).slice().sort((a,b)=>a-b);
  const nearSup=close!=null&&sup.length&&close<=sup[0]*1.03;
  const nearRes=close!=null&&res.length&&close>=res[0]*0.97;
  if(rsi!=null&&rsi<=30) return ['تشبع بيعي'+(nearSup?' قرب دعم':'')+'، ممكن ارتداد','#8ff0c2'];
  if(rsi!=null&&rsi>=70) return ['تشبع شرائي'+(nearRes?' قرب مقاومة':'')+'، حذر من جني أرباح','#ffb0a8'];
  if(nearSup) return [macdBull?'زخم إيجابي قرب دعم قوي':'زخم ضعيف قرب دعم قوي', macdBull?'#8ff0c2':'#f0cf7a'];
  if(nearRes) return [macdBull?'زخم إيجابي بيختبر مقاومة':'زخم ضعيف تحت مقاومة', macdBull?'#8ff0c2':'#ffb0a8'];
  if(k!=null&&k<=20) return ['تشبع بيعي، ممكن ارتداد','#8ff0c2'];
  if(k!=null&&k>=80) return ['تشبع شرائي، حذر من جني أرباح','#ffb0a8'];
  if(macdBull) return ['زخم إيجابي، الاتجاه معاك','#8ff0c2'];
  const sc=x.score||0;
  if(sc>=5) return ['القراءة إيجابية إجمالًا','#8ff0c2'];
  if(sc>=3.5) return ['محايد، متابعة فقط','#f0cf7a'];
  return ['زخم ضعيف، الأفضل الحذر','#ffb0a8'];
}
function posAnalysis(x){
  const ind=x.indicators||{};
  const macdDir=ind.MACD?(ind.MACD.dir==='bullish'?['شرائي','#8ff0c2']:['هابط','#ffb0a8']):['','#9fb0cf'];
  const [rsiT,rsiC]=rsiStat(ind.RSI14);
  const trend=x.trend_60d==='up'?['صاعد','#8ff0c2']:x.trend_60d==='down'?['هابط','#ffb0a8']:['عرضي','#f0cf7a'];
  const t7=trend7(x.ticker);
  const tw=takeaway(x);
  const scoreCol=(x.score||0)>=5?'#8ff0c2':(x.score||0)>=3.5?'#f0cf7a':'#ffb0a8';
  return `<div style="margin-top:10px;border-top:1px solid #1b3466;padding-top:8px"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span style="color:#f0cf7a;font-weight:700;font-size:12.5px">التحليل الفني</span><span class="sb" style="${stanceStyle(x.stance)}">${escH((x.stance||'').replace(/\s*\(.*?\)\s*/g,''))}</span></div>`
    +`<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:8px">`
    +`<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 4px;text-align:center"><div style="color:#9fb0cf;font-size:10.5px">الإقفال</div><div dir="ltr" style="font-weight:700;font-size:14px">${x.close??'-'}</div><div style="color:#9fb0cf;font-size:9px;margin-top:2px">${priceNote()}</div></div>`
    +`<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 4px;text-align:center"><div style="color:#9fb0cf;font-size:10.5px">التقييم</div><div dir="ltr" style="font-weight:700;font-size:14px;color:${scoreCol}">${x.score!=null?x.score+'/10':'-'}</div></div>`
    +`<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 4px;text-align:center"><div style="color:#9fb0cf;font-size:10.5px">الترند ٦٠ يوم</div><div style="font-weight:700;font-size:13px;color:${trend[1]};margin-top:2px">${trend[0]}</div>${spark60(x.ticker)}</div>`
    +`<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 4px;text-align:center"><div style="color:#9fb0cf;font-size:10.5px">الترند ٧ أيام</div><div style="font-weight:700;font-size:13px;color:${t7.col};margin-top:2px">${t7.lbl}</div><div dir="ltr" style="color:#9fb0cf;font-size:9px;margin-top:2px">${t7.sub}</div>${spark7(x.ticker)}</div>`
    +`</div>`
    +`<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:6px">`
    +indCell('RSI (14)', ind.RSI14??'-', rsiT, rsiC)
    +indCell('MACD', ind.MACD?ind.MACD.value:'-', macdDir[0], macdDir[1])
    +indCell('Stochastic %K/%D', ind.Stoch?(ind.Stoch.K+' / '+ind.Stoch.D):'-', ind.Stoch&&ind.Stoch.K>=80?'تشبع شرائي':'', ind.Stoch&&ind.Stoch.K>=80?'#ffb0a8':'#9fb0cf')
    +`<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 8px"><div style="color:#9fb0cf;font-size:10.5px">الخلاصة</div><div style="font-weight:700;font-size:12px;margin-top:3px;line-height:1.5;color:${tw[1]}">${tw[0]}</div></div>`
    +`</div>`
    +`<div style="margin-top:8px;display:flex;flex-direction:column;gap:5px">`
    +`<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap"><span style="color:#9fb0cf;font-size:11px;min-width:46px">الدعم</span>${(x.support||[]).slice().sort((a,b)=>b-a).map(v=>chip(v,'sup')).join('')||'<span class="rl">-</span>'}</div>`
    +`<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap"><span style="color:#9fb0cf;font-size:11px;min-width:46px">المقاومة</span>${(x.resistance||[]).slice().sort((a,b)=>a-b).map(v=>chip(v,'res')).join('')||'<span class="rl">-</span>'}</div>`
    +`</div>`
    +(x.tradingview?`<a href="${escH(x.tradingview)}" target="_blank" rel="noopener" style="display:inline-block;margin-top:8px;color:#0b1b3a;background:#d4a843;border-radius:99px;padding:5px 14px;font-size:11.5px;font-weight:700;text-decoration:none">الشارت على TradingView</a>`:'')
    +`</div>`;
}
function recLvls(x){
  const a=((x.analysis_ar||[]).join(' ')||'');
  const num=v=>String(v||'').replace(/[^\d.]/g,'').replace(/\.+$/,'');
  const e=a.match(/منطقة\s*دخول\s*([\d.]+)\s*[-–—]\s*([\d.]+)/);
  const s2=a.match(/وقف\s*الخسارة\s*تحت\s*([\d.]+)/);
  const t=a.match(/الأهداف\s*([\d.]+)\s*ثم\s*([\d.]+)/);
  if(!e||!s2) return null;
  return {e1:num(e[1]),e2:num(e[2]),stop:num(s2[1]),t1:t?num(t[1]):'',t2:t?num(t[2]):''};
}
function recCard(x){
  const trend=x.trend_60d==='up'?['صاعد','#8ff0c2']:x.trend_60d==='down'?['هابط','#ffb0a8']:['عرضي','#f0cf7a'];
  const scoreCol=(x.score||0)>=5?'#8ff0c2':(x.score||0)>=3.5?'#f0cf7a':'#ffb0a8';
  const L=recLvls(x);
  const rsi=(x.indicators&&x.indicators.RSI14!=null)?x.indicators.RSI14:null;
  const box=(k,v,col)=>`<div style="background:#111725;border:1px solid #232B3A;border-radius:9px;padding:7px 4px;text-align:center"><div style="color:#8A94A6;font-size:9.5px">${k}</div><div dir="ltr" style="font-weight:800;font-size:13px;margin-top:2px${col?';color:'+col:''}">${v}</div></div>`;
  const why=[trend[0]+' ٦٠ يوم',(x.score!=null?'تقييم '+x.score+'/10':''),(rsi!=null?'RSI '+rsi:'')].filter(Boolean).join(' · ');
  let det='';
  det+=mtbl('بيانات',[['الإقفال',x.close??'-'],['التقييم',x.score!=null?x.score+'/10':'-'],['الترند ٦٠ يوم',trend[0],'rtl']]);
  if(L) det+=mtbl('المستويات',[['منطقة الدخول',L.e1+'–'+L.e2],['الوقف',L.stop],['هدف ١',L.t1||'-'],['هدف ٢',L.t2||'-']]);
  const ar=(x.analysis_ar||[]).filter(Boolean);
  if(ar.length) det+='<div class="mt"><div class="mt-h">التحليل</div><div style="padding:9px 10px;font-size:11.5px;line-height:1.6;color:#C9D2E2">'+ar.map(t=>escH(t)).join('<br><br>')+'</div></div>';
  return `<div class="card" style="padding:12px">`
    +`<div data-rc="${escH(x.ticker)}" style="display:flex;align-items:center;justify-content:space-between;gap:8px">`
    +`<div style="min-width:0"><b dir="ltr" style="font-size:17px">${escH(x.ticker)}</b><div class="rl" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escH(x.name_ar||'')}</div></div>`
    +`<span class="sb" style="${stanceStyle(x.stance)};flex-shrink:0">${escH((x.stance||'').replace(/\s*\(.*?\)\s*/g,''))}${x.score!=null?' · '+x.score+'/10':''}</span>`
    +`</div>`
    +`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px">`
    +box('دخول',L?(L.e1+'–'+L.e2):(x.close??'-'),'')
    +box('وقف',L?L.stop:'-','#ffb0a8')
    +box('هدف',L?(L.t1||'-'):'-','#8ff0c2')
    +`</div>`
    +(L?`<button data-rcsz="${escH(x.ticker)}" style="border:0;margin-top:8px;padding:6px 14px;font-size:12px;font-weight:700;border-radius:9px;background:#1b3466;color:#f0cf7a">حاسبة الصفقة</button>`:'')
    +`<div class="rl" style="font-size:11px;margin-top:8px">${escH(why)} · اضغط للتفاصيل</div>`
    +`<div class="odet" id="rcd-${escH(x.ticker)}">${det}</div>`
    +`</div>`;
}
function anlSec(t,n){ return `<div style="display:flex;align-items:center;gap:8px;margin:14px 2px 8px"><span style="color:#f0cf7a;font-weight:700;font-size:14px">${t}</span><span style="background:#1b3466;color:#9fb0cf;border-radius:99px;padding:1px 9px;font-size:11px">${n}</span><span style="flex:1;height:1px;background:#1b3466"></span></div>`; }
function renderRecs(){
  const el=document.getElementById('v-recs'); if(!el) return;
  if(!ANALYSIS||!ANALYSIS.stocks){ el.innerHTML=emptyMsg('التوصيات بتتحدّث هنا يوميًا مع التقرير'); return; }
  const picks=ANALYSIS.stocks.filter(x=>x.role==='pick');
  const holds=ANALYSIS.stocks.filter(x=>x.role==='holding');
  let h=`<div class="card" style="padding:10px 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="color:#f0cf7a;font-weight:700;font-size:13px">تقرير ${escH(ANALYSIS.report_date||'')}</span><span class="rl" style="font-size:12px">${picks.length} توصيات جديدة</span></div>`;
  h+=anlSec('التوصيات المختارة',picks.length)+picks.map(recCard).join('');
  const tr=(ANALYSIS.tracker_summary||[]).filter(r=>(r.status||'')!=='انتهى');
  if(tr.length){
    h+=anlSec('شيت التوصيات',tr.length);
    const d2=x=>{ const m=String(x||'').match(/^(\d{4})-(\d{2})-(\d{2})/); return m?m[3]+'/'+m[2]:escH(x||'-'); };
    h+='<div class="card" style="padding:8px"><table style="width:100%;border-collapse:collapse;font-size:12px">'
      +'<tr><th style="text-align:right;color:#f0cf7a;padding:6px 6px;border-bottom:1px solid #1b3466">السهم</th><th style="text-align:right;color:#f0cf7a;padding:6px 6px;border-bottom:1px solid #1b3466">أول ترشيح</th><th style="text-align:right;color:#f0cf7a;padding:6px 6px;border-bottom:1px solid #1b3466">سعر الترشيح</th><th style="text-align:right;color:#f0cf7a;padding:6px 6px;border-bottom:1px solid #1b3466">آخر سعر</th><th style="text-align:right;color:#f0cf7a;padding:6px 6px;border-bottom:1px solid #1b3466">التغير</th><th style="text-align:right;color:#f0cf7a;padding:6px 6px;border-bottom:1px solid #1b3466">الحالة</th></tr>';
    let i=0;
    for(const r of tr){
      const bg=(i++%2)?'background:#0e1e3d;':'';
      const ch=parseFloat(r.change_pct||'0');
      const chCol=ch>0?'#8ff0c2':ch<0?'#ffb0a8':'#9fb0cf';
      const chTxt=(ch>0?'+':'')+(r.change_pct||'0')+'%';
      h+=`<tr style="${bg}"><td dir="ltr" style="padding:6px;font-weight:700">${escH(r.ticker)}</td><td dir="ltr" style="padding:6px;text-align:right;white-space:nowrap">${d2(r.first_pick_date)}</td><td dir="ltr" style="padding:6px;text-align:right">${escH(r.first_pick_price||'-')}</td><td dir="ltr" style="padding:6px;text-align:right">${escH(r.last_price||'-')}</td><td dir="ltr" style="padding:6px;text-align:right;color:${chCol};font-weight:700;white-space:nowrap">${chTxt}</td><td style="padding:6px"><span class="sb" style="${stanceStyle(r.current_stance||r.status||'')}">${escH(r.current_stance||r.status||'')}</span></td></tr>`;
    }
    h+='</table><div class="rl" style="font-size:11px;margin-top:8px;text-align:center">عمود «آخر سعر» = '+priceNote()+'</div></div>';
  }
  el.innerHTML=h;
  el.querySelectorAll('[data-rcsz]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); const x=(ANALYSIS.stocks||[]).find(s=>s.ticker===b.dataset.rcsz); const L=x&&recLvls(x); if(!L) return; SZ_PREFILL={t:x.ticker,e1:L.e1,stop:L.stop,t1:L.t1,close:x.close}; STK_TAB='sizer'; navGo('stocks'); });
  el.querySelectorAll('[data-rc]').forEach(r=>r.onclick=()=>{ const d=document.getElementById('rcd-'+r.dataset.rc); if(d) d.classList.toggle('on'); });
}
function renderAnalysis(){
  const el=document.getElementById('v-analysis'); if(!el) return;
  if(!ANALYSIS||!ANALYSIS.stocks){ el.innerHTML=emptyMsg('التحليل بيتحدّث هنا يوميًا مع التقرير'); return; }
  const picks=ANALYSIS.stocks.filter(x=>x.role==='pick');
  const holds=ANALYSIS.stocks.filter(x=>x.role==='holding');
  let h=`<div class="card" style="padding:10px 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="color:#f0cf7a;font-weight:700;font-size:13px">تحليل تقرير ${escH(ANALYSIS.report_date||'')}</span><span class="rl" style="font-size:12px">المؤشرات والدعم والمقاومة لكل سهم</span></div>`;
  h+=anlSec('التوصيات المختارة',picks.length)+picks.map(stockCard).join('');
  h+=anlSec('أسهم المحفظة',holds.length)+holds.map(stockCard).join('');
  el.innerHTML=h;
}
let STK_TAB='dash'; let STK_UNLOCK=false; let SZ_PREFILL=null;
const b64d=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
async function stkKey(pw,salt,iter){const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);}
async function stkDecrypt(p,pw){const key=await stkKey(pw,b64d(p.salt),p.iter);const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(p.iv)},key,b64d(p.ct));return JSON.parse(new TextDecoder().decode(pt));}
let HIST_FILTER='';
const STK_TABS=[['dash','اللوحة'],['open','المراكز المفتوحة'],['hist','سجل الصفقات'],['watch','المراقبة'],['sizer','الحاسبة'],['port','المحفظة'],['set','الإعدادات']];
const fx=(v,d=2)=>v==null||v===''?'-':(typeof v==='number'?v.toLocaleString('en-US',{maximumFractionDigits:d}):v);
const pc=v=>v==null||v===''?'-':(v*100).toFixed(1)+'%';
const MASK='<span class="rl">مخفي للخصوصية</span>';
const ALERT_AR={'AT/BELOW STOP':'السعر عند/تحت الوقف','RISK>LIMIT':'المخاطرة أعلى من الحد','TIME STOP':'وقف زمني: صفقة أسبوعية مفتوحة أكتر من ١٤ يوم','CHECK TARGET':'راجع الهدف','LOW R:R':'العائد مقابل المخاطرة أقل من الحد'};
const FLAG_AR={'OVERSIZED':'حجم أكبر من المسموح','TARGET HIT':'ضرب الهدف','NEAR TARGET':'قريب من الهدف','STOP HIT':'ضرب الوقف','NEAR STOP':'قريب من الوقف'};
const arTok=(s,map)=>{ if(!s) return ''; const out=[]; let rest=' '+s+' '; for(const k of Object.keys(map).sort((a,b)=>b.length-a.length)){ if(rest.includes(' '+k+' ')){ out.push(map[k]); rest=rest.split(' '+k+' ').join('  '); } } return out.join(' · ')||s; };
const intra=()=>{ try{ const i=(typeof DATA!=="undefined"&&DATA.stocks&&DATA.stocks.intraday)||null; if(!i||!i.ts) return null; const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'}); if(i.date!==today) return null; return {t:i.ts.slice(11,16)}; }catch(e){ return null; } };
const priceNote=()=>{ const d=(ANALYSIS&&ANALYSIS.report_date)||(typeof DATA!=="undefined"&&DATA.stocks&&DATA.stocks.prices_date)||''; const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d); return m?'إغلاق '+m[3]+'/'+m[2]+' · 2:30 م':''; };
const chipPct=v=>v==null?'':`<div style="display:flex;justify-content:flex-end;margin:-1px 0 3px"><span dir="ltr" style="background:${v>0?'rgba(60,180,120,.16)':v<0?'rgba(200,80,80,.16)':'#1b3466'};color:${v>0?'#8ff0c2':v<0?'#ffb0a8':'#9fb0cf'};border-radius:99px;padding:1px 10px;font-size:11px;font-weight:700">${pc(v)}</span></div>`;
const kv=(k,v)=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0;font-size:13px"><span class="rl">${k}</span><b style="direction:ltr">${v}</b></div>`;
const tbl=(rows,cols)=>'<div style="overflow-x:auto;direction:ltr"><table style="width:100%;border-collapse:collapse;font-size:11.5px;direction:ltr;text-align:left;table-layout:auto"><tr>'+cols.map(c=>`<th style="color:var(--mut);padding:4px 5px;border-bottom:1px solid var(--navy3);font-weight:400">${c[0]}</th>`).join('')+'</tr>'+rows.map(r=>'<tr>'+cols.map(c=>`<td style="padding:4px 5px;border-bottom:1px solid var(--navy3)">${c[1](r)}</td>`).join('')+'</tr>').join('')+'</table></div>';

/* ===== طابور «محتاج قرار» ===== */
const EXIT_AR={'Target reached':'وصل الهدف','Stop hit':'ضرب الوقف','Trailing stop':'وقف متحرك','Time-based exit':'خروج بالوقت','Emotional exit':'خروج عاطفي','Rule-based exit':'خروج بقاعدة'};
const d2s=x=>{ const t=String(x||''); const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(t); return m?m[3]+'/'+m[2]:escH(t); };
function todayKey(){ try{ return new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'}); }catch(e){ return new Date().toISOString().slice(0,10); } }
function snoozeList(){ try{ const o=JSON.parse(localStorage.getItem('decSnooze')||'{}'); const t=todayKey(); return Object.keys(o).filter(k=>o[k]===t); }catch(e){ return []; } }
function addSnooze(t){ try{ const o=JSON.parse(localStorage.getItem('decSnooze')||'{}'); o[t]=todayKey(); localStorage.setItem('decSnooze',JSON.stringify(o)); }catch(e){} }
function decQueue(st){
  const S=st.settings||{}; const maxS=+S.max_size||0.2, timeStop=+S.weekly_time_stop||14, nearZ=+S.near_zone||0.02;
  const sk=snoozeList(); const items=[];
  for(const p of (st.open||[])){
    if(sk.includes(p.stock)) continue;
    const cur=+p.current, stop=+p.stop;
    const below=(isFinite(cur)&&isFinite(stop)&&cur<=stop);
    const near=(isFinite(cur)&&isFinite(stop)&&cur>stop&&(cur-stop)/stop<=nearZ);
    const days=+p.days_open||0, overT=days>timeStop;
    const w=+p.pct_equity||0, overW=w>maxS;
    if(!below&&!near&&!overT&&!overW) continue;
    items.push({p,below,near,overT,overW,days,w,sev:(below?100+(stop-cur)/stop*100:(near?50:0))});
  }
  if(!items.length) return '';
  items.sort((a,b)=>b.sev-a.sev);
  const chipT=(t,bg,c)=>`<span class="sb" style="background:${bg};color:${c};font-size:10.5px;padding:2px 8px">${t}</span>`;
  let rows='';
  for(const it of items){ const p=it.p, chips=[];
    if(it.below) chips.push(chipT('تحت الوقف','#3a1e22','#ffb0a8'));
    else if(it.near) chips.push(chipT('قريب من الوقف','#33290f','#f0cf7a'));
    if(it.overT) chips.push(chipT('مفتوح '+it.days+' يوم · الحد '+timeStop,'#33290f','#f0cf7a'));
    if(it.overW) chips.push(chipT(pc(it.w)+' من رأس المال · الحد '+pc(maxS),'#33290f','#f0cf7a'));
    const note=it.below?('تحت الوقف <span dir="ltr">'+pc((+p.stop-+p.current)/+p.stop)+'</span>'):(it.near?'قريب من الوقف':'');
    rows+=`<div style="padding:9px 0;border-top:1px solid var(--navy3)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b dir="ltr" style="font-size:14px">${escH(p.stock)}</b>${note?`<span style="font-size:11px;color:${it.below?'#ffb0a8':'#f0cf7a'}">${note}</span>`:''}</div><div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">${chips.join('')}</div><div style="display:flex;gap:8px;margin-top:8px"><button class="go" style="flex:1;border:0;padding:7px 0;font-size:12.5px" data-close="${escH(p.stock)}">خروج</button><button class="go" style="flex:1;border:0;padding:7px 0;font-size:12.5px;background:#232B3A;color:#EEF2FA" data-snooze="${escH(p.stock)}">مدّ الوقف</button></div></div>`;
  }
  return `<div class="card" style="padding:12px 14px;margin-top:-2px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px"><b style="font-size:14px">محتاج قرار (${items.length})</b><span class="rl" style="font-size:11px">مرتّب بالأثر</span></div>${rows}<div class="rl" style="font-size:10.5px;margin-top:8px;line-height:1.5">«مدّ الوقف» بيسكت الصف للجلسة الجاية — مش بيغيّر الوقف ولا المدة في البيانات.</div></div>`;
}
/* ===== الوزن في المحفظة ===== */
function wtCard(st){
  const S=st.settings||{}; const maxS=+S.max_size||0.2;
  const rows=(st.open||[]).filter(p=>isFinite(+p.pct_equity));
  if(!rows.length) return '';
  const scale=Math.max(maxS*2, Math.max.apply(null,rows.map(p=>+p.pct_equity)))||1;
  const tot=rows.reduce((a,p)=>a+(+p.pct_equity),0); const cash=Math.max(0,1-tot);
  const over=rows.filter(p=>+p.pct_equity>maxS).length;
  const bar=(name,v,col,ltr)=>`<div style="display:flex;align-items:center;gap:8px;padding:3px 0"><b dir="${ltr?'ltr':'rtl'}" style="width:52px;font-size:12px;${ltr?'':'color:var(--mut)'}">${name}</b><div style="flex:1;position:relative;height:9px;background:var(--navy3);border-radius:9px"><i style="display:block;height:100%;width:${Math.min(100,v/scale*100).toFixed(1)}%;background:${col};border-radius:9px"></i><span style="position:absolute;right:${(maxS/scale*100).toFixed(1)}%;top:-3px;bottom:-3px;width:2px;background:#EEF2FA;opacity:.45"></span></div><b dir="ltr" style="width:46px;text-align:left;font-size:12px;color:${col}">${pc(v)}</b></div>`;
  let h=`<div class="card" style="padding:12px 14px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font-size:14px">الوزن في المحفظة</b><span class="rl" style="font-size:11px">الخط = حد المركز <span dir="ltr">${pc(maxS)}</span></span></div>`;
  for(const p of rows) h+=bar(escH(p.stock),+p.pct_equity,(+p.pct_equity>maxS?'#FF5C5C':'#19D184'),true);
  h+=bar('كاش',cash,'#8A94A6',false);
  if(over) h+=`<div style="margin-top:8px;font-size:11.5px;color:#ffb0a8">${over} من ${rows.length} مراكز فوق الحد · الحد <span dir="ltr">${pc(maxS)}</span></div>`;
  return h+'</div>';
}
/* ===== أشرطة أسباب الخروج ===== */
function exitBars(arr){
  const rows=(arr||[]).filter(x=>x.trades);
  if(!rows.length) return '';
  const mx=Math.max.apply(null,rows.map(r=>Math.abs(+r.avg_r||0)))||1;
  const bars=rows.map(r=>{ const v=+r.avg_r||0; const col=v>0?'#19D184':(v<0?'#FF5C5C':'#8A94A6');
    return `<div style="display:flex;align-items:center;gap:8px;padding:4px 0"><span style="width:92px;font-size:12px;color:#9fb0cf">${escH(EXIT_AR[r.name]||r.name)}</span><div style="flex:1;height:9px;background:var(--navy3);border-radius:9px;overflow:hidden"><i style="display:block;height:100%;width:${(Math.abs(v)/mx*100).toFixed(0)}%;background:${col};border-radius:9px"></i></div><b dir="ltr" style="width:48px;text-align:left;font-size:12px;color:${col}">${v>0?'+':''}${fx(v,2)}R</b><span dir="ltr" style="width:26px;text-align:left;font-size:10.5px;color:var(--mut)">${r.trades}</span></div>`; }).join('');
  const byR=rows.slice().sort((a,b)=>(+b.avg_r)-(+a.avg_r));
  const best=byR[0], worst=byR[byR.length-1];
  const note=`أعلى متوسط: ${escH(EXIT_AR[best.name]||best.name)} <span dir="ltr">${(+best.avg_r>0?'+':'')}${fx(+best.avg_r,2)}R</span> · أقل متوسط: ${escH(EXIT_AR[worst.name]||worst.name)} <span dir="ltr">${(+worst.avg_r>0?'+':'')}${fx(+worst.avg_r,2)}R</span>`;
  return `<div class="card" style="padding:12px 14px;margin-top:-2px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><b style="font-size:13.5px">متوسط R لكل سبب خروج</b><span class="rl" style="font-size:10.5px">عدد الصفقات</span></div>${bars}<div class="rl" style="font-size:11.5px;margin-top:8px;line-height:1.55">${note}</div></div>`;
}
function stkDash(st){
  const d=st.dashboard; if(!d) return '<div class="card"><div class="rl">لسه مفيش بيانات.</div></div>';
  let h='';
  const row=(k,v,col)=>'<div class="mt-r"><span class="mt-k">'+k+'</span><b class="mt-v"'+(col?' style="color:'+col+'"':'')+'>'+v+'</b></div>';
  h+='<h3>ملخص الحساب</h3><div class="mt" style="margin-top:2px"><div class="mt-h">الأداء</div>';
  if(STK_UNLOCK){
    h+=row('صافي الربح المحقق',fx(d.net_pl),(d.net_pl>=0?'#19D184':'#FF5C5C'));
    h+=row('غير المحقق الآن',fx(d.open_pl),(d.open_pl>=0?'#19D184':'#FF5C5C'));
    h+=row('حقوق الملكية',fx(d.equity,0));
    h+=row('رأس المال',fx(d.capital,0));
    h+=row('الرصيد المتاح',fx(d.equity-d.invested,0));
    h+=row('الرسوم الكلية',fx(d.fees));
    h+=row('أقصى تراجع',fx(d.max_dd,0),(d.max_dd<0?'#FF5C5C':''));
  } else { h+=row('صافي الربح / الرصيد / الرسوم',MASK); }
  h+=row('نسبة الفوز',pc(d.win_rate));
  h+=row('صفقات مقفولة',String(d.closed??'-'));
  h+=row('صفقات مفتوحة',String(d.open_trades??'-'));
  if(d.attention) h+=row('محتاجة متابعة',String(d.attention));
  h+='</div>';
  h+=decQueue(st);
  const hist=(st.history||[]).filter(x=>x.cum_pl!=null);
  if(STK_UNLOCK&&hist.length){
    h+='<h3>منحنى الربح التراكمي</h3><div class="card" style="padding:12px 8px 4px"><div id="eqc"></div><div class="eqf">'+[['7','1W'],['30','1M'],['90','3M'],['365','1Y'],['0','الكل']].map(a=>`<button data-eqf="${a[0]}"${a[0]==='0'?' class="on"':''}>${a[1]}</button>`).join('')+'</div></div>'; }
  { const op=(st.open||[]);
    if(op.length){ h+='<h3>المراكز المفتوحة ('+op.length+')</h3><div class="card" style="padding:0 10px"><div class="wrow whead" style="grid-template-columns:60px 1fr 1fr"><span>السهم</span><span>R</span><span>غير محقق</span></div>'
      +op.map(p=>`<div class="wrow" style="grid-template-columns:60px 1fr 1fr" data-seg="open"><span class="hs" dir="ltr">${escH(p.stock)}</span><span dir="ltr" class="${+p.r_now>=0?'up':'down'}">${fx(p.r_now)}</span><span dir="ltr" class="${+p.unreal_pct>=0?'up':'down'}">${pc(p.unreal_pct)}</span></div>`).join('')
      +'</div>'; }
    const last=(st.history||[]).slice().sort((a,b)=>b.n-a.n).slice(0,5);
    if(last.length){ h+='<h3>آخر 5 صفقات مقفولة</h3><div class="card" style="padding:0 10px"><div class="wrow whead" style="grid-template-columns:34px 1fr 84px"><span>#</span><span>السهم</span><span>العائد</span></div>'
      +last.map(x=>`<div class="wrow" style="grid-template-columns:34px 1fr 84px"><span dir="ltr">${x.n}</span><span class="hs" dir="ltr">${escH(x.stock)}</span><span dir="ltr" class="${+x.ret>=0?'up':'down'}">${pc(x.ret)}</span></div>`).join('')
      +'</div>'; } }
  const MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const mname=v=>{ const m=/^(\d{4})-(\d{2})-01$/.exec(String(v||'')); return m?MN[+m[2]-1]+' '+m[1]:v; };
  const sec=(t,arr)=>{ const cols=[['',x=>mname(x.name)],['صفقات',x=>x.trades],['ربح %',x=>pc(x.win_pct)],['Avg R',x=>fx(x.avg_r)]]; if(STK_UNLOCK) cols.push(['صافي (ج)',x=>fx(x.net_pl)],['متوسط (ج)',x=>fx(x.avg_pl)]); h+='<h3>'+t+'</h3><div class="card">'+tbl(arr.filter(x=>x.trades),cols)+'</div>'; };
  sec('حسب النوع',d.by_type); sec('حسب سبب الخروج',d.by_exit); h+=exitBars(d.by_exit); sec('حسب شهر الدخول',d.by_month);
  return h; }
const stopBar=p=>{ const st=+p.stop, tg=+p.target, cu=+p.current, en=+p.entry; if(![st,tg,cu].every(isFinite)||!(tg>st)) return '';
  const lo0=Math.min(st,cu), hi0=Math.max(tg,cu), pad=(hi0-lo0)*0.06||0.01, lo=lo0-pad, hi=hi0+pad, W=300, X=v=>Math.max(3,Math.min(W-3,(v-lo)/(hi-lo)*W));
  const out=cu<=st, win=cu>=tg, col=out?'#ff8f86':win?'#8ff0c2':'#e8c46a';
  const xs=X(st), xt=X(tg), xc=X(cu), xe=isFinite(en)?X(en):null;
  return `<div dir="ltr" style="margin:8px 0 6px"><svg viewBox="0 0 ${W} 36" width="100%" style="display:block;overflow:visible" role="img" aria-label="الوقف والهدف والسعر الحالي"><line x1="${xs}" y1="14" x2="${xt}" y2="14" stroke="#2a4a86" stroke-width="6" stroke-linecap="round"/><line x1="${xs}" y1="8" x2="${xs}" y2="20" stroke="#ff8f86" stroke-width="2"/><line x1="${xt}" y1="8" x2="${xt}" y2="20" stroke="#8ff0c2" stroke-width="2"/>${xe!=null?`<line x1="${xe}" y1="10" x2="${xe}" y2="18" stroke="#9fb0cf" stroke-width="1.5" stroke-dasharray="2 2"/>`:''}<circle cx="${xc}" cy="14" r="5.5" fill="${col}" stroke="#0b1a3a" stroke-width="1.5"/><text x="${xs}" y="32" text-anchor="${xs<38?'start':'middle'}" font-size="9" fill="#ffb0a8">وقف ${fx(st,3)}</text><text x="${xt}" y="32" text-anchor="${xt>W-38?'end':'middle'}" font-size="9" fill="#8ff0c2">هدف ${fx(tg,3)}</text></svg><div class="rl" style="text-align:center;font-size:11px;margin-top:6px;color:${col}">${out?'تحت الوقف':win?'فوق الهدف':'جوه النطاق'} · السعر ${fx(cu,3)}</div></div>`; };
const sugStopOf=(p,st)=>{ try{ const c=((st||{}).closes_60d||{})[p.stock]||[]; const ed=p.entry_date||''; const tr=+(((st||{}).settings||{}).trailing_dist)||0; let hi=0; for(const r of c){ const d=r[0], v=+r[1]; if(ed&&d<ed) continue; if(v>hi) hi=v; } if(!hi||!tr) return +p.stop; return Math.max(+p.stop, hi*(1-tr)); }catch(e){ return +p.stop; } };
const sugStopRow=(p,st)=>{ const s=sugStopOf(p,st), base=+p.stop; if(!isFinite(s)||!isFinite(base)||s<=base*(1+0.0005)) return ''; const tr=Math.round((+(((st||{}).settings||{}).trailing_dist)||0)*100); return kv('وقف مقترح',fx(s,3)+' <span class="rl" style="font-size:10px;font-weight:400">تتبّع '+tr+'% من أعلى إغلاق من يوم الدخول</span>'); };
const alertTxt=(p,st)=>{ const raw=p.alerts||''; if(!raw) return '-'; const lim=+(((st||{}).settings||{}).weekly_time_stop)||14; let out=arTok(raw,ALERT_AR)||'-'; if(raw.indexOf('TIME STOP')>=0){ const d=+p.days_open||0, od=d-lim; out=out.split(ALERT_AR['TIME STOP']).join('وقف زمني: مفتوحة '+d+' يوم (الحد '+lim+(od>0?' · متأخر '+od+' يوم':'')+')'); } return out; };
const mtbl=(title,rows)=>{ if(!rows||!rows.length) return '';
  return '<div class="mt"><div class="mt-h">'+title+'</div>'
    +rows.map(r=>'<div class="mt-r"><span class="mt-k">'+escH(r[0])+'</span><b class="mt-v"'+(r[2]==='rtl'?' style="direction:rtl;font-weight:600"':'')+'>'+r[1]+'</b></div>').join('')
    +'</div>'; };
function stkOpen(st){
  let h='<h3>المراكز المفتوحة ('+st.open.length+')</h3>';
  if(!st.open.length) h+='<div class="card"><div class="rl">مفيش مراكز مفتوحة.</div></div>';
  else{
    h+='<div class="card" style="padding:0 10px"><div class="orow ohead"><span>السهم</span><span>دخول</span><span>وقف</span><span>هدف</span><span>آخر</span><span>R</span><span>الحالة</span><span></span></div>';
    for(const p of st.open){
      const bad=+p.current<=+p.stop;
      h+=`<div class="orow" data-op="${escH(p.stock)}"><span class="hs" dir="ltr">${escH(p.stock)}</span>`
        +`<span dir="ltr">${fx(p.entry,3)}</span><span dir="ltr">${fx(p.stop,3)}</span><span dir="ltr">${fx(p.target,3)}</span>`
        +`<span dir="ltr">${fx(p.current,3)}</span>`
        +`<span dir="ltr" class="${+p.r_now>=0?'up':'down'}">${fx(p.r_now)}</span>`
        +`<span class="st ${bad?'bad':'ok'}">${bad?'تحت الوقف':'في النطاق'}</span>`
        +`<button class="xclose" data-close="${escH(p.stock)}">إقفال</button></div>`;
      h+=`<div class="odet" id="odet-${escH(p.stock)}">`;
      h+=`<button class="go" style="border:0;padding:10px 0;font-size:13px;width:100%;margin:2px 0 10px" data-close="${escH(p.stock)}">أقفل الصفقة</button>`;
      h+=stopBar(p);
      const _sug=sugStopOf(p,st), _base=+p.stop;
      const numRows=[['الدخول',fx(p.entry,3)],['الوقف',fx(p.stop,3)],['الهدف',fx(p.target,3)],
        ['السعر الحالي',fx(p.current,3)],['R الآن',fx(p.r_now)],['% من رأس المال',pc(p.pct_equity)]];
      if(_sug>_base*(1.0005)) numRows.push(['وقف مقترح',fx(_sug,3)]);
      h+=mtbl('الأرقام',numRows);
      const dealRows=[['النوع',escH(p.type||'-'),'rtl'],['القطاع',escH(p.sector||'-'),'rtl'],
        ['تاريخ الدخول',escH(p.entry_date||'-')],['المدة',(p.days_open||0)+' يوم']];
      if(STK_UNLOCK) dealRows.push(['عدد الأسهم',fx(p.shares,0)],['التكلفة (ج)',fx(p.cost)],['ربح الهدف (ج)',fx(p.target_profit)],['المخاطرة (ج)',fx(p.risk_egp)],['غير المحقق (ج)',fx(p.unreal_pl)],['غير المحقق %',pc(p.unreal_pct)]);
      else dealRows.push(['التكلفة / الربح والخسارة',MASK]);
      h+=mtbl('الصفقة',dealRows);
      const al=String(alertTxt(p,st)||'').split(' · ').filter(Boolean);
      h+=mtbl('التنبيهات',al.length?al.map((a,i)=>['تنبيه '+(i+1),escH(a),'rtl']):[['الحالة','مفيش تنبيه','rtl']]);
      const an=(ANALYSIS&&ANALYSIS.stocks||[]).find(s=>s.ticker===p.stock);
      if(an) h+='<div class="mt"><div class="mt-h">التحليل الفني</div><div style="padding:8px 10px">'+posAnalysis(an)+'</div></div>';
      h+='</div>';
    }
    h+='</div><div class="rl" style="margin-top:6px;font-size:10.5px">اضغط على أي مركز يفتح تفاصيله وزرار الإقفال.</div>';
  }
  h+='<h3>التوزيع حسب القطاع</h3><div class="card">'+tbl(st.sectors.filter(x=>x.n),STK_UNLOCK?[['القطاع',x=>x.sector],['مراكز',x=>x.n],['% رأس المال',x=>pc(x.pct)],['التكلفة (ج)',x=>fx(x.cost)]]:[['القطاع',x=>x.sector],['مراكز',x=>x.n],['% رأس المال',x=>pc(x.pct)]])+'</div>';
  return h; }
function stkHist(st){
  const all=st.history.slice().reverse();
  const cnt={}; for(const x of all){ const r=x.exit_reason||''; cnt[r]=(cnt[r]||0)+1; }
  const keys=Object.keys(cnt).filter(k=>k).sort((a,b)=>cnt[b]-cnt[a]);
  const f=HIST_FILTER&&cnt[HIST_FILTER]?HIST_FILTER:'';
  const rows=f?all.filter(x=>(x.exit_reason||'')===f):all;
  const wins=rows.filter(x=>+x.ret>0).length, wr=rows.length?Math.round(wins/rows.length*100):0;
  const netSum=STK_UNLOCK?rows.reduce((a,x)=>a+(+x.net_pl||0),0):null;
  let h='<h3>سجل الصفقات ('+rows.length+' مقفولة)</h3>';
  const sumLine='<div class="hsum"><span><span class="rl">فوز </span><b>'+wr+'%</b></span>'
    +'<span><span class="rl">رابحة </span><b>'+wins+'</b></span>'
    +'<span><span class="rl">خاسرة </span><b>'+(rows.length-wins)+'</b></span>'
    +(netSum!=null?'<span><span class="rl">صافي </span><b dir="ltr" class="'+(netSum>=0?'up':'down')+'">'+fx(netSum,0)+'</b></span>':'')
    +'</div>';
  h+='<div class="card" style="padding:10px 12px;margin-bottom:-2px"><div style="display:flex;gap:5px;flex-wrap:wrap">'
    +`<span class="sb ${f?'s-written':'s-filmed'}" style="cursor:pointer;font-size:11px;padding:4px 10px" data-hf="">الكل ${all.length}</span>`
    +keys.map(k=>`<span class="sb ${f===k?'s-filmed':'s-written'}" style="cursor:pointer;font-size:11px;padding:4px 10px" data-hf="${escH(k)}">${escH(EXIT_AR[k]||k)} ${cnt[k]}</span>`).join('')
    +'</div></div>';
  h+='<div class="card" style="padding:0 10px">'+sumLine+'<div class="hrow hhead"><span>#</span><span>السهم</span><span>دخول</span><span>العائد</span></div>';
  for(const x of rows){ const ret=pc(x.ret), cls=(x.ret>0?'up':x.ret<0?'down':''); const money=STK_UNLOCK?kv('عدد الأسهم',fx(x.shares,0))+kv('الرسوم (ج)',fx(x.fees))+kv('صافي (ج)',fx(x.net_pl))+kv('تراكمي (ج)',fx(x.cum_pl)):'';
    h+=`<div class="hrow" data-hd="${x.n}"><span>${x.n}</span><span class="hs" dir="ltr">${x.stock}</span><span dir="ltr">${x.entry_date||''}</span><span dir="ltr" class="${cls}">${ret}</span></div>`
     + `<div class="hdet" id="hdet-${x.n}">`+kv('النوع',x.type||'-')+kv('سعر الدخول',fx(x.entry,3))+kv('سعر الخروج',fx(x.exit_price,3))+kv('الوقف',fx(x.stop,3))+kv('الهدف',fx(x.target,3))+kv('R',fx(x.r))+kv('سبب الخروج',x.exit_reason||'-')+kv('السيتاب',x.setup||'-')+(x.notes?kv('ملاحظات',x.notes):'')+money+`</div>`; }
  h+=(STK_UNLOCK?'':'<div class="rl" style="margin-top:8px">عدد الأسهم والأرباح والخسائر بالجنيه مخفية للخصوصية (الموقع العام).</div>')+'</div>';
  return h; }
function wStatus(w,st){
  const s=String(w.status||'').trim();
  const held=((st.portfolio||[]).some(p=>p.ticker===w.stock&&p.status!=='sold'));
  if(/ALREADY HOLDING/i.test(s)) return held?['متحفظ عليه','s-published']:['مش في مراكزك','s-filmed'];
  if(/NOT ENOUGH CASH/i.test(s)) return ['مفيش كاش كفاية','s-filmed'];
  if(/^OK$/i.test(s)) return ['جاهز','s-published'];
  return [s||'-','s-published'];
}
function thesisChip(w,st){
  const cur=+w.current, stop=+w.stop, ent=+w.entry;
  if(!isFinite(cur)||cur<=0) return null;
  const nz=+((st.settings||{}).near_zone)||0.02;
  if(isFinite(stop)&&stop>0&&cur<stop) return ['السعر تحت وقف الترشيح','#3a1e22','#ffb0a8'];
  if(isFinite(ent)&&ent>0&&cur>ent*(1+nz)) return ['السعر فوق منطقة الدخول','#33290f','#f0cf7a'];
  return ['لسه في منطقة الدخول','#12301f','#8ff0c2'];
}
function stkWatch(st){
  let h='<h3>قايمة المراقبة ('+st.watchlist.length+')</h3>';
  h+='<button class="go" id="wadd" style="border:0;padding:6px 16px;font-size:12.5px;margin:0 0 10px">أضف سهم للمراقبة</button><div id="waddbox"></div>';
  const pd=st.prices_date||'';
  const pends=myStockActs();
  if(!st.watchlist.length){ h+='<div class="card"><div class="rl">القايمة فاضية. اضغط «أضف سهم للمراقبة».</div></div>'; return h; }
  h+='<div class="card" style="padding:0 10px"><div class="wrow whead"><span>السهم</span><span>آخر</span><span>دخول</span><span>وقف</span><span>هدف</span><span>الحالة</span></div>';
  for(const w of st.watchlist){
    const held=((st.portfolio||[]).some(p=>p.ticker===w.stock&&p.status!=='sold'));
    const pendDel=pends.some(a=>a.ticker===w.stock&&a.action==='watch_remove');
    const old=!!(w.current_date&&pd&&w.current_date!==pd);
    const cur=+w.current, bad=isFinite(cur)&&+w.stop>0&&cur<+w.stop;
    const chip=old?'سعر قديم':(bad?'تحت الوقف':'في النطاق'), cls=old?'warn':(bad?'bad':'ok');
    h+=`<div class="wrow" data-wt="${escH(w.stock)}"><span class="hs" dir="ltr">${escH(w.stock)}</span>`
      +`<span dir="ltr">${isFinite(cur)?fx(cur,3):'-'}</span><span dir="ltr">${fx(w.entry,3)}</span>`
      +`<span dir="ltr">${fx(w.stop,3)}</span><span dir="ltr">${fx(w.target,3)}</span>`
      +`<span class="st ${cls}">${chip}</span></div>`;
    h+=`<div class="odet" id="odet-w-${escH(w.stock)}">`;
    h+=(pendDel?'<div class="rl" style="margin:2px 0 8px">مستني التأكيد · طلب الحذف اتبعت</div>'
      :`<button class="go" style="border:0;padding:10px 0;font-size:13px;width:100%;margin:2px 0 10px;background:var(--navy3);color:#ffb0a8" data-wdel="${escH(w.stock)}">احذف من المراقبة</button>`);
    h+=mtbl('المستويات',[['الدخول',fx(w.entry,3)],['الوقف',fx(w.stop,3)],['الهدف',fx(w.target,3)],
      ['R:R',fx(w.rr)],['السعر الحالي',isFinite(cur)?fx(cur,3):'-'],
      ['التغيير',w.change_pct!=null?((w.change_pct>0?'+':'')+fx(w.change_pct,1)+'%'):'-']]);
    const det=[['الأولوية',String(w.priority??'-')],['تاريخ الإضافة',escH(w.date_added||'-'),'rtl'],
      ['القطاع',escH(w.sector||'-'),'rtl'],['المستويات',(w.levels_src==='auto'?'آلية 3%/'+Math.round((+(((st||{}).settings||{}).target_pct)||0.08)*100)+'%':'من التقرير'),'rtl']];
    if(STK_UNLOCK) det.push(['أسهم',fx(w.shares,0)],['المبلغ (ج)',fx(w.amount)],['ربح الهدف (ج)',fx(w.target_profit)],['المخاطرة (ج)',fx(w.risk)]);
    h+=mtbl('التفاصيل',det);
    h+='<div class="mt"><div class="mt-h">الترند والخلاصة</div><div style="padding:8px 10px">'+watchCells(w)+'</div></div>';
    if(w.notes) h+=mtbl('ملاحظات',[['ملاحظات',escH(w.notes),'rtl']]);
    if(!held) h+=`<button class="go" style="border:0;padding:10px 0;font-size:13px;width:100%;margin-top:8px" data-wbuy="${escH(w.stock)}" data-wpx="${isFinite(cur)?cur:(w.entry!=null?w.entry:'')}">أضف للمراكز</button>`;
    h+='</div>';
  }
  h+='</div>';
  return h; }
function stkSizer(st){
  const s=st.settings||{};
  const opts=(st.open||[]).map(p=>p.stock);
  let h='<h3>حاسبة حجم الصفقة</h3><div class="card">';
  h+='<div class="rl" style="margin-bottom:8px">زي ملف الإكسل بالظبط: الأرقام قبل الرسوم، والحساب كله على جهازك ومبيتحفظش في أي حتة.</div>';
  h+='<label class="rl" style="display:block;margin-top:6px">السهم</label><input id="sz-t" list="szl" placeholder="ABUK" style="direction:ltr;text-transform:uppercase"><datalist id="szl">'+opts.map(o=>`<option value="${o}">`).join('')+'</datalist><div id="sz-held"></div>';
  h+='<label class="rl" style="display:block;margin-top:6px">أسهم محتفظ بيها</label><input id="sz-h" type="number" inputmode="decimal" min="0" step="any" style="direction:ltr">';
  h+='<label class="rl" style="display:block;margin-top:6px">متوسط سعر شراء المحتفظ بيها</label><input id="sz-a" type="number" inputmode="decimal" min="0" step="any" style="direction:ltr">';
  h+='<label class="rl" style="display:block;margin-top:6px">أسهم جديدة هتشتريها</label><input id="sz-b" type="number" inputmode="decimal" min="0" step="any" style="direction:ltr">';
  h+='<label class="rl" style="display:block;margin-top:6px">سعر شراء الأسهم الجديدة</label><input id="sz-e" type="number" inputmode="decimal" min="0" step="any" style="direction:ltr">';
  h+='<label class="rl" style="display:block;margin-top:6px">هدف الربح %</label><input id="sz-tp" type="number" inputmode="decimal" min="0" step="any" style="direction:ltr" value="'+(((s.target_pct||0.08)*100))+'">';
  h+='<label class="rl" style="display:block;margin-top:6px">السعر الحالي في السوق</label><input id="sz-c" type="number" inputmode="decimal" min="0" step="any" style="direction:ltr">';
  h+='<div id="sz-out" style="margin-top:10px"></div></div>';
  return h; }
function stkSet(st){
  const s=st.settings||{};
  let h='<h3>الإعدادات والقواعد</h3><div class="card">'+kv('الهدف',pc(s.target_pct))+kv('رسوم الشراء',pc(s.fee_buy))+kv('رسوم البيع',pc(s.fee_sell))+kv('أقصى حجم للسهم',pc(s.max_size))+kv('مخاطرة الصفقة',pc(s.risk_per_trade))+kv('أقصى مخاطرة مفتوحة',pc(s.max_open_risk))+kv('وقف زمني أسبوعي (يوم)',s.weekly_time_stop)+kv('أقل R:R',s.min_rr)+kv('حد كسر الوقف',s.stop_breach)+kv('مسافة الوقف المتحرك',pc(s.trailing_dist))+kv('منطقة القرب',pc(s.near_zone))+(STK_UNLOCK?kv('رأس المال (ج)',fx(s.capital,0))+kv('الربح المحقق (ج)',fx(s.realized))+kv('الرصيد الحالي (ج)',fx(s.equity)):kv('رأس المال / الرصيد',MASK))+'</div>';
  h+='<h3>قطاع كل سهم</h3><div class="card">'+tbl(Object.entries(st.sector_map||{}),[['السهم',x=>x[0]],['القطاع',x=>x[1]]])+'</div>';
  return h; }
function drawEq(days){
  const elc=document.getElementById('eqc'); if(!elc) return;
  const st=DATA.stocks||{}; const hist=(st.history||[]).filter(x=>x.cum_pl!=null).slice().sort((a,b)=>String(a.exit_date||a.entry_date||'').localeCompare(String(b.exit_date||b.entry_date||'')));
  let pts=hist.map(x=>[String(x.exit_date||x.entry_date||''),x.cum_pl]);
  const d=st.dashboard||{};
  if(hist.length&&d.open_pl!=null){ pts.push(['اليوم',hist[hist.length-1].cum_pl+d.open_pl]); }
  if(days>0){ const cut=new Date(Date.now()-days*864e5); const f=pts.filter(p=>p[0]!=='اليوم'&&new Date(p[0])>=cut); const today=pts.filter(p=>p[0]==='اليوم'); if(f.length) pts=f.concat(today); }
  if(pts.length<2){ elc.innerHTML='<div class="rl" style="text-align:center;padding:14px">مفيش بيانات كفاية للفترة دي</div>'; return; }
  const W=340,H=120,vs=pts.map(p=>p[1]),mn=Math.min.apply(null,vs),mx=Math.max.apply(null,vs),rg=(mx-mn)||1;
  const X=i=>10+i*(W-20)/(pts.length-1), Y=v=>H-14-(v-mn)/rg*(H-28);
  const line=pts.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p[1]).toFixed(1)).join(' ');
  const area=line+`L${X(pts.length-1).toFixed(1)} ${H-4} L${X(0).toFixed(1)} ${H-4} Z`;
  const up=pts[pts.length-1][1]>=pts[0][1], col=up?'#19D184':'#FF5C5C';
  elc.innerHTML=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" preserveAspectRatio="none"><defs><linearGradient id="eqg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".25"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#eqg)"/><path d="${line}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(pts.length-1)}" cy="${Y(pts[pts.length-1][1])}" r="3.5" fill="${col}"/></svg>`;
}
function renderStocks(){
  const el=document.getElementById('v-stocks'); if(!el) return;
  const st=DATA.stocks||{portfolio:[],history:[],open:[],watchlist:[],sectors:[]};
  st.open=st.open||[]; st.watchlist=st.watchlist||[]; st.sectors=st.sectors||[]; st.history=st.history||[];
  const pend=myStockActs();
  const SEG=[['dash','اللوحة'],['open','المراكز'],['watch','المراقبة'],['port','المحفظة']];
  const segOn=(STK_TAB==='open'||STK_TAB==='hist')?'open':(['dash','watch','port'].includes(STK_TAB)?STK_TAB:'');
  let h='<div class="segrow">'+SEG.map(x=>`<button data-seg="${x[0]}" class="${x[0]===segOn?'on':''}">${x[1]}</button>`).join('')+'</div>';
  if(segOn==='open') h+='<div class="swrow"><button data-swt="open" class="'+(STK_TAB==='open'?'on':'')+'">مفتوح ('+st.open.length+')</button><button data-swt="hist" class="'+(STK_TAB==='hist'?'on':'')+'">مغلق ('+st.history.length+')</button></div>';
  if(DATA.priv||STK_UNLOCK) h+='<div style="margin-bottom:10px">'+(STK_UNLOCK?'<button id="stkl" class="go" style="border:0;padding:6px 16px;font-size:12.5px;background:#e5534b">اقفل الأرقام</button> <span class="rl">الأرقام الكاملة ظاهرة على جهازك بس</span>':'<button id="stku" class="go" style="border:0;padding:6px 16px;font-size:12.5px">افتح الأرقام الكاملة</button> <span class="rl">محتاجة كلمة السر</span>')+'</div><div id="stkpw"></div>';
  if(st.prices_date){ const ia=intra(); h+=ia?'<div class="rl" style="margin:-4px 2px 10px;font-size:12px">أسعار لحظية · آخر تحديث '+ia.t+' · متأخرة ~١٥ دقيقة عن السوق · بتتحدث كل ١٥ دقيقة أثناء الجلسة · أسعار إقفال '+escH(st.prices_date)+' للأرقام المالية</div>':'<div class="rl" style="margin:-4px 2px 10px;font-size:12px">أسعار إقفال '+escH(st.prices_date)+' · بتتحدث تلقائيًا بعد التقرير اليومي</div>'; }
  if(STK_TAB==='dash') h+=stkDash(st); else if(STK_TAB==='open') h+=stkOpen(st); else if(STK_TAB==='hist') h+=stkHist(st); else if(STK_TAB==='watch') h+=stkWatch(st); else if(STK_TAB==='sizer') h+=stkSizer(st); else if(STK_TAB==='set') h+=stkSet(st);
  else {
  h+='<h3>محفظة الأسهم</h3>'+wtCard(st);
  h+='<div class="card" style="padding:0 10px"><div class="wrow whead" style="grid-template-columns:56px 1fr 1fr 1fr 62px"><span>السهم</span><span>آخر</span><span>R</span><span>غير محقق</span><span>الحالة</span></div>';
  for(const p of st.portfolio){
    const pd=pend.find(x=>x.ticker===p.ticker && x.action==='sold');
    const sold=p.status==='sold';
    const o=(st.open||[]).find(x=>x.stock===p.ticker);
    const badge= sold?'<span class="st bad">مُباع</span>'
      : pd?'<span class="st warn">مستني التأكيد</span>'
      : '<span class="st ok">محتفظ بيه</span>';
    h+=`<div class="wrow" style="grid-template-columns:56px 1fr 1fr 1fr 62px"><span class="hs" dir="ltr">${escH(p.ticker)}</span>`
      +`<span dir="ltr">${o?fx(o.current,3):'-'}</span>`
      +`<span dir="ltr" class="${o&&+o.r_now>=0?'up':'down'}">${o?fx(o.r_now):'-'}</span>`
      +`<span dir="ltr" class="${o&&+o.unreal_pct>=0?'up':'down'}">${o?pc(o.unreal_pct):'-'}</span>`
      +`<span>${badge}</span></div>`;
    if(!sold&&!pd) h+=`<div class="odet" id="odet-pf-${escH(p.ticker)}"></div>`;
  }
  h+='</div>';
  { const openPf=st.portfolio.filter(p=>p.status!=='sold'&&!pend.some(x=>x.ticker===p.ticker&&x.action==='sold'));
    if(openPf.length) h+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'+openPf.map(p=>`<button class="go" style="border:0;padding:6px 14px;font-size:12px;background:var(--navy3);color:#ffb0a8" data-sold="${escH(p.ticker)}">بيعته · ${escH(p.ticker)}</button>`).join('')+'</div>'; }
  h+=`<h3>اشتريت سهم جديد؟</h3><div class="card"><form id="buyf"><div class="rl" style="margin:2px 2px 8px">اكتب كود السهم وعدد الأسهم وسعر الشراء — السهم هيضاف للمراكز المفتوحة تلقائيًا بعد التأكيد.</div><input id="buyt" type="text" placeholder="TICKER" style="direction:ltr;text-transform:uppercase" maxlength="10"><input id="buysh" type="number" placeholder="عدد الأسهم" min="1" step="1" style="direction:ltr"><input id="buypx" type="number" placeholder="سعر الشراء" min="0" step="any" style="direction:ltr"><input id="buyfe" type="number" placeholder="الرسوم (اختياري)" min="0" step="any" style="direction:ltr"><button type="submit" class="go" style="border:0;margin-top:8px">أضف للمراكز المفتوحة</button><div id="buym" class="rl" style="margin-top:6px"></div></form></div>`;
  }
  el.innerHTML=h;
  if(STK_TAB==='dash'){ drawEq(0); el.querySelectorAll('[data-eqf]').forEach(b=>b.onclick=()=>{ el.querySelectorAll('[data-eqf]').forEach(x=>x.classList.remove('on')); b.classList.add('on'); drawEq(+b.dataset.eqf); }); }
  el.querySelectorAll('[data-stk]').forEach(b=>b.onclick=()=>{STK_TAB=b.dataset.stk; renderStocks();});
  el.querySelectorAll('[data-seg]').forEach(b=>b.onclick=()=>{STK_TAB=b.dataset.seg; renderStocks();});
  el.querySelectorAll('[data-swt]').forEach(b=>b.onclick=()=>{STK_TAB=b.dataset.swt; renderStocks();});
  el.querySelectorAll('[data-hf]').forEach(b=>b.onclick=()=>{ HIST_FILTER=b.dataset.hf||''; renderStocks(); });
  el.querySelectorAll('[data-hd]').forEach(r=>r.onclick=()=>{ const d=document.getElementById('hdet-'+r.dataset.hd); if(d) d.classList.toggle('on'); });
  el.querySelectorAll('[data-op]').forEach(r=>r.onclick=e=>{ if(e.target.closest('[data-close]')) return; const d=document.getElementById('odet-'+r.dataset.op); if(d) d.classList.toggle('on'); });
  el.querySelectorAll('[data-wt]').forEach(r=>r.onclick=e=>{ if(e.target.closest('[data-wdel]')||e.target.closest('[data-wbuy]')) return; const d=document.getElementById('odet-w-'+r.dataset.wt); if(d) d.classList.toggle('on'); });
  const ub=el.querySelector('#stku');
  if(ub) ub.onclick=()=>{ el.querySelector('#stkpw').innerHTML='<div class="card"><input id="stkin" type="password" placeholder="كلمة السر" style="direction:ltr" autocomplete="off"><button id="stkgo" class="go" style="border:0;margin-top:8px">افتح</button><div id="stkm" class="rl" style="margin-top:6px"></div></div>';
    const inp=el.querySelector('#stkin'); inp.focus();
    const go=async()=>{ const m=el.querySelector('#stkm'); m.textContent='بيفك التشفير...';
      try{
        let priv=DATA.priv;
        try{ const rp=await fetch('https://my-trades.pages.dev/private.json?'+Date.now()); if(rp.ok) priv=await rp.json(); }catch(e){}
        const full=await stkDecrypt(priv,inp.value);
        if(!full||!Array.isArray(full.open)||!full.open.length||full.open.some(p=>p.cost==null||p.target_profit==null||p.risk_egp==null||p.unreal_pl==null)){ m.textContent='البيانات القديمة عندك مش كاملة — اقفل الصفحة وافتحها تاني، وبعدين افتح الأرقام'; inp.value=''; return; }
        DATA.priv=priv; DATA.stocksMasked=DATA.stocks; DATA.stocks=full;
        { const m=DATA.stocksMasked; if(m){ const mp={}; (m.open||[]).forEach(x=>mp[x.stock]=x.current); (DATA.stocks.open||[]).forEach(x=>{ if(mp[x.stock]!=null) x.current=mp[x.stock]; }); const mw={}; (m.watchlist||[]).forEach(x=>mw[x.stock]=x); (DATA.stocks.watchlist||[]).forEach(x=>{ const w=mw[x.stock]; if(w&&w.current!=null){ x.current=w.current; x.change_pct=w.change_pct; } }); if(m.intraday) DATA.stocks.intraday=m.intraday; if(m.closes_60d) DATA.stocks.closes_60d=m.closes_60d; } }
        STK_UNLOCK=true; inp.value=''; renderStocks();
      }
      catch(e){ m.textContent='كلمة السر غلط. جرّب تاني'; inp.value=''; } };
    el.querySelector('#stkgo').onclick=go; inp.onkeydown=e=>{if(e.key==='Enter')go();}; };
  if(STK_TAB==='sizer'){
    const q=id=>el.querySelector('#'+id);
    const num=id=>parseFloat(q(id).value)||0;
    const calc=()=>{ const held=num('sz-h'),avg=num('sz-a'),buy=num('sz-b'),entry=num('sz-e'),tp=num('sz-tp')/100,cur=num('sz-c');
      const tot=held+buy, inv=held*avg+buy*entry, wavg=tot?inv/tot:0, target=wavg*(1+tp), tval=tot*target, prof=tval-inv;
      let o='<div class="card" style="background:var(--navy3);margin-top:4px">'
        +kv('إجمالي الأسهم',fx(tot,0))+kv('متوسط الشراء الجديد',fx(wavg,4))+kv('المبلغ المستثمر (ج)',fx(inv))
        +kv('سعر الهدف (ج)',fx(target,4))+kv('قيمة الهدف (ج)',fx(tval))+kv('الربح المتوقع (ج)',fx(prof));
      if(cur) o+=kv('المتبقي للهدف',((target/cur-1)*100).toFixed(1)+'%')+kv('ربح/خسارة دلوقتي (ج)',fx(tot*cur-inv));
      o+='</div>'; q('sz-out').innerHTML=o; };
    ['sz-t','sz-h','sz-a','sz-b','sz-e','sz-tp','sz-c'].forEach(i=>q(i).oninput=calc);
    q('sz-t').onchange=()=>{ const t=q('sz-t').value.trim().toUpperCase();
      const rows=((DATA.stocks&&DATA.stocks.open_log)||[]).filter(r=>r.stock===t);
      if(rows.length&&STK_UNLOCK){ const sh=rows.reduce((a,r)=>a+(r.shares||0),0); const av=sh?rows.reduce((a,r)=>a+(r.shares||0)*r.entry,0)/sh:0;
        q('sz-h').value=sh; q('sz-a').value=av.toFixed(5); q('sz-held').innerHTML='<div class="rl" style="margin:4px 0">اتملى تلقائي من مراكزك المفتوحة.</div>'; }
      else q('sz-held').innerHTML=STK_UNLOCK?'<div class="rl" style="margin:4px 0">مش من مراكزك المفتوحة - اكتب الأرقام بنفسك.</div>':'<div class="rl" style="margin:4px 0">افتح الأرقام الكاملة عشان الحقول دي تتملى تلقائي من مراكزك، أو اكتبها بنفسك.</div>';
      calc(); };
    if(SZ_PREFILL){ const P=SZ_PREFILL; SZ_PREFILL=null;
      q('sz-t').value=P.t; q('sz-e').value=P.e1; if(P.close!=null) q('sz-c').value=P.close;
      if(P.t1){ const tp=((parseFloat(P.t1)/parseFloat(P.e1))-1)*100; if(isFinite(tp)) q('sz-tp').value=tp.toFixed(1); }
      const rk=(+(st.settings||{}).risk_per_trade||0)*100;
      q('sz-held').innerHTML='<div class="rl" style="margin:4px 0">اتملى من ترشيح '+escH(P.t)+' · الوقف '+escH(String(P.stop))+' · مخاطرة الصفقة من الإعدادات '+rk.toFixed(2)+'%</div>'; }
    calc(); }
  el.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{
    const t=b.dataset.close, box=b.parentElement;
    if(box.querySelector('.closef')) return;
    b.style.display='none';
    const reasons=['Target reached','Stop hit','Trailing stop','Time-based exit','Emotional exit','Rule-based exit'];
    box.insertAdjacentHTML('beforeend','<div class="closef" style="margin-top:8px;border-top:1px solid var(--navy3);padding-top:8px">'
      +'<label class="rl" style="display:block;margin-top:6px">سعر الخروج</label><input id="cl-'+t+'-p" type="number" step="any" inputmode="decimal" style="direction:ltr">'
      +'<label class="rl" style="display:block;margin-top:6px">تاريخ الخروج</label><input id="cl-'+t+'-d" type="date" style="direction:ltr" value="'+new Date().toISOString().slice(0,10)+'">'
      +'<label class="rl" style="display:block;margin-top:6px">سبب الخروج</label><select id="cl-'+t+'-r" style="direction:ltr;width:100%;margin:4px 0">'+reasons.map(r=>`<option>${r}</option>`).join('')+'</select>'
      +'<button class="go cfgo" style="border:0;margin-top:8px">أكّد القفل</button><div class="rl clm" style="margin-top:6px"></div></div>');
    box.querySelector('.cfgo').onclick=async()=>{
      const px=parseFloat(box.querySelector('#cl-'+t+'-p').value), dt=box.querySelector('#cl-'+t+'-d').value, rs=box.querySelector('#cl-'+t+'-r').value, m=box.querySelector('.clm');
      if(!px||!dt){ m.textContent='اكتب سعر الخروج والتاريخ'; return; }
      if(!confirm('تأكيد قفل '+t+' على سعر '+px+' بتاريخ '+dt+'؟')) return;
      box.querySelector('.cfgo').disabled=true; m.textContent='بيتبعت...';
      try{ await sendStock('close',t,{exit:px,date:dt,reason:rs}); m.textContent='اتبعت. الصفقة هتتقفل وكل التبويبات هتتحدث خلال دقايق.'; }
      catch(e){ box.querySelector('.cfgo').disabled=false; m.textContent='ما اتبعتش. جرّب تاني'; } }; });
  el.querySelectorAll('[data-snooze]').forEach(b=>b.onclick=()=>{ addSnooze(b.dataset.snooze); renderStocks(); });
  el.querySelectorAll('[data-wbuy]').forEach(b=>b.onclick=()=>{
    const t=b.dataset.wbuy, box=b.parentElement; if(box.querySelector('.wbuyf')) return;
    b.style.display='none';
    box.insertAdjacentHTML('beforeend','<div class="wbuyf" style="margin-top:8px;border-top:1px solid var(--navy3);padding-top:8px"><label class="rl" style="display:block;margin-top:4px">عدد الأسهم</label><input id="wb-'+t+'-sh" type="number" inputmode="decimal" min="1" step="any" style="direction:ltr"><label class="rl" style="display:block;margin-top:6px">سعر الشراء</label><input id="wb-'+t+'-px" type="number" inputmode="decimal" step="any" style="direction:ltr" value="'+(b.dataset.wpx||'')+'"><button class="go wbgo" style="border:0;margin-top:8px">أضف للمراكز المفتوحة</button><div class="rl wbm" style="margin-top:6px"></div></div>');
    box.querySelector('.wbgo').onclick=async()=>{
      const sh=parseFloat(box.querySelector('#wb-'+t+'-sh').value), px=parseFloat(box.querySelector('#wb-'+t+'-px').value), m=box.querySelector('.wbm');
      if(!(sh>0)||!(px>0)){ m.textContent='اكتب عدد الأسهم وسعر الشراء'; return; }
      let pin=localStorage.getItem('officePin'); if(pin===null){ pin=prompt('رمز الأمان (لو اتفقت عليه). سيبه فاضي لو مفيش')||''; localStorage.setItem('officePin',pin); }
      m.textContent='بيتبعت...';
      try{ await sendStock('bought',t,{shares:sh,price:px,pin}); m.textContent='اتبعت. السهم هيظهر في المراكز المفتوحة بعد التأكيد.'; }
      catch(e){ m.textContent='ما اتبعتش. جرّب تاني'; } };
  });
  el.querySelectorAll('[data-wdel]').forEach(b=>b.onclick=async()=>{
    const t=b.dataset.wdel;
    if(!confirm('تحذف '+t+' من المراقبة؟ هيتمسح من قايمة المراقبة بس — مش من التراكر ولا الترشيحات.')) return;
    b.disabled=true;
    try{ await sendStock('watch_remove',t); const a=myStockActs(); a.push({ticker:t,action:'watch_remove'}); localStorage.setItem('stockActs',JSON.stringify(a)); renderStocks(); }
    catch(e){ b.disabled=false; alert('ما اتبعتش. جرّب تاني'); } });
  const wab=el.querySelector('#wadd');
  if(wab) wab.onclick=()=>{
    const box=el.querySelector('#waddbox'); if(box.dataset.on){ box.innerHTML=''; delete box.dataset.on; return; }
    box.dataset.on='1';
    box.innerHTML='<div class="card" style="background:var(--navy3);margin-bottom:10px">'
      +'<div class="rl" style="margin-bottom:6px">اكتب كود السهم وسعر الدخول بس — الوقف والهدف بيتحسبوا لوحدهم.</div>'
      +'<input id="wa-t" type="text" placeholder="TICKER" style="direction:ltr;text-transform:uppercase" maxlength="10">'
      +'<label class="rl" style="display:block;margin-top:6px">سعر الدخول</label><input id="wa-e" type="number" inputmode="decimal" step="any" style="direction:ltr">'
      +'<div id="wa-lv" style="margin-top:8px"></div>'
      +'<button class="go" id="wa-go" style="border:0;margin-top:8px">أضف للمراقبة</button><div class="rl" id="wa-m" style="margin-top:6px"></div></div>';
    const q=id=>box.querySelector('#'+id);
    const wlv=()=>{
      const e=parseFloat(q('wa-e').value);
      const tp=+(((DATA.stocks||{}).settings||{}).target_pct)||0.08;
      const host=q('wa-lv');
      if(!(e>0)){ host.innerHTML='<div class="rl">اكتب سعر الدخول عشان يتحسب الوقف والهدف.</div>'; return null; }
      const st=e*0.97, tg=e*(1+tp);
      host.innerHTML=mtbl('المستويات المحسوبة',[['الوقف (٣٪ تحت الدخول)',fx(st,3)],['الهدف ('+Math.round(tp*100)+'٪ فوق الدخول)',fx(tg,3)]]);
      return {e:e,st:st,tg:tg};
    };
    q('wa-e').oninput=wlv;
    q('wa-t').onchange=()=>{
      const t=q('wa-t').value.trim().toUpperCase(); if(!t) return;
      const an=(ANALYSIS&&ANALYSIS.stocks||[]).find(s=>s.ticker===t);
      let px=an&&an.close?+an.close:null;
      if(!(px>0)){ const arr=((DATA.stocks&&DATA.stocks.closes_7d)||{})[t]; if(arr&&arr.length) px=+arr[arr.length-1][1]; }
      if(px>0){ q('wa-e').value=px.toFixed(3); wlv(); q('wa-m').textContent='سعر الدخول اتملى من '+(an?'بيانات التحليل':'آخر إقفال')+' — عدّله لو عايز.'; }
      else { wlv(); q('wa-m').textContent='السهم مش في البيانات — اكتب سعر الدخول بنفسك.'; }
    };
    wlv();
    q('wa-go').onclick=async()=>{
      const t=q('wa-t').value.trim().toUpperCase(), m=q('wa-m'), lv=wlv();
      if(!t||!lv){ m.textContent='اكتب كود السهم وسعر الدخول'; return; }
      m.textContent='بيتبعت...';
      try{
        await sendStock('watch_add',t,{entry:lv.e,stop:lv.st,target:lv.tg});
        const a=myStockActs(); a.push({ticker:t,action:'watch_add'}); localStorage.setItem('stockActs',JSON.stringify(a));
        m.textContent='اتبعت — وقف '+fx(lv.st,3)+' وهدف '+fx(lv.tg,3)+'. السهم هيظهر في القايمة بعد التأكيد.';
      }catch(err){ m.textContent='ما اتبعتش. جرّب تاني'; } };
  };
  const lb=el.querySelector('#stkl');
  if(lb) lb.onclick=()=>{ if(DATA.stocksMasked) DATA.stocks=DATA.stocksMasked; STK_UNLOCK=false; renderStocks(); };
  el.querySelectorAll('[data-sold]').forEach(b=>b.onclick=async()=>{
    const t=b.dataset.sold; if(!confirm('متأكد إنك بعت '+t+'؟')) return;
    b.disabled=true;
    try{ await sendStock('sold',t); const a=myStockActs(); a.push({ticker:t,action:'sold'}); localStorage.setItem('stockActs',JSON.stringify(a)); renderStocks(); }
    catch(e){ b.disabled=false; alert('ما اتبعتش. جرّب تاني'); } });
  const f=el.querySelector('#buyf');
  if(f) f.onsubmit=async e=>{
    e.preventDefault(); const inp=el.querySelector('#buyt'); const t=inp.value.trim().toUpperCase();
    const sh=parseFloat(el.querySelector('#buysh').value), px=parseFloat(el.querySelector('#buypx').value), fe=parseFloat(el.querySelector('#buyfe').value);
    const m=el.querySelector('#buym');
    if(!t||!(sh>0)||!(px>0)){ m.textContent='اكتب كود السهم وعدد الأسهم وسعر الشراء'; return; }
    m.textContent='بيتبعت...';
    let pin=localStorage.getItem('officePin'); if(pin===null){ pin=prompt('رمز الأمان (لو اتفقت عليه). سيبه فاضي لو مفيش')||''; localStorage.setItem('officePin',pin); }
    try{ await sendStock('bought',t,{shares:sh,price:px,...(fe>0?{fees:fe}:{}),pin}); const a=myStockActs(); a.push({ticker:t,action:'bought'}); localStorage.setItem('stockActs',JSON.stringify(a)); inp.value=''; el.querySelector('#buysh').value=''; el.querySelector('#buypx').value=''; el.querySelector('#buyfe').value=''; m.textContent='اتبعت. السهم هيظهر في المراكز المفتوحة بعد التأكيد.'; }
    catch(err){ m.textContent='ما اتبعتش. جرّب تاني'; } };
}

function updateBell(n){ const b=document.getElementById('bellN'); if(!b) return; const c=n||0; b.textContent=c; b.style.display=c>0?'inline-block':'none'; }
function tabFor(v){ if(v==='stocks'||v==='sizer'||v==='set') return 'stocks'; if(['work','board','goal','out'].includes(v)) return 'work'; if(['team','pos','meet','office'].includes(v)) return 'team'; return 'more'; }
const SUBNAV={work:[['work','الحالي'],['board','البورد'],['goal','الأهداف'],['out','المخرجات']],team:[['team','الفريق'],['pos','الوظائف'],['meet','الاجتماعات']]};
function renderSubnav(v){ const host=document.getElementById('subnav'); if(!host) return; const items=SUBNAV[tabFor(v)]||[]; if(!items.length){ host.innerHTML=''; host.style.display='none'; return; } host.style.display='flex'; host.innerHTML=items.map(x=>`<button data-sv="${x[0]}" class="${x[0]===v?'on':''}">${x[1]}</button>`).join(''); host.querySelectorAll('button').forEach(b=>b.onclick=()=>navGo(b.dataset.sv)); }
function renderMore(){ const el=document.getElementById('v-more'); if(!el) return;
  const g=[['أسهمك',[['recs','◎','التوصيات','ترشيحات التقرير اليومي'],['analysis','▤','التحليل','مؤشرات ودعم ومقاومة'],['sizer','⌗','حاسبة الصفقة','حجم المركز والوقف'],['set','⚙','إعدادات الأسهم','القواعد والقطاعات']]],
    ['الشغل',[['out','↥','المخرجات','تقارير EGX اليومية'],['board','▥','البورد','تنظيم مهام الشغل'],['goal','⚑','أهداف الأسبوع','مستهدفات الفريق'],['idle','◌','الفاضيين','مين مش مشغول']]],
    ['الفريق',[['pos','▣','وظائف مفتوحة','تعيينات مقترحة'],['meet','◍','الاجتماعات','مواعيد ومحاضر'],['idea','✦','أفكار','أفكار لتحسين التطبيق'],['pend','✓','مستني موافقتك','قرارات محتاجة ردك']]],
    ['عام',[['push','◉','تنبيهات الموبايل','إشعار لما سعر الدخول يوصل'],['ask','؟','اسأل المدير',''],['log','☰','السجل',''],['office','⌂','المكتب 3D','']]]];
  el.innerHTML=g.map(x=>`<div class="mgh">${x[0]}</div><div class="tiles">`+x[1].map(y=>`<button data-m="${y[0]}"><span class="ic">${y[1]}</span><b>${y[2]}</b><span>${y[3]||''}</span></button>`).join('')+'</div>').join('');
  el.querySelectorAll('button[data-m]').forEach(b=>b.onclick=()=>{ const id=b.dataset.m; if(id==='sizer'||id==='set'){ STK_TAB=id; navGo('stocks'); } else navGo(id); }); }
function renderTeam(){ const el=document.getElementById('v-team'); el.innerHTML='<div class="card offcard" id="offcard"><div class="oth"></div><div class="otx"><b style="font-size:14px">المكتب</b><div class="rl">شوف الفريق شغال — اضغط للتكبير</div></div></div>'; for(const a of AGENTS){ const ev=latest(a.id); const s=STATE[ev.state]; el.insertAdjacentHTML('beforeend',`<div class="card"><div class="row"><div class="av" style="background:${a.color}"></div><div><div class="nm">${a.name}</div><div class="rl">${a.role}</div></div></div><div class="stt"><span class="dot" style="background:${s.c}"></span><b>${a.g==='f'?s.f:s.m}</b> · ${ev.text||''}<span class="tm">${ev.t||''}${ev.approx?' تقريبًا':''}</span></div></div>`); } }
function renderBoard(){ const el=document.getElementById('v-board'); el.innerHTML=''; for(const [k,lab] of [...STAGES].reverse()){ const items=(DATA.board||[]).filter(b=>b.stage===k); el.insertAdjacentHTML('beforeend',`<h3>${lab} (${items.length})</h3>`); items.forEach(b=>el.insertAdjacentHTML('beforeend',`<div class="card"><div class="t"><span>${b.title}</span><span class="sb s-${k}">${lab}</span></div></div>`)); } }
document.querySelectorAll('#tbar button').forEach(b=>b.onclick=()=>{ document.querySelectorAll('nav button,.view,#tbar button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); b.scrollIntoView({inline:'center',block:'nearest'}); document.getElementById('v-'+b.dataset.v).classList.add('on'); });
function navGo(v){ const sh=document.getElementById('allSheet'); if(sh) sh.classList.remove('on'); document.body.classList.remove('sh-on'); document.querySelectorAll('nav button,.view').forEach(x=>x.classList.remove('on')); const nb=document.querySelector('nav button[data-v="'+tabFor(v)+'"]'); if(nb) nb.classList.add('on'); const el=document.getElementById('v-'+v); if(!el) return; el.classList.add('on'); renderSubnav(v); if(v==='stocks') renderStocks(); if(v==='push'){ try{ renderPush(); }catch(e){} } onResize(); }
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{ if(b.id==='moreBtn'){ navGo('more'); return; } if(!b.dataset.v) return; navGo(b.dataset.v); });
{ const bell=document.getElementById('bell'); if(bell) bell.onclick=()=>navGo('pend'); }
{ const ob=document.getElementById('offBack'); if(ob) ob.onclick=()=>navGo('team'); }
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('#offcard'); if(c){ navGo('office'); } });
let night=false;
function setNight(n){ night=n; stage.classList.toggle('night',n); document.getElementById('mode').textContent=n?'☀️ نهار':'ليل';
  hemi.intensity=n?.35:1.0; hemi.color.set(n?0x5a6fb5:0xdff1ff); hemi.groundColor.set(n?0x1c2a3a:0xa9c98a); sun.intensity=n?.55:2.6; sun.color.set(n?0x8fa8ff:0xfff1d6); sun.position.set(n?-6:7,12,n?4:6); renderer.toneMappingExposure=n?1.15:1.05;
  lamps.forEach(l=>l.intensity=n?9:0); glowMats.forEach(([m,c,base])=>{ m.emissive.set(c); m.emissiveIntensity=n?(base?1.0:1.3):(base||0); }); }
document.getElementById('mode').onclick=()=>setNight(!night);
function onResize(){ const r=stage.getBoundingClientRect(); if(!r.width) return; renderer.setSize(r.width,r.height,false); camera.aspect=r.width/r.height; camera.fov = r.width/r.height<0.7? 52:34; camera.updateProjectionMatrix(); }
addEventListener('resize',onResize);
const v=new THREE.Vector3();
function updateLabels(){ const r=stage.getBoundingClientRect(); const items=[]; for(const id in CH){ const c=CH[id]; v.set(c.pos.x,c.pose==='sit'?2.05:2.2,c.pos.z); office.localToWorld(v); items.push([c.label,v.clone()]); }
  v.set(-1.0,1.95,3.33); office.localToWorld(v); items.push([bossLabel,v.clone()]);
  const placed=[];
  items.forEach(([el,p])=>{ p.project(camera); let x=(p.x*.5+.5)*r.width, y=(-p.y*.5+.5)*r.height; const w=el.offsetWidth, h=el.offsetHeight; let rx=Math.max(4,Math.min(r.width-w-4,x-w/2)), ry=y-h-4;
    for(let tries=0;tries<12;tries++){ let hit=null;
      for(const q of placed){ if(rx<q.x+q.w+2 && q.x<rx+w+2 && ry<q.y+q.h+2 && q.y<ry+h+2){ hit=q; break; } }
      if(!hit) break; ry=hit.y-h-3; }
    ry=Math.max(2,ry); placed.push({x:rx,y:ry,w,h}); el.style.transform=`translate(${rx}px,${ry}px)`; el.style.zIndex=Math.round(1000-p.z*500); }); }
(function(){ const ray=new THREE.Raycaster(); const p=new THREE.Vector2(); let d0=null;
  const el=renderer.domElement; el.addEventListener('pointerdown',e=>{ d0=[e.clientX,e.clientY,Date.now()]; });
  el.addEventListener('pointerup',e=>{ if(!d0||Math.hypot(e.clientX-d0[0],e.clientY-d0[1])>8||Date.now()-d0[2]>600) return; const r=el.getBoundingClientRect(); p.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1); ray.setFromCamera(p,camera);
    let best=null,bd=1e9; for(const id in CH){ const hits=ray.intersectObject(CH[id].g,true); if(hits.length&&hits[0].distance<bd){bd=hits[0].distance;best=id;} }
    }); })();
function loop(){ const dt=Math.min(clock.getDelta(),.05); controls.update(); updateChars(dt); renderer.render(scene,camera); updateLabels(); requestAnimationFrame(loop); }

// m5: pull-to-refresh
(function(){ let y0=null, pulling=false; const ind=document.createElement('div'); ind.id='ptr'; ind.textContent='اسحب للتحديث'; document.body.appendChild(ind);
  window.addEventListener('touchstart',e=>{ if(window.scrollY<=2&&e.touches.length===1){ y0=e.touches[0].clientY; pulling=true; } },{passive:true});
  window.addEventListener('touchmove',e=>{ if(!pulling) return; const dy=e.touches[0].clientY-y0; if(dy>12&&window.scrollY<=2){ ind.classList.add('on'); const go=dy>70; ind.dataset.go=go?'1':''; ind.textContent=go?'سيب عشان تحدّث':'اسحب للتحديث'; } },{passive:true});
  window.addEventListener('touchend',async()=>{ if(!pulling) return; pulling=false; if(ind.dataset.go==='1'){ ind.textContent='بيحدّث...'; try{ await loadData(); applyState(false); ind.textContent='تم التحديث ✅'; }catch(err){ ind.textContent='ما اتحدّثش، جرّب تاني'; } setTimeout(()=>ind.classList.remove('on'),900); } else ind.classList.remove('on'); ind.dataset.go=''; });
})();

// ===== تنبيه سعر الدخول (جوه الصفحة) =====
const EA_KEY='mt_entry_alert_v1', EA_SOUND='mt_entry_sound_v1', EA_STOP_KEY='mt_stop_alert_v1';
const EA_BAND=0.0015, EA_REARM=0.005, EA_COOL=30*60*1000;
function eaState(){ try{ return JSON.parse(localStorage.getItem(EA_KEY)||'{}')||{} }catch(e){ return {} } }
function eaSave(o){ try{ localStorage.setItem(EA_KEY,JSON.stringify(o)) }catch(e){} }
function eaMuted(){ try{ return localStorage.getItem(EA_SOUND)==='0' }catch(e){ return false } }
function eaCands(){
  const st=DATA.stocks||{}, out=[];
  for(const p of (st.open||[])){ const e=+p.entry, c=+p.current; if(isFinite(e)&&e>0&&isFinite(c)&&c>0) out.push({t:p.stock,entry:e,cur:c,kind:'open'}); }
  for(const w of (st.watchlist||[])){ const e=+w.entry, c=+w.current; if(isFinite(e)&&e>0&&isFinite(c)&&c>0) out.push({t:w.stock,entry:e,cur:c,kind:'watch'}); }
  return out;
}
function eaBeep(){
  if(eaMuted()) return;
  try{
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
    window.__eaAC=window.__eaAC||new AC(); const ac=window.__eaAC;
    if(ac.state==='suspended'){ ac.resume().catch(()=>{}); }
    const t0=ac.currentTime;
    [880,1174].forEach((f,i)=>{ const o=ac.createOscillator(), g=ac.createGain();
      o.type='sine'; o.frequency.value=f;
      g.gain.setValueAtTime(0.0001, t0+i*0.19);
      g.gain.exponentialRampToValueAtTime(0.10, t0+i*0.19+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0+i*0.19+0.17);
      o.connect(g); g.connect(ac.destination); o.start(t0+i*0.19); o.stop(t0+i*0.19+0.19);
    });
  }catch(e){}
}
function eaTitle(items){
  const base=(window.__eaBaseTitle||document.title).replace(/^🔔\s*/,'');
  window.__eaBaseTitle=base;
  document.title='🔔 '+items.map(x=>x.t).join(' · ')+' عند سعر الدخول';
  clearTimeout(window.__eaTT);
  window.__eaTT=setTimeout(()=>{ document.title=base; },180000);
}
function eaBanner(items){
  let el=document.getElementById('eabanner');
  if(!el){
    el=document.createElement('div'); el.id='eabanner';
    const nav=document.getElementById('subnav');
    if(nav&&nav.parentNode) nav.parentNode.insertBefore(el, nav.nextSibling); else document.body.appendChild(el);
  }
  const bell='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#F5B83D" stroke-width="2" stroke-linecap="round" style="display:inline-block;vertical-align:-2px;margin-inline-end:5px"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';
  const rows=items.map(x=>{
    const lbl=x.kind==='open'?(x.cur<x.entry?'مركز مفتوح · رجع لنقطة الدخول':'مركز مفتوح · فوق الدخول شوية'):'قايمة المراقبة · عند مستوى الدخول';
    return '<div class="ei"><div><b dir="ltr">'+escH(x.t)+'</b> <span>'+lbl+'</span></div>'
      +'<div style="text-align:left;white-space:nowrap"><b dir="ltr">'+fx(x.cur,3)+'</b> <span>الدخول <span dir="ltr">'+fx(x.entry,3)+'</span></span></div></div>';
  }).join('');
  el.innerHTML='<div class="eh"><b>'+bell+'وصل سعر الدخول</b><div style="display:flex;gap:6px">'
    +'<button class="eb" id="eaSnd">'+(eaMuted()?'الصوت مقفول':'الصوت شغال')+'</button>'
    +'<button class="eb" id="eaX">تمام</button></div></div>'+rows;
  el.classList.add('on');
  el.querySelector('#eaX').onclick=function(){ el.classList.remove('on'); document.title=(window.__eaBaseTitle||'My Trades'); };
  el.querySelector('#eaSnd').onclick=function(e){
    const m=!eaMuted(); try{ localStorage.setItem(EA_SOUND,m?'0':'1') }catch(err){}
    e.target.textContent=m?'الصوت مقفول':'الصوت شغال';
  };
}
function eaCheck(){
  const st=DATA.stocks||{}; if(!(st.open||st.watchlist)) return;
  const s=eaState(), now=Date.now(), fired=[];
  for(const c of eaCands()){
    const k=c.t+'|'+c.kind, dist=(c.cur-c.entry)/c.entry, rec=s[k]||{armed:true,last:0};
    if(Math.abs(dist)>EA_REARM) rec.armed=true;
    if(rec.armed && Math.abs(dist)<=EA_BAND && (now-(rec.last||0))>EA_COOL){ rec.armed=false; rec.last=now; fired.push(c); }
    s[k]=rec;
  }
  eaSave(s);
  if(fired.length){ eaBanner(fired); eaTitle(fired); eaBeep(); }
}
/* ===== تنبيه الوقف ===== */
function eaStopState(){ try{ return JSON.parse(localStorage.getItem(EA_STOP_KEY)||'{}')||{} }catch(e){ return {} } }
function eaStopSave(o){ try{ localStorage.setItem(EA_STOP_KEY,JSON.stringify(o)) }catch(e){} }
function eaStopCands(){ const st=DATA.stocks||{}, out=[]; for(const p of (st.open||[])){ const s=+p.stop, c=+p.current; if(isFinite(s)&&s>0&&isFinite(c)&&c>0) out.push({t:p.stock,stop:s,cur:c}); } return out; }
function eaStopTitle(items){
  const base=(window.__eaBaseTitle||document.title).replace(/^\u{1F514}\s*/u,'');
  window.__eaBaseTitle=base;
  document.title='\u{1F514} وقف '+items.map(x=>x.t).join(' · ');
  clearTimeout(window.__eaTT);
  window.__eaTT=setTimeout(()=>{ document.title=base; },180000);
}
function eaStopBanner(items){
  let el=document.getElementById('eabanner');
  if(!el){ el=document.createElement('div'); el.id='eabanner'; const nav=document.getElementById('subnav'); if(nav&&nav.parentNode) nav.parentNode.insertBefore(el, nav.nextSibling); else document.body.appendChild(el); }
  const bell='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#F5B83D" stroke-width="2" stroke-linecap="round" style="display:inline-block;vertical-align:-2px;margin-inline-end:5px"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';
  const rows=items.map(x=>'<div class="ei"><div><b dir="ltr">'+escH(x.t)+'</b> <span>مركز مفتوح · تحت الوقف</span></div>'
      +'<div style="text-align:left;white-space:nowrap"><b dir="ltr">'+fx(x.cur,3)+'</b> <span>الوقف <span dir="ltr">'+fx(x.stop,3)+'</span></span></div></div>').join('');
  const ttl='تنبيه وقف'+(items.length===1?' · '+escH(items[0].t):' · '+items.length+' مراكز');
  el.innerHTML='<div class="eh"><b style="white-space:nowrap">'+bell+ttl+'</b><div style="display:flex;gap:6px;flex-shrink:0">'
    +'<button class="eb" id="eaSnd" style="white-space:nowrap">'+(eaMuted()?'الصوت مقفول':'الصوت شغال')+'</button>'
    +'<button class="eb" id="eaX" style="white-space:nowrap">تمام</button></div></div>'+rows;
  el.classList.add('on');
  el.querySelector('#eaX').onclick=function(){ el.classList.remove('on'); document.title=(window.__eaBaseTitle||'My Trades'); };
  el.querySelector('#eaSnd').onclick=function(e){
    const m=!eaMuted(); try{ localStorage.setItem(EA_SOUND,m?'0':'1') }catch(err){}
    e.target.textContent=m?'الصوت مقفول':'الصوت شغال';
  };
}
function eaStopCheck(){
  const st=DATA.stocks||{}; if(!(st.open||[]).length) return;
  const s=eaStopState(), day=todayKey(), fired=[];
  for(const c of eaStopCands()){
    const rec=s[c.t]||{};
    if(c.cur>c.stop){ if(rec.day){ rec.day=null; } }
    else if(rec.day!==day){ rec.day=day; fired.push(c); }
    s[c.t]=rec;
  }
  eaStopSave(s);
  if(!fired.length) return;
  eaStopBanner(fired); eaStopTitle(fired); eaBeep();
  try{ if('serviceWorker' in navigator){ navigator.serviceWorker.getRegistration('./').then(function(reg){ if(reg&&reg.showNotification){ reg.showNotification('تنبيه وقف · '+fired.map(x=>x.t).join(' · '),{body:fired.map(x=>x.t+' '+fx(x.cur,3)+' تحت الوقف '+fx(x.stop,3)).join(' — '),tag:'mt-stop',dir:'rtl',lang:'ar',icon:'./icon-192.png',badge:'./icon-192.png',vibrate:[90,60,90]}); } }).catch(function(){}); } }catch(e){}
}
['pointerdown','touchstart','keydown'].forEach(function(ev){ window.addEventListener(ev,function(){
  try{ const AC=window.AudioContext||window.webkitAudioContext; if(AC){ window.__eaAC=window.__eaAC||new AC(); if(window.__eaAC.state==='suspended') window.__eaAC.resume().catch(()=>{}); } }catch(e){}
},{once:true,passive:true}); });

// ===== تنبيهات الموبايل (Web Push) =====
const PUSH_API='https://mt-alerts.mt-alerts-office.workers.dev';
const VAPID_PUB='BDzOPwoD15d2J_hcepKBmhlJJxfwQLDkFsFJTAXwAPwYJ7femORdNaMd42jDsp6wQYlONTRUrqOzwPM7UE8_wdc';
function urlB64ToUint8Array(b64){ const pad='='.repeat((4-b64.length%4)%4); const s=(b64+pad).replace(/-/g,'+').replace(/_/g,'/'); const raw=atob(s); const out=new Uint8Array(raw.length); for(let i=0;i<raw.length;i++) out[i]=raw.charCodeAt(i); return out; }
function pushIsIOS(){ return /iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1); }
function pushStandalone(){ try{ return (window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true; }catch(e){ return false; } }
function pushSupported(){ return ('serviceWorker' in navigator)&&('PushManager' in window)&&('Notification' in window); }
function pushMsg(t){ const el=document.getElementById('pushMsg'); if(el) el.textContent=t||''; }
async function pushCurrent(){ try{ if(!('serviceWorker' in navigator)) return null; const reg=await navigator.serviceWorker.getRegistration('./'); if(!reg) return null; return await reg.pushManager.getSubscription(); }catch(e){ return null; } }
async function renderPush(){
  const el=document.getElementById('v-push'); if(!el) return;
  const ios=pushIsIOS(), stand=pushStandalone(), sup=pushSupported();
  const sub=await pushCurrent();
  const perm=(('Notification' in window)?Notification.permission:'denied');
  let st,cls;
  if(sub) st='شغال ✅ — التنبيهات مفعّلة على الجهاز ده';
  else if(!sup) st='المتصفح ده مش بيدعم الإشعارات';
  else if(perm==='denied') st='الإشعارات مقفولة من إعدادات المتصفح — افتحها واسمح';
  else st='مقفولة — اضغط «تشغيل التنبيهات»';
  const steps = (ios&&!stand)
    ? '<div class="card"><div class="rl" style="margin-bottom:6px">على iPhone لازم تضيف التطبيق على الشاشة الرئيسية الأول:</div>'
      + '<div class="rl">١. افتح الموقع في Safari → زر المشاركة ↑ → «إضافة إلى الشاشة الرئيسية» → «إضافة».</div>'
      + '<div class="rl" style="margin-top:6px">٢. افتحه من الأيقونة على الشاشة الرئيسية، وبعدين اضغط «تشغيل التنبيهات» ووافق على السماح.</div></div>'
    : '';
  el.innerHTML='<h3>تنبيهات الموبايل</h3>'
    + '<div class="card"><div class="rl">إشعار على الموبايل لما سعر الدخول يوصل، حتى والتطبيق مقفول.</div>'
    + '<div class="rl" id="pushState" style="margin-top:8px;color:'+(sub?'var(--green)':'var(--mut)')+'">'+st+'</div>'
    + '<button class="go" id="pushBtn" style="border:0;width:100%;margin-top:8px">'+(sub?'تحديث التسجيل':'تشغيل التنبيهات')+'</button>'
    + '<button class="go" id="pushTest" style="border:0;width:100%;margin-top:6px;background:var(--navy3);color:var(--txt)">جرّب التنبيه</button>'
    + '<div class="rl" id="pushMsg" style="margin-top:6px"></div></div>'
    + steps;
  const b=document.getElementById('pushBtn'), t=document.getElementById('pushTest');
  if(b) b.onclick=pushEnable;
  if(t) t.onclick=pushTest;
}
function pushTimeout(p,ms,label){ return Promise.race([p,new Promise(function(_,rej){ setTimeout(function(){ rej(new Error('وقت أطول من اللازم في: '+label)); },ms); })]); }
async function pushEnable(){
  pushMsg('بنجهّز...');
  try{
    if(!pushSupported()){ pushMsg('المتصفح ده مش بيدعم الإشعارات. على iPhone محتاج iOS 16.4 أو أحدث ومن الأيقونة على الشاشة الرئيسية.'); return; }
    pushMsg('بنسجّل خدمة الإشعارات...');
    await pushTimeout(navigator.serviceWorker.register('./sw.js'),15000,'تسجيل الخدمة');
    const reg=await pushTimeout(navigator.serviceWorker.ready,15000,'تجهيز الخدمة');
    pushMsg('بنطلب السماح بالإشعارات...');
    const perm=await pushTimeout(Notification.requestPermission(),20000,'طلب السماح');
    if(perm!=='granted'){ pushMsg('لازم توافق على السماح بالإشعارات.'); renderPush(); return; }
    pushMsg('بنربط الجهاز...');
    let sub=await pushTimeout(reg.pushManager.getSubscription(),15000,'قراءة التسجيل');
    if(!sub){ sub=await pushTimeout(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlB64ToUint8Array(VAPID_PUB)}),25000,'ربط الجهاز بالسيرفر'); }
    pushMsg('بنبعت التسجيل للسيرفر...');
    const r=await pushTimeout(fetch(PUSH_API+'/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subscription:sub.toJSON(),ua:navigator.userAgent})}),20000,'إرسال التسجيل');
    if(!r.ok) throw new Error('server '+r.status);
    pushMsg('تم ✅ هتوصلك إشعارات على الجهاز ده.');
    renderPush();
  }catch(e){ pushMsg('ما نجحش: '+(e&&e.message?e.message:e)); }
}
async function pushTest(){
  pushMsg('بنبعت تجربة...');
  try{
    const sub=await pushCurrent();
    if(!sub){ pushMsg('شغّل التنبيهات الأول.'); return; }
    const r=await fetch(PUSH_API+'/test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})});
    pushMsg(r.ok?'اتبعتت — المفروض يوصلك إشعار دلوقتي.':'ما اتبعتتش ('+r.status+') — جرّب تاني.');
  }catch(e){ pushMsg('ما اتبعتتش: '+(e&&e.message?e.message:e)); }
}

(async()=>{ await loadData(); onResize(); applyState(true);
  const q=new URLSearchParams(location.search); if(q.get('night')==='1') setNight(true); if(q.get('dist')){ const k=+q.get('dist'); camera.position.sub(controls.target).multiplyScalar(k).add(controls.target); } if(q.get('look')){ const [x,z]=q.get('look').split(',').map(Number); controls.target.set(x,0.6,z); camera.position.x+=x; camera.position.z+=z; }
  if(q.get('tab')){ navGo(q.get('tab')); }
  // Instant mode (screenshots): jump to destinations
  if(q.get('instant')==='1'){ for(const id in CH){ const c=CH[id]; if(c.path.length){ const l=c.path[c.path.length-1]; c.pos.copy(l); c.path=[]; arrive(c); c.g.rotation.y=c.dest.face; } } }
  try{ eaCheck(); }catch(e){}
  try{ eaStopCheck(); }catch(e){}
  try{ if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(function(){}); }catch(e){}
  loop(); const CURV=((document.querySelector('script[src*="main.js"]')||{}).src||'').split('v=')[1]||'';
  setInterval(async()=>{ await loadData(); applyState(false); try{ eaCheck(); }catch(e){}
    try{ eaStopCheck(); }catch(e){}
    try{ const h=await (await fetch('index.html?'+Date.now())).text(); const m=h.match(/main\.js\?v=([0-9a-z]+)/); if(m&&CURV&&m[1]!==CURV){ location.reload(); } }catch(e){}
  },60000);
  setTimeout(()=>{ const l=document.getElementById('load'); l.style.opacity=0; setTimeout(()=>l.remove(),600); },900);
  window.__ready=true;
})();
