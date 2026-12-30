"use strict";
// A DNG is a TIFF container. Walk only the directories and the tags we need.
// The raw sensor data stays in the original File, separate from the editor bitmap.
const Dng=(()=>{
 const mb=1024*1024;
 function check(ok){if(!ok)throw Error('Invalid or unsupported DNG')}
 const accepts=file=>/\.dng$/i.test(file?.name||'')||/^image\/(x-adobe-)?dng$/i.test(file?.type||'');
 const mp=({width,height})=>Math.max(.1,Math.round(width*height/1e5)/10);
 // Mirror the common iPhone size names, with exact pixel counts shown alongside.
 const label=info=>([12,24,48].find(n=>Math.abs(mp(info)-n)<=n*.04)||mp(info))+' MP';
 async function inspect(file){
   let budget=4*mb;
   const valid=(p,n)=>p>=8&&n>0&&p+n<=file.size;
   async function read(p,n){
     check(p>=0&&n>0&&p+n<=file.size&&(budget-=n)>=0);
     return new DataView(await file.slice(p,p+n).arrayBuffer())
   }
   const header=await read(0,8),order=header.getUint16(0),le=order===0x4949;
   check((le||order===0x4d4d)&&header.getUint16(2,le)===42);
   const start=header.getUint32(4,le),pending=[start],seen=new Set(),previews=[];
   let version=false,orientation=1,plane=null;
   while(pending.length&&seen.size<36){
     const pos=pending.shift();
     if(!pos||seen.has(pos))continue;
     seen.add(pos);check(valid(pos,2));
     const count=(await read(pos,2)).getUint16(0,le);check(count<=2048);
     const data=await read(pos+2,count*12+4),tags=new Map();
     for(let i=0;i<count*12;i+=12)tags.set(data.getUint16(i,le),i);
     async function numbers(tag,limit=1){
       const i=tags.get(tag);if(i===undefined)return [];
       const type=data.getUint16(i+2,le),n=data.getUint32(i+4,le);
       const step=({1:1,3:2,4:4,5:8,13:4})[type];
       if(!step||!n||n>limit)return [];
       const size=n*step,from=size<=4?i+8:0;
       const buffer=size<=4?data:await read(data.getUint32(i+8,le),size);
       const values=[];
       for(let j=from;j<from+size;j+=step){
         const value=step===1?buffer.getUint8(j):step===2?buffer.getUint16(j,le):buffer.getUint32(j,le);
         values.push(step===8?value/buffer.getUint32(j+4,le):value)
       }
       return values
     }
     const one=async(tag,fallback=0)=>(await numbers(tag))[0]??fallback;
     if(pos===start){
       const v=await numbers(50706,4);version=v.length===4&&v[0]===1;
       check(version);orientation=await one(274,1)
     }
     pending.push(...await numbers(330,32),data.getUint32(count*12,le));
     const width=await one(256),height=await one(257),kind=await one(262);
     const orient=await one(274,orientation),isRaw=kind===32803||kind===34892;
     if(isRaw){
       if(!(width>=16&&height>=16&&width*height<=500e6))continue;
       const bits=await numbers(258,8);
       if(!bits.length||!bits.every(x=>x>=8&&x<=32))continue;
       const tiles=tags.has(324),offsets=await numbers(tiles?324:273,65536);
       const sizes=await numbers(tiles?325:279,65536);
       if(!offsets.length||offsets.length!==sizes.length||!sizes.every((size,i)=>valid(offsets[i],size)))continue;
       const crop=await numbers(50720,2);
       const [w,h]=crop.length===2&&crop[0]>=16&&crop[1]>=16&&crop[0]<=width&&crop[1]<=height?crop:[width,height];
       const candidate={width:Math.round(w),height:Math.round(h),linear:kind===34892,orientation:orient};
       if(!plane||w*h>plane.width*plane.height)plane=candidate;
       continue
     }
     // A JPEG preview is an independent image, never the compressed raw tiles.
     if(kind===4||kind===52527||kind===51177)continue;
     for(const [addr,len] of [[513,514],[273,279],[324,325]]){
       const offset=await one(addr),size=await one(len);
       if(!valid(offset,size)||size>32*mb||size<32||previews.some(p=>p.offset===offset))continue;
       if((await read(offset,2)).getUint16(0)===0xffd8)previews.push({offset,size,width,height,orientation:orient})
     }
   }
   check(version&&plane);
   previews.sort((a,b)=>b.width*b.height-a.width*a.height||b.size-a.size);
   return {...plane,previews}
 }
 // Find the encoded dimensions before handing a preview to a browser decoder.
 async function jpegInfo(blob){
   const data=new DataView(await blob.slice(0,262144).arrayBuffer());
   check(data.getUint16(0)===0xffd8);
   let i=2,oriented=false;
   while(i+4<=data.byteLength){
     if(data.getUint8(i++)!==255)break;
     while(data.getUint8(i)===255)i++;
     const marker=data.getUint8(i++),size=data.getUint16(i);
     if(size<2||marker===218||marker===217)break;
     if(marker===225&&size>16&&data.getUint32(i+2)===0x45786966){
       const base=i+8,little=data.getUint16(base)===0x4949;
       const root=base+data.getUint32(base+4,little);
       if(root+2<=Math.min(i+size,data.byteLength)){
         const n=data.getUint16(root,little);
         for(let j=root+2;j+12<=Math.min(root+2+n*12,i+size,data.byteLength);j+=12){
           if(data.getUint16(j,little)===274&&data.getUint16(j+8,little)>1)oriented=true
         }
       }
     }
     if([192,193,194].includes(marker)){
       const width=data.getUint16(i+5),height=data.getUint16(i+3);
       check(width>0&&height>0&&width*height<=64e6);
       return {width,height,oriented}
     }
     i+=size
   }
   throw Error('No readable preview')
 }
 async function render(blob,orientation,mode){
   const meta=await jpegInfo(blob);
   const o=meta.oriented?1:orientation;
   let photo;
   if(meta.width*meta.height>16e6&&typeof createImageBitmap==='function'){
     const [resizeWidth,resizeHeight]=fit(meta.width,meta.height,4096);
     try{photo=await createImageBitmap(blob,{resizeWidth,resizeHeight,resizeQuality:'high'})}catch{}
   }
   if(!photo)photo=await loadImage(blob);
   try{
     const [w,h]=fit(photo.width,photo.height,4096),turn=o>=5&&o<=8;
     if(w===photo.width&&h===photo.height&&o===1&&typeof photo.close!=='function')return {blob,width:w,height:h,mode};
     const canvas=cv(turn?h:w,turn?w:h),ctx=canvas.getContext('2d');
     const transform=[null,null,[-1,0,0,1,w,0],[-1,0,0,-1,w,h],[1,0,0,-1,0,h],
       [0,1,1,0,0,0],[0,1,-1,0,h,0],[0,-1,-1,0,h,w],[0,-1,1,0,0,w]][o];
     if(transform)ctx.setTransform(...transform);
     ctx.drawImage(photo,0,0,w,h);
     try{return {blob:await toBlob(canvas,.985),width:canvas.width,height:canvas.height,mode}}
     finally{canvas.width=1}
   }finally{photo.close?.()}
 }
 async function preview(file,info){
   for(const p of info.previews.slice(0,8)){
     try{return await render(file.slice(p.offset,p.offset+p.size,'image/jpeg'),p.orientation,'Embedded preview')}catch{}
   }
   return null
 }
 return {inspect,preview,accepts,label,mp,paired:file=>render(file,1,'Companion JPEG')}
})();

// The web shutter always captures the stream. RAW selections open a one-shot
// import. Validate the size against the sensor plane, never against its thumbnail.
const RawImport=(()=>{
 let session=null;
 const sizes=[0,24,48],title='ProRAW';
 const dims=(w,h)=>w+' × '+h;
 function controls(selected=0){
   return '<div class="rawOptions"><div class="rawHeading"><span>ProRAW</span><button data-act="rawImport" aria-label="Import any DNG size">Import '+icon('right',12)+'</button></div>'+
     '<div class="segments rawSegment"><div role="group" aria-label="ProRAW import size">'+
     sizes.map(n=>'<button data-act="rawSize" data-val="'+n+'" aria-pressed="'+(n===selected)+'">'+(n?n+' MP':'Off')+'</button>').join('')+'</div></div></div>'
 }
 function clear(){
   if(session?.url)URL.revokeObjectURL(session.url);
   session=null
 }
 function back(){clear();parentMenu()}
 function begin(value){
   if(value==='0'){
     if($('sheetTitle').textContent===title)return back();
     clear();closeSheet();return
   }
   const target=sizes.includes(+value)?+value:0;
   clear();session={target,keep:prefs.keepOriginal};
   const ios=/iPhone|iPad|iPod/.test(navigator.userAgent||'')||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
   modal(title,'<div class="rawStart">'+(target?controls(target):'')+
     '<p>The web camera shoots JPEG. Choose an original DNG from Files to edit its preview and keep the RAW file.</p>'+
     (target?'<p>Framewise checks for '+target+' MP and shows the actual size before you edit.</p>':'')+
     '<button class="btn primary widebtn" data-act="rawPick">'+icon('upload')+'Choose DNG</button>'+
     '<details><summary>Taking a ProRAW photo on iPhone</summary>'+
     '<p>On a supported iPhone, enable Apple ProRAW in Settings → Camera → Formats. Take a RAW photo in Camera, then export the unmodified original to Files. Apple Camera offers 12 MP or up to 48 MP depending on the model and lens.</p>'+
     (ios?'<p>If you installed the optional Framewise RAW app from the GitHub ZIP, you can also shoot there and save both files.</p><a class="btn widebtn rawLink" href="framewiseraw://capture'+(target===48?'?mp=48':'')+'">Open Framewise RAW '+icon('right',16)+'</a>':'')+
     '</details></div>')
 }
 function pick(){if(session)$('rawFile').click()}
 function details(info,view){
   return '<div class="rawStats"><div><span>Original DNG</span><strong>'+dims(info.width,info.height)+' · '+Dng.label(info)+'</strong></div>'+
     (view?'<div><span>'+view.mode+'</span><strong>'+dims(view.width,view.height)+'</strong></div>':'')+'</div>'
 }
 function show(s,error=''){
   if(!s||s!==session)return;
   if(s.url)URL.revokeObjectURL(s.url);
   const {view,info,target}=s;
   s.url=view?URL.createObjectURL(view.blob):null;
   const mismatch=target&&Math.abs(Dng.mp(info)-target)>target*.04;
   modal(title,(s.url?'<img class="rawPreview" src="'+s.url+'" alt="DNG working preview">':'')+
     details(info,view)+(mismatch?'<p class="rawAlert">You chose '+target+' MP. This file is '+Dng.label(info)+'. Its original resolution will be kept.</p>':'')+
     (error?'<p class="rawAlert" role="alert">'+error+'</p>':'')+
     (view?'<p>Edits use the '+(view.mode==='Embedded preview'?'embedded preview':'JPEG you selected')+' and save as JPEG. The DNG stays unchanged.</p>'+
       '<label class="toggle">Keep DNG in Library<input type="checkbox" id="keepDng" '+(s.keep?'checked':'')+'></label>'+
       '<p>The original may contain location data.</p>'+
       '<button class="btn primary widebtn" data-act="rawEdit">'+(mismatch?'Use '+Dng.label(info)+' file':'Edit preview')+'</button>':
       '<p>This DNG has no readable JPEG preview. Choose the JPEG of the same shot to edit alongside the original.</p>')+
     '<button class="btn widebtn" data-act="rawPair">'+(view?'Use a different JPEG preview':'Choose matching JPEG')+'</button>'+
     '<button class="rawText" data-act="rawPick">Choose another DNG</button>')
 }
 async function files(entries,useTarget=false){
   if(busy||editing||!entries?.length)return;
   const list=Array.from(entries),original=list.find(Dng.accepts)||list[0];
   const paired=list.find(file=>file!==original&&(file.type==='image/jpeg'||/\.jpe?g$/i.test(file.name)));
   const target=useTarget?session?.target||0:0;
   clear();
   const s=session={target,original,keep:prefs.keepOriginal};
   modal(title,'<p role="status">Checking DNG and reading its preview…</p>');
   try{
     s.info=await Dng.inspect(original);
     if(session!==s)return;
     s.view=await Dng.preview(original,s.info);
     if(session!==s)return;
     if(paired)return pair(paired);
     show(s)
   }catch{
     if(session!==s)return;
     s.original=null;
     modal(title,'<p role="alert">Couldn’t read a RAW image in this file. Choose an original .dng exported from your camera or Photos.</p>'+
       '<button class="btn primary widebtn" data-act="rawPick">Choose another file</button>'+
       '<button class="btn widebtn" data-act="import">Import a regular photo</button>')
   }
 }
 async function pair(file){
   const s=session;if(!s?.info||!file)return;
   s.keep=$('keepDng')?.checked??s.keep;
   modal(title,'<p role="status">Opening JPEG…</p>');
   try{s.view=await Dng.paired(file);show(s)}
   catch{show(s,'Couldn’t read that JPEG. Choose a JPEG preview of the same photo.')}
 }
 async function edit(){
   const s=session;if(!s?.view||busy||editing)return;
   const {original,view,info}=s,keep=$('keepDng')?.checked??s.keep;
   const region={x:0,y:0,w:1,h:1,m:false};
   if(chosenRatio&&ratio>0){
     const aspect=view.width/view.height;
     if(aspect>ratio){region.w=ratio/aspect;region.x=(1-region.w)/2}
     else{region.h=aspect/ratio;region.y=(1-region.h)/2}
   }
   const spec={source:'DNG preview',date:original.lastModified||Date.now(),zoom:1,
     dng:{width:info.width,height:info.height,mode:view.mode},masterWidth:view.width,masterHeight:view.height,region,shot:{...region}};
   const origin=screenName==='library'?'library':'camera';
   busy=true;closeSheet();
   try{await startEdit(view.blob,spec,Film.defaults(),null,origin,false,keep?original.slice(0,original.size,'image/x-adobe-dng'):null)}
   catch{toast('Couldn’t open that preview. Try a smaller JPEG.')}
   finally{busy=false}
 }
 function info(){
   const ed=editing;if(!ed?.spec.dng)return;
   modal('DNG original',details(ed.spec.dng,{width:ed.spec.masterWidth,height:ed.spec.masterHeight,mode:ed.spec.dng.mode})+
     '<p>Adjustments apply to the preview. Save and Share create JPEG copies.</p>'+
     (ed.dng?'<button class="btn primary widebtn" data-act="rawDownload">'+icon('download')+'Download original DNG</button>':'<p>The original stays in Files. Only the preview and your edits are kept here.</p>'))
 }
 $('rawFile').onchange=e=>{const list=Array.from(e.target.files);e.target.value='';if(session)files(list,true)};
 $('pairedFile').onchange=e=>{const file=e.target.files[0];e.target.value='';if(session)pair(file)};
 return {controls,begin,files,pick,edit,info,clear}
})();
