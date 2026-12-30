"use strict";
const $=id=>document.getElementById(id), all=(s,root=document)=>[...root.querySelectorAll(s)];
const paths={
 shuffle:'<path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2.5 0 4-2 5-3.6m4-5C15.5 7 16.5 6 18 6h3m-3-3 3 3-3 3"/>',
 fringe:'<circle cx="9" cy="12" r="7"/><circle cx="15" cy="12" r="7"/>',
 leak:'<path d="M4 4h16v16H4zM4 10a10 10 0 0 1 10 10M4 14a6 6 0 0 1 6 6M4 6a14 14 0 0 1 14 14"/>',
 scratches:'<path d="M6 3l-1 9m1 4v4M11 7l-1 14m7-18v12m1 2v1M21 8v3"/>',
 dust:'<circle cx="7" cy="7" r="2"/><circle cx="14" cy="15" r="2.5"/><path stroke-width="2.3" d="M5 15h.1M9 19h.1M16 6h.1M20 11h.1M11 10h.1M19 19h.1"/>',
 instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.3" cy="6.8" r=".85" fill="currentColor"/>',
 circled:'<circle cx="12" cy="12" r="9.5"/><path d="m7.5 12 3 3 6-6"/>',
 plus:'<path d="M12 3v18M3 12h18"/>',
 drop:'<path d="M12 2c-3 5-7 8-7 13a7 7 0 0 0 14 0c0-5-4-8-7-13Zm-3 12q-.3 3 3 4"/>',
 grain:'<path stroke-width="3" d="M5 5h.1M12 5h.1M19 5h.1M5 12h.1M12 12h.1M19 12h.1M5 19h.1M12 19h.1M19 19h.1"/>',
 temp:'<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0ZM12 9v9"/><circle cx="12" cy="17" r="1"/>',
 curve:'<path d="M3 18l6-7 5 3 7-9"/><circle cx="9" cy="11" r="1.3"/><circle cx="14" cy="14" r="1.3"/>',
 motion:'<path d="M3 7h9M7 11h8M3 15h9M11 19h5M15 6l6 6-6 5"/>',
 shade:'<path d="M4 16a4 4 0 1 1 2-7 6 6 0 0 1 11 1 3 3 0 0 1 1 6ZM6 20h12"/>',
 ring:'<circle cx="12" cy="12" r="8.6"/>',
 switch:'<path d="M5 7a8 8 0 1 1-1 8M5 2v5h5"/>',
 mark:'<path fill="currentColor" stroke-width="1.1" d="M10 6c1.2 5.2 2.8 6.8 8 8-5.2 1.2-6.8 2.8-8 8-1.2-5.2-2.8-6.8-8-8 5.2-1.2 6.8-2.8 8-8ZM18 1l1.6 3.5L23 6l-3.4 1.6L18 11l-1.6-3.4L13 6l3.4-1.5ZM5 2l.9 2.1L8 5l-2.1.9L5 8l-.9-2.1L2 5l2.1-.9Z"/>',
 camera:'<path d="M8 5.8 9.5 3.5h5L16 6h3.5A2.5 2.5 0 0 1 22 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17.5v-9A2.5 2.5 0 0 1 4.5 6Z"/><circle cx="12" cy="13" r="4.1"/>',
 gallery:'<rect x="6" y="3" width="15" height="15" rx="3"/><path d="M3 7v11q0 3 3 3h11M6 15l5-5 3.5 3.5L17 11l4 4"/><circle cx="16.4" cy="7" r="1" fill="currentColor"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 17 8 12 13 17 16 14 21 19"/><circle cx="15.2" cy="8.4" r="1.8"/>',
 upload:'<path d="M12 16V3m-5 5 5-5 5 5M3 14v4q0 3 3 3h12q3 0 3-3v-4"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M3 15v3q0 3 3 3h12q3 0 3-3v-3"/>',
 settings:'<circle cx="12" cy="12" r="3.3"/><path d="m9.6 3 .5-1h3.8l.9 2.4 2 .9 2.5-1 2 3.5-1.8 2 .2 3.1 2.2 1.6-1.6 3.7-2.7-.2-2.4 1.8-.6 2.2H9.8l-.7-2.3L6.7 18l-2.8.2-1.7-3.7 2.1-1.8.2-3-1.8-2 2-3.5 2.5 1 2-.8Z"/>',
 grid:'<rect x="3" y="3" width="18" height="18" rx="2.2"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/>',
 expand:'<path d="M8.5 3H3v5.5m12.5-5.5H21v5.5M3 15.5V21h5.5m7 0H21v-5.5"/>',
 shrink:'<path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>',
 down:'<path d="m6 9 6 6 6-6"/>',right:'<path d="m9 6 6 6-6 6"/>',
 spark:'<path stroke-width="1.2" fill="currentColor" d="M10 4.5C11.8 11.3 12.6 12 19 13.5 12.9 15.1 11.3 16 10 22 8.3 15.8 7.3 15 1 13.5 7.4 11.8 8.4 11 10 4.5ZM18.6 1 20 4.5 23 5.7 20 7 18.6 10 17.5 7 14 5.7l3.5-1.2Z"/>',
 draw:'<path d="M5 2v14a3 3 0 0 0 3 3h14M2 5h14a3 3 0 0 1 3 3v14M10 14 21 3"/>',
 pose:'<circle cx="12" cy="4.5" r="2.1"/><path d="M5 3v2c0 2 2.6 4 5 4h4.5L19 14m-9-5v6l-2 6m6-12v6l2 6M10 14h4"/>',
 sliders:'<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
 film:'<circle cx="12" cy="8" r="5.5"/><circle cx="8" cy="15" r="5.5"/><circle cx="16" cy="15" r="5.5"/>',
 sun:'<circle cx="12" cy="12" r="4.3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
 timer:'<path d="M12 3a9 9 0 1 1-7.7 4.3M12 6v6L6 3"/><circle cx="12" cy="12" r=".8"/>',
 flashOff:'<path d="M3 3l18 18M9 5l2-3h5l-2 7h5l-2 4M7 9l-3 5h6l-1 8 5-6"/>',
 flash:'<path d="m11 2-8 12h7l-1 8L21 9h-7l2-7Z"/>',
 aperture:'<circle cx="12" cy="12" r="10"/><path d="m14.3 8 5.2 9M9.7 8h10.6M7.4 12 12.8 2.5M9.7 16 4.4 7m9.9 9H4m12.6-4-5.3 9.5"/>',
 more:'<g fill="currentColor" stroke="none"><circle cx="4.5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19.5" cy="12" r="2"/></g>',
 compare:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18m0-18a9 9 0 0 0 0 18Z" fill="currentColor"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',reset:'<path d="M4.5 8A8.5 8.5 0 1 1 4 15m0-12v6h6"/>',
 flip:'<path d="M3 6h4l2-3h6l2 3h4v14H3ZM8 12a4 4 0 0 1 7-2l1 1m0-3v3h-3m3 3a4 4 0 0 1-7 2l-1-1m0 3v-3h3"/>',
 undo:'<path d="M9 5 3 11l6 6v-4c6 0 9 .3 12 6 0-9-5-10-12-10Z"/>',
 redo:'<path d="m15 5 6 6-6 6v-4c-6 0-9 .3-12 6 0-9 5-10 12-10Z"/>',
 check:'<path d="m4 12 5 5L20 5"/>',trash:'<path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/>',
 frame:'<rect x="3" y="5" width="18" height="14" rx="2"/>', portrait:'<rect x="5" y="3" width="14" height="18" rx="2"/>',
 target:'<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
 play:'<path d="m7 4 12 8-12 8Z" fill="currentColor"/>'
};
$('icons').innerHTML=Object.entries(paths).map(([key,d])=>'<symbol id="i-'+key+'" viewBox="0 0 24 24">'+d+'</symbol>').join('');
const icon=(name,size=21)=>'<svg width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
all('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)));
all('.options button').forEach(b=>b.insertAdjacentHTML('beforeend',icon('right',17)));
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const cv=(w,h)=>{const a=document.createElement('canvas');a.width=Math.max(1,Math.round(w));a.height=Math.max(1,Math.round(h));return a};
function dimensions(el,w,h){w=Math.round(w);h=Math.round(h);if(el.width!==w||el.height!==h){el.width=w;el.height=h}return el.getContext('2d')}
function fit(w,h,n){let s=Math.min(1,n/Math.max(w,h));return [Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s))]}
function shrink(img,n){const a=cv(...fit(img.width,img.height,n));a.getContext('2d').drawImage(img,0,0,a.width,a.height);return a}
function toBlob(el,quality=.94){return new Promise((resolve,reject)=>el.toBlob(b=>b?resolve(b):reject(Error('Encoding failed')),'image/jpeg',quality))}
async function loadImage(blob){let src=URL.createObjectURL(blob);try{let i=new Image();i.src=src;await i.decode();return i}finally{URL.revokeObjectURL(src)}}
const phone=matchMedia('(max-width: 800px), (max-height: 520px) and (orientation:landscape)');
const sheet=$('sheet'),body=$('sheetBody');
let toastTimer;
function toast(msg,delay=3500){clearTimeout(toastTimer);$('toast').classList.remove('savedNotice');$('toast').textContent=msg;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,delay)}
let parentSheet=null;
function closeSheet(){RawImport.clear();parentSheet=null;if(sheet.open)sheet.close()}
function modal(title,html,wide=false){
 const old=sheet.open?$('sheetTitle').textContent:'';
 // Nested panels can go back one level or close the entire sheet.
 if(old!==title){
   if(old==='ProRAW')RawImport.clear();
   parentSheet=old==='Settings'&&['About Framewise','Photo source','ProRAW'].includes(title)?settings:
    old==='Aspect ratio'&&title==='ProRAW'?()=>ratioMenu(wideRatio?'wide':'vertical'):
    old==='Photo source'&&title==='ProRAW'?sourceMenu:
    old==='Camera controls'&&['Aspect ratio','Self timer'].includes(title)?controls:
    old==='Photo source'&&title==='Choose 0.5× camera'?sourceMenu:
    old==='Photo options'&&title==='Delete this photo?'?()=>showSaved(currentShot,true,true):null
 }
 $('sheetBack').hidden=!parentSheet;
 sheet.classList.toggle('poseSheet',title==='Pose guide');
 sheet.classList.toggle('timerSheet',title==='Self timer'&&phone.matches&&!parentSheet);
 sheet.classList.toggle('ratioSheet',title==='Aspect ratio'&&phone.matches&&!parentSheet);
 $('sheetTitle').textContent=title;body.innerHTML=html;
 sheet.classList.toggle('wide',wide);body.scrollTop=0;
 if(!sheet.open)sheet.showModal();
}
function parentMenu(){const restore=parentSheet;if(restore)restore();else closeSheet()}
sheet.addEventListener('cancel',e=>{e.preventDefault();parentMenu()});
sheet.addEventListener('click',e=>{if(e.target===sheet){let b=sheet.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeSheet()}});
function choice(act,title,val,on=false){return '<button class="choice '+(on?'selected':'')+'" data-act="'+act+'" data-val="'+val+'" aria-pressed="'+on+'">'+title+(on?icon('check',18):'')+'</button>'}
function rowBtn(act,name,title,tip=''){return '<button class="row" data-act="'+act+'">'+icon(name)+title+'<small>'+tip+'</small>'+icon('right',17)+'</button>'}
function rangeHTML(k,title,v,min,max,step=1,unit=''){return '<label class="range"><span>'+title+'<output>'+v+unit+'</output></span><input type="range" data-k="'+k+'" aria-label="'+title+'" data-unit="'+unit+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>'}
function scaleLabels(min,max,format=x=>String(+x.toFixed(1))){
 return '<div class="scaleLabels" aria-hidden="true">'+[0,1,2,3,4].map(i=>'<span>'+format(min+(max-min)*i/4)+'</span>').join('')+'</div>'
}
function paintRange(el){el.style.setProperty('--pct',(100*(+el.value-el.min)/(el.max-el.min))+'%');const o=el.parentElement.querySelector('output');if(o)o.textContent=el.value+(el.dataset.unit||'')}
const STORAGE='framewise:settings-v1';
let prefs={exposureStrip:true,highResolution:false,autoFinish:true,tracking:true,keepOriginal:true,grid:true,level:true,autoShot:false,mirror:true,size:3072};
try{Object.assign(prefs,JSON.parse(localStorage.getItem(STORAGE)||'{}'))}catch{}
delete prefs.suggest;delete prefs.guideFirst;delete prefs.zoom;
function remember(){try{localStorage.setItem(STORAGE,JSON.stringify(prefs))}catch{}}

