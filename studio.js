"use strict";
// raw is the original editable bitmap. dng, when present, is the separate untouched RAW file.
const Vault=(()=>{
 let db,opening,temporary=new Map();
 function open(){
  if(opening)return opening;
  opening=new Promise(resolve=>{
    try{let task=indexedDB.open('framewise.photos',1);
      task.onupgradeneeded=()=>task.result.createObjectStore('shots',{keyPath:'id'});
      task.onsuccess=()=>{db=task.result;db.onversionchange=()=>{db.close();db=null;opening=null};resolve(db)};
      task.onerror=task.onblocked=()=>resolve(null)
    }catch{resolve(null)}
  });return opening
 }
 async function run(name,arg){
   const con=await open();if(!con)throw Error('No local storage');
   return new Promise((ok,no)=>{
     const tx=con.transaction('shots',['get','getAll'].includes(name)?'readonly':'readwrite'),s=tx.objectStore('shots');
     const req=arg===undefined?s[name]():s[name](arg);
     tx.oncomplete=()=>ok(req.result);tx.onabort=tx.onerror=()=>no(tx.error)
   })
 }
 async function read(id){return temporary.get(id)||await run('get',id).catch(()=>null)}
 async function list(){let v=await run('getAll').catch(()=>[]);return [...v.filter(r=>!temporary.has(r.id)),...temporary.values()].sort((a,b)=>b.updated-a.updated)}
 async function put(r){try{await run('put',r);temporary.delete(r.id);return true}catch{temporary.set(r.id,r);return false}}
 async function del(id){if(db)await run('delete',id);temporary.delete(id)}
 return {list,put,read,del,open}
})();
let editing=null,editTab='Looks',editorFrame=0,editHistory=[],future=[],channel=0,libraryUrls=[],lastUrl='',saveUrl='',libRun=0,previewBefore=false;
const lookName=name=>name==='Alba'?'Album':name;
const frameName=f=>f==='Plain'?'Original':f==='Fine'?'Plain':f;
function makeThumb(img,name){
 let v=Film.defaults();v.look=name;
 return Film.paint(img,v,{},185)
}
function thumbList(target,source,current,act='look',cam=false){
 let sample=shrink(source,190);
 const strip=document.createElement('div');strip.className='films';
 for(const name of ['Original','Cine','Honey','Sienna','Clean','Harbor','Dusk','Press','Alba','Amber','Silver','Relic','Mono','Archive','Chrome','Moss']){
   let b=document.createElement('button');b.className='look'+(name===current?' on':'');b.dataset.act=act;b.dataset.val=name;
   b.setAttribute('aria-pressed',String(name===current));b.append(makeThumb(sample,name),document.createTextNode(lookName(name)));strip.append(b)
 }
 target.append(strip);
 if(!cam)requestAnimationFrame(()=>{const el=strip.querySelector('.on');if(el)strip.scrollLeft=el.offsetLeft-strip.offsetLeft-(strip.clientWidth-el.clientWidth)/2})
}
async function startEdit(raw,spec,v,id,origin,finish=false,dng=null){
 const image=await loadImage(raw);
 editing={raw,dng,spec:{...spec},v:{...Film.defaults(),...v},image,source:Reframe.pixels(image,spec.region,1150),id,origin,initial:JSON.stringify(v),initialRegion:JSON.stringify(spec.region),suggestions:{},matches:[],pickRun:0};
 editing.initial=JSON.stringify(editing.v);
 editing.faces=detect(editing.source);
 editHistory=[];future=[];channel=0;toneSelected.grading=toneSelected.calibration=0;previewBefore=false;dialName='ev';effectName='grain';dialIndex=0;curveColour='';
 if(finish&&!id){
   // Run once before opening the editor. No delayed changes after manual edits.
   const ed=editing;
   try{
     const faces=await Promise.race([ed.faces,sleep(240).then(()=>[])]);
     const key=JSON.stringify(EditAdvice.context(ed.v,'Looks'));
     const matches=await EditAdvice.suggest(ed.source,ed.v,'Looks',faces);
     if(editing!==ed)return;
     if(matches.length){
       snapshot();Object.assign(ed.v,matches[0].values,{frame:'Fine'});
       ed.suggestions.Looks={key,matches}
     }
   }catch{ /* Original is always available if analysis fails. */ }
 }
 if(document.body.classList.contains('full'))document.body.classList.remove('full');
 $('dngBadge').textContent=spec.dng?'DNG · '+Dng.label(spec.dng)+'  ⓘ':'';
 showScreen('editor');$('back').textContent=origin==='library'?'Library':spec.source==='Demo photo'||spec.source==='Imported photo'?'Reframe':'Delete';selectTab('Looks');renderEdit()
}
function renderEdit(){
 if(!editing)return;
 const obj=editing,cn=$('result');$('beforeLabel').hidden=!previewBefore;
 $('dngBadge').hidden=!obj.spec.dng||previewBefore||!!obj.reframe;
 if(obj.reframe){$('clearTab').hidden=true;showGraph();Reframe.render(obj);return}
 if(previewBefore&&obj.trying===undefined){
   const a=obj.source;dimensions(cn,a.width,a.height).drawImage(a,0,0)
 }else{
   const settings=previewBefore||obj.trying===undefined?obj.v:{...obj.v,...obj.matches[obj.trying].values};
   const out=Film.paint(obj.source,settings,obj.spec,1150);
   dimensions(cn,out.width,out.height).drawImage(out,0,0);out.width=1
 }
 all('[data-act=undo]').forEach(b=>b.disabled=!editHistory.length);
 all('[data-act=redo]').forEach(b=>b.disabled=!future.length);
 const v=obj.v;showGraph();
 const defaults=Film.defaults(),visible=Film.recipe(v),diff=tab=>sectionKeys(tab).some(k=>v[k]!==defaults[k]);
 $('clearTab').hidden=!dialsVisible()||!diff(editTab);
 all('#tabs button').forEach(b=>{
    const changed=sectionKeys(b.dataset.val).some(k=>visible[k]!==defaults[k]);
    b.classList.toggle('changed',!!changed)
 })
}
function scheduleEdit(){cancelAnimationFrame(editorFrame);editorFrame=requestAnimationFrame(renderEdit)}
function editState(){return {v:{...editing.v},region:editing.spec.region}}
function snapshot(){if(!editing)return;const before=editState();if(JSON.stringify(before)!==JSON.stringify(editHistory.at(-1)))editHistory.push(before);if(editHistory.length>55)editHistory.shift();future=[]}
function changeHistory(undo){
 const list=undo?editHistory:future;if(!list.length)return;
 (undo?future:editHistory).push(editState());
 const entry=list.pop();editing.v=entry.v;
 if(entry.region!==editing.spec.region)Reframe.view(editing,entry.region);
 selectTab(editTab);renderEdit()
}
function setRecipe(k,v){snapshot();editing.v[k]=v;selectTab(editTab);renderEdit()}
// A compact row of tools and one value ruler per editing section.
const adjustStrip=[
 ['ev','Exposure','sun'],['temp','Warmth','temp'],['contrast','Contrast','compare'],['highlights','Highlights','shade'],
 ['shadows','Shadows','shade'],['saturation','Saturation','film'],['tint','Tint','drop'],['vibrance','Vibrance','spark'],
 ['fade','Fade','frame'],['curve','Curve','curve'],['hsl','HSL','film'],['grading','Grading','aperture'],
 ['whites','Whites','ring'],['blacks','Blacks','compare'],['calibration','Calibration','sliders']
];
const effectStrip=[
 ['grain','Grain','grain'],['motion','Motion','motion'],['leak','Light leak','leak'],['scratches','Scratches','scratches'],
 ['halation','Halation','drop'],['dust','Dust','dust'],['glow','Glow','spark'],['fringe','Fringe','fringe'],['vignette','Vignette','aperture']
];
const toolFamilies={
 grain:[['grain','Grain'],['grainSize','Size']],
 halation:[['halation','Halation'],['spread','Spread']],
 motion:[['motion','Motion'],['angle','Angle']],
 leak:[['leak','Light leak'],['leakSize','Size'],['leakWarm','Warmth']],
};
const toneGroups={
 grading:[['shadow','Shadows'],['middle','Midtones'],['bright','Highlights'],['balance','Balance']],
 calibration:[['red','Red'],['green','Green'],['blue','Blue'],['shadowTint','Shadows']]
};
const toneSelected={grading:0,calibration:0};
function toneParts(family,index){
 const [prefix,label]=toneGroups[family][index];
 if(index===3)return [[prefix,label]];
 const list=[[prefix+'Hue','Hue'],[prefix+'Sat','Saturation']];
 if(family==='grading')list.push([prefix+'Lum','Luminance']);
 return list
}
function toneGroup(i){
 if(!toneGroups[dialName]?.[i])return;
 toneSelected[dialName]=+i;dialIndex=0;showTools()
}
function shuffleEffect(){
 const v=editing.v,k=effectName;
 if(!['leak','dust','scratches'].includes(k))return;
 snapshot();
 if(!Film.recipe(v)[k])v[k]=k==='leak'?38:33;
 if(k==='leak'){
   v.leakX=v.leakX<.5?.76+Math.random()*.24:Math.random()*.24;
   v.leakY=.05+Math.random()*.9
 }else v[k==='dust'?'dustSeed':'scratchSeed']=1+Math.floor(Math.random()*2147483646);
 showTools();renderEdit();findIdeas()
}
const palette=['#ed4948','#e8d335','#3fba6b','#2fb8b8','#4862de','#e84c9a','#ea8d2a','#9956cd'];
let dialName='ev',effectName='grain',dialIndex=0,curveColour='',curvePoint=2,curveDrag=null,leakTouch=null;
function sectionKeys(tab){
 if(tab==='Looks')return ['look','intensity'];
 if(tab==='Effects')return [...Object.keys(Film.effects),...Object.keys(Film.controls)];
 if(tab==='Frames')return ['frame','border','stamp'];
 return [...Object.keys(Film.light),...Object.keys(Film.curveParams),...Object.keys(Film.colour),
  ...Film.channels.flatMap((n,i)=>['h'+i,'s'+i,'l'+i])]
}
function clearTab(){
 if(!editing||editing.trying!==undefined||editing.reframe)return;
 snapshot();const clean=Film.defaults();
 for(const key of sectionKeys(editTab))editing.v[key]=clean[key];
 selectTab(editTab);renderEdit()
}
function showTools(resetPosition=false){
 const v=editing.v,adjust=editTab==='Adjust',area=$('tools');
 const tools=adjust?adjustStrip.slice():effectStrip;
 if(adjust&&v.look!=='Original')tools.unshift(['intensity','Look strength','film']);
 if(!tools.some(t=>t[0]===dialName)&&adjust)dialName='ev';
 const k=adjust?dialName:effectName,entry=tools.find(t=>t[0]===k);
 const values=Film.recipe(v);
 const changed=keys=>keys.some(a=>values[a]!==initial[a]);
 const initial=Film.defaults();
 let list=toolFamilies[k]||[entry];
 let top='';
 if(toneGroups[k]){
   const index=toneSelected[k];
   list=toneParts(k,index);
   top='<div class="subDials toneGroups">'+toneGroups[k].map(([part,label],i)=>{
     const used=changed(toneParts(k,i).map(entry=>entry[0]));
     return '<button data-act="toneGroup" class="'+(used?'modified':'')+'" data-val="'+i+'" aria-pressed="'+(index===i)+'">'+label+'</button>'
   }).join('')+'</div>'
 }
 if(k==='hsl'){
   top='<div class="swatches">'+[0,6,1,2,3,4,7,5].map(i=>'<button data-act="channel" data-val="'+i+'" style="--swatch:'+palette[i]+'" aria-label="'+Film.channels[i]+'" aria-pressed="'+(channel===i)+'" class="'+(changed(['h'+i,'s'+i,'l'+i])?'used':'')+'"></button>').join('')+'</div>';
   list=[['h'+channel,'Hue'],['s'+channel,'Saturation'],['l'+channel,'Luminance']]
 }
 if(k==='curve'){
   top='<div class="subDials">'+['','r','g','b'].map(c=>'<button data-act="curveColour" data-val="'+c+'" aria-pressed="'+(curveColour===c)+'">'+(c?c.toUpperCase():'RGB')+'</button>').join('')+'</div>'
 }
 const options=list[Math.min(dialIndex,list.length-1)],key=options[0],name=options[1];
 let min=key==='ev'?-2:key==='intensity'||key==='fade'||!adjust?0:-100;
 const degrees=k==='grading'&&key.endsWith('Hue');
 if(degrees||k==='grading'&&key.endsWith('Sat'))min=0;
 const max=degrees?360:key==='ev'?2:key==='angle'?180:100;
 const shown=clamp(key==='ev'?+values[key].toFixed(1):Math.round(values[key]),min,max);
 const shuffle=['leak','scratches','dust'].includes(k);
 const strip=tools.map(([id,title,symbol])=>{
   const keys=id==='grading'?Film.gradeKeys:id==='calibration'?Film.primaryKeys:id==='hsl'?Film.channels.flatMap((_,i)=>['h'+i,'s'+i,'l'+i]):id==='curve'?Object.keys(Film.curveParams):toolFamilies[id]?.map(x=>x[0])||[id];
   return '<button data-act="dial" data-val="'+id+'" class="'+(changed(keys)?'used':'')+'" aria-pressed="'+(k===id)+'"><span>'+icon(symbol,20)+'</span>'+title+'</button>'
 }).join('');
 const parts=list.map(([id,label],i)=>{
   const state=changed([id])?'modified':'';
   return '<button data-act="dialPart" class="'+state+'" data-val="'+i+'" aria-pressed="'+(id===key)+'">'+label+(id===key?' <output>'+shown+(degrees||id==='angle'?'°':'')+'</output>':'')+'</button>'
 }).join('');
 const shuffleBtn=shuffle?'<button class="shuffleEffect" data-act="shuffleEffect" aria-label="Shuffle '+entry[1]+' pattern">'+icon('shuffle',16)+'</button>':'';
 const value=k==='curve'?'<small>Drag the points on your photo</small>':
   (toneGroups[k]&&list.length===1?'<output class="singleTone">'+shown+'</output>':'<div class="subDials">'+parts+shuffleBtn+'</div>')+
   rangeHTML(key,name,shown,min,max,key==='ev'?.1:1,degrees||key==='angle'?'°':'')+scaleLabels(min,max);
 const old=area.querySelector('.dialStrip'),position=old?.scrollLeft||0;
 area.innerHTML='<div class="dial'+(degrees?' hueDegrees':'')+'">'+top+value+'</div><div class="dialStrip">'+strip+'</div>';
 const row=area.querySelector('.dialStrip');
 if(row){
   row.scrollLeft=position;
   const selected=row.querySelector('[aria-pressed=true]');
   if(selected&&(resetPosition||selected.offsetLeft<position||selected.offsetLeft+selected.offsetWidth>position+row.clientWidth))
     row.scrollLeft=selected.offsetLeft-(row.clientWidth-selected.offsetWidth)/2
 }
 all('input[type=range]',area).forEach(paintRange);
 showGraph()
}
function chooseDial(k){
 if(editTab==='Adjust')dialName=k;else effectName=k;
 dialIndex=0;showTools(true);
 if(k==='leak')toast('Drag on the photo to place the leak.',2200)
}
function dialsVisible(){
 return editing&&!editing.reframe&&editing.trying===undefined&&!previewBefore
}
function showGraph(){
 const cn=$('curveGraph');
 cn.hidden=!(dialsVisible()&&editTab==='Adjust'&&dialName==='curve');
 const leak=dialsVisible()&&editTab==='Effects'&&effectName==='leak';
 $('result').classList.toggle('placingLeak',!!leak);
 if(cn.hidden)return;
 const c=cn.getContext('2d'),v=editing.v;
 c.clearRect(0,0,640,640);
 c.strokeStyle='#ffffff55';c.lineWidth=1.5;
 for(let i=0;i<5;i++){
   const m=20+i*150;
   c.beginPath();c.moveTo(m,20);c.lineTo(m,620);c.moveTo(20,m);c.lineTo(620,m);c.stroke()
 }
 const line=Film.curveKeys.map((k,i)=>[20+i*150,620-600*clamp(i/4+v[curveColour+k]*.66/255)]);
 c.beginPath();line.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.strokeStyle=({r:'#ff6e6e',g:'#5aff96',b:'#7db5ff'})[curveColour]||'#fff';c.lineWidth=5;c.stroke();
 line.forEach(([x,y],i)=>{
   c.beginPath();c.arc(x,y,15,0,Math.PI*2);c.fillStyle=curveDrag&&i===curvePoint?'#ffd40b':'#303030';c.fill();c.stroke()
 })
}
function editCurve(e){
 const el=$('curveGraph'),r=el.getBoundingClientRect();
 const y=1-clamp(((e.clientY-r.top)*640/r.height-20)/600);
 const key=curveColour+Film.curveKeys[curvePoint];
 editing.v[key]=Math.round(clamp((y-curvePoint/4)*255/.66,-100,100));
 showGraph();scheduleEdit()
}
$('curveGraph').onpointerdown=e=>{
 if(!dialsVisible()||e.button!==0)return;
 const el=$('curveGraph'),r=el.getBoundingClientRect();
 curvePoint=Math.round(clamp(((e.clientX-r.left)*640/r.width-20)/600)*4);
 curveDrag={id:e.pointerId};el.setPointerCapture(e.pointerId);snapshot();editCurve(e)
};
$('curveGraph').onpointermove=e=>{if(curveDrag?.id===e.pointerId&&dialsVisible())editCurve(e)};
$('curveGraph').onlostpointercapture=()=>{curveDrag=null;if(editing){showGraph();findIdeas()}};
function positionLeak(e){
 const r=$('result').getBoundingClientRect(),v=editing.v;
 v.leakX=clamp((e.clientX-r.left)/r.width);v.leakY=clamp((e.clientY-r.top)/r.height);
 if(!Film.recipe(v).leak){v.leak=38;showTools()}scheduleEdit()
}
$('result').addEventListener('pointerdown',e=>{
 if(e.button!==0||!dialsVisible()||editTab!=='Effects'||effectName!=='leak')return;
 leakTouch=e.pointerId;snapshot();$('result').setPointerCapture(e.pointerId);positionLeak(e)
});
$('result').addEventListener('pointermove',e=>{if(leakTouch===e.pointerId&&dialsVisible())positionLeak(e)});
$('result').addEventListener('lostpointercapture',()=>{if(leakTouch!=null){leakTouch=null;findIdeas()}});
function showFrames(area,v){
 area.innerHTML='<div class="borderStrip">'+Film.frames.map(f=>'<button class="frameChoice" data-act="border" data-val="'+f+'" aria-pressed="'+(f===v.frame)+'"><span></span>'+frameName(f)+'</button>').join('')+'</div>'+
  '<div class="frameBottom">'+(editing.spec.region?'<button class="openCrop" data-act="reframe">'+icon('draw',16)+'Reframe</button>':'')+
  '<label class="toggle">Date stamp<input type="checkbox" data-k="stamp" '+(v.stamp?'checked':'')+'></label></div>'+
  (v.frame==='Plain'?'':rangeHTML('border','Border width',v.border,2,16,1,'%'));
 const row=area.querySelector('.borderStrip'),btn=row?.querySelector('[aria-pressed=true]');
 const thumbnail=shrink(editing.source,96),side=Math.min(thumbnail.width,thumbnail.height);
 const sample=cv(side,side);
 sample.getContext('2d').drawImage(thumbnail,(side-thumbnail.width)/2,(side-thumbnail.height)/2);
 const styled=Film.paint(sample,{...v,frame:'Plain',stamp:false},editing.spec,96);
 all('.frameChoice',area).forEach(b=>{
   const box=b.querySelector('span'),frame=b.dataset.val;
   if(box)box.replaceChildren(Film.paint(styled,{...Film.defaults(),frame,border:v.border},editing.spec,96))
 });
 if(btn)row.scrollLeft=btn.offsetLeft-(row.clientWidth-btn.offsetWidth)/2
}

function selectTab(name){
 if(!editing)return;
 exitIdeaMode();if(editTab!==name)dialIndex=0;editTab=name;const v=editing.v;
 $('tabs').innerHTML=['Looks','Adjust','Effects','Frames'].map(t=>'<button data-act="tab" class="'+(t===name?'on':'')+'" data-val="'+t+'">'+t+'</button>').join('');
 const area=$('tools');area.classList.toggle('isLooks',name==='Looks');area.innerHTML='';area.scrollTop=0;
 area.classList.toggle('isFrames',name==='Frames');
 if(name==='Looks')thumbList(area,editing.source,v.look);
 else if(name==='Adjust'||name==='Effects')showTools(true);
 else showFrames(area,v);
 all('input[type=range]',area).forEach(paintRange);scheduleEdit();findIdeas()
}
// Suggestions are scoped to the current section and the other edits already
// on the shot. Preview never mutates the saved or working recipe.
function exitIdeaMode(){
 if(editing)delete editing.trying;
 previewBefore=false;
 $('resetAll').hidden=false;$('tools').hidden=false;$('editActions').hidden=false;
 $('autoTray').hidden=true;$('pickActions').hidden=true;
 $('pickPhotos').replaceChildren();
 $('compare').setAttribute('aria-label','Hold to see original');
 $('compare').title='Hold to see original'
}
function paintPick(ed,choice,n){
 const settings={...ed.v,...choice.values,frame:'Plain',stamp:false};
 return Film.paint(ed.source,settings,ed.spec,n)
}
function showIdeaButton(ed){
 if(ed!==editing||ed.trying!==undefined)return;
 const matches=ed.matches,btn=$('autoEdits'),mini=$('autoThumb');
 btn.hidden=false;btn.disabled=!matches.length;mini.hidden=!matches.length;
 if(!matches.length){
   $('autoName').textContent='No clear match';$('autoHint').textContent='Use the manual controls';
   btn.setAttribute('aria-label','No automatic suggestion for this photo');return
 }
 const first=matches[0],out=paintPick(ed,first,166),size=Math.min(out.width,out.height);
 mini.getContext('2d').drawImage(out,(out.width-size)/2,(out.height-size)/2,size,size,0,0,mini.width,mini.height);
 $('autoName').textContent=lookName(first.name);
 $('autoHint').textContent=first.detail;
 btn.setAttribute('aria-label','Auto '+editTab+'. Preview '+matches.length+' suggested edits. Top pick '+lookName(first.name)+', '+first.detail)
}
async function findIdeas(){
 if(!editing)return;
 const ed=editing,tab=editTab,token=++ed.pickRun,button=$('autoEdits');
 ed.matches=[];
 if(!EditAdvice.parts[tab]){button.hidden=true;return}
 const active=()=>ed===editing&&tab===editTab&&token===ed.pickRun;
 const key=JSON.stringify(EditAdvice.context(ed.v,tab)),cached=ed.suggestions[tab];
 if(cached?.key===key){ed.matches=cached.matches;showIdeaButton(ed);return}
 button.hidden=false;button.disabled=true;$('autoThumb').hidden=true;
 $('autoName').textContent='Finding edits…';$('autoHint').textContent='Checking light and colour';
 button.setAttribute('aria-label','Finding edits for this photo');
 // Split the preview renders across frames and abandon work for an old shot.
 const pause=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(active())));
 try{
   const faces=await ed.faces;
   if(!active()||!await pause())return;
   const matches=await EditAdvice.suggest(ed.source,ed.v,tab,faces,pause);
   if(!active())return;
   ed.suggestions[tab]={key,matches};ed.matches=matches;showIdeaButton(ed)
 }catch(error){
   if(!active())return;
   console.warn('Automatic editing unavailable',error);
   button.hidden=true
 }
}
function openIdeas(){
 const ed=editing;
 if(!ed?.matches.length||ed.trying!==undefined)return;
 $('resetAll').hidden=true;$('tools').hidden=true;$('editActions').hidden=true;$('autoEdits').hidden=true;
 $('autoTray').hidden=false;$('pickActions').hidden=false;
 $('compare').setAttribute('aria-label','Hold to compare with current edits');
 $('compare').title='Hold to compare with current edits';
 const photos=$('pickPhotos');photos.replaceChildren();
 ed.matches.forEach((choice,index)=>{
   let b=document.createElement('button'),label=document.createElement('span');
   b.dataset.act='pickIdea';b.dataset.val=String(index);
   label.textContent=lookName(choice.name);
   b.setAttribute('aria-label',(index===0?'Top pick, ':'')+lookName(choice.name)+', '+choice.detail);
   b.append(paintPick(ed,choice,278),label);
   if(index===0){
     const badge=document.createElement('b');badge.innerHTML=icon('spark',14);b.append(badge)
   }
   photos.append(b)
 });
 previewIdea(0);photos.children[0]?.focus?.({preventScroll:true})
}
function previewIdea(index){
 const ed=editing,item=ed?.matches[index];
 if(!item||$('autoTray').hidden)return;
 ed.trying=index;
 Array.from($('pickPhotos').children).forEach((el,i)=>{
   el.classList.toggle('selected',i===index);el.setAttribute('aria-pressed',String(i===index))
 });
 $('pickValues').textContent=item.detail;
 $('pickWhy').textContent=item.reason;
 renderEdit()
}
function cancelIdea(){
 if(editing?.trying===undefined)return;
 exitIdeaMode();showIdeaButton(editing);renderEdit();
 $('autoEdits').focus?.({preventScroll:true})
}
function applyIdea(){
 const ed=editing;
 if(ed?.trying===undefined)return;
 const item=ed.matches[ed.trying];
 if(Object.entries(item.values).some(([k,v])=>ed.v[k]!==v)){
   snapshot();Object.assign(ed.v,item.values)
 }
 selectTab(editTab);renderEdit();$('autoEdits').focus?.({preventScroll:true})
}

let gesture=false;
$('tools').addEventListener('input',e=>{
 const el=e.target;if(!el.dataset.k)return;
 if(!gesture){snapshot();gesture=true}
 const check=el.type==='checkbox';const key=el.dataset.k,v=editing.v;
 // The ruler shows the full recipe. Keep hand edits as offsets so changing
 // a film look preserves the user's own adjustment.
 const contribution=(Film.looks[v.look]?.[key]||0)*v.intensity/100;
 v[key]=check?el.checked:+(+el.value-contribution).toFixed(3);if(!check){
   paintRange(el);
   const label=$('tools').querySelector('.subDials output,.singleTone');if(label)label.textContent=el.value+(el.dataset.unit||'')
 }
 scheduleEdit()
});
$('tools').addEventListener('change',()=>{gesture=false;if(editTab==='Adjust'||editTab==='Effects')showTools();findIdeas()});
$('tools').addEventListener('pointerdown',()=>gesture=false);
$('compare').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);previewBefore=true;renderEdit()};
$('compare').onlostpointercapture=()=>{previewBefore=false;renderEdit()};
async function saveEdit(destination){
 if(!editing||busy||editing.trying!==undefined||editing.reframe)return;
 busy=true;const save=document.querySelector('[data-act=save]');save.disabled=true;save.textContent='Saving…';
 const ed=editing,v={...ed.v};
 try{
    await sleep(45);
    const material=ed.spec.region?Reframe.pixels(ed.image,ed.spec.region,prefs.size):ed.image;
    const bitmap=Film.paint(material,v,ed.spec,prefs.size),tiny=shrink(bitmap,390);
    if(material!==ed.image)material.width=1;
    const jpg=await toBlob(bitmap,.95),thumb=await toBlob(tiny,.86);
    const record={id:ed.id||'f'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),updated:Date.now(),spec:ed.spec,v,raw:ed.raw,dng:ed.dng,thumb,jpg,width:bitmap.width,height:bitmap.height};
    bitmap.width=1;
    const kept=await Vault.put(record);editing=null;
    if(destination==='library'||(!destination&&ed.origin==='library'))openLibrary();
    else if(destination==='camera')toCamera();
    else returnCamera(ed.spec.source);
    if(!kept)showSaved(record,false);
    else savedNotice(record);
    refreshThumb()
 }catch(e){console.error(e);toast('Save failed. Try a smaller export size.')}
 finally{save.disabled=false;save.innerHTML=icon('check')+'Save';busy=false}
}
let recentExport=null;
function savedNotice(record){
 currentShot=record;recentExport={id:record.id,jpg:record.jpg};
 toast('Saved to Library',4900);
 const box=$('toast'),button=document.createElement('button');
 box.classList.add('savedNotice');
 button.dataset.act='shareRecent';
 const platform=shareOK(record);
 button.innerHTML=icon(platform?'upload':'download',16)+(platform?'Share':'Download');
 box.append(button)
}
function shareRecent(){
 const r=recentExport;if(!r||$('toast').hidden)return;recentExport=null;
 $('toast').hidden=true;sharePhoto(r)
}
function nameFor(r){return 'Framewise-'+r.id+'.jpg'}
function download(r){
 const a=document.createElement('a');a.href=URL.createObjectURL(r.jpg);a.download=nameFor(r);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function downloadOriginal(r){
 if(r?.dng){
   const a=document.createElement('a');a.href=URL.createObjectURL(r.dng);a.download='Framewise-original-'+(r.id||r.spec.date)+'.dng';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return
 }
 if(!r?.spec.region||!r.raw)return;
 const type=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif','image/heic':'heic','image/heif':'heif'})[r.raw.type]||'jpg';
 const a=document.createElement('a');a.href=URL.createObjectURL(r.raw);a.download='Framewise-original-'+r.id+'.'+type;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function shareOK(r){try{return !!navigator.canShare?.({files:[new File([r.jpg],nameFor(r),{type:'image/jpeg'})]})}catch{return false}}
function sharePhoto(r){
 if(!shareOK(r)){download(r);return}
 const f=new File([r.jpg],nameFor(r),{type:'image/jpeg'});
 navigator.share({files:[f]}).catch(e=>{if(e.name!=='AbortError')download(r)})
}
let currentShot=null;
function showSaved(r,kept=true,menu=false){
 currentShot=r;if(saveUrl)URL.revokeObjectURL(saveUrl);saveUrl=URL.createObjectURL(r.thumb);
 modal(menu?'Photo options':kept?'Saved to Library':'Download to keep this photo',
 '<div class="saved"><img alt="Saved photograph" src="'+saveUrl+'"><div><h3>'+lookName(r.v.look)+'</h3><p>'+r.width+' × '+r.height+' px · JPEG<br>'+new Date(r.spec.date).toLocaleDateString()+'</p></div></div>'+
 (!kept?'<p>Browser storage is full or blocked. This copy is temporary. Download it before leaving this page.</p>':'')+
 '<button data-act="download" class="btn primary widebtn">'+icon('download')+'Download JPEG</button>'+
 (shareOK(r)?'<button data-act="share" class="btn widebtn">'+icon('upload')+'Share photo</button>':'')+
 (r.spec.region?rowBtn('reframeSaved','draw',r.spec.dng?'Reframe preview':'Reframe original')+
   (r.dng?rowBtn('getOriginal','download','Download DNG',Dng.label(r.spec.dng)):
   rowBtn('getOriginal','download',r.spec.dng?'Download preview':'Download original',r.spec.masterWidth+' × '+r.spec.masterHeight)):'')+
 (menu?rowBtn('openShot','sliders','Edit photo')+rowBtn('delete','trash','Delete photo'):'<button class="btn widebtn" data-act="toCamera">'+icon('camera')+'Back to camera</button>'))
}
async function refreshThumb(){
 const r=(await Vault.list())[0];if(lastUrl)URL.revokeObjectURL(lastUrl);lastUrl=r?URL.createObjectURL(r.thumb):'';
 $('last').innerHTML=lastUrl?'<img alt="" src="'+lastUrl+'">':icon('gallery',24)
}
function clearLibrary(){selectPhotos(false);libraryRecords=[];libRun++;libraryUrls.forEach(v=>URL.revokeObjectURL(v));libraryUrls=[];$('photos').innerHTML=''}
async function openLibrary(){
 closeSheet();showScreen('library');clearLibrary();const run=libRun;
 $('libInfo').textContent='Loading…';
 const list=await Vault.list();if(run!==libRun)return;libraryRecords=list;$('selectMultiple').hidden=!list.length;
 $('libInfo').textContent=list.length+' photo'+(list.length===1?'':'s')+' on this device';
 if(!list.length)$('photos').innerHTML='<div class="empty">'+icon('gallery',48)+'<h2>Nothing here yet</h2><p>'+(prefs.keepOriginal?'Your saved photos appear here with their originals, ready to edit again.':'Save a shot to keep it here and change the look later.')+'</p><button class="btn primary" data-act="import">'+icon('plus',18)+'Import a photo</button><button class="btn soft" data-act="toCamera">Back to camera</button></div>';
 for(let r of list){
   let url=URL.createObjectURL(r.thumb);libraryUrls.push(url);
   let article=document.createElement('article');article.innerHTML='<button class="tile" data-act="openViewer" data-val="'+r.id+'"><img alt="View '+lookName(r.v.look)+' photo" src="'+url+'"></button><div class="metaRow">'+new Date(r.updated).toLocaleDateString(undefined,{month:'short',day:'numeric'})+' · '+lookName(r.v.look)+'<button data-act="photoOptions" aria-label="Photo options" class="icon" data-val="'+r.id+'">'+icon('more')+'</button></div>';$('photos').append(article)
 }
}
let viewerUrl='',viewerIds=[],downloadTimer,viewerStart=null;
function downloadShot(){
 if(!currentShot||screenName!=='viewer')return;
 download(currentShot);
 const b=$('downloadShot');clearTimeout(downloadTimer);
 b.innerHTML=icon('check');b.classList.add('exported');
 b.setAttribute('aria-label','JPEG download started');
 downloadTimer=setTimeout(resetDownload,1900)
}
function resetDownload(){
 clearTimeout(downloadTimer);const b=$('downloadShot');
 b.innerHTML=icon('download');b.classList.remove('exported');
 b.setAttribute('aria-label','Download JPEG')
}
function instagram(){
 if(!currentShot||screenName!=='viewer')return;
 const share=shareOK(currentShot);
 modal('Instagram','<p>'+(share?'Choose Instagram in the share sheet. If it isn’t listed, download the photo and open it in Instagram.':'Download your JPEG and select it in Instagram.')+'</p>'+
  (share?'<button class="btn primary widebtn" data-act="share">'+icon('upload')+'Open share sheet</button>':'')+
  '<button class="btn widebtn" data-act="download">'+icon('download')+'Download JPEG</button>')
}
function stepViewer(step){
 if(screenName!=='viewer'||sheet.open)return;
 const next=viewerIds[viewerIds.indexOf(currentShot?.id)+step];
 if(next)openViewer(next)
}
$('shotImage').addEventListener('touchstart',e=>{
 const t=e.touches[0];viewerStart=e.touches.length===1?{x:t.clientX,y:t.clientY}:null
},{passive:true});
$('shotImage').addEventListener('touchend',e=>{
 const t=e.changedTouches[0],s=viewerStart;viewerStart=null;
 if(!s||!t)return;
 const dx=t.clientX-s.x,dy=t.clientY-s.y;
 if(Math.abs(dx)>52&&Math.abs(dx)>2*Math.abs(dy))stepViewer(dx<0?1:-1)
},{passive:true});
$('shotImage').addEventListener('touchcancel',()=>{viewerStart=null});

function clearViewer(){
 if(viewerUrl)URL.revokeObjectURL(viewerUrl);
 viewerUrl='';$('shotImage').replaceChildren()
}
async function openViewer(id){
 if(selecting){togglePhoto(id);return}
 const r=await Vault.read(id);
 if(!r||!['library','viewer'].includes(screenName))return;
 if(screenName==='library')viewerIds=libraryRecords.map(x=>x.id);
 resetDownload();clearViewer();showScreen('viewer');currentShot=r;
 viewerUrl=URL.createObjectURL(r.jpg);
 $('shotDate').textContent=new Date(r.spec.date).toLocaleDateString(undefined,{day:'numeric',month:'short'});
 const image=document.createElement('img');image.src=viewerUrl;image.alt='Saved photograph';
 $('shotImage').append(image);$('shareShot').hidden=false;
 const canShare=shareOK(r);
 $('shareShot').innerHTML=icon(canShare?'upload':'more')+(canShare?'Share':'Options');
 $('shareShot').dataset.act=canShare?'share':'photoMenu'
}
async function reEdit(id){const r=await Vault.read(id);if(r){closeSheet();await startEdit(r.raw,r.spec,r.v,r.id,'library',false,r.dng||null)}else toast('This photo is no longer available.')}
function editorBack(){
 if(!editing)return;
 if($('back').textContent!=='Delete'||editing.id)return leaveEdit();
 modal('Delete this photo?','<p>This shot won’t be saved to your library.</p>'+
   '<div class="discardRow"><button class="btn" data-act="close">Cancel</button><button class="btn danger" data-act="discard" data-val="camera">Delete</button></div>')
}
function leaveEdit(force=false,next=null){
 if(!editing)return;
 const preview=editing.trying!==undefined||!!editing.reframe;
 if(!force&&(preview||!editing.id||JSON.stringify(editing.v)!==editing.initial||JSON.stringify(editing.spec.region)!==editing.initialRegion)){
   const target=next==='camera'?'camera':next==='library'?'library':'';
   const message=preview?'You’re previewing an edit. Apply it and save the photo, or leave without saving.':editing.id?'You have unsaved changes to this photo.':'Save this photo to your Library before leaving?';
   modal('Save before leaving?','<p>'+message+'</p><button class="btn widebtn primary" data-act="saveClose" data-val="'+target+'">'+(preview?'Apply &amp; save':'Save photo')+'</button><button class="btn widebtn" data-act="close">Keep editing</button><button class="btn widebtn discard" data-act="discard" data-val="'+target+'">'+(editing.id?'Discard changes':'Discard photo')+'</button>');return
 }
 let old=editing;if(editing.reframe)Reframe.close(editing);editing=null;closeSheet();
 if(next==='camera')return toCamera();
 if(next==='library'||(!next&&old.origin==='library'))return openLibrary();
 return returnCamera(old.spec.source)
}

// Library selection only ever exports rendered copies. Full originals stay local.
let selecting=false,libraryRecords=[];
const selectedPhotos=new Set();
function selectPhotos(active){
 selecting=active;selectedPhotos.clear();
 $('library').classList.toggle('selecting',active);
 $('selectHead').hidden=$('selectFoot').hidden=!active;
 if(active)paintSelection();
 else for(const b of all('#photos .tile'))b.removeAttribute('aria-pressed')
}
function toggleAll(){
 if(selectedPhotos.size===libraryRecords.length)selectedPhotos.clear();
 else for(const r of libraryRecords)selectedPhotos.add(r.id);
 paintSelection()
}
function togglePhoto(id){
 if(selectedPhotos.has(id))selectedPhotos.delete(id);else selectedPhotos.add(id);
 paintSelection()
}
function paintSelection(){
 const n=selectedPhotos.size;
 $('selectedCount').textContent=n+' selected';
 $('selectAll').textContent=n===libraryRecords.length?'None':'All';
 $('saveMany').textContent=(n>1?'Download ZIP':'Download')+' ('+n+')';
 $('saveMany').disabled=$('shareMany').disabled=$('removeMany').disabled=!n;
 $('shareMany').hidden=!navigator.share||!navigator.canShare;
 for(const b of all('#photos .tile'))b.setAttribute('aria-pressed',String(selectedPhotos.has(b.dataset.val)))
}
function selectedRecords(){return libraryRecords.filter(r=>selectedPhotos.has(r.id))}
function removeSelected(){
 if(!selectedPhotos.size)return;
 modal('Delete selected photos?','<p>This removes '+selectedPhotos.size+' selected photo'+(selectedPhotos.size===1?'':'s')+' from this browser, including stored originals. This cannot be undone.</p>'+
   '<button class="btn danger widebtn" data-act="confirmMany">Delete selected</button><button class="btn widebtn" data-act="close">Cancel</button>')
}
async function confirmSelected(){
 if(!selecting||!selectedPhotos.size)return;
 busy=true;
 let failed=false;
 try{for(const id of selectedPhotos)await Vault.del(id)}
 catch{failed=true}
 finally{busy=false;closeSheet();await refreshThumb();await openLibrary()}
 if(failed)toast('Some photos could not be deleted.')
}
// Store already-compressed JPEG files in a standard ZIP without re-encoding them.
async function photoArchive(records){
 const encoder=new TextEncoder(),data=[],directory=[];
 const table=Uint32Array.from({length:256},(_,value)=>{
   for(let j=0;j<8;j++)value=value&1?0xedb88320^(value>>>1):value>>>1;
   return value>>>0
 });
 const header=(size,values)=>{
   const v=new DataView(new ArrayBuffer(size));let at=0;
   for(const [width,value] of values){
     if(width===2)v.setUint16(at,value,true);else v.setUint32(at,value,true);
     at+=width
   }
   return v.buffer
 };
 let offset=0,cdSize=0;
 if(records.length>65535||records.reduce((s,r)=>s+r.jpg.size+150,0)>0xffffffff)throw Error('Select fewer photos.');
 for(const r of records){
   const name=encoder.encode(nameFor(r)),bytes=new Uint8Array(await r.jpg.arrayBuffer()),size=r.jpg.size;
   let crc=0xffffffff;for(let byte of bytes)crc=(crc>>>8)^table[(crc^byte)&255];crc=(crc^0xffffffff)>>>0;
   const date=new Date(r.spec.date);
   const fields=[[2,20],[2,0],[2,0],[2,(date.getHours()<<11)|(date.getMinutes()<<5)|(date.getSeconds()>>1)],
     [2,(clamp(date.getFullYear()-1980,0,127)<<9)|((date.getMonth()+1)<<5)|date.getDate()],
     [4,crc],[4,size],[4,size],[2,name.length],[2,0]];
   data.push(header(30,[[4,0x04034b50],...fields]),name,r.jpg);
   directory.push(header(46,[[4,0x02014b50],[2,20],...fields,[2,0],[2,0],[2,0],[4,0],[4,offset]]),name);
   offset+=30+name.length+size;cdSize+=46+name.length
 }
 const end=header(22,[[4,0x06054b50],[2,0],[2,0],[2,records.length],[2,records.length],[4,cdSize],[4,offset],[2,0]]);
 return new Blob([...data,...directory,end],{type:'application/zip'})
}
async function exportSelected(share){
 const records=selectedRecords();if(!records.length)return;
 if(share){
   try{
     const files=records.map(r=>new File([r.jpg],nameFor(r),{type:'image/jpeg'}));
     if(!navigator.canShare?.({files}))throw Error('Unsupported');
     await navigator.share({files})
   }catch(err){if(err.name!=='AbortError')toast('Sharing unavailable. Try downloading your selection.')}
   return
 }
 if(records.length===1){download(records[0]);return}
 busy=true;$('saveMany').textContent='Preparing…';
 try{
   const blob=await photoArchive(records),a=document.createElement('a');
   a.href=URL.createObjectURL(blob);a.download='Framewise-photos.zip';document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch{toast('Couldn’t export this group. Try selecting fewer photos.')}
 finally{busy=false;paintSelection()}
}
