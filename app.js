"use strict";
const ratios=[['3:4',.75],['4:5',.8],['1:1',1],['9:16',9/16],['4:3',4/3],['5:4',1.25],['3:2',1.5],['16:9',16/9]];
function ratioName(r){return ratios.find(x=>Math.abs(x[1]-r)<.003)?.[0]||'Original'}
// Compact live readings. No pixel reads or extra video-frame callbacks.
// exposureTime uses units of 100 microseconds in Image Capture.
let meterKey='',wideRatio=false,readoutTimer=null;
function liveSettings(){
 try{return stream?.getVideoTracks()[0]?.getSettings?.()||{}}catch{return {}}
}
function shutterLabel(v){
 if(!Number.isFinite(v)||v<=0)return '—';
 return v<=5000?'1/'+Math.round(10000/v):+(v/10000).toFixed(2)+'s'
}
function biasLabel(v){
 const x=Math.round(10*v)/10;
 return !x?'±0':(x>0?'+':'−')+Math.abs(x)
}
function manualExposure(st){
 return st.exposureMode==='manual'||(!st.exposureMode&&(manualCtrl.iso!=null||manualCtrl.exposureTime!=null))
}
function meterLabel(k,v){
 if(k==='iso')return 'ISO '+(Number.isFinite(v)&&v>0?Math.round(v):'—');
 if(k==='exposureTime')return shutterLabel(v);
 if(k==='colorTemperature')return Math.round(v)+' K';
 return biasLabel(v)+' EV'
}
function hasMeterRange(k,st,cfg){
 if(!(cfg[k]?.max>cfg[k]?.min)||!Number.isFinite(st[k]))return false;
 if(k==='iso'||k==='exposureTime')return !cfg.exposureMode?.length||cfg.exposureMode.includes('manual');
 if(k==='exposureCompensation')return !manualExposure(st);
 return true
}
function biasKey(st,cfg){
 return !ev&&hasMeterRange('exposureCompensation',st,cfg)?'exposureCompensation':'ev'
}
function suspendReadout(){
 if(readoutTimer!==null)clearTimeout(readoutTimer);
 readoutTimer=null
}
function readoutText(id,text){
 const b=$(id);
 if(b.textContent!==text){
   b.textContent=text;
   if(id==='stripSpeed')b.setAttribute('aria-label','Shutter speed '+(text==='—'?'unavailable':text));
   if(id==='stripEV')b.setAttribute('aria-label','Exposure '+text+' EV')
 }
}
function pollReadout(){
 suspendReadout();
 if($('exposureStrip').hidden||screenName!=='camera'||!hasCamera()||document.hidden||sheet.open)return;
 const st=liveSettings(),manual=manualExposure(st);
 const cameraEV=!manual&&Number.isFinite(st.exposureCompensation)?st.exposureCompensation:0;
 const bias=ev+cameraEV;
 readoutText('stripSpeed',shutterLabel(st.exposureTime));
 readoutText('stripISO',meterLabel('iso',st.iso));
 readoutText('stripEV',biasLabel(bias));
 $('stripAuto').classList.toggle('active',!manual&&Math.abs(bias)<.05);
 $('stripAuto').setAttribute('aria-pressed',String(!manual&&Math.abs(bias)<.05));
 $('stripSpeed').classList.toggle('active',manual&&st.exposureTime>0);
 $('stripISO').classList.toggle('active',manual&&st.iso>0);
 $('stripEV').classList.toggle('active',Math.abs(bias)>=.05);
 // A camera with no exposure telemetry has nothing to poll.
 if(st.iso>0||st.exposureTime>0||Number.isFinite(st.exposureCompensation))
   readoutTimer=setTimeout(pollReadout,500)
}
function syncReadout(){
 const live=!!hasCamera()&&screenName==='camera',open=!$('meterPanel').hidden;
 const visible=live&&!open&&prefs.exposureStrip!==false;
 $('exposureStrip').hidden=!visible;
 $('capture').classList.toggle('readout',visible);
 const top=$('liveControls');
 top.classList.toggle('active',open||visible);
 top.setAttribute('aria-expanded',String(open||visible));
 top.setAttribute('aria-label',open?'Close exposure controls':live?(visible?'Hide exposure readings':'Show exposure readings'):'Exposure controls');
 pollReadout()
}
function closeMeter(){
 $('meterPanel').hidden=true;$('capture').classList.remove('metering');syncReadout()
}
function toggleReadout(){
 if(!$('meterPanel').hidden)return closeMeter();
 if(!hasCamera())return meter();
 prefs.exposureStrip=prefs.exposureStrip===false;remember();syncReadout()
}
function editReading(key){
 const st=liveSettings(),cfg=cap();
 if(key==='bias')return meter(biasKey(st,cfg));
 if(!hasMeterRange(key,st,cfg)){
   const name=key==='iso'?'ISO':'Shutter speed';
   toast(name+(st[key]>0?' is read-only on this camera.':' is unavailable in this browser.'));return
 }
 meter(key)
}
function meter(key){
 const panel=$('meterPanel'),st=liveSettings(),cfg=cap();
 if(!panel.hidden&&key===undefined){closeMeter();return}
 const fields=['exposureTime','iso','colorTemperature','exposureCompensation'].filter(k=>hasMeterRange(k,st,cfg));
 if(!fields.includes('exposureCompensation')||ev)fields.push('ev');
 meterKey=fields.includes(key)?key:fields.at(-1);
 const limits=k=>k==='ev'?{min:-2,max:2,step:.1}:cfg[k];
 const value=k=>k==='ev'?ev:clamp(st[k],limits(k).min,limits(k).max);
 const r=limits(meterKey);
 const names={iso:'ISO',exposureTime:'Shutter speed',ev:'Digital exposure',exposureCompensation:'Exposure compensation',colorTemperature:'White balance'};
 panel.innerHTML='<div class="meterKeys"><button data-act="meterAuto">Auto</button>'+
   fields.map(k=>'<button class="'+(meterKey===k?'selected':'')+'" data-act="meterField" data-val="'+k+'">'+meterLabel(k,value(k))+'</button>').join('')+
   '<button data-act="closeMeter" aria-label="Close controls">'+icon('close',18)+'</button></div>'+
   rangeHTML(meterKey,names[meterKey],value(meterKey),r.min,r.max,r.step||.01)+
   scaleLabels(r.min,r.max,x=>meterLabel(meterKey,x).replace('ISO ','').replace(' EV',''))+
   '<div class="meterCaption">'+names[meterKey]+'</div>';
 $('capture').classList.add('metering');panel.hidden=false;
 syncReadout();all('input',panel).forEach(paintRange)
}
$('meterPanel').addEventListener('input',e=>{
 const el=e.target,k=el.dataset.k;if(!k)return;
 paintRange(el);
 $('meterPanel').querySelector('.selected').textContent=meterLabel(k,+el.value);
 if(k==='ev'){ev=+el.value;updateFilter()}
});
$('meterPanel').addEventListener('change',async e=>{
 const el=e.target,k=el.dataset.k;if(!k||k==='ev')return;
 await hardware(k,+el.value);if(!$('meterPanel').hidden&&meterKey===k)meter(k)
});
async function meterAuto(){
 ev=0;updateFilter();closeMeter();
 const track=stream?.getVideoTracks()[0],st=liveSettings(),cfg=cap();
 if(!track)return;
 const manual=manualExposure(st),bias=Math.abs(st.exposureCompensation||0)>.001;
 if(!manual&&!bias&&!['exposureMode','exposureTime','iso','exposureCompensation'].some(k=>k in manualCtrl))return;
 const next={...manualCtrl};
 for(const k of ['exposureMode','exposureTime','iso','exposureCompensation'])delete next[k];
 const restore={...next,...retainWide()};
 if(cfg.exposureMode?.includes('continuous'))restore.exposureMode='continuous';
 if(cfg.exposureCompensation?.min<=0&&cfg.exposureCompensation?.max>=0)restore.exposureCompensation=0;
 try{
   await track.applyConstraints({...captureQuality(),advanced:[restore]});
   if(track!==stream?.getVideoTracks()[0])return;
   const actual=liveSettings();
   if(actual.exposureMode==='manual'||Math.abs(actual.exposureCompensation||0)>.05)throw Error();
   manualCtrl=next;sync()
 }catch{
   if(track===stream?.getVideoTracks()[0]){syncReadout();toast('Auto exposure couldn’t be restored. Try reopening the camera.')}
 }
}
sheet.addEventListener('close',syncReadout);
function timerMenu(){
 const seg=(title,action,values,current)=>'<div class="segments"><span>'+title+'</span><div>'+
   values.map(([value,label])=>'<button data-act="'+action+'" data-val="'+value+'" aria-pressed="'+(current===value)+'">'+label+'</button>').join('')+'</div></div>';
 modal('Self timer',seg('Delay','setTimer',[[0,'Off'],[3,'3s'],[10,'10s']],timer)+
 (isLive()?seg('Shots','setShots',[[1,'1'],[3,'×3'],[5,'×5']],shots)+(shots>1?'<small>3s between shots</small>':''):''))
}

function ratioMenu(orientation){
 wideRatio=orientation==='wide'||(!orientation&&ratio>1);
 const current=isLive()?part(fullFrame()):null;
 const sizes=current?[1600,2400,3072].filter(n=>n<Math.max(current.w,current.h)).concat([4096]):[];
 const [width,height]=current?fit(current.w,current.h,prefs.size):[];
 const resolution=current?'<div class="captureSize"><small>JPEG · '+width+' × '+height+'</small>'+(sizes.length>1?'<div class="segments"><div>'+sizes.map(n=>'<button data-act="captureSize" data-val="'+n+'" aria-pressed="'+(n===prefs.size||n===4096&&!sizes.includes(prefs.size))+'">'+(n===4096?'Max':n)+'</button>').join('')+'</div></div>':'')+'</div>':'';
 const items=ratios.filter(([name,n])=>wideRatio?n>=1:n<=1);
 if(wideRatio)items.sort((a,b)=>Math.abs(a[1]-4/3)-Math.abs(b[1]-4/3));
 if(source==='import'&&!items.find(([name,r])=>Math.abs(r-original.width/original.height)<.001))items.push(['Original',original.width/original.height]);
 modal('Aspect ratio','<div class="segments"><div><button data-act="orientRatio" data-val="vertical" aria-pressed="'+!wideRatio+'">'+icon('portrait',15)+'Vertical</button><button data-act="orientRatio" data-val="wide" aria-pressed="'+wideRatio+'">'+icon('frame',15)+'Wide</button></div></div>'+
 items.map(([k,r])=>choice('setRatio',icon(r<=1?'portrait':'frame',16)+k,r,Math.abs(r-ratio)<.001)).join('')+RawImport.controls()+resolution+
 (source==='import'?rowBtn('whole','expand','Use full frame'):''))
}
function toggle(name,k){return '<label class="toggle">'+name+'<input data-pref="'+k+'" type="checkbox" '+(prefs[k]?'checked':'')+'></label>'}
function settings(){
 modal('Settings',rowBtn('source','camera','Photo source',source==='demo'?'Demo':source==='import'?'Photo':source==='idle'?'Off':'Live')+rowBtn('gallery','gallery','Library')+
  rowBtn('import','image','Import a photo')+rowBtn('rawImport','aperture','Import ProRAW','DNG')+(source!=='idle'?rowBtn('looks','film','Film look',lookName(activeLook))+rowBtn('controls','aperture','Camera controls'):'')+
  '<h3 class="sectionTitle">Framing</h3>'+
  toggle('Follow suggested subjects after zoom','tracking')+
  '<p>Tap a subject and drag the yellow corner to size the frame. Let go to lock its size. For one suggested frame, press ✦. Point the camera towards the box until both crosses meet. Hold steady to zoom automatically. For a photo, drag the image instead.</p>'+
  '<h3 class="sectionTitle">Camera</h3>'+
  toggle('High resolution camera','highResolution')+
  '<p>Off requests 1080p for a smoother live view. Turn on to request 4K for more detail and zoom. Actual resolution depends on the camera.</p>'+
  toggle('Suggest a look on capture','autoFinish')+
  '<p>Open new camera shots with a recommended look and a thin border. Undo restores the original shot. Choosing a look in the camera takes priority.</p>'+
  toggle('Exposure readings','exposureStrip')+toggle('Rule of thirds grid','grid')+toggle('Level and steadiness','level')+toggle('Auto shutter when aligned','autoShot')+toggle('Mirror selfies','mirror')+
  (prefs.level&&Level.permissionNeeded()?rowBtn('motion','target','Allow motion access','Enable level'):'')+
  '<p>Follow the rotation arrow until the line turns green. Pose mode can also tell you to tilt up or down with motion access. An ≈ marks a tilt estimate from edges in the scene. If tilt is unavailable, the camera can still check for movement.</p>'+
  '<h3 class="sectionTitle">Library</h3>'+toggle('Keep uncropped originals','keepOriginal')+
  '<p>Save the full image on this device, including anything outside the crop. This uses extra storage. Imported originals may contain location data.</p>'+
  '<h3 class="sectionTitle">Maximum export size</h3><div class="group">'+[1600,2400,3072,4096].map(n=>'<button class="'+(prefs.size===n?'selected':'')+'" data-act="size" data-val="'+n+'">'+n+' px</button>').join('')+'</div>'+
  '<p>Limited by the camera resolution and zoom. Larger photos use more storage.</p>'+
  rowBtn('about','lock','About & privacy'))
}
function about(){
 modal('About Framewise','<p>Independent camera and photo editor. You can use it without an account, payment or API key. Every photo is processed locally.</p><h3>How framing works</h3><p>The camera looks for subjects using detail and colour contrast. A small neural network trained on sample layouts scores placement, size and space around the subject. It also uses faces when your browser can detect them. Tap Suggest for a single framing recommendation. The app checks for faces, horizon lines, colour patterns and other composition cues. It can follow a subject by matching small areas of detail across camera frames. Fast movement or low light may break tracking. Tap to choose a subject. The yellow box follows the scene as you move your phone. Line up both crosses and hold steady for automatic zoom. If tracking loses detail, aim back at the subject or select another point. Select 0.5× to use Ultra Wide on supported rear cameras. If your phone hides lens names, choose the wider lens in Photo source. Digital framing is limited by the stream resolution and camera range.</p><h3>Suggested edits</h3><p>After capture, Auto compares edits on a small copy of your photo. A local model trained on examples of lighting and colour changes scores the results. Each tab considers your other edits. Preview a suggestion, then choose Apply or Cancel. Your photos are never used to train the model.</p><h3>Storing photos</h3><p>Saved shots and adjustments live in this browser. With Keep uncropped originals on, you can reframe the full image or download it from Photo options. Only the edited JPEG is used by Share photo. Clearing site data, changing browsers or leaving a private session can remove them. Download a JPEG to keep a separate copy.</p><h3>Camera access</h3><p>Use the HTTPS link in Safari or Chrome. Lens and exposure controls depend on your browser. The web camera saves JPEGs from the video stream. Import a DNG to edit its embedded preview or a matching JPEG. You can keep the original DNG intact and download it from Photo options. Your pictures stay on this device unless you share them.</p><p>Demo scene created with AI. DM Sans is licensed under the SIL Open Font License.</p>')
}
function controls(){
 let caps=cap(),st=liveSettings(),parts=rangeHTML('ev','Digital exposure',ev,-2,2,.1,' EV')+
 rowBtn('ratio','frame','Aspect ratio',ratioName(ratio))+rowBtn('whole','expand','Use full frame') +
 rowBtn('timer','timer','Self timer',timer?timer+'s':'Off');
 if(source!=='idle')parts+='<p>'+limitInfo()+'</p>';
 if(hasCamera())parts+='<p>Tap shutter speed, ISO or exposure below the zoom buttons to adjust available settings. A dash means the browser has no reading. AUTO resets exposure.</p>';
 if(caps.torch)parts+=rowBtn('torch','flash','Camera light',manualCtrl.torch?'On':'Off');
 for(let [k,label] of [['iso','ISO'],['exposureTime','Exposure time (100 µs)'],['exposureCompensation','Camera exposure'],['colorTemperature','White balance (K)']]){
   let r=caps[k];if(hasMeterRange(k,st,caps))parts+=rangeHTML(k,label,st[k],r.min,r.max,r.step||1)
 }
 if(Object.keys(manualCtrl).length)parts+=rowBtn('autoCtrl','reset','Reset camera controls');
 parts+='<p>'+(source==='live'?'Tap 0.5× for Ultra Wide when available. To pair a separate rear camera, open Settings → Photo source.':'Open a live camera to see any additional device controls.')+'</p><button class="btn primary widebtn" data-act="close">Done</button>';
 modal('Camera controls',parts);all('input[type=range]',body).forEach(paintRange)
}
let poseGroup='Her',kind='All';
function poses(){
 const groups=(list,current,id)=>'<div class="group">'+list.map(n=>'<button data-act="'+id+'" data-val="'+n+'" class="'+(current===n?'selected':'')+'">'+n+'</button>').join('')+'</div>';
 const choices=PoseArt.list.filter(p=>p.group===poseGroup&&(kind==='All'||p.kind===kind||kind==='Selfies'&&p.kind==='Close-ups'));
 modal('Pose guide',(stance?'<div class="split"><button class="btn" data-act="clearPose">Clear pose</button><button class="btn" data-act="flipPose">Mirror</button></div>'+rangeHTML('opacity','Opacity',Math.round(stanceAlpha*100),10,100,1,'%')+rangeHTML('poseSize','Guide size',Math.round(stanceSize*100),15,190,1,'%'):'')+
 '<div class="poseFilters">'+groups(['Her','Him','Couples','Friends'],poseGroup,'poseGroup')+groups(['All','Standing','Sitting','Walking','Close-ups','Selfies'],kind,'poseKind')+'</div>'+
 '<div id="poseList"><button class="poseItem" data-act="copyPose">'+icon('image',24)+'<span>Copy a pose</span></button>'+
 choices.map(p=>'<button class="poseItem '+(stance?.id===p.id?'selected':'')+'" data-act="pose" data-val="'+p.id+'">'+PoseArt.svg(p)+'<span>'+p.name+'</span></button>').join('')+'</div>',true);
 all('input[type=range]',body).forEach(paintRange)
}
async function pickPose(id){
 let p=PoseArt.list.find(v=>v.id===id);if(!p)return;
 let img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(PoseArt.svg(p));await img.decode();
 stance=p;stanceImage=img;stancePoint={x:.5,y:.5};stanceMirror=kind==='Selfies';stanceAlpha=.55;stanceSize=kind==='Selfies'?.88:.76;closeSheet();sync();render();posePrompt()
}
function showScreen(name){
 if($('toast').classList.contains('savedNotice')){$('toast').hidden=true;recentExport=null}
 closeMeter();$('viewer').hidden=name!=='viewer';
 if(name!=='viewer')clearViewer();
 if(screenName==='library'&&name!=='library')clearLibrary();
 if(name!=='camera'){
  stopCountdown();setExpanded(false);if(['align','scanning','sizing'].includes(phase)){cancelFrame();stillView=null;zoom=1}trigger++;
  if(stream||source==='idle'){stopStream();source='idle';original=sample;cancelFrame();zoom=1;stillView=null}
 }
 screenName=name;document.body.classList.toggle('atStart',name==='camera'&&source==='idle');$('editor').hidden=name!=='editor';$('library').hidden=name!=='library';$('capture').hidden=name!=='camera';
 $('cameraTab').classList.toggle('active',name==='camera');$('libraryTab').classList.toggle('active',name==='library');
 document.body.classList.toggle('inLibrary',name==='library');document.body.classList.toggle('editing',name==='editor');
 document.title='Framewise · '+({library:'Library',camera:'Camera',editor:'Edit photo',viewer:'Photo'})[name];window.scrollTo(0,0)
}
// Resume live capture only if the person had already opened a camera this visit.
function toCamera(){
 closeSheet();
 if(editing)return leaveEdit(false,'camera');
 const resume=resumeLive;
 setExpanded(false);
 if(screenName!=='camera')showScreen('camera');
 if(hasCamera()){layout();return}
 stopStream();source='idle';original=sample;newSource();
 if(resume)return openCam(false,null,true);
 $('openLive').focus?.({preventScroll:true})
}
function home(){
 if(screenName!=='camera'||source==='import'||source==='demo')return toCamera();
 closeSheet();
 if(phase!=='free'||zoom!==1){resetZoom();guidePrompt()}
}
function returnCamera(from){
 if(from==='Front camera'||from==='Rear camera'||from==='DNG preview'&&source==='idle')return toCamera();
 showScreen('camera');layout();
 sync();render();if(phase==='free')guidePrompt()
}
function setExpanded(on){
 document.body.classList.toggle('full',on);
 const btn=$('expandView');btn.innerHTML=icon(on?'close':'expand');
 btn.title=on?'Close expanded view':'Expand viewfinder';
 btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed',String(on))
}
function toggleFull(){
 setExpanded(!document.body.classList.contains('full'));requestAnimationFrame(layout)
}
const actions={
 rawImport:()=>RawImport.begin(),rawSize:RawImport.begin,rawPick:RawImport.pick,rawPair:()=>$('pairedFile').click(),
 rawEdit:RawImport.edit,rawInfo:RawImport.info,rawDownload:()=>downloadOriginal(editing),
 meter:()=>meter(),meterField:meter,toggleReadout,editReading,closeMeter,meterAuto,orientRatio:ratioMenu,
 timer:timerMenu,setTimer:v=>{timer=+v;sync();timerMenu()},setShots:v=>{shots=+v;sync();timerMenu()},
 selectMultiple:()=>selectPhotos(true),stopSelection:()=>selectPhotos(false),selectAll:toggleAll,
 saveMany:()=>exportSelected(false),shareMany:()=>exportSelected(true),removeMany:removeSelected,confirmMany:confirmSelected,
 openViewer,downloadShot,instagram,shareRecent,photoMenu:()=>showSaved(currentShot,true,true),
 reviewShot:v=>reviewShot(+v),

 home,toCamera,parentMenu,dismissFrame,gallery:()=>editing?leaveEdit(false,'library'):openLibrary(),import:()=>{if(editing){leaveEdit(false,'camera');return}closeSheet();$('importFile').click()},
 settings,controls,about,close:closeSheet,source:()=>!sheet.open&&phone.matches&&!hasCamera()?openCam():sourceMenu(),
 stop:()=>{closeSheet();idleCamera()},
 demo:()=>{closeSheet();return showDemo()},device:()=>openCam(true),useLens:i=>openCam(false,lensDevices[+i].deviceId),grid:toggleGrid,expand:toggleFull,scan:()=>scan(),magic,
 zoom:selectZoom,pairWideMenu,pairWide,unpairWide,resetzoom:()=>clickZoom(1),whole:()=>{closeSheet();if(source==='import'){chosenRatio=false;ratio=original.width/original.height}clickZoom(1);layout()},
 ratio:ratioMenu,captureSize:v=>{prefs.size=+v;remember();ratioMenu(wideRatio?'wide':'vertical')},setRatio:v=>{setRatio(+v);layout()},

 resetev:()=>{ev=0;updateFilter()},motion:Level.enable,size:v=>{prefs.size=+v;remember();settings()},
 torch:()=>{closeSheet();return hardware('torch',!manualCtrl.torch)},autoCtrl:()=>{closeSheet();return openCam()},
 poses,pose:pickPose,poseGroup:v=>{poseGroup=v;kind='All';poses()},poseKind:v=>{kind=v;poses()},
 clearLook:()=>{explicitLook=true;activeLook='Original';sync();render();hint('Look removed.')},
 clearPose:()=>{stance=null;stanceImage=null;closeSheet();sync();render();hint('Pose cleared.')},flipPose:()=>{stanceMirror=!stanceMirror;closeSheet();render()},
 copyPose:()=>{closeSheet();$('poseFile').click()},
 looks:()=>{modal('Film look','<p>Preview a look now and fine-tune it after the shot.</p><div id="lookList"></div>');thumbList($('lookList'),viewSnapshot(240),activeLook,'camLook',true)},
 camLook:v=>{explicitLook=true;activeLook=v;sync();closeSheet()},
 reframe:Reframe.open,cropRatio:Reframe.aspect,cancelCrop:()=>Reframe.finish(false),applyCrop:()=>Reframe.finish(true),
 reframeSaved:async()=>{const id=currentShot?.id;if(!id)return;await reEdit(id);if(editing?.id===id)Reframe.open()},
 getOriginal:()=>downloadOriginal(currentShot),
 editIdeas:openIdeas,pickIdea:v=>previewIdea(+v),cancelIdea:cancelIdea,applyIdea:applyIdea,
 capture:take,tab:selectTab,look:v=>{if(editing.v.look===v){dialName=v==='Original'?'ev':'intensity';selectTab('Adjust');return}snapshot();editing.v.look=v;editing.v.intensity=100;all('#tools .look').forEach(b=>{b.classList.toggle('on',b.dataset.val===v);b.setAttribute('aria-pressed',String(b.dataset.val===v))});renderEdit()},
 reset:()=>{snapshot();editing.v=Film.defaults();selectTab(editTab)},border:v=>setRecipe('frame',v),channel:i=>{channel=+i;showTools()},
 clearTab,toneGroup,shuffleEffect,dial:chooseDial,dialPart:i=>{dialIndex=+i;showTools()},
 curveColour:c=>{curveColour=c||'';showTools()},
 leakSide:()=>{snapshot();editing.v.leakX=1-editing.v.leakX;if(!editing.v.leak)editing.v.leak=38;showTools();renderEdit();findIdeas()},
 undo:()=>changeHistory(true),redo:()=>changeHistory(false),back:editorBack,discard:v=>leaveEdit(true,v),save:saveEdit,
 saveClose:destination=>{closeSheet();if(editing?.trying!==undefined)applyIdea();if(editing?.reframe)Reframe.finish(true);return saveEdit(destination)},
 edit:reEdit,photoOptions:async id=>{let r=await Vault.read(id);if(r)showSaved(r,true,true)},
 openShot:()=>reEdit(currentShot.id),download:()=>download(currentShot),share:()=>sharePhoto(currentShot),
 delete:()=>modal('Delete this photo?','<p>This removes the local photo, its saved edits and any full original stored with it.</p><button class="btn widebtn danger" data-act="confirmDel">Delete photo</button><button class="btn widebtn" data-act="close">Keep photo</button>'),
 confirmDel:async()=>{await Vault.del(currentShot.id);currentShot=null;refreshThumb();openLibrary()}
};
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-act]');if(!b||b.disabled||busy)return;
 if(!['meter','meterField','meterAuto','closeMeter','toggleReadout','editReading'].includes(b.dataset.act))closeMeter();
 try{await actions[b.dataset.act]?.(b.dataset.val,b)}
 catch(err){console.error(err);closeSheet();toast('Couldn’t complete that action. Please try again.')}
});
$('ev').oninput=e=>{ev=+e.target.value;updateFilter()};
body.addEventListener('input',e=>{
 const el=e.target,k=el.dataset.k;if(!k)return;
 paintRange(el);
 if(k==='ev'){ev=+el.value;updateFilter()}
 if(k==='opacity'){stanceAlpha=el.value/100;$('fadeSlider').value=el.value;render()}
 if(k==='poseSize'){stanceSize=el.value/100;render()}
});
body.addEventListener('change',e=>{
 const el=e.target,k=el.dataset.k;
 if(el.dataset.pref){
   prefs[el.dataset.pref]=el.checked;remember();
   if(el.dataset.pref==='highResolution')applyQuality(el);
   if(el.dataset.pref==='tracking'&&!prefs.tracking)subjectLock=null;
   if(el.dataset.pref==='mirror'&&isLive()&&facing==='user'){resetZoom();guidePrompt()}
   if(el.dataset.pref==='level'){
     if(isLive()&&prefs.level)Level.start();else Level.stop()
   }
   sync();render()
 }
 if(k&&!['opacity','poseSize','ev'].includes(k))hardware(k,+el.value)
});
for(const id of ['importFile','poseFile'])$(id).onchange=e=>{importPhoto(e.target.files[0],id==='poseFile');e.target.value=''};
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',e=>{e.preventDefault();if(editing||busy)return;const files=Array.from(e.dataTransfer.files);if(files.some(Dng.accepts))RawImport.files(files);else importPhoto(files[0])});
window.addEventListener('keydown',e=>{
 if(sheet.open||busy)return;
 if(e.key==='Escape'&&selecting){selectPhotos(false);return}
 if(screenName==='viewer'&&['ArrowLeft','ArrowRight'].includes(e.key)){stepViewer(e.key==='ArrowRight'?1:-1);return}
 if(e.key==='Escape'&&screenName==='viewer'){openLibrary();return}
 if(e.key==='Escape'&&!$('meterPanel').hidden){closeMeter();return}
 if(editing?.reframe){if(e.key==='Escape'){e.preventDefault();Reframe.finish(false)}return}
 if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 if(editing?.trying!==undefined){
   if(e.key==='Escape'){e.preventDefault();cancelIdea()}
   return
 }
 if(e.key==='Escape'){
   if(document.body.classList.contains('full'))toggleFull();else if(editing)leaveEdit();else if(countdown)take();else if(screenName==='camera'&&phase!=='free')magic();else home()
 }
 if(screenName==='camera'&&e.code==='Space'&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();take()}
 if(screenName==='camera'&&e.key.toLowerCase()==='f'&&!e.metaKey&&!e.ctrlKey)scan();
 if(editing&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();changeHistory(!e.shiftKey)}
});
window.addEventListener('pagehide',()=>{if(stream||source==='idle'){stopStream();source='idle';original=sample;cancelFrame();zoom=1;stillView=null}});
window.addEventListener('pageshow',()=>{if(screenName==='camera')layout()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){releaseHold();stopFeed();suspendReadout()}else{scheduleFeed();syncReadout()}
 if(document.hidden&&countdown)take();
 if(!document.hidden&&stream){
   if(!stream.active)idleCamera();else{const current=stream;video.play().catch(()=>{if(current===stream)idleCamera()})}
 }
});
new ResizeObserver(()=>layout()).observe($('viewBox'));
phone.addEventListener('change',()=>{setExpanded(false);layout()});
window.addEventListener('resize',()=>requestAnimationFrame(layout));
(async()=>{
  sample.decode().then(()=>{demoLoaded=!!sample.naturalWidth}).catch(()=>{});
  layout();refreshThumb();scheduleFeed();
  const init=requested;
  try{
    const permission=await navigator.permissions?.query({name:'camera'});
    if(permission?.state==='granted'&&init===requested&&source==='idle'&&screenName==='camera'&&!sheet.open&&!document.hidden)openCam()
  }catch{}
})();
if('serviceWorker' in navigator&&location.protocol==='https:'&&document.querySelector('link[rel=manifest]'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
