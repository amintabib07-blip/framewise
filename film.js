"use strict";
const Film=(()=>{
 // Film profiles are original tone, colour and texture recipes.
 const looks={
  Original:{},
  Cine:{contrast:18,fade:10,vibrance:12,shadetone:-25,highlighttone:18,grain:8},
  Honey:{temp:22,saturation:7,contrast:9,shadows:5,highlighttone:15,glow:12,grain:9},
  Sienna:{temp:35,tint:3,contrast:18,saturation:-24,fade:16,grain:21,vignette:24,highlighttone:15},
  Clean:{contrast:7,vibrance:10,highlights:-12,shadows:7},
  Harbor:{temp:-19,tint:-5,contrast:19,fade:9,shadows:10,grain:9,blues:10},
  Dusk:{temp:17,tint:12,contrast:19,saturation:-15,fade:10,ev:-.24,grain:16,vignette:20,shadetone:-15,highlighttone:22},
  Press:{saturation:-82,contrast:32,fade:11,grain:29,vignette:19},
  Alba:{temp:7,shadows:24,contrast:-10,whites:8,tint:5,fade:9,glow:18},
  Amber:{temp:37,highlighttone:14,glow:10,fade:7,grain:22,contrast:12},
  Silver:{temp:-7,saturation:-95,highlights:12,shadows:-10,grain:10,contrast:9},
  Relic:{temp:19,saturation:-44,contrast:14,fade:16,glow:14,grain:25,dust:26,vignette:42,halation:20},
  Archive:{temp:12,tint:-8,contrast:9,fade:24,grain:27,leak:24,dust:15,vignette:15},
  Chrome:{contrast:22,saturation:17,shadetone:-24,highlighttone:18,grain:9},
  Moss:{contrast:10,saturation:-20,tint:-16,fade:14,temp:10,grain:17},
  Mono:{saturation:-100,contrast:26,grain:17,fade:7,vignette:13}
 };
 const light={ev:'Exposure',contrast:'Contrast',highlights:'Highlights',shadows:'Shadows',whites:'Whites',blacks:'Blacks',fade:'Fade',temp:'Warmth',tint:'Tint',saturation:'Saturation',vibrance:'Vibrance'};
 const effects={grain:'Grain',halation:'Halation',glow:'Glow',fringe:'Fringe',leak:'Light leak',scratches:'Scratches',dust:'Dust',motion:'Motion blur',vignette:'Vignette'};
 const colour={shadetone:'Shadows · cool / warm',highlighttone:'Highlights · cool / warm',reds:'Red primary',greens:'Green primary',blues:'Blue primary'};
 // New tonal controls retain the old preset terms to keep previously saved photos editable.
 const zones=['shadow','middle','bright'],primaries=['red','green','blue'];
 const gradeKeys=[...zones.flatMap(t=>['Hue','Sat','Lum'].map(z=>t+z)),'balance'];
 const primaryKeys=[...primaries.flatMap(t=>['Hue','Sat'].map(z=>t+z)),'shadowTint'];
 for(const key of [...gradeKeys,...primaryKeys])colour[key]=key;
 const curves={low:'Shadows',mid:'Midtones',high:'Highlights'};
 const channels=['Red','Yellow','Green','Cyan','Blue','Magenta','Orange','Purple'];
 const curveKeys=['toe','low','mid','high','peak'];
 const curveParams=Object.fromEntries(['','r','g','b'].flatMap(k=>curveKeys.map(z=>[k+z,0])));
 const controls={grainSize:0,spread:35,leakSize:55,leakWarm:70,leakX:0,leakY:.75,angle:14,scratchSeed:0,dustSeed:0};
 const hl=Object.fromEntries(channels.flatMap((_,i)=>['h','s','l'].map(k=>[k+i,0])));
 const frames=['Plain','Fine','White','Paper','Specs','Negative','Black','Instant','Film'];
 function defaults(){return {look:'Original',intensity:100,frame:'Plain',stamp:false,border:6,...hl,...curveParams,...controls,...Object.fromEntries(Object.keys({...light,...effects,...curves,...colour}).map(k=>[k,0]))}}
 function recipe(v){
   const r={...v};
   for(const [k,a] of Object.entries(looks[v.look]||{}))r[k]+=v.intensity*a/100;
   // A hand adjustment can counteract an effect from a preset. Switching
   // presets must never turn a negative offset into inverted noise or blur.
   for(const k of Object.keys(effects))r[k]=clamp(r[k]||0,0,100);
   for(const k of Object.keys(light))r[k]=k==='ev'?clamp(r[k],-2,2):clamp(r[k],k==='fade'?0:-100,100);
   return r
 }
 function css(name,ev){
   const v=looks[name]||{};return 'brightness('+Math.pow(2,(ev+(v.ev||0))*.77)+') contrast('+(1+(v.contrast||0)*.008)+') saturate('+(1+(v.saturation||0)*.01)+') sepia('+Math.max(0,(v.temp||0)/140)+')'
 }
 function hslAdjust(p,i,a,r,g,b){
   const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;if(d<.001)return;
   let h=max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d;h=(h+6)%6;
   const k=h<.5?0:h<1?6:h<4?Math.floor(h):h<4.5?4:h<5?7:5;
   const t=h<1?2*h-(h<.5?0:1):h>=4&&h<5?2*(h-4)-(h<4.5?0:1):h-Math.floor(h);
   const next=k===0?6:k===6?1:k===4?7:k===7?5:(k+1)%6;
   let l=(max+min)/510,s=d/255/Math.max(.001,1-Math.abs(2*l-1));
   h=(h+6+(a[k][0]*(1-t)+a[next][0]*t)*.006)%6;
   l=clamp(l+(a[k][2]*(1-t)+a[next][2]*t)*.003*s);
   s=clamp(s*(1+(a[k][1]*(1-t)+a[next][1]*t)/100));
   const C=(1-Math.abs(2*l-1))*s,X=C*(1-Math.abs(h%2-1)),m=(l-C/2);
   p[i]=255*(m+(h<1||h>=5?C:h<2||h>=4?X:0));
   p[i+1]=255*(m+(h>=1&&h<3?C:h<4?X:0));
   p[i+2]=255*(m+(h>=3&&h<5?C:h>=2?X:0))
 }
 // Precompute a smooth three-way grade. Balance shifts the break points,
 // and tint is strongest in the shadows. Hue is circular in degrees.
 function gradeTable(v){
   if(!gradeKeys.some(k=>v[k])&&!v.shadowTint)return null;
   const map=new Float32Array(256*3);
   for(const [j,t] of zones.entries()){
     const hue=v[t+'Hue']*Math.PI/180;
     const rgb=[0,1,2].map(ch=>Math.cos(hue-ch*2*Math.PI/3)*v[t+'Sat']*.48+v[t+'Lum']*.68);
     for(let i=0;i<256;i++){
       const l=i/255,u=clamp(l+v.balance*.011*l*(1-l)),lo=1-u;
       const weight=j===0?lo*lo:j===1?4*lo*u:u*u;
       for(let ch=0;ch<3;ch++)map[i*3+ch]+=weight*(rgb[ch]+(j===0?v.shadowTint*(ch===1?-.32:.2):0))
     }
   }
   return map
 }
 // Shift each chromatic primary about the neutral axis. Equal RGB stays grey.
 function calibration(v){
   if(!primaryKeys.slice(0,-1).some(k=>v[k]))return null;
   const m=new Float32Array(9);
   primaries.forEach((key,j)=>{
     const a=v[key+'Hue']*Math.PI/450,s=1+v[key+'Sat']*.01;
     for(let ch=0;ch<3;ch++){
       m[ch*3+j]=(1+2*s*Math.cos(a+(j-ch)*Math.PI*2/3))/3-(j===ch?1:0)
     }
   });
   return m
 }
 // Sample red and blue at different radii. A rolling buffer avoids allocating
 // another full-resolution image and preserves the original green channel.
 function fringe(p,w,h,amount){
   const strength=amount*.00016;
   const rows=Math.ceil(h*strength*.5)+1,stride=2*w;
   const size=2*rows+1,buf=new Uint8Array(stride*size);
   let next=0;
   for(let y=0;y<h;y++){
     while(next<=y+rows&&next<h){
       const base=(next%size)*stride;
       for(let x=0,i=4*w*next;x<w;x++,i+=4){
         buf[base+2*x]=p[i];buf[base+2*x+1]=p[i+2]
       }
       next++
     }
     const dy=y-(h-1)/2;
     for(let x=0;x<w;x++){
       const dx=x-(w-1)/2,f=strength*(.24+1.5*(dx*dx/(w*w)+dy*dy/(h*h)));
       const i=(y*w+x)*4;
       for(let j=0;j<2;j++){
         const k=j?-f:f,px=clamp(x+dx*k,0,w-1),py=clamp(y+dy*k,0,h-1);
         const x0=Math.floor(px),y0=Math.floor(py),a=px-x0,b=py-y0;
         const t=(y0%size)*stride+2*x0+j,u=(Math.min(h-1,y0+1)%size)*stride+2*x0+j,d=x0<w-1?2:0;
         p[i+2*j]=(1-b)*((1-a)*buf[t]+a*buf[t+d])+b*((1-a)*buf[u]+a*buf[u+d])
       }
     }
   }
 }
 function paint(source,opts,info={},n=1100){
   const im=shrink(source,n),c=im.getContext('2d',{willReadFrequently:true}),w=im.width,h=im.height,v=recipe(opts);
   const a=channels.map((_,i)=>[v['h'+i],v['s'+i],v['l'+i]]),useHSL=a.some(x=>x.some(Boolean));
   let seed=2957;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const power=2**(v.ev*.77),slope=1+v.contrast*.009,table=new Float32Array(256),knot=curveKeys.map(k=>v[k]*.66);
   const individual=['r','g','b'].map(k=>curveKeys.map(z=>v[k+z]*.66));
   const split=individual.some(k=>k.some(Boolean)),levels=split?individual.map(()=>new Float32Array(256)):null;
   for(let i=0;i<256;i++){
     const t=i/255,lo=1-t,u=Math.min(3,Math.floor(t*4)),q=t*4-u;
     let ln=(i*power-127.5)*slope+127.5+v.shadows*lo*lo*1.05+v.highlights*t*t*.98+v.blacks*lo**5*.85+v.whites*t**5*.85;
     table[i]=(ln+knot[u]*(1-q)+knot[u+1]*q)*(1-v.fade*.004)+v.fade*.58;
     if(split)for(let j=0;j<3;j++)levels[j][i]=table[i]+individual[j][u]*(1-q)+individual[j][u+1]*q;
   }
   if(v.look!=='Original'||Object.keys({...effects,...light,...curveParams,...colour,...hl}).some(k=>v[k])){
     const img=c.getImageData(0,0,w,h),p=img.data;
     const [rt,gt,bt]=levels||[table,table,table];
     const grade=gradeTable(v),m=calibration(v);
     const grainWidth=Math.max(1,Math.round(1+v.grainSize*.000052*Math.max(w,h)));
     const coarse=grainWidth>1&&v.grain?new Float32Array(Math.ceil(w/grainWidth)):null;
     for(let i=0;i<p.length;i+=4){
       let r=rt[p[i]],g=gt[p[i+1]],b=bt[p[i+2]],l=r*.299+g*.587+b*.114;
       if(m){
         const min=Math.min(r,g,b),x=r-min,y=g-min,z=b-min;
         r+=m[0]*x+m[1]*y+m[2]*z;g+=m[3]*x+m[4]*y+m[5]*z;b+=m[6]*x+m[7]*y+m[8]*z
       }
       const tone=grade?clamp(Math.round(l),0,255)*3:0;
       const sats=Math.max(0,1+v.saturation*.01+v.vibrance*.011*(1-Math.min(1,(Math.max(r,g,b)-Math.min(r,g,b))*.005)));
       const cast=(v.temp+(v.shadetone*(1-l/255)+v.highlighttone*l/255))*.48;
       let noise=v.grain?(rand()+rand()-1)*v.grain*.89:0;
       if(coarse){
         const x=(i/4)%w;
         if(x===0&&Math.floor(i/4/w)%grainWidth===0)for(let a=0;a<coarse.length;a++)coarse[a]=(rand()+rand()-1)*v.grain*.85;
         noise=noise*.46+coarse[Math.floor(x/grainWidth)]*.82
       }
       p[i]=l+(r-l)*sats+cast+v.tint*.16+noise+v.reds*r*.0028+(grade?grade[tone+0]:0);
       p[i+1]=l+(g-l)*sats-v.tint*.39+noise+v.greens*g*.0028+(grade?grade[tone+1]:0);
       p[i+2]=l+(b-l)*sats-cast+v.tint*.13+noise+v.blues*b*.0028+(grade?grade[tone+2]:0);
       if(useHSL)hslAdjust(p,i,a,p[i],p[i+1],p[i+2])
     }
     if(v.fringe)fringe(p,w,h,v.fringe);
     c.putImageData(img,0,0)
   }
   if(v.halation||v.glow||v.motion){
     // A scaled highlight mask keeps the diffusion effect consistent across resolutions.
     let mask=shrink(im,Math.max(40,220-(v.glow+v.halation)*.85)),ctx=mask.getContext('2d'),data=ctx.getImageData(0,0,mask.width,mask.height),q=data.data;
     for(let i=0;i<q.length;i+=4){let m=clamp((q[i]+q[i+1]+q[i+2]-340)/345);q[i]=m*(v.glow*2.1+v.halation*2.35);q[i+1]=m*(v.glow*2.05+v.halation*.48);q[i+2]=m*v.glow*2}
     ctx.putImageData(data,0,0);c.save();c.globalCompositeOperation='screen';c.globalAlpha=.47;
     for(let j=0;j<8;j++){let angle=j*.785398,d=w*(.001+v.spread/7000);c.globalAlpha=j?.10:.36;c.drawImage(mask,Math.cos(angle)*d,Math.sin(angle)*d,w,h)}
     c.restore();
     if(v.motion){let copy=shrink(im,Math.min(n,1350));c.save();c.globalAlpha=.12;
       for(let k=1;k<=10;k++){let x=(k%2?-1:1)*w*v.motion*k*.000038;c.drawImage(copy,x*Math.cos(v.angle*Math.PI/180),x*Math.sin(v.angle*Math.PI/180),w,h)} c.restore()}
   }
   if(v.leak){
     const x=w*v.leakX,y=h*v.leakY,g=c.createRadialGradient(x,y,0,x,y,Math.max(w,h)*(.1+v.leakSize*.011));
     g.addColorStop(0,v.leakWarm<36?'#e6f8ff':'#fff9b4');
     g.addColorStop(.36,'hsla('+(v.leakWarm<42?230-v.leakWarm*1.1:62-v.leakWarm*.67)+',98%,55%,.86)');
     g.addColorStop(.66,'hsla('+(v.leakWarm<42?194+v.leakWarm:35-v.leakWarm*.52)+',98%,50%,.32)');g.addColorStop(1,'#ff4f0000');
     c.save();c.globalCompositeOperation='screen';c.globalAlpha=clamp(v.leak*.015);c.fillStyle=g;c.fillRect(0,0,w,h);c.restore()
   }
   if(v.vignette){let g=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.21,w/2,h/2,Math.hypot(w,h)*.55);g.addColorStop(0,'#00000000');g.addColorStop(1,'rgba(0,0,0,'+clamp(v.vignette*.01)+')');c.fillStyle=g;c.fillRect(0,0,w,h)}
   if(v.dustSeed)seed=v.dustSeed;
   for(let j=0;j<v.dust*5;j++){c.fillStyle=rand()>.2?'#ffffe694':'#160e09a0';c.beginPath();c.arc(rand()*w,rand()*h,w*(.00023+.0014*rand()),0,Math.PI*2);c.fill()}
   if(v.scratchSeed)seed=v.scratchSeed;
   for(let j=0;j<v.scratches*.26;j++){let x=rand()*w,y=rand()*h;c.strokeStyle='#fffad552';c.lineWidth=Math.max(.45,w*.0005);c.beginPath();c.moveTo(x,y);c.lineTo(x+w*.008*rand(),y+h*(rand()-.44));c.stroke()}
   if(v.stamp){let dt=new Date(info.date||Date.now()),t=[String(dt.getFullYear()).slice(-2),dt.getMonth()+1,dt.getDate()].map(x=>String(x).padStart(2,'0')).join(' ');c.save();c.fillStyle='#ffb258';c.shadowBlur=w*.006;c.shadowColor='#b84116';c.font='bold '+Math.round(w*.038)+'px monospace';c.textAlign='right';c.fillText('’'+t,w*.95,h-w*.048);c.restore()}
   if(v.frame==='Plain')return im;
   const short=Math.min(w,h),border=Math.max(1,Math.round(short*v.border*(v.frame==='Fine'?.003:v.frame==='Instant'?.008:.01))),fer=v.frame==='Negative',extra=v.frame==='Specs'?Math.round(short*.091):v.frame==='Paper'?border:v.frame==='Instant'?Math.round(short*.185):0;
   if(v.frame==='Instant'){
     const surround=Math.round(short*.085),x=surround+border;
     const out=cv(w+2*x,h+2*x+extra),d=out.getContext('2d');
     d.fillStyle='#e9e7e3';d.fillRect(0,0,out.width,out.height);
     d.save();d.shadowColor='#382f2466';d.shadowBlur=short*.035;d.shadowOffsetY=short*.018;
     d.fillStyle='#fdfcf8';d.fillRect(surround,surround,w+border*2,h+border*2+extra);d.restore();
     d.drawImage(im,x,x);d.strokeStyle='#32241424';d.lineWidth=Math.max(.5,short*.0015);d.strokeRect(x,x,w,h);
     im.width=1;return out
   }
   const out=cv(w+border*2,h+border*2+extra),d=out.getContext('2d');d.fillStyle=({Black:'#080808',Paper:'#f3ecdc',Negative:'#191511',Film:'#171511',Instant:'#faf9f5'})[v.frame]||'#fff';d.fillRect(0,0,out.width,out.height);
   if(v.frame==='Paper'){d.fillStyle='#93735810';for(let j=0;j<8000;j++)d.fillRect(rand()*out.width,rand()*out.height,w*.0017,w*.0018)}
   d.drawImage(im,border,border);
   if(fer){d.fillStyle='#e3d9be';const gap=out.width/20;for(let j=0;j<20;j++){for(let y of [border*.28,out.height-border*.72])d.fillRect((j+.24)*gap,y,gap*.52,border*.44)}}
   if(v.frame==='Film'){
     d.fillStyle='#efad56';d.font='bold '+Math.max(8,Math.round(Math.min(border*.38,w*.024)))+'px monospace';
     d.fillText('FRAMEWISE   35',border,border*.68);
     d.textAlign='right';d.fillText('▶    '+(v.look||'Original').toUpperCase()+'    01A',out.width-border,out.height-border*.38)
   }
   if(v.frame==='Specs'){
     const name=info.source||'Framewise',label=/^(Imported|Demo) photo$/.test(name)?name:'Shot on '+name;
     const detail=[info.zoom?info.zoom+'×':'',info.iso?'ISO '+info.iso:'',info.time?shutterLabel(info.time):'',w+' × '+h].filter(Boolean).join('   ');
     const mid=out.width/2,baseline=border+h+(border+extra)/2;
     d.textAlign='center';d.fillStyle='#191815';d.font='bold '+Math.max(1,Math.round(short*.028))+'px DM,sans-serif';
     d.fillText(label,mid,baseline-short*.005,w*.91);
     d.fillStyle='#5b5a59';d.font=Math.max(1,Math.round(short*.021))+'px DM,sans-serif';
     d.fillText(detail,mid,baseline+short*.031,w*.92)
   }
   im.width=1;return out
 }
 return {paint,looks,recipe,gradeKeys,primaryKeys,defaults,light,colour,curves,channels,effects,frames,css,curveKeys,curveParams,controls};
})();
