"use strict";
// Small, offline composition engine. All rectangles are in normalised view coordinates.
const Vision=(()=>{
 const buffer=cv(128,96),ctx=buffer.getContext('2d',{willReadFrequently:true});
 function sample(src){
   const [w,h]=fit(src.width,src.height,144);
   if(buffer.width!==w||buffer.height!==h){buffer.width=w;buffer.height=h}
   ctx.drawImage(src,0,0,w,h);
   const rgb=ctx.getImageData(0,0,w,h).data, gray=new Uint8Array(w*h);
   for(let i=0;i<gray.length;i++)gray[i]=(rgb[4*i]*77+rgb[4*i+1]*150+rgb[4*i+2]*29)>>8;
   return {w,h,rgb,gray};
 }
 function bound(frame,aspect,scale=1){
   const width=Math.min(1,aspect)*scale,height=width/aspect;
   return {x:clamp(frame.x-width/2,0,1-width),y:clamp(frame.y-height/2,0,1-height),w:width,h:height}
 }
 // Fit a small colour model to this image only. Regions that contrast with the
 // dominant palette attract attention, especially when they are spatially compact.
 function distinctiveness(rgb,w,h){
   const n=w*h,K=7,means=[],label=new Uint8Array(n),cost=new Float32Array(n).fill(1e7);
   let pick=Math.floor(n*.42);
   for(let k=0;k<K;k++){
     const c=[rgb[pick*4],rgb[pick*4+1],rgb[pick*4+2]];means.push(c);let far=-1;
     for(let i=0;i<n;i+=2){
       let j=i*4,r=rgb[j]-c[0],g=rgb[j+1]-c[1],b=rgb[j+2]-c[2];
       let d=cost[i]=Math.min(cost[i],r*r+g*g+b*b);
       if(d>far){far=d;pick=i}
     }
   }
   let sums;
   for(let pass=0;pass<5;pass++){
     sums=means.map(()=>[0,0,0,0,0,0,0]);
     for(let i=0;i<n;i++){
       let j=i*4,best=Infinity,R=rgb[j],G=rgb[j+1],B=rgb[j+2];
       for(let k=0;k<K;k++){
         let m=means[k],r=m[0]-R,g=m[1]-G,b=m[2]-B,d=r*r+g*g+b*b;
         if(d<best){best=d;label[i]=k}
       }
       let p=sums[label[i]],x=i%w/w,y=Math.floor(i/w)/h;
       p[0]+=R;p[1]+=G;p[2]+=B;p[3]++;p[4]+=x;p[5]+=y;p[6]+=x*x+y*y
     }
     sums.forEach((p,k)=>{if(p[3])means[k]=p.slice(0,3).map(v=>v/p[3])})
   }
   const salience=means.map((m,k)=>{
     let p=sums[k],count=p[3]||1,spread=p[6]/count-(p[4]/count)**2-(p[5]/count)**2,dist=0;
     for(let j=0;j<K;j++){
       const q=means[j];dist+=Math.hypot(m[0]-q[0],m[1]-q[1],m[2]-q[2])*sums[j][3]/n
     }
     return dist*clamp(1-4.5*spread,.08,1)*.18
   });
   return {salience,label}
 }
 // Tiny 8→12→6→1 network trained on synthetic subject placements.
 // The prediction ranks framing geometry. No visual data leaves the device.
 const net=[[[-0.322795,1.554674,1.033209,0.070403,-1.229624,0.063535,2.415143,-0.549997,-0.326281],[0.756916,0.975459,0.619205,-0.314827,-1.37679,-0.240823,4.796604,0.231861,-0.421493],[0.5832,-2.564009,0.332358,-0.866886,0.301499,7.115028,0.047808,0.086113,0.390714],[0.974797,3.051459,-1.197145,1.117338,-0.78076,-1.251928,-1.052727,4.702706,-1.147805],[0.515732,0.456483,1.032925,1.615188,2.319476,-0.62437,-0.092164,-1.589944,0.149715],[0.424317,0.511766,-1.120276,-0.810312,-0.122996,0.186043,-1.755011,1.179444,-0.573542],[0.194924,-1.852631,0.353529,-0.637202,-0.718497,1.908005,2.628394,-1.223533,0.448136],[-0.343766,-1.269872,-0.239131,-2.756053,-2.418895,0.898023,0.719369,0.80799,-0.55573],[-0.251087,-0.920753,0.535812,0.419907,0.386879,0.886472,-0.079185,0.419121,-0.65631],[-0.853562,-0.394947,-1.002034,-0.027536,0.015137,0.431751,-0.660388,-0.150438,-0.128074],[0.429338,0.48778,0.271072,0.208815,-0.064407,0.837734,0.197726,1.249849,1.774391],[0.21239,-0.802873,-0.575183,-0.528142,0.22483,1.139541,-0.53852,0.604065,-0.703065]],[[0.858873,-0.136124,0.992267,0.312256,0.574576,1.015648,0.272593,0.386653,-1.082475,0.08304,-0.841367,1.14237,0.273999],[1.204734,0.001006,-0.906218,-0.041413,-0.649464,-0.164115,0.373507,-0.270892,0.893924,0.250729,-0.826309,1.524312,-0.02658],[0.159073,1.693685,3.405923,0.365084,0.10425,0.945153,-2.152133,1.354148,1.162844,0.715457,-0.441736,-0.41748,-1.080742],[-0.234427,-1.204488,-1.231014,1.526432,0.593837,2.048828,0.111258,0.258979,-2.114962,1.758129,1.412893,-0.368516,1.674548],[1.041018,-2.393406,-0.837855,-0.938181,-1.716984,1.737226,-0.404605,-1.308171,-3.030549,0.22788,0.340917,1.524335,-1.116705],[-0.178851,0.97954,-0.004522,-2.921013,-2.989783,0.264773,0.222144,-1.801074,-1.301405,-0.486382,-0.879443,0.106204,-2.028327]],[[-2.97765,-3.143838,-4.314818,4.196468,2.494902,1.891981,-3.669226]]];
 function composition(x,y,w,h,face){
   const d=Math.abs(x-.5);
   let inputs=[d,y,w,h,.5-d-w*.5,y-h*.5,1-y-h*.5,face?1:0];
   for(let layer of net){
     const next=[];
     for(let node of layer){
       let z=node[0]; for(let i=0;i<inputs.length;i++)z+=inputs[i]*node[i+1];
       next.push(layer.length===1?1/(1+Math.exp(-z)):Math.tanh(z));
     }
     inputs=next
   }
   return inputs[0]
 }
 // The monitor samples the unzoomed scene at low resolution. Measuring it before
 // digital zoom prevents the camera from treating its own zoom as a new scene.
 const small=cv(24,18),sc=small.getContext('2d',{willReadFrequently:true});
 function fingerprint(src){
   sc.drawImage(src,0,0,24,18);
   return sc.getImageData(0,0,24,18).data
 }
 function difference(a,b,local=false){
   if(!a||!b)return Infinity;
   let dist=0,avg=0;
   const cells=local?new Float32Array(12):null;
   for(let i=0;i<a.length;i+=4){
     const r=a[i]-b[i],g=a[i+1]-b[i+1],bl=a[i+2]-b[i+2];
     const diff=Math.abs(r)+Math.abs(g)+Math.abs(bl);
     dist+=diff;avg+=r+g+bl;
     if(cells)cells[Math.floor(i/576)*4+Math.floor((i%96)/24)]+=diff
   }
   const globalChange=(dist-.32*Math.abs(avg))/(a.length*.75);
   return local?Math.max(globalChange,.48*Math.max(...cells)/108):globalChange
 }
 // These are composition cues, not object labels. An edge across the sky,
 // a circular rim and a row of verticals call for different framing.
 function sceneHints(frame,faces){
   const {w,h,gray:g,rgb}=frame;
   if(faces.length){
     const subject=faces.reduce((a,b)=>a.w*a.h>b.w*b.h?a:b);
     return {kind:faces.length>1?'group':'portrait',subject}
   }
   const rows=new Float32Array(h),columns=new Float32Array(w),structure=new Float32Array(h);
   let sky=0,gold=0,warmFood=0,foodCount=0,soft=0,flashes=0;
   const inner=Math.min(w,h),cx=w/2,cy=h/2;
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
     const i=y*w+x,v=g[i],r=rgb[4*i],green=rgb[4*i+1],blue=rgb[4*i+2];
     const dx=Math.abs(g[i+1]-g[i-1]),dy=Math.abs(g[i+w]-g[i-w]);
     if(dy>12&&dy>1.45*dx)rows[y]+=Math.min(dy,68)/(w*68);
     if(dx>18&&dx>1.9*dy)columns[x]+=1/h;
     if(dy>18&&dy>1.9*dx)structure[y]+=1/w;
     if(y<h*.52){
       if(dx+dy<23)soft++;
       if(v>94&&((blue>r+13&&blue>=green-9)||(v>184&&dx+dy<17)))sky++;
       if(r>143&&r>blue+48&&r>green+16&&green>blue+7)gold++;
       if(v>214&&r>=green&&green>=blue)flashes++
     }
     if((x-cx)**2+(y-cy)**2<(inner*.25)**2){
       foodCount++;
       if(r>green+12&&green>blue+7&&r-blue>42&&r>76)warmFood++
     }
   }
   let horizon=.5,horizonScore=0,verticals=0,horizontals=0;
   for(let y=Math.round(h*.19);y<h*.78;y++){
     const score=rows[y]+.44*(rows[y-1]+rows[y+1]);
     if(score>horizonScore){horizon=y/h;horizonScore=score}
     if(structure[y]>.27)horizontals++
   }
   for(let x=0;x<w;x++)if(columns[x]>.32)verticals++;
   const half=w*h*.52;
   if(gold/half>.21&&(flashes/half>.005||horizonScore>.23)&&soft/half>.36&&verticals<w*.09)
     return {kind:'sunset',horizon:horizonScore>.12?horizon:.57};
   if(verticals>=Math.max(5,w*.078)&&horizontals>=2)return {kind:'architecture'};
   if(warmFood>foodCount*.12){
     let best=0,radius=0;
     for(let rad=Math.round(inner*.24);rad<=inner*.48;rad++){
       let matches=0;
       for(let j=0;j<32;j++){
         const a=j*Math.PI/16,u=Math.cos(a),v=Math.sin(a);
         const l1=g[Math.round(cy+v*(rad-2))*w+Math.round(cx+u*(rad-2))];
         const l2=g[Math.round(cy+v*(rad+2))*w+Math.round(cx+u*(rad+2))];
         if(Math.abs(l1-l2)>29)matches++
       }
       if(matches>=best){best=matches;radius=rad}
     }
     if(best>=24)return {kind:'dish',subject:{x:.5-radius/w,y:.5-radius/h,w:2*radius/w,h:2*radius/h}}
   }
   if(horizonScore>.24&&soft/half>.44&&(sky/half>.18||horizonScore>.59))return {kind:'landscape',horizon};
   return {kind:'subject'}
 }
 function sceneScore(scene,ox,oy,fw,fh,k){
   if(scene.kind==='portrait'||scene.kind==='group'){
     const face=scene.subject,space=(face.y-oy)/fh;
     return .25-.9*Math.max(0,.1-space)-Math.abs(space-.15)*.45
   }
   if(scene.kind==='landscape'||scene.kind==='sunset'){
     const h=(scene.horizon-oy)/fh;
     if(h<.08||h>.92)return -2;
     const off=Math.min(Math.abs(h-1/3),Math.abs(h-2/3));
     return .74*k-1.14*off+(scene.kind==='sunset'?.21*h:0)
   }
   if(scene.kind==='architecture'){
     const offset=Math.abs(ox+fw/2-.5);
     return .76*k-1.27*offset
   }
   if(scene.kind==='dish'){
     const d=scene.subject;
     const fit=Math.max(d.w/fw,d.h/fh);
     return .59-2.5*Math.abs(fit-.83)-4*Math.max(0,fit-.94)-2.4*(Math.abs(ox+fw/2-.5)+Math.abs(oy+fh/2-.5))
   }
   return 0
 }
 function focusBox(f,scene,cx,cy,sx,sy){
   if(scene.subject&&scene.kind!=='group')return {...scene.subject};
   const w=clamp(sx*1.6,.52,.96)*f.w,h=clamp(sy*1.6,.52,.96)*f.h;
   return {x:clamp(f.x+cx*f.w-w/2,f.x,f.x+f.w-w),y:clamp(f.y+cy*f.h-h/2,f.y,f.y+f.h-h),w,h}
 }

 // Reward local detail, subject colour contrast and well separated edges. Use an
 // integral image for large neighbourhoods and an area-normalised crop score.
 function scan(src,ratio,faces=[],maxZoom=8){
   const {w,h,gray:g,rgb}=sample(src), n=w*h, stride=w+1;
   const integral=new Float32Array((w+1)*(h+1)),heat=new Float32Array(n);
   let total=0,mean=0,top=0,features=0,subjectPixels=0;const {salience,label}=distinctiveness(rgb,w,h);
   for(let y=0;y<h;y++){
     let s=0;for(let x=0;x<w;x++){let j=y*w+x;s+=g[j];integral[(y+1)*stride+x+1]=integral[y*stride+x+1]+s}
   }
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
     const j=x+w*y,v=g[j],a=Math.max(0,x-8),b=Math.min(w,x+9),c=Math.max(0,y-8),d=Math.min(h,y+9);
     const avg=(integral[d*stride+b]-integral[d*stride+a]-integral[c*stride+b]+integral[c*stride+a])/((b-a)*(d-c));
     const grad=(Math.abs(g[j+1]-g[j-1])+Math.abs(g[j+w]-g[j-w]))*.5;
     const r=rgb[j*4],gr=rgb[j*4+1],bl=rgb[j*4+2],sat=Math.max(r,gr,bl)-Math.min(r,gr,bl);
     const warm=(r>gr&&gr>bl&&v>55&&v<238&&(r-bl)>18)?7:0;
     if(salience[label[j]]>12||grad>18)subjectPixels++;
     features+=grad;let energy=(salience[label[j]]+Math.min(80,grad)*.75+Math.abs(v-avg)*.5+sat*.08+warm)*(1-.6*((x/w-.5)**2+(y/h-.5)**2));
     heat[j]=energy;total+=energy;mean+=v;if(v>242)top++;
   }
   let best=null;
   const asp=ratio*src.height/src.width,avg=mean/Math.max(1,(w-2)*(h-2)),density=total/n;
   // A small high-contrast subject against a plain wall can have a low
   // average gradient. Check for a compact patch of colour or clear edges too.
   const flat=(!faces.length&&features/n<1.45&&subjectPixels/n<.008)||avg<8||avg>248||w<15||h<15;
   const light=avg<64?'Low light. Try +0.7 EV':top/n>.17?'Bright highlights. Try −0.5 EV':'';
   if(flat)return {candidates:[],light,flat};
   const scene=sceneHints({w,h,gray:g,rgb},faces);
   const scales=[...new Set([.78,.64,.52,.42,.34,.9,1].map(k=>Math.max(k,1/Math.max(1,maxZoom))))];
   for(const k of scales){
     const fw=Math.min(1,asp)*k,fh=fw/asp;
     const nx=fw>.995?0:10,ny=fh>.995?0:10;
     for(let yy=0;yy<=ny;yy++)for(let xx=0;xx<=nx;xx++){
       const ox=xx*(1-fw)/10,oy=yy*(1-fh)/10;
       let sum=0,edge=0,third=0,m=0,mx=0,my=0,mxx=0,myy=0;
       for(let v=0;v<21;v++)for(let u=0;u<21;u++){
         const a=(u+.5)/21,b=(v+.5)/21;
         const x=Math.round((ox+fw*a)*(w-1)),y=Math.round((oy+fh*b)*(h-1));
         const z=heat[x+w*y];sum+=z;
         if(!u||!v||u===20||v===20)edge+=z;
         if((Math.abs(u-7)<3||Math.abs(u-13)<3)&&(Math.abs(v-7)<3||Math.abs(v-13)<3))third+=z;
         const weight=Math.max(0,z-density*1.18)**2;
         m+=weight;mx+=a*weight;my+=b*weight;mxx+=a*a*weight;myy+=b*b*weight
       }
       if(!m&&!faces.length)continue;
       const x=mx/(m||1),y=my/(m||1);
       const sx=2.3*Math.sqrt(Math.max(0,mxx/(m||1)-x*x)),sy=2.3*Math.sqrt(Math.max(0,myy/(m||1)-y*y));
       const frameScore=composition(x,y,sx,sy,false);
       let score=(sum/441+third/370-edge/345)/(density+1)*(.56+.55*k)
        -.67*((ox+fw/2-.5)**2+(oy+fh/2-.5)**2)-Math.abs(.67-k)*.7+.51*frameScore;
       score+=sceneScore(scene,ox,oy,fw,fh,k);
       let kept=0;
       for(const face of faces){
         let fx=(face.x-ox)/fw,fy=(face.y-oy)/fh,sw=face.w/fw,sh=face.h/fh;
         if(fx<0||fy<0||fx+sw>1||fy+sh>1)score-=3.5;
         else{kept++;score+=2+1.8*composition(fx+sw/2,fy+sh/2,sw,sh,true)-Math.abs(fy+sh/2-.36)}
       }
       if(kept===faces.length&&score>=.45&&(!best||score>best.score)){
         best={x:ox,y:oy,w:fw,h:fh,score};
         best.focus=focusBox(best,scene,x,y,sx,sy)
       }
     }
   }
   const candidates=best?[best]:[];
   return {candidates,light,flat:!candidates.length,scene:scene.kind}
 }
 // Track distinctive patches inside the chosen target. Matching removes changes
 // in local brightness. The median vote tolerates independent background motion.
 // Smooth after downsampling to reduce aliasing between subpixel pan steps.
 function trackingSample(src){
   // Multiple matchers may inspect the same frame. The smoothed luminance
   // map is immutable, even when its individual feature sets move.
   if(src.trackingFrame)return src;
   const t=sample(src),{w,h,gray:g}=t;
   const out=new Uint8Array(g.length);
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
     const j=y*w+x;
     out[j]=(4*g[j]+2*(g[j-1]+g[j+1]+g[j-w]+g[j+w])+g[j-w-1]+g[j-w+1]+g[j+w-1]+g[j+w+1]+8)>>4
   }
   return {w,h,gray:out,trackingFrame:true}
 }
 function begin(src,f){
   const t=trackingSample(src),{w,h,gray:g}=t,pts=[];
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){
     let best=0,bp;
     for(let a=0;a<6;a++)for(let b=0;b<6;b++){
       const x=Math.round((f.x+(i+.18+a*.125)*f.w/3)*w),y=Math.round((f.y+(j+.18+b*.125)*f.h/3)*h);
       if(x<4||y<4||x>=w-4||y>=h-4)continue;
       let m=0,xx=0,yy=0,xy=0;
       for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){let p=(y+u)*w+x+v,dx=g[p-1]-g[p+1],dy=g[p-w]-g[p+w];xx+=dx*dx;yy+=dy*dy;xy+=dx*dy}
       m=(xx*yy-xy*xy)/(xx+yy+1);
       if(m>best){best=m;bp={x,y}}
     }
     if(bp&&best>40)pts.push(bp)
   }
   return {t,pts,miss:0,dx:0,dy:0}
 }
 function track(src,state){
   const next=trackingSample(src),{w,h,gray:g}=state.t,b=next.gray;
   if(w!==next.w||h!==next.h||!state.pts.length)return null;
   const votes=[];
   for(const p of state.pts){
     let cost=Infinity,best=null;
     const sx=p.x+(state.predicted?state.predicted.x:Math.round(state.dx*.5)),sy=p.y+(state.predicted?state.predicted.y:Math.round(state.dy*.5));
     for(let y=Math.max(3,sy-8);y<=Math.min(h-4,sy+8);y++)for(let x=Math.max(3,sx-8);x<=Math.min(w-4,sx+8);x++){
       let s=0,d=0;
       for(let u=-3;u<=3;u++)for(let v=-3;v<=3;v++){
         const q=g[(p.y+u)*w+p.x+v]-b[(y+u)*w+x+v];s+=q*q;d+=q;
       }
       const match=s-d*d/49+Math.abs(d)*1.4+((x-sx)**2+(y-sy)**2)*20;
       if(match<cost){cost=match;best={x:x-p.x,y:y-p.y}}
     }
     if(!best||cost>=38000)continue;
     // A low-contrast target can match a completely blank patch by SSD.
     // Require actual detail in the match before letting it vote.
     let sum=0,sq=0,prev=0,prevSq=0;
     for(let u=-3;u<=3;u++)for(let v=-3;v<=3;v++){
       const old=g[(p.y+u)*w+p.x+v],value=b[(p.y+best.y+u)*w+p.x+best.x+v];
       sum+=value;sq+=value*value;prev+=old;prevSq+=old*old
     }
     if(sq-sum*sum/49>=Math.max(196,.12*(prevSq-prev*prev/49)))votes.push(best);
   }
   if(votes.length<Math.ceil(state.pts.length*.3))return null;
   let med=axis=>votes.map(p=>p[axis]).sort((x,y)=>x-y)[Math.floor(votes.length/2)];
   let dx=med('x'),dy=med('y');
   if(votes.filter(o=>Math.abs(o.x-dx)+Math.abs(o.y-dy)<=3).length<votes.length*.38)return null;
   state.pts=state.pts.map(p=>({x:p.x+dx,y:p.y+dy})).filter(p=>p.x>=4&&p.y>=4&&p.x<w-4&&p.y<h-4);
   state.t=next;state.dx=dx;state.dy=dy;return {x:dx/w,y:dy/h};
 }
 // Reacquire the original target after a fast pan. Search the small
 // luminance map for the same pattern of two or more independent details.
 function locate(src,initial){
   const t=trackingSample(src),{w,h,gray:g}=initial.t,b=t.gray;
   if(w!==t.w||h!==t.h||initial.pts.length<2)return null;
   const votes=[];
   for(const p of initial.pts){
     let lowest=.24,winner=null,sum=0,energy=0;
     const patch=new Float32Array(25);
     for(let i=0;i<25;i++)sum+=patch[i]=g[(p.y+Math.floor(i/5)-2)*w+p.x+(i%5)-2];
     for(let i=0;i<25;i++){patch[i]-=sum/25;energy+=patch[i]**2}
     if(energy<800)continue;
     for(let y=4;y<h-4;y++)for(let x=4;x<w-4;x++){
       let product=0,sm=0,sq=0,k=0;
       for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){
         const value=b[(y+v)*w+x+u];product+=patch[k++]*value;sm+=value;sq+=value*value
       }
       const e=sq-sm*sm/25;
       if(e<energy*.28||e>energy*3||Math.abs(sm-sum)>1450)continue;
       const err=1-product/Math.sqrt(energy*e);
       if(err<lowest){lowest=err;winner={x:x-p.x,y:y-p.y,p}}
     }
     if(winner&&lowest<.115)votes.push(winner)
   }
   let matched=[];
   for(const q of votes){
     const group=votes.filter(m=>Math.abs(m.x-q.x)+Math.abs(m.y-q.y)<=3);
     if(group.length>matched.length)matched=group
   }
   if(matched.length<Math.max(2,Math.ceil(initial.pts.length*.4)))return null;
   const pts=matched.map(m=>({x:m.p.x+m.x,y:m.p.y+m.y}));
   if(!pts.some(p=>Math.hypot(p.x-pts[0].x,p.y-pts[0].y)>5))return null;
   const median=k=>matched.map(m=>m[k]).sort((a,b)=>a-b)[Math.floor(matched.length/2)];
   return {x:median('x')/w,y:median('y')/h,tracker:{t,pts,miss:0,dx:0,dy:0}}
 }
 // Measure total displacement from the original feature positions to
 // prevent a long series of small fractional moves accumulating rounding drift.
 function refine(src,initial,dx,dy){
   const state={...initial,predicted:{x:Math.round(dx*initial.t.w),y:Math.round(dy*initial.t.h)}};
   const d=track(src,state);
   if(!d||state.pts.length<2)return null;
   delete state.predicted;state.dx=0;state.dy=0;
   return {...d,tracker:state}
 }
 return {scan,bound,begin,track,locate,refine,trackingSample,fingerprint,difference,composition}
})();
