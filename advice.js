"use strict";
// Estimate tone and colour quality on rendered versions of this particular shot.
// The training script for this small network is included in the GitHub package.
const EditAdvice=(()=>{
 const model={"mu":[0.4797822,0.1996958,0.2287913,0.7529339,0.0161324,0.0595027,0.1859599,0.0182137,0.1601287,-0.0010028,0.0035397,0.2847751],"sigma":[0.1379026,0.0629342,0.126946,0.1826271,0.0416346,0.1283778,0.1078022,0.0673672,0.2126916,0.015,0.015,0.2037329],"weights":[[[-0.2820031,-1.2213414,0.4127817,-0.2340886,-0.1090764,-0.4638372,-0.5220046,0.0147081,-0.3408615,0.4259086,-0.0298983,0.009017,-0.0475518],[0.6809919,-0.0947459,-0.3887655,0.0456774,0.3043538,-0.3144227,0.1259046,-0.476139,-0.0515023,-0.0838543,0.7712611,-0.2376129,-0.0598177],[-0.2939558,-0.1188653,0.1323347,0.1827808,0.6240698,-0.1791995,0.2493138,0.4042394,-0.2327573,0.0203395,0.1359707,0.0097639,-0.5664558],[0.329788,-0.053294,-0.2988315,-0.1302673,-0.0335555,0.2333128,0.2262957,0.4002048,-0.3257761,0.055893,-0.6012748,-0.9882271,-0.139877],[0.2569177,0.4289048,-0.4490118,-0.0682974,-0.6448155,-0.2720862,0.2172824,-0.2679143,-0.1105361,0.0941228,-0.2829147,-1.0082268,-0.2591184],[-0.4669934,-0.512916,0.0850684,0.1113157,0.1512289,0.0593375,0.0134876,0.004684,-0.2107087,0.0114217,-0.2174917,0.0017572,-0.0625351],[-0.301539,-0.269789,0.170137,0.6078091,0.4874843,-0.0763063,-0.0473074,-0.2161638,-0.214127,-0.327911,0.0936801,-0.0227186,0.1134993],[-0.2951095,0.1380613,0.5541508,-0.0402533,0.0953416,0.4092316,0.3478957,-0.1421343,-0.0590718,-0.038781,-0.5964857,-0.757605,-0.0434234],[0.4164569,0.1154764,0.3884858,0.073453,-0.0009029,0.2440512,0.1531393,0.1751983,0.3648122,-0.029274,0.2368285,-0.25933,0.0441181],[-0.0349011,-0.620786,-0.3325311,-0.2685044,0.3003338,-0.1266499,0.0769359,-0.4095515,-0.4196456,-0.0992926,-0.1317351,-0.3518227,0.0871912],[-0.101215,0.1270977,0.3857337,-0.1990019,-0.3718916,-0.0111142,0.4421067,-0.0671795,-0.0808092,-0.033919,0.0942525,0.3779964,0.0777062],[-0.4541991,0.1985532,0.0936298,-0.4124089,0.0688196,-0.1365126,-0.1968361,0.301502,0.2116186,-0.1818693,-0.0275596,0.1010602,-0.355203],[0.5685196,0.5422249,0.09791,0.0822941,-0.1731144,-0.1433113,0.110233,-0.0446029,-0.2011889,-0.0888811,-0.2390813,0.1127731,0.017646],[0.4958026,-0.0669697,-0.0450746,-0.2969255,0.3782815,-0.0581669,-0.1920001,-0.1599822,-0.158743,0.0112898,-0.4362396,0.0029137,-0.0765139],[-0.5804862,0.3203008,-0.2551315,-0.2308334,0.3794636,0.1272724,0.1431189,-0.0199774,-0.1855074,0.0260083,-0.3303259,-0.387083,-0.3055575],[0.4751745,0.130041,0.0534193,0.0321837,0.0879021,0.176604,0.6690678,0.1248759,0.3263156,-0.0894503,-0.2298082,-0.1163359,-0.1735552],[0.3407281,-0.0858088,-0.0618913,-0.1745057,-0.2165128,-0.0243064,-0.1010589,-0.2030496,-0.0453256,-0.0388308,-0.0006254,0.0993,-0.2763571],[0.0013293,0.8531186,0.3884165,-0.1641846,-0.316879,0.1013803,0.469552,0.0226925,0.063031,-0.2635199,-0.1600399,0.143972,-0.1103845]],[[0.0570419,0.1540734,0.2737178,-0.5020673,-0.6042286,-0.1454849,-0.3303586,0.1357162,-0.4689672,0.0047217,-0.2747218,-0.7068132,0.1577108,-0.3040648,-0.5810833,0.2632065,-0.5203623,-0.0075338,-0.177123],[0.2737541,0.1683884,0.4926183,0.3678208,-0.3942851,-0.1142444,0.3229529,0.2896494,-0.409874,0.0623218,-0.3669594,0.3438353,0.3138963,0.0838772,-0.0392827,-0.4833813,0.1615569,-0.1287292,0.0235557],[0.2337521,0.4003158,-0.0996322,-0.3080492,-0.2438893,-0.4503485,0.1094043,-0.2137744,0.4262486,-0.113997,-0.1197668,0.4000828,-0.390399,-0.131206,-0.5512923,-0.3508004,0.0692234,-0.4371474,-0.2765231],[-0.2941373,-0.5618239,-0.2143497,0.8488089,0.0926918,-0.3421708,0.1869006,0.1568074,-0.1395073,0.5207604,-0.0525683,0.128544,0.0015206,0.0064956,0.1789231,0.2044196,-0.0487567,-0.6181196,0.0681061],[-0.3494301,-0.0896961,0.3980003,0.2626685,-0.1231173,0.2859072,0.0198116,0.229519,-0.1434859,-0.4566479,-0.3357775,-0.2862213,0.6429292,0.0050932,-0.2222207,0.5603105,-0.1940742,0.0442015,-0.1603093],[0.5795638,0.107822,0.0570336,0.2767404,0.3163561,0.2290581,-0.3845987,0.0263825,0.2282897,0.4560306,0.0988404,0.1050193,-0.0122824,0.1001912,-0.1744536,-0.4031643,0.0452083,0.00132,-0.3487164],[0.0773292,-0.1441322,-0.2775563,-0.2693649,0.2208582,-0.1099373,0.0130762,-0.1438776,-0.1742725,-0.1805557,0.2566852,-0.0478584,-0.1762395,-0.2329477,0.1992851,-0.3148823,-0.2029998,0.4975698,-0.3175384],[-0.1521274,0.0950723,-0.0423636,-0.0200808,-0.118393,-0.1777037,-0.5827173,0.1774767,0.0849636,0.4189232,-0.0962997,0.0302313,-0.4282797,0.3474133,0.194976,-0.0882027,0.4512688,0.1811864,0.5303396],[-0.1940721,-0.0721731,0.2111839,-0.1602544,0.1135804,0.1028965,-0.1745311,0.145237,-0.2160079,-0.3992711,0.4212645,-0.6737904,0.163892,0.4790877,0.3058799,-0.3019569,0.1722318,0.3220472,0.1235925]],[[-0.2206287,-0.0684767,0.1845093,-0.0603384,0.2034317,-0.2269284,0.4354417,0.5821088,0.4447707,0.1865455]]]};
 function predict(features){
   let a=features.map((v,i)=>clamp((v-model.mu[i])/model.sigma[i],-4,4));
   for(const layer of model.weights){
     const out=[];
     for(const node of layer){
       let s=node[0];
       for(let i=0;i<a.length;i++)s+=node[i+1]*a[i];
       out.push(layer.length===1?s:Math.tanh(s))
     }
     a=out
   }
   return clamp(a[0])
 }
 function measure(canvas,faces=[]){
   const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d',{willReadFrequently:true});
   const p=ctx.getImageData(0,0,w,h).data,n=w*h,bins=new Uint32Array(256);
   let total=0,total2=0,dark=0,bright=0,chroma=0,vivid=0,clip=0,warm=0,green=0,neutral=0,colour=0;
   let edges=0,side=0,sideCount=0,mid=0,midCount=0,blues=0,greens=0,lights=0,shadows=0;
   const ymap=new Float32Array(n);
   for(let i=0;i<n;i++){
     const j=i*4,r=p[j]/255,g=p[j+1]/255,b=p[j+2]/255,l=.299*r+.587*g+.114*b;
     const hi=Math.max(r,g,b),lo=Math.min(r,g,b),c=hi-lo;
     ymap[i]=l;total+=l;total2+=l*l;bins[Math.round(l*255)]++;
     if(l<.05)dark++;if(l>.95)bright++;if(l<.2)shadows++;if(l>.8)lights++;
     if(c>.66)vivid++;if(hi>.988||lo<.012)clip++;chroma+=c;
     if(l>.15&&l<.9&&c<.22){
       let t=1-c/.22;
       warm+=(r-b)*t;green+=(g-.5*(r+b))*t;neutral+=t
     }
     colour+=r-b;
     if(b-r>.09&&b-g>-.04)blues++;if(g-r>.06&&g-b>.05)greens++;
     let x=i%w,y=(i/w)|0;
     if(x&&y)edges+=Math.abs(l-ymap[i-1])+Math.abs(l-ymap[i-w]);
     const distance=Math.max(Math.abs((x+.5)/w-.5),Math.abs((y+.5)/h-.5));
     if(distance>.38){side+=l;sideCount++}
     if(distance<.24){mid+=l;midCount++}
   }
   let faceSum=0,faceCount=0;
   for(const f of faces){
     const a=Math.max(0,Math.floor(f.x*w)),b=Math.max(0,Math.floor(f.y*h));
     const right=Math.min(w,Math.ceil((f.x+f.w)*w)),bottom=Math.min(h,Math.ceil((f.y+f.h)*h));
     for(let y=b;y<bottom;y++)for(let x=a;x<right;x++){faceSum+=ymap[y*w+x];faceCount++}
   }
   function quantile(t){
     let count=0;
     for(let i=0;i<256;i++){count+=bins[i];if(count>=n*t)return i/255}
     return 1
   }
   const mean=total/n,sd=Math.sqrt(Math.max(0,total2/n-mean*mean)),p10=quantile(.1),p90=quantile(.9);
   const quality=predict([mean,sd,p10,p90,dark/n,bright/n,chroma/n,vivid/n,clip/n,warm/n,green/n,neutral/n]);
   return {mean,sd,p10,p90,quality,dark:dark/n,bright:bright/n,clip:clip/n,chroma:chroma/n,vivid:vivid/n,
     warm:warm/n,green:green/n,colour:colour/n,blues:blues/n,greens:greens/n,texture:edges/(2*n),shadows:shadows/n,lights:lights/n,
     rim:side/Math.max(1,sideCount)-mid/Math.max(1,midCount),face:faceCount?faceSum/faceCount:null}
 }
 const parts={
   Looks:['look','intensity'],
   Adjust:['ev','contrast','highlights','shadows','whites','blacks','temp','tint','saturation','vibrance'],
   Effects:['glow','halation','grain','vignette']
 };
 function context(values,tab){
   const copy={...values,frame:'Plain',stamp:false},defaults=Film.defaults();
   for(const key of parts[tab])copy[key]=defaults[key];
   return copy
 }
 const round=(v,a,b)=>Math.round(clamp(v,a,b));
 function adjustmentChoices(s){
   const low=s.mean<.34,hot=s.mean>.64,both=s.p10<.17&&s.p90>.83;
   const faceLight=s.face===null?0:clamp(.42-s.face,0,.23);
   const base=clamp((.48-s.mean)*1.72+faceLight*.36,-.62,.83);
   const ev=+(Math.round((base>0&&s.p90>.85?base*.36:base)*10)/10).toFixed(1);
   const contrast=round((.217-s.sd)*125,-13,21);
   const shadows=round((.195-s.p10)*94+faceLight*54+(low?6:0),-8,32);
   const highlights=round((.805-s.p90)*87-(s.lights>.25?6:0)-Math.max(0,ev)*(s.p90>.72?92:23),-40,14);
   const whites=round((.89-s.p90)*44,-10,9),blacks=round((.11-s.p10)*30,-8,5);
   const temp=round(-s.warm*130,-10,10),tint=round(s.green*200,-9,9);
   const vibrance=round((.21-s.chroma)*92,-12,15),saturation=s.chroma<.018?0:round((.20-s.chroma)*31,-8,5);
   const v={ev,contrast,shadows,highlights,whites,blacks,temp,tint,vibrance,saturation};
   const softer={...v,ev:Math.round(ev*6)/10,shadows:Math.min(36,shadows+11),highlights:Math.min(-9,highlights-12),contrast:Math.max(-19,contrast-9),vibrance:Math.max(-9,vibrance-4)};
   const depth={...v,ev:Math.round(ev*8)/10,contrast:Math.max(9,contrast+10),blacks:Math.min(-6,blacks-8),highlights:highlights-5,shadows:Math.max(5,shadows)};
   const color={...v,ev:Math.round(ev*5)/10,contrast:Math.round(contrast*.6),temp:temp+(s.colour>.06?-7:7),vibrance:clamp(vibrance+8,-15,22),tint:tint+2};
   const gentle=Object.fromEntries(Object.entries(v).map(([k,a])=>[k,k==='ev'?Math.round(a*5)/10:Math.round(a*.5)]));
   return [
     ['Balance',v,low?'Brightens midtones and opens shadows':hot?'Tones down bright areas':both?'Balances deep shadows and bright areas':'Balances light and colour',.067],
     ['Soft light',softer,'Softens contrast and lifts shadows',both||s.face!==null?.068:.015],
     ['Depth',depth,'Adds contrast and deeper blacks',s.sd<.16?.09:.012],
     [color.temp>0?'Warmth':'Cool tones',color,color.temp>0?'Adds warmth to cooler colours':'Cools the colour balance',s.chroma<.12?.065:0],
     ['Subtle',gentle,'Keeps the correction light',Math.abs(s.mean-.48)<.06?.04:.002]
   ]
 }
 function lookChoices(s){
   const low=s.mean<.35,hot=s.lights>.25,soft=s.sd<.165,muted=s.chroma<.13;
   const face=s.face!==null,blue=s.blues>.18,warm=s.colour>.075;
   const styles=[
    ['Clean','Keeps colours natural and softens highlights',hot?.088:.043],
    ['Alba','Lifts shadows with a soft, warm glow',low||face||s.sd>.27?.105:.022],
    ['Honey','Adds golden tones and a light glow',!warm&&!hot?.067:-.02],
    ['Harbor','Cools warm colours and deepens blues',blue||warm?.091:.02],
    ['Chrome','Adds contrast and richer colour',soft||muted?.082:-.026],
    ['Dusk','Balances warm highlights with cool shadows',hot||warm?.061:.004],
    ['Sienna','Warms highlights and mutes strong colours',s.chroma>.22?.06:.006],
    ['Moss','Mutes colours with a green tint',s.greens>.21?.084:-.012],
    ['Press','Adds grain and deep, muted tones',muted?.04:-.075],
    ['Mono','Emphasises light and texture in black and white',muted&&s.texture>.023?.089:-.08],
    ['Archive','Adds a faded film finish and a light leak',soft||low?-.09:-.04]
   ];
   const list=[];
   for(let [look,why,prior] of styles){
     for(const intensity of look==='Mono'?[100]:look==='Clean'?[76,100]:[48,80]){
       list.push([look,{look,intensity},why,prior+(intensity>=75?.026:0)])
     }
   }
   return list
 }
 function effectChoices(s){
   const glow=round(24-s.lights*28,8,23);
   const vignette=round(13+s.rim*28+s.mean*8,6,27);
   const grain=round(12-s.texture*56+s.mean*6,5,16);
   const halation=round(15+s.lights*19,10,23);
   return [
     ['Focus',{vignette},'Darkens the edges around the centre',s.rim>.04||s.mean>.58?.095:.026],
     ['Soft glow',{glow},'Adds soft light around brighter areas',s.face!==null?.108:s.lights>.06&&s.lights<.27?.066:.018],
     ['Fine grain',{grain},'Adds fine texture to smooth tones',s.texture<.029&&s.mean>.36?.071:.007],
     ['Halo',{halation,glow:5},'Adds a warm halo to points of light',s.mean<.41&&s.lights>.007?.108:.009],
     ['Film',{grain:Math.max(4,grain-3),vignette:Math.max(5,vignette-6),halation:8},'Pairs light grain with a gentle vignette',s.chroma<.12?.07:.034]
   ]
 }

 function score(before,after,tab){
   // Keep the photograph's character. Reward a measured improvement in tone
   // and guard detail even if the model prefers a more dramatic grade.
   const goal=clamp(before.mean,.38,.59);
   let value=after.quality*(tab==='Effects'?.59:.87)-Math.abs(after.mean-goal)*.46;
   value-=Math.max(0,after.bright-before.bright)*1.65;
   value-=Math.max(0,after.dark-before.dark)*1.18;
   value-=Math.max(0,after.clip-before.clip)*.48;
   value-=Math.max(0,after.vivid-before.vivid)*.55;
   if(after.face!==null){
     value-=Math.max(0,Math.abs(after.face-clamp(before.face,.35,.71))-0.015)*1.4
   }
   return value
 }
 function difference(a,b){
   let diff=0;
   for(let i=0;i<a.length;i+=4)diff+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
   return diff*4/(a.length*3)
 }
 function detail(tab,values){
   if(tab==='Looks')return values.intensity+'% strength';
   const labels=tab==='Adjust'?Film.light:Film.effects;
   const nonzero=Object.keys(values).filter(k=>values[k]);
   const magnitude=k=>Math.abs(values[k])*(k==='ev'?40:1);
   return nonzero.sort((a,b)=>magnitude(b)-magnitude(a)).slice(0,2).map(k=>{
     const v=values[k];
     return labels[k]+' '+(v>0?'+':'')+v
   }).join(' · ')||'Original settings'
 }
 async function suggest(source,v,tab,faces=[],pause=null){
   if(!parts[tab])return [];
   const base=context(v,tab),sample=shrink(source,112);
   const original=Film.paint(sample,base,{},112),s=measure(original,faces);
   const read=cn=>cn.getContext('2d').getImageData(0,0,cn.width,cn.height).data;
   const initial=read(original);
   if(s.sd<.009&&s.texture<.004)return [];
   const variants=tab==='Looks'?lookChoices(s):tab==='Adjust'?adjustmentChoices(s):effectChoices(s);
   const candidates=[];
   for(let i=0;i<variants.length;i++){
     if(pause&&i&&i%6===0&&!(await pause()))return [];
     const [name,patch,reason,prior]=variants[i];
     const values=Object.fromEntries(parts[tab].map(k=>[k,(patch[k]??base[k])||0]));
     const image=Film.paint(sample,{...base,...values},{},112);
     const pixels=read(image),metric=measure(image,faces);
     const change=difference(initial,pixels);
     if(change<(tab==='Effects'?.24:.54)){image.width=1;continue}
     const rank=score(s,metric,tab)+prior;
     candidates.push({name,values,rank,reason,detail:detail(tab,values),pixels,change});
     image.width=1
   }
   candidates.sort((a,b)=>b.rank-a.rank);
   const result=[];
   for(const cand of candidates){
     if(result.some(other=>other.name===cand.name||difference(cand.pixels,other.pixels)<(tab==='Effects'?.85:2.5)))continue;
     result.push(cand);if(result.length===3)break
   }
   // Keep only recipes, never the test renders.
   return result.map(({name,values,reason,detail})=>({name,values,reason,detail}))
 }
 return {context,suggest,measure,parts}
})();
