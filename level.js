"use strict";
// A live level is independent of the user-triggered composition search.
// Positive angles are clockwise in screen coordinates.
const Level=(()=>{
 const rad=Math.PI/180, tip=$('levelTip'),permission=$('levelEnable');
 let running=false,permissionState='unknown',pose=null,estimate=null,estimatedAt=-Infinity;
 let lastSensor=-Infinity,lastOrientation=-Infinity,lastVideo=-Infinity,lastEdge=-Infinity;
 let previous=null,lastMotion=0,steady=false,levelled=false,videoSamples=0,edgeCount=0;
 const normal=deg=>((deg+90)%180+180)%180-90;
 function screenAngle(){
   return Number(window.screen?.orientation?.angle??window.orientation??0)||0
 }
 // Project the upward vector onto the screen, undoing screen rotation. Head-on
 // shots have an observable horizon. For an overhead shot use a two-axis dot.
 function project(x,y,rotation=screenAngle()){
   const a=rotation*rad,dx=x*Math.cos(a)-y*Math.sin(a),dy=y*Math.cos(a)+x*Math.sin(a);
   return {dx,dy,degrees:normal(Math.atan2(dx,dy)/rad),flat:Math.hypot(dx,dy)<.21,rotation}
 }
 function ingest(x,y,t,z){
   if(!running||document.hidden||!Number.isFinite(x)||!Number.isFinite(y))return;
   const next=project(x,y);
   next.pitch=Math.asin(clamp(z,-1,1))/rad;
   if(pose&&next.rotation===pose.rotation&&t-lastSensor<550){
     const dt=Math.max(1,t-lastSensor),k=clamp(1-Math.exp(-dt/61),.11,.9);
     if(Math.abs(next.pitch-pose.pitch)>1.6)lastMotion=t;
     next.pitch=pose.pitch+(next.pitch-pose.pitch)*k;
     next.dx=pose.dx+(next.dx-pose.dx)*k;next.dy=pose.dy+(next.dy-pose.dy)*k;
     next.flat=Math.hypot(next.dx,next.dy)<(pose.flat?.25:.18);
     const step=normal(next.degrees-pose.degrees);
     if(!next.flat&&Math.abs(step)>1.15)lastMotion=t;
     if(!next.flat&&!pose.flat)next.degrees=normal(pose.degrees+step*k)
   }else lastMotion=t;
   // A smaller exit threshold avoids flashing the prompt on and off.
   next.tilt=Math.abs(next.pitch)>(pose?.tilt?8:13)?Math.sign(next.pitch):0;
   pose=next;lastSensor=t;
   if(!permission.hidden)permission.hidden=true
 }
 function orientation(e){
   if(!running||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
   const b=e.beta*rad,g=e.gamma*rad;
   lastOrientation=performance.now();
   ingest(-Math.cos(b)*Math.sin(g),Math.sin(b),lastOrientation,Math.cos(b)*Math.cos(g))
 }
 function motion(e){
   const t=performance.now(),a=e.accelerationIncludingGravity;
   if(!running||t-lastOrientation<650||!a||![a.x,a.y,a.z].every(Number.isFinite))return;
   const n=Math.hypot(a.x,a.y,a.z);
   if(n<7.9||n>11.7){lastMotion=t;return}
   // Some platforms return an inverted gravity vector. A 180° inversion
   // makes no difference to the horizon.
   const sign=project(a.x,a.y).dy<0?-1:1;
   ingest(sign*a.x/n,sign*a.y/n,t,sign*a.z/n)
 }
 const api=()=>[window.DeviceOrientationEvent,window.DeviceMotionEvent].find(k=>typeof k?.requestPermission==='function');
 function permissionUI(){
   permission.hidden=!(running&&api()&&permissionState==='unknown'&&!pose)
 }
 function start(){
   stop();
   if(!prefs.level)return;
   running=true;lastMotion=performance.now();permissionUI();
   if(permissionState!=='denied'){
     window.addEventListener('deviceorientation',orientation);
     window.addEventListener('devicemotion',motion)
   }
 }
 function stop(){
   if(running){
     window.removeEventListener?.('deviceorientation',orientation);
     window.removeEventListener?.('devicemotion',motion)
   }
   running=false;pose=estimate=previous=null;
   lastSensor=lastOrientation=lastVideo=lastEdge=estimatedAt=-Infinity;
   videoSamples=edgeCount=0;steady=levelled=false;
   tip.hidden=true;permission.hidden=true
 }
 async function enable(){
   const sensor=api();
   try{
     // Permission must be requested directly in the tap handler.
     if(sensor&&await sensor.requestPermission()!=='granted')throw Error('No sensor permission');
     permissionState='granted'
   }catch{permissionState='denied'}
   prefs.level=true;remember();closeSheet();
   if(isLive())start();
   if(permissionState==='denied')toast('Motion access is off. Using visible edges and camera movement.');
   else if(running)setTimeout(()=>{if(running&&!pose)toast('No tilt readings yet. Checking the camera view instead.')},1800)
 }
 // Seek a continuous near-horizontal edge in a small, unmirrored camera frame.
 // Reject short, ambiguous or noisy edges. A scene estimate is never presented
 // as a measurement of gravity.
 const sample=cv(96,72),ctx=sample.getContext('2d',{willReadFrequently:true});
 function horizon(source){
   const iw=source.videoWidth||source.width,ih=source.videoHeight||source.height;
   if(!(iw>0&&ih>0))return null;
   const scale=116/Math.max(iw,ih),w=Math.round(iw*scale),h=Math.round(ih*scale);
   if(w<30||h<28)return null;
   dimensions(sample,w,h);ctx.drawImage(source,0,0,w,h);
   const pixels=ctx.getImageData(0,0,w,h).data,g=new Float32Array(w*h);
   for(let i=0;i<g.length;i++)g[i]=(pixels[4*i]*.30+pixels[4*i+1]*.59+pixels[4*i+2]*.11);
   const points=[];
   for(let x=2;x<w-2;x++)for(let y=2;y<h-2;y++){
     const j=y*w+x;
     let gy=g[j+w]-g[j-w];
     if(Math.abs(gy)<19||Math.abs(g[j-1]-g[j+1])>Math.abs(gy)*1.04)continue;
     if(Math.abs(gy)<Math.abs(g[j]-g[j-2*w])||Math.abs(gy)<=Math.abs(g[j+2*w]-g[j]))continue;
     points.push([x,y,Math.min(1,Math.abs(gy)/60),gy>0?1:0])
   }
   if(points.length<w*.34)return null;
   const stride=h+w+4,bins=new Float32Array(stride*2),lastX=new Int16Array(stride*2),hits=new Uint16Array(stride*2);
   let best=0,degrees=null,coverage=0;
   const strengths=[];
   for(let deg=-27;deg<=27;deg++){
     const k=Math.tan(deg*rad);bins.fill(0);lastX.fill(-1);hits.fill(0);
     let strength=0,count=0;
     for(const [x,y,value,sign] of points){
       const row=Math.round(y-k*(x-w*.5)+w*.5)+stride*sign;
       if(lastX[row]===x)continue;
       lastX[row]=x;hits[row]++;
       const score=bins[row]+=value;
       if(score>strength){strength=score;count=hits[row]}
     }
     strengths.push(strength);
     if(strength>best){best=strength;degrees=deg;coverage=count}
   }
   if(coverage<w*.40||best<w*.255)return null;
   for(let i=0;i<strengths.length;i++){
     if(Math.abs(i-27-degrees)>4&&strengths[i]>best*.84)return null
   }
   return degrees
 }
 function sampleVideo(video,now,front=false){
   if(!running||now-lastVideo<105)return;
   if(now-lastVideo>600){previous=null;videoSamples=0;lastMotion=now}
   lastVideo=now;
   const next=Vision.fingerprint(video);
   if(previous&&Vision.difference(next,previous)>6.4)lastMotion=now;
   previous=next;videoSamples++;
   steady=videoSamples>=4&&now-lastMotion>=420;
   if(now-lastSensor<1400||now-lastEdge<230)return;
   lastEdge=now;
   const raw=horizon(video);
   if(raw===null){edgeCount=0;estimate=null;return}
   const angle=front?-raw:raw;
   if(estimate===null||Math.abs(angle-estimate)>7){edgeCount=1;estimate=angle}
   else{edgeCount++;estimate=estimate*.35+angle*.65}
   estimatedAt=now
 }
 function status(now){
   const actual=pose&&now-lastSensor<1400;
   const optical=!actual&&edgeCount>=2&&now-estimatedAt<550&&estimate!==null;
   const stable=steady&&now-lastMotion>=420&&now-lastVideo<450;
   if(!actual&&!optical){
     levelled=false;
     return {kind:'none',ok:false,stable,label:videoSamples<2?'':stable?'Steady':'Hold still'}
   }
   const flat=actual&&pose.flat,angle=actual?pose.degrees:estimate;
   const error=flat?Math.asin(Math.min(1,Math.hypot(pose.dx,pose.dy)))/rad:Math.abs(angle);
   const tolerance=optical?2:flat?2.1:1.3;
   levelled=error<=(tolerance+(levelled?.6:0));
   let label;
   if(!levelled){
     const n=Math.max(1,Math.round(error))+'°';
     if(flat)label='Raise '+(Math.abs(pose.dx)>Math.abs(pose.dy)?pose.dx>0?'left':'right':pose.dy>0?'bottom':'top')+' edge';
     else label=(angle>0?'↻ Rotate right ':'↺ Rotate left ')+(optical?'≈':'')+n
   }else label=!stable?'Hold still':optical?'Line straight · Steady':'Level & steady';
   return {kind:flat?'flat':optical?'edge':'sensor',angle,dx:pose?.dx,dy:pose?.dy,stable,ok:levelled&&stable,label}
 }
 function draw(c,w,h,s,visible,sceneWidth=w){
   if(!running||!visible){tip.hidden=true;return}
   const v=status(performance.now()),col=v.ok?'#65f4a9':'#ffda45';
   if(tip.hidden===!!v.label)tip.hidden=!v.label;
   if(tip.textContent!==v.label)tip.textContent=v.label;
   tip.classList.toggle('good',v.ok);
   tip.classList.toggle('quiet',v.kind==='none');
   if(v.kind==='none')return;
   const length=Math.min(sceneWidth*.12,69*s);
   c.save();c.translate(w/2,h/2);c.shadowColor='#000b';c.shadowBlur=3*s;
   function stroke(x1,x2,colour,width){
     c.strokeStyle=colour;c.lineWidth=width*s;c.beginPath();c.moveTo(x1,0);c.lineTo(x2,0);c.stroke()
   }
   if(v.kind==='flat'){
     c.strokeStyle='#ffffffd9';c.lineWidth=1.6*s;c.beginPath();c.arc(0,0,11*s,0,2*Math.PI);c.stroke();
     c.fillStyle=col;c.beginPath();c.arc(v.dx*148*s,-v.dy*148*s,5*s,0,2*Math.PI);c.fill()
   }else{
     stroke(-1.52*length,-1.1*length,'#ffffffe5',2);
     stroke(1.1*length,1.52*length,'#ffffffe5',2);
     c.rotate(v.angle*rad);stroke(-length,-5*s,col,2.4);stroke(5*s,length,col,2.4);
     c.fillStyle=col;c.beginPath();c.arc(0,0,2.4*s,0,2*Math.PI);c.fill()
   }
   c.restore()
 }
 function poseDirection(now,front=false){
   if(!running||!pose||pose.flat||now-lastSensor>=1400||!pose.tilt)return '';
   return pose.tilt*(front?-1:1)>0?'Tilt the phone up':'Tilt the phone down'
 }
 function permissionNeeded(){return !!api()&&permissionState!=='granted'&&!pose}
 return {start,stop,enable,sampleVideo,draw,poseDirection,permissionNeeded,project,horizon,status}
})();
