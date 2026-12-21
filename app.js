{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS='guri-run-cache-v1',DEMO=/[?&]demo/.test(location.search);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const addD=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return ymd(d)};
const TODAY=ymd(new Date());
const WD=['일','월','화','수','목','금','토'];
const wdi=s=>new Date(s+'T12:00').getDay();
const wd=s=>WD[wdi(s)];
const md=s=>+s.slice(5,7)+'월 '+ +s.slice(8)+'일';
const sd=s=>+s.slice(5,7)+'/'+ +s.slice(8);
const fmtT=sec=>{sec=Math.round(sec);const h=sec/3600|0,m=(sec%3600)/60|0,s=sec%60;return h?`${h}:${pad(m)}:${pad(s)}`:`${m}:${pad(s)}`};
const paceS=(sec,km)=>{if(!km)return '-';const p=Math.round(sec/km);return `${p/60|0}'${pad(p%60)}"`};
const pS=p=>`${p/60|0}'${pad(Math.round(p%60))}"`;
const uid=()=>Math.random().toString(36).slice(2,9);
const app=$('#app');
const COL=['#ff6b1a','#ececef'];
let S=null,photo=null,cardURL='',cardBlob=null,cardKey='',photoId=0;

const WXI={
 '맑음':'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="9" fill="#ffb21e"/>'+[...Array(8)].map((_,k)=>`<path d="M24 4v6" stroke="#ffb21e" stroke-width="3.5" stroke-linecap="round" transform="rotate(${k*45} 24 24)"/>`).join('')+'</svg>',
 '구름':'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="18" cy="18" r="8" fill="#ffb21e"/><path d="M14 38a8 8 0 0 1 1-16 11 11 0 0 1 21 3 7 7 0 0 1-1 13z" fill="#b8c2cc"/></svg>',
 '흐림':'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 36a9 9 0 0 1 1-18 12 12 0 0 1 23 3 8 8 0 0 1-1 15z" fill="#9aa5b1"/></svg>',
 '비':'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 30a9 9 0 0 1 1-18 12 12 0 0 1 23 3 8 8 0 0 1-1 15z" fill="#9aa5b1"/><path d="M16 35l-2 6M24 35l-2 6M32 35l-2 6" stroke="#5b9cff" stroke-width="3" stroke-linecap="round"/></svg>',
 '눈':'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 30a9 9 0 0 1 1-18 12 12 0 0 1 23 3 8 8 0 0 1-1 15z" fill="#b8c2cc"/><g fill="#9cc8ff"><circle cx="16" cy="38" r="2.5"/><circle cx="24" cy="41" r="2.5"/><circle cx="32" cy="38" r="2.5"/></g></svg>'};
const wxTxt=w=>w?`${w.c} ${w.t}°`:'';


/* 날씨 (Open-Meteo, 열쇠 필요 없음) */
const HOME=(window.GURI_CONFIG&&GURI_CONFIG.home)||{name:'아산',lat:36.79,lon:127.0};
let WX=null;
const wcode=c=>c<=1?'맑음':c===2?'구름':c<=48?'흐림':(c>=71&&c<=77)||c===85||c===86?'눈':'비';
async function loadWX(){try{const u=`https://api.open-meteo.com/v1/forecast?latitude=${HOME.lat}&longitude=${HOME.lon}&current=temperature_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FSeoul&forecast_days=1`;const j=await (await fetch(u)).json();WX={t:Math.round(j.current.temperature_2m),f:Math.round(j.current.apparent_temperature),c:wcode(j.current.weather_code),hi:Math.round(j.daily.temperature_2m_max[0]),lo:Math.round(j.daily.temperature_2m_min[0])};if(S&&S.tab==='home'&&!S.modal)render()}catch(e){console.warn('날씨',e)}}
/* 앞으로 16일 시간별 예보 (계획용) */
let FC=null,fcAt=0;
async function loadFC(){if(FC&&Date.now()-fcAt<18e5)return FC;try{const u=`https://api.open-meteo.com/v1/forecast?latitude=${HOME.lat}&longitude=${HOME.lon}&hourly=temperature_2m,apparent_temperature,weather_code,precipitation_probability&timezone=Asia%2FSeoul&forecast_days=16`;const j=await (await fetch(u)).json(),h=j.hourly,m={};h.time.forEach((t,i)=>{m[t]={t:Math.round(h.temperature_2m[i]),f:Math.round(h.apparent_temperature[i]),c:wcode(h.weather_code[i]),p:h.precipitation_probability[i]}});FC=m;fcAt=Date.now();if(S&&(S.tab==='cal'||S.modal))render()}catch(e){console.warn('예보',e)}return FC}
function fcAt2(d,tm){if(!FC||!d)return null;const hh=pad(Math.min(23,+((tm||'12:00').slice(0,2))||0));return FC[`${d}T${hh}:00`]||null}
const fcTxt=w=>w?`${WXI[w.c]||''}<span class="num">${w.t}°</span> ${esc(w.c)}${w.p!=null&&w.p>=20?` · 강수확률 ${w.p}%`:''}`:'';
function planWxHtml(d,tm){const w=fcAt2(d,tm);if(w)return `<div class="pwx">${fcTxt(w)}<span class="lbl"> · 체감 ${w.f}° · ${+tm.slice(0,2)}시 예보</span></div>`;const far=d&&(new Date(d)-new Date(TODAY))/864e5>15;return `<div class="pwx lbl">${far?'16일 뒤 날씨는 아직 예보가 없어요.':'날씨 예보 불러오는 중…'}</div>`}
async function runWX(r,pt){try{const la=pt?pt[0]:HOME.lat,lo=pt?pt[1]:HOME.lon,old=(new Date(TODAY)-new Date(r.date))/864e5>60,host=old?'archive-api.open-meteo.com/v1/archive':'api.open-meteo.com/v1/forecast',u=`https://${host}?latitude=${la}&longitude=${lo}&hourly=temperature_2m,weather_code&start_date=${r.date}&end_date=${r.date}&timezone=Asia%2FSeoul`;const j=await (await fetch(u)).json(),hh=Math.min(23,+r.time.slice(0,2)||0),t=j.hourly&&j.hourly.temperature_2m[hh];if(t==null)throw new Error(j.reason||'날씨 없음');r.wx={t:Math.round(t),c:wcode(j.hourly.weather_code[hh])};store();render()}catch(e){console.warn('기록 날씨',e)}}

/* 예시 데이터 (주소 뒤에 ?demo 를 붙이면 예시로 열림) */
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function loop(seed,n=60,dx=0,dy=0){const r=[];for(let i=0;i<=n;i++){const t=i/n*Math.PI*2;r.push([+(36.5+dy+0.006*Math.sin(t)+0.0015*Math.sin(t*3+seed)).toFixed(5),+(127+dx+0.009*Math.cos(t)+0.002*Math.cos(t*2+seed)).toFixed(5)])}return r}
function mkSplits(r,R,neg){const p=r.sec/r.km,n=Math.floor(r.km);return [...Array(n)].map((_,i)=>Math.round(p+(R()-.5)*20+(neg?(i<n/2?9:-9):0)))}
function sample(){
  const R=rng(11),d=n=>addD(TODAY,-n),runs=[];
  const base=[
    ['r1',0,1,'19:40',5.12,1840,152,385,'맑음',-1,'s1',['지난 7km(6\'09")보다 거리는 짧지만 페이스가 10초 빨라졌어요.','이번 주엔 6\'30" 안팎으로 편하게 8km 롱런을 해 보세요.']],
    ['r2',1,2,'05:50',3.4,1380,141,220,'구름',-5,'s3',['최근 5km(6\'30")보다 짧았지만 영하 5도 새벽에 잘 마쳤어요.','다음엔 저녁에 5km를 6\'40"로 유지해 보세요.']],
    ['r3',0,4,'20:15',7.0,2580,158,520,'흐림',2,'s2',['10.2km 롱런 나흘 뒤 7km를 6\'09"로 소화, 회복이 좋아요.','다음 러닝은 4~5km 가벼운 회복런을 추천해요.']],
    ['r4',1,5,'19:30',5.0,1950,146,310,'눈',-3,'s3',['6.1km(6\'40")보다 페이스를 10초 줄였고 눈길에도 안정적이었어요.','주 2회를 유지하면서 다음엔 5.5km에 도전해 보세요.']],
    ['r5',0,8,'09:00',10.2,3720,160,760,'맑음',3,'s1',['이번 달 최장 거리, 지난 4km(6\'15")보다 길면서도 더 빨랐어요.','이틀은 쉬거나 3km 조깅으로 회복하세요.']],
    ['r6',1,8,'09:00',6.1,2440,149,380,'맑음',3,'s3',['첫 6km 돌파! 평소 5km 페이스와 거의 같게 유지했어요.','다음은 5km를 6\'30"로 조금 빠르게 달려 보세요.']],
    ['r7',0,11,'21:00',4.0,1500,150,290,'비',5,'s1',['비 오는 날 4km를 6\'15"로 꾸준하게 마쳤어요.','주말엔 8km 이상 롱런으로 거리를 늘려 보세요.']]];
  base.forEach(([id,w,n,t,km,sec,hr,kcal,c,tp,sh,co],k)=>{const r={id,who:w,date:d(n),time:t,km,sec,hr,kcal,route:id==='r6'?loop(8,70,-0.003,-0.002).slice(0,52):loop(k+1,40+(km*5|0)),likes:[1-w],cm:k%2?[]:[{w:1-w,t:['추운데 수고했어!','멋지다','페이스 좋아졌다'][k%3]}],src:'sync',wx:{c,t:tp},shoe:sh,coach:{fb:co[0],next:co[1],src:'예시'}};r.splits=mkSplits(r,R,k===4||k===2);runs.push(r)});
  const C=['맑음','맑음','구름','흐림'];
  for(let n=12;n<=52;n++){const ds=d(n),dw=wdi(ds),both=dw===6&&R()<.75;
    for(const w of [0,1]){const p=w?(dw===2||dw===4?.5:.12):(dw%2?.55:.2);if(!(both||R()<p))continue;
      const km=+(w?3+R()*3.5:4+R()*6.5).toFixed(2),pc=(w?395:358)+R()*40-20+(n>30?8:0),sec=Math.round(km*pc);
      const time=both?'09:00':R()<.16?'05:40':R()<.45?'20:30':'19:10',tp=Math.round(-7+R()*13),c=tp<-1&&R()<.35?'눈':R()<.14?'비':C[R()*4|0];
      const r={id:'g'+n+w,who:w,date:ds,time,km,sec,hr:Math.round(140+R()*20),kcal:Math.round(km*(w?62:73)),route:loop(n*2+w,36+(km*5|0),w?-0.002:0,w?0.001:0),likes:R()<.6?[1-w]:[],cm:R()<.45?[{w:1-w,t:['오늘도 수고했어!','멋지다','페이스 좋다!','추운데 대단해'][R()*4|0]}]:[],src:'sync',wx:{c,t:tp},shoe:w?'s3':R()<.7?'s1':'s2'};
      r.splits=mkSplits(r,R,R()<.3);if(R()<.12&&r.splits.length)r.splits[0]-=40;runs.push(r)}}
  const cw=wkStart(TODAY),wcfg={},nicks={};
  wcfg[cw]={team:[{t:'sumKm',n:25},{t:'together',n:1},{t:'commute',n:2}],per:[[{t:'farther',n:3,why:'코치: 주말 8km 롱런 추천'},{t:'faster',n:5}],[{t:'cnt',n:2},{t:'long',n:6,why:'코치: 5.5km 도전 추천'}]]};
  const TV=[['sumKm',30],['kcal',2500],['together',2]],PV=[[{t:'dist',n:12},{t:'cnt',n:3}],[{t:'cnt',n:2},{t:'dist',n:8}]];
  for(let k=1;k<=7;k++){const ws=addD(cw,-7*k);wcfg[ws]={team:[{t:TV[k%3][0],n:TV[k%3][1]},{t:'sumCnt',n:4},{t:'commute',n:1}],per:PV.map(a=>a.map(m=>({...m})))}}
  const nk={0:[{nick:'비 오는 날의 킵초게',line:'비가 와도 4km를 6\'15"로 꾸준하게 지켰어요.',at:sd(addD(TODAY,-2))+' · 예시'},{nick:'얼어 죽어도 7km 러너',line:'영하에만 세 번, 평균 7km를 달렸어요.',at:sd(addD(TODAY,-9))+' · 예시'}],1:[{nick:'눈길 위의 사뿐이',line:'눈 오는 날에도 페이스를 10초나 줄였어요.',at:sd(addD(TODAY,-2))+' · 예시'},{nick:'새벽 공기 수집가',line:'해 뜨기 전에 두 번이나 나갔어요.',at:sd(addD(TODAY,-9))+' · 예시'}]};
  const report={0:{sum:'최근 4주 11회 74km, 평균 6\'02"로 안정적이에요.',good:'주 3회 리듬을 지키면서 롱런도 10km까지 늘렸어요.',fix:'쉬운 날도 6분 초반으로 달려 회복이 부족할 수 있어요.',plan:['5km 이지런 6\'40" 이하','12km 롱런 대화 페이스','1km 빠르게 ×4 + 2분 조깅'],src:'예시',at:sd(addD(TODAY,-1))},1:{sum:'최근 4주 8회 39km, 페이스가 점점 좋아지고 있어요.',good:'눈길과 영하에도 주 2회를 꾸준히 지켰어요.',fix:'5km 이상 러닝이 적어 지구력을 조금 더 키우면 좋아요.',plan:['4km 편한 조깅','6km 천천히 롱런','400m 빠르게 ×5'],src:'예시',at:sd(addD(TODAY,-1))}};
  const [py,pm]=monthOf(-1),pk=`${py}-${pad(pm)}`,ck=TODAY.slice(0,7);
  return {me:0,names:['문학','승현'],tab:'home',modal:null,mon:0,pend:null,fmt:'feed',ow:null,chSeg:'w',tWho:0,mEdit:false,
    mgoal:{[ck]:{km:150,half:'카페 디저트 쿠폰',full:'주말 소고기 외식'},[pk]:{km:120,half:'영화 데이트',full:'호텔 뷔페'}},
    mcfg:{[pk]:{team:[{t:'together',n:4},{t:'kcal',n:7000},{t:'sumCnt',n:18}]}},
    wcfg,nk,report,equip:['night','cold'],owTag:['nick','title'],cWho:0,
    shoes:[{id:'s1',who:0,name:'나이키 페가수스 41',goal:700,base:210,def:true,ret:false},{id:'s2',who:0,name:'아식스 노바블라스트 5',goal:600,base:0,def:false,ret:false},{id:'s3',who:1,name:'호카 클리프톤 10',goal:650,base:40,def:true,ret:false},{id:'s4',who:0,name:'아디다스 보스턴 12',goal:600,base:640,def:false,ret:true}],
    runs,
    plans:[
      {id:'p0',date:d(3),time:'20:00',km:5,kind:'같이',who:1,memo:'지나간 계획',re:{0:'up',1:'up'},cm:[]},
      {id:'p1',date:addD(TODAY,1),time:'20:00',km:5,kind:'같이',who:0,memo:'곡교천 한 바퀴',re:{0:'up',1:'up'},cm:[{w:1,t:'좋아! 따뜻하게 입고 가자'}]},
      {id:'p2',date:addD(TODAY,3),time:'07:00',km:3,kind:'각자',who:1,memo:'출근 전 가볍게',re:{0:'down',1:'up'},cm:[{w:0,t:'아침은 너무 추워 ㅠ 저녁 어때?'}]},
      {id:'p3',date:addD(TODAY,5),time:'09:00',km:10,kind:'같이',who:0,memo:'주말 장거리',re:{0:'up',1:null},cm:[]}]};
}
const DK=['names','runs','plans','shoes','wcfg','mcfg','mgoal','nk','report','equip','owTag','maxhr'];
const dataOf=()=>Object.fromEntries(DK.map(k=>[k,S[k]]));
function blank(){return {names:(window.GURI_CONFIG&&GURI_CONFIG.names)||['문학','승현'],runs:[],plans:[],shoes:[],wcfg:{},mcfg:{},mgoal:{},nk:{0:[],1:[]},report:{},equip:[null,null],owTag:['title','title'],maxhr:{0:188,1:190}}}
function fixData(){const b=blank();DK.forEach(k=>{if(S[k]==null)S[k]=b[k]});if(!S.nk[0])S.nk[0]=[];if(!S.nk[1])S.nk[1]=[]}
function store(){try{localStorage.setItem(LS,JSON.stringify(dataOf()))}catch(e){}if(!DEMO&&window.Cloud)Cloud.push(dataOf())}
function load(){let o=null;try{o=JSON.parse(localStorage.getItem(LS))}catch(e){}return o&&o.runs?o:null}

/* 공통 */
const nm=i=>esc(S.names[i]);
const dot=i=>`<i class="pd p${i}"></i>`;
const monthOf=k=>{const d=new Date(TODAY.slice(0,7)+'-01T12:00');d.setMonth(d.getMonth()+k);return [d.getFullYear(),d.getMonth()+1]};
const byT=(a,b)=>(a.date+a.time).localeCompare(b.date+b.time);
const sum=a=>a.reduce((x,r)=>x+r.km,0);
const wkStart=s=>addD(s,-((wdi(s)+6)%7));
const wRuns=ws=>S.runs.filter(r=>r.date>=ws&&r.date<=addD(ws,6));
const shoeKm=s=>s.base+sum(S.runs.filter(r=>r.shoe===s.id));
const shoeOf=r=>S.shoes.find(s=>s.id===r.shoe);
const defShoe=w=>S.shoes.find(s=>s.who===w&&s.def&&!s.ret)||S.shoes.find(s=>s.who===w&&!s.ret);
const avgPace=a=>{const k=sum(a);return k?a.reduce((x,r)=>x+r.sec,0)/k:0};
const togetherDays=W=>[...new Set(W.map(r=>r.date))].filter(d=>[0,1].every(i=>W.some(r=>r.date===d&&r.who===i))).length;

/* 미션 */
const MDEF={
 sumKm:{t:n=>`합산 ${n}km`,s:()=>'이번 주 둘이 합친 거리',v:W=>sum(W),f:v=>v.toFixed(1),step:1,min:1,def:[20,25,30]},
 together:{t:n=>`같이 ${n}회`,s:()=>'같은 날 둘 다 뛰기',v:togetherDays,f:v=>v,step:1,min:1,def:[1,2]},
 kcal:{t:n=>`${n}kcal`,s:()=>'둘이 합친 소모 칼로리',v:W=>W.reduce((a,r)=>a+(r.kcal||0),0),f:v=>Math.round(v),step:100,min:100,def:[1500,2000]},
 commute:{t:n=>`퇴근런 ${n}회`,s:()=>'평일 저녁 6시 이후',v:W=>W.filter(r=>wdi(r.date)%6&&r.time>='18:00').length,f:v=>v,step:1,min:1,def:[2,3]},
 sumCnt:{t:n=>`둘이 ${n}회`,s:()=>'합친 러닝 횟수',v:W=>W.length,f:v=>v,step:1,min:1,def:[4,5,6]},
 long:{t:n=>`${n}km 롱런`,s:()=>'누구든 한 번에',v:W=>W.reduce((a,r)=>Math.max(a,r.km),0),f:v=>v.toFixed(1),step:1,min:1,def:[8,10]},
 morning:{t:n=>`아침런 ${n}회`,s:()=>'오전 9시 전에',v:W=>W.filter(r=>r.time<'09:00').length,f:v=>v,step:1,min:1,def:[1,2]}};
const PDEF={
 farther:{t:n=>`지난주보다 +${n}km`,s:c=>`지난주 ${c.lk.toFixed(1)}km → 목표 ${(c.lk+c.n).toFixed(1)}km`,v:c=>c.tk-c.lk,f:v=>(v>0?'+':'')+v.toFixed(1),step:1,min:1,def:[2,3]},
 faster:{t:n=>`페이스 ${n}초 단축`,s:c=>c.bp?`최근 4주 평균 ${pS(c.bp)} → 목표 ${pS(c.bp-c.n)}`:'비교할 기록이 쌓이면 판정해요',v:c=>c.bp&&c.tp?Math.round(c.bp-c.tp):0,f:v=>v+'초',step:5,min:5,def:[5,10]},
 cnt:{t:n=>`주 ${n}회 뛰기`,s:()=>'이번 주 러닝 횟수',v:c=>c.W.length,f:v=>v,step:1,min:1,def:[2,3]},
 dist:{t:n=>`주간 ${n}km`,s:()=>'이번 주 내 거리',v:c=>c.tk,f:v=>v.toFixed(1),step:1,min:1,def:[8,10,12]},
 long:{t:n=>`한 번에 ${n}km`,s:()=>'가장 긴 러닝',v:c=>c.W.reduce((a,r)=>Math.max(a,r.km),0),f:v=>v.toFixed(1),step:1,min:1,def:[6,8,10]}};
const TEAM0=[{t:'sumKm',n:25},{t:'together',n:1},{t:'commute',n:2}],PER0=[{t:'farther',n:2},{t:'faster',n:5}];
function cfg(ws){
  if(!S.wcfg[ws]){const prev=Object.keys(S.wcfg).filter(k=>k<ws).sort().at(-1);const p=prev?S.wcfg[prev]:null;
    S.wcfg[ws]=JSON.parse(JSON.stringify(p&&ws>=wkStart(TODAY)?p:{team:TEAM0,per:[PER0,PER0]}));}
  return S.wcfg[ws];
}
function pctx(ws,who,n){const W=wRuns(ws).filter(r=>r.who===who),L=wRuns(addD(ws,-7)).filter(r=>r.who===who),B=S.runs.filter(r=>r.who===who&&r.date<ws&&r.date>=addD(ws,-28));return {W,n,tk:sum(W),lk:sum(L),tp:avgPace(W),bp:avgPace(B)}}
function evalWeek(ws){
  const c=cfg(ws),W=wRuns(ws);
  const team=c.team.map(m=>{const d=MDEF[m.t]||MDEF.sumKm,v=d.v(W);return {...m,d,v,ok:v>=m.n}});
  const per=[0,1].map(i=>c.per[i].map(m=>{const d=PDEF[m.t]||PDEF.cnt,x=pctx(ws,i,m.n),v=d.v(x);return {...m,d,x,v,ok:v>=m.n}}));
  return {team,per,W};
}

/* 칭호 (기록이 좋아질수록 단계 업그레이드) */
const TDEF=[
 {id:'dawn',d:'오전 6시 이전 러닝',u:'회',v:R=>R.filter(r=>r.time<'06:00').length,tiers:[[3,'새벽을 가르는 자'],[10,'새벽의 지배자'],[25,'여명의 전설']]},
 {id:'night',d:'평일 오후 8시 이후 러닝',u:'회',v:R=>R.filter(r=>wdi(r.date)%6&&r.time>='20:00').length,tiers:[[5,'퇴근길 야행성'],[15,'도시의 야행 러너'],[40,'밤거리의 제왕']]},
 {id:'weekend',d:'주말에 달린 누적 거리',u:'km',v:R=>sum(R.filter(r=>!(wdi(r.date)%6))),f:v=>v.toFixed(0),tiers:[[30,'주말 전사'],[100,'주말 장군'],[250,'주말 대원수']]},
 {id:'cold',d:'영하 날씨에 러닝 완주',u:'회',v:R=>R.filter(r=>r.wx&&r.wx.t<0).length,tiers:[[1,'혹한기 생존자'],[5,'설국열차 기관사'],[15,'시베리아 러너']]},
 {id:'rain',d:'비 오는 날 러닝 완주',u:'회',v:R=>R.filter(r=>r.wx&&r.wx.c==='비').length,tiers:[[1,'우중충한 낭만가'],[5,'빗속의 질주자'],[12,'폭우의 전설']]},
 {id:'rocket',d:'첫 1km가 평균 페이스보다 30초 이상 빠름',u:'회',v:R=>R.filter(r=>r.splits?.length>1&&r.splits[0]<=r.sec/r.km-30).length,tiers:[[1,'초반 폭주기관차'],[5,'스타트 대시왕'],[15,'로켓 스타터']]},
 {id:'neg',d:'후반이 전반보다 빠른 네거티브 스플릿',u:'회',v:R=>R.filter(r=>{const s=r.splits||[];if(s.length<2)return false;const h=s.length/2|0;return s.slice(-h).reduce((x,y)=>x+y,0)<s.slice(0,h).reduce((x,y)=>x+y,0)}).length,tiers:[[3,'강철 심장'],[10,'후반 스퍼터'],[25,'네거티브 마스터']]},
 {id:'turtle',d:'7분대 이상 페이스로 5km 이상 완주',u:'회',v:R=>R.filter(r=>r.km>=5&&r.sec/r.km>=420).length,tiers:[[1,'거북이의 품격'],[5,'느림의 미학'],[15,'불굴의 거북선']]},
 {id:'speed',d:'5km 이상 러닝의 최고 평균 페이스',lo:1,v:R=>{const a=R.filter(r=>r.km>=5).map(r=>r.sec/r.km);return a.length?Math.min(...a):0},f:v=>v?pS(v):'–',ft:pS,tiers:[[390,'바람의 러너'],[345,'번개 러너'],[300,'치타 러너']]},
 {id:'longest',d:'한 번에 달린 최장 거리',u:'km',v:R=>R.reduce((a,r)=>Math.max(a,r.km),0),f:v=>v.toFixed(1),tiers:[[10,'10K 러너'],[21.1,'하프 정복자'],[42.2,'풀코스 영웅']]},
 {id:'total',d:'누적 거리',u:'km',v:R=>sum(R),f:v=>v.toFixed(0),tiers:[[100,'꾸준한 발걸음'],[500,'500K 마일러'],[1000,'천리마']]},
 {id:'pacer',d:'둘이 같은 날 동반 러닝',u:'회',v:()=>togetherDays(S.runs),tiers:[[5,'페이스메이커'],[15,'환상의 듀오'],[40,'평생 러닝메이트']]},
 {id:'cheer',d:'상대 기록에 응원 댓글',u:'회',v:(R,w)=>S.runs.filter(r=>r.who!==w).reduce((a,r)=>a+r.cm.filter(c=>c.w===w).length,0),tiers:[[10,'내조·외조의 왕'],[30,'응원단장'],[80,'사랑의 메신저']]}];
function tLv(t,w){const v=t.v(S.runs.filter(r=>r.who===w),w);let lv=0;t.tiers.forEach(([th],i)=>{if(t.lo?(v>0&&v<=th):v>=th)lv=i+1});return {v,lv,next:t.tiers[lv]}}
const ROMAN=['','I','II','III'];
const tName=w=>{const t=TDEF.find(x=>x.id===S.equip[w]);if(!t)return '';const {lv}=tLv(t,w);return lv?t.tiers[lv-1][1]:''};
const tb=w=>{const n=tName(w);return n?`<span class="tb">${esc(n)}</span>`:''};
const nkNow=w=>(S.nk&&S.nk[w]&&S.nk[w][0])||null;
const tagOf=w=>{const k=(S.owTag||[])[w]||'title';return k==='title'?tName(w):k==='nick'?(nkNow(w)?.nick||''):''};

function proj(rt,w,h,m){
  const c=Math.cos(rt[0][0]*Math.PI/180),xs=rt.map(p=>p[1]*c),ys=rt.map(p=>-p[0]);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const s=Math.min((w-2*m)/(x1-x0||1),(h-2*m)/(y1-y0||1)),ox=(w-(x1-x0)*s)/2,oy=(h-(y1-y0)*s)/2;
  return rt.map((_,i)=>[ox+(xs[i]-x0)*s,oy+(ys[i]-y0)*s]);
}
function routeSvg(rt,w,h,color,sw){
  if(!rt||rt.length<2)return `<svg viewBox="0 0 ${w} ${h}"><text x="${w/2}" y="${h/2+4}" text-anchor="middle" font-size="${w/10}" fill="#fff" opacity=".35">경로 없음</text></svg>`;
  const pt=proj(rt,w,h,w*.14),a=pt[0],b=pt.at(-1);
  return `<svg viewBox="0 0 ${w} ${h}"><polyline points="${pt.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="${sw*1.3}" fill="#fff"/><circle cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" r="${sw*1.3}" fill="${color}" stroke="#111" stroke-width="${sw*.5}"/></svg>`;
}
const IC={
 home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
 cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
 ch:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/></svg>',
 ow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
 shoe:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 16V9l4 1 3-4 3 4c2 1 5 2 8 3v3z"/><path d="M3 19h18"/></svg>'};

/* 홈 */
function mgoal(ym){if(!S.mgoal[ym]){const p=Object.keys(S.mgoal).filter(k=>k<ym).sort().at(-1);S.mgoal[ym]={...(p?S.mgoal[p]:{km:100,half:'카페 디저트',full:'외식'})}}return S.mgoal[ym]}
function goalCard(){
  const ym=TODAY.slice(0,7),G=mgoal(ym),R=S.runs.filter(r=>r.date.startsWith(ym)),km=[0,1].map(i=>sum(R.filter(r=>r.who===i))),tot=km[0]+km[1],g=G.km,pct=Math.min(tot/g,1);
  const a=Math.min(km[0]/g,1)*100,b=Math.max(0,Math.min(km[1]/g*100,100-a));
  return `<section class="card"><div class="ttl"><h2>${+ym.slice(5)}월 목표</h2><button class="link" data-a="goal">수정</button></div>
<div class="gk"><span class="v num">${tot.toFixed(1)}</span><span class="u">/ ${g} km</span><span class="pc num">${Math.round(pct*100)}%</span></div>
<div class="bar" role="img" aria-label="목표 ${g}km 중 ${tot.toFixed(1)}km"><div class="fill"><i class="p0" style="width:${a}%"></i><i class="p1" style="width:${b}%"></i></div><span class="tk" style="left:50%"><em>50%</em></span><span class="fl"></span>
<div class="runner" style="left:${Math.max(pct*100,6)}%"><svg><use href="#rc0"/></svg><svg><use href="#rc1"/></svg></div></div>
<div class="who"><span>${dot(0)}${nm(0)} <b class="num">${km[0].toFixed(1)}</b></span><span>${dot(1)}${nm(1)} <b class="num">${km[1].toFixed(1)}</b></span><span class="lbl" style="margin-left:auto">남은 ${Math.max(g-tot,0).toFixed(1)}km</span></div>
<div class="rwd"><div class="${pct>=.5?'ok':''}">50% ${pct>=.5?'달성 ✓':'보상'}<b>${esc(G.half)}</b></div><div class="${pct>=1?'ok':''}">100% ${pct>=1?'달성 ✓':'보상'}<b>${esc(G.full)}</b></div></div></section>`;
}
function stamps(team,edit,g='t'){
  return `<div class="ms">${team.map((m,i)=>`<div class="mi${m.ok?' done':''}"><div class="stamp">${m.ok?`<svg viewBox="-52 -62 104 108"><use href="#rc${i%2}"/></svg>`:`<span class="pg num">${m.d.f(m.v)}/${m.n}</span>`}</div><b>${esc(m.d.t(m.n))}</b><span>${esc(m.d.s())}</span>${edit?`<div class="med"><div class="stp"><button data-a="mstep" data-g="${g}" data-i="${i}" data-v="-1" aria-label="줄이기">−</button><span class="num">${m.n}</span><button data-a="mstep" data-g="${g}" data-i="${i}" data-v="1" aria-label="늘리기">+</button></div><button class="mre" data-a="mshuf" data-g="${g}" data-i="${i}">↻ 자동 변경</button></div>`:''}</div>`).join('')}</div>`;
}
function perRows(list,who,edit){
  return `<div class="pm">${list.map((m,i)=>{const pr=Math.max(0,Math.min(m.v/m.n,1));return `<div class="pr${m.ok?' done':''}"><div class="h"><span class="ck">✓</span>${esc(m.d.t(m.n))}<span class="v num">${m.d.f(m.v)} / ${m.n}${m.t==='faster'?'초':''}</span></div><div class="pb"><i style="width:${pr*100}%"></i></div><div class="sub">${esc(m.d.s(m.x))}</div>${m.why?`<div class="why">${esc(m.why)}</div>`:''}${edit?`<div class="med"><div class="stp"><button data-a="mstep" data-g="${who}" data-i="${i}" data-v="-1" aria-label="줄이기">−</button><span class="num">${m.n}</span><button data-a="mstep" data-g="${who}" data-i="${i}" data-v="1" aria-label="늘리기">+</button></div><button class="mre" data-a="mshuf" data-g="${who}" data-i="${i}">↻ 자동 변경</button></div>`:''}</div>`}).join('')}</div>`;
}
function home(){
  const ws=wkStart(TODAY),E=evalWeek(ws),me=S.me,done=E.team.filter(m=>m.ok).length+E.per[me].filter(m=>m.ok).length;
  const X=WX;return `<section class="card wx">${X?WXI[X.c]||WXI['맑음']:WXI['구름']}<div class="tp num">${X?X.t+'°':'–'}</div><div style="flex:1"><div class="c">${X?esc(X.c):'날씨 불러오는 중'} · ${esc(HOME.name)}</div><div class="s">${X?`체감 ${X.f}° · 최고 ${X.hi}° / 최저 ${X.lo}°`:'&nbsp;'}</div></div></section>
${hcBanner()}${goalCard()}
<section class="card"><div class="ttl"><h2>이번 주 미션</h2><span class="lbl">${done}/5 달성</span><button class="link" data-a="gomis">관리</button></div>
<div class="grp">합동 미션</div>${stamps(E.team,false,'t')}
<div class="grp">${dot(me)}${nm(me)}의 개인 미션</div>${perRows(E.per[me],me,false)}</section>`;
}

/* 도전 탭 */
function chTab(){
  const segs=[['w','주간 미션'],['m','월간 미션'],['t','칭호'],['c','AI 코치']];
  return `<div class="seg">${segs.map(([k,t])=>`<button data-a="chs" data-v="${k}" class="${S.chSeg===k?'on':''}">${t}</button>`).join('')}</div>`+(S.chSeg==='m'?chMonth():S.chSeg==='t'?chTitle():S.chSeg==='c'?chCoach():chWeek());
}
const whoSeg=(key)=>`<div class="sg2" style="margin-bottom:12px">${[0,1].map(i=>`<button data-a="${key}" data-v="${i}" class="${S[key]===i?'on':''}">${dot(i)}${nm(i)}</button>`).join('')}</div>`;
function chWeek(){
  const ws=wkStart(TODAY),E=evalWeek(ws),ed=S.mEdit;
  const past=[...Array(8)].map((_,k)=>addD(ws,-7*(k+1))).filter(w=>S.wcfg[w]||wRuns(w).length);
  return `<section class="card"><div class="ttl"><h2>이번 주 · ${sd(ws)}~${sd(addD(ws,6))}</h2><button class="link" data-a="medit">${ed?'완료':'미션 바꾸기'}</button></div>
<div class="grp">합동 미션 · 둘이 함께 채워요</div>${stamps(E.team,ed,'t')}
${[0,1].map(i=>`<div class="grp">${dot(i)}${nm(i)}의 개인 미션${i===S.me?`<button class="aib" data-a="airec" data-i="${i}">${S.recing===i?'추천 받는 중…':'AI 코치 추천'}</button>`:''}</div>${perRows(E.per[i],i,ed&&i===S.me)}`).join('')}
${ed?'<p class="note" style="margin:10px 0 0">숫자는 −/+로 고치고, ↻를 누르면 다른 미션으로 바뀌어요. 거리 미션은 1km 단위예요.</p>':''}</section>
<section class="card"><div class="ttl"><h2>지난 주간 미션</h2></div>${past.map(w=>{const e=evalWeek(w),t=e.team.filter(m=>m.ok).length,p=e.per.map(a=>a.filter(m=>m.ok).length);
  return `<details class="wk"><summary><span class="r">${sd(w)} ~ ${sd(addD(w,6))}</span><span class="sc"><i class="${t===3?'all':''}">합동 ${t}/3</i><i class="${p[0]===2?'all':''}">${nm(0)} ${p[0]}/2</i><i class="${p[1]===2?'all':''}">${nm(1)} ${p[1]}/2</i></span></summary>
<div class="chips">${e.team.map(m=>`<span class="chp${m.ok?' ok':''}">${m.ok?'✓':'✗'} ${esc(m.d.t(m.n))}</span>`).join('')}</div>
${[0,1].map(i=>`<div class="chips">${dot(i)}${e.per[i].map(m=>`<span class="chp${m.ok?' ok':''}">${m.ok?'✓':'✗'} ${esc(m.d.t(m.n))}</span>`).join('')}</div>`).join('')}
<div class="lbl" style="margin-top:6px">둘이 ${sum(e.W).toFixed(1)}km · ${e.W.length}회</div></details>`}).join('')||'<p class="empty">아직 지난 기록이 없어요.</p>'}</section>`;
}
const MTEAM0=[{t:'together',n:6},{t:'kcal',n:8000},{t:'sumCnt',n:20}];
function cfgM(ym){if(!S.mcfg[ym]){const p=Object.keys(S.mcfg).filter(k=>k<ym).sort().at(-1);S.mcfg[ym]=JSON.parse(JSON.stringify(p&&ym>=TODAY.slice(0,7)?S.mcfg[p]:{team:MTEAM0}))}return S.mcfg[ym]}
function evalMonth(ym){const W=S.runs.filter(r=>r.date.startsWith(ym));return cfgM(ym).team.map(m=>{const d=MDEF[m.t]||MDEF.sumCnt,v=d.v(W);return {...m,d,v,ok:v>=m.n}})}
function chMonth(){
  const ym=TODAY.slice(0,7),months=[...new Set([ym,...S.runs.map(r=>r.date.slice(0,7))])].sort().reverse(),M=evalMonth(ym),ed=S.mmEdit;
  return `<section class="card"><div class="ttl"><h2>${+ym.slice(5)}월 미션</h2><button class="link" data-a="mmedit">${ed?'완료':'미션 바꾸기'}</button></div>
<div class="grp">월간 목표</div>${(()=>{const G=mgoal(ym),t=sum(S.runs.filter(r=>r.date.startsWith(ym))),p=Math.min(t/G.km,1);return `<div class="pr${p>=1?' done':''}"><div class="h"><span class="ck">✓</span>둘이 ${G.km}km<span class="v num">${t.toFixed(1)} / ${G.km}</span></div><div class="pb"><i style="width:${p*100}%"></i></div><div class="sub">50% ${esc(G.half)} · 100% ${esc(G.full)}</div></div>`})()}
<div class="grp">월간 합동 미션</div>${stamps(M,ed,'mt')}
${ed?'<p class="note" style="margin:10px 0 0">−/+로 숫자를 고치고 ↻로 다른 미션으로 바꿔요. 월간 목표 거리는 홈에서 고쳐요.</p>':''}</section>
<section class="card"><div class="ttl"><h2>월간 기록</h2></div>${months.map(m=>{const G=mgoal(m),R=S.runs.filter(r=>r.date.startsWith(m)),k=[0,1].map(i=>sum(R.filter(r=>r.who===i))),t=k[0]+k[1],p=t/G.km,E=evalMonth(m);
  return `<div class="mo"><div style="flex:1"><div class="lbl">${m.slice(0,4)}년 ${+m.slice(5)}월${m===ym?' · 진행 중':''}</div><div><span class="k num">${t.toFixed(1)}</span><span class="lbl"> / ${G.km}km</span></div><div class="lbl">${dot(0)}${k[0].toFixed(1)} · ${dot(1)}${k[1].toFixed(1)} · ${R.length}회</div><div class="chips" style="margin-top:6px">${E.map(x=>`<span class="chp${x.ok?' ok':''}">${x.ok?'✓':'✗'} ${esc(x.d.t(x.n))}</span>`).join('')}</div></div>
<div style="text-align:right;display:grid;gap:4px;justify-items:end;align-self:flex-start"><span class="bd${p>=1?' ok':''}">${p>=1?'완주':p>=.5?'50% 달성':m===ym?Math.round(p*100)+'%':'미달성'}</span><span class="lbl">${p>=1?esc(G.full):p>=.5?esc(G.half):''}</span></div></div>`}).join('')}</section>`;
}
function chTitle(){
  const w=S.tWho;
  const list=TDEF.map(t=>{const {v,lv,next}=tLv(t,w),eq=S.equip[w]===t.id,name=lv?t.tiers[lv-1][1]:t.tiers[0][1],fv=t.f?t.f(v):v;
    const prog=next?(t.lo?(v?Math.max(0,Math.min(1,(t.tiers[Math.max(lv-1,0)][0]*1.15-v)/(t.tiers[Math.max(lv-1,0)][0]*1.15-next[0]))):0):Math.min(v/next[0],1)):1;
    return `<div class="tc${lv?' un':''}${eq?' eq':''}"><div class="pips">${[1,2,3].map(i=>`<i class="${i<=lv?'on':''}"></i>`).join('')}<span>${lv?ROMAN[lv]+'단계':'잠김'}</span></div><span class="n">${esc(name)}</span><span class="d">${esc(t.d)}</span>
<div class="pb"><i style="width:${prog*100}%"></i></div><span class="st">${next?`다음 ${esc(next[1])} · ${t.lo?`${fv} → ${t.ft(next[0])}`:`${fv} / ${t.f?t.f(next[0]):next[0]}${t.u||''}`}`:'최고 단계 달성!'}</span>${lv&&w===S.me?`<button class="eqb" data-a="equip" data-id="${t.id}">${eq?'장착 중':'장착하기'}</button>`:''}</div>`}).join('');
  const got=TDEF.filter(t=>tLv(t,w).lv).length,stars=TDEF.reduce((a,t)=>a+tLv(t,w).lv,0);
  return `<section class="card">${whoSeg('tWho')}
<div class="ttl"><h2>칭호 도감</h2><span class="lbl">${got}/${TDEF.length} 획득 · 단계 ${stars}/${TDEF.length*3}</span></div>
<div class="lbl" style="margin:-4px 0 12px">장착한 칭호: ${tName(w)?`<span class="tb">${esc(tName(w))}</span>`:'없음'}</div>
<div class="tg">${list}</div></section>
<p class="note">칭호는 기록이 좋아질수록 I → II → III단계로 올라가며 이름이 바뀌어요. 장착한 칭호는 이름 옆에 붙고, 오운완 카드에도 넣을 수 있어요.</p>`;
}
function rangeStat(w,from,to){const R=S.runs.filter(r=>r.who===w&&r.date>=from&&r.date<=to);return {n:R.length,k:sum(R),p:avgPace(R),R}}
function chCoach(){
  const w=S.cWho,A=rangeStat(w,addD(TODAY,-27),TODAY),B=rangeStat(w,addD(TODAY,-55),addD(TODAY,-28)),rep=S.report[w],N=S.nk[w]||[],cur=N[0];
  const dk=A.k-B.k,dp=B.p&&A.p?Math.round(B.p-A.p):0;
  const recent=S.runs.filter(r=>r.who===w).sort(byT).slice(-5).reverse();
  return `${whoSeg('cWho')}
<section class="card"><div class="ttl"><h2><span class="aitag">AI</span> 별명</h2><button class="aib" data-a="ainick" data-i="${w}">${S.nicking===w?'만드는 중…':'새 별명 받기'}</button></div>
${cur?`<div class="nk-now"><b>${esc(cur.nick)}</b><span>${esc(cur.line)}</span><em>${esc(cur.at)}</em></div>`:'<p class="empty">최근 러닝 기록을 보고 별명을 지어 드려요.</p>'}
${N.length>1?`<div class="grp">지난 별명</div><div class="nk-h">${N.slice(1,8).map(x=>`<div><b>${esc(x.nick)}</b><span>${esc(x.at)}</span></div>`).join('')}</div>`:''}
<p class="note" style="margin:10px 0 0">최근 러닝 10개를 보고 지어요. 오운완 카드에 별명을 넣을 수 있어요. 실제 앱에서는 새 기록이 쌓이면 자동으로 바뀌어요.</p></section>
<section class="card"><div class="ttl"><h2>최근 4주 요약</h2></div>
<div class="cs"><div><span class="lbl">러닝</span><b class="num">${A.n}회</b></div><div><span class="lbl">거리</span><b class="num">${A.k.toFixed(1)}</b><small class="${dk>=0?'up':'dn'}">${dk>=0?'▲':'▼'} ${Math.abs(dk).toFixed(1)}km</small></div><div><span class="lbl">평균 페이스</span><b class="num">${A.p?pS(A.p):'–'}</b><small class="${dp>=0?'up':'dn'}">${dp?`${dp>0?'▲':'▼'} ${Math.abs(dp)}초`:'–'}</small></div></div>
<p class="note" style="margin:8px 0 0">▲▼는 그 전 4주와 비교한 값이에요.</p></section>
<section class="card"><div class="ttl"><h2><span class="aitag">AI</span> 코칭 리포트</h2><button class="aib" data-a="aireport" data-i="${w}">${S.reporting===w?'분석 중…':rep?'다시 받기':'코칭 받기'}</button></div>
${rep?`<p class="rp-sum">${esc(rep.sum)}</p><div class="rp"><div><b>잘하고 있는 점</b>${esc(rep.good)}</div><div><b>보완할 점</b>${esc(rep.fix)}</div></div><div class="grp">다음 주 추천 훈련</div><ol class="plan">${(rep.plan||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ol><div class="lbl" style="margin-top:8px">${esc(rep.src||'')} · ${esc(rep.at||'')}</div>`:'<p class="empty">최근 기록을 보고 맞춤 코칭을 받아 보세요.</p>'}</section>

<section class="card"><div class="ttl"><h2>기록별 코치 한마디</h2></div>${recent.map(r=>`<button class="cl" data-a="runv" data-id="${r.id}"><span class="lbl">${sd(r.date)} · ${r.km.toFixed(1)}km · ${paceS(r.sec,r.km)}</span><span>${r.coach?esc(r.coach.fb):'코멘트 없음'}</span>${r.coach?.next?`<em>다음엔 ${esc(r.coach.next)}</em>`:''}</button>`).join('')||'<p class="empty">기록이 없어요.</p>'}</section>`;
}

/* 캘린더 */
function status(p){const v=[p.re[0],p.re[1]];return v.includes('down')?['no','조정 필요']:v[0]==='up'&&v[1]==='up'?['ok','확정']:['','대기']}
/* 답장·응답이 필요한 것: 상대가 제안한 계획에 내 좋아요/싫어요가 없음, 또는 마지막 댓글이 상대 것 */
const lastOther=x=>x.cm&&x.cm.length&&x.cm.at(-1).w!==S.me&&((x.seen&&x.seen[S.me])||0)<x.cm.length;
const needP=p=>p.date>=TODAY&&((p.who!==S.me&&!p.re[S.me])||lastOther(p)),needR=r=>(new Date(TODAY)-new Date(r.date))/864e5<=7&&!!lastOther(r);
/* 열어 본 계획·기록의 댓글은 읽음 처리 (사람별로 본 댓글 수 저장) */
let NEWC=new Set(),newcKey='';
function markSeen(){const m=S.modal,mk=m?JSON.stringify(m):'';if(mk!==newcKey){NEWC=new Set();newcKey=mk}if(!m)return;const xs=m.k==='day'?[...S.plans.filter(p=>p.date===m.d),...S.runs.filter(r=>r.date===m.d)]:m.k==='runv'?S.runs.filter(r=>r.id===m.id):[];let ch=false;
  xs.forEach(x=>{const n=(x.cm||[]).length;if(n&&((x.seen&&x.seen[S.me])||0)<n){if(x.cm.at(-1).w!==S.me)NEWC.add(x.id);x.seen={...(x.seen||{}),[S.me]:n};ch=true}});if(ch)store()}
function pending(){return [...S.plans.filter(needP),...S.runs.filter(needR)]}
function calTab(){
  if(!FC)loadFC();
  const PD=new Set(pending().map(x=>x.date));
  const [y,m]=monthOf(S.mon),days=new Date(y,m,0).getDate(),first=new Date(y,m-1,1).getDay();
  const R=S.runs.filter(r=>r.date.startsWith(`${y}-${pad(m)}`)),km=[0,1].map(i=>sum(R.filter(r=>r.who===i)));
  let cells='<span class="cd out"></span>'.repeat(first);
  for(let d=1;d<=days;d++){
    const ds=`${y}-${pad(m)}-${pad(d)}`,rs=S.runs.filter(r=>r.date===ds).sort(byT),ps=S.plans.filter(p=>p.date===ds).sort(byT),w=rs.find(r=>r.wx)?.wx||(ds>=TODAY?fcAt2(ds,ps[0]?ps[0].time:'12:00'):null);
    cells+=`<button class="cd${PD.has(ds)?' nt':''}${ds===TODAY?' today':''}${ds<TODAY?' past':''}" data-a="day" data-d="${ds}" aria-label="${m}월 ${d}일${rs.length?`, 합계 ${sum(rs).toFixed(1)}km`:''}${w?', '+wxTxt(w):''}${ps.length?`, 계획 ${ps.length}개`:''}"><span class="n"><span class="num">${d}</span>${w?WXI[w.c]||'':''}</span>${rs.length?[0,1].map(i=>{const k=sum(rs.filter(r=>r.who===i));return k?`<span class="ch r${i} num">${k.toFixed(1)}</span>`:'<span class="ch e">&nbsp;</span>'}).join(''):''}${ps.map(p=>`<span class="ch cp ${status(p)[0]} num">${esc(p.time)}</span>`).join('')}</button>`;
  }
  return `<section class="card"><div class="mh"><button class="ar" data-a="mon" data-v="-1" aria-label="지난달">‹</button><h2>${y}년 ${m}월</h2><button class="ar" data-a="mon" data-v="1" aria-label="다음달">›</button></div>
<div class="cal">${WD.map(x=>`<span class="wh">${x}</span>`).join('')}${cells}</div>
<div class="lg"><span><span class="ch r0 num">5.0</span>윗줄 ${nm(0)}</span><span><span class="ch r1 num">5.0</span>아랫줄 ${nm(1)}</span><span><span class="ch cp ok num">20:00</span>계획</span></div></section>
<section class="mt"><div>${dot(0)}${nm(0)}<b class="num">${km[0].toFixed(1)}</b>${R.filter(r=>r.who===0).length}회</div><div>${dot(1)}${nm(1)}<b class="num">${km[1].toFixed(1)}</b>${R.filter(r=>r.who===1).length}회</div><div class="all">둘 합계<b class="num">${(km[0]+km[1]).toFixed(1)}</b>km</div></section>
<p class="note">날짜를 눌러 계획을 등록하고 좋아요·싫어요·댓글을 남겨요. 지난 계획은 자동으로 사라지고, 워치 기록은 그날 날씨와 함께 자동으로 들어와요.</p>`;
}

/* 러닝화 */
function shoeTab(){
  const card=s=>{const k=shoeKm(s),p=k/s.goal,n=S.runs.filter(r=>r.shoe===s.id).length,last=S.runs.filter(r=>r.shoe===s.id).sort(byT).at(-1);
    const [tc,tt]=s.ret?['','은퇴']:p>=1?['bad','교체 권장']:p>=.8?['warn','교체 준비']:['ok','좋음'];
    return `<div class="sh2"><div class="tp"><h3>${esc(s.name)}</h3>${s.def&&!s.ret?'<span class="tag def">기본</span>':''}<span class="tag ${tc}">${tt}</span></div>
<div class="lane" role="img" aria-label="${Math.round(p*100)}%"><i style="width:${Math.min(p,1)*100}%;${p>=1?'background:#ff4d4d':''}"></i></div>
<div style="display:flex;align-items:baseline;gap:8px"><span class="km num">${k.toFixed(1)}<small> / ${s.goal} km</small></span><span class="lbl" style="margin-left:auto">${n}회${last?` · 최근 ${sd(last.date)}`:''}</span></div>
${s.who===S.me?`<div class="sacts">${!s.ret&&!s.def?`<button data-a="sdef" data-id="${s.id}">기본으로</button>`:''}<button data-a="sret" data-id="${s.id}">${s.ret?'다시 신기':'은퇴시키기'}</button><button data-a="sedit" data-id="${s.id}">수정·삭제</button></div>`:''}</div>`};
  return [0,1].map(i=>{const mine=S.shoes.filter(s=>s.who===i),act=mine.filter(s=>!s.ret),ret=mine.filter(s=>s.ret);
    return `<section class="card"><div class="ttl"><h2>${dot(i)}${nm(i)}의 러닝화</h2>${i===S.me?`<button class="link" data-a="addshoe">+ 추가</button>`:''}</div>${act.map(card).join('')||'<p class="empty">등록된 러닝화가 없어요.</p>'}${ret.length?`<details><summary class="lbl" style="cursor:pointer;padding:6px 0">은퇴한 러닝화 ${ret.length}켤레</summary>${ret.map(card).join('')}</details>`:''}</section>`}).join('')+
  `<p class="note">워치 기록이 들어오면 각자의 '기본' 러닝화에 거리가 자동으로 더해져요. 다른 신발을 신었으면 기록에서 바꿀 수 있어요. 보통 500~800km에서 교체를 권장해요.</p>`;
}

/* AI: 코치 · 미션 추천 · 별명 (실제 앱: Gemini / 시험판: Claude) */
const rline=x=>`${x.date}(${wd(x.date)}) ${x.time} ${x.km.toFixed(2)}km ${fmtT(x.sec)} 페이스 ${paceS(x.sec,x.km)}${x.hr?' 심박 '+x.hr:''}${x.cad?' 케이던스 '+x.cad:''}${x.wx?' '+x.wx.c+' '+x.wx.t+'°':''}`;
const rdetail=x=>{const a=[];if(x.splits&&x.splits.length)a.push('1km 구간 페이스: '+x.splits.map(t=>paceS(t,1)).join(', '));if(x.hrb){const z=zoneSec(x.hrb,maxHr(x.who)),t=z.reduce((p,q)=>p+q,0);if(t)a.push('심박 구간 비율(1~5): '+z.map(v=>Math.round(v/t*100)+'%').join(' / '))}if(x.elev)a.push('누적 상승 '+x.elev+'m');return a.join('\n')};
function prevRuns(r,n=5){return S.runs.filter(x=>x.who===r.who&&x.id!==r.id&&(x.date+x.time)<(r.date+r.time)).sort(byT).slice(-n)}
function coachPrompt(r){return `너는 친근한 한국어 러닝 코치야. '새 기록'을 같은 사람의 '최근 기록'과 비교해.
fb: 비교 피드백 한 문장(55자 이내, 숫자 근거 1개, 칭찬 위주, 구간 페이스나 심박 구간이 있으면 활용). next: 앞으로의 운동 방향 한 문장(40자 이내). 과장·의학 조언·이모지 금지.
JSON만: {"fb":"...","next":"..."}
새 기록: ${rline(r)}
${rdetail(r)}
최근 기록:
${prevRuns(r).map(rline).join('\n')||'(없음)'}`}
function ruleCoach(r){
  const prev=prevRuns(r);if(!prev.length)return {fb:`첫 기록 ${r.km.toFixed(1)}km, 좋은 출발이에요.`,next:'주 2~3회 같은 거리로 꾸준히 뛰어 보세요.',src:'기본'};
  const ap=avgPace(prev),ak=sum(prev)/prev.length,dp=Math.round(ap-r.sec/r.km),dk=r.km-ak;
  return {fb:dp>=5?`최근 평균보다 km당 ${dp}초 빨라졌어요.`:dp<=-5?`최근보다 km당 ${-dp}초 느렸지만 ${r.km.toFixed(1)}km 완주했어요.`:'최근 평균과 비슷한 페이스로 안정적으로 달렸어요.',next:dk>1.5?'긴 거리를 뛰었으니 다음은 짧은 회복런을 추천해요.':dp>=5?'같은 페이스로 거리를 1km 늘려 보세요.':'다음엔 마지막 1km만 조금 빠르게 달려 보세요.',src:'기본'};
}
async function askAI(prompt){if(DEMO||!window.Cloud)throw {code:'none'};const t=await Cloud.gemini(prompt);const m=t.match(/[\{\[][\s\S]*[\}\]]/);return JSON.parse(m?m[0]:t)}
async function askCoach(r){
  if(!r)return;S.coaching=r.id;render();
  try{const o=await askAI(coachPrompt(r));r.coach=o&&o.fb?{fb:String(o.fb).slice(0,90),next:String(o.next||'').slice(0,70),src:'AI'}:ruleCoach(r)}
  catch(e){r.coach=ruleCoach(r);console.warn('AI',e)}
  S.coaching=null;store();render();
}
function recRule(w){
  const last=S.runs.filter(r=>r.who===w&&r.coach).sort(byT).at(-1),nx=last?.coach?.next||'';
  if(/늘려|롱런|도전/.test(nx))return [{t:'farther',n:2,why:'코치: '+nx},{t:'long',n:Math.ceil(Math.max(...S.runs.filter(r=>r.who===w).map(r=>r.km))*.8),why:''}];
  if(/빠르게|템포/.test(nx))return [{t:'faster',n:10,why:'코치: '+nx},{t:'cnt',n:2}];
  if(/회복|쉬/.test(nx))return [{t:'cnt',n:2,why:'코치: '+nx},{t:'dist',n:Math.max(5,Math.round(pctx(wkStart(TODAY),w,0).lk))}];
  return [{t:'farther',n:2,why:nx?'코치: '+nx:''},{t:'faster',n:5}];
}
async function askRec(w){
  S.recing=w;render();const ws=wkStart(TODAY),c=cfg(ws);let list=null;
  const R4=S.runs.filter(r=>r.who===w&&r.date>=addD(ws,-28)).sort(byT),co=S.runs.filter(r=>r.who===w&&r.coach).sort(byT).slice(-3).map(r=>r.coach.next);
  try{const o=await askAI(`너는 러닝 코치야. 이 사람의 최근 4주 기록과 코치 조언을 보고 이번 주 개인 미션 2개를 정해.
미션 종류(t): farther=지난주보다 n km 더, faster=최근 4주 평균보다 페이스 n초 단축, cnt=주 n회, dist=주간 n km, long=한 번에 n km. n은 정수, km는 1 단위, 초는 5 단위. 무리하지 않게.
why: 이유 한 문장(30자 이내, '코치:'로 시작).
JSON만: {"missions":[{"t":"...","n":0,"why":"..."},{"t":"...","n":0,"why":"..."}]}
최근 4주:
${R4.map(rline).join('\n')||'(기록 없음)'}
코치 조언: ${co.join(' / ')||'(없음)'}`);
    list=(o?.missions||[]).filter(m=>PDEF[m.t]&&+m.n>0).slice(0,2).map(m=>({t:m.t,n:Math.max(PDEF[m.t].min,Math.round(+m.n)),why:String(m.why||'').slice(0,40)}));
    if(list.length<2||list[0].t===list[1].t)list=null}catch(e){console.warn('AI',e)}
  c.per[w]=list||recRule(w);S.recing=null;store();render();
}
function nickRule(R){
  const cold=R.filter(r=>r.wx&&r.wx.t<0).length,dawn=R.filter(r=>r.time<'07:00').length,night=R.filter(r=>r.time>='20:00').length,k=sum(R),avg=R.length?k/R.length:0;
  if(!R.length)return {nick:'잠시 숨 고르는 중',line:'최근 기록이 없어요. 가볍게 3km부터!'};
  if(cold>=3)return {nick:`얼어 죽어도 ${Math.round(avg)}km 러너`,line:`최근 ${R.length}번 중 ${cold}번이 영하였어요.`};
  if(dawn>=2)return {nick:'새벽 공기 수집가',line:`해 뜨기 전에 ${dawn}번 나갔어요.`};
  if(night>=3)return {nick:'퇴근길 질주 본능',line:`밤 8시 이후에만 ${night}번 달렸어요.`};
  return {nick:'성실한 아산의 킵초게',line:`최근 ${R.length}번, ${k.toFixed(1)}km를 차곡차곡 쌓았어요.`};
}
async function askNick(w){
  const R=S.runs.filter(r=>r.who===w).sort(byT).slice(-10);S.nicking=w;render();let out=null;
  try{const o=await askAI(`너는 센스 있는 한국어 러닝 앱 작가야. 이 사람의 최근 러닝 기록 ${R.length}개를 보고 재치 있는 별명(15자 이내)과 한줄 평(35자 이내, 숫자 근거 포함)을 지어 줘. 날씨·시간대·페이스 변화·거리 추세를 활용하고, 놀리지 말고 기분 좋게.
예: 영하에 4번 뛴 사람 → "얼어 죽어도 5km 러너"
JSON만: {"nick":"...","line":"..."}
최근 기록:
${R.map(rline).join('\n')||'(없음)'}`);
    if(o&&o.nick)out={nick:String(o.nick).slice(0,20),line:String(o.line||'').slice(0,50)}}catch(e){console.warn('AI',e)}
  const n={...(out||nickRule(R)),at:sd(TODAY)+(out?' · AI':' · 기본')};S.nk[w]=[n,...(S.nk[w]||[])].slice(0,10);S.nicking=null;cardKey='';store();render();
}
function reportRule(w){
  const A=rangeStat(w,addD(TODAY,-27),TODAY),B=rangeStat(w,addD(TODAY,-55),addD(TODAY,-28)),dp=B.p&&A.p?Math.round(B.p-A.p):0,lg=A.R.reduce((a,r)=>Math.max(a,r.km),0);
  return {sum:`최근 4주 ${A.n}회 ${A.k.toFixed(1)}km, 평균 ${A.p?pS(A.p):'–'}로 달렸어요.`,good:dp>0?`그 전 4주보다 페이스가 ${dp}초 빨라졌어요.`:`꾸준히 주 ${Math.max(1,Math.round(A.n/4))}회를 지키고 있어요.`,fix:lg<8?'긴 거리 러닝이 부족해요. 주 1회 롱런을 넣어 보세요.':'쉬운 러닝과 빠른 러닝의 차이를 더 두면 좋아요.',plan:[`${Math.max(3,Math.round(A.k/Math.max(A.n,1)))}km 편한 페이스 조깅`,`${Math.ceil(lg+1)}km 롱런 (대화 가능한 속도)`,'1km씩 3번 빠르게 + 사이 2분 걷기'],src:'기본',at:sd(TODAY)};
}
async function askReport(w){
  S.reporting=w;render();const R=S.runs.filter(r=>r.who===w&&r.date>=addD(TODAY,-55)).sort(byT);let out=null;
  try{const o=await askAI(`너는 친근한 한국어 러닝 코치야. 이 사람의 최근 8주 러닝 기록을 분석해 코칭해 줘. 무리하지 않는 방향, 의학적 조언 금지, 이모지 금지.
sum: 최근 흐름 요약 한 문장(50자 이내, 숫자 포함). good: 잘하고 있는 점 한 문장. fix: 보완할 점 한 문장. plan: 다음 주 추천 훈련 3개(각 25자 이내).
JSON만: {"sum":"...","good":"...","fix":"...","plan":["...","...","..."]}
기록:
${R.map(rline).join('\n')||'(없음)'}`);
    if(o&&o.sum)out={sum:String(o.sum).slice(0,80),good:String(o.good||'').slice(0,80),fix:String(o.fix||'').slice(0,80),plan:(o.plan||[]).slice(0,3).map(x=>String(x).slice(0,40)),src:'AI',at:sd(TODAY)}}catch(e){console.warn('AI',e)}
  S.report[w]=out||reportRule(w);S.reporting=null;store();render();
}

/* 팝업 */
function cms(o,k){return `${o.cm.length?`<div class="cms">${o.cm.map(c=>`<p>${dot(c.w)}<b>${nm(c.w)}</b>${esc(c.t)}</p>`).join('')}</div>`:''}<form class="cf" data-f="cm" data-k="${k}" data-id="${o.id}"><input name="t" maxlength="80" placeholder="응원 댓글 달기" aria-label="댓글"><button>등록</button></form>`}
function planCard(p){
  const [c,t]=status(p);
  return `<div class="pl"><div class="tp"><span class="tm num">${esc(p.time)}</span><span class="ds">${p.km}km · ${esc(p.kind)}</span><span class="st2 ${c}">${t}</span></div>${fcAt2(p.date,p.time)?`<div class="pwx sm">${fcTxt(fcAt2(p.date,p.time))}</div>`:''}${p.who!==S.me&&!p.re[S.me]?'<div class="need">좋아요·싫어요를 눌러 주세요</div>':''}${NEWC.has(p.id)?'<div class="need">새 댓글이 있어요</div>':''}
<div class="memo">${p.memo?esc(p.memo):''}<span class="lbl"> · ${nm(p.who)} 제안</span></div>
<div class="re"><button data-a="re" data-id="${p.id}" data-v="up" class="${p.re[S.me]==='up'?'on':''}">👍 좋아요</button><button data-a="re" data-id="${p.id}" data-v="down" class="${p.re[S.me]==='down'?'on':''}">👎 싫어요</button><span class="vs">${[0,1].map(i=>`${dot(i)}${p.re[i]==='up'?'👍':p.re[i]==='down'?'👎':'–'}`).join(' ')}</span>${p.who===S.me?`<button class="del" data-a="delplan" data-id="${p.id}">삭제</button>`:''}</div>${cms(p,'plan')}</div>`;
}
const runCard=r=>`<button class="rc${needR(r)||NEWC.has(r.id)?' nt':''}" data-a="runv" data-id="${r.id}"><span class="rt">${routeSvg(r.thumb,100,100,COL[r.who],6)}</span><span style="flex:1"><span class="m">${dot(r.who)}${nm(r.who)} · ${esc(r.time)}${r.wx?` · ${WXI[r.wx.c]||''}${r.wx.t}°`:''}</span><div class="k num">${r.km.toFixed(2)} km</div><span class="m"><span class="num">${fmtT(r.sec)} · ${paceS(r.sec,r.km)}/km</span> · ♥ ${r.likes.length}</span>${r.coach?`<span class="cc">${esc(r.coach.fb)}</span>`:''}</span></button>`;
let STILL=false,lastMK="";
const sheet=(title,body,back)=>`<div class="ov${STILL?' still':''}" data-a="bg"><div class="sheet${STILL?' still':''}" role="dialog" aria-label="${esc(title.replace(/<[^>]+>/g,''))}"><div class="sh">${back?`<button class="x" data-a="${back.a}" data-d="${back.d||''}" data-id="${back.id||''}" aria-label="뒤로">‹</button>`:''}<h2>${title}</h2><button class="x" data-a="close" aria-label="닫기">✕</button></div>${body}</div></div>`;
function modal(){
  const m=S.modal;if(!m)return '';
  if(m.k==='acct')return sheet('내 계정',`<div class="lbl">${esc(window.Cloud&&Cloud.user?Cloud.user.email:'예시 모드')}</div><p class="note" style="margin:10px 0">${dot(S.me)}${nm(S.me)}(으)로 쓰고 있어요. 구리네 냉장고와 같은 계정이에요.</p><form class="f" data-f="maxhr" style="margin-top:6px"><label for="mxh">최대 심박수 (심박수 구간 기준)</label><div class="two"><div><input id="mxh" name="v" type="number" min="120" max="230" value="${maxHr(S.me)}"></div><div><button class="btn ghost" style="width:100%">저장</button></div></div><p class="lbl" style="margin-top:6px">삼성 헬스 → 심박수 구간에 나오는 '최대' 숫자를 넣으면 같은 구간으로 맞춰져요.</p></form>
<div class="acts">${NATIVE?'<button class="btn ghost" data-a="hcsync">워치 기록 다시 가져오기</button>':''}<button class="btn ghost" data-a="logout">로그아웃</button></div>`);
  if(m.k==='day'){const d=m.d,ps=S.plans.filter(p=>p.date===d).sort(byT),rs=S.runs.filter(r=>r.date===d).sort(byT),w=rs.find(r=>r.wx)?.wx;
    return sheet(`${md(d)} ${wd(d)}요일`,`${rs.length?`<div class="dsum">합계 <b class="num">${sum(rs).toFixed(1)} km</b>${w?`<span style="margin-left:auto;display:flex;align-items:center;gap:4px">${WXI[w.c]||''}${esc(wxTxt(w))}</span>`:''}</div>`:''}
${d>=TODAY?`<div class="sec2">러닝 계획</div>${ps.map(planCard).join('')||'<p class="empty">아직 계획이 없어요.</p>'}`:''}${rs.length||d<=TODAY?`<div class="sec2">뛴 기록</div>${rs.map(runCard).join('')||'<p class="empty">이날은 기록이 없어요.</p>'}`:''}
<div class="acts">${d>=TODAY?`<button class="btn pri" data-a="addplan" data-d="${d}">계획 등록</button>`:''}${d<=TODAY?`<button class="btn ghost" data-a="addrun" data-d="${d}">기록 직접 올리기</button>`:''}</div>`)}
  if(m.k==='runv'){const r=S.runs.find(x=>x.id===m.id);if(!r)return '';const sh=shoeOf(r),opts=S.shoes.filter(s=>s.who===r.who&&(!s.ret||s.id===r.shoe)),tab=S.rvTab||'map',mx=maxHr(r.who);
    const cell=(l,v,c)=>`<div><span style="color:${c}">${l}</span><b class="num">${v}</b></div>`;
    const sp=r.splits||[],shr=r.splitHr||[],rows=sp.map((t,i)=>[i+1,t,1,shr[i]||0]);if(r.splitLast)rows.push([rows.length+1,r.splitLast[1],r.splitLast[0],r.splitLast[2]]);
    const best=sp.length?sp.indexOf(Math.min(...sp)):-1,zs=r.hrb?zoneSec(r.hrb,mx):null,zt=zs?zs.reduce((a,b)=>a+b,0):0,zb=zoneB(mx);
    return sheet(`${dot(r.who)}${nm(r.who)}${tb(r.who)}`,`<div class="lbl" style="margin-bottom:10px">${md(r.date)} ${wd(r.date)}요일 ${esc(r.time)} · ${r.src==='sync'?'워치에서 자동으로 들어옴':r.src==='gpx'?'GPX':'직접 입력'}</div>
<div class="rvh"><span class="num">${r.km.toFixed(2)}</span> km</div>
<div class="sec2">운동 상세정보</div>
<div class="stats rv">${cell('운동 시간',fmtT(r.sec),'#5ec8ff')}${cell('평균 페이스',paceS(r.sec,r.km)+'<small>/km</small>','#3fd6c6')}${cell('평균 심박수',r.hr?r.hr+'<small>bpm</small>':'–','#ff5c8a')}${cell('운동 칼로리',r.kcal?r.kcal+'<small>kcal</small>':'–','#b48cff')}${r.cad?cell('평균 케이던스',r.cad+'<small>spm</small>','#ff8de0'):''}${r.elev!=null&&(r.cad||r.elev)?cell('총 누적 상승',(r.elev||0)+'<small>m</small>','#a6e22e'):''}
<div><span>그날 날씨</span><b>${r.wx?`${WXI[r.wx.c]||''} <span class="num">${r.wx.t}°</span> <span style="font-size:13px">${esc(r.wx.c)}</span>`:'–'}</b></div><div><span>러닝화</span><b style="font-size:13px;line-height:1.35;margin-top:4px">${sh?esc(sh.name):'–'}</b></div></div>
<div class="rvtab"><button data-a="rvtab" data-t="map" class="${tab==='map'?'on':''}">지도</button><button data-a="rvtab" data-t="chart" class="${tab==='chart'?'on':''}">차트</button>${tab==='chart'?`<span class="lg"><i style="background:#22c3d6"></i>페이스<i style="background:linear-gradient(90deg,#3ccf2e,#f5d90a,#ff7a1a)"></i>심박수</span>`:''}</div>
${tab==='map'?`<div class="map" id="lmap" data-id="${r.id}" data-who="${r.who}">${routeSvg(r.thumb,400,250,COL[r.who],5)}</div>`:`<div class="rchart" id="rchart" data-id="${r.id}" data-who="${r.who}"><p class="ld" style="padding:40px 0;text-align:center">차트 불러오는 중…</p></div>`}
${rows.length?`<div class="sec2">구간기록</div><table class="spl"><thead><tr><th></th><th>시간</th><th>거리</th><th>심박수</th><th>페이스</th></tr></thead><tbody>${rows.map((x,i)=>`<tr class="${i===best?'best':''}"><td>${x[0]}</td><td class="num">${fmtT(x[1])}</td><td class="num">${x[2].toFixed(2)}</td><td class="num">${x[3]||'–'}</td><td class="num">${paceS(x[1],x[2])}</td></tr>`).join('')}</tbody></table>`:''}
${zs&&zt?`<div class="sec2" style="display:flex;align-items:center">심박수 구간<button class="link" style="margin-left:auto" data-a="me">최대 ${mx}bpm 기준</button></div><div class="zones">${[4,3,2,1,0].map(k=>`<div class="zr"><span class="zn">${k+1}</span><span class="zl">${ZN[k]}</span><span class="zbar"><i style="width:${zs[k]?Math.max(4,zs[k]/zt*100):0}%;background:${ZC[k]}"></i></span><span class="zt num">${zs[k]?fmtT(zs[k]):''}</span><span class="zrng">${zb[k][0]}-${zb[k][1]}</span></div>`).join('')}</div>`:''}
<div class="coach"><div class="ch2"><span class="ai">AI</span>러닝 코치${r.coach?`<span class="src">${esc(r.coach.src)}</span>`:''}</div>${S.coaching===r.id?'<p class="ld">기록을 비교하고 있어요…</p>':r.coach?`<p class="fb">${esc(r.coach.fb)}</p>${r.coach.next?`<p class="nx"><b>다음엔</b>${esc(r.coach.next)}</p>`:''}`:'<p class="ld">아직 코멘트가 없어요.</p>'}${S.coaching===r.id?'':`<button class="rg" data-a="coach" data-id="${r.id}">${r.coach?'코멘트 다시 받기':'코멘트 받기'}</button>`}</div>
${r.who===S.me&&opts.length?`<label class="fl" for="rshoe">신은 러닝화</label><select class="sel" id="rshoe" data-id="${r.id}">${opts.map(s=>`<option value="${s.id}"${s.id===r.shoe?' selected':''}>${esc(s.name)}</option>`).join('')}</select>`:''}
<div class="re"><button data-a="like" data-id="${r.id}" class="${r.likes.includes(S.me)?'on':''}">♥ 응원해요 ${r.likes.length}</button>${r.who===S.me?`<button class="del" data-a="delrun" data-id="${r.id}">삭제</button>`:''}</div>${cms(r,'run')}`,{a:'day',d:r.date})}
  if(m.k==='plan')return sheet('계획 등록',`<form class="f" data-f="plan"><div class="two"><div><label for="pd">날짜</label><input id="pd" name="date" type="date" value="${m.d}" min="${TODAY}" required></div><div><label for="pt">시간</label><input id="pt" name="time" type="time" value="20:00" required></div></div>
<div class="two"><div><label for="pk">거리(km)</label><input id="pk" name="km" type="number" step="0.5" min="0.5" value="5" required></div><div><label for="pkd">방식</label><select id="pkd" name="kind"><option>같이</option><option>각자</option></select></div></div>
<div id="pwxbox">${planWxHtml(m.d,'20:00')}</div><label for="pm">메모</label><input id="pm" name="memo" maxlength="40" placeholder="예: 곡교천 한 바퀴"><div class="acts"><button class="btn pri">등록</button></div></form>`,{a:'day',d:m.d});
  if(m.k==='run'){const p=S.pend,ok=p&&!p.err;return sheet('기록 직접 올리기',`<form class="f" data-f="run"><p class="lbl" style="margin:0">워치 기록은 '구리네 러닝 연결' 앱에서 보내면 자동으로 들어와요. 빠진 기록만 여기서 올리세요.</p>
<label for="gpx">삼성 헬스 GPX 파일</label><input id="gpx" type="file">
${p?`<div class="prev">${p.err?esc(p.err):`읽었어요 · ${p.km.toFixed(2)}km · ${fmtT(p.sec)}`}</div>`:''}
<div class="two"><div><label for="rd">날짜</label><input id="rd" name="date" type="date" value="${ok?p.date:m.d}" max="${TODAY}" required></div><div><label for="rti">시작 시각</label><input id="rti" name="time" type="time" value="${ok?p.time:'19:00'}"></div></div>
<div class="two"><div><label for="rk">거리(km)</label><input id="rk" name="km" type="number" step="0.01" min="0.1" value="${ok?p.km.toFixed(2):''}" required></div><div><label for="rm">시간(분)</label><input id="rm" name="min" type="number" step="0.1" min="1" value="${ok?(p.sec/60).toFixed(1):''}" required></div></div>
<label for="rh">평균 심박 (선택)</label><input id="rh" name="hr" type="number" min="40" max="220" value="${ok&&p.hr?p.hr:''}"><div class="acts"><button class="btn pri">올리기</button></div></form>`,{a:'day',d:m.d})}
  if(m.k==='goal'){const G=mgoal(TODAY.slice(0,7));return sheet('이번 달 목표',`<form class="f" data-f="goal"><label for="gk">둘이 합친 목표(km)</label><input id="gk" name="km" type="number" min="1" value="${G.km}" required>
<label for="gh">50% 달성 보상</label><input id="gh" name="half" maxlength="30" value="${esc(G.half)}"><label for="gf">100% 달성 보상</label><input id="gf" name="full" maxlength="30" value="${esc(G.full)}"><div class="acts"><button class="btn pri">저장</button></div></form>`)}
  if(m.k==='shoe'){const e=m.id?S.shoes.find(x=>x.id===m.id):null,used=e?S.runs.filter(r=>r.shoe===e.id).length:0;
    return sheet(e?'러닝화 수정':'러닝화 추가',`<form class="f" data-f="shoe" data-id="${e?e.id:''}"><label for="sn">이름</label><input id="sn" name="name" maxlength="30" required placeholder="예: 나이키 페가수스 41" value="${e?esc(e.name):''}">
<div class="two"><div><label for="sg">교체 목표(km)</label><input id="sg" name="goal" type="number" min="100" step="50" value="${e?e.goal:600}" required></div><div><label for="sb">이미 뛴 거리(km)</label><input id="sb" name="base" type="number" min="0" step="1" value="${e?e.base||0:0}"></div></div>
${e&&e.ret?'':`<label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" name="def" style="width:auto"${!e||e.def?' checked':''}>${e?'기본 러닝화로 쓰기':'앞으로 기본 러닝화로 쓰기'}</label>`}<div class="acts"><button class="btn pri">${e?'저장':'추가'}</button></div></form>
${e?`<div class="acts" style="margin-top:4px"><button class="btn ghost" style="color:#ff6b6b" data-a="sdel" data-id="${e.id}">${S.sdelArm===e.id?'한 번 더 누르면 삭제돼요':'러닝화 삭제'}</button></div><p class="lbl" style="margin-top:6px">삭제해도 뛴 기록(${used}개)은 남고, 그 기록의 러닝화만 비어요.</p>`:''}`)}
  return '';
}

/* 오운완 */
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)}
function projMulti(rts,w,h,m){
  const all=rts.flat(),c=Math.cos(all[0][0]*Math.PI/180),X=p=>p[1]*c,Y=p=>-p[0];
  const x0=Math.min(...all.map(X)),x1=Math.max(...all.map(X)),y0=Math.min(...all.map(Y)),y1=Math.max(...all.map(Y));
  const s=Math.min((w-2*m)/(x1-x0||1),(h-2*m)/(y1-y0||1)),ox=(w-(x1-x0)*s)/2,oy=(h-(y1-y0)*s)/2;
  return rts.map(rt=>rt.map(p=>[ox+(X(p)-x0)*s,oy+(Y(p)-y0)*s]));
}

/* 지도 타일 (OpenStreetMap 데이터) — 웹: CARTO 어두운 지도, 안드로이드 앱: Esri 어두운 회색 지도(CARTO가 앱 요청을 막음) */
const ESRI=!!window.GuriApp,TILE_ATTR=ESRI?'© Esri © OpenStreetMap':'© OpenStreetMap © CARTO';
const tileUrl=(z,x,y)=>ESRI?`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${z}/${y}/${x}`:`https://${'abcd'[(x+y)&3]}.basemaps.cartocdn.com/dark_all/${z}/${x}/${y}@2x.png`;
let noTiles=false;
const lon2x=(lon,z)=>(lon+180)/360*256*2**z,lat2y=(lat,z)=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*256*2**z};
function loadImg(u){return new Promise(res=>{const i=new Image();i.crossOrigin='anonymous';const t=setTimeout(()=>res(null),6000);i.onload=()=>{clearTimeout(t);res(i)};i.onerror=()=>{clearTimeout(t);res(null)};i.src=u})}
async function drawMap(c,rts,fit,m,tile){
  const all=rts.flat(),[fx,fy,fw,fh]=fit;let z=ESRI?16:17;
  for(;z>3;z--){const xs=all.map(p=>lon2x(p[1],z)),ys=all.map(p=>lat2y(p[0],z));if(Math.max(...xs)-Math.min(...xs)<=fw-2*m&&Math.max(...ys)-Math.min(...ys)<=fh-2*m)break}
  const xs=all.map(p=>lon2x(p[1],z)),ys=all.map(p=>lat2y(p[0],z)),cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2,ox=fx+fw/2-cx,oy=fy+fh/2-cy;
  if(tile){const [tx0,ty0,tw,th,rad]=tile,n=2**z,jobs=[];
    for(let X=Math.floor((tx0-ox)/256);X<=Math.floor((tx0+tw-ox)/256);X++)for(let Y=Math.floor((ty0-oy)/256);Y<=Math.floor((ty0+th-oy)/256);Y++){if(Y<0||Y>=n)continue;const xx=((X%n)+n)%n;jobs.push(loadImg(tileUrl(z,xx,Y)).then(img=>({img,X,Y})))}
    const got=await Promise.all(jobs);c.save();rr(c,tx0,ty0,tw,th,rad);c.clip();got.forEach(({img,X,Y})=>{if(img)c.drawImage(img,X*256+ox,Y*256+oy,256,256)});c.restore()}
  return rts.map(rt=>rt.map(p=>[lon2x(p[1],z)+ox,lat2y(p[0],z)+oy]));
}
async function makeCard(runs){
  try{await Promise.race([Promise.all(['800 200px Inter','700 40px "Noto Sans KR"','500 30px "Noto Sans KR"'].map(f=>document.fonts.load(f))),new Promise(z=>setTimeout(z,1500))])}catch(e){}
  const W=1080,H=S.fmt==='story'?1920:1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
  const KR='"Noto Sans KR",sans-serif',EN='Inter,"Noto Sans KR",sans-serif',duo=runs.length>1,r0=runs[0];
  const withR=runs.filter(r=>r._rt&&r._rt.length>1),useT=!noTiles&&withR.length;let P=null,tileUsed=false;
  if(photo){const s=Math.max(W/photo.width,H/photo.height),w=photo.width*s,h=photo.height*s;c.drawImage(photo,(W-w)/2,(H-h)/2,w,h)}
  else{const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#1c1d21');g.addColorStop(1,'#0b0b0d');c.fillStyle=g;c.fillRect(0,0,W,H);
    if(withR.length){const fh=H*(S.fmt==='story'?.48:duo?.36:.42);P=await drawMap(c,withR.map(r=>r._rt),[80,170,W-160,fh],40,useT?[0,0,W,H,0]:null);tileUsed=!!useT;if(tileUsed){c.fillStyle='rgba(10,10,12,.35)';c.fillRect(0,0,W,H)}}
    else{c.strokeStyle='rgba(255,255,255,.045)';c.lineWidth=2;for(let x=0;x<W;x+=72){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke()}for(let y=0;y<H;y+=72){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}}}
  const ov=c.createLinearGradient(0,H*.36,0,H);ov.addColorStop(0,'rgba(0,0,0,0)');ov.addColorStop(1,'rgba(0,0,0,.86)');c.fillStyle=ov;c.fillRect(0,0,W,H);
  const tg=c.createLinearGradient(0,0,0,260);tg.addColorStop(0,'rgba(0,0,0,.5)');tg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=tg;c.fillRect(0,0,W,260);
  // 경로
  if(withR.length){
    if(photo){const pos=S.owPos||'tr',bw=270,bh=270,bx=pos==='tl'?60:W-bw-60,by=165;P=pos==='off'?[]:await drawMap(c,withR.map(r=>r._rt),[bx,by,bw,bh],16,null)}
    P.forEach((pt,k)=>{const col=COL[withR[k].who],lw=(photo?10:14)*(duo?(k?.8:1.1):1);
      c.lineJoin=c.lineCap='round';
      const path=()=>{c.beginPath();pt.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]))};
      if(photo){c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=lw+9;path();c.stroke()}
      if(duo||!photo){c.shadowColor=col;c.shadowBlur=26;c.strokeStyle=col;c.lineWidth=lw;path();c.stroke();c.shadowBlur=0}
      else{c.shadowColor=col;c.shadowBlur=30;c.strokeStyle='#fff';c.lineWidth=lw;path();c.stroke();c.shadowBlur=0}
      c.fillStyle='#fff';c.beginPath();c.arc(pt[0][0],pt[0][1],photo?11:15,0,7);c.fill();
      c.fillStyle=col;c.beginPath();c.arc(pt.at(-1)[0],pt.at(-1)[1],photo?11:15,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=5;c.stroke();});
  }
  if(tileUsed){c.textAlign='right';c.textBaseline='alphabetic';c.font=`500 17px ${KR}`;c.fillStyle='rgba(255,255,255,.45)';c.fillText(TILE_ATTR,W-24,H-22);c.textAlign='left'}
  // 상단
  c.textBaseline='middle';c.textAlign='center';
  c.fillStyle='#ff6b1a';rr(c,64,64,190,64,32);c.fill();c.fillStyle='#fff';c.font=`700 36px ${KR}`;c.fillText('오운완',159,97);
  let tx=276;
  if(duo){const tot=runs.reduce((a,r)=>a+r.km,0),t=`함께 ${tot.toFixed(1)}km`;c.font=`700 32px ${KR}`;const tw=c.measureText(t).width+52;c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=3;rr(c,tx,66,tw,60,30);c.stroke();c.fillStyle='#fff';c.fillText(t,tx+tw/2,97);tx+=tw+20}
  c.textAlign='left';c.fillStyle='rgba(255,255,255,.92)';c.font=`500 32px ${KR}`;c.fillText(`${r0.date.replace(/-/g,'.')} (${wd(r0.date)})${duo?'':' '+r0.time}${r0.wx?'  ·  '+r0.wx.c+' '+r0.wx.t+'°':''}`,tx,97);
  c.textBaseline='alphabetic';const y0=H-90;
  if(!duo){
    const r=r0,st=[['시간',fmtT(r.sec)],['페이스',paceS(r.sec,r.km)+'/km'],[r.hr?'심박':'칼로리',r.hr?r.hr+' bpm':(r.kcal||'-')+' kcal']];
    c.fillStyle=COL[r.who];c.beginPath();c.arc(76,y0-11,11,0,7);c.fill();c.fillStyle='rgba(255,255,255,.8)';c.font=`500 32px ${KR}`;c.fillText(S.names[r.who],98,y0);if(tagOf(r.who)){const nw=c.measureText(S.names[r.who]).width;c.font=`700 32px ${KR}`;c.fillStyle='#ff9a52';c.fillText(tagOf(r.who),98+nw+16,y0)};
    st.forEach(([l,v],i)=>{const x=64+i*330;c.fillStyle='rgba(255,255,255,.65)';c.font=`500 30px ${KR}`;c.fillText(l,x,y0-140);c.fillStyle='#fff';c.font=`700 58px ${EN}`;c.fillText(v,x,y0-74)});
    c.fillStyle='#fff';c.font=`800 250px ${EN}`;const ks=r.km.toFixed(2);c.fillText(ks,56,y0-220);const kw=c.measureText(ks).width;c.font=`700 76px ${EN}`;c.fillStyle='rgba(255,255,255,.85)';c.fillText('km',56+kw+18,y0-226);
  }else{
    c.fillStyle='rgba(255,255,255,.22)';c.fillRect(W/2,y0-330,2,300);
    runs.forEach((r,i)=>{const x=i?W/2+48:64;
      c.fillStyle=COL[r.who];c.beginPath();c.arc(x+12,y0-311,12,0,7);c.fill();
      c.fillStyle='#fff';c.font=`700 38px ${KR}`;c.fillText(S.names[r.who],x+36,y0-298);if(tagOf(r.who)){const nw=c.measureText(S.names[r.who]).width;c.font=`700 24px ${KR}`;c.fillStyle='#ff9a52';c.fillText(tagOf(r.who),x+48+nw,y0-300)};
      c.fillStyle='#fff';c.font=`800 136px ${EN}`;const ks=r.km.toFixed(2);c.fillText(ks,x-6,y0-140);const kw=c.measureText(ks).width;
      c.font=`700 44px ${EN}`;c.fillStyle="rgba(255,255,255,.85)";c.fillText("km",x+kw+6,y0-144);
      c.fillStyle='#fff';c.font=`700 40px ${EN}`;c.fillText(`${fmtT(r.sec)}  ·  ${paceS(r.sec,r.km)}/km`,x,y0-66);
      c.fillStyle='rgba(255,255,255,.7)';c.font=`500 32px ${KR}`;c.fillText(r.hr?`심박 ${r.hr} bpm`:r.kcal?`${r.kcal} kcal`:'',x,y0-12)});
  }
  return cv;
}


function owSel(){
  const days=[...new Set(S.runs.map(r=>r.date))].sort().reverse();
  if(!days.length)return null;
  if(!S.ow||!days.includes(S.ow.d))S.ow={d:days[0],m:null};
  const rs=S.runs.filter(r=>r.date===S.ow.d).sort(byT),both=[0,1].every(i=>rs.some(r=>r.who===i));
  let m=S.ow.m;if(!m||(m==='duo'&&!both)||(m!=='duo'&&!rs.some(r=>r.id===m)))m=both?'duo':rs[0].id;S.ow.m=m;
  const runs=m==='duo'?[0,1].map(i=>rs.filter(r=>r.who===i).sort((a,b)=>b.km-a.km)[0]):[rs.find(r=>r.id===m)];
  return {days,rs,both,m,runs};
}
async function refreshCard(){
  const sel=owSel();if(!sel)return;
  const key=[S.ow.d,sel.m,S.fmt,photoId,S.owPos,S.equip.join(),(S.owTag||[]).join(),JSON.stringify([nkNow(0),nkNow(1)])].join('|');if(key===cardKey)return;cardKey=key;
  for(const r of sel.runs)r._rt=(!DEMO&&window.Cloud?await Cloud.getRoute(r.id).catch(()=>null):null)||r.thumb||null;
  let cv=await makeCard(sel.runs);
  if(key!==cardKey)return;
  try{cardBlob=await new Promise((z,f)=>{try{cv.toBlob(z,'image/jpeg',.92)}catch(e){f(e)}})}catch(e){noTiles=true;cv=await makeCard(sel.runs);cardBlob=await new Promise(z=>cv.toBlob(z,'image/jpeg',.92))}
  if(cardURL)URL.revokeObjectURL(cardURL);cardURL=cardBlob?URL.createObjectURL(cardBlob):'';
  if(S.tab==='ow')render();
}
function owTab(){
  const sel=owSel();
  if(!sel)return `<section class="card"><p class="empty">아직 뛴 기록이 없어요.</p></section>`;
  const {days,rs,both,m}=sel;
  return `<section class="card"><div class="ttl"><h2>날짜</h2></div>
<div class="days">${days.slice(0,30).map(d=>{const w=[0,1].filter(i=>S.runs.some(r=>r.date===d&&r.who===i));return `<button class="dchip${d===S.ow.d?' on':''}" data-a="owd" data-d="${d}"><span class="mo2">${+d.slice(5,7)}월</span><b class="num">${+d.slice(8)}</b><span class="dd">${w.map(i=>`<i class="pd p${i}"></i>`).join('')}</span></button>`}).join('')}</div>
<div class="opts">${both?`<button class="opt${m==='duo'?' on':''}" data-a="owm" data-v="duo"><i class="pd p0"></i><i class="pd p1" style="margin-left:-9px"></i>둘이 함께</button>`:''}${rs.map(r=>`<button class="opt${m===r.id?' on':''}" data-a="owm" data-v="${r.id}">${dot(r.who)}${nm(r.who)}&nbsp;<span class="num">${r.km.toFixed(1)}km</span></button>`).join('')}</div></section>
<section class="card"><img class="cardimg" id="cimg" alt="오운완 카드 미리보기" src="${cardURL}">
<div class="sg2" style="margin-top:12px"><button data-a="fmt" data-v="feed" class="${S.fmt==='feed'?'on':''}">피드 4:5</button><button data-a="fmt" data-v="story" class="${S.fmt==='story'?'on':''}">스토리 9:16</button></div>
<div class="tagsel">${[...new Set(sel.runs.map(r=>r.who))].map(w=>{const k=(S.owTag||[])[w]||'title';return `<div class="tsr"><span class="tsn">${dot(w)}${nm(w)} 옆에</span><div class="tsb">${[['title','칭호'],['nick','AI 별명'],['none','없음']].map(([v,t])=>`<button data-a="owtag" data-w="${w}" data-v="${v}" class="${k===v?'on':''}"${v==='title'&&!tName(w)||v==='nick'&&!nkNow(w)?' disabled':''}>${t}</button>`).join('')}</div></div>`}).join('')}</div>${photo?`<div class="tsr" style="margin-top:8px"><span class="tsn">경로 위치</span><div class="tsb">${[['tr','오른쪽 위'],['tl','왼쪽 위'],['off','빼기']].map(([v,t])=>`<button data-a="owpos" data-v="${v}" class="${(S.owPos||'tr')===v?'on':''}">${t}</button>`).join('')}</div></div>`:''}<div class="acts"><label class="file" for="ph"><input id="ph" type="file" accept="image/*">${photo?'사진 바꾸기':'오늘 찍은 사진 넣기'}</label>${photo?`<button class="btn ghost" data-a="nophoto">사진 빼기</button>`:''}<div class="two"><button class="btn pri" data-a="save" ${cardURL?'':'disabled'}>저장</button><button class="btn ghost" data-a="share" ${cardURL?'':'disabled'}>공유</button></div></div>
<div class="toast" id="toast"></div></section>
<p class="note">지도: ${TILE_ATTR}</p>`;
}

function render(){
  if(S&&!GATE)markSeen();
  S.plans=S.plans.filter(p=>p.date>=TODAY);
  $('#today').textContent=`${+TODAY.slice(5,7)}월 ${+TODAY.slice(8)}일 ${wd(TODAY)}요일`;
  $('#mebox').innerHTML=`<button class="me" data-a="me" aria-label="내 계정">${dot(S.me)}${nm(S.me)}${nkNow(S.me)?`<span class="tb">${esc(nkNow(S.me).nick)}</span>`:''}</button>`;
  const pn=GATE?0:pending().length;$('#nav').innerHTML=[['home','홈'],['cal','캘린더'],['ch','도전'],['ow','오운완'],['shoe','러닝화']].map(([k,t])=>`<button data-a="tab" data-t="${k}" class="${S.tab===k?'on':''}" aria-label="${t}${k==='cal'&&pn?`, 답장 필요 ${pn}개`:''}">${IC[k]}${t}${k==='cal'&&pn?`<span class="bdg num">${pn>9?'9+':pn}</span>`:''}</button>`).join('');
  if(GATE){app.innerHTML=GATE;return}
  const mk=S.modal?JSON.stringify(S.modal):'',osh=document.querySelector('.sheet'),ost=osh?osh.scrollTop:0,wy=window.scrollY;STILL=!!mk&&mk===lastMK;lastMK=mk;
  app.innerHTML=(S.tab==='cal'?calTab():S.tab==='ch'?chTab():S.tab==='ow'?owTab():S.tab==='shoe'?shoeTab():home())+modal();
  if(STILL){const nsh=document.querySelector('.sheet');if(nsh)nsh.scrollTop=ost;window.scrollTo(0,wy)}
  if(S.tab==='ow')refreshCard();
  initMap();fillChart();
}
const SER={};
function saveSeries(r,ser){SER[r.id]=ser;if(!DEMO&&window.Cloud)Cloud.saveRoute(r.id+'-s',ser).catch(e=>console.warn('차트 저장',e))}
async function loadSeries(id){if(SER[id])return SER[id];if(DEMO||!window.Cloud)return null;const s=await Cloud.getRoute(id+'-s').catch(()=>null);if(s)SER[id]=s;return s}
function chartSvg(ser,who){
  const W=340,H=150,P=6,ts=ser.map(x=>x[0]),t1=Math.max(...ts)||1,X=t=>P+(W-2*P)*t/t1;
  const pc=ser.filter(x=>x[2]),hr=ser.filter(x=>x[1]);let out='';
  if(pc.length>1){const v=pc.map(x=>x[2]).sort((a,b)=>a-b),lo=v[Math.floor(v.length*.05)],hi=v[Math.floor(v.length*.95)]||lo+1,Y=p=>H-P-(H-2*P)*(1-(Math.min(Math.max(p,lo),hi)-lo)/((hi-lo)||1))*.85;
    const d=pc.map((x,i)=>(i?'L':'M')+X(x[0]).toFixed(1)+' '+Y(x[2]).toFixed(1)).join('');
    out+=`<path d="${d}L${X(pc.at(-1)[0]).toFixed(1)} ${H}L${X(pc[0][0]).toFixed(1)} ${H}Z" fill="#22c3d633"/><path d="${d}" fill="none" stroke="#22c3d6" stroke-width="2"/>`}
  if(hr.length>1){const v=hr.map(x=>x[1]),lo=Math.min(...v)-5,hi=Math.max(...v)+5,Y=b=>H-P-(H-2*P)*(b-lo)/(hi-lo),mx=maxHr(who);
    for(let i=1;i<hr.length;i++){const z=zoneOf(hr[i][1],mx);out+=`<line x1="${X(hr[i-1][0]).toFixed(1)}" y1="${Y(hr[i-1][1]).toFixed(1)}" x2="${X(hr[i][0]).toFixed(1)}" y2="${Y(hr[i][1]).toFixed(1)}" stroke="${z>=0?ZC[z]:'#7f93a8'}" stroke-width="2" stroke-linecap="round"/>`}}
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${out}</svg>`}
async function fillChart(){const el=document.getElementById('rchart');if(!el)return;const id=el.dataset.id,who=+el.dataset.who,ser=await loadSeries(id),el2=document.getElementById('rchart');if(!el2||el2.dataset.id!==id)return;el2.innerHTML=ser&&ser.length>1?chartSvg(ser,who):'<p class="empty" style="padding:40px 0;text-align:center">차트 데이터가 없는 기록이에요.<br>GPX나 워치 기록으로 올리면 보여요.</p>'}
let lmap=null;
async function initMap(){const el=document.getElementById('lmap');if(lmap){lmap.remove();lmap=null}if(!el||!window.L)return;const id=el.dataset.id,who=+el.dataset.who,r=S.runs.find(x=>x.id===id);const rt=(await (window.Cloud&&!DEMO?Cloud.getRoute(id).catch(()=>null):null))||r?.thumb;const el2=document.getElementById('lmap');if(!rt||rt.length<2||!el2||el2.dataset.id!==id||el2._leaflet_id)return;el2.innerHTML='';lmap=L.map(el2,{zoomControl:false,attributionControl:true});(ESRI?L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',{attribution:TILE_ATTR,maxNativeZoom:16,maxZoom:19}):L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',{attribution:TILE_ATTR,subdomains:'abcd',maxZoom:19})).addTo(lmap);const pl=L.polyline(rt,{color:COL[who],weight:4}).addTo(lmap);L.circleMarker(rt[0],{radius:5,color:'#fff',fillColor:'#fff',fillOpacity:1}).addTo(lmap);L.circleMarker(rt.at(-1),{radius:5,color:'#111',fillColor:COL[who],fillOpacity:1}).addTo(lmap);lmap.fitBounds(pl.getBounds(),{padding:[20,20]})}

/* GPX */
/* GPX */
function hav(a,b){const R=6371,r=x=>x*Math.PI/180,dl=r(b[0]-a[0]),dn=r(b[1]-a[1]),h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
/* 심박 기록 → {bpm:초} (1bpm 단위) */
function hrHist(tv){const h={};for(let i=1;i<tv.length;i++){const [t,v]=tv[i],pt=tv[i-1][0];if(!v||t==null||pt==null)continue;const dt=Math.min(10,t-pt);if(dt>0)h[v]=(h[v]||0)+dt}for(const k in h)h[k]=Math.round(h[k]);return h}
const ZP=[.5,.6,.7,.8,.9,1],ZN=['저강도 운동','체중 조절 운동','유산소','무산소 운동','최대'],ZC=['#7f93a8','#3ccf2e','#f5d90a','#ff7a1a','#ff3b30'];
function zoneB(mx){const b=ZP.map(p=>Math.floor(mx*p));b[0]=Math.ceil(mx*.5);return [0,1,2,3,4].map(k=>[k?b[k]+1:b[0],b[k+1]])}
function zoneOf(v,mx){const z=zoneB(mx);for(let k=4;k>=0;k--)if(v>=z[k][0])return k;return -1}
function zoneSec(hrb,mx){const out=[0,0,0,0,0];for(const k in hrb){const z=zoneOf(+k,mx);if(z>=0)out[z]+=hrb[k]}return out}
const maxHr=w=>(S.maxhr&&+S.maxhr[w])||190;
function parseGpx(txt){
  const x=new DOMParser().parseFromString(txt,'application/xml'),tag=(el,n)=>el.getElementsByTagName(n)[0]||el.getElementsByTagName('gpxtpx:'+n)[0]||el.getElementsByTagName('ns3:'+n)[0];
  const pts=[...x.getElementsByTagName('trkpt')].map(p=>{const hr=tag(p,'hr'),cd=tag(p,'cad'),el=p.getElementsByTagName('ele')[0];return {la:+p.getAttribute('lat'),lo:+p.getAttribute('lon'),t:p.getElementsByTagName('time')[0]?.textContent,hr:hr?+hr.textContent:0,cad:cd?+cd.textContent:0,ele:el?+el.textContent:null}}).filter(p=>isFinite(p.la)&&isFinite(p.lo));
  if(pts.length<2)return {err:'GPX에서 경로 점을 찾지 못했어요.'};
  /* 삼성 헬스 요약(exerciseinfo): 거리 m, 시간 ms, 상승 m */
  const info=x.getElementsByTagName('exerciseinfo')[0],iv=n=>{const e=info&&info.getElementsByTagName(n)[0];return e?+e.textContent:0};
  const iKm=iv('distance')/1000,iSec=iv('duration')/1000,iUp=iv('elevationgain');
  let gps=0;for(let i=1;i<pts.length;i++)gps+=hav([pts[i-1].la,pts[i-1].lo],[pts[i].la,pts[i].lo]);
  const scale=iKm>0&&gps>0?iKm/gps:1;
  let km=0,next=1,lastT=pts[0].t?new Date(pts[0].t):null,hs=0,hn=0;const splits=[],splitHr=[],D=[0];
  for(let i=1;i<pts.length;i++){km+=hav([pts[i-1].la,pts[i-1].lo],[pts[i].la,pts[i].lo])*scale;D.push(km);if(pts[i].hr){hs+=pts[i].hr;hn++}
    if(km>=next&&pts[i].t&&lastT){const t=new Date(pts[i].t);splits.push(Math.round((t-lastT)/1000));splitHr.push(hn?Math.round(hs/hn):0);lastT=t;hs=hn=0;next++}}
  const tEnd=pts.at(-1).t?new Date(pts.at(-1).t):null,remKm=(iKm||km)-(next-1),splitLast=remKm>0.05&&tEnd&&lastT?[+remKm.toFixed(2),Math.round((tEnd-lastT)/1000),hn?Math.round(hs/hn):0]:null;
  const T0=pts[0].t?+new Date(pts[0].t):0,TS=pts.map(p=>p.t?(+new Date(p.t)-T0)/1000:null);
  const hrb=hrHist(pts.map((p,i)=>[TS[i],p.hr]));
  let series=[];if(TS[0]!=null){const st=Math.max(1,Math.ceil(pts.length/240));for(let i=0;i<pts.length;i+=st){let j=i;while(j>0&&TS[i]-TS[j]<30)j--;const dd=D[i]-D[j],dt=TS[i]-TS[j],pace=dd>0.02&&dt>0?Math.round(dt/dd):null;series.push([Math.round(TS[i]),pts[i].hr||null,pace&&pace<900?pace:null,pts[i].ele!=null?Math.round(pts[i].ele):null])}}
  const t0=pts[0].t?new Date(pts[0].t):null,t1=pts.at(-1).t?new Date(pts.at(-1).t):null,ds=(a,n)=>{const st=Math.max(1,Math.ceil(a.length/n));return a.filter((_,i)=>i%st===0||i===a.length-1).map(p=>[+p.la.toFixed(5),+p.lo.toFixed(5)])};
  const hrs=pts.map(p=>p.hr).filter(Boolean);
  /* 케이던스: 시간 가중 평균(멈춘 점 제외) */
  let cn=0,cd=0;for(let i=1;i<pts.length;i++){const c=pts[i].cad;if(!c||!pts[i].t||!pts[i-1].t)continue;const dt=Math.min(10,(new Date(pts[i].t)-new Date(pts[i-1].t))/1000);if(dt>0){cn+=c*dt;cd+=dt}}
  let up=iUp;if(!up){let prev=null;for(const p of pts){if(p.ele==null)continue;if(prev!=null&&p.ele-prev>0)up+=p.ele-prev;prev=p.ele}}
  return {km:iKm||km,sec:iSec||(t0&&t1?Math.max((t1-t0)/1000,1):0),route:ds(pts,300),thumb:ds(pts,40).map(p=>[+p[0].toFixed(4),+p[1].toFixed(4)]),splits,splitHr,splitLast,series,hrb,hr:hrs.length?Math.round(hrs.reduce((a,b)=>a+b,0)/hrs.length):0,hrMax:hrs.length?Math.max(...hrs):0,cad:cd?Math.round(cn/cd):0,elev:Math.round(up||0),date:t0?ymd(t0):TODAY,time:t0?pad(t0.getHours())+':'+pad(t0.getMinutes()):'19:00'};
}

/* 연결 앱에서 공유한 GPX 자동 저장 */
function bridgeMeta(txt){try{const x=new DOMParser().parseFromString(txt,'application/xml'),d=x.getElementsByTagName('desc')[0];if(!d)return null;const m=JSON.parse(d.textContent);return m&&m.src==='guri-bridge'?m:null}catch(e){return null}}
function runFromGpx(txt){
  const m=bridgeMeta(txt),g=parseGpx(txt),ok=g&&!g.err;
  if(m&&m.id&&S.runs.some(r=>r.hc===m.id))return 'dup';
  if(!m&&!ok)return null;
  const st=m&&m.start?new Date(m.start):null,km=(m&&m.km>0)?m.km:(ok?g.km:0),sec=(m&&m.sec>0)?m.sec:(ok?g.sec:0);
  if(!(km>0)||!(sec>0))return null;
  const ds=defShoe(S.me),r={id:uid(),who:S.me,date:st?ymd(st):g.date,time:st?pad(st.getHours())+':'+pad(st.getMinutes()):g.time,km:Math.round(km*100)/100,sec:Math.round(sec),hr:(m&&m.hr)||(ok?g.hr:0),kcal:(m&&m.kcal)||Math.round(km*68),thumb:ok?g.thumb:null,splits:ok?g.splits:[],likes:[],cm:[],src:m?'sync':'gpx',wx:null,shoe:ds?ds.id:''};
  if(m)r.hc=m.id;
  if(ok){r.splitHr=g.splitHr;r.splitLast=g.splitLast;r.hrMax=g.hrMax;if(g.cad)r.cad=g.cad;if(g.elev)r.elev=g.elev;if(Object.keys(g.hrb).length)r.hrb=g.hrb}
  if(m){if(m.cad)r.cad=m.cad;if(m.elev)r.elev=Math.round(m.elev);if((!r.hrb||!Object.keys(r.hrb).length)&&Array.isArray(m.hrs)&&m.hrs.length>1){r.hrb=hrHist(m.hrs);r.hrMax=Math.max(...m.hrs.map(x=>x[1]))}}
  const ser=ok&&g.series.length?g.series:(m&&Array.isArray(m.hrs)&&m.hrs.length>1?m.hrs.filter((_,i)=>i%Math.max(1,Math.ceil(m.hrs.length/240))===0).map(x=>[x[0],x[1],null,null]):null);
  if(ser)saveSeries(r,ser);
  S.runs.push(r);
  if(ok&&!DEMO&&window.Cloud)Cloud.saveRoute(r.id,g.route).catch(e=>console.warn('경로 저장',e));
  runWX(r,ok?g.route[0]:null);
  return r;
}
/* 안드로이드 앱(구리네 러닝) 연결 */
if(window.GuriApp){window.addEventListener('error',e=>{try{flash('오류: '+(e.message||'')+' ('+(e.lineno||'')+')')}catch(x){}});window.addEventListener('unhandledrejection',e=>{const m=String(e.reason&&(e.reason.message||e.reason)||'');if(!/network|fetch|Failed to/i.test(m))try{flash('오류: '+m.slice(0,120))}catch(x){}})}
const NATIVE=window.GuriApp||null;
let hcState='',syncBusy=false,lastSync=0;
function nativeSync(force){if(!NATIVE||!S||DEMO)return;if(!window.Cloud||Cloud.status!=='ready')return;if(syncBusy||(!force&&Date.now()-lastSync<20000))return;syncBusy=true;lastSync=Date.now();try{NATIVE.sync(JSON.stringify(S.runs.filter(r=>r.hc).map(r=>r.hc)))}catch(e){syncBusy=false}}
window.guriNative=(type,p)=>{
  if(type==='token'){Cloud.loginToken(p).catch(e=>{const m=$('#lmsg');if(m)m.textContent='로그인하지 못했어요: '+(e.code||e.message)})}
  else if(type==='signinError'){const m=$('#lmsg');if(m&&p)m.textContent='로그인하지 못했어요: '+p}
  else if(type==='runs'){syncBusy=false;let a=[];try{a=JSON.parse(p)}catch(e){}if(a.length)addGpxRuns(a,false)}
  else if(type==='health'){const was=hcState;hcState=p;if(p!=='ok'&&p!=='more')syncBusy=false;if(was!==p&&S&&S.tab==='home'&&!S.modal)render()}
  else if(type==='syncError'){syncBusy=false;flash('워치 기록을 읽지 못했어요: '+p)}
  else if(type==='resume'){nativeSync(false)}
  else if(type==='saved'){const t=$('#toast');if(t)t.textContent=p==='ok'?'갤러리(구리네 러닝 앨범)에 저장했어요.':'저장하지 못했어요.'}
};
window.guriBack=()=>{if(!S)return false;if(S.modal){S.modal=null;render();return true}if(S.tab!=='home'){S.tab='home';render();return true}return false};
function hcBanner(){if(!NATIVE||!hcState||hcState==='ok')return '';
  if(hcState==='more')return `<section class="card"><div class="ttl"><h2>케이던스·고도도 가져올까요?</h2></div><p class="lbl" style="margin:6px 0 10px">걸음 수·케이던스·고도 권한을 켜면 기록 화면에 같이 나와요.</p><div class="acts"><button class="btn ghost" data-a="hcperm">권한 추가</button></div></section>`;
  const msg=hcState==='install'?['헬스 커넥트가 필요해요','설치하면 워치 러닝 기록이 자동으로 들어와요.','hcinst','설치하기']:hcState==='unavailable'?['헬스 커넥트를 쓸 수 없는 폰이에요','기록은 캘린더에서 직접 올려 주세요.','','']:['워치 기록 연결','권한을 허용하면 러닝 기록이 앱을 열 때마다 자동으로 들어와요.','hcperm','허용하기'];
  return `<section class="card" style="border-color:var(--acc)"><div class="ttl"><h2>${msg[0]}</h2></div><p class="lbl" style="margin:6px 0 10px">${msg[1]}</p>${msg[2]?`<div class="acts"><button class="btn pri" data-a="${msg[2]}">${msg[3]}</button></div>`:''}</section>`}
async function blobB64(b){const buf=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=0x8000)s+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));return btoa(s)}
let imported=false;
async function importShared(){
  if(imported||!('caches' in window))return;imported=true;
  let c;try{c=await caches.open('guri-share')}catch(e){return}
  const ks=await c.keys();if(!ks.length){if(/shared=1/.test(location.search))history.replaceState(null,'',location.pathname);return}
  const txts=[];
  for(const k of ks){try{const res=await c.match(k);txts.push(await res.text())}catch(e){console.warn('공유 기록',e)}await c.delete(k)}
  history.replaceState(null,'',location.pathname);
  addGpxRuns(txts,true);
}
function addGpxRuns(txts,loud){
  const added=[];let dup=0;
  for(const t of txts){try{const r=runFromGpx(t);if(r==='dup')dup++;else if(r)added.push(r)}catch(e){console.warn('기록',e)}}
  if(added.length){const last=added.slice().sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time))[0];S.tab='cal';S.modal={k:'runv',id:last.id};store();render();added.forEach((r,i)=>setTimeout(()=>askCoach(r),i*2500));const mine=S.runs.filter(x=>x.who===S.me).length,nk=(S.nk[S.me]||[])[0];if(!nk||mine%3===0)setTimeout(()=>askNick(S.me),4000)}
  if(added.length||loud)flash(added.length?`워치 기록 ${added.length}개를 저장했어요.${dup?` (이미 있는 ${dup}개는 건너뜀)`:''}`:dup?'이미 저장된 기록이에요.':'기록을 읽지 못했어요.');
}
function flash(msg){const d=document.createElement('div');d.textContent=msg;d.style.cssText='position:fixed;left:50%;bottom:92px;transform:translateX(-50%);background:#1c1c20;color:#fff;border:1px solid #ff6b1a;border-radius:12px;padding:10px 14px;font-size:13px;z-index:999;max-width:86vw;text-align:center';document.body.appendChild(d);setTimeout(()=>d.remove(),4200)}

app.addEventListener('input',e=>{if(e.target.id==='pd'||e.target.id==='pt'){const b=document.getElementById('pwxbox'),d=document.getElementById('pd'),t=document.getElementById('pt');if(b&&d&&t)b.innerHTML=planWxHtml(d.value,t.value||'20:00')}});
app.addEventListener('change',e=>{
  if(e.target.id==='rshoe'){const r=S.runs.find(x=>x.id===e.target.dataset.id);if(r){r.shoe=e.target.value;store();render()}return}
  const f=e.target.files?.[0];if(!f)return;
  if(e.target.id==='gpx'){if(f.size>20e6){S.pend={err:'파일이 너무 커요.'};return render()}f.text().then(t=>{try{S.pend=/<gpx[\s>]/i.test(t)?parseGpx(t):{err:'GPX 파일이 아니에요. 삼성 헬스에서 내보낸 .gpx 파일을 골라 주세요.'}}catch(err){S.pend={err:'GPX 파일을 읽지 못했어요.'}}render()})}
  if(e.target.id==='ph'){const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{photo=im;photoId++;render()};im.onerror=()=>{$('#toast').textContent='사진을 열지 못했어요.'};im.src=u}
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b)return;
  const a=b.dataset.a,id=b.dataset.id;
  if(a==='save'){
    if(!cardBlob)return;const t=$('#toast'),name=`오운완 ${S.ow?.d||TODAY}.jpg`;
    if(NATIVE){t.textContent='저장하는 중…';NATIVE.saveImage(await blobB64(cardBlob),name.replace(/ /g,'_'));return}
    const u=URL.createObjectURL(cardBlob),l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);t.textContent='다운로드 폴더(갤러리)에 저장했어요.';return;
  }
  if(a==='share'){
    if(!cardBlob)return;if(NATIVE){NATIVE.shareImage(await blobB64(cardBlob),`오운완_${S.ow?.d||TODAY}.jpg`);return}
    const t=$('#toast'),f=new File([cardBlob],`오운완 ${S.ow?.d||TODAY}.jpg`,{type:'image/jpeg'});
    try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'오운완'});t.textContent='공유했어요.'}else t.textContent='이 기기에서는 공유가 안 돼요. 저장 버튼을 써 주세요.'}catch(e){if(e.name!=='AbortError')t.textContent='공유하지 못했어요.'}
    return;
  }
  if(a==='logout'){if(window.Cloud)Cloud.logout();if(NATIVE)NATIVE.signOut();S.modal=null;return}
  if(a==='rvtab'){S.rvTab=b.dataset.t;render();return}
  if(a==='hcperm'){if(NATIVE)NATIVE.requestHealth();return}
  if(a==='hcinst'){if(NATIVE)NATIVE.installHealth();return}
  if(a==='hcsync'){if(NATIVE){NATIVE.forgetSynced();S.modal=null;render();flash('워치 기록을 다시 확인하고 있어요.');nativeSync(true)}return}
  if(a==='login'&&NATIVE){const m=$('#lmsg');if(m)m.textContent='';NATIVE.signIn();return}
  if(a==='login'){if(window.Cloud)Cloud.login().catch(e=>{const m=$('#lmsg');if(m)m.textContent='로그인하지 못했어요: '+(e.code||e.message)});return}
  if(a==='coach'){askCoach(S.runs.find(x=>x.id===id));return}
  if(a==='airec'){if(S.recing==null)askRec(+b.dataset.i);return}
  if(a==='ainick'){if(S.nicking==null)askNick(+b.dataset.i);return}
  if(a==='aireport'){if(S.reporting==null)askReport(+b.dataset.i);return}
  if(a==='bg'){if(e.target!==b)return;S.modal=null;S.pend=null}
  else if(a==='me')S.modal={k:'acct'};
  else if(a==='tab'){S.tab=b.dataset.t;S.modal=null;S.mEdit=false;scrollTo(0,0)}
  else if(a==='close'){S.modal=null;S.pend=null}
  else if(a==='mon')S.mon+=+b.dataset.v;
  else if(a==='chs')S.chSeg=b.dataset.v;
  else if(a==='twho'||a==='tWho')S.tWho=+b.dataset.v;
  else if(a==='cWho')S.cWho=+b.dataset.v;
  else if(a==='mmedit')S.mmEdit=!S.mmEdit;
  else if(a==='gomis'){S.tab='ch';S.chSeg='w';scrollTo(0,0)}
  else if(a==='owtag'){S.owTag=S.owTag||['title','title'];S.owTag[+b.dataset.w]=b.dataset.v}
  else if(a==='equip'){S.equip[S.me]=S.equip[S.me]===id?null:id}
  else if(a==='medit')S.mEdit=!S.mEdit;
  else if(a==='mstep'||a==='mshuf'){
    const g=b.dataset.g,i=+b.dataset.i,list=g==='t'?cfg(wkStart(TODAY)).team:g==='mt'?cfgM(TODAY.slice(0,7)).team:cfg(wkStart(TODAY)).per[+g],D=g==='t'||g==='mt'?MDEF:PDEF,mm=list[i],mul=g==='mt'?4:1;
    if(a==='mstep'){const d=D[mm.t];mm.n=Math.max(d.min,mm.n+ +b.dataset.v*d.step)}
    else{const used=list.map(x=>x.t),pool=Object.keys(D).filter(k=>!used.includes(k));const k=pool[Math.random()*pool.length|0],d=D[k];list[i]={t:k,n:d.def[Math.random()*d.def.length|0]*mul}}
  }
  else if(a==='day'){S.modal={k:'day',d:b.dataset.d};S.pend=null}
  else if(a==='runv')S.modal={k:'runv',id};
  else if(a==='owd'){S.ow={d:b.dataset.d,m:null};photo=null;photoId++}
  else if(a==='owm'){S.ow.m=b.dataset.v}
  else if(a==='fmt'){S.fmt=b.dataset.v}
  else if(a==='owpos'){S.owPos=b.dataset.v}
  else if(a==='nophoto'){photo=null;photoId++}
  else if(a==='addplan')S.modal={k:'plan',d:b.dataset.d||TODAY};
  else if(a==='addrun'){S.modal={k:'run',d:b.dataset.d||TODAY};S.pend=null}
  else if(a==='goal')S.modal={k:'goal'};
  else if(a==='addshoe')S.modal={k:'shoe'};
  else if(a==='sedit'){S.sdelArm=null;S.modal={k:'shoe',id}}
  else if(a==='sdel'){if(S.sdelArm!==id){S.sdelArm=id}else{const s=S.shoes.find(x=>x.id===id);S.shoes=S.shoes.filter(x=>x.id!==id);S.runs.forEach(r=>{if(r.shoe===id)r.shoe=''});if(s&&s.def){const n=S.shoes.find(x=>x.who===s.who&&!x.ret);if(n)n.def=true}S.sdelArm=null;S.modal=null;flash('러닝화를 삭제했어요.')}}
  else if(a==='sdef'){const s=S.shoes.find(x=>x.id===id);if(s)S.shoes.forEach(x=>{if(x.who===s.who)x.def=x.id===s.id})}
  else if(a==='sret'){const s=S.shoes.find(x=>x.id===id);if(s){s.ret=!s.ret;if(s.ret&&s.def){s.def=false;const n=S.shoes.find(x=>x.who===s.who&&!x.ret);if(n)n.def=true}}}
  else if(a==='re'){const p=S.plans.find(x=>x.id===id);if(p)p.re[S.me]=p.re[S.me]===b.dataset.v?null:b.dataset.v}
  else if(a==='like'){const r=S.runs.find(x=>x.id===id);if(r){const i=r.likes.indexOf(S.me);i<0?r.likes.push(S.me):r.likes.splice(i,1)}}
  else if(a==='delplan')S.plans=S.plans.filter(x=>x.id!==id);
  else if(a==='delrun'){const r=S.runs.find(x=>x.id===id);if(!DEMO&&window.Cloud)Cloud.delRoute(id);S.runs=S.runs.filter(x=>x.id!==id);S.modal=r?{k:'day',d:r.date}:null}
  else return;
  store();render();
});
document.addEventListener('submit',e=>{
  const f=e.target.closest('form[data-f]');if(!f)return;e.preventDefault();
  const v=Object.fromEntries(new FormData(f)),k=f.dataset.f;
  if(k==='cm'){const t=(v.t||'').trim();if(!t)return;const o=(f.dataset.k==='plan'?S.plans:S.runs).find(x=>x.id===f.dataset.id);if(o)o.cm.push({w:S.me,t})}
  else if(k==='plan'){S.plans.push({id:uid(),date:v.date,time:v.time,km:+v.km,kind:v.kind,who:S.me,memo:v.memo.trim(),re:{[S.me]:'up',[1-S.me]:null},cm:[]});S.modal={k:'day',d:v.date}}
  else if(k==='maxhr'){const n=Math.round(+v.v||0);if(n>=120&&n<=230){S.maxhr={...(S.maxhr||{}),[S.me]:n}}S.modal=null;flash('최대 심박수를 저장했어요.')}
  else if(k==='goal'){S.mgoal[TODAY.slice(0,7)]={km:Math.max(1,+v.km||100),half:v.half.trim(),full:v.full.trim()};S.modal=null}
  else if(k==='shoe'&&f.dataset.id){const s=S.shoes.find(x=>x.id===f.dataset.id);if(s){s.name=v.name.trim()||s.name;s.goal=Math.max(100,+v.goal||s.goal);s.base=Math.max(0,+v.base||0);if(!s.ret){if(v.def){S.shoes.forEach(x=>{if(x.who===s.who)x.def=x.id===s.id})}else if(s.def){s.def=false;const n=S.shoes.find(x=>x.who===s.who&&!x.ret&&x.id!==s.id);if(n)n.def=true;else s.def=true}}}S.modal=null}
  else if(k==='shoe'){const s={id:uid(),who:S.me,name:v.name.trim(),goal:Math.max(100,+v.goal||600),base:Math.max(0,+v.base||0),def:!!v.def,ret:false};if(s.def||!defShoe(S.me)){S.shoes.forEach(x=>{if(x.who===S.me)x.def=false});s.def=true}S.shoes.push(s);S.modal=null}
  else if(k==='run'){const p=S.pend&&!S.pend.err?S.pend:null,ds=defShoe(S.me),r={id:uid(),who:S.me,date:v.date,time:v.time||'00:00',km:+v.km,sec:Math.round(+v.min*60),hr:+v.hr||(p?p.hr:0),kcal:Math.round(+v.km*68),thumb:p?p.thumb:null,splits:p?p.splits:[],likes:[],cm:[],src:p?'gpx':'manual',wx:null,shoe:ds?ds.id:''};
    if(p){r.splitHr=p.splitHr;r.splitLast=p.splitLast;r.hrMax=p.hrMax;if(p.cad)r.cad=p.cad;if(p.elev)r.elev=p.elev;if(Object.keys(p.hrb||{}).length)r.hrb=p.hrb;if(p.series&&p.series.length)saveSeries(r,p.series)}
    S.runs.push(r);S.pend=null;S.modal={k:'runv',id:r.id};store();
    if(p&&!DEMO&&window.Cloud)Cloud.saveRoute(r.id,p.route).catch(e=>console.warn('경로 저장',e));
    runWX(r,p?p.route[0]:null);askCoach(r);try{render()}catch(e){console.error(e)}
    const mine=S.runs.filter(x=>x.who===S.me).length,last=(S.nk[S.me]||[])[0];if(!last||mine%3===0)setTimeout(()=>askNick(S.me),4000);return}
  store();render();
});

let GATE='';
const UI={me:0,tab:'home',modal:null,mon:0,pend:null,fmt:'feed',ow:null,chSeg:'w',tWho:0,cWho:0,mEdit:false,mmEdit:false};
function gate(st){
  if(st==='ready'||DEMO)return '';
  if(st==='signedOut')return `<section class="card" style="text-align:center;padding:28px 18px;margin-top:30px"><div style="display:flex;justify-content:center"><svg style="width:70px;height:72px"><use href="#rc0"/></svg><svg style="width:70px;height:72px;margin-left:-10px"><use href="#rc1"/></svg></div><h2 style="font-size:22px;margin:10px 0 6px">구리네 <span style="color:var(--acc)">러닝</span></h2><p class="lbl">구리네 냉장고와 같은 구글 계정으로 들어와요.</p><div class="acts"><button class="btn pri" data-a="login">구글로 로그인</button></div><p class="lbl" id="lmsg" style="margin-top:10px"></p></section>`;
  if(st==='pending')return `<section class="card" style="text-align:center;padding:28px 18px;margin-top:30px"><h2 style="font-size:20px">승인 기다리는 중</h2><p class="lbl" style="margin:10px 0">구리네 냉장고의 👪 가족 관리에서 승인되면 바로 열려요.</p><div class="acts"><button class="btn ghost" data-a="logout">다른 계정으로 로그인</button></div></section>`;
  if(st==='error')return `<section class="card"><h2>연결에 문제가 있어요</h2><p class="lbl">${esc(Cloud.error||'')}</p></section>`;
  return `<section class="card" style="text-align:center;padding:40px 18px;margin-top:30px"><p class="lbl">불러오는 중…</p></section>`;
}
function startApp(){
  if(S)return;
  S={...UI,...(load()||blank())};fixData();
  if(DEMO){S={...UI,...sample()};fixData();S.me=0;S.runs.forEach(r=>{r.thumb=r.route})}
  else if(window.Cloud&&Cloud.status==='ready'){S.me=Cloud.isAdmin?0:1;S.tWho=S.cWho=S.me}
  GATE=DEMO?'':window.Cloud?gate(Cloud.status):'<section class="card" style="text-align:center;padding:30px 18px;margin-top:30px"><h2>연결하지 못했어요</h2><p class="lbl" style="margin-top:8px">인터넷 연결을 확인하고 다시 열어 주세요.</p></section>';
  render();loadWX();
  if(DEMO)setTimeout(importShared,300);
  if(DEMO||!window.Cloud)return;
  Cloud.on((type,data)=>{
    if(type==='status'){S.me=Cloud.isAdmin?0:1;S.tWho=S.cWho=S.me;GATE=gate(Cloud.status);render()}
    if(type==='state'){
      if(data){DK.forEach(k=>{if(data[k]!==undefined)S[k]=data[k]})}else{Object.assign(S,blank());Cloud.push(dataOf())}
      fixData();try{localStorage.setItem(LS,JSON.stringify(dataOf()))}catch(e){}
      if(Cloud.status==='ready'){setTimeout(importShared,300);setTimeout(()=>nativeSync(false),800)}
      const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&app.contains(a)){a.addEventListener('blur',()=>render(),{once:true})}else render();
    }
  });
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(e=>console.warn('sw',e));
if(window.Cloud||DEMO)startApp();else{window.addEventListener('cloud-ready',startApp,{once:true});setTimeout(()=>{if(!S)startApp()},8000)}

}
