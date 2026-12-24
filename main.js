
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
  const FB=()=>({meta:{status:'مفيش بيانات',sample:true},events:[],board:[]});
  const R=await Promise.allSettled([
    fetch('office.json?'+Date.now()),
    fetch('https://borsa-bebasata.pages.dev/stocks.json?'+Date.now()),
    fetch('https://my-trades.pages.dev/private.json?'+Date.now(),{method:'HEAD'}),
    fetch('analysis.json?'+Date.now())
  ]);
  const ro=R[0], rs=R[1], rp=R[2], ra=R[3];
  if(ro.status==='fulfilled'&&ro.value.ok){ try{ DATA=norm(await ro.value.json()); }catch(e){ DATA = DATA || FB(); } }
  else DATA = DATA || FB();
  if(rs.status==='fulfilled'&&rs.value.ok){ try{ const sj=await rs.value.json(); DATA.stocks=sj; if(keepStocks) DATA.stocksMasked=sj; }catch(e){} }
  if(keepStocks) DATA.stocks = keepStocks;
  if(rp.status==='fulfilled') DATA.privExists = rp.value.ok;
  else if(DATA.privExists===undefined) DATA.privExists = true;
  if(ra.status==='fulfilled'&&ra.value.ok){ try{ ANALYSIS=await ra.value.json(); }catch(e){} }
}
function newestUpdate(){ const c=[]; try{ const st=DATA&&DATA.stocks; if(st){ if(st.updated) c.push(st.updated); if(st.intraday&&st.intraday.ts) c.push(st.intraday.ts); } }catch(e){} try{ if(DATA&&DATA.meta&&DATA.meta.updated) c.push(DATA.meta.updated); }catch(e){} const t=c.map(x=>Date.parse(x)).filter(n=>!isNaN(n)); return t.length?new Date(Math.max.apply(null,t)):null; }
function ageBadge(){ const u=newestUpdate(); if(!u) return ''; const mins=Math.round((Date.now()-u.getTime())/60000); const tz={timeZone:'Africa/Cairo'}; const same=u.toLocaleDateString('en-CA',tz)===new Date().toLocaleDateString('en-CA',tz); const hm=u.toLocaleTimeString('ar-EG-u-nu-latn',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:'Africa/Cairo'}); const when=same?hm:u.toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long',timeZone:'Africa/Cairo'})+' '+hm; return '<span class="badge '+(same?'live':'old')+'">بيانات حقيقية · آخر تحديث '+when+'</span>'; }
function dayLabel(ts){ const d=new Date(ts); const today=new Date(); const y=new Date(Date.now()-864e5); const same=(a,b)=>a.toDateString()===b.toDateString(); const hm=d.toLocaleTimeString('ar-EG-u-nu-latn',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Africa/Cairo'}); const day=same(d,today)?'النهاردة':same(d,y)?'امبارح':d.toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long',timeZone:'Africa/Cairo'}); return [day,hm]; }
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
  for(const x of o){ const [day,hm]=x.ts?dayLabel(x.ts):['',''] ; if(day!==cur){cur=day; so+=`<h3>${day}</h3>`;} so+=`<div class="logrow"><div><div class="lg-tx" style="font-weight:600">${x.title||''}${x.link?` · <a href="${x.link}" target="_blank" rel="noopener" style="color:#f0cf7a">فتح</a>`:''}</div></div><span class="tm">${hm}</span></div>`; }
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
  const ok=await askSend('office-decision',{type:'decision',id,decision,comment,pin,ts:new Date().toISOString()}); if(!ok) throw 0;
  const a=myDec(); const it=((DATA&&DATA.pending)||[]).find(p=>p.id===id); a[id]={id,decision,comment,vts:it?it.ts:null,ts:new Date().toISOString(),local:!it}; localStorage.setItem('officeDec',JSON.stringify(a)); }
document.addEventListener('input',e=>{ const c=e.target.dataset&&e.target.dataset.c; if(c) DRAFT[c]=e.target.value; });
document.addEventListener('click',async e=>{ const b=e.target.closest&&e.target.closest('button[data-d]'); if(!b) return; if(navigator.vibrate){try{navigator.vibrate(b.dataset.d==='approve'?25:[15,30,15]);}catch(err){}} const id=b.dataset.id, dec=b.dataset.d; const ta=document.querySelector(`textarea[data-c="${id}"]`); const comment=(ta&&ta.value.trim())||''; const msg=document.getElementById('dm-'+id);
  if(dec==='reject'&&!comment){ msg.textContent='اكتب التعديل المطلوب الأول'; return; }
  b.disabled=true; msg.textContent='بيتبعت...'; try{ await sendDecision(id,dec,comment); renderTop(); }catch(err){ b.disabled=false; msg.textContent='اتحفظت على الجهاز وهتتبعت لوحدها أول ما الاتصال يرجع.'; } });
const ASK_URL='/api/ask';
const PEND_KEY='mt_pending_v1';
function pendGet(){ try{ return JSON.parse(localStorage.getItem(PEND_KEY)||'[]') }catch(e){ return [] } }
function pendSet(a){ try{ localStorage.setItem(PEND_KEY,JSON.stringify(a.slice(-30))) }catch(e){} }
function pendCount(){ return pendGet().length }
function pendAdd(title,payload){ const a=pendGet(); a.push({title,payload,ts:new Date().toISOString()}); pendSet(a); }
async function askSend(title,payload){
  try{
    const r=await fetch(ASK_URL,{method:'POST',headers:{Title:title},body:JSON.stringify(payload)});
    if(r.ok) return true;
  }catch(e){}
  pendAdd(title,payload);
  return false;
}
function mtToast(txt){
  try{
    let el=document.getElementById('mttoast');
    if(!el){ el=document.createElement('div'); el.id='mttoast';
      el.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:22px;z-index:120;background:rgba(12,16,26,.96);border:1px solid rgba(245,184,61,.4);color:#EEF2FA;font:600 12.5px system-ui,sans-serif;padding:9px 14px;border-radius:999px;box-shadow:0 12px 30px rgba(0,0,0,.5);max-width:88vw;text-align:center';
      document.body.appendChild(el); }
    el.textContent=txt; el.style.display='block';
    clearTimeout(window.__mtToastT); window.__mtToastT=setTimeout(()=>{ try{ el.style.display='none'; }catch(e){} },4500);
  }catch(e){}
}
async function askFlush(){
  const a=pendGet(); if(!a.length) return;
  const left=[];
  for(const it of a){
    let ok=false;
    try{ const r=await fetch(ASK_URL,{method:'POST',headers:{Title:it.title},body:JSON.stringify(it.payload)}); ok=r.ok; }catch(e){}
    if(!ok) left.push(it);
  }
  pendSet(left);
  try{ if(document.getElementById('v-stocks')) renderStocks(); }catch(e){}
}
if(typeof window!=='undefined'){ setInterval(()=>{ try{ askFlush(); }catch(e){} },45000); }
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
  const ok=await askSend('office-hire',{type:'hire',company:HIRE_COMPANY,role,candidate,name:name||'',ts:new Date().toISOString()});
  if(!ok) throw 0;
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
    catch(e){ b.disabled=false; alert('اتحفظت على الجهاز وهتتبعت لوحدها أول ما الاتصال يرجع.'); }
  });
}
function myQs(){ try{return JSON.parse(localStorage.getItem('officeQs')||'[]')}catch(e){return []} }
function renderAsk(){ const el=document.getElementById('v-ask'); if(!el) return; const qa=DATA.qa||[]; const mine=myQs();
  let list=''; for(const q of mine.slice().reverse()){ const a=qa.find(z=>z.id===q.id); list+=`<div class="card"><div class="rl">سؤالك</div><div class="wk">${q.text.replace(/</g,'&lt;')}</div>${a&&a.answer?`<div class="ans"><b>Hossam:</b> ${a.answer}</div>`:'<div class="pn">اتبعت. مستني ردّ Hossam</div>'}</div>`; }
  { const mineIds=new Set(mine.map(q=>q.id)); const past=qa.filter(z=>!mineIds.has(z.id)&&z.answer).sort((a,b)=>String(b.ts||'').localeCompare(String(a.ts||'')));
    for(const z of past){ list+=`<div class="card"><div class="rl">سؤال سابق</div><div class="wk">${String(z.question||z.text||'').replace(/</g,'&lt;')}</div><div class="ans"><b>Hossam:</b> ${String(z.answer).replace(/</g,'&lt;')}</div></div>`; } }
  if(!el.querySelector('form')) el.innerHTML='<form id="askf"><div class="rl" style="margin:4px 2px 8px">اكتب سؤالك لـ Hossam (المدير). الرد بيظهر هنا تحت لما ترد، وممكن ياخد وقت.</div><textarea id="askt" rows="3" placeholder="اكتب سؤالك هنا"></textarea><button type="submit" class="go" style="border:0;margin-top:8px">ابعت</button><div id="askm" class="pn"></div></form><div id="askl"></div>';
  el.querySelector('#askl').innerHTML=list;
  const f=el.querySelector('#askf'); if(!f.onsubmit) f.onsubmit=async e=>{ e.preventDefault(); const t=el.querySelector('#askt').value.trim(); if(!t) return; const id='q'+Date.now().toString(36); const msg=el.querySelector('#askm'); msg.textContent='بيتبعت...'; try{ const ok=await askSend('office-question',{id,agent:'hossam',text:t,ts:new Date().toISOString()}); if(!ok) throw 0; const a=myQs(); a.push({id,text:t}); localStorage.setItem('officeQs',JSON.stringify(a)); el.querySelector('#askt').value=''; msg.textContent='اتبعت'; renderAsk(); }catch(err){ msg.textContent='اتحفظت على الجهاز وهتتبعت لوحدها أول ما الاتصال يرجع.'; } }; }
function latest(id){
  const evs = (DATA.events||[]).filter(e=>e.agent===id).sort((a,b)=>String(a.ts||a.t).localeCompare(String(b.ts||b.t)));
  return evs[evs.length-1] || {state:'notstarted',place:'desk',text:'لسه ما بدأ',t:''};
}

/* ===== رسم الشاشات ===== */
function renderAll(){
  document.getElementById('status').innerHTML='<span class="hdsub">محفظتك وتوصيات البورصة</span> '+(DATA.meta.sample?'<span class="badge">بيانات تجريبية</span>':ageBadge());
  renderTeam(); renderBoard(); renderLog(); renderTop(); renderStocks(); renderRecs(); renderAnalysis(); renderMore();
  try{ renderSidebar(); }catch(e){}
}

/* ================= UI ================= */
/* ===== EGX report company: stocks tab ===== */
function myStockActs(){ try{ return JSON.parse(localStorage.getItem('stockActs')||'[]'); }catch(e){ return []; } }
async function sendStock(action,ticker,extra){
  const ok=await askSend('office-stock',Object.assign({type:'stock',action,ticker,ts:new Date().toISOString()},extra||{}));
  if(!ok) throw 0; }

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
  const [rsiT,rsiC]=rsiStat(ind.RSI14);
  const tw=takeaway(x);
  const trend=x.trend_60d==='up'?['صاعد','#8ff0c2']:x.trend_60d==='down'?['هابط','#ffb0a8']:['عرضي','#f0cf7a'];
  const scoreCol=(x.score||0)>=5?'#8ff0c2':(x.score||0)>=3.5?'#f0cf7a':'#ffb0a8';
  const macdDir=ind.MACD?(ind.MACD.dir==='bullish'?['شرائي','#8ff0c2']:['هابط','#ffb0a8']):['','#9fb0cf'];
  const stochK=ind.Stoch?ind.Stoch.K:null;
  const stochT=stochK==null?'':(stochK>=80?'تشبع شرائي':(stochK<=20?'تشبع بيعي':'محايد'));
  const stochC=stochK==null?'#9fb0cf':(stochK>=80?'#ffb0a8':(stochK<=20?'#8ff0c2':'#9fb0cf'));
  const px=+x.close;
  const rsi=+ind.RSI14;
  const rsiPos=isFinite(rsi)?Math.max(0,Math.min(100,rsi)):null;
  const dist=v=>(isFinite(px)&&px>0&&isFinite(+v))?(((+v-px)/px*100)):null;
  const dstr=v=>{const d=dist(v); if(d==null) return ''; return (d>0?'+':'')+d.toFixed(1)+'%';};
  const lvlRow=(v,kind)=>{const d=dist(v); return '<div class="anL"><span class="anLk">'+(kind==='res'?'مقاومة':'دعم')+'</span><b dir="ltr">'+escH(String(v))+'</b><i dir="ltr" class="'+(d!=null&&Math.abs(d)<=1.5?'near':'')+'">'+dstr(v)+'</i></div>';};
  const res=(x.resistance||[]).slice().sort((a,b)=>b-a);
  const sup=(x.support||[]).slice().sort((a,b)=>b-a);
  const ladder='<div class="anLad">'+res.map(v=>lvlRow(v,'res')).join('')
    +'<div class="anLpx"><span>الإقفال</span><b dir="ltr">'+(isFinite(px)?px:'-')+'</b><i>'+priceNote()+'</i></div>'
    +sup.map(v=>lvlRow(v,'sup')).join('')+'</div>';
  const rsiG=rsiPos!=null?('<div class="anG"><i style="right:'+rsiPos+'%"></i></div>'):'';
  const inds='<div class="anInd">'
    +'<div class="anI"><span>RSI (14)</span><b dir="ltr">'+(ind.RSI14??'-')+'</b><i style="color:'+rsiC+'">'+rsiT+'</i>'+rsiG+'</div>'
    +'<div class="anI"><span>MACD</span><b dir="ltr">'+(ind.MACD?ind.MACD.value:'-')+'</b><i style="color:'+macdDir[1]+'">'+macdDir[0]+'</i></div>'
    +'<div class="anI"><span>Stochastic</span><b dir="ltr">'+(ind.Stoch?(ind.Stoch.K+' / '+ind.Stoch.D):'-')+'</b><i style="color:'+stochC+'">'+(stochT||'—')+'</i></div>'
    +'</div>';
  const lines=(x.analysis_ar&&x.analysis_ar.length)?'<details class="anDet"><summary>تفاصيل التحليل</summary><div>'+x.analysis_ar.map(t=>'<div class="wk">'+escH(t)+'</div>').join('')+'</div></details>':'';
  const tv=x.tradingview?'<a class="anTv" href="'+escH(x.tradingview)+'" target="_blank" rel="noopener">الشارت على TradingView</a>':'';
  return '<div class="card anCard">'
    +'<div class="anH"><span class="sb" style="'+stanceStyle(x.stance)+';flex-shrink:0">'+escH((x.stance||'').replace(/\s*\(.*?\)\s*/g,''))+'</span>'
    +'<div class="anHT"><b dir="ltr">'+escH(x.ticker)+'</b><span>'+escH(x.name_ar||'')+'</span></div>'
    +'<div class="anScore" dir="ltr"><b style="color:'+scoreCol+'">'+(x.score!=null?x.score:'-')+'</b><span>/10</span></div></div>'
    +'<div class="anHero"><div class="anPx"><span>الإقفال</span><b dir="ltr">'+(isFinite(px)?px:'-')+'</b><i>'+priceNote()+'</i></div>'
    +'<div class="anTr">'+(function(){const sp=spark60(x.ticker); return sp?('<span>الترند 60 يوم · <b style="color:'+trend[1]+'">'+trend[0]+'</b></span>'+sp):'<span>مفيش تاريخ أسعار كفاية</span>';})()+'</div></div>'
    +inds+ladder
    +'<div class="anTake"><b>الخلاصة</b><span style="color:'+tw[1]+'">'+tw[0]+'</span></div>'
    +lines+tv+'</div>';
}
function trend7(t){
  const arr=((DATA&&DATA.stocks&&DATA.stocks.closes_7d)||{})[t]||[];
  if(arr.length<2) return {lbl:'لسه بتتجمّع',col:'#9fb0cf',sub:arr.length+'/2 يوم'};
  const first=arr[0][1], last=arr[arr.length-1][1];
  if(!first||!last) return {lbl:'-',col:'#9fb0cf',sub:''};
  const pct=(last-first)/first*100;
  const r=pct>1?{lbl:'صاعد',col:'#8ff0c2'}:pct<-1?{lbl:'هابط',col:'#ffb0a8'}:{lbl:'عرضي',col:'#f0cf7a'};
  r.sub=pcs(pct)+' · '+arr.length+' أيام';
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
  const d0=arr[0][0], dN=arr[arr.length-1][0], dM=arr[Math.floor(arr.length/2)][0];
  const dlbl=d=>{ const x=new Date(d); return isNaN(x.getTime())?String(d):(x.getDate()+' '+AR_MON[x.getMonth()]); };
  return `<svg class="sp60" viewBox="0 0 88 22" preserveAspectRatio="none" style="display:block;width:100%;height:48px;margin:6px 0 0"><polyline points="${pts}" fill="none" stroke="${up?'#8ff0c2':'#ffb0a8'}" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`
    +`<div class="sp60x"><span dir="ltr">${dlbl(d0)}</span><span dir="ltr">${dlbl(dM)}</span><span dir="ltr">${dlbl(dN)}</span></div>`;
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
   +`<div style="background:#0e1e3d;border:1px solid #1b3466;border-radius:8px;padding:6px 4px;text-align:center"><div style="color:#9fb0cf;font-size:10.5px">الترند 7 أيام</div><div style="font-weight:700;font-size:13px;color:${t7w.col};margin-top:2px">${t7w.lbl}</div><div dir="ltr" style="color:#9fb0cf;font-size:9px;margin-top:2px">${t7w.sub}</div>${spark7(w.stock)}</div>`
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
  const stochK=ind.Stoch?ind.Stoch.K:null;
  const stochT=stochK==null?'':(stochK>=80?'تشبع شرائي':(stochK<=20?'تشبع بيعي':'محايد'));
  const stochC=stochK==null?'#9fb0cf':(stochK>=80?'#ffb0a8':(stochK<=20?'#8ff0c2':'#9fb0cf'));
  const rsi=+ind.RSI14; const rsiPos=isFinite(rsi)?Math.max(0,Math.min(100,rsi)):null;
  const px=+x.close;
  const dist=v=>(isFinite(px)&&px>0&&isFinite(+v))?(((+v-px)/px*100)):null;
  const dstr=v=>{const d=dist(v); if(d==null) return ''; return (d>0?'+':'')+d.toFixed(1)+'%';};
  const lvlRow=(v,kind)=>{const d=dist(v); return '<div class="anL"><span class="anLk">'+(kind==='res'?'مقاومة':'دعم')+'</span><b dir="ltr">'+escH(String(v))+'</b><i dir="ltr" class="'+(d!=null&&Math.abs(d)<=1.5?'near':'')+'">'+dstr(v)+'</i></div>';};
  const res=(x.resistance||[]).slice().sort((a,b)=>b-a);
  const sup=(x.support||[]).slice().sort((a,b)=>b-a);
  const ladder='<div class="anLad">'+res.map(v=>lvlRow(v,'res')).join('')
    +'<div class="anLpx"><span>الإقفال</span><b dir="ltr">'+(isFinite(px)?px:'-')+'</b><i>'+priceNote()+'</i></div>'
    +sup.map(v=>lvlRow(v,'sup')).join('')+'</div>';
  const rsiG=rsiPos!=null?('<div class="anG"><i style="right:'+rsiPos+'%"></i></div>'):'';
  return '<div class="anPos">'
    +'<div class="anH"><span class="sb" style="'+stanceStyle(x.stance)+';flex-shrink:0">'+escH((x.stance||'').replace(/\s*\(.*?\)\s*/g,''))+'</span>'
    +'<div class="anHT"><b>التحليل الفني</b><span>تقرير '+(ANALYSIS&&ANALYSIS.report_date?escH(ANALYSIS.report_date):'')+'</span></div>'
    +'<div class="anScore" dir="ltr"><b style="color:'+scoreCol+'">'+(x.score!=null?x.score:'-')+'</b><span>/10</span></div></div>'
    +'<div class="anHero"><div class="anPx"><span>الإقفال</span><b dir="ltr">'+(isFinite(px)?px:'-')+'</b><i>'+priceNote()+'</i></div>'
    +'<div class="anTr">'+(function(){const sp=spark60(x.ticker); return sp?('<span>60 يوم · <b style="color:'+trend[1]+'">'+trend[0]+'</b> &nbsp;|&nbsp; 7 أيام · <b style="color:'+t7.col+'">'+t7.lbl+'</b></span>'+sp):'<span>مفيش تاريخ أسعار كفاية</span>';})()+'</div></div>'
    +'<div class="anInd">'
    +'<div class="anI"><span>RSI (14)</span><b dir="ltr">'+(ind.RSI14??'-')+'</b><i style="color:'+rsiC+'">'+rsiT+'</i>'+rsiG+'</div>'
    +'<div class="anI"><span>MACD</span><b dir="ltr">'+(ind.MACD?ind.MACD.value:'-')+'</b><i style="color:'+macdDir[1]+'">'+macdDir[0]+'</i></div>'
    +'<div class="anI"><span>Stochastic</span><b dir="ltr">'+(ind.Stoch?(ind.Stoch.K+' / '+ind.Stoch.D):'-')+'</b><i style="color:'+stochC+'">'+(stochT||'—')+'</i></div>'
    +'</div>'+ladder
    +'<div class="anTake"><b>الخلاصة</b><span style="color:'+tw[1]+'">'+tw[0]+'</span></div>'
    +'</div>';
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
  const why=[trend[0]+' 60 يوم',(x.score!=null?'تقييم '+x.score+'/10':''),(rsi!=null?'RSI '+rsi:'')].filter(Boolean).join(' · ');
  let det='';
  det+=mtbl('بيانات',[['الإقفال',x.close??'-'],['التقييم',x.score!=null?x.score+'/10':'-'],['الترند 60 يوم',trend[0],'rtl']]);
  if(L) det+=mtbl('المستويات',[['منطقة الدخول',L.e1+'–'+L.e2],['الوقف',L.stop],['هدف 1',L.t1||'-'],['هدف 2',L.t2||'-']]);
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
function renderRecs(host){
  const el=host||document.getElementById('v-recs'); if(!el) return;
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
function trackerSheetHTML(){
  const tr=((ANALYSIS&&ANALYSIS.tracker_summary)||[]).filter(r=>(r.status||'')!=='انتهى');
  if(!tr.length) return '';
  const d2=x=>{ const m=String(x||'').match(/^(\d{4})-(\d{2})-(\d{2})/); return m?m[3]+'/'+m[2]:escH(x||'-'); };
  let h='<div id="recSheetWrap">'+anlSec('شيت التوصيات',tr.length);
  h+='<div class="card" style="padding:8px;overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px">'
    +'<tr><th style="text-align:right;color:#f0cf7a;padding:6px;border-bottom:1px solid #1b3466">السهم</th><th style="text-align:right;color:#f0cf7a;padding:6px;border-bottom:1px solid #1b3466">أول ترشيح</th><th style="text-align:right;color:#f0cf7a;padding:6px;border-bottom:1px solid #1b3466">سعر الترشيح</th><th style="text-align:right;color:#f0cf7a;padding:6px;border-bottom:1px solid #1b3466">آخر سعر</th><th style="text-align:right;color:#f0cf7a;padding:6px;border-bottom:1px solid #1b3466">التغير</th><th style="text-align:right;color:#f0cf7a;padding:6px;border-bottom:1px solid #1b3466">الحالة</th></tr>';
  let i=0;
  for(const r of tr){
    const bg=(i++%2)?'background:#0e1e3d;':'';
    const ch=parseFloat(r.change_pct||'0');
    const chCol=ch>0?'#8ff0c2':ch<0?'#ffb0a8':'#9fb0cf';
    const chTxt=(ch>0?'+':'')+(r.change_pct||'0')+'%';
    h+=`<tr style="${bg}"><td dir="ltr" style="padding:6px;font-weight:700">${escH(r.ticker)}</td><td dir="ltr" style="padding:6px;text-align:right;white-space:nowrap">${d2(r.first_pick_date)}</td><td dir="ltr" style="padding:6px;text-align:right">${escH(r.first_pick_price||'-')}</td><td dir="ltr" style="padding:6px;text-align:right">${escH(r.last_price||'-')}</td><td dir="ltr" style="padding:6px;text-align:right;color:${chCol};font-weight:700;white-space:nowrap">${chTxt}</td><td style="padding:6px"><span class="sb" style="${stanceStyle(r.current_stance||r.status||'')}">${escH(r.current_stance||r.status||'')}</span></td></tr>`;
  }
  h+='</table><div class="rl" style="font-size:11px;margin-top:8px;text-align:center">عمود «آخر سعر» = '+priceNote()+'</div></div></div>';
  return h;
}
function renderAnalysis(host){
  const el=host||document.getElementById('v-analysis'); if(!el) return;
  if(!ANALYSIS||!ANALYSIS.stocks){ el.innerHTML=emptyMsg('التحليل بيتحدّث هنا يوميًا مع التقرير'); return; }
  const held=new Set();
  try{ const st=DATA&&DATA.stocks||{}; (st.open||[]).forEach(p=>{ if(p&&(p.stock||p.ticker)) held.add(p.stock||p.ticker); }); (st.portfolio||[]).forEach(p=>{ if(p&&p.ticker&&p.status!=='sold') held.add(p.ticker); }); }catch(e){}
  const picks=ANALYSIS.stocks.filter(x=>x.role==='pick'&&!held.has(x.ticker));
  const hasSheet=((ANALYSIS.tracker_summary||[]).filter(r=>(r.status||'')!=='انتهى')).length>0;
  let h=`<div class="card" style="padding:10px 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="color:#f0cf7a;font-weight:700;font-size:13px">تحليل تقرير ${escH(ANALYSIS.report_date||'')}</span><span class="rl" style="font-size:12px">المؤشرات والدعم والمقاومة · أسهم مش في المحفظة</span>`
    +(hasSheet?`<button id="jumpSheet" style="margin-inline-start:auto;border:1px solid rgba(245,184,61,.45);background:rgba(245,184,61,.12);color:#f0cf7a;border-radius:99px;padding:5px 12px;font:700 12px inherit;font-family:inherit;cursor:pointer;white-space:nowrap">شيت التوصيات ↓</button>`:'')
    +`</div>`;
  h+= picks.length? (anlSec('التحليل',picks.length)+picks.map(stockCard).join('')) : emptyMsg('مفيش أسهم خارج المحفظة في تقرير النهاردة');
  h+=trackerSheetHTML();
  el.innerHTML=h;
  { const jb=el.querySelector('#jumpSheet'); if(jb) jb.onclick=function(){ const w=document.getElementById('recSheetWrap'); if(w){ try{ w.scrollIntoView({behavior:'smooth',block:'start'}); }catch(e){ w.scrollIntoView(); } } }; }
}
let STK_TAB='dash'; let STK_UNLOCK=false; let SZ_PREFILL=null;
const b64d=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
async function stkKey(pw,salt,iter){const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);}
async function stkDecrypt(p,pw){const key=await stkKey(pw,b64d(p.salt),p.iter);const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(p.iv)},key,b64d(p.ct));return JSON.parse(new TextDecoder().decode(pt));}
function mtToday(){ try{ return new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'}); }catch(e){ return new Date().toISOString().slice(0,10); } }
function idbOpen(){ return new Promise((res,rej)=>{ try{ const r=indexedDB.open('mt_unlock',1); r.onupgradeneeded=()=>{ try{ r.result.createObjectStore('k'); }catch(e){} }; r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }catch(e){ rej(e); } }); }
async function idbSet(k,v){ try{ const db=await idbOpen(); await new Promise((res,rej)=>{ const tx=db.transaction('k','readwrite'); tx.objectStore('k').put(v,k); tx.oncomplete=()=>res(); tx.onerror=()=>rej(tx.error); }); return true; }catch(e){ return false; } }
async function idbGet(k){ try{ const db=await idbOpen(); return await new Promise((res,rej)=>{ const tx=db.transaction('k','readonly'); const rq=tx.objectStore('k').get(k); rq.onsuccess=()=>res(rq.result); rq.onerror=()=>rej(rq.error); }); }catch(e){ return null; } }
async function idbDel(k){ try{ const db=await idbOpen(); await new Promise((res)=>{ const tx=db.transaction('k','readwrite'); tx.objectStore('k').delete(k); tx.oncomplete=()=>res(); tx.onerror=()=>res(); }); }catch(e){} }
async function stkApplyPriv(priv,key){
  try{
    const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(priv.iv)},key,b64d(priv.ct));
    const full=JSON.parse(new TextDecoder().decode(pt));
    if(!full||!Array.isArray(full.open)||!full.open.length||full.open.some(p=>p.cost==null||p.target_profit==null||p.risk_egp==null||p.unreal_pl==null)) return false;
    DATA.priv=priv; DATA.stocksMasked=DATA.stocks; DATA.stocks=full;
    { const m=DATA.stocksMasked; if(m){ const mp={}; (m.open||[]).forEach(x=>mp[x.stock]=x.current); (DATA.stocks.open||[]).forEach(x=>{ if(mp[x.stock]!=null) x.current=mp[x.stock]; }); const mw={}; (m.watchlist||[]).forEach(x=>mw[x.stock]=x); (DATA.stocks.watchlist||[]).forEach(x=>{ const w=mw[x.stock]; if(w&&w.current!=null){ x.current=w.current; x.change_pct=w.change_pct; } }); if(m.intraday) DATA.stocks.intraday=m.intraday; if(m.closes_60d) DATA.stocks.closes_60d=m.closes_60d; } }
    return true;
  }catch(e){ return false; }
}
async function stkAutoUnlock(){
  try{
    const rec=await idbGet('k'); if(!rec||!rec.key) return;
    if(rec.d!==mtToday()){ await idbDel('k'); return; }
    let priv=null; try{ const rp=await fetch('https://my-trades.pages.dev/private.json?'+Date.now()); if(rp.ok) priv=await rp.json(); }catch(e){}
    if(!priv||!priv.ct) return;
    const ok=await stkApplyPriv(priv,rec.key);
    if(!ok){ await idbDel('k'); return; }
    STK_UNLOCK=true;
    try{ renderStocks(); }catch(e){}
  }catch(e){}
}
let HIST_FILTER='';
const STK_TABS=[['dash','اللوحة'],['open','المراكز المفتوحة'],['hist','سجل الصفقات'],['watch','المراقبة'],['sizer','الحاسبة'],['port','المحفظة'],['set','الإعدادات']];
const fx=(v,d=2)=>v==null||v===''?'-':(typeof v==='number'?v.toLocaleString('en-US',{maximumFractionDigits:d}):v);
const LRI='\u2066',PDI='\u2069';
const pc=v=>v==null||v===''?'-':LRI+(v*100).toFixed(1)+'%'+PDI;
const pcs=(v,d=1)=>{const n=parseFloat(v);return isFinite(n)?LRI+(n>0?'+':'')+n.toFixed(d)+'%'+PDI:'-';};
const MASK='<span class="rl">مخفي للخصوصية</span>';
const ALERT_AR={'AT/BELOW STOP':'السعر عند/تحت الوقف','RISK>LIMIT':'المخاطرة أعلى من الحد','TIME STOP':'وقف زمني: صفقة أسبوعية مفتوحة أكتر من 14 يوم','CHECK TARGET':'راجع الهدف','LOW R:R':'العائد مقابل المخاطرة أقل من الحد'};
const FLAG_AR={'OVERSIZED':'حجم أكبر من المسموح','TARGET HIT':'ضرب الهدف','NEAR TARGET':'قريب من الهدف','STOP HIT':'ضرب الوقف','NEAR STOP':'قريب من الوقف'};
const arTok=(s,map)=>{ if(!s) return ''; const out=[]; let rest=' '+s+' '; for(const k of Object.keys(map).sort((a,b)=>b.length-a.length)){ if(rest.includes(' '+k+' ')){ out.push(map[k]); rest=rest.split(' '+k+' ').join('  '); } } return out.join(' · ')||s; };
const dmy=x=>{ const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(x||'')); return m?m[3]+'-'+m[2]+'-'+m[1]:String(x||''); };
const intra=()=>{ try{ const i=(typeof DATA!=="undefined"&&DATA.stocks&&DATA.stocks.intraday)||null; if(!i||!i.ts) return null; const now=new Date(); const tz={timeZone:'Africa/Cairo'}; const today=now.toLocaleDateString('en-CA',tz); if(i.date!==today) return null; const hm=now.toLocaleTimeString('en-GB',{...tz,hour12:false}).slice(0,5); if(hm>='15:00') return null; const age=(now-new Date(i.ts))/60000; if(!isFinite(age)||age>60) return null; return {t:i.ts.slice(11,16)}; }catch(e){ return null; } };
const priceNote=()=>{ const d=(ANALYSIS&&ANALYSIS.report_date)||(typeof DATA!=="undefined"&&DATA.stocks&&DATA.stocks.prices_date)||''; const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d); return m?'إغلاق '+m[3]+'/'+m[2]+' · 2:30 م':''; };
const chipPct=v=>v==null?'':`<div style="display:flex;justify-content:flex-end;margin:-1px 0 3px"><span dir="ltr" style="background:${v>0?'rgba(60,180,120,.16)':v<0?'rgba(200,80,80,.16)':'#1b3466'};color:${v>0?'#8ff0c2':v<0?'#ffb0a8':'#9fb0cf'};border-radius:99px;padding:1px 10px;font-size:11px;font-weight:700">${pc(v)}</span></div>`;
const kv=(k,v)=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0;font-size:13px"><span class="rl">${k}</span><b style="direction:ltr">${v}</b></div>`;
const tbl=(rows,cols)=>'<div style="overflow-x:auto;direction:ltr"><table style="width:100%;border-collapse:collapse;font-size:11.5px;direction:ltr;text-align:left;table-layout:auto"><tr>'+cols.map(c=>`<th style="color:var(--mut);padding:4px 5px;border-bottom:1px solid var(--navy3);font-weight:400">${c[0]}</th>`).join('')+'</tr>'+rows.map(r=>'<tr>'+cols.map(c=>`<td style="padding:4px 5px;border-bottom:1px solid var(--navy3)">${c[1](r)}</td>`).join('')+'</tr>').join('')+'</table></div>';

/* ===== طابور «محتاج قرار» ===== */
const EXIT_AR={'Target reached':'وصل الهدف','Stop hit':'ضرب الوقف','Trailing stop':'وقف متحرك','Time-based exit':'خروج بالوقت','Emotional exit':'خروج عاطفي','Rule-based exit':'خروج بقاعدة','Owner exit (below target)':'خروج المالك (تحت الهدف)'};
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
  const bar=(name,v,col,ltr,tag)=>`<div style="display:flex;align-items:center;gap:8px;padding:3px 0"><b dir="${ltr?'ltr':'rtl'}" style="width:62px;font-size:12px;${ltr?'':'color:var(--mut)'}">${name}</b>${tag||''}<div style="flex:1;position:relative;height:9px;background:var(--navy3);border-radius:9px"><i style="display:block;height:100%;width:${Math.min(100,v/scale*100).toFixed(1)}%;background:${col};border-radius:9px"></i><span style="position:absolute;right:${(maxS/scale*100).toFixed(1)}%;top:-3px;bottom:-3px;width:2px;background:#EEF2FA;opacity:.45"></span></div><b dir="ltr" style="width:46px;text-align:left;font-size:12px;color:${col}">${pc(v)}</b></div>`;
  const chipOver='<span class="sb" style="background:#3a1e22;color:#ffb0a8;font-size:9.5px;padding:1px 7px;flex:none">فوق الحد</span>';
  const hhi=rows.reduce((a,p)=>a+Math.pow(+p.pct_equity,2),0);
  const hhiLbl=hhi<0.15?'منخفض':(hhi<=0.25?'متوسط':'مرتفع');
  const top=rows.slice().sort((a,b)=>+b.pct_equity-+a.pct_equity)[0];
  const mini=(lb,vl,sub)=>'<div style="flex:1;min-width:0;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:7px 9px"><div class="rl" style="font-size:10px">'+lb+'</div><div style="font-size:13.5px;font-weight:800;margin-top:2px">'+vl+'</div>'+(sub?'<div class="rl" style="font-size:9.5px;margin-top:1px">'+sub+'</div>':'')+'</div>';
  let h=`<div class="card" style="padding:12px 14px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font-size:14px">توزيع المحفظة</b><span class="rl" style="font-size:11px">الخط الأبيض = حد المركز <span dir="ltr">${pc(maxS)}</span></span></div>`;
  for(const p of rows){ const w=+p.pct_equity; h+=bar(escH(p.stock),w,(w>maxS?'#FF5C5C':'#19D184'),true,(w>maxS?chipOver:'')); }
  h+=`<div style="margin-top:6px;border-top:1px solid var(--navy3);padding-top:4px">`+bar('كاش',cash,'#8A94A6',false)+'</div>';
  h+='<div style="display:flex;gap:6px;margin-top:10px">'
    +mini('أكبر وزن','<span dir="ltr">'+pc(+top.pct_equity)+'</span>','<span dir="ltr">'+escH(top.stock)+'</span>')
    +mini('تركّز المحفظة',hhiLbl,'HHI <span dir="ltr">'+hhi.toFixed(2)+'</span>')
    +mini('الكاش من حقوق الملكية','<span dir="ltr">'+pc(cash)+'</span>','')
    +'</div>';
  h+=`<div style="margin-top:8px;font-size:11.5px;color:${over?'#ffb0a8':'var(--mut)'}">${over} من ${rows.length} مراكز فوق الحد · الحد <span dir="ltr">${pc(maxS)}</span></div>`;
  return h+'</div>';
}
/* ===== أشرطة أسباب الخروج ===== */
function exitBars(arr){
  const rows=(arr||[]).filter(x=>x.trades);
  if(!rows.length) return '';
  const mx=Math.max.apply(null,rows.map(r=>Math.abs(+r.win_pct||0)))||1;
  const bars=rows.map(r=>{ const v=+r.win_pct||0; const col=v>=0.5?'#19D184':'#FF5C5C';
    return `<div style="display:flex;align-items:center;gap:8px;padding:4px 0"><span style="width:92px;font-size:12px;color:#9fb0cf">${escH(EXIT_AR[r.name]||r.name)}</span><div style="flex:1;height:9px;background:var(--navy3);border-radius:9px;overflow:hidden"><i style="display:block;height:100%;width:${(Math.abs(v)/mx*100).toFixed(0)}%;background:${col};border-radius:9px"></i></div><b dir="ltr" style="width:48px;text-align:left;font-size:12px;color:${col}">${pc(v)}</b><span dir="ltr" style="width:26px;text-align:left;font-size:10.5px;color:var(--mut)">${r.trades}</span></div>`; }).join('');
  const byW=rows.slice().sort((a,b)=>(+b.win_pct)-(+a.win_pct));
  const best=byW[0], worst=byW[byW.length-1];
  const note=`أعلى نسبة فوز: ${escH(EXIT_AR[best.name]||best.name)} <span dir="ltr">${pc(+best.win_pct)}</span> · أقل نسبة فوز: ${escH(EXIT_AR[worst.name]||worst.name)} <span dir="ltr">${pc(+worst.win_pct)}</span>`;
  return `<div class="card" style="padding:12px 14px;margin-top:-2px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><b style="font-size:13.5px">نسبة الفوز لكل سبب خروج</b><span class="rl" style="font-size:10.5px">عدد الصفقات</span></div>${bars}<div class="rl" style="font-size:11.5px;margin-top:8px;line-height:1.55">${note}</div></div>`;
}

function stkDayPl(st){
  try{
    const i=st.intraday||{}; const pr=i.prices||{};
    const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});
    if(!i.date||i.date!==today) return null;
    let sum=0, any=false;
    for(const p of (st.open||[])){
      const q=pr[p.stock]; if(!q||q.chg==null||q.p==null) continue;
      const entry=+p.entry, cost=+p.cost;
      if(!(entry>0)||!(cost>0)) continue;
      const chg=+q.chg/100; const prev=q.p/(1+chg);
      if(!isFinite(prev)) continue;
      sum+=(q.p-prev)*(cost/entry); any=true;
    }
    return any? sum : null;
  }catch(e){ return null; }
}
function stkHero(st){
  const d=st.dashboard||{};
  const un=(typeof STK_UNLOCK!=='undefined'&&STK_UNLOCK);
  const money=v=>(un&&v!=null)?fx(v):'•••••';
  const cash=(d.equity!=null&&d.invested!=null)?(d.equity-d.invested):null;
  const day=stkDayPl(st);
  const dayCls=day!=null?(day>=0?'up':'down'):'';
  const daySub=day!=null?'من تغيّر سعر اليوم':'مفيش تحديث سعر لليوم';
  const signCls=v=>(v!=null&&v>=0)?'up':'down';
  return '<div class="card dashhero">'
   +'<div class="dh-main"><div class="dh-lb">قيمة المحفظة</div>'
   +'<div class="dh-vl'+((un)?'':' kdotv')+'">'+money(d.equity)+'</div>'
   +'<div class="dh-cap">'+((un)?'حقوق الملكية':'مقفولة للخصوصية · افتح الأرقام الكاملة')+'</div></div>'
   +'<div class="dh-mid">'
   +'<div class="dh-box"><span>إجمالي الربح</span><b dir="ltr" class="'+(un&&d.net_pl!=null?signCls(d.net_pl):'')+'">'+money(d.net_pl)+'</b><i>'+(un?'محقق بعد الرسوم':'مقفول')+'</i></div>'
   +'<div class="dh-box"><span>ربح اليوم</span><b dir="ltr" class="'+(un?dayCls:'')+'">'+(un?(day!=null?fx(day):'—'):'•••••')+'</b><i>'+(un?daySub:'مقفول')+'</i></div>'
   +'</div>'
   +'<div class="dh-subs">'
   +'<div class="dh-sub"><span>الكاش</span><b dir="ltr">'+money(cash)+'</b></div>'
   +'<div class="dh-sub"><span>غير المحقق الآن</span><b dir="ltr" class="'+(un&&d.open_pl!=null?signCls(d.open_pl):'')+'">'+money(d.open_pl)+'</b></div>'
   +'</div></div>';
}
function stkStatStrip(st){
  const d=st.dashboard||{}; const hist=(st.history||[]);
  const tile=(lb,vl,sub)=>'<div class="kpi sm"><div class="lb">'+lb+'</div><div class="vl">'+vl+'</div>'+(sub?'<div class="sub">'+sub+'</div>':'')+'</div>';
  return '<div class="statstrip">'
   +tile('نسبة الفوز',pc(d.win_rate),(d.closed!=null&&d.win_rate!=null?Math.round(d.win_rate*d.closed)+' رابحة من '+d.closed:''))
   +tile('صفقات مفتوحة',String(d.open_trades!=null?d.open_trades:((st.open||[]).length)),((st.open||[]).length)+' مركز دلوقتي')
   +tile('صفقات مقفولة',String(d.closed!=null?d.closed:hist.length),'سجل كامل')
   +'</div>';
}
function sectorDonutCard(st){
  const secs=(st.sectors||[]).filter(x=>x&&x.pct!=null&&String(x.sector||'').trim()!=='Total');
  if(!secs.length) return '';
  const cols=['#A78BFA','#2DD4BF','#F5B83D','#64748B','#F472B6'];
  const tot=secs.reduce((a,x)=>a+x.pct,0)||1, R=46, C=2*Math.PI*R; let off=0;
  const arcs=secs.map((x,i)=>{const len=x.pct/tot*C; const el='<circle cx="58" cy="58" r="'+R+'" fill="none" stroke="'+cols[i%cols.length]+'" stroke-width="13" stroke-dasharray="'+Math.max(0,len-2).toFixed(2)+' '+(C-len+2).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'" transform="rotate(-90 58 58)" stroke-linecap="round"/>'; off+=len; return el;}).join('');
  return '<h3>توزيع المراكز على القطاعات</h3><div class="card" style="padding:10px"><div style="display:flex;align-items:center;gap:12px">'
   +'<svg width="92" height="92" viewBox="0 0 116 116" style="flex:none"><circle cx="58" cy="58" r="'+R+'" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="13"/>'+arcs
   +'<text x="58" y="56" text-anchor="middle" fill="#EEF2FA" font-size="17" font-weight="800">'+((st.open||[]).length)+'</text><text x="58" y="71" text-anchor="middle" fill="#8A94A6" font-size="9">مراكز</text></svg>'
   +'<div style="flex:1;min-width:0">'+secs.map((x,i)=>'<div style="display:flex;align-items:center;gap:7px;font-size:11px;padding:3px 0"><span style="width:6px;height:6px;border-radius:50%;background:'+cols[i%cols.length]+';flex:none"></span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#C7D0E2">'+escH(x.sector)+'</span><span style="color:var(--mut);font-size:10.5px" dir="ltr">'+(x.pct*100).toFixed(1)+'%</span></div>').join('')
   +'</div></div><div class="rl" style="font-size:10px;margin-top:6px">% من المراكز</div></div>';
}
function stkDash(st){
  const d=st.dashboard; if(!d) return '<div class="card"><div class="rl">لسه مفيش بيانات.</div></div>';
  const row=(k,v,col)=>'<div class="mt-r"><span class="mt-k">'+k+'</span><b class="mt-v"'+(col?' style="color:'+col+'"':'')+'>'+v+'</b></div>';
  const hist=(st.history||[]).filter(x=>x.cum_pl!=null);
  const _lk=(typeof STK_UNLOCK==='undefined'||!STK_UNLOCK);
  let h=_lk
    ? ('<div class="card lkrow"><div class="lk-main"><div class="lk-lb">قيمة المحفظة</div><div class="lk-v">•••••</div><div class="lk-cap">حقوق الملكية · مقفولة للخصوصية</div></div>'
      +'<div class="lk-chips"><div class="lk-chip"><span>غير المحقق الآن</span><b dir="ltr">•••••</b></div><div class="lk-chip"><span>الكاش</span><b dir="ltr">•••••</b></div></div>'
      +'<button class="uiBtn lk-go" id="stku">افتح الأرقام</button></div><div id="stkpw"></div>')
    : stkHero(st);
  h+='<div class="dashgrid">';
  let chart=_lk?'':'<div class="dgsec s-chart"><h3>منحنى حقوق الملكية</h3>';
  if(STK_UNLOCK&&hist.length){
    chart+='<div class="card" style="padding:12px 8px 4px"><div id="eqc"></div><div class="eqf">'+[['7','1W'],['30','1M'],['90','3M'],['180','6M'],['365','1Y'],['0','الكل']].map(a=>`<button data-eqf="${a[0]}"${a[0]==='0'?' class="on"':''}>${a[1]}</button>`).join('')+'</div></div>'; }
  else if(!_lk) { chart+='<div class="card" style="padding:18px 12px;text-align:center"><div style="font-size:22px;letter-spacing:5px;color:var(--gold)">•••••</div><div class="rl" style="margin-top:8px">مقفول للخصوصية · افتح الأرقام الكاملة عشان تشوف المنحنى</div></div>'; }
  if(!_lk) chart+='</div>';
  h+=chart;
  h+='<div class="dgsec s-stats">'+stkStatStrip(st)+'</div>';
  h+='<div class="dgsec s-donut">'+sectorDonutCard(st)+'</div>';
  let sum='<div class="dgsec s-sum"><h3>ملخص الحساب</h3><div class="mt" style="margin-top:2px"><div class="mt-h">الأداء</div>';
  if(STK_UNLOCK){
    sum+=row('صافي الربح المحقق',fx(d.net_pl),(d.net_pl>=0?'#19D184':'#FF5C5C'));
    sum+=row('غير المحقق الآن',fx(d.open_pl),(d.open_pl>=0?'#19D184':'#FF5C5C'));
    sum+=row('حقوق الملكية',fx(d.equity,0));
    sum+=row('رأس المال',fx(d.capital,0));
    sum+=row('الرصيد المتاح',fx(d.equity-d.invested,0));
    sum+=row('الرسوم الكلية',fx(d.fees));
    sum+=row('أقصى تراجع',fx(d.max_dd,0),(d.max_dd<0?'#FF5C5C':''));
  } else { sum+=row('صافي الربح / الرصيد / الرسوم',MASK); }
  sum+=row('نسبة الفوز',pc(d.win_rate));
  sum+=row('صفقات مقفولة',String(d.closed??'-'));
  sum+=row('صفقات مفتوحة',String(d.open_trades??'-'));
  if(d.attention) sum+=row('محتاجة متابعة',String(d.attention));
  sum+='</div></div>';
  h+=sum;
  h+='<div class="dgsec s-dq">'+decQueue(st)+'</div>';
  { const op=(st.open||[]);
    if(op.length){ h+='<div class="dgsec s-pos"><h3>المراكز المفتوحة ('+op.length+')</h3><div class="card" style="padding:0 10px"><div class="wrow whead" style="grid-template-columns:60px 1fr 1fr"><span>السهم</span><span>آخر</span><span>غير محقق</span></div>'
      +op.map(p=>`<div class="wrow" style="grid-template-columns:60px 1fr 1fr" data-seg="open"><span class="hs" dir="ltr">${escH(p.stock)}</span><span dir="ltr">${fx(p.current,3)}</span><span dir="ltr" class="${+p.unreal_pct>=0?'up':'down'}">${pc(p.unreal_pct)}</span></div>`).join('')
      +'</div></div>'; } }
  { const last=(st.history||[]).slice().sort((a,b)=>b.n-a.n).slice(0,5);
    if(last.length){ h+='<div class="dgsec s-last"><h3>آخر 5 صفقات مقفولة</h3><div class="card" style="padding:0 10px"><div class="wrow whead" style="grid-template-columns:34px 1fr 84px"><span>#</span><span>السهم</span><span>العائد</span></div>'
      +last.map(x=>`<div class="wrow" style="grid-template-columns:34px 1fr 84px"><span dir="ltr">${x.n}</span><span class="hs" dir="ltr">${escH(x.stock)}</span><span dir="ltr" class="${+x.ret>=0?'up':'down'}">${pc(x.ret)}</span></div>`).join('')
      +'</div></div>'; } }
  const MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const mname=v=>{ const m=/^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(String(v||'')); return m?MN[+m[2]-1]+' '+m[1]:v; };
  const sec=(t,arr,cls)=>{ const cols=[['',x=>escH(EXIT_AR[x.name]||mname(x.name))],['صفقات',x=>x.trades],['ربح %',x=>pc(x.win_pct)]]; if(STK_UNLOCK) cols.push(['صافي (ج)',x=>fx(x.net_pl)],['متوسط (ج)',x=>fx(x.avg_pl)]); return '<div class="dgsec '+cls+'"><h3>'+t+'</h3><div class="card">'+tbl(arr.filter(x=>x.trades),cols)+'</div></div>'; };
  h+=sec('حسب النوع',d.by_type,'s-type');
  h+=sec('حسب سبب الخروج',d.by_exit,'s-exit');
  h+='<div class="dgsec s-bars">'+exitBars(d.by_exit)+'</div>';
  h+=sec('حسب شهر الدخول',d.by_month,'s-month');
  h+='</div>';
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
    h+='<div class="poscards">';
    for(const p of st.open){
      const bad=+p.current<=+p.stop;
      const lim=+(((st.settings||{}).weekly_time_stop))||14;
      const over=(+p.days_open||0)>lim;
      const un=(typeof STK_UNLOCK!=='undefined'&&STK_UNLOCK);
      h+=`<div class="pcard" data-pc="${escH(p.stock)}">
        <div class="pc-h"><b class="pc-sym" dir="ltr">${escH(p.stock)}</b><span class="pc-ty">${escH(p.type||'')}</span></div>
        <div class="pc-px${bad?' bad':''}" dir="ltr">${fx(p.current,3)}</div>
        <div class="pc-chips"><span class="pc-chip ${bad?'bad':'ok'}">${bad?'كسر الوقف':'سليم'}</span>${over?`<span class="pc-chip warn">تعدّت ${lim} يوم</span>`:''}</div>
        <div class="pc-3">
          <div><span>دخول</span><b dir="ltr">${fx(p.entry,3)}</b></div>
          <div><span>وقف</span><b dir="ltr">${fx(p.stop,3)}</b></div>
          <div><span>هدف</span><b dir="ltr">${fx(p.target,3)}</b></div>
        </div>
        <div class="pc-pl"><span>غير محقق</span><b dir="ltr" class="${+p.unreal_pct>=0?'up':'down'}">${pc(p.unreal_pct)}</b><i dir="ltr">${un?fx(p.unreal_pl):'••••'}</i></div>
        <div class="pc-qty">
          <div><span>الكمية</span><b dir="ltr">${un?fx(p.shares,0):'••••'}</b></div>
          <div><span>المستثمر (ج)</span><b dir="ltr">${un?fx(p.cost):'••••'}</b></div>
        </div>
        <button class="go pc-btn" data-op="${escH(p.stock)}">عرض التفاصيل</button>
      </div>`;
      h+=`<div class="odet" id="odet-${escH(p.stock)}">`;
      h+=`<button class="go" style="border:0;padding:10px 0;font-size:13px;width:100%;margin:2px 0 10px" data-close="${escH(p.stock)}">أقفل الصفقة</button>`;
      const _sug2=sugStopOf(p,st), _base2=+p.stop;
      const _un2=(typeof STK_UNLOCK!=='undefined'&&STK_UNLOCK);
      h+='<div class="odHero">'
        +'<div><span>غير محقق</span><b dir="ltr" class="'+(+p.unreal_pct>=0?'up':'down')+'">'+pc(p.unreal_pct)+'</b></div>'
        +'<div><span>بالجنيه</span><b dir="ltr">'+(_un2?fx(p.unreal_pl):MASK)+'</b></div>'
        +'<div><span>% من رأس المال</span><b dir="ltr">'+pc(p.pct_equity)+'</b></div>'
        +'</div>';
      const lv=[['الدخول',fx(p.entry,3),1],['الوقف',fx(p.stop,3),1],['الهدف',fx(p.target,3),1],['السعر الحالي',fx(p.current,3),1]];
      if(_sug2>_base2*(1.0005)) lv.push(['وقف مقترح',fx(_sug2,3),1]);
      h+=kvBoxes(lv,'kv-desk');
      const dk=[['النوع',escH(p.type||'-')],['القطاع',escH(p.sector||'-')],['تاريخ الدخول',escH(p.entry_date||'-')],['المدة',(p.days_open||0)+' يوم']];
      if(_un2){ dk.push(['عدد الأسهم',fx(p.shares,0),1],['التكلفة (ج)',fx(p.cost),1],['ربح الهدف (ج)',fx(p.target_profit),1],['المخاطرة (ج)',fx(p.risk_egp),1]); }
      else dk.push(['التكلفة / الربح والخسارة',MASK]);
      h+=kvBoxes(dk,'kv-desk');
      /* موبايل: شبكة عمودين ثابتة (السعر، المدة) (النوع، القطاع) (تاريخ الدخول، الكمية) */
      const mv=[['السعر الحالي',fx(p.current,3),1],['المدة',(p.days_open||0)+' يوم'],['النوع',escH(p.type||'-')],['القطاع',escH(p.sector||'-')],['تاريخ الدخول',escH(p.entry_date||'-')],['الكمية',_un2?fx(p.shares,0):MASK,1]];
      mv.push(['الدخول',fx(p.entry,3),1],['الوقف',fx(p.stop,3),1],['الهدف',fx(p.target,3),1]);
      if(_sug2>_base2*(1.0005)) mv.push(['وقف مقترح',fx(_sug2,3),1]);
      if(_un2) mv.push(['التكلفة (ج)',fx(p.cost),1],['ربح الهدف (ج)',fx(p.target_profit),1],['المخاطرة (ج)',fx(p.risk_egp),1]);
      else mv.push(['التكلفة / الربح والخسارة',MASK]);
      h+=kvBoxes(mv,'kv-mob');
      const al=String(alertTxt(p,st)||'').split(' · ').filter(Boolean);
      h+='<div class="odAl">'+(al.length?al.map(a=>'<span>'+escH(a)+'</span>').join(''):'<span class="ok">مفيش تنبيه</span>')+'</div>';
      const an=(ANALYSIS&&ANALYSIS.stocks||[]).find(s=>s.ticker===p.stock);
      if(an) h+='<div class="mt"><div class="mt-h">التحليل الفني</div><div style="padding:8px 10px">'+posAnalysis(an)+'</div></div>';
      h+='</div>';
    }
    h+='</div><div class="rl" style="margin-top:6px;font-size:10.5px">'+(window.innerWidth<=600?'اضغط على أي مركز يفتح الأرقام والصفقة والتنبيهات وزرار الإقفال.':'اضغط «عرض التفاصيل» في أي كارت يفتح الأرقام والصفقة والتنبيهات وزرار الإقفال.')+'</div>';
  }
  h+='<h3>التوزيع حسب القطاع</h3><div class="card">'+tbl(st.sectors.filter(x=>x.n&&String(x.sector||'').trim()!=='Total'),STK_UNLOCK?[['القطاع',x=>x.sector],['مراكز',x=>x.n],['% رأس المال',x=>pc(x.pct)],['التكلفة (ج)',x=>fx(x.cost)]]:[['القطاع',x=>x.sector],['مراكز',x=>x.n],['% رأس المال',x=>pc(x.pct)]])+'</div>';
  return h; }

const kvBoxOne=(k,v,ltr)=>{ const val=(v==null||v===''||v==='-')?'':String(v); if(!val) return '';
  return '<div class="kvb"><div class="kvk">'+escH(k)+'</div><div class="kvv"'+(ltr?' dir="ltr"':'')+'>'+val+'</div></div>'; };
const kvBoxes=(rows,cls)=>'<div class="kvbox'+(cls?' '+cls:'')+'">'+rows.map(r=>kvBoxOne(r[0],r[1],r[2])).join('')+'</div>';
function histDetail(x){
  const sgn=v=>(+v>=0?'up':'down');
  const ret=x.ret!=null?('<span class="'+sgn(x.ret)+'">'+pc(x.ret)+'</span>'):'';
  const rows=[
    ['النوع',escH(x.type||'')],
    ['سعر الدخول',fx(x.entry,3),1],
    ['سعر الخروج',fx(x.exit_price,3),1],
    ['الهدف',fx(x.target,3),1],
    ['الوقف',fx(x.stop,3),1],
    ['العائد',ret,1],
    ['سبب الخروج',escH(EXIT_AR[x.exit_reason]||x.exit_reason||''),0],
    ['السيتاب',escH(x.setup||''),0],
    ['تاريخ الدخول',escH(x.entry_date||''),1],
    ['تاريخ الخروج',escH(x.exit_date||''),1],
    ['المدة',x.days?x.days+' يوم':''],
    ['عدد الأسهم',STK_UNLOCK?fx(x.shares,0):MASK,1],
    ['الرسوم (ج)',STK_UNLOCK?fx(x.fees):MASK,1],
    ['صافي (ج)',STK_UNLOCK?('<span class="'+sgn(x.net_pl)+'">'+fx(x.net_pl)+'</span>'):MASK,1],
    ['تراكمي (ج)',STK_UNLOCK?('<span class="'+sgn(x.cum_pl)+'">'+fx(x.cum_pl)+'</span>'):MASK,1],
    ['ملاحظات',escH(x.notes||''),0]
  ];
  return kvBoxes(rows);
}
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
     + `<div class="hdet" id="hdet-${x.n}">`+histDetail(x)+`</div>`; }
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
  const pd=st.prices_date||'';
  const pends=myStockActs();
  const list=st.watchlist||[];
  let h='<div class="wlTop"><div class="wlT"><b>قايمة المراقبة</b><span class="wlc">'+list.length+'</span></div>';
  if(list.length) h+='<button class="go wlAdd" id="wadd">+ أضف سهم</button>';
  h+='</div><div id="waddbox"></div>';
  if(!list.length){
    h+='<div class="card wlEmpty"><div class="wle">◎</div><div class="wlet">قايمة المراقبة فاضية</div>'
      +'<div class="wled">ضيف الأسهم اللي بتتابعها هنا. هنراقب الدخول والوقف والهدف، ونقولك لما السعر يقرب من الدخول.</div>'
      +'<button class="go wlCta" id="wadd">أضف سهم للمراقبة</button>'
      +'<div class="wlSteps"><div><b>1</b><span>ضيف السهم</span></div><div><b>2</b><span>المستويات بتتظبط</span></div><div><b>3</b><span>تنبيه قبل الدخول</span></div></div>'
      +'</div>';
    return h;
  }
  let inR=0,below=0,old2=0;
  for(const w of list){ const c0=+w.current; const isO=!!(w.current_date&&pd&&w.current_date!==pd);
    if(isO) old2++; else if(isFinite(c0)&&+w.stop>0&&c0<+w.stop) below++; else inR++; }
  h+='<div class="wlStrip"><div><b>'+inR+'</b><span>في النطاق</span></div>'
    +'<div class="'+(below?'bad':'')+'"><b>'+below+'</b><span>تحت الوقف</span></div>'
    +'<div class="'+(old2?'warn':'')+'"><b>'+old2+'</b><span>سعر قديم</span></div></div>';
  h+='<div class="wgrid">';
  for(const w of list){
    const held=((st.portfolio||[]).some(p=>p.ticker===w.stock&&p.status!=='sold'));
    const pendDel=pends.some(a=>a.ticker===w.stock&&a.action==='watch_remove');
    const isOld=!!(w.current_date&&pd&&w.current_date!==pd);
    const cur=+w.current, ent=+w.entry, stp=+w.stop, tgt=+w.target;
    const bad=isFinite(cur)&&stp>0&&cur<stp;
    const chip=isOld?'سعر قديم':(bad?'تحت الوقف':'في النطاق'), cls=isOld?'warn':(bad?'bad':'ok');
    let dEnt=null;
    if(isFinite(cur)&&isFinite(ent)&&ent>0) dEnt=(cur-ent)/ent*100;
    h+='<div class="wcard" data-wt="'+escH(w.stock)+'">'
      +'<div class="wcH"><span class="wcS" dir="ltr">'+escH(w.stock)+'</span><span class="st '+cls+'">'+chip+'</span></div>'
      +'<div class="wcP"><b dir="ltr">'+(isFinite(cur)?fx(cur,3):'-')+'</b>'
      +(w.change_pct!=null?'<span class="'+(w.change_pct>0?'up':(w.change_pct<0?'down':''))+'">'+pcs(w.change_pct)+'</span>':'')
      +'</div>'
      +'<div class="wcCells"><div><span>الدخول</span><b dir="ltr">'+(isFinite(ent)?fx(ent,3):'-')+'</b>'
        +(dEnt!=null?'<i class="'+(Math.abs(dEnt)<1.5?'near':'')+'">'+pcs(dEnt)+'</i>':'')+'</div>'
      +'<div><span>الوقف</span><b dir="ltr">'+(isFinite(stp)?fx(stp,3):'-')+'</b></div>'
      +'<div><span>الهدف</span><b dir="ltr">'+(isFinite(tgt)?fx(tgt,3):'-')+'</b></div></div>'
      +'<div class="wcB"><button class="go wcb" data-wbuy="'+escH(w.stock)+'" data-wpx="'+(isFinite(cur)?cur:(w.entry!=null?w.entry:''))+'">أضف للمراكز</button>'
      +'<button class="wcd" data-wtog="1">التفاصيل</button></div>';
    h+=`<div class="odet" id="odet-w-${escH(w.stock)}">`;
    h+=(pendDel?'<div class="rl" style="margin:2px 0 8px">مستني التأكيد · طلب الحذف اتبعت</div>'
      :`<button class="go" style="border:0;padding:10px 0;font-size:13px;width:100%;margin:2px 0 10px;background:var(--navy3);color:#ffb0a8" data-wdel="${escH(w.stock)}">احذف من المراقبة</button>`);
    h+=mtbl('المستويات',[['الدخول',fx(w.entry,3)],['الوقف',fx(w.stop,3)],['الهدف',fx(w.target,3)],
      ['عائد/مخاطرة',fx(w.rr)],['السعر الحالي',isFinite(cur)?fx(cur,3):'-'],
      ['التغيير',w.change_pct!=null?pcs(w.change_pct):'-']]);
    const det=[['الأولوية',String(w.priority??'-')],['تاريخ الإضافة',escH(w.date_added||'-'),'rtl'],
      ['القطاع',escH(w.sector||'-'),'rtl'],['المستويات',(w.levels_src==='auto'?'آلية 3%/'+Math.round((+(((st||{}).settings||{}).target_pct)||0.08)*100)+'%':'من التقرير'),'rtl']];
    if(STK_UNLOCK) det.push(['أسهم',fx(w.shares,0)],['المبلغ (ج)',fx(w.amount)],['ربح الهدف (ج)',fx(w.target_profit)],['المخاطرة (ج)',fx(w.risk)]);
    h+=mtbl('التفاصيل',det);
    h+='<div class="mt"><div class="mt-h">الترند والخلاصة</div><div style="padding:8px 10px">'+watchCells(w)+'</div></div>';
    if(w.notes) h+=mtbl('ملاحظات',[['ملاحظات',escH(w.notes),'rtl']]);
    if(!held) h+=`<button class="go" style="border:0;padding:10px 0;font-size:13px;width:100%;margin-top:8px" data-wbuy="${escH(w.stock)}" data-wpx="${isFinite(cur)?cur:(w.entry!=null?w.entry:'')}">أضف للمراكز</button>`;
    h+='</div>';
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
  let h='<h3>الإعدادات والقواعد</h3><div class="card">'+kv('الهدف',pc(s.target_pct))+kv('رسوم الشراء',pc(s.fee_buy))+kv('رسوم البيع',pc(s.fee_sell))+kv('أقصى حجم للسهم',pc(s.max_size))+kv('مخاطرة الصفقة',pc(s.risk_per_trade))+kv('أقصى مخاطرة مفتوحة',pc(s.max_open_risk))+kv('وقف زمني أسبوعي (يوم)',s.weekly_time_stop)+kv('أقل عائد/مخاطرة',s.min_rr)+kv('حد كسر الوقف',s.stop_breach)+kv('مسافة الوقف المتحرك',pc(s.trailing_dist))+kv('منطقة القرب',pc(s.near_zone))+(STK_UNLOCK?kv('رأس المال (ج)',fx(s.capital,0))+kv('الربح المحقق (ج)',fx(s.realized))+kv('الرصيد الحالي (ج)',fx(s.equity)):kv('رأس المال / الرصيد',MASK))+'</div>';
  h+='<h3>قطاع كل سهم</h3><div class="card">'+tbl(Object.entries(st.sector_map||{}),[['السهم',x=>x[0]],['القطاع',x=>x[1]]])+'</div>';
  return h; }
const AR_MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function eqNum(v){ return (+v).toLocaleString('en-US',{maximumFractionDigits:0}); }
function drawEq(days,anim){
  const elc=document.getElementById('eqc'); if(!elc) return;
  const st=DATA.stocks||{}; const hist=(st.history||[]).filter(x=>x.cum_pl!=null).slice().sort((a,b)=>String(a.exit_date||a.entry_date||'').localeCompare(String(b.exit_date||b.entry_date||'')));
  let raw=hist.map(x=>({d:String(x.exit_date||x.entry_date||''),v:x.cum_pl,today:false}));
  const d=st.dashboard||{};
  if(hist.length&&d.open_pl!=null){ raw.push({d:new Date().toISOString().slice(0,10),v:hist[hist.length-1].cum_pl+d.open_pl,today:true}); }
  raw=raw.filter(x=>x.d&&!isNaN(new Date(x.d).getTime()));
  if(days>0){ const cut=new Date(Date.now()-days*864e5); raw=raw.filter(x=>x.today||new Date(x.d)>=cut); }
  const monthly = !(days>0 && days<=31);              // 1W/1M = أيام، 3M/6M/1Y/الكل = شهور
  let pts;
  if(monthly){
    const byM={}; raw.forEach(x=>{ const k=x.d.slice(0,7); byM[k]=x; });   // آخر قيمة في الشهر
    pts=Object.keys(byM).sort().map(k=>byM[k]);
  } else pts=raw.slice();
  if(pts.length<2){ elc.innerHTML='<div class="rl" style="text-align:center;padding:14px">مفيش بيانات كفاية للفترة دي</div>'; return; }
  const W=340,H=128,PB=10,PT=8;                        // مساحة تحت للمحور
  const vs=pts.map(p=>p.v),mn=Math.min.apply(null,vs),mx=Math.max.apply(null,vs),rg=(mx-mn)||1;
  const X=i=>10+i*(W-20)/(pts.length-1), Y=v=>H-PB-(v-mn)/rg*(H-PB-PT);
  const line=pts.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p.v).toFixed(1)).join(' ');
  const area=line+`L${X(pts.length-1).toFixed(1)} ${H-PB} L${X(0).toFixed(1)} ${H-PB} Z`;
  const up=pts[pts.length-1].v>=pts[0].v, col=up?'#19D184':'#FF5C5C';
  // تسميات المحور: أيام للفترات القصيرة، شهور للطويلة
  const nlab=Math.min(4,pts.length), idxs=[];
  for(let k=0;k<nlab;k++){ const i=Math.round(k*(pts.length-1)/(nlab-1)); if(idxs.indexOf(i)<0) idxs.push(i); }
  const labFor=p=>{ const dt=new Date(p.d); return monthly?(AR_MON[dt.getMonth()]+' '+String(dt.getFullYear()).slice(2)):(dt.getDate()+' '+AR_MON[dt.getMonth()]); };
  const labels=idxs.map(i=>`<span style="left:${(X(i)/W*100).toFixed(2)}%">${labFor(pts[i])}</span>`).join('');
  elc.innerHTML=`<div class="eqw"><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" preserveAspectRatio="none"><defs><linearGradient id="eqg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".25"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#eqg)"/><path d="${line}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><line class="eqgl" x1="0" y1="${PT}" x2="0" y2="${H-PB}" stroke="#5b6a86" stroke-width="1" stroke-dasharray="3 3" opacity="0"/><circle class="eqdot" cx="${X(pts.length-1)}" cy="${Y(pts[pts.length-1].v)}" r="3.5" fill="${col}"/><rect class="eqhit" x="0" y="0" width="${W}" height="${H-PB}" fill="transparent"/></svg><div class="eqx">${labels}</div><div class="eqtip"></div></div>`;
  const wrap=elc.querySelector('.eqw'), svg=elc.querySelector('svg'), tip=elc.querySelector('.eqtip'), gl=elc.querySelector('.eqgl'), dot=elc.querySelector('.eqdot');
  const show=ev=>{
    const r=svg.getBoundingClientRect(); const px=(ev.clientX-r.left)/r.width*W;
    let bi=0,bd=1e9; for(let i=0;i<pts.length;i++){ const dd=Math.abs(X(i)-px); if(dd<bd){bd=dd;bi=i;} }
    const p=pts[bi], dt=new Date(p.d);
    gl.setAttribute('x1',X(bi).toFixed(1)); gl.setAttribute('x2',X(bi).toFixed(1)); gl.setAttribute('opacity','1');
    dot.setAttribute('cx',X(bi).toFixed(1)); dot.setAttribute('cy',Y(p.v).toFixed(1));
    tip.innerHTML='<b>'+dt.getDate()+' '+AR_MON[dt.getMonth()]+' '+dt.getFullYear()+'</b><span dir="ltr">'+eqNum(p.v)+' ج</span>';
    tip.style.display='block';
    const fxp=X(bi)/W*100;
    tip.style.left=Math.max(6,Math.min(94,fxp))+'%';
    tip.style.transform='translateX(-50%)';
  };
  const hide=()=>{ tip.style.display='none'; gl.setAttribute('opacity','0'); const last=pts[pts.length-1]; dot.setAttribute('cx',X(pts.length-1)); dot.setAttribute('cy',Y(last.v)); };
  svg.addEventListener('pointermove',show); svg.addEventListener('pointerdown',show);
  svg.addEventListener('pointerleave',hide); svg.addEventListener('pointerup',e=>{ if(e.pointerType!=='mouse') setTimeout(hide,1400); });
  if(anim) eaChart(elc);
}

/* ===== بحث + شيت السهم ===== */
let STK_QUERY='';
function fmtP(v){ if(v==null||v==='') return null; const n=+v; if(!isFinite(n)) return String(v);
  const dd=Math.abs(n)>=1?2:3;
  return n.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:dd}); }
function stkPool(){
  const st=DATA.stocks||{}, m={};
  const put=(t,o)=>m[t]=Object.assign(m[t]||{t:t},o);
  (st.open||[]).forEach(o=>put(o.stock,{o:o}));
  (st.watchlist||[]).forEach(o=>put(o.stock,{w:o}));
  (st.history||[]).forEach(o=>{ if(!m[o.stock]) put(o.stock,{h:o}); });
  ((ANALYSIS&&ANALYSIS.stocks)||[]).forEach(x=>put(x.ticker,{a:x,nm:x.name_ar||'',ne:x.name_en||''}));
  (st.portfolio||[]).forEach(p=>{ if(m[p.ticker]) m[p.ticker].pf=p; });
  return Object.keys(m).map(k=>m[k]);
}
function stkPrice(x){
  if(x.o&&x.o.current!=null) return x.o.current;
  if(x.w&&x.w.current!=null) return x.w.current;
  if(x.a&&x.a.close!=null) return x.a.close;
  if(x.h&&x.h.exit_price!=null) return x.h.exit_price;
  if(x.h&&x.h.entry!=null) return x.h.entry;
  return null;
}
function stkKind(x){
  const k=[];
  if(x.o) k.push('مركز مفتوح');
  if(x.w) k.push('مراقبة');
  if(x.a) k.push('توصية');
  if(x.h) k.push('مقفول');
  return k.join(' · ');
}
function stkDay(t){
  const c7=(DATA.stocks||{}).closes_7d||{}, s=c7[t];
  if(!s||s.length<2||!s[s.length-2][1]) return null;
  return (s[s.length-1][1]-s[s.length-2][1])/s[s.length-2][1];
}
function stkSearch(v,host){
  if(!host) return;
  const raw=String(v||'').trim(), q=raw.toLowerCase();
  const bar=host.previousElementSibling;
  if(bar&&bar.classList) bar.classList.toggle('has', raw.length>0);
  if(!q){ host.innerHTML=''; return; }
  const rank=x=>x.o?0:x.w?1:x.a?2:3;
  const hits=stkPool().filter(x=>x.t.toLowerCase().indexOf(q)>=0
      ||(x.nm||'').toLowerCase().indexOf(q)>=0
      ||(x.ne||'').toLowerCase().indexOf(q)>=0)
    .sort((a,b)=>rank(a)-rank(b)||a.t.localeCompare(b.t)).slice(0,6);
  if(!hits.length){ host.innerHTML='<div class="rl" style="text-align:center;padding:12px">مفيش سهم بالكود أو الاسم ده</div>'; return; }
  host.innerHTML=hits.map(x=>{ const p=stkPrice(x), dc=stkDay(x.t);
    return '<div class="qrow" data-stkopen="'+escH(x.t)+'"><b dir="ltr">'+escH(x.t)+'</b><span class="k">'+escH(stkKind(x))+'</span>'
      +'<span class="p" dir="ltr">'+(p!=null?fmtP(p):'-')+'</span>'
      +'<span class="c" dir="ltr" style="color:'+(dc==null?'#8A94A6':dc>=0?'#19D184':'#FF5C5C')+'">'+(dc==null?'-':((dc>=0?'+':'')+(dc*100).toFixed(1)+'%'))+'</span></div>'; }).join('');
  host.querySelectorAll('[data-stkopen]').forEach(r=>r.onclick=()=>openStock(r.dataset.stkopen));
}
function openStock(t){
  const x=stkPool().find(y=>y.t===t); if(!x) return;
  const sh=document.getElementById('stkSheet'); if(!sh) return;
  try{ SH_LAST=t; }catch(e){}
  const p=stkPrice(x), dc=stkDay(t);
  const col=dc==null?'#8A94A6':dc>=0?'#19D184':'#FF5C5C';
  const c7=((DATA.stocks||{}).closes_7d||{})[t]||[];
  let spark='';
  if(c7.length>1){ const vs=c7.map(z=>z[1]), mn=Math.min.apply(null,vs), mx=Math.max.apply(null,vs), rg=(mx-mn)||1;
    const pts=vs.map((v,i)=>((8+i*(284/Math.max(vs.length-1,1))).toFixed(1)+','+(40-((v-mn)/rg)*30).toFixed(1))).join(' ');
    spark='<svg viewBox="0 0 300 46" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>'; }
  let b='<div class="shh"><b dir="ltr">'+escH(t)+'</b><span>'+escH(x.nm||x.ne||'')+'</span><button id="shX">✕</button></div>'
    +'<div class="shp"><b dir="ltr">'+(p!=null?fmtP(p):'-')+'</b><span class="c" dir="ltr" style="color:'+col+'">'+(dc==null?'':'('+(dc>=0?'+':'')+(dc*100).toFixed(1)+'%)')+'</span></div>'
    +spark
    +((!x.o&&!x.w&&x.h)?'<div class="rl" style="font-size:11px;margin-top:-2px">سعر الخروج</div>':'');
  if(x.o){ const o=x.o;
    b+='<div class="sec">مركزي</div>'
      +'<div class="kv"><span>الدخول</span><b dir="ltr">'+fmtP(o.entry)+'</b></div>'
      +'<div class="kv"><span>الوقف</span><b dir="ltr" style="color:#FF5C5C">'+fmtP(o.stop)+'</b></div>'
      +'<div class="kv"><span>الهدف</span><b dir="ltr" style="color:#19D184">'+fmtP(o.target)+'</b></div>'
      +'<div class="kv"><span>غير محقق</span><b dir="ltr" style="color:'+(o.unreal_pct>=0?'#19D184':'#FF5C5C')+'">'+(o.unreal_pct!=null?((o.unreal_pct*100).toFixed(1)+'%'):'-')+'</b></div>';
  } else if(x.w){ const o=x.w;
    b+='<div class="sec">في المراقبة</div>'
      +'<div class="kv"><span>سعر الدخول</span><b dir="ltr">'+fmtP(o.entry)+'</b></div>'
      +'<div class="kv"><span>الوقف</span><b dir="ltr" style="color:#FF5C5C">'+fmtP(o.stop)+'</b></div>'
      +'<div class="kv"><span>الهدف</span><b dir="ltr" style="color:#19D184">'+fmtP(o.target)+'</b></div>';
  } else {
    b+='<div class="sec">مركزي</div><div class="kv"><span>مش من مراكزي ولا المراقبة</span><b>—</b></div>';
  }
  if(x.a){ const L=recLvls(x.a);
    b+='<div class="sec">التوصية · '+escH((x.a.stance||'').replace(/\s*\(.*?\)\s*/g,''))+(x.a.score!=null?' · <span dir="ltr">'+x.a.score+'/10</span>':'')+'</div>';
    if(L) b+='<div class="kv"><span>دخول</span><b dir="ltr">'+fmtP(L.e1)+'–'+fmtP(L.e2)+'</b></div>'
      +'<div class="kv"><span>وقف</span><b dir="ltr" style="color:#FF5C5C">'+fmtP(L.stop)+'</b></div>'
      +'<div class="kv"><span>هدف</span><b dir="ltr" style="color:#19D184">'+(L.t1?fmtP(L.t1):'-')+'</b></div>';
  }
  if(c7.length){ b+='<div class="sec">آخر الإغلاقات</div><div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:4px">'
    +c7.slice(-5).map(z=>'<div style="flex:none;background:#0F141F;border-radius:9px;padding:6px 9px;text-align:center"><div style="font-size:9.5px;color:#8A94A6" dir="ltr">'+escH(String(z[0]).slice(5))+'</div><div dir="ltr" style="font-size:12.5px;font-weight:700;font-variant-numeric:tabular-nums">'+fmtP(z[1])+'</div></div>').join('')+'</div>'; }
  b+='<a class="go" style="display:block;text-align:center;margin-top:14px" href="https://www.tradingview.com/symbols/EGX-'+escH(t)+'/" target="_blank" rel="noopener">الشارت على TradingView</a>';
  document.getElementById('shBody').innerHTML=b;
  sh.classList.add('on');
  document.getElementById('shX').onclick=()=>sh.classList.remove('on');
  sh.querySelector('.bk').onclick=()=>sh.classList.remove('on');
}
function wireStkSearch(el){
  const qi=el.querySelector('#stkq'); if(!qi) return;
  const host=el.querySelector('#stkqres');
  const clr=el.querySelector('.clr');
  if(STK_QUERY){ qi.value=STK_QUERY; stkSearch(STK_QUERY,host); }
  qi.oninput=()=>{ STK_QUERY=qi.value; stkSearch(qi.value,host); };
  if(clr) clr.onclick=()=>{ STK_QUERY=''; qi.value=''; stkSearch('',host); qi.focus(); };
}


/* ===== حركة الدخول ===== */
const EA_OK=(()=>{try{return !(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){return true}})();
let EA_NEXT=true;
function eaPlay(root,sel,step,cap,fadeOnly){
  if(!EA_OK||!root) return;
  const items=[...root.querySelectorAll(sel)].slice(0,30);
  items.forEach((el,i)=>{
    if(el.dataset.ea) return; el.dataset.ea='1';
    el.style.animationDelay=(Math.min(i,cap)*step)+'ms';
    el.classList.add(fadeOnly?'ea-fade':'ea-in');
  });
}
function eaChart(host){
  if(!EA_OK||!host) return;
  const paths=host.querySelectorAll('path');
  const line=paths.length>1?paths[paths.length-1]:null;
  const area=paths.length>1?paths[0]:null;
  if(area){ area.style.opacity='0'; area.style.animation='eaFade .34s ease-out .04s forwards'; }
  if(line&&line.getTotalLength){
    const L=Math.round(line.getTotalLength())||0;
    if(L){ line.style.strokeDasharray=L+' '+L; line.style.strokeDashoffset=L; line.style.animation='eaDraw .38s ease-out forwards'; }
  }
  const dot=host.querySelector('circle');
  if(dot){ dot.style.opacity='0'; dot.style.animation='eaFade .2s ease-out .28s forwards'; }
}
function eaFirstRun(){
  if(!EA_OK) return;
  ['v-stocks','v-work','v-team','v-out','v-more'].forEach(id=>{
    const el=document.getElementById(id); if(!el||!el.classList.contains('on')) return;
    el.querySelectorAll('[data-ea]').forEach(x=>{ try{ delete x.dataset.ea; }catch(e){} });
    eaPlay(el,'.card',40,6);
    eaPlay(el,'.wrow:not(.whead),.orow:not(.ohead)',8,8,true);
    eaPlay(el,'table tr',8,8,true);
  });
  const eq=document.getElementById('eqc'); if(eq&&eq.querySelector('svg')) eaChart(eq);
}
if(typeof document!=='undefined'){
  document.addEventListener('animationend',e=>{ const t=e.target; if(t&&t.classList&&(t.classList.contains('ea-in')||t.classList.contains('ea-fade'))){ t.classList.remove('ea-in','ea-fade'); t.style.animationDelay=''; } },true);
  document.addEventListener('click',e=>{ try{ if(e.target.closest&&e.target.closest('[data-seg],[data-stk],[data-swt],[data-hf],#dside button,#dside a,nav button,.segrow button,.swrow button,#jumpSheet,.eqf button')) EA_NEXT=true; }catch(_){} },true);
}

function renderStocks(){
  try{eaClosePop();}catch(_){}
  if(STK_TAB==='recs') STK_TAB='analysis';
  const el=document.getElementById('v-stocks'); if(!el) return;
  if(window.__mtLastTab!==STK_TAB){ window.__mtLastTab=STK_TAB; try{el.scrollTop=0;}catch(_){} }
  const ea=EA_NEXT; EA_NEXT=false;
  const st=DATA.stocks||{portfolio:[],history:[],open:[],watchlist:[],sectors:[]};
  st.open=st.open||[]; st.watchlist=st.watchlist||[]; st.sectors=st.sectors||[]; st.history=st.history||[];
  const pend=myStockActs();
  const SEG=[['dash','اللوحة'],['open','المراكز'],['watch','المراقبة'],['port','المحفظة'],['analysis','التحليل']];
  const segOn=(STK_TAB==='open'||STK_TAB==='hist')?'open':(['dash','watch','port','recs','analysis'].includes(STK_TAB)?STK_TAB:'');
  let h='<div class="sbar"><div class="sbw"><input id="stkq" type="text" placeholder="دوّر على سهم — كود أو اسم الشركة" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="clr" aria-label="مسح">✕</button></div><button type="button" class="sbupd" aria-label="تحديث البيانات" onclick="window.mtRefreshUI?window.mtRefreshUI():(window.mtRefresh?window.mtRefresh():location.reload())">تحديث</button></div><div id="stkqres"></div><div class="segrow">'+SEG.map(x=>`<button data-seg="${x[0]}" class="${x[0]===segOn?'on':''}">${x[1]}</button>`).join('')+'</div>';
  if(segOn==='open') h+='<div class="swrow"><button data-swt="open" class="'+(STK_TAB==='open'?'on':'')+'">مفتوح ('+st.open.length+')</button><button data-swt="hist" class="'+(STK_TAB==='hist'?'on':'')+'">مغلق ('+st.history.length+')</button></div>';
  if((DATA.priv||DATA.privExists||STK_UNLOCK) && !(STK_TAB==='dash'&&!STK_UNLOCK)) h+=(STK_UNLOCK
    ?'<div class="uiStrip on"><span class="uiIc">🔓</span><b>الأرقام مفتوحة</b><span class="uiHint">على الجهاز ده لآخر اليوم</span><button class="uiBtn ghost" id="stkl">اقفل</button></div>'
    :'<div class="uiStrip"><span class="uiIc">🔒</span><b>الأرقام الكاملة</b><span class="uiHint">محتاجة كلمة السر</span><button class="uiBtn" id="stku">افتح</button></div>')
    +'<div id="stkpw"></div>';

  if(st.prices_date){ const ia=intra(); h+=ia?'<div class="uiMeta">أسعار لحظية · آخر تحديث '+ia.t+' · متأخرة ~15 دقيقة · أسعار إقفال '+escH(st.prices_date)+' للأرقام المالية</div>':'<div class="uiMeta">أسعار إقفال '+escH(dmy(st.prices_date))+' · بتتحدث بعد التقرير اليومي</div>'; }
  if(STK_TAB==='recs'||STK_TAB==='analysis'){ /* host below */ } else if(STK_TAB==='dash') h+=stkDash(st); else if(STK_TAB==='open') h+=stkOpen(st); else if(STK_TAB==='hist') h+=stkHist(st); else if(STK_TAB==='watch') h+=stkWatch(st); else if(STK_TAB==='sizer') h+=stkSizer(st); else if(STK_TAB==='set') h+=stkSet(st);
  else {
  h+='<h3>محفظة الأسهم</h3>'+wtCard(st);
  h+='<div class="card" style="padding:0 10px"><div class="wrow whead" style="grid-template-columns:56px 1fr 1fr 62px"><span>السهم</span><span>آخر</span><span>غير محقق</span><span>الحالة</span></div>';
  for(const p of st.portfolio){
    const pd=pend.find(x=>x.ticker===p.ticker && x.action==='sold');
    const sold=p.status==='sold';
    const o=(st.open||[]).find(x=>x.stock===p.ticker);
    const badge= sold?'<span class="st bad">مُباع</span>'
      : pd?'<span class="st warn">مستني التأكيد</span>'
      : '<span class="st ok">محتفظ بيه</span>';
    h+=`<div class="wrow" style="grid-template-columns:56px 1fr 1fr 62px"><span class="hs" dir="ltr">${escH(p.ticker)}</span>`
      +`<span dir="ltr">${o?fx(o.current,3):'-'}</span>`
      +`<span dir="ltr" class="${o&&+o.unreal_pct>=0?'up':'down'}">${o?pc(o.unreal_pct):'-'}</span>`
      +`<span>${badge}</span></div>`;
    if(!sold&&!pd) h+=`<div class="odet" id="odet-pf-${escH(p.ticker)}"></div>`;
  }
  h+='</div>';
  { const openPf=st.portfolio.filter(p=>p.status!=='sold'&&!pend.some(x=>x.ticker===p.ticker&&x.action==='sold'));
    if(openPf.length) h+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'+openPf.map(p=>`<button class="go" style="border:0;padding:6px 14px;font-size:12px;background:var(--navy3);color:#ffb0a8" data-sold="${escH(p.ticker)}">بيعته · ${escH(p.ticker)}</button>`).join('')+'</div>'; }
  h+=`<h3>اشتريت سهم جديد؟</h3><div class="card"><form id="buyf"><div class="rl" style="margin:2px 2px 8px">اكتب كود السهم وعدد الأسهم وسعر الشراء — السهم هيضاف للمراكز المفتوحة تلقائيًا بعد التأكيد.</div><input id="buyt" type="text" placeholder="TICKER" style="direction:ltr;text-transform:uppercase" maxlength="10"><input id="buysh" type="number" placeholder="عدد الأسهم" min="1" step="1" style="direction:ltr"><input id="buypx" type="number" placeholder="سعر الشراء" min="0" step="any" style="direction:ltr"><input id="buyfe" type="number" placeholder="الرسوم (اختياري)" min="0" step="any" style="direction:ltr"><button type="submit" class="go" style="border:0;margin-top:8px">أضف للمراكز المفتوحة</button><div id="buym" class="rl" style="margin-top:6px"></div></form></div>`;
  }
  if(STK_TAB==='recs'||STK_TAB==='analysis'){ h+='<div id="stkHost"></div>'; el.innerHTML=h;
    el.querySelectorAll('[data-seg]').forEach(b=>b.onclick=()=>{STK_TAB=b.dataset.seg; renderStocks();});
    wireStkSearch(el);
    if(STK_TAB==='recs') renderRecs(el.querySelector('#stkHost')); else renderAnalysis(el.querySelector('#stkHost'));
    try{ renderSidebar(); }catch(e){}
    if(ea){ eaPlay(el,'.card',18,6); eaPlay(el,'table tr',9,8,true); }
    return; }
  el.innerHTML=h;
  if(STK_TAB==='dash'){ drawEq(0,ea); el.querySelectorAll('[data-eqf]').forEach(b=>b.onclick=()=>{ el.querySelectorAll('[data-eqf]').forEach(x=>x.classList.remove('on')); b.classList.add('on'); drawEq(+b.dataset.eqf,true); }); }
  el.querySelectorAll('[data-stk]').forEach(b=>b.onclick=()=>{STK_TAB=b.dataset.stk; renderStocks();});
  el.querySelectorAll('[data-seg]').forEach(b=>b.onclick=()=>{STK_TAB=b.dataset.seg; renderStocks();});
  el.querySelectorAll('[data-swt]').forEach(b=>b.onclick=()=>{STK_TAB=b.dataset.swt; renderStocks();});
  el.querySelectorAll('[data-hf]').forEach(b=>b.onclick=()=>{ HIST_FILTER=b.dataset.hf||''; renderStocks(); });
  el.querySelectorAll('[data-hd]').forEach(r=>r.onclick=()=>{ const d=document.getElementById('hdet-'+r.dataset.hd); if(d) d.classList.toggle('on'); });
  try{ mtSyncUpd(); }catch(_){}
  el.querySelectorAll('[data-op]').forEach(r=>r.onclick=e=>{ if(e.target.closest('[data-close]')) return; const d=document.getElementById('odet-'+r.dataset.op); if(d) d.classList.toggle('on'); });
  el.querySelectorAll('[data-wt]').forEach(r=>r.onclick=e=>{ if(e.target.closest('[data-wdel]')||e.target.closest('[data-wbuy]')) return; const d=document.getElementById('odet-w-'+r.dataset.wt); if(d) d.classList.toggle('on'); });
  el.querySelectorAll('.pcard').forEach(c=>{ c.addEventListener('click',e=>{ if(window.innerWidth>600) return; if(e.target.closest('[data-close]')||e.target.closest('.pc-btn')) return; if(c.classList.contains('open') && !e.target.closest('.pc-h,.pc-px,.pc-pl,.pc-chips')) return; const open=c.classList.toggle('open'); const d=document.getElementById('odet-'+(c.dataset.pc||'')); if(d) d.classList.toggle('on',open); }); });
  wireStkSearch(el);
  const ub=el.querySelector('#stku');
  if(ub) ub.onclick=()=>{ el.querySelector('#stkpw').innerHTML='<div class="card"><input id="stkin" type="password" placeholder="كلمة السر" style="direction:ltr" autocomplete="off"><button id="stkgo" class="go" style="border:0;margin-top:8px">افتح</button><div id="stkm" class="rl" style="margin-top:6px"></div></div>';
    const inp=el.querySelector('#stkin'); inp.focus();
    const go=async()=>{ const m=el.querySelector('#stkm'); m.textContent='بيفك التشفير...';
      try{
        let priv=DATA.priv;
        try{ const rp=await fetch('https://my-trades.pages.dev/private.json?'+Date.now()); if(rp.ok) priv=await rp.json(); }catch(e){}
        const key=await stkKey(inp.value,b64d(priv.salt),priv.iter);
        const ok=await stkApplyPriv(priv,key);
        if(!ok){ m.textContent='البيانات القديمة عندك مش كاملة — اقفل الصفحة وافتحها تاني، وبعدين افتح الأرقام'; inp.value=''; return; }
        await idbSet('k',{d:mtToday(),key});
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
    const reasons=['Target reached','Stop hit','Trailing stop','Time-based exit','Emotional exit','Rule-based exit','Owner exit (below target)'];
    box.insertAdjacentHTML('beforeend','<div class="closef" style="margin-top:8px;border-top:1px solid var(--navy3);padding-top:8px">'
      +'<label class="rl" style="display:block;margin-top:6px">سعر الخروج</label><input id="cl-'+t+'-p" type="number" step="any" inputmode="decimal" style="direction:ltr">'
      +'<label class="rl" style="display:block;margin-top:6px">تاريخ الخروج</label><input id="cl-'+t+'-d" type="date" style="direction:ltr" value="'+new Date().toISOString().slice(0,10)+'">'
      +'<label class="rl" style="display:block;margin-top:6px">سبب الخروج</label><select id="cl-'+t+'-r" style="direction:ltr;width:100%;margin:4px 0">'+reasons.map(r=>`<option value="${r}">${escH(EXIT_AR[r]||r)}</option>`).join('')+'</select>'
      +'<button class="go cfgo" style="border:0;margin-top:8px">أكّد القفل</button><div class="rl clm" style="margin-top:6px"></div></div>');
    box.querySelector('.cfgo').onclick=async()=>{
      const px=parseFloat(box.querySelector('#cl-'+t+'-p').value), dt=box.querySelector('#cl-'+t+'-d').value, rs=box.querySelector('#cl-'+t+'-r').value, m=box.querySelector('.clm');
      if(!px||!dt){ m.textContent='اكتب سعر الخروج والتاريخ'; return; }
      if(!confirm('تأكيد قفل '+t+' على سعر '+px+' بتاريخ '+dt+'؟')) return;
      box.querySelector('.cfgo').disabled=true; m.textContent='بيتبعت...';
      try{ await sendStock('close',t,{exit:px,date:dt,reason:rs}); m.textContent='اتبعت. الصفقة هتتقفل وكل التبويبات هتتحدث خلال 5 دقايق تقريبًا.'; }
      catch(e){ box.querySelector('.cfgo').disabled=false; m.textContent='اتحفظت على الجهاز وهتتبعت لوحدها أول ما الاتصال يرجع.'; } }; });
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
      try{ await sendStock('bought',t,{shares:sh,price:px,pin}); m.textContent='اتبعت. السهم هيظهر في المراكز المفتوحة خلال 5 دقايق تقريبًا.'; }
      catch(e){ m.textContent='اتحفظت على الجهاز وهتتبعت لوحدها أول ما الاتصال يرجع.'; } };
  });
  el.querySelectorAll('[data-wdel]').forEach(b=>b.onclick=async()=>{
    const t=b.dataset.wdel;
    if(!confirm('تحذف '+t+' من المراقبة؟ هيتمسح من قايمة المراقبة بس — مش من التراكر ولا الترشيحات.')) return;
    b.disabled=true;
    try{ await sendStock('watch_remove',t); const a=myStockActs(); a.push({ticker:t,action:'watch_remove'}); localStorage.setItem('stockActs',JSON.stringify(a)); renderStocks(); mtToast('اتشالت من عندك · هتتشال من البيانات خلال 5 دقايق تقريبًا'); }
    catch(e){ b.disabled=false; alert('اتحفظت على الجهاز وهتتبعت لوحدها أول ما الاتصال يرجع.'); } });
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
      host.innerHTML=mtbl('المستويات المحسوبة',[['الوقف (3٪ تحت الدخول)',fx(st,3)],['الهدف ('+Math.round(tp*100)+'٪ فوق الدخول)',fx(tg,3)]]);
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
        await sendStock('watch_add',t,{entry:lv.e,stop:lv.st,target:lv.tg}); mtToast('اتضاف عندك · هيتضاف في البيانات خلال 5 دقايق تقريبًا');
        const a=myStockActs(); a.push({ticker:t,action:'watch_add'}); localStorage.setItem('stockActs',JSON.stringify(a));
        m.textContent='اتبعت — وقف '+fx(lv.st,3)+' وهدف '+fx(lv.tg,3)+'. السهم هيظهر في القايمة بعد التأكيد.';
      }catch(err){ m.textContent='اتحفظت على الجهاز وهتتبعت لوحدها أول ما الاتصال يرجع.'; } };
  };
  const lb=el.querySelector('#stkl');
  if(lb) lb.onclick=async()=>{ if(DATA.stocksMasked) DATA.stocks=DATA.stocksMasked; STK_UNLOCK=false; await idbDel('k'); renderStocks(); };
  el.querySelectorAll('[data-sold]').forEach(b=>b.onclick=async()=>{
    const t=b.dataset.sold; if(!confirm('متأكد إنك بعت '+t+'؟')) return;
    b.disabled=true;
    try{ await sendStock('sold',t); const a=myStockActs(); a.push({ticker:t,action:'sold'}); localStorage.setItem('stockActs',JSON.stringify(a)); renderStocks(); }
    catch(e){ b.disabled=false; alert('اتحفظت على الجهاز وهتتبعت لوحدها أول ما الاتصال يرجع.'); } });
  const f=el.querySelector('#buyf');
  if(f) f.onsubmit=async e=>{
    e.preventDefault(); const inp=el.querySelector('#buyt'); const t=inp.value.trim().toUpperCase();
    const sh=parseFloat(el.querySelector('#buysh').value), px=parseFloat(el.querySelector('#buypx').value), fe=parseFloat(el.querySelector('#buyfe').value);
    const m=el.querySelector('#buym');
    if(!t||!(sh>0)||!(px>0)){ m.textContent='اكتب كود السهم وعدد الأسهم وسعر الشراء'; return; }
    m.textContent='بيتبعت...';
    let pin=localStorage.getItem('officePin'); if(pin===null){ pin=prompt('رمز الأمان (لو اتفقت عليه). سيبه فاضي لو مفيش')||''; localStorage.setItem('officePin',pin); }
    try{ await sendStock('bought',t,{shares:sh,price:px,...(fe>0?{fees:fe}:{}),pin}); const a=myStockActs(); a.push({ticker:t,action:'bought'}); localStorage.setItem('stockActs',JSON.stringify(a)); inp.value=''; el.querySelector('#buysh').value=''; el.querySelector('#buypx').value=''; el.querySelector('#buyfe').value=''; m.textContent='اتبعت. السهم هيظهر في المراكز المفتوحة خلال 5 دقايق تقريبًا.'; }
    catch(err){ m.textContent='اتحفظت على الجهاز وهتتبعت لوحدها أول ما الاتصال يرجع.'; } };
  try{ renderSidebar(); }catch(e){}
  if(ea){ eaPlay(el,'.card',40,6); eaPlay(el,'.wrow:not(.whead),.orow:not(.ohead)',8,8,true); eaPlay(el,'table tr',8,8,true); }
}

function updateBell(n){ const b=document.getElementById('bellN'); if(!b) return; const c=n||0; b.textContent=c; b.style.display=c>0?'inline-block':'none'; }
function tabFor(v){ if(['stocks','sizer','set','recs','analysis'].includes(v)) return 'stocks'; if(v==='out') return 'out'; return 'more'; }
const SUBNAV={work:[['work','الحالي'],['board','البورد'],['goal','الأهداف'],['out','المخرجات']],team:[['team','الفريق'],['pos','الوظائف'],['meet','الاجتماعات']]};
function renderSubnav(v){ const host=document.getElementById('subnav'); if(!host) return; const items=SUBNAV[tabFor(v)]||[]; if(!items.length){ host.innerHTML=''; host.style.display='none'; return; } host.style.display='flex'; host.innerHTML=items.map(x=>`<button data-sv="${x[0]}" class="${x[0]===v?'on':''}">${x[1]}</button>`).join(''); host.querySelectorAll('button').forEach(b=>b.onclick=()=>navGo(b.dataset.sv)); }
function renderMore(){ const el=document.getElementById('v-more'); if(!el) return;
  const g=[['التطبيق',[['push','◉','تنبيهات الموبايل','إشعار لما السعر يقرّب من الوقف أو الدخول'],['sizer','⌗','حاسبة الصفقة','حجم المركز والوقف'],['set','⚙','إعدادات الأسهم','القواعد والقطاعات']]]];
  el.innerHTML=g.map(x=>`<div class="mgh">${x[0]}</div><div class="tiles">`+x[1].map(y=>`<button data-m="${y[0]}"><span class="ic">${y[1]}</span><b>${y[2]}</b><span>${y[3]||''}</span></button>`).join('')+'</div>').join('');
  el.querySelectorAll('button[data-m]').forEach(b=>b.onclick=()=>{ const id=b.dataset.m; if(id==='sizer'||id==='set'){ STK_TAB=id; navGo('stocks'); } else navGo(id); }); }
function renderTeam(){ const el=document.getElementById('v-team'); el.innerHTML='<div class="card offcard" id="offcard"><div class="oth"></div><div class="otx"><b style="font-size:14px">المكتب</b><div class="rl">شوف الفريق شغال — اضغط للتكبير</div></div></div>'; for(const a of AGENTS){ const ev=latest(a.id); const s=STATE[ev.state]; el.insertAdjacentHTML('beforeend',`<div class="card"><div class="row"><div class="av" style="background:${a.color}"></div><div><div class="nm">${a.name}</div><div class="rl">${a.role}</div></div></div><div class="stt"><span class="dot" style="background:${s.c}"></span><b>${a.g==='f'?s.f:s.m}</b> · ${ev.text||''}<span class="tm">${ev.t||''}${ev.approx?' تقريبًا':''}</span></div></div>`); } }
function renderBoard(){ const el=document.getElementById('v-board'); el.innerHTML=''; for(const [k,lab] of [...STAGES].reverse()){ const items=(DATA.board||[]).filter(b=>b.stage===k); el.insertAdjacentHTML('beforeend',`<h3>${lab} (${items.length})</h3>`); items.forEach(b=>el.insertAdjacentHTML('beforeend',`<div class="card"><div class="t"><span>${b.title}</span><span class="sb s-${k}">${lab}</span></div></div>`)); } }
document.querySelectorAll('#tbar button').forEach(b=>b.onclick=()=>{ document.querySelectorAll('nav button,.view,#tbar button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); b.scrollIntoView({inline:'center',block:'nearest'}); document.getElementById('v-'+b.dataset.v).classList.add('on'); });
const DSIDE=[['dash','اللوحة','◧'],['open','المراكز','▤'],['watch','المراقبة','◎'],['port','المحفظة','▦'],['analysis','التحليل','∑'],['out','التقارير','▥'],['more','المزيد','≡']];
function renderSidebar(){ const el=document.getElementById('dside'); if(!el) return;
  const av=(document.querySelector('.view.on')||{}).id||'v-stocks';
  const cur= av==='v-out'?'out':(av==='v-more'?'more':(av==='v-recs'?'recs':(av==='v-analysis'?'analysis':(STK_TAB==='hist'?'open':STK_TAB))));
  el.innerHTML='<div class="ds-logo"><b dir="ltr" class="ds-name">Mohamed Dewedar</b><span>محفظتك وتوصيات البورصة</span></div>'
    +'<div class="ds-nav">'+DSIDE.map(x=>'<button data-ds="'+x[0]+'" class="'+(x[0]===cur?'on':'')+'"><span class="ic">'+x[2]+'</span>'+x[1]+'</button>').join('')+'</div>'
    +'';
  { const lb=(DSIDE.find(x=>x[0]===cur)||[])[1]||''; const pt=document.getElementById('ptitle'); if(pt) pt.textContent=lb; }
  el.querySelectorAll('[data-ds]').forEach(b=>b.onclick=()=>{ const k=b.dataset.ds;
    if(k==='out'||k==='more') navGo(k);
    else { STK_TAB=k; const sv=document.getElementById('v-stocks'); if(sv&&sv.classList.contains('on')) renderStocks(); else navGo('stocks'); }
    try{ renderSidebar(); }catch(e){} }); }

/* ===== موبايل: زرار التحديث بيتجمع مع البحث في سطر واحد ===== */
function mtSyncUpd(){
  try{
    const b=document.getElementById('refresh'); if(!b) return;
    const mobile=window.innerWidth<=600;
    const bar=document.querySelector('.view.on .sbar');
    b.style.display=(mobile&&bar)?'none':'';
  }catch(_){}
}
window.addEventListener('resize',function(){ mtSyncUpd(); });
function navGo(v){ try{eaClosePop();}catch(_){} if(v==='analysis'||v==='recs'){ STK_TAB='analysis'; v='stocks'; } const sh=document.getElementById('allSheet'); if(sh) sh.classList.remove('on'); document.body.classList.remove('sh-on'); document.querySelectorAll('nav button,.view').forEach(x=>x.classList.remove('on')); const nb=document.querySelector('nav button[data-v="'+tabFor(v)+'"]'); if(nb) nb.classList.add('on'); const el=document.getElementById('v-'+v); if(!el) return; el.classList.add('on'); try{el.scrollTop=0;}catch(_){} renderSubnav(v); if(v==='stocks') renderStocks(); if(v==='push'){ try{ renderPush(); }catch(e){} } try{ renderSidebar(); }catch(e){} try{ mtSyncUpd(); }catch(_){} }
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{ if(b.id==='moreBtn'){ navGo('more'); return; } if(!b.dataset.v) return; navGo(b.dataset.v); });
{ const bell=document.getElementById('bell'); if(bell) bell.onclick=()=>navGo('pend'); }
{ const ob=document.getElementById('offBack'); if(ob) ob.onclick=()=>navGo('team'); }
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('#offcard'); if(c){ navGo('office'); } });
// m5: pull-to-refresh
(function(){ let y0=null, pulling=false; const ind=document.createElement('div'); ind.id='ptr'; ind.textContent='اسحب للتحديث'; document.body.appendChild(ind);
  window.addEventListener('touchstart',e=>{ if(window.scrollY<=2&&e.touches.length===1){ y0=e.touches[0].clientY; pulling=true; } },{passive:true});
  window.addEventListener('touchmove',e=>{ if(!pulling) return; const dy=e.touches[0].clientY-y0; if(dy>12&&window.scrollY<=2){ ind.classList.add('on'); const go=dy>70; ind.dataset.go=go?'1':''; ind.textContent=go?'سيب عشان تحدّث':'اسحب للتحديث'; } },{passive:true});
  window.addEventListener('touchend',async()=>{ if(!pulling) return; pulling=false; if(ind.dataset.go==='1'){ ind.textContent='بيحدّث...'; try{ await loadData(); renderAll(); ind.textContent='تم التحديث ✅'; }catch(err){ ind.textContent='ما اتحدّثش، جرّب تاني'; } setTimeout(()=>ind.classList.remove('on'),900); } else ind.classList.remove('on'); ind.dataset.go=''; });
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
function eaPlaceBanner(el){
  const desk=window.matchMedia&&window.matchMedia('(min-width:1024px)').matches;
  const hc=document.querySelector('header > div:nth-child(2)');
  if(desk&&hc){ if(el.parentNode!==hc) hc.insertBefore(el,hc.firstChild); return; }
  const nav=document.getElementById('subnav');
  if(nav&&nav.parentNode){ if(el.parentNode!==nav.parentNode||el.previousSibling!==nav) nav.parentNode.insertBefore(el,nav.nextSibling); }
  else if(!el.parentNode) document.body.appendChild(el);
}
function eaBanner(items){
  let el=document.getElementById('eabanner');
  if(!el){
    el=document.createElement('div'); el.id='eabanner'; document.body.appendChild(el); eaPlaceBanner(el);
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
  if(!el){ el=document.createElement('div'); el.id='eabanner'; document.body.appendChild(el); eaPlaceBanner(el); }
  const bell='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#F5B83D" stroke-width="2" stroke-linecap="round" style="display:inline-block;vertical-align:-2px;margin-inline-end:5px"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';
  const rows=items.map(x=>'<div class="ei"><div><b dir="ltr">'+escH(x.t)+'</b> <span>مركز مفتوح · تحت الوقف</span></div>'
      +'<div style="text-align:left;white-space:nowrap"><b dir="ltr">'+fx(x.cur,3)+'</b> <span>الوقف <span dir="ltr">'+fx(x.stop,3)+'</span></span></div></div>').join('');
  const ttl='تنبيه وقف'+(items.length===1?' · '+escH(items[0].t):' · '+items.length+' مراكز');
  const ttlS='وقف · '+(items.length===1?escH(items[0].t):items.length);
  const tk=items.map(x=>'<span dir="ltr">'+escH(x.t)+'</span>').join('<span style="opacity:.45"> · </span>');
  el.innerHTML='<div class="eh"><b style="white-space:nowrap"><span class="eaTL">'+bell+ttl+'</span><span class="eaTS">'+bell+ttlS+'</span></b><div style="display:flex;gap:5px;flex-shrink:0">'
    +'<button class="eb" id="eaTog" style="white-space:nowrap">اعرض</button>'
    +'<button class="eb" id="eaSnd" style="white-space:nowrap">'+(eaMuted()?'الصوت مقفول':'الصوت شغال')+'</button>'
    +'<button class="eb" id="eaX" style="white-space:nowrap">تمام</button></div></div>'
    +'<div class="ei" id="eaSum" style="border-top:0;padding:3px 0 0"><span style="font-size:11px">'+tk+'</span></div>'
    +'<div id="eaRows" style="display:none">'+rows+'</div>';
  el.classList.add('on'); eaPlaceBanner(el);
  el.querySelector('#eaTog').onclick=function(){ const r=el.querySelector('#eaRows'), sm=el.querySelector('#eaSum');
    const isOpen=r.style.display!=='none'; r.style.display=isOpen?'none':'block'; sm.style.display=isOpen?'block':'none'; this.textContent=isOpen?'اعرض':'اقفل'; };
  el.querySelector('#eaX').onclick=function(){ el.classList.remove('on'); document.title=(window.__eaBaseTitle||'My Trades'); };
  el.querySelector('#eaSnd').onclick=function(e){
    const m=!eaMuted(); try{ localStorage.setItem(EA_SOUND,m?'0':'1') }catch(err){}
    e.target.textContent=m?'الصوت مقفول':'الصوت شغال';
  };
}
function eaClosePop(){ const el=document.getElementById('eabanner'); if(!el) return; const r=el.querySelector('#eaRows'), sm=el.querySelector('#eaSum'), tg=el.querySelector('#eaTog'); if(!r||r.style.display==='none') return; r.style.display='none'; if(sm) sm.style.display='block'; if(tg) tg.textContent='اعرض'; }
document.addEventListener('click',function(e){ const el=document.getElementById('eabanner'); if(!el) return; if(e.target&&e.target.closest&&e.target.closest('#eabanner')) return; eaClosePop(); },true);
document.addEventListener('keydown',function(e){ if(e.key==='Escape'||e.key==='Esc') eaClosePop(); });
let __eaRT=null; window.addEventListener('resize',function(){ clearTimeout(__eaRT); __eaRT=setTimeout(function(){ const el=document.getElementById('eabanner'); if(el&&el.classList.contains('on')) eaPlaceBanner(el); },150); });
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
      + '<div class="rl">1. افتح الموقع في Safari → زر المشاركة ↑ → «إضافة إلى الشاشة الرئيسية» → «إضافة».</div>'
      + '<div class="rl" style="margin-top:6px">2. افتحه من الأيقونة على الشاشة الرئيسية، وبعدين اضغط «تشغيل التنبيهات» ووافق على السماح.</div></div>'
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

(async()=>{ await loadData(); renderAll();
  try{ askFlush(); }catch(e){}
  try{ const l=document.getElementById('load');
    if(l){ l.style.transition='opacity .12s linear'; l.style.opacity=0; setTimeout(()=>{ if(l) l.remove(); },130); }
    const sp=document.getElementById('mtSplash');
    if(sp){ const w=Math.max(0, 760-(performance.now())); setTimeout(()=>{ try{ sp.remove(); }catch(e){} }, w); }
    setTimeout(()=>{ EA_NEXT=true; try{ eaFirstRun(); }catch(e){} }, 820);
  }catch(e){}
  try{ await stkAutoUnlock(); }catch(e){}
  const q=new URLSearchParams(location.search);
  if(q.get('tab')){ navGo(q.get('tab')); }
  // Instant mode (screenshots): jump to destinations
  try{ eaCheck(); }catch(e){}
  try{ eaStopCheck(); }catch(e){}
  try{ if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(function(){}); }catch(e){}
  const CURV=((document.querySelector('script[src*="main.js"]')||{}).src||'').split('v=')[1]||'';
  const TICK_MS=900000; let lastTick=Date.now();
  /* ---- تحديث في الخلفية من غير ما يقفل أو يعيد بناء اللي مفتوح ---- */
  let RF_BUSY=false, RF_PENDING=false, SH_LAST=null;
  const rfScroll=()=>document.querySelector('.view.on');
  const rfTyping=()=>{ const a=document.activeElement; return !!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
  const rfBlocked=()=>!!(document.querySelector('#stkSheet.on,#allSheet.on'))||rfTyping();
  function rfSnap(){
    const sc=rfScroll(), q=document.getElementById('stkq'), a=document.activeElement;
    return { y:sc?sc.scrollTop:0, q:q?q.value:null,
      qf:!!(a&&a.id==='stkq'), caret:(a&&a.id==='stkq'&&a.selectionStart!=null)?a.selectionStart:null,
      sh:document.querySelector('#stkSheet.on')?SH_LAST:null,
      op:[].slice.call(document.querySelectorAll('[id^="odet-"],[id^="hdet-"]')).filter(function(e){return e.classList.contains('on')}).map(function(e){return e.id}) };
  }
  function rfRestore(s){
    if(!s) return;
    try{ const q=document.getElementById('stkq');
      if(q&&s.q!=null&&q.value!==s.q){ q.value=s.q; STK_QUERY=s.q; const host=document.getElementById('stkqres'); if(host) stkSearch(s.q,host); }
    }catch(e){}
    try{ for(const id of (s.op||[])){ const e=document.getElementById(id); if(e) e.classList.add('on'); } }catch(e){}
    try{ if(s.sh) openStock(s.sh); }catch(e){}
    try{ const sc=rfScroll(); if(sc&&s.y!=null) sc.scrollTop=s.y; }catch(e){}
    try{ if(s.qf){ const q=document.getElementById('stkq'); if(q){ q.focus(); if(s.caret!=null&&q.setSelectionRange) q.setSelectionRange(s.caret,s.caret); } } }catch(e){}
  }
  const softRefresh=async function(){
    if(RF_BUSY) return false; RF_BUSY=true;
    try{ const s=rfSnap(); await loadData();
      if(rfBlocked()){ RF_PENDING=true; return true; }
      renderAll(); rfRestore(s); return true;
    }catch(e){ return false; } finally { RF_BUSY=false; }
  };
  const rfFlush=function(){ if(!RF_PENDING||RF_BUSY) return; if(rfBlocked()) return; RF_PENDING=false; const s=rfSnap(); try{ renderAll();
  rfRestore(s); }catch(e){} };
  window.mtRefresh=softRefresh;
  window.mtRefreshUI=async function(){
    const b=document.getElementById('refresh'); if(!b||b.getAttribute('data-busy')) return;
    b.setAttribute('data-busy','1'); b.classList.add('busy');
    b.innerHTML='<span class="mtspin">\u27F3</span> بيحدّث';
    const t0=Date.now(); let ok=false; try{ ok=await softRefresh(); }catch(e){}
    const el2=Date.now()-t0; if(el2<700) await new Promise(function(r){ setTimeout(r,700-el2); });
    let t=''; try{ t=new Date().toLocaleTimeString('ar-EG-u-nu-latn',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:'Africa/Cairo'}); }catch(e){ t=new Date().toLocaleTimeString('ar-EG-u-nu-latn',{hour:'numeric',minute:'2-digit',hour12:true}); }
    b.innerHTML= ok ? ('\u2713 '+t) : 'ما نجحش';
    setTimeout(function(){ b.textContent='تحديث'; b.classList.remove('busy'); b.removeAttribute('data-busy'); }, 2600);
  };
  function mtUpdateChip(){ if(document.getElementById('mtupd')) return;
    const b=document.createElement('button'); b.id='mtupd'; b.textContent='في نسخة جديدة · اضغط للتحديث';
    b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:95;border:0;border-radius:999px;padding:9px 16px;font:600 12.5px system-ui,sans-serif;background:#f5b32c;color:#1a1206;box-shadow:0 8px 24px rgba(0,0,0,.45)';
    b.onclick=function(){ b.remove(); location.reload(); }; document.body.appendChild(b); }
  const tick=async()=>{ lastTick=Date.now(); await softRefresh(); try{ eaCheck(); }catch(e){}
    try{ eaStopCheck(); }catch(e){}
    try{ const h=await (await fetch('index.html?'+Date.now())).text(); const m=h.match(/main\.js\?v=([0-9a-z]+)/); if(m&&CURV&&m[1]!==CURV){ mtUpdateChip(); } }catch(e){}
  };
  setInterval(()=>{ if(document.hidden) return; if(Date.now()-lastTick<TICK_MS-5000) return; tick(); },60000);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) return; if(Date.now()-lastTick>TICK_MS) tick(); else rfFlush(); });
  document.addEventListener('click',()=>setTimeout(rfFlush,300),true);
  document.addEventListener('focusout',()=>setTimeout(rfFlush,300),true);

  window.__ready=true;
})();
