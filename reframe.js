"use strict";
// A crop is a rectangle in the displayed, full-resolution image. The original
// bytes remain immutable. The mirror flag belongs to the camera preview only.
const Reframe=(()=>{
 const form=$('reframeTools'),actionsBar=$('reframeActions'),out=$('result');
 let drag=null;
 function rectangle(area,w,h){
   const width=clamp(area.w/w),height=clamp(area.h/h);
   return {x:clamp(area.m?1-(area.x+area.w)/w:area.x/w,0,1-width),y:clamp(area.y/h,0,1-height),w:width,h:height,m:!!area.m}
 }
 function full(rect){return {x:0,y:0,w:1,h:1,m:!!rect?.m}}
 function pixels(master,r,max){
   const iw=master.naturalWidth||master.width,ih=master.naturalHeight||master.height;
   if(!r)return shrink(master,max);
   const canvas=cv(...fit(iw*r.w,ih*r.h,max)),c=canvas.getContext('2d');
   if(r.m){c.translate(canvas.width,0);c.scale(-1,1)}
   c.imageSmoothingQuality='high';
   c.drawImage(master,Math.max(0,r.m?1-r.x-r.w:r.x)*iw,r.y*ih,r.w*iw,r.h*ih,0,0,canvas.width,canvas.height);
   return canvas
 }
 function view(ed,region){
   ed.spec.region=region;
   ed.source=pixels(ed.image,region,1150);
   ed.suggestions={};ed.matches=[];ed.pickRun++;
   ed.faces=detect(ed.source)
 }
 function setUI(cropping){
   form.hidden=actionsBar.hidden=!cropping;if(cropping)$('clearTab').hidden=true;
   $('editActions').hidden=$('tabs').hidden=$('tools').hidden=$('compare').hidden=$('resetAll').hidden=cropping;
   $('autoEdits').hidden=true;
   out.classList.toggle('reframing',cropping);
   $('work').classList.toggle('reframing',cropping)
 }
 function open(){
   const ed=editing;
   if(!ed?.spec.region||ed.reframe)return;
   selectTab('Frames');
   ed.reframe={box:{...ed.spec.region},image:pixels(ed.image,full(ed.spec.region),1150)};
   drag=null;gesture=false;previewBefore=false;setUI(true);
   $('cropRatios').innerHTML=[['Full','full'],['Shot','shot'],...ratios.map(([k,r])=>[k,r])].map(([k,v])=>
     '<button data-act="cropRatio" data-val="'+v+'">'+k+'</button>').join('');
   $('cropRatios').scrollLeft=0;
   render(ed)
 }
 function close(ed){
   ed.reframe=null;drag=null;gesture=false;setUI(false)
 }
 function finish(commit){
   const ed=editing;if(!ed?.reframe)return;
   const r=ed.reframe.box;
   const changed=commit&&JSON.stringify(ed.spec.region)!==JSON.stringify(r);
   if(changed){snapshot();view(ed,{...r})}
   close(ed);selectTab('Frames');renderEdit()
 }
 function dimensionsFor(ed,r){
   return [Math.max(1,Math.round(r.w*ed.spec.masterWidth)),Math.max(1,Math.round(r.h*ed.spec.masterHeight))]
 }
 function clampBox(cx,cy,w,h,m){
   const k=Math.min(1,1/w,1/h);w*=k;h*=k;
   return {x:clamp(cx-w*.5,0,1-w),y:clamp(cy-h*.5,0,1-h),w,h,m}
 }
 function aspect(value){
   const ed=editing;if(!ed?.reframe)return;
   const state=ed.reframe,b=state.box;
   if(value==='full')state.box=full(b);
   else if(value==='shot')state.box={...ed.spec.shot};
   else{
     const a=Number(value)*ed.spec.masterHeight/ed.spec.masterWidth;
     if(!(a>0))return;
     const w=Math.min(1,a)*Math.max(b.w,b.h);
     state.box=clampBox(b.x+b.w/2,b.y+b.h/2,w,w/a,b.m)
   }
   state.selected=value;render(ed)
 }
 function render(ed){
   const state=ed.reframe;if(!state)return;
   const im=state.image,r=state.box,w=im.width,h=im.height,c=dimensions(out,w,h);
   const x=r.x*w,y=r.y*h,a=r.w*w,b=r.h*h;
   c.drawImage(im,0,0);
   const s=Math.max(.7,w/(out.getBoundingClientRect().width||w));
   c.beginPath();c.rect(0,0,w,h);c.rect(x,y,a,b);
   c.fillStyle='rgba(0,0,0,.59)';c.fill('evenodd');
   c.lineWidth=s*.7;c.strokeStyle='#ffffff94';
   for(let t of [1/3,2/3]){
     c.beginPath();c.moveTo(x+t*a,y);c.lineTo(x+t*a,y+b);
     c.moveTo(x,y+t*b);c.lineTo(x+a,y+t*b);c.stroke()
   }
   c.strokeStyle='#ffda45';c.lineWidth=s*2;
   c.strokeRect(x,y,a,b);
   const mark=Math.min(16*s,a*.23,b*.23);c.lineWidth=5*s;
   for(const u of [-1,1])for(const v of [-1,1]){
     const px=u===1?x:x+a,py=v===1?y:y+b;
     c.beginPath();c.moveTo(px+u*mark,py);c.lineTo(px,py);c.lineTo(px,py+v*mark);c.stroke()
   }
   const [pw,ph]=dimensionsFor(ed,r);
   $('cropSize').textContent=pw+' × '+ph+' px';
   $('cropScale').value=Math.round(Math.max(r.w,r.h)*1000);paintRange($('cropScale'));
   const aspect=r.w*ed.spec.masterWidth/(r.h*ed.spec.masterHeight);
   const selected=state.selected||(JSON.stringify(r)===JSON.stringify(ed.spec.shot)?'shot':
     Math.min(r.w,r.h)>.99999?'full':String(ratios.find(([,a])=>Math.abs(a-aspect)<.002)?.[1]));
   all('#cropRatios button').forEach(btn=>{
     const active=btn.dataset.val===selected;
     btn.classList.toggle('selected',active);btn.setAttribute('aria-pressed',String(active))
   })
 }
 $('cropScale').oninput=e=>{
   const ed=editing;if(!ed?.reframe)return;
   ed.reframe.selected=null;
   const r=ed.reframe.box,scale=(+e.target.value/1000)/Math.max(r.w,r.h);
   ed.reframe.box=clampBox(r.x+r.w/2,r.y+r.h/2,r.w*scale,r.h*scale,r.m);render(ed)
 };
 function point(e){
   const t=out.getBoundingClientRect();
   return {x:clamp((e.clientX-t.left)/t.width),y:clamp((e.clientY-t.top)/t.height),w:t.width,h:t.height}
 }
 out.onpointerdown=e=>{
   if(!editing?.reframe||drag||e.button!==0)return;
   const p=point(e),r={...editing.reframe.box},right=p.x>r.x+r.w/2,bottom=p.y>r.y+r.h/2;
   const near=Math.abs(p.x-r.x-(right?r.w:0))*p.w<Math.min(26,p.w*r.w*.33)&&Math.abs(p.y-r.y-(bottom?r.h:0))*p.h<Math.min(26,p.h*r.h*.33);
   drag={r,p,right,bottom,near,id:e.pointerId};out.setPointerCapture(e.pointerId)
 };
 out.onpointermove=e=>{
   if(!editing?.reframe||!drag||drag.id!==e.pointerId)return;
   const q=point(e),{p,r,right,bottom,near}=drag;
   editing.reframe.selected=null;
   if(near){
     const ox=r.x+(right?0:r.w),oy=r.y+(bottom?0:r.h);
     const dx=(q.x-p.x)*(right?1:-1),dy=(q.y-p.y)*(bottom?1:-1);
     const change=(dx*r.w*p.w*p.w+dy*r.h*p.h*p.h)/((r.w*p.w)**2+(r.h*p.h)**2);
     const scale=clamp(1+change,.125/Math.max(r.w,r.h),Math.min((right?1-ox:ox)/r.w,(bottom?1-oy:oy)/r.h));
     const w=r.w*scale,h=r.h*scale;
     editing.reframe.box={x:right?ox:ox-w,y:bottom?oy:oy-h,w,h,m:r.m}
   }else{
     editing.reframe.box={...r,x:clamp(r.x+q.x-p.x,0,1-r.w),y:clamp(r.y+q.y-p.y,0,1-r.h)}
   }
   render(editing)
 };
 out.onpointercancel=out.onlostpointercapture=out.onpointerup=e=>{if(drag?.id===e.pointerId)drag=null};
 return {pixels,rectangle,view,open,close,finish,aspect,render}
})();
