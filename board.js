/* 電子白板寫字工具（六上自然教材共用）
   用法：頁面 </body> 前加 <script src="board.js"></script>。
   頁面需有 header、main、#tabs（分頁鈕，data-p 對應 .page 的 id）。
   同一分頁裡有步驟、各步驟要分開保存筆跡時，在步驟鈕的外層加 data-ink-sub。 */
(()=>{
const PENS={red:['紅筆','#D3281C'],blue:['藍筆','#1457B8'],black:['黑筆','#111']};
const ic=(d,c='currentColor')=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const pen=c=>ic(`<path d="M4 20l1.2-5L16 4.2a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8L9 18.8 4 20z" fill="${c}" stroke="${c}"/>`);
const css=document.createElement('style');
css.textContent=`
#bdBar,#bdInk{display:none}
@media (min-width:821px){
  body.bd main{height:calc(100% - 5.8rem)}
  body.bd #bdInk{display:block; position:fixed; z-index:20; touch-action:none; pointer-events:none}
  body.bd.bd-write #bdInk{pointer-events:auto; cursor:crosshair}
  body.bd #bdBar{display:flex; position:fixed; z-index:30; left:0; right:0; bottom:0; height:3.1rem; align-items:center; justify-content:space-between;
    gap:.5rem; padding:0 .6rem; background:#E9E4D6; border-top:2px solid #CFC8B6}
  body.bd-off main{height:calc(100% - 2.7rem)} body.bd-off #bdBar,body.bd-off #bdInk{display:none}
  #bdBar .g{display:flex; gap:.35rem}
  #bdBar button{display:flex; align-items:center; justify-content:center; gap:.25rem; height:2.5rem; min-width:3.6rem; padding:0 .6rem; border:2px solid #BDB5A1;
    border-radius:12px; background:#fff; color:#1F2933; font-size:.9rem; font-weight:800; white-space:nowrap; touch-action:manipulation}
  #bdBar button svg{width:1.3rem; height:1.3rem; flex:none}
  @media (max-width:1340px){#bdBar button,#bdBar .pg{flex-direction:column; gap:0; min-width:3.5rem; padding:0 .3rem; font-size:.72rem; line-height:1.2}
    #bdBar button svg{width:1.15rem; height:1.15rem}}
  #bdBar button.on{background:#1F2933; border-color:#1F2933; color:#fff}
  #bdBar button.on[data-pen] svg{background:#fff; border-radius:6px; padding:.1rem}
  #bdBar button:active{background:#F6D38A; color:#1F2933}
  #bdBar button:disabled{opacity:.35}
  #bdBar .pg{background:#1D4F91; border-color:#1D4F91; color:#fff; min-width:5.6rem}
  /* 觸控按鈕加大 */
  body.bd main button{min-height:2.3rem; touch-action:manipulation}
  body.bd main .seg button{padding-left:.9rem; padding-right:.9rem}
  body.bd main button:active{background:#F6D38A; color:#1F2933}
}`;
document.head.appendChild(css);
const bar=document.createElement('div');bar.id='bdBar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','白板工具');
bar.innerHTML=`<button class="pg" data-a="prev">${ic('<path d="M15 5l-7 7 7 7"/>')}上一頁</button>
<div class="g"><button data-a="point" class="on">${ic('<path d="M6 3l12 9-5.5 1L16 20l-3 1.3-3.2-7L6 18z"/>')}點選</button>
${Object.entries(PENS).map(([k,v])=>`<button data-a="pen" data-pen="${k}">${pen(v[1])}${v[0]}</button>`).join('')}
<button data-a="erase">${ic('<path d="M8 20h12M5 15l9-10 6 5.5L11.5 20H8z"/>')}擦掉</button></div>
<div class="g"><button data-a="undo">${ic('<path d="M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10H9"/>')}復原</button>
<button data-a="clear">${ic('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>')}清除本頁</button>
<button data-a="full">${ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}全螢幕</button></div>
<button class="pg" data-a="next">下一頁${ic('<path d="M9 5l7 7-7 7"/>')}</button>`;
const cv=document.createElement('canvas');cv.id='bdInk';
document.body.append(cv,bar);document.body.classList.add('bd');
const g=cv.getContext('2d'),main=document.querySelector('main'),B=a=>bar.querySelector(`[data-a=${a}]`);
if(!document.fullscreenEnabled)B('full').hidden=true,B('full').style.display='none';
/* ink[頁]=筆畫陣列；hist[頁]=可復原的舊狀態 */
const ink={},hist={};let mode='point',color='red',W=0,H=0;
const tabs=()=>[...document.querySelectorAll('#tabs button:not(.home)')]; /* 「回首頁」不算在上一頁、下一頁裡 */
const key=()=>{const p=document.querySelector('.page.on');const s=p&&p.querySelector('[data-ink-sub] .on');return (p?p.id:'')+(s?'/'+s.textContent.trim():'')};
const cur=()=>ink[key()]||(ink[key()]=[]);
const save=()=>{const k=key();(hist[k]=hist[k]||[]).push(cur().slice());if(hist[k].length>60)hist[k].shift()};
const lw=()=>Math.max(4,H/130);
function seg(s,i){const a=s.p[Math.max(0,i-1)],b=s.p[i];g.strokeStyle=PENS[s.c][1];g.lineWidth=lw();g.lineCap=g.lineJoin='round';
  g.beginPath();g.moveTo(a[0]*W,a[1]*H);g.lineTo(b[0]*W+.01,b[1]*H);g.stroke()}
function paint(){g.clearRect(0,0,W,H);cur().forEach(s=>s.p.forEach((_,i)=>seg(s,i)));
  B('undo').disabled=!(hist[key()]||[]).length;B('clear').disabled=!cur().length;
  const t=tabs(),i=t.findIndex(b=>b.classList.contains('on'));B('prev').disabled=i<=0;B('next').disabled=i>=t.length-1}
function fit(){document.body.classList.toggle('bd-off',!!document.querySelector('.page.on iframe'));
  const r=main.getBoundingClientRect(),d=devicePixelRatio||1;W=r.width;H=r.height;if(!W||!H)return;
  Object.assign(cv.style,{left:r.left+'px',top:r.top+'px',width:W+'px',height:H+'px'});cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);paint()}
function setMode(m,c){mode=m;if(c)color=c;document.body.classList.toggle('bd-write',m!=='point');
  bar.querySelectorAll('[data-a=point],[data-a=pen],[data-a=erase]').forEach(b=>b.classList.toggle('on',b.dataset.a===m&&(m!=='pen'||b.dataset.pen===color)))}
/* 手指放開就動作，不等 click（剛寫完馬上點，瀏覽器可能吃掉 click）；鍵盤操作仍走 click */
let dn=null;
bar.addEventListener('pointerdown',e=>{dn=e.target.closest('button')});
bar.addEventListener('pointerup',e=>{const u=document.elementFromPoint(e.clientX,e.clientY),b=u&&u.closest('#bdBar button');if(b&&b===dn)act(b);dn=null});
bar.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&e.detail===0)act(b)});
/* 上方分頁鈕同理：觸控放開就換頁（之後若又補來 click，重複換到同一頁沒有影響） */
let tn=null;const tab=e=>e.target.closest&&e.target.closest('#tabs button');
document.addEventListener('pointerdown',e=>{tn=e.pointerType==='mouse'?null:tab(e)});
document.addEventListener('pointerup',e=>{const u=document.elementFromPoint(e.clientX,e.clientY);if(tn&&u&&tn.contains(u))tn.click();tn=null});
function act(b){if(b.disabled)return;const a=b.dataset.a,k=key();
  if(a==='point'||a==='erase')setMode(a);
  if(a==='pen')setMode('pen',b.dataset.pen);
  if(a==='undo'&&(hist[k]||[]).length){ink[k]=hist[k].pop();paint()}
  if(a==='clear'&&cur().length){save();ink[k]=[];paint()}
  if(a==='full')document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});
  if(a==='prev'||a==='next'){const t=tabs(),i=t.findIndex(x=>x.classList.contains('on')),n=t[i+(a==='next'?1:-1)];if(n)n.click()}}
/* 書寫：每根手指或筆各自一筆，可以兩個人同時寫 */
const live=new Map();
const at=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/W,(e.clientY-r.top)/H]};
const near=(p,a,b,d)=>{const x=(p[0]-a[0])*W,y=(p[1]-a[1])*H,u=(b[0]-a[0])*W,v=(b[1]-a[1])*H,l=u*u+v*v,t=l?Math.max(0,Math.min(1,(x*u+y*v)/l)):0;return Math.hypot(x-t*u,y-t*v)<d};
function rub(l,p){const k=key(),q=l.last,left=cur().filter(s=>!s.p.some((b,i)=>near(p,s.p[Math.max(0,i-1)],b,H/28)||near(b,q,p,H/28)));l.last=p;
  if(left.length!==cur().length){if(!l.saved){save();l.saved=true}ink[k]=left;paint()}}
cv.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}
  const p=at(e),l={x:e.clientX,y:e.clientY,t:performance.now(),far:false,last:p,mode};
  if(mode==='pen'){l.s={c:color,p:[p]}}live.set(e.pointerId,l)});
cv.addEventListener('pointermove',e=>{const l=live.get(e.pointerId);if(!l)return;e.preventDefault();
  if(!l.far&&Math.hypot(e.clientX-l.x,e.clientY-l.y)>7){l.far=true;if(l.s){save();cur().push(l.s);seg(l.s,0);l.on=true}}
  const ev=e.getCoalescedEvents?e.getCoalescedEvents():[];
  (ev.length?ev:[e]).forEach(c=>{const p=at(c);if(l.s){l.s.p.push(p);if(l.on)seg(l.s,l.s.p.length-1)}else if(l.far)rub(l,p)})});
const HIT='button,a,.blank,input,select,summary,[role=button],[tabindex]:not([tabindex="-1"])';
function end(e){const l=live.get(e.pointerId);if(!l)return;live.delete(e.pointerId);
  if(e.type==='pointercancel'){if(l.on)paint();return}
  if(!l.far){cv.style.pointerEvents='none';const t=document.elementFromPoint(l.x,l.y);cv.style.pointerEvents='';
    const h=t&&t.closest(HIT);if(h&&main.contains(h)&&performance.now()-l.t<600){/* 拖曳卡片是用「按下」選取的，補送按下與放開 */
      if(h.matches('.chip'))['pointerdown','pointerup'].forEach(n=>h.dispatchEvent(new PointerEvent(n,{bubbles:true,cancelable:true,pointerId:e.pointerId,clientX:l.x,clientY:l.y})));
      h.click?h.click():h.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));return}
    if(l.s){save();cur().push(l.s)}else rub(l,l.last)}
  paint()}
cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
cv.addEventListener('contextmenu',e=>e.preventDefault());
/* 內容放不下時把該頁稍微縮小（最多縮到 0.8），避免上課要捲動；手機版不縮 */
const over=p=>main.scrollHeight>main.clientHeight+1||[...p.querySelectorAll('.panel')].some(e=>e.offsetParent&&e.scrollHeight>e.clientHeight+3);
function squeeze(reset){const p=document.querySelector('.page.on');if(!p)return;const wide=innerWidth>820&&!document.body.classList.contains('bd-off');
  let z=reset||!wide?1:+p.style.zoom||1;p.style.zoom=z===1?'':z;if(!wide)return;
  while(z>.8&&over(p)){z=Math.round((z-.02)*100)/100;p.style.zoom=z}}
document.addEventListener('click',e=>{const t=e.target.closest('#tabs,[data-ink-sub]');if(t)fit();squeeze(!!t)});
const refit=()=>{fit();squeeze(true)};
new ResizeObserver(refit).observe(main);addEventListener('resize',refit);addEventListener('load',refit);
refit();
})();
