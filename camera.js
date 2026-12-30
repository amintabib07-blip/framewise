"use strict";
const horizonLayer=$('horizon');
const video=$('video'),sample=$('sample'),sensor=$('sensor'),overlay=$('overlay'),preview=$('preview'),view=$('view');
let screenName='camera', source='idle',original=sample, stream=null, facing='environment', requested=0, lastTick=0, lensDevices=[];
let ratio=phone.matches?.75:4/3,chosenRatio=false, crop=null, zoom=1, stillView=null, phase='free',countdown=0,timer=0,ev=0,activeLook='Original';
let resizeTipUntil=0,frameKind="",stancePoint={x:.5,y:.5},shots=1;
let stance=null,stanceImage=null,stanceAlpha=.54,stanceMirror=false,stanceSize=.9;
let tracker,hold=0,animation=0,scanToken=0,drag=null;
let explicitLook=false,resumeLive=false,importFileBlob=null;
let manualCtrl={},trigger=0,sceneDate=Date.now(),demoLoaded=false,busy=false;
const fullFrame=()=>Vision.bound({x:.5,y:.5},ratio*sensor.height/sensor.width,1);
function src(){return source==='live'?video:original}
function mediaSize(){if(source==='idle')return [0,0];return source==='live'?[video.videoWidth,video.videoHeight]:[original.naturalWidth||original.width,original.naturalHeight||original.height]}
function hint(msg,status='',symbol=''){
 const el=$('coach');if(el.textContent!==msg||!el.classList.contains(status||'normal')){el.className=status||'normal';el.replaceChildren();if(symbol)el.innerHTML=icon(symbol,16);el.append(document.createTextNode(msg))}
}
function hasCamera(){return source==='live'&&stream&&stream.active}
function cap(){try{return stream?.getVideoTracks()[0]?.getCapabilities?.()||{}}catch{return {}}}
function stopStream(){
 if(source==='live'&&stream&&!optics.switching)optics.resumeHalf=optics.half&&facing==='environment';
 stopFeed();suspendReadout();Level.stop();requested++;
 if(stream)stream.getTracks().forEach(t=>t.stop());
 video.srcObject=null;stream=null;manualCtrl={};lastTick=0
}
function cancelFrame(){
 resizeTipUntil=0;frameKind='';
 subjectLock=null;clearSuggestion();forgetScene();limited=false;
 phase='free';crop=null;tracker=null;releaseHold();panPhoto();animation++;scanToken++;drag=null;
 document.querySelector('.shutter').classList.remove('ready');
}
function resetZoom(){
 zoom=1;stillView=null;cancelFrame();sync();render();
}
function toggleGrid(){prefs.grid=!prefs.grid;remember();sync();render()}
function setRatio(r){
 chosenRatio=true;ratio=r;closeSheet();if(stillView){stillView=null;zoom=1}cancelFrame();sync();render();
 layout();guidePrompt()
}
function completeRect(){
 if(stillView)return stillView;
 const [iw,ih]=mediaSize(),r=sensor.width/sensor.height;
 const w=Math.min(iw,ih*r)/zoom,h=w/r;
 return {x:(iw-w)*.5,y:(ih-h)*.5,w,h}
}
function part(rect){
 const v=completeRect(),m=source==='live'&&facing==='user'&&prefs.mirror;
 return {x:v.x+(m?1-rect.x-rect.w:rect.x)*v.w,y:v.y+rect.y*v.h,w:rect.w*v.w,h:rect.h*v.h,m}
}
function drawPart(context,rect,w,h){
 const r=part(rect);
 context.save();if(r.m){context.translate(w,0);context.scale(-1,1)}
 context.drawImage(src(),r.x,r.y,r.w,r.h,0,0,w,h);context.restore()
}
function updateFilter(refresh=true){
 const fx=activeLook==='Original'&&!ev?'none':Film.css(activeLook,ev);
 video.style.filter=fx;sensor.style.filter=fx;preview.style.filter=fx;
 $('ev').value=ev;paintRange($('ev'));$('resetEv').textContent=(ev>0?'+':'')+ev.toFixed(1);if(refresh)pollReadout()
}
// The crop factor "zoom" is always at least one. A wider field of view
// must come from a real camera change. Convert to lens-relative numbers
// only for the controls, guidance and photo metadata.
const optics={id:'',main:'',wide:'',half:false,native:false,failed:false,mainMax:1,switching:false,resumeHalf:false};
const lensScale=()=>isLive()&&optics.half ? .5 : 1;
const lensValue=n=>+(n*lensScale()).toFixed(2);
const frontLabel=s=>/\b(front|user|selfie|frontal|avant|vorne|anteriore)\b|前置|フロント/i.test(s||'');
function wideLabel(label=''){
 const s=label.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(frontLabel(s)||/\b(dual|triple|virtual|logical|telephoto|depth|macro)\b|0[.,][46789]\s*[x×]/i.test(s))return false;
 return /ultra[\s‐‑–-]*(?:wide|grand[\s-]*angle|weitwinkel|gran[\s-]*angular|grandangol|groothoek|grande[\s-]*angular)|\b0[.,]5\s*[x×]|超广角|超廣角|超広角|초광각|сверхширок/.test(s)
}
const cameraId=()=>stream?.getVideoTracks()[0]?.getSettings?.().deviceId||optics.id;
function rearCandidates(){
 const id=cameraId();
 return lensDevices.filter(d=>d.deviceId!==id&&!frontLabel(d.label)&&!/telephoto|macro|depth|infrared|lidar/i.test(d.label))
}
const hasRear=()=>isLive()&&facing==='environment';
const hasUltra=()=>hasRear()&&(optics.half||optics.native||!!optics.wide);
const retainWide=()=>optics.half&&optics.native?{zoom:.5}:{};
function readOptics(track,id=''){
 const st=track.getSettings(),range=cap().zoom;
 optics.id=st.deviceId||id||'';
 const name=track.label||lensDevices.find(d=>d.deviceId===optics.id)?.label||'';
 const rear=hasRear()&&!frontLabel(name);
 const isHalf=rear&&Math.abs(Number(st.zoom)-.5)<.005;
 const canSet=range?.min<=.5&&range?.max>=1&&(!range.step||Math.abs((.5-range.min)/range.step-Math.round((.5-range.min)/range.step))<.001);
 const alternate=rearCandidates().filter(d=>!wideLabel(d.label));
 const assigned=prefs.wideCamera;
 const explicit=assigned&&assigned.wide===optics.id&&assigned.main;
 const named=rear&&(explicit||wideLabel(name));
 optics.half=!!(isHalf||named);
 optics.native=!!(rear&&!optics.failed&&typeof track.applyConstraints==='function'&&
   (isHalf||(!named&&canSet&&Math.abs(st.zoom-1)<.005)));
 if(!rear){optics.main=optics.wide='';return}
 if(optics.half&&!isHalf){
   const prior=optics.main&&optics.main!==optics.id&&alternate.find(d=>d.deviceId===optics.main);
   const normal=prior||alternate.find(d=>/back|rear|environment|arrière|trasera|rück|后置|背面/i.test(d.label));
   optics.main=explicit||normal?.deviceId||'';
   optics.wide=optics.id
 }else{
   optics.main=optics.id;
   const devices=rearCandidates();
   const configured=assigned&&assigned.main===optics.main&&devices.find(d=>d.deviceId===assigned.wide);
   optics.wide=(configured||devices.find(d=>wideLabel(d.label)))?.deviceId||'';
   if(configured&&!isHalf)optics.native=false
 }
}
function markLens(active){
 optics.switching=active;
 $('zoom').classList.toggle('switching',active);
 $('zoom').setAttribute('aria-busy',String(active));
 all('button',$('zoom')).forEach(b=>b.disabled=active);
 if(active){releaseHold();hint('Switching lens…','help')}
}
function captureQuality(high=prefs.highResolution){
 return {width:{ideal:high?3840:1920},height:{ideal:high?2160:1080},frameRate:{ideal:30}}
}
async function applyQuality(input){
 const tr=stream?.getVideoTracks()[0];
 if(!isLive()||!tr)return;
 const high=prefs.highResolution;
 input.disabled=true;
 try{
   await tr.applyConstraints({...captureQuality(high),advanced:[{...manualCtrl,...retainWide()}]});
   if(tr!==stream?.getVideoTracks()[0])return;
   resetZoom();layout();guidePrompt()
 }catch{
   if(tr!==stream?.getVideoTracks()[0])return;
   prefs.highResolution=!high;input.checked=!high;remember();
   closeSheet();toast('The camera couldn’t change resolution. Kept the previous setting.')
 }finally{input.disabled=false}
}
function cameraRequest(id,side,allowZoom=false){
 const options=id?{deviceId:{exact:id}}:{facingMode:{ideal:side}};
 if(allowZoom&&side==='environment'&&navigator.mediaDevices.getSupportedConstraints?.().zoom)options.zoom=true;
 const request=()=>navigator.mediaDevices.getUserMedia({video:{...options,...captureQuality()},audio:false});
 return request().catch(e=>{
   if(!options.zoom||!['TypeError','OverconstrainedError'].includes(e.name))throw e;
   delete options.zoom;return request()
 })
}
// Switching cameras on phones may require releasing the first device.
// If the new camera cannot open, reopen the previous one before returning.
async function changeRearCamera(id,wide){
 const previous=cameraId(),wasHalf=optics.half;
 stopStream();const ticket=requested;
 async function start(key,half){
   let media;
   try{
     media=await cameraRequest(key,'environment');
     if(ticket!==requested||screenName!=='camera'){media.getTracks().forEach(t=>t.stop());return false}
     const track=media.getVideoTracks()[0],st=track?.getSettings();
     if(!track||st.facingMode==='user'||frontLabel(track.label)||(key&&st.deviceId&&key!==st.deviceId)||
       (half&&st.deviceId&&st.deviceId===previous&&previous!==key)||(!half&&wideLabel(track.label)))throw Error('Wrong camera');
     stream=media;video.srcObject=media;await video.play();
     if(ticket!==requested||stream!==media){media.getTracks().forEach(t=>t.stop());return false}
     track.onended=()=>{if(stream===media){idleCamera();toast('Camera stopped. Tap Open camera to restart.')}};
     optics.failed=false;readOptics(track,key);
     if(half&&!optics.half)throw Error('Lens unavailable');
     facing='environment';Level.start();return true
   }catch(e){
     media?.getTracks().forEach(t=>t.stop());
     if(stream===media){stream=null;video.srcObject=null}
     throw e
   }
 }
 try{return await start(id,wide)}
 catch{
   if(ticket!==requested)return false;
   try{
     if(await start(previous,wasHalf)){
       if(wide)optics.wide='';
       toast('Couldn’t switch lenses. Restored the previous camera.')
     }
   }catch{if(ticket===requested){idleCamera();toast('Couldn’t reopen the camera. Tap Open camera to try again.')}}
   return false
 }
}
async function changeRange(half){
 const tr=stream?.getVideoTracks()[0],value=half ? .5 : 1;
 if(!tr)return false;
 const active=()=>tr===stream?.getVideoTracks()[0]&&isLive();
 const matches=()=>Math.abs(Number(tr.getSettings().zoom)-value)<.005;
 // Some implementations ignore an advanced constraint. Never highlight
 // the stop unless readback from the active video track confirms it.
 for(const opts of [{zoom:{exact:value},advanced:[{...manualCtrl}]},{advanced:[{...manualCtrl,zoom:value}]}]){
   try{await tr.applyConstraints({...captureQuality(),...opts})}catch{}
   if(!active())return false;
   if(!matches())await sleep(90);
   if(!active())return false;
   if(matches()){optics.half=half;return true}
 }
 if(half){
   try{await tr.applyConstraints({...captureQuality(),advanced:[{...manualCtrl,zoom:1}]})}catch{}
   if(!active())return false;
   optics.failed=true;optics.native=false;
   if(!optics.wide)return false
 }
 return changeRearCamera(half?optics.wide:optics.main,half)
}
async function selectZoom(value){
 const n=Number(value);
 if(!Number.isFinite(n)||n<.5||source==='idle'||screenName!=='camera'||busy||optics.switching||countdown||drag||['guide','align','scanning','sizing'].includes(phase))return;
 if(n===.5&&!hasUltra()){toast('This camera doesn’t offer 0.5×. Check Settings → Photo source.');return}
 const half=hasRear()&&(n<1||(optics.half&&!optics.native&&!optics.main));
 if(!isLive()||half===optics.half){clickZoom(n/lensScale());return}
 const before=zoom;
 busy=true;markLens(true);closeMeter();cancelFrame();zoom=1;stillView=null;
 try{
   const ok=optics.native?await changeRange(half):await changeRearCamera(half?optics.wide:optics.main,half);
   if(!isLive()||!stream)return;
   layout();
   if(ok&&optics.half===half){
     clickZoom(n/lensScale());
     if(n===.5)guidePrompt()
   }else{
     if(!ok&&optics.half!==half)clickZoom(before);
     if(zoom===1)guidePrompt();
     if(!ok&&optics.half!==half&&optics.failed)toast('0.5× couldn’t be enabled. Check Settings → Photo source.')
   }
 }finally{busy=false;markLens(false);sync()}
}
function pairWideMenu(){
 if(!hasRear()||optics.half||!cameraId())return;
 if(phase==='guide'||phase==='scanning')dismissFrame();
 const candidates=rearCandidates();
 modal('Choose 0.5× camera','<p>Start with your regular rear camera at 1×. Choose the rear lens with a wider view. You can change this pairing in Photo source.</p><div id="wideChoices">'+
   candidates.map((d,i)=>choice('pairWide','Camera '+(i+1),i,false)).join('')+'</div>');
 all('#wideChoices button').forEach((b,i)=>{if(candidates[i].label)b.textContent=candidates[i].label})
}
async function pairWide(index){
 const d=rearCandidates()[+index],main=cameraId();
 if(!main||!d||!hasRear()||optics.half||phase!=='free'&&phase!=='ready')return;
 closeSheet();
 const old=prefs.wideCamera;
 prefs.wideCamera={main,wide:d.deviceId};
 optics.wide=d.deviceId;optics.native=false;
 await selectZoom(.5);
 if(!isLive()||!optics.half||cameraId()!==d.deviceId){
   prefs.wideCamera=old;
   if(isLive()){readOptics(stream.getVideoTracks()[0],cameraId());sync()}
   return
 }
 remember();toast('Paired as 0.5×. Tap 1× to switch back.')
}
async function unpairWide(){
 closeSheet();
 if(phase==='guide'||phase==='scanning')dismissFrame();
 if(optics.half)await selectZoom(1);
 if(optics.half&&isLive()){toast('Switch to the main rear camera first.');return}
 delete prefs.wideCamera;remember();
 if(isLive()){readOptics(stream.getVideoTracks()[0],cameraId());layout()}
 toast('Removed the 0.5× pairing.')
}

function refreshZoom(){
 const wide=hasUltra(),active=lensValue(zoom);
 const canReturn=optics.half&&(optics.native||!!optics.main);
 const limit=wide&&canReturn?Math.max(1,optics.mainMax):lensValue(lensMax);
 const list=[1,1.5,2,3,4,6,8].filter(n=>n<=limit+.0001&&(n!==1.5||limit<3)&&(n!==3||limit<4)&&(n!==6||limit<8));
 if(wide)list.unshift(.5);
 if(limit-list[list.length-1]>.04)list.push(limit);
 if(!list.includes(active)){
   const near=list.findIndex(n=>n>1&&Math.abs(active-n)<.035);
   if(near===-1)list.push(active);else list[near]=active
 }
 list.sort((a,b)=>a-b);
 // Preserve familiar lens positions when all four fit. Pinch still reaches the full range.
 if(phone.matches&&wide&&limit>=3){
   list.splice(0,list.length,.5,1,2,3);
   if(!list.includes(active)){
     const slot=active<=2.5?2:3;
     list[slot]=active;list.sort((a,b)=>a-b)
   }
 }
 while(list.length>(phone.matches?4:5)){
   let idx=-1,min=Infinity;
   for(let i=1;i<list.length-1;i++)if(list[i]!==active&&list[i]!==1){
     const gap=list[i+1]-list[i-1];if(gap<min){min=gap;idx=i}
   }
   if(idx<0)break;
   list.splice(idx,1)
 }
 const markup=list.map(z=>{
   const title=z===.5?'0.5× Ultra Wide':z===1?'1× Main view':'Zoom '+z+' times';
   return '<button data-act="zoom" class="'+(z===active?'chosen':'')+'" data-val="'+z+'" aria-pressed="'+(z===active)+'" aria-label="'+title+'">'+(z===.5&&phone.matches?'.5':z)+'×</button>'
 }).join('')+
 ((phase==='ready'&&!phone.matches||phase==='free')&&zoom>1?'<button data-act="resetzoom" aria-label="Reset framing zoom">'+icon('reset',16)+'</button>':'');
 if($('stops').dataset.html!==markup){$('stops').dataset.html=markup;$('stops').innerHTML=markup}
}
function sync(){
 scheduleFeed();
 const live=hasCamera(),idle=source==='idle';
 document.body.classList.toggle('atStart',idle&&screenName==='camera');
 const still=source==='demo'||source==='import';
 $('removePose').hidden=!stance;$('removeLook').hidden=activeLook==='Original';
 $('capture').classList.toggle('live',!!live);
 $('capture').classList.toggle('framing',phase==='guide'||phase==='sizing'||phase==='scanning');
 $('poseFade').hidden=!(stance&&!idle&&phase==='free'&&!countdown);
 $('fadeSlider').value=Math.round(stanceAlpha*100);
 if(stance)$('removePose').innerHTML=stance.name+icon('close',15);
 const pill=$('readyPill');pill.hidden=phase!=='ready';
 if(phase==='ready')pill.innerHTML=(frameNote(frameKind)||'Your frame')+'<b>Ready</b>';
 if(idle)closeMeter();
 if(activeLook!=='Original')$('removeLook').innerHTML=icon('film',15)+lookName(activeLook)+icon('close',15);
 $('endFrame').hidden=phase==='free'&&zoom===1;
 $('endFrame').setAttribute('aria-label',phase==='ready'?'Reset zoom':'Cancel framing');
 $('flipCam').innerHTML=icon(live?'flip':'camera',24);
 $('flipCam').setAttribute('aria-label',live?'Flip camera':'Open camera');
 $('capture').classList.toggle('idle',idle);$('welcome').hidden=!idle;
 $('previewTitle').textContent=phase==='guide'?(frameKind==='manual'?'Your frame':'Suggested frame'):'Frame preview';
 $('auto').innerHTML=icon('spark',20)+(phase==='guide'?'Suggest again':'Suggest frame');
 $('auto').disabled=phase==='scanning'||phase==='align';
 $('sourceBtn').innerHTML=still?icon('close',17)+'Camera':'<span class="liveDot"></span>Live'+icon('down',14);
 $('sourceBtn').dataset.act=still?'toCamera':'source';
 $('sourceBtn').setAttribute('aria-label',still?'Close photo and return to camera':'Camera sources');
 $('deviceBtn').innerHTML=icon(live?'flip':'camera')+(live?'Flip camera':'Use camera');
 $('poseLabel').textContent=stance?.name||'Off';$('lookLabel').textContent=lookName(activeLook);
 $('ctrlLabel').textContent=Object.keys(manualCtrl).length?'Custom':'';
 all('[data-act=ratio]').forEach(b=>{b.innerHTML=icon(ratio>=1?'frame':'portrait',18)+ratioName(ratio)+icon('down',14);b.setAttribute('aria-label','Aspect ratio '+ratioName(ratio))});
 all('[data-act=grid]').forEach(b=>{b.classList.toggle('active',prefs.grid);b.setAttribute('aria-pressed',String(prefs.grid))});
 all('[data-act=timer]').forEach(b=>{
   const count=live&&shots>1?'×'+shots:timer&&b.id==='timerQuick'?timer+'s':'',title=timer?timer+'s':'Timer';
   b.innerHTML=icon('timer')+'<span>'+title+'</span>'+(count?'<b>'+count+'</b>':'');
   b.classList.toggle('active',!!timer||live&&shots>1);
   b.setAttribute('aria-label','Self timer '+(timer?timer+' seconds':'off')+', '+(live?shots:1)+' shot'+(live&&shots>1?'s':''))
 });
 all('[data-act=poses]').forEach(b=>b.classList.toggle('active',!!stance));
 all('[data-act=looks]').forEach(b=>b.classList.toggle('active',activeLook!=='Original'));
 const t=document.querySelector('.topbar [data-act=torch]');t.hidden=!cap().torch;t.innerHTML=icon(manualCtrl.torch?'flash':'flashOff');t.classList.toggle('active',!!manualCtrl.torch);
 let action=phase==='ready'?'reset':['guide','sizing','align','scanning'].includes(phase)?'close':'spark';
 const label=action==='close'?'Cancel':action==='reset'?'Reset':'Suggest';
 for(const btn of [$('magic'),$('expandedSuggest')]){
   btn.innerHTML=icon(action==='spark'?'mark':action==='reset'?'switch':action,24)+'<span>'+label+'</span>';btn.classList.toggle('exit',action==='close');
   btn.setAttribute('aria-label',action==='close'?'Cancel framing':action==='reset'?'Reset zoom':'Suggest frame')
 }
 document.querySelector('.shutter').classList.toggle('ready',phase==='ready');
 refreshZoom();updateFilter(false);syncReadout();
 for(const b of all('button',$('stops')))b.disabled=optics.switching||['guide','sizing','align','scanning'].includes(phase);
}
function layout(){
 if(screenName!=='camera')return;
 $('capture').classList.toggle('idle',source==='idle');
 const box=$('viewBox'),bw=box.clientWidth,bh=box.clientHeight;
 if(!bw||!bh)return;
 let w=bw,h=bh,[iw,ih]=mediaSize();
 if(source==='import'&&iw&&ih){
   w=Math.min(bw,bh*iw/ih);h=w*ih/iw;
 }
 view.style.width=Math.round(w)+'px';view.style.height=Math.round(h)+'px';
 view.style.margin='auto';box.style.display='grid';box.style.placeItems='center';
 const s=Math.min(2,devicePixelRatio||1,1500/Math.max(w,h));
 const old=sensor.width/sensor.height;
 dimensions(sensor,w*s,h*s);dimensions(overlay,w*s,h*s);
 const edge=Math.min(240,w*.48);
 dimensions(horizonLayer,edge*s,edge*s);
 levelScale=horizonLayer.width/edge;
 lastLevelKey='';
 const changedAspect=Math.abs(old-sensor.width/sensor.height)>.005;
 const oldRatio=ratio,oldLimit=lensMax;
 if(!chosenRatio)ratio=source==='import'?original.width/original.height:phone.matches?.75:4/3;
 if((changedAspect||oldRatio!==ratio)&&(stillView||phase==='align')){
   stillView=null;zoom=1;cancelFrame();guidePrompt()
 }
 updateLimit();
 if((phase==='guide'||phase==='scanning')&&(changedAspect||oldLimit!==lensMax||oldRatio!==ratio)){
   cancelFrame();guidePrompt();
 }else if(crop&&phase!=='guide'&&phase!=='align'&&changedAspect){
   subjectLock=null;
   const k=crop;crop=Vision.bound({x:k.x+k.w/2,y:k.y+k.h/2},ratio*sensor.height/sensor.width,Math.min(1,Math.max(k.w,k.h)));
   tracker=null;hold=0
 }
 if(!phone.matches){
   const p=$('previewBox'),width=Math.min(p.clientWidth,p.clientHeight*ratio);preview.style.width=width+'px';preview.style.height=width/ratio+'px'
 }
 sync();render()
}

function drawOverlay(){
 const w=overlay.width,h=overlay.height,c=overlay.getContext('2d'),s=w/(view.clientWidth||w);
 c.clearRect(0,0,w,h);
 const rect=phase==='sizing'&&crop?safeFrame(crop):fullFrame(),x=(rect.x+(phase==='sizing'?offset.x:0))*w,y=(rect.y+(phase==='sizing'?offset.y:0))*h,a=rect.w*w,b=rect.h*h;
 const live=source==='live',on=!!crop&&phase==='sizing',gold='#ffda27';
 const line=(x1,y1,x2,y2,col,l=1)=>{c.strokeStyle=col;c.lineWidth=l*s;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()};
 const box=(x,y,w,h,r)=>{c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)};
 const dim=phase==='guide'?0:on?(live?.09:.17):.55;
 if(phase==='sizing'&&crop){
   const z=fmtZoom(Math.min(lensMax,zoom*fullFrame().w/rect.w));
   hint(rect.limited?z+' limit · Showing the closest frame':z+' · Let go to lock the size','help','draw')
 }
 c.fillStyle='rgba(0,0,0,'+dim+')';c.beginPath();c.rect(0,0,w,h);c.rect(x,y,a,b);c.fill('evenodd');
 if(prefs.grid){
   let whole=phone.matches||phase==="guide";let gx=whole?0:x,gy=whole?0:y,gw=whole?w:a,gh=whole?h:b;
   for(let t=1;t<=2;t++){let col='#ffffff58';line(gx+gw*t/3,gy,gx+gw*t/3,gy+gh,col,.75);line(gx,gy+gh*t/3,gx+gw,gy+gh*t/3,col,.75)}
 }
 if(stanceImage?.naturalWidth)drawPose(c,w,h,fullFrame());
 c.lineCap='round';c.lineJoin='round';
 if(on){
   c.save();c.shadowBlur=5*s;c.shadowColor='#0004';c.strokeStyle=gold;c.lineWidth=(phone.matches?2.7:2.1)*s;box(x,y,a,b,Math.min(9*s,a/5,b/5));c.stroke();c.restore();
   if(!phone.matches){
     const l=Math.min(22*s,a*.22,b*.22);
     for(let ix of [1,-1])for(let iy of [1,-1]){
       let px=ix>0?x:x+a,py=iy>0?y:y+b;
       c.strokeStyle=gold;c.lineWidth=4*s;c.beginPath();c.moveTo(px+l*ix,py);c.arcTo(px,py,px,py+l*iy,Math.min(8*s,l*.7));c.lineTo(px,py+l*iy);c.stroke()
     }
   }
   if(phase==='sizing'||(!live&&phone.matches)){
     c.fillStyle=gold;c.strokeStyle='#100f0a';c.lineWidth=1.7*s;c.beginPath();const handle=frameHandle(rect);c.arc(handle.x*w,handle.y*h,7.5*s,0,Math.PI*2);c.fill();c.stroke()
   }
 }
 paintLevel();
 if(on||phase==='ready'||phase==='align'){
   const cx=live||phone.matches?w/2:x+a/2,cy=live||phone.matches?h/2:y+b/2,col=(phase==='ready'||phase==='align')?'#50ef95':live||phone.matches?gold:'#fff';
   c.save();c.shadowBlur=3*s;c.shadowColor='#0008';line(cx-8*s,cy,cx+8*s,cy,col,1.7);line(cx,cy-8*s,cx,cy+8*s,col,1.7);c.restore()
 }

 if(phase==='guide')drawSuggestion(c,w,h,s);
 if(phase==='scanning'){const t=(performance.now()%850)/850;line(0,h*t,w,h*t,gold,1.3)}
}
let levelScale=1,lastLevelKey='',lastPreview=-Infinity,lastMotionRead=-Infinity;
function paintLevel(){
 const visible=isLive()&&prefs.level&&['free','ready','guide'].includes(phase)&&!countdown&&!(stance&&Level.poseDirection(performance.now(),facing==='user'));
 const now=performance.now(),v=visible?Level.status(now):null;
 const key=!v?'hidden':[v.kind,v.label,v.ok,Math.round(v.angle*4),Math.round(v.dx*260),Math.round(v.dy*260)].join('/');
 if(key===lastLevelKey)return;
 lastLevelKey=key;
 const c=horizonLayer.getContext('2d'),size=horizonLayer.width;
 c.clearRect(0,0,size,size);
 Level.draw(c,size,size,levelScale,visible,overlay.width)
}
// Map the same source rectangle used by drawPart() to a composited video
// layer. The video element continues presenting frames while JS is busy.
function paintLiveView(){
 const r=completeRect(),mirror=facing==='user'&&prefs.mirror;
 if(!r.w||!r.h||!video.videoWidth)return;
 const x=mirror?1+r.x/r.w:-r.x/r.w,y=-r.y/r.h;
 const sx=(mirror?-1:1)*video.videoWidth/r.w,sy=video.videoHeight/r.h;
 const transform='translate3d('+x*100+'%,'+y*100+'%,0) scale('+sx+','+sy+')';
 if(videoTransform!==transform){video.style.transform=transform;videoTransform=transform}
}
let videoTransform='';
function viewSnapshot(limit=640){
 if(!isLive())return sensor;
 const [w,h]=fit(sensor.width,sensor.height,limit),snap=cv(w,h);
 drawPart(snap.getContext('2d'),{x:0,y:0,w:1,h:1},w,h);
 return snap
}
function paintPreview(now,force=false){
 if(phone.matches||document.body.classList.contains('full')||!force&&now-lastPreview<100)return;
 lastPreview=now;
 const f=phase==='sizing'&&crop?safeFrame(crop):crop||fullFrame();
 const pw=Math.round(Math.min(480,380*ratio)),ph=Math.round(pw/ratio);
 const ctx=dimensions(preview,pw,ph);
 ctx.clearRect(0,0,pw,ph);drawPart(ctx,f,pw,ph)
}
function render(){
 if(screenName!=='camera'||!mediaSize()[0]||!sensor.width||(isLive()&&video.readyState<2))return;
 if(isLive())paintLiveView();
 else{
   const w=sensor.width,h=sensor.height,c=sensor.getContext('2d');
   if(stillView)c.clearRect(0,0,w,h);
   drawPart(c,{x:0,y:0,w:1,h:1},w,h)
 }
 drawOverlay();paintPreview(performance.now(),!isLive()||phase!=='align'&&phase!=='sizing')
}
async function detect(target=sensor){
 if(!('FaceDetector' in window))return [];
 try{
   const faces=await Promise.race([new FaceDetector({fastMode:true,maxDetectedFaces:6}).detect(target),sleep(370).then(()=>[])]);
   return faces.map(({boundingBox:b})=>({x:b.x/target.width,y:b.y/target.height,w:b.width/target.width,h:b.height/target.height}))
 }catch{return []}
}
// The guide never requests a camera zoom setting. Its viewport uses the
// camera's current field of view, advertised remaining range and source pixels.
let limited=false;
let lensMax=1, lensReported=false, lensPixels=1;
let anchor=null;
const isLive=()=>source==='live';
function updateLimit(){
 if(source==='idle'||!sensor.width||!sensor.height){lensMax=1;return}
 const [iw,ih]=mediaSize(),r=sensor.width/sensor.height,area=fullFrame(),whole=Math.min(iw,ih*r);
 const short=Math.min(whole*area.w,whole/r*area.h);
 const zrange=cap().zoom,setting=Number(stream?.getVideoTracks()[0]?.getSettings?.().zoom),active=setting>0?setting:1;
 lensReported=isLive()&&Number.isFinite(zrange?.max)&&zrange.max>0;
 // If a browser does not expose zoom, retain a minimum of 720 real pixels
 // on the short edge. No interpolated pixels are added at capture.
 lensPixels=Math.max(1,Math.floor(short/(isLive()?(lensReported?480:720):250)*100)/100);
 let rawMax=lensReported?zrange.max/active:Infinity;
 lensMax=Math.max(1,Math.floor(Math.min(lensPixels,rawMax,8)*100)/100);
 if(hasRear()&&!optics.half)optics.mainMax=lensMax;
 if(zoom>lensMax+1e-5){zoom=lensMax;stillView=null;cancelFrame()}
}
const fmtZoom=n=>lensValue(n)+'×';
function limitInfo(){
 return isLive()?'Zoom limit '+fmtZoom(lensMax)+(lensReported?' · camera range and resolution':' · based on video resolution'):'Zoom limit '+fmtZoom(lensMax)+' · based on photo resolution'
}
function safeFrame(f){
 const full=fullFrame(),required=Math.max(1,zoom*full.w/f.w);
 if(required<=lensMax+1e-9)return {...f,limited:false};
 const x=f.x+f.w*.5,y=f.y+f.h*.5;
 return {...Vision.bound({x,y},ratio*sensor.height/sensor.width,Math.min(1,zoom/lensMax)),limited:true}
}
function clearSuggestion(){
 $('zoom').hidden=false;$('frameLabel').hidden=true
}
function forgetScene(keep=false){
 anchor=keep&&isLive()&&video.readyState>=2?Vision.fingerprint(video):null;

}
function guidePrompt(){
 if(source!=='idle'){if(stance)posePrompt();else hint(phone.matches?(isLive()?'Point your camera and tap the ✦ button':'Tap a subject or press ✦ for a suggestion'):'Tap a subject or press Suggest frame','normal')}
}
function drawSuggestion(c,w,h,s){
 if(!crop)return;
 const x=(crop.x+offset.x)*w,y=(crop.y+offset.y)*h,a=crop.w*w,b=crop.h*h;
 const r=Math.min(10*s,a/6,b/6),gold='#ffda1c',ex=x+a/2,ey=y+b/2;
 c.save();c.lineCap='round';c.lineWidth=2.2*s;c.strokeStyle=gold;
 c.shadowColor='#372500a8';c.shadowBlur=4*s;
 c.setLineDash([3*s,7*s]);c.beginPath();c.moveTo(w/2,h/2);c.lineTo(ex,ey);c.stroke();c.setLineDash([]);
 c.lineWidth=1.9*s;c.beginPath();c.moveTo(w/2-9*s,h/2);c.lineTo(w/2+9*s,h/2);c.moveTo(w/2,h/2-9*s);c.lineTo(w/2,h/2+9*s);c.stroke();
 c.lineWidth=(phone.matches?3.4:3)*s;c.shadowColor='#ffc80077';c.shadowBlur=10*s;
 c.beginPath();if(c.roundRect)c.roundRect(x,y,a,b,r);else c.rect(x,y,a,b);
 c.stroke();
 if(frameKind==='manual'){
   const handle=frameHandle(crop);
   c.fillStyle=gold;c.strokeStyle='#271f02';c.lineWidth=1.5*s;c.shadowBlur=4*s;
   c.beginPath();c.arc(handle.x*w,handle.y*h,8*s,0,2*Math.PI);c.fill();c.stroke()
 }
 c.strokeStyle=progress?'#69ffa5':gold;c.lineWidth=2*s;
 c.beginPath();c.moveTo(ex-6*s,ey);c.lineTo(ex+6*s,ey);c.moveTo(ex,ey-6*s);c.lineTo(ex,ey+6*s);c.stroke();
 if(progress>0){
   c.shadowBlur=2*s;c.beginPath();c.arc(w/2,h/2,14*s,-Math.PI/2,-Math.PI/2+progress*Math.PI*2);c.stroke()
 }
 c.restore();
 const label=$('frameLabel'),W=view.clientWidth,H=view.clientHeight;
 label.style.opacity=(isLive()&&!tracker?.miss&&radial(targetDelta().x,targetDelta().y)<.095)?'0':'1';
 const half=Math.min(W/2,((label.offsetWidth||144)/2)+5);
 let cy=(y+b)/h*H+29;
 if(cy>H-83)cy=y/h*H-29;
 if(cy<28||cy>H-64)cy=clamp(ey/h*H<42?32:ey/h*H+32,30,Math.max(H-92,30));
 label.style.left=clamp(ex/w*W,half,W-half)+'px';
 label.style.top=cy+'px';
 label.style.setProperty('--direction',Math.atan2(ey-h/2,ex-w/2)+'rad')
}
// Track in the original view, not the zoomed canvas. Panning a digital crop
// cannot move the reference frame or create a second suggestion.
let subjectLock=null;
const trackCanvas=cv(144,108);
function guidanceSample(){
 const [w,h]=fit(sensor.width,sensor.height,144);
 const ctx=dimensions(trackCanvas,w,h);
 drawPart(ctx,{x:0,y:0,w:1,h:1},w,h);
 return Vision.trackingSample(trackCanvas)
}
function readTracker(lock){
 const b=lock.base,c=trackCanvas.getContext('2d'),w=trackCanvas.width,h=trackCanvas.height;
 c.save();
 if(lock.mirror){c.translate(w,0);c.scale(-1,1)}
 c.drawImage(video,b.x,b.y,b.w,b.h,0,0,w,h);
 c.restore();
 return trackCanvas
}
function beginSubject(f,scene){
 subjectLock=null;
 if(!isLive()||!prefs.tracking||['landscape','sunset','architecture','group'].includes(scene))return;
 const [w,h]=fit(sensor.width,sensor.height,144);
 dimensions(trackCanvas,w,h);
 const state={base:{...completeRect()},mirror:facing==='user'&&prefs.mirror,frame:{x:f.x,y:f.y,w:f.w,h:f.h},
   x:f.x,y:f.y,last:-Infinity,misses:0,moving:false};
 const img=readTracker(state);
 let features=Vision.begin(img,f.focus||f);
 if(features.pts.length<2)features=Vision.begin(img,f);
 if(features.pts.length<2)return;
 state.features=features;subjectLock=state
}
function shiftSubject(now){
 const p=subjectLock;
 if(!p||now-p.last<78||phase!=='ready')return;
 p.last=now;
 const movement=Vision.track(readTracker(p),p.features);
 if(!movement){
   if(++p.misses<6)return;
   subjectLock=null;
   hint('Tracking stopped · Framing kept','normal','target');
   return
 }
 p.misses=0;
 const f=p.frame;
 p.x=clamp(p.x+movement.x,0,1-f.w);p.y=clamp(p.y+movement.y,0,1-f.h);
 // Dampen pixel noise while catching up after fast movement.
 const delta=Math.hypot(p.x-f.x,p.y-f.y);
 if(delta<.0005)return;
 const mix=delta>.032?.87:.62;
 f.x+=(p.x-f.x)*mix;f.y+=(p.y-f.y)*mix;
 if(!p.moving&&delta>.009){
   p.moving=true;
   hint('Following subject · Tap the shutter','good','target')
 }
 if(stillView){
   const b=p.base,area=fullFrame();
   stillView.x=b.x+(p.mirror?1-f.x-f.w:f.x)*b.w-stillView.w*area.x;
   stillView.y=b.y+f.y*b.h-stillView.h*area.y
 }
}
function frameNote(scene){
 return ({portrait:'Portrait',group:'Group portrait',landscape:'Landscape',sunset:'Warm sky',dish:'Tabletop',architecture:'Architecture',manual:'Your frame'})[scene]||'Suggested frame'
}


// The target stays in scene coordinates. Screen displacement is only used to
// pan a still photo during practice. Live tracking comes from the video pixels.
let offset={x:0,y:0},observedAt=-Infinity,alignedSamples=0,progress=0,trackTick=-Infinity;
const settleTime=300,centreTolerance=.018;
function panPhoto(x=0,y=0){
 offset={x,y};
 sensor.style.transform=x||y?'translate('+x*100+'%,'+y*100+'%)':''
}
function releaseHold(){
 hold=0;alignedSamples=0;progress=0;observedAt=-Infinity
}
function targetDelta(){
 return {x:crop.x+crop.w/2+offset.x-.5,y:crop.y+crop.h/2+offset.y-.5}
}
function radial(x,y){
 return Math.hypot(x*sensor.width,y*sensor.height)/Math.min(sensor.width,sensor.height)
}
function showGuide(){
 if(!crop)return;
 const {x,y}=targetDelta(),d=radial(x,y),directions=[];
 if(Math.abs(x)*sensor.width>=Math.abs(y)*sensor.height*.4)directions.push(x>0?'right':'left');
 if(Math.abs(y)*sensor.height>=Math.abs(x)*sensor.width*.4)directions.push(y>0?'down':'up');
 if(isLive()&&tracker?.miss){
   const lost=tracker.outside&&directions.length?'Point back '+directions.join(' and '):'Find the subject again or tap a new one';
   hint(tracker.miss>8?lost:'Finding the subject…','help');return
 }
 if(d<=centreTolerance){
   hint(isLive()?'Hold steady':'Hold the frame here','good');return
 }
 if(frameKind==='manual'&&performance.now()<resizeTipUntil){
   hint('Drag the corner to size · Let go to lock','help');return
 }
 if(isLive())hint('Move the phone '+directions.join(' and '),'help');
 else hint('Drag the photo to line up the two crosses','help')
}
function makeTracker(){
 const frame=guidanceSample();
 const local=Vision.begin(frame,crop);
 const wide=Vision.begin(frame,fullFrame());
 const primary=local.pts.length>=2?local:wide;
 return {target:primary,initial:{...primary,pts:primary.pts.map(p=>({...p}))},
   original:{x:crop.x,y:crop.y},miss:0,checked:-Infinity,
   background:primary===wide?{...wide,pts:wide.pts.map(p=>({...p}))}:wide,since:0,outside:false}
}
function offer(f,scene){
 clearSuggestion();forgetScene();scanToken++;animation++;subjectLock=null;
 frameKind=scene;releaseHold();trackTick=-Infinity;
 const bounded=safeFrame(f);
 limited=!!(bounded.limited||f.limited);
 crop={x:bounded.x,y:bounded.y,w:bounded.w,h:bounded.h};
 phase='guide';
 tracker=isLive()?makeTracker():null;
 const label=$('frameLabel');
 label.innerHTML=frameNote(scene)+'<span>'+icon('right',16)+'</span>';
 label.hidden=false;showGuide();sync();render()
}
function hitIdea(point){
 if(!crop)return false;
 const x=point.x-offset.x,y=point.y-offset.y;
 return x>=crop.x&&x<=crop.x+crop.w&&y>=crop.y&&y<=crop.y+crop.h
}
// Check consistent displacement across multiple features. Keep the full
// target coordinates even when it moves beyond the edge of the display.
function guideMotion(now){
 const t=tracker;
 if(!t)return null;
 const frame=guidanceSample();
 const ox=crop.x-t.original.x,oy=crop.y-t.original.y;
 const fixed=t.initial.pts.length>=2?Vision.refine(frame,t.initial,ox,oy):null;
 let move;
 if(fixed){
   move={x:fixed.x-ox,y:fixed.y-oy};t.target=fixed.tracker
 }else move=Vision.track(frame,t.target);
 if(move&&t.target.pts.length<2)move=null;
 let bg=null;
 if(!move||t.since++%5===0){
   bg=Vision.track(frame,t.background);
   t.background=Vision.begin(frame,fullFrame());
   t.since=1
 }
 if(move){
   crop.x+=move.x;crop.y+=move.y;
   const d=targetDelta();
   t.outside=Math.abs(d.x)>.54||Math.abs(d.y)>.54;
   if(!t.outside){t.miss=0;return move}
 }
 t.miss++;
 if(!move&&bg&&t.miss>1&&t.background.pts.length>=3){
   crop.x+=bg.x;crop.y+=bg.y
 }
 // Recovery has to recognise the original detail. A similar camera speed,
 // an arbitrary high-contrast corner or a stale box cannot authorise zoom.
 if(now-t.checked>=155&&t.initial.pts.length>=2){
   t.checked=now;
   const found=Vision.locate(frame,t.initial);
   if(found){
     crop.x=t.original.x+found.x;crop.y=t.original.y+found.y;
     t.target=found.tracker;t.miss=0;t.outside=false;
     return null
   }
 }
 return null
}
function follow(now){
 if(phase!=='guide'||!crop)return;
 if(drag||countdown||busy||document.hidden||sheet.open||!$('meterPanel').hidden||screenName!=='camera'){
   releaseHold();return
 }
 if(now-trackTick<46)return;
 trackTick=now;
 const movement=isLive()?guideMotion(now):{x:0,y:0};
 const d=targetDelta();
 if(!movement||radial(d.x,d.y)>centreTolerance||radial(movement.x,movement.y)>.016){
   releaseHold()
 }else{
   if(now-observedAt>190)releaseHold();
   if(!alignedSamples)hold=now;
   observedAt=now;alignedSamples++;
   progress=clamp((now-hold)/settleTime);
   if(progress>=1&&alignedSamples>=4){
     if(isLive()){
       crop.x=clamp(crop.x,0,1-crop.w);crop.y=clamp(crop.y,0,1-crop.h);
       if(frameKind!=='manual')beginSubject(crop,frameKind)
     }
     align();return
   }
 }
 showGuide();
 drawOverlay()
}
function watchScene(now){
 if(!isLive()||busy||drag||countdown||sheet.open||document.hidden)return;
 if(prefs.level&&now-lastMotionRead>=130){
   lastMotionRead=now;Level.sampleVideo(video,now,facing==='user')
 }
 if(stance&&phase==='free'&&$('meterPanel').hidden)posePrompt(now);
 if(subjectLock){shiftSubject(now);paintLiveView()}
}


async function scan(animate=true){
 if(busy||drag||source==='idle'||screenName!=='camera'||!mediaSize()[0]||phase==='scanning'||phase==='align'||countdown)return;
 if(stillView||phase==='ready'){stillView=null;zoom=1}
 cancelFrame();const n=++scanToken;
 phase='scanning';hint('Finding your shot…','help');sync();render();
 try{
   const snap=isLive()?Vision.fingerprint(video):null;
   const frame=viewSnapshot();
   const faces=await detect(frame);if(n!==scanToken)return;
   const analysis=Vision.scan(frame,ratio,faces,lensMax/zoom);
   if(animate)await sleep(130);
   if(n!==scanToken||screenName!=='camera')return;
   if(isLive()&&Vision.difference(snap,Vision.fingerprint(video))>15){
     cancelFrame();sync();render();hint('Hold still, then tap Suggest again','help');return
   }
   if(analysis.flat||!analysis.candidates.length){
     cancelFrame();hint(analysis.light||(faces.length?'Step back to fit everyone in the frame.':'Try a scene with more detail.'),'help');sync();render();return
   }
   offer(analysis.candidates[0],analysis.scene)
 }catch(err){
   if(n!==scanToken)return;
   console.error(err);cancelFrame();sync();render();hint('Couldn’t find a frame. Tap Suggest to retry.','help')
 }
}


function finishReady(token){
 phase='ready';tracker=null;
 forgetScene(isLive());
 const atLimit=limited||lensMax-zoom<.01;
 const coaching=({portrait:'Leave space above the eyes',group:'Keep everyone inside the edges',dish:'Keep the rim in the frame',architecture:'Keep the verticals straight',landscape:'Keep the horizon level',sunset:'Keep the brightest sky in frame'})[frameKind];
 const label=limited?fmtZoom(zoom)+' limit · Move closer for more detail':atLimit?fmtZoom(zoom)+' limit · Tap the shutter':coaching?fmtZoom(zoom)+' · '+coaching:'Framed at '+fmtZoom(zoom)+' · Tap the shutter';
 hint(label,'good','check');sync();render();
 if(prefs.autoShot&&isLive())setTimeout(()=>{
   if(token===animation&&phase==='ready'&&isLive()&&!document.hidden&&!sheet.open&&screenName==='camera'&&!countdown&&Vision.difference(anchor,Vision.fingerprint(video))<13)take()
 },480)
}
// Interpolate the viewport, including lateral movement for off-centre shots.
// The selected part of the source stays in the output frame throughout.
function align(){
 if(!crop||phase!=='guide'||progress<1||alignedSamples<4)return;
 const token=++animation,start=performance.now(),from={...completeRect()},f=fullFrame(),t=part(crop);
 clearSuggestion();
 if(!isLive()){
   from.x-=offset.x*from.w;from.y-=offset.y*from.h;panPhoto();stillView=from
 }
 const goal={w:t.w/f.w,h:t.h/f.h,x:t.x-t.w*f.x/f.w,y:t.y-t.h*f.y/f.h};
 const z=clamp(zoom*f.w/crop.w,1,lensMax);
 phase='align';tracker=null;hint('Aligned','good','check');sync();render();
 function move(now){
   if(token!==animation||screenName!=='camera')return;

   const t0=clamp((now-start)/360),k=t0*t0*(3-2*t0);
   const rect={};
   for(let field of ['x','y','w','h'])rect[field]=from[field]+(goal[field]-from[field])*k;
   stillView=rect;crop={x:(t.x-rect.x)/rect.w,y:(t.y-rect.y)/rect.h,w:t.w/rect.w,h:t.h/rect.h};
   if(t.m)crop.x=1-crop.x-crop.w;
   render();
   if(t0<1)requestAnimationFrame(move);
   else{zoom=z;crop=null;finishReady(token)}
 }
 requestAnimationFrame(move)
}
function clickZoom(z){
 cancelFrame();stillView=null;zoom=clamp(z,1,lensMax);sync();render();
 forgetScene();hint(zoom===1?'Tap a subject or try Suggest':fmtZoom(zoom)+' · Tap a subject to frame it')
}
video.onresize=()=>{
 if(optics.switching||!isLive()||!video.videoWidth||!video.videoHeight)return;
 resetZoom();layout();guidePrompt()
};

// Process newly presented frames only. Still-photo practice uses animation
// frames while aligning. Idle screens, background tabs and editors do no work.
let feedId=null,videoFeed=false;
function stopFeed(){
 if(feedId!=null){
   if(videoFeed)video.cancelVideoFrameCallback?.(feedId);else cancelAnimationFrame(feedId)
 }
 feedId=null;lastTick=lastPreview=lastMotionRead=-Infinity
}
function scheduleFeed(){
 if(feedId!=null||screenName!=='camera'||document.hidden||source==='idle'||optics.switching||sheet.open)return;
 if(phase==='align')return;
 if(!isLive()&&phase!=='guide'&&phase!=='scanning')return;
 if(isLive()&&phone.matches&&!prefs.level&&phase==='free')return;
 videoFeed=isLive()&&typeof video.requestVideoFrameCallback==='function';
 feedId=videoFeed?video.requestVideoFrameCallback(feed):requestAnimationFrame(feed)
}
function feed(now){
 feedId=null;
 if(optics.switching||screenName!=='camera'||document.hidden||sheet.open||source==='idle'){
   releaseHold();return
 }
 scheduleFeed();
 if(phase==='align'||isLive()&&video.readyState<2)return;
 if(phase==='guide'){
   follow(now);
   if(isLive())paintPreview(now);
   return
 }
 if(now-lastTick<28)return;
 lastTick=now;
 if(phase==='scanning'){drawOverlay();return}
 if(!isLive()||drag||busy)return;
 watchScene(now);paintLevel();paintPreview(now)
}
sheet.addEventListener('close',scheduleFeed);
// A tap only sets the target and, if supported, the camera focus point.
// The only transition to framing zoom is the spatial and temporal check in follow().
function aim(point){
 const tr=stream?.getVideoTracks()[0],c=cap(),p=part({x:point.x,y:point.y,w:0,h:0});
 if(tr&&('pointsOfInterest' in c||navigator.mediaDevices?.getSupportedConstraints?.().pointsOfInterest)){
   const opts={...manualCtrl,...retainWide(),pointsOfInterest:[{x:clamp(p.x/video.videoWidth),y:clamp(p.y/video.videoHeight)}]};
   if(c.focusMode?.includes('single-shot'))opts.focusMode='single-shot';
   tr.applyConstraints({...captureQuality(),advanced:[opts]}).catch(()=>{})
 }
}
function placeFrame(point){
 const previous=phase==='guide'&&frameKind==='manual'?crop:null;
 cancelFrame();
 aim(point);
 const ar=ratio*sensor.height/sensor.width;
 // A live target can cross an edge. Its size stays within the zoom limit.
 const scale=previous?previous.w/fullFrame().w:Math.max(.42,zoom/lensMax);
 const rect=Vision.bound(point,ar,scale);
 if(isLive()){rect.x=point.x-rect.w/2;rect.y=point.y-rect.h/2}
 resizeTipUntil=lensMax>zoom+.01?performance.now()+1450:0;
 offer(rect,'manual')
}
const coord=e=>{let r=overlay.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)}};
const distance=(a,b)=>Math.hypot((a.x-b.x)*view.clientWidth,(a.y-b.y)*view.clientHeight);
const middle=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
function posePosition(pos){
 stancePoint={x:clamp(pos.x,.03,.97),y:clamp(pos.y,.03,.97)}
}
function drawPose(c,w,h,area){
 const r=Math.min(area.w*w/stanceImage.naturalWidth,area.h*h/stanceImage.naturalHeight)*stanceSize;
 const sw=stanceImage.naturalWidth*r,sh=stanceImage.naturalHeight*r;
 c.save();c.globalAlpha=stanceAlpha;c.translate(stancePoint.x*w,stancePoint.y*h);
 if(stanceMirror)c.scale(-1,1);
 c.drawImage(stanceImage,-sw/2,-sh/2,sw,sh);c.restore()
}
function posePrompt(now=performance.now()){
 if(!stance)return;
 const direction=isLive()&&prefs.level?Level.poseDirection(now,facing==='user'):'';
 hint(direction||'Drag to move · Pinch to size',direction?'help':'normal')
}
// Keep the handle on the opposite corner when the lower right is out of view.
function frameHandle(f){
 const right=f.x+f.w+offset.x<=1.01,bottom=f.y+f.h+offset.y<=1.01;
 return {x:f.x+offset.x+(right?f.w:0),y:f.y+offset.y+(bottom?f.h:0),sx:right?1:-1,sy:bottom?1:-1}
}
$('fadeSlider').oninput=e=>{stanceAlpha=+e.target.value/100;render()};
overlay.onpointerdown=e=>{
 if(busy||countdown||e.button!==0||phase==='align'||source==='idle')return;
 if(!drag&&!$('meterPanel').hidden){closeMeter();return}
 const p=coord(e);releaseHold();
 if(drag){
   if(drag.second!=null||drag.id===e.pointerId)return;
   if(drag.op!=='pose'&&phase!=='guide'&&phase!=='sizing')return;
   overlay.setPointerCapture(e.pointerId);
   const isPose=drag.op==='pose';
   drag.second=e.pointerId;drag.b=p;drag.a=drag.u||drag.p;
   drag.gesture={pose:isPose,mid:middle(drag.a,drag.b),distance:Math.max(1,distance(drag.a,p)),
     size:isPose?stanceSize:crop.w/fullFrame().w,pt:isPose?{...stancePoint}:{x:crop.x+crop.w/2,y:crop.y+crop.h/2}};
   drag.moved=true;if(!isPose)beginResize();return
 }
 let f=crop&&{...crop},op='new',origin=p;
 if(stance&&phase==='free')op='pose';
 else if(f&&phase==='guide'){
   const handle=frameHandle(f);
   if(frameKind==='manual'&&distance(p,handle)<=23){op='resize';origin=handle}
   else op=isLive()?'observe':'pan'
 }
 drag={p,f,origin,op,id:e.pointerId,moved:false,inside:op==='resize'||phase==='guide'&&hitIdea(p)&&!(tracker?.miss>8),startPan:{...offset},pose:{...stancePoint}};
 overlay.setPointerCapture(e.pointerId)
};
function beginResize(){
 resizeTipUntil=0;subjectLock=null;animation++;scanToken++;clearSuggestion();forgetScene();
 phase='sizing';tracker=null;frameKind='manual';sync()
}
overlay.onpointermove=e=>{
 if(!drag||(drag.id!==e.pointerId&&drag.second!==e.pointerId))return;
 const {p,origin:o,op,f,gesture:g}=drag,u=coord(e),dx=u.x-p.x,dy=u.y-p.y;
 drag.u=u;
 if(g){
   if(drag.id===e.pointerId)drag.a=u;else drag.b=u;
   const m=middle(drag.a,drag.b),pos={x:g.pt.x+m.x-g.mid.x,y:g.pt.y+m.y-g.mid.y};
   const next=g.size*distance(drag.a,drag.b)/g.distance;
   if(g.pose){stanceSize=clamp(next,.15,1.9);posePosition(pos);posePrompt()}
   else{
     const target=isLive()?g.pt:pos;
     crop=Vision.bound(target,ratio*sensor.height/sensor.width,clamp(next,zoom/lensMax,1));
     if(isLive()){crop.x=target.x-crop.w/2;crop.y=target.y-crop.h/2}
   }
   render();return
 }
 if(!drag.moved&&distance(p,u)<6)return;
 if(op==='pose'){
   drag.moved=true;posePosition({x:drag.pose.x+dx,y:drag.pose.y+dy});posePrompt();render();return
 }
 if(op==='resize'){
   if(!drag.moved){beginResize();drag.moved=true}
   // Project the finger onto the diagonal. Changing size never moves a live target.
   const full=fullFrame(),w=full.w*view.clientWidth,h=full.h*view.clientHeight;
   const step=(dx*o.sx*view.clientWidth*w+dy*o.sy*view.clientHeight*h)/(w*w+h*h);
   const size=clamp(f.w/full.w+2*step,zoom/lensMax,1);
   const mid={x:f.x+f.w/2,y:f.y+f.h/2};
   crop=Vision.bound(mid,ratio*sensor.height/sensor.width,size);
   if(isLive()){crop.x=mid.x-crop.w/2;crop.y=mid.y-crop.h/2}
   render();return
 }
 if(op==='observe'){resizeTipUntil=0;drag.moved=true;return}
 if(op==='pan'){
   resizeTipUntil=0;drag.moved=true;
   const px=.5-f.x-f.w/2,py=.5-f.y-f.h/2;
   panPhoto(clamp(drag.startPan.x+dx,Math.min(0,px)-.12,Math.max(0,px)+.12),
            clamp(drag.startPan.y+dy,Math.min(0,py)-.12,Math.max(0,py)+.12));
   showGuide();drawOverlay();return
 }
 if(!drag.moved){drag.moved=true;beginResize();if(op==='new'){panPhoto();crop=null}}
 {
   const ar=ratio*sensor.height/sensor.width,rx=u.x>=o.x,ry=u.y>=o.y;
   const fw=Math.min(Math.max(Math.abs(u.x-o.x),Math.abs(u.y-o.y)*ar,.025),rx?1-o.x:o.x,ar*(ry?1-o.y:o.y));
   if(fw>.001)crop={x:rx?o.x:o.x-fw,y:ry?o.y:o.y-fw/ar,w:fw,h:fw/ar}
 }
 render()
};
function release(e){
 if(!drag||(drag.id!==e.pointerId&&drag.second!==e.pointerId))return;
 const d=drag;drag=null;
 if(!d.moved){
   if(!d.inside)placeFrame({x:clamp(d.p.x-offset.x),y:clamp(d.p.y-offset.y)});
   return
 }
 if(d.op==='pose'||(['pan','observe'].includes(d.op)&&!d.gesture))return;
 if(crop&&crop.w>.015&&crop.h>.015){
   offer(safeFrame(crop),'manual')
 }else{cancelFrame();sync();render();guidePrompt()}
}
overlay.onpointerup=release;
overlay.onpointercancel=e=>{
 if(!drag||e.pointerId!==drag.id&&e.pointerId!==drag.second)return;
 if(phase==='sizing'){cancelFrame();sync();render();guidePrompt()}
 drag=null
};

function dismissFrame(){
 if(phase==='guide'||phase==='scanning'||phase==='sizing'){
   cancelFrame();if(stillView){phase='ready';frameKind='manual'}sync();render()
 }else resetZoom();
 guidePrompt()
}
function magic(){
 if(phase==='free')return scan();
 dismissFrame()
}
function idleCamera(){
 setExpanded(false);resumeLive=false;stopStream();source='idle';original=sample;newSource();hint('Open the camera to begin.');
}
function newSource(){
 if(source!=='import')importFileBlob=null;
 closeMeter();stopCountdown();clearSeries();trigger++;
 cancelFrame();zoom=1;stillView=null;ev=0;activeLook='Original';explicitLook=false;stance=null;stanceImage=null;
 if(!chosenRatio)ratio=source==='import'?original.width/original.height:phone.matches?.75:4/3;
 sync();layout()
}
function displayPhoto(el,type='import',dt=Date.now(),file=null){
 importFileBlob=file;stopStream();source=type;original=el;sceneDate=dt;showScreen('camera');newSource();
 guidePrompt()
}
async function showDemo(){if(!demoLoaded)await sample.decode().catch(()=>{});if(sample.naturalWidth)return displayPhoto(sample,'demo');toast('Demo unavailable. Please import a photo.')}
async function importPhoto(file,pose=false){
 if(!file)return;
 if(!pose&&Dng.accepts(file))return RawImport.files([file]);
 try{
   let img=await loadImage(file);closeSheet();
   if(pose){
     stance={name:'My reference',id:'custom'};stanceImage=img;stancePoint={x:.5,y:.5};stanceAlpha=.42;stanceSize=1;stanceMirror=false;sync();render();
     posePrompt();return
   }
   await displayPhoto(img,'import',file.lastModified||Date.now(),file);
 }catch(e){toast('Couldn’t open this image. Choose a JPEG, PNG or WebP.')}
}
function sourceMenu(){
 const available=hasRear()&&cameraId()&&rearCandidates().length&&!optics.half;
 const wideOptions=hasRear()?'<h3 class="sectionTitle">Ultra Wide</h3>'+
  (hasUltra()?'<p>0.5× is available on the zoom strip.</p>':'<p>This camera hasn’t reported a 0.5× view.</p>')+
  (prefs.wideCamera?rowBtn('unpairWide','reset','Remove 0.5× pairing'):available?rowBtn('pairWideMenu','frame','Choose 0.5× camera'):''):'';
 const lenses=lensDevices.map((d,i)=>choice('useLens','Camera '+(i+1),i,d.deviceId===stream?.getVideoTracks()[0]?.getSettings()?.deviceId)).join('');
 modal('Photo source',rowBtn('device','camera',hasCamera()?'Switch camera':'Use camera',hasCamera()?'Flip':'Live')+rowBtn('import','image','Import photo')+rowBtn('rawImport','aperture','Import ProRAW','DNG')+rowBtn('demo','image','Demo photo','Positano')+(hasCamera()?rowBtn('stop','close','Turn camera off'):'')+wideOptions+(hasCamera()&&lensDevices.length>1?'<h3>Available cameras</h3><div id="lenses">'+lenses+'</div>':'')+'<p>Your photos stay in this browser unless you choose a destination to share them.</p>');
 all('#lenses button').forEach((b,i)=>{if(lensDevices[i].label)b.firstChild.textContent=lensDevices[i].label})
}
async function openCam(change=false,deviceId=null,resume=false){
 const restore=resume&&optics.resumeHalf&&facing==='environment';
 closeSheet();const hadCamera=hasCamera();if(change&&hadCamera)facing=facing==='user'?'environment':'user';
 stopStream();let id=requested;
 Object.assign(optics,{id:'',wide:'',half:false,native:false,failed:false});
 if(!deviceId){optics.main='';optics.mainMax=1}
 if(hadCamera){source='idle';original=sample;newSource()}
 $('openLive').disabled=true;$('openLive').textContent='Opening camera…';
 hint('Waiting for camera access…','help','camera');
 let media=null;
 try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error('unavailable');
   media=await cameraRequest(deviceId,facing,phone.matches);
   if(requested!==id||screenName!=='camera'){media.getTracks().forEach(t=>t.stop());return}
   stream=media;video.srcObject=stream;await video.play();
   if(id!==requested)return;
   const track=stream.getVideoTracks()[0];
   facing=track.getSettings().facingMode||(frontLabel(track.label)?'user':wideLabel(track.label)?'environment':facing);
   track.onended=()=>{if(stream===media){idleCamera();toast('Camera stopped. Tap Open camera to restart.')}};
   source='live';resumeLive=true;
   readOptics(track,deviceId);Level.start();newSource();guidePrompt();
   if(change&&hadCamera&&facing===lastFacing)toast('Same lens. See Settings → Photo source for cameras.');
   try{
     const cameras=(await navigator.mediaDevices.enumerateDevices()).filter(t=>t.kind==='videoinput'&&t.deviceId);
     if(stream===media){
       lensDevices=cameras;readOptics(track,deviceId);updateLimit();sync()
     }
   }catch{}
   lastFacing=facing;
   if(restore&&stream===media&&hasUltra()&&!optics.half)await selectZoom(.5)
 }catch(e){
   if(media)media.getTracks().forEach(t=>t.stop());
   if(id!==requested)return;
   setExpanded(false);resumeLive=false;stopStream();layout();guidePrompt();
   const message=(!isSecureContext||!navigator.mediaDevices)?'Open the HTTPS app link in Safari or Chrome to use your camera.':e.name==='NotAllowedError'?'Allow camera access in your browser’s site settings. If you’re in a preview, open the app link directly in Safari or Chrome.':e.name==='NotReadableError'?'Close any other apps using the camera, then try again.':'No camera is available here. Open the app on a phone, or import a photo.';
   modal('Camera unavailable','<p>'+message+'</p><button class="btn primary widebtn" data-act="import">Import a photo</button><button class="btn widebtn" data-act="device">Try again</button>')
 }finally{
    $('openLive').disabled=false;$('openLive').innerHTML=icon('camera')+'Open camera'
 }
}
let lastFacing='environment';
async function hardware(k,v){
 const tr=stream?.getVideoTracks()[0];if(!tr)return false;
 const cfg=cap(),st=liveSettings(),request={...manualCtrl};
 const manual=k==='iso'||k==='exposureTime';
 if(typeof v==='number'){
   if(!Number.isFinite(v)||!hasMeterRange(k,st,cfg))return false;
   v=clamp(v,cfg[k].min,cfg[k].max)
 }
 if(manual){
   delete request.exposureCompensation;
   if(cfg.exposureMode?.includes('manual'))request.exposureMode='manual';
   const other=k==='iso'?'exposureTime':'iso';
   if(hasMeterRange(other,st,cfg)&&st[other]>0)request[other]=clamp(st[other],cfg[other].min,cfg[other].max)
 }
 if(k==='colorTemperature'&&cfg.whiteBalanceMode?.includes('manual'))request.whiteBalanceMode='manual';
 request[k]=v;
 try{
   await tr.applyConstraints({...captureQuality(),advanced:[{...request,...retainWide()}]});
   if(tr!==stream?.getVideoTracks()[0])return false;
   const now=liveSettings(),applied=now[k];
   if(typeof v==='boolean'){
     if(applied!==undefined&&applied!==v)throw Error()
   }else{
     const tolerance=Math.max(.001,(cfg[k]?.step||0)*.51,Math.abs(v)*.01);
     if(!Number.isFinite(applied)||Math.abs(applied-v)>tolerance)throw Error();
     if(manual&&now.exposureMode&&now.exposureMode!=='manual')throw Error()
   }
   for(const field of Object.keys(request))if(now[field]!==undefined)request[field]=now[field];
   manualCtrl=request;sync();return true
 }catch{
   if(tr===stream?.getVideoTracks()[0]){closeSheet();syncReadout();toast('This camera couldn’t apply that setting.')}
   return false
 }
}
// A burst keeps only compressed frames and small previews while choosing a shot.
let series=[],seriesUrls=[];
function clearSeries(){
 seriesUrls.forEach(u=>URL.revokeObjectURL(u));seriesUrls=[];series=[]
}
function stopCountdown(){
 countdown=0;$('count').hidden=true;document.querySelector('.shutter').classList.remove('busy');
 $('capture').classList.remove('timing')
}
async function freezeFrame(previewShot){
   const f=fullFrame(),area=part(f),[iw,ih]=mediaSize();
   if(Math.min(area.w,area.h)<10)throw Error();
   const keep=!!prefs.keepOriginal;
   const existing=keep&&source==='import'&&/^image\/(jpeg|png|webp|avif|heic|heif)$/i.test(importFileBlob?.type||'')?importFileBlob:null;
   // Freeze one video frame. Both the saved original and the working crop
   // come from these same pixels, with no viewfinder overlays or CSS filters.
   let frozen;
   if(!existing){
     frozen=keep?cv(iw,ih):cv(...fit(area.w,area.h,prefs.size));
     const ctx=frozen.getContext('2d');
     if(keep)ctx.drawImage(src(),0,0,iw,ih);
     else drawPart(ctx,f,frozen.width,frozen.height)
   }
   const d=source==='live'?Date.now():sceneDate,setting=stream?.getVideoTracks()[0].getSettings()||{};
   const spec={date:d,source:source==='live'?(facing==='user'?'Front camera':'Rear camera'):source==='demo'?'Demo photo':'Imported photo',
     zoom:lensValue(Math.min(lensMax,zoom*fullFrame().w/f.w)),iso:setting.iso||null,time:setting.exposureTime||null};
   $('flash').animate?.([{opacity:.93},{opacity:0}],{duration:235});
   if(keep){
     spec.masterWidth=iw;spec.masterHeight=ih;
     spec.region=Reframe.rectangle(area,iw,ih);spec.shot={...spec.region};
   }
   let thumb=null;
   if(previewShot){
     const small=cv(...fit(area.w,area.h,380));
     drawPart(small.getContext('2d'),f,small.width,small.height);thumb=await toBlob(small,.84)
   }
   const raw=existing||await toBlob(frozen,.985);
   if(frozen)frozen.width=1;

   const opt=Film.defaults();opt.look=activeLook;opt.ev=ev;
   return {raw,spec,opt,thumb,finish:source==='live'&&prefs.autoFinish&&!explicitLook&&activeLook==='Original'}
}
async function reviewShot(index){
 const shot=series[index];if(!shot||busy)return;
 busy=true;clearSeries();closeSheet();
 try{
   if(source==='live'){cancelFrame();stopStream();source='idle';original=sample;zoom=1;stillView=null}
   await startEdit(shot.raw,shot.spec,shot.opt,null,'camera',shot.finish)
 }catch(err){console.error(err);layout();toast('Couldn’t open that shot. Try a lower resolution.')}
 finally{busy=false}
}
async function take(){
 if(countdown){trigger++;stopCountdown();clearSeries();return}
 if(source==='idle'){openCam();return}
 if(busy||drag||screenName!=='camera'||phase==='scanning'||phase==='align'||!mediaSize()[0])return;
 if(phase==='guide'){cancelFrame();sync();render()}
 closeMeter();clearSeries();
 const ticket=++trigger,total=isLive()?shots:1,active=()=>ticket===trigger&&screenName==='camera';
 try{
   for(let i=0;i<total;i++){
     const delay=i?3:timer;
     if(delay){
       document.querySelector('.shutter').classList.add('busy');$('count').hidden=false;
       $('capture').classList.add('timing');
       for(let n=delay;n>0;n--){
         countdown=n;$('count').innerHTML=n+(total>1?'<small>Shot '+(i+1)+' of '+total+'</small>':'');
         await sleep(1000);if(!active())return
       }
       stopCountdown()
     }
     busy=true;const shot=await freezeFrame(total>1);busy=false;
     if(!active()||document.hidden){clearSeries();return}
     series.push(shot)
   }
   if(series.length===1)return reviewShot(0);
   seriesUrls=series.map(f=>URL.createObjectURL(f.thumb));
   modal('Pick a shot','<p>Choose one photo to edit. The other shots will be discarded.</p><div class="series">'+seriesUrls.map((url,i)=>'<button data-act="reviewShot" data-val="'+i+'"><img src="'+url+'" alt="Shot '+(i+1)+'"></button>').join('')+'</div>')
 }catch(e){console.error(e);stopCountdown();busy=false;clearSeries();toast('Couldn’t read that frame. Try a wider view.')}
}
sheet.addEventListener('close',()=>{if(!sheet.open&&seriesUrls.length)clearSeries()});
