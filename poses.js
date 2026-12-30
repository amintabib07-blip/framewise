/* Framewise pose guides. Original vector illustrations, generated locally.
 * Each gesture is a set of joint positions, in the coordinate system of the
 * shoulders or pelvis. The same definitions drive the picker and the camera.
 */
const PoseArt = (() => {
  'use strict';
  // Local x goes outwards from the body. Elbow, wrist and fingertip.
  const arm = {
    down: [21,27, 22,51, 21,60],
    drape: [23,26, 26,50, 25,59],
    out: [30,23, 40,45, 42,54],
    float: [37,18, 54,35, 61,39],
    pocket: [23,26, 14,48, 10,55],
    waist: [33,21, 14,36, 10,44],
    hip: [33,22, 16,41, 12,48],
    belt: [24,26, 4,41, -4,44],
    wrist: [17,27, -2,42, -10,44],
    cross: [15,26, -10,26, -19,24],
    fold: [16,27, -6,20, -14,18],
    wrap: [14,27, -8,36, -16,34],
    scarf: [18,26, 2,8, -6,3],
    collar: [22,25, 9,7, 5,1],
    shoulder: [10,23, -10,9, -17,5],
    chin: [15,27, 4,4, 1,-4],
    cheek: [17,23, 10,0, 9,-9],
    hair: [28,21, 15,-1, 10,-9],
    ear: [34,13, 15,-6, 10,-13],
    crown: [35,-15, 13,-28, 5,-30],
    brow: [35,-10, 12,-18, 3,-18],
    hat: [32,-21, 12,-33, 6,-34],
    behind: [39,-9, 16,-13, 8,-15],
    wave: [40,12, 41,-13, 43,-22],
    high: [30,-21, 32,-46, 35,-55],
    reach: [36,-19, 52,-39, 58,-45],
    tall: [17,-27, 9,-50, 2,-55],
    swoop: [38,-13, 61,-19, 70,-19],
    spread: [42,1, 67,2, 76,0],
    low: [40,13, 59,25, 68,27],
    swing: [26,26, 44,43, 50,49],
    stride: [18,26, 5,44, 3,51],
    runner: [26,23, 11,13, 6,7],
    step: [20,25, 4,29, -4,29],
    lap: [18,23, 9,40, 5,47],
    knee: [23,24, 21,47, 19,54],
    lean: [26,24, 36,46, 44,50],
    kneeup: [27,23, 10,25, 4,27],
    side: [37,14, 28,36, 26,45],
    both: [19,24, 6,4, 2,-3],
    // Partner-facing gestures. The fingers meet at centre for an 80 unit gap.
    hold: [25,24, 36,45, 41,51],
    link: [23,25, 27,45, 34,50],
    close: [22,26, 24,49, 26,56],
    arch: [24,-25, 38,-44, 41,-48],
    reachin: [36,15, 54,0, 61,-4],
    v: [37,12, 29,-9, 27,-17],
    heart: [28,24, 8,16, 0,14],
    point: [41,5, 61,-7, 70,-12],
    rest: [16,25, -6,32, -15,31]
  };
  // Knee, ankle, tip of shoe in the pelvis plane.
  const legs = {
    long: [10,44, 10,86, 14,93],
    soft: [9,43, 17,86, 25,92],
    narrow: [5,44, 6,86, 9,93],
    wide: [18,42, 26,84, 37,91],
    far: [24,41, 39,81, 50,88],
    bend: [19,40, 15,85, 24,92],
    tap: [13,42, 21,81, 26,91],
    turned: [3,43, 17,84, 24,92],
    cross: [1,43, -12,84, -6,93],
    twist: [2,43, -5,84, -2,93],
    heel: [15,42, 30,72, 38,80],
    kick: [9,43, 36,54, 42,64],
    raised: [25,32, 21,69, 30,76],
    step: [15,43, 31,81, 40,88],
    front: [11,39, 15,85, 24,92],
    back: [9,42, 18,76, 18,86],
    pass: [2,40, -4,77, -8,86],
    skip: [15,38, 35,64, 40,74],
    toe: [2,44, 0,86, 8,92],
    // Foreshortened thighs for seated poses.
    sit: [13,10, 14,53, 19,60],
    together: [6,11, 6,54, 11,61],
    side: [22,12, 28,54, 37,60],
    inward: [-2,11, -1,54, 2,61],
    ankle: [11,10, -9,52, -4,61],
    open: [27,10, 29,53, 38,60],
    stool: [17,8, 12,42, 21,48],
    perch: [30,3, 26,42, 34,50],
    floor: [36,-4, -5,7, -17,9],
    folded: [34,0, 3,10, -7,12],
    up: [18,-20, 23,13, 35,16],
    hug: [8,-22, 9,11, 18,14],
    angle: [29,-15, 47,12, 58,15],
    stretch: [29,-4, 62,11, 73,14],
    tuck: [9,10, 25,41, 35,46],
    rest: [24,7, 7,49, 10,58]
  };
  // Descriptions use outer and inner sides. Pair templates can be asymmetric.
  const solo = {
    Standing: [
      ['Easy stance','down pocket long soft -4 6'],
      ['Hand on hip','waist down bend long 6 -8'],
      ['Both pockets','pocket pocket soft wide 1 4'],
      ['Ankles crossed','hip drape cross narrow 6 -12'],
      ['Folded arms','cross fold wide long -3 -6'],
      ['Hair sweep','crown down tap long 5 -8'],
      ['Sun shade','brow hip soft wide -5 6'],
      ['Long stretch','tall tall long turned -8 12'],
      ['One heel up','wave out kick long -4 10'],
      ['Open arms','spread swoop far wide 3 -7'],
      ['Hold your wrist','belt wrist twist long -3 -7'],
      ['Jacket pose','collar collar soft bend -4 3'],
      ['Soft lean','ear pocket long turned -7 12'],
      ['Side stretch','high waist wide long 10 -10']
    ],
    Sitting: [
      ['On the edge','lean lap open sit -7 9'],
      ['Close knees','lap lap together together 2 -6'],
      ['Chin in hand','chin knee sit open 7 5'],
      ['Crossed ankles','knee lean ankle sit -4 -5'],
      ['Side sit','lap lean side inward 7 -12'],
      ['At ease','lean lean side sit -4 7'],
      ['High stool','pocket side stool perch 5 -5'],
      ['Floor seat','side kneeup floor folded -3 8'],
      ['Knees up','rest wrap hug hug 0 -6'],
      ['One knee up','kneeup lean up folded 6 10'],
      ['In the grass','lean hair stretch up -10 -4'],
      ['Look away','ear knee together side 4 12'],
      ['Perched','chin side perch stool -4 8'],
      ['Rest and reach','swoop lean angle stretch 8 -11']
    ],
    Walking: [
      ['First step','stride drape step long 3 -5'],
      ['Street stroll','swing pocket front back -3 4'],
      ['Mid stride','stride out soft step 6 -10'],
      ['Cross step','float hip cross back -2 6'],
      ['Heel flick','wave out kick front -9 5'],
      ['At a run','runner swing skip front -11 11'],
      ['Sunlit walk','brow stride back long 4 3'],
      ['Runway','pocket collar toe pass 6 -6'],
      ['Windblown','hair float back front -5 9'],
      ['Long stride','swing step far soft 5 -5'],
      ['Skip ahead','reach wave skip long -6 3'],
      ['Dance step','high low raised long -7 11'],
      ['Soft turn','scarf swing turned back -5 11'],
      ['Balance','spread spread step pass 6 -12']
    ],
    'Close-ups': [
      ['Gentle tilt','down down long long 0 -12'],
      ['Touch your chin','chin rest long long 6 -6'],
      ['Cheek in hand','cheek pocket long long 4 7'],
      ['Adjust collar','collar collar long long 0 -8'],
      ['Over the heart','scarf down long long -6 8'],
      ['Behind the neck','behind down long long 1 -6'],
      ['Head in hands','both both long long 0 4'],
      ['Arms folded','fold cross long long 4 -10'],
      ['Hair tuck','ear pocket long long 3 -5'],
      ['Hand on shoulder','shoulder down long long 3 -11'],
      ['Heart sign','heart heart long long -4 6'],
      ['In the shade','brow scarf long long 0 6'],
      ['Peace sign','v down long long -5 8'],
      ['Frame your face','hat cheek long long -4 -7']
    ]
  };
  // Centre spacing, then the two people. Positive tilt leans towards the partner.
  const duo = {
    Standing:[
      ['Hand in hand',80,'down hold long bend 0 8','pocket hold wide long 0 -5'],
      ['Close together',39,'hip down tap long 6 10','pocket behind long soft 3 -4'],
      ['High arch',80,'out arch soft long 1 -9','hip arch long turned 1 -7'],
      ['Back to back',35,'fold cross wide long -4 -4','cross fold soft long -6 -5'],
      ['Double wave',48,'wave close twist long 0 6','high close long soft 0 4'],
      ['Shoulder lean',46,'down close soft long 9 16','hip reachin wide long 0 3'],
      ['Two hearts',49,'heart heart narrow long 3 6','heart heart long narrow 3 8'],
      ['Lean away',68,'reach link wide long -7 10','low link bend long -7 11'],
      ['Side by side',53,'waist close cross long 1 -12','pocket close long tap 1 6'],
      ['The twirl',84,'float arch kick long 2 -8','pocket arch wide long 2 6'],
      ['Weekend',48,'ear down twist long 5 9','waist behind long narrow 3 5'],
      ['Sunset',53,'high close soft long 0 5','high close wide long 0 9'],
      ['Light step',70,'wave link kick long 0 -5','wave link kick long 0 4'],
      ['The horizon',43,'point down bend long 4 -6','brow behind long soft 3 8']
    ],
    Sitting:[
      ['On a bench',54,'lean lap open sit 5 11','knee lap sit together 3 3'],
      ['Close seat',42,'ear down side inward 6 7','lean behind open sit 2 3'],
      ['Steps',65,'side link perch sit -3 -6','chin link stool together 1 6'],
      ['On the sand',55,'lean kneeup angle folded 3 -5','kneeup lean up floor 5 7'],
      ['Café corner',62,'chin knee perch sit -7 9','ear lap side together -3 8'],
      ['Back to back',41,'kneeup wrap up folded -9 7','chin kneeup angle floor -8 4'],
      ['Head to head',46,'lap lap ankle together 9 9','lap lean together sit 9 8'],
      ['Take a break',74,'lean knee open sit -5 2','lean lap open ankle -9 12'],
      ['Knees tucked',42,'wrap fold hug hug 4 6','rest kneeup up hug 5 7'],
      ['Roadside',76,'knee hold sit ankle 0 -4','side hold open together 0 4'],
      ['Legs to the side',45,'lap pocket side inward 5 6','lean behind side inward 1 4'],
      ['Big hello',52,'wave lap together sit 2 11','v lap open sit 2 2'],
      ['Relaxed lean',59,'lean lap stool sit -5 -6','scarf knee rest sit 5 7'],
      ['By the shore',66,'swoop kneeup stretch up 7 4','float kneeup angle up 3 9']
    ],
    Walking:[
      ['Hand-in-hand walk',80,'swing hold front back 0 5','drape hold back front 0 -4'],
      ['Step together',49,'stride close front back 0 -6','out close back front 0 6'],
      ['A little skip',68,'reach link skip front 2 -7','float link step long 1 7'],
      ['Follow me',80,'low hold far long -4 -4','stride hold back step 4 11'],
      ['Twirl and walk',83,'swing arch turned back 0 -4','out arch kick long 3 3'],
      ['Run together',78,'runner hold skip long 0 -10','swing hold front heel 2 9'],
      ['Slow stroll',48,'pocket down toe back 4 2','scarf behind long pass 3 5'],
      ['Catch the sun',66,'brow link front back -2 8','pocket link toe pass 0 4'],
      ['Cross the street',76,'collar hold wide pass 0 4','down hold back long 1 -5'],
      ['Jump for joy',53,'high close skip long 0 6','reach close kick narrow 0 5'],
      ['Arm in arm',42,'out down step toe 3 3','hair behind long back 4 -9'],
      ['Off we go',66,'wave link soft step -2 6','swing link heel front 0 -5'],
      ['Wide strides',74,'out hold far long -3 8','float hold far narrow -3 6'],
      ['Sunny day',82,'ear hold front heel 0 4','high hold skip long 0 -4']
    ],
    'Close-ups':[
      ['Cheek kiss',37,'down down long long 5 9','collar behind long long 9 12'],
      ['Forehead touch',48,'scarf down long long 9 15','down down long long 9 15'],
      ['Side hug',42,'hip down long long 5 -5','pocket behind long long 4 10'],
      ['Peace signs',44,'v down long long 6 7','v down long long 5 5'],
      ['Two smiles',40,'chin wrap long long 4 6','ear pocket long long 5 -3'],
      ['The lookout',44,'brow down long long 5 6','down behind long long 4 -3'],
      ['Back to back',37,'cross fold long long -6 5','shoulder down long long -7 8'],
      ['Heart hands',48,'heart heart long long 6 6','heart heart long long 5 6'],
      ['Chin to chin',48,'cheek down long long 8 9','chin down long long 8 10'],
      ['Soft embrace',38,'scarf pocket long long 3 4','down reachin long long 6 7'],
      ['Dreamers',49,'chin fold long long 3 6','cheek wrap long long 4 -12'],
      ['Golden hour',50,'ear down long long 7 9','brow pocket long long 5 -8'],
      ['Best friends',46,'wave pocket long long 6 5','v down long long 6 4'],
      ['Look this way',54,'point down long long 6 -8','hair pocket long long 7 11']
    ]
  };
  // Group-specific gestures keep the friends sets distinct from partner shots.
  const friends = [
    [
      ['Besties',55,'hip close tap long 6 10','v close wide long -2 5'],
      ['Winning pose',62,'high link soft long 2 -7','wave link kick long -3 6'],
      ['High five',83,'hip arch long turned 0 -7','swing arch skip long 2 3'],
      ['Double take',38,'shoulder down wide long -4 -4','cross fold soft long -6 -5'],
      ['Say hello',54,'v close twist long 0 6','wave close long soft 0 4'],
      ['Shoulder lean',46,'pocket close soft long 9 16','brow reachin wide long 0 3'],
      ['Little hearts',53,'heart heart narrow long 3 6','v down long narrow 3 8'],
      ['Lean away',70,'spread link wide long -7 10','swoop link bend long -7 11'],
      ['Side by side',58,'scarf close soft long 1 -12','waist close long tap 1 6'],
      ['Victory lap',80,'high arch long soft 0 -8','high arch wide long 0 6'],
      ['Weekend',48,'v down twist long 5 9','waist behind long narrow 3 5'],
      ['Team pose',55,'wave close soft long 0 5','swoop close wide long 0 9'],
      ['Jump up',70,'reach link kick long 0 -5','high link kick long 0 4'],
      ['The horizon',52,'point down bend long 4 -6','ear behind long soft 3 8']
    ],
    [
      ['By the steps',57,'v lap open sit 5 11','knee lap sit together 3 3'],
      ['At the park',47,'wave down side inward 6 7','lean behind open sit 2 3'],
      ['Stools',65,'knee link perch sit -3 -6','ear link stool together 1 6'],
      ['On the sand',59,'lean kneeup up folded 3 -5','brow lean angle floor 5 7'],
      ['Café corner',62,'ear knee perch sit -7 9','chin lap side together -3 8'],
      ['Back to back',41,'kneeup wrap angle folded -9 7','hair kneeup up floor -8 4'],
      ['Lean in',49,'v lap ankle together 9 9','cheek lean together sit 9 8'],
      ['Take a break',77,'swoop knee open sit -5 2','lean lap open ankle -9 12'],
      ['Knees tucked',48,'ear fold hug hug 4 6','rest kneeup up hug 5 7'],
      ['Road trip',76,'wave hold sit ankle 0 -4','v hold open together 0 4'],
      ['Legs to the side',45,'knee pocket side inward 5 6','hair behind side inward 1 4'],
      ['Cheer',52,'reach lap together sit 2 11','high lap open sit 2 2'],
      ['Relaxed lean',59,'lean lap stool sit -5 -6','crown knee rest sit 5 7'],
      ['By the shore',73,'wave kneeup stretch up 7 4','point kneeup angle up 3 9']
    ],
    [
      ['Twins',54,'drape close step long 0 6','drape close step long 0 6'],
      ['Street style',49,'collar close front back 0 -6','pocket close back front 0 6'],
      ['A little skip',68,'high link skip front 2 -7','out link step long 1 7'],
      ['On the move',80,'point hold far long -4 -4','wave hold back step 4 11'],
      ['Cheer squad',83,'wave arch turned back 0 -4','wave arch kick long 3 3'],
      ['Run together',78,'runner hold front heel 0 -10','runner hold skip long 2 9'],
      ['Slow stroll',48,'waist down toe back 4 2','hair behind long pass 3 5'],
      ['Catch the sun',66,'hat link front back -2 8','brow link toe pass 0 4'],
      ['Cross the street',76,'swing hold wide pass 0 4','scarf hold back long 1 -5'],
      ['Jump for joy',53,'reach close skip long 0 6','wave close kick narrow 0 5'],
      ['Arm in arm',42,'hip down step toe 3 3','v behind long back 4 -9'],
      ['Off we go',66,'v link soft step -2 6','high link heel front 0 -5'],
      ['Wide strides',74,'spread hold far long -3 8','spread hold far narrow -3 6'],
      ['Sunny day',82,'brow hold front heel 0 4','wave hold skip long 0 -4']
    ],
    [
      ['Cheek to cheek',37,'v down long long 5 9','wave behind long long 9 12'],
      ['Lean closer',48,'cheek down long long 9 15','cheek down long long 9 15'],
      ['Side hug',42,'scarf down long long 5 -5','v behind long long 4 10'],
      ['Peace signs',47,'v behind long long 4 5','v down long long 5 5'],
      ['Two smiles',44,'wave wrap long long 4 6','chin pocket long long 5 -3'],
      ['The lookout',47,'point down long long 5 6','ear behind long long 4 -3'],
      ['Back to back',37,'collar fold long long -6 5','cross fold long long -7 8'],
      ['Two hearts',54,'heart heart long long 2 6','heart heart long long -4 6'],
      ['Chin to chin',48,'chin down long long 8 9','chin down long long 8 10'],
      ['Soft embrace',38,'cheek pocket long long 3 4','collar reachin long long 6 7'],
      ['Dreamers',49,'cheek fold long long 3 6','hair wrap long long 4 -12'],
      ['Golden hour',50,'brow down long long 7 9','brow pocket long long 5 -8'],
      ['Best friends',46,'v pocket long long 6 5','crown down long long 6 4'],
      ['Look this way',54,'swoop down long long 6 -8','brow pocket long long 7 11']
    ]
  ];
  const list=[], byId=new Map();
  for (const [g,group] of ['Her','Him','Couples','Friends'].entries()) {
    const sets=g<2?solo:duo;
    for (const [k,kind] of Object.keys(sets).entries()) {
      (g===3?friends[k]:sets[kind]).forEach(([title,...data],i)=>{
        const id='p'+g+k+('0'+i).slice(-2);
        const name=title;
        list.push({id,name,group,kind});
        byId.set(id,{g,k,i,data});
      });
    }
  }
  const num=n=>Math.round(n*10)/10;
  const rotate=(a,x,y)=>[num(x*Math.cos(a)-y*Math.sin(a)),num(x*Math.sin(a)+y*Math.cos(a))];
  const rad=Math.PI/180;
  // Slightly warm ivory figures, with tinted satin folds where limbs overlap.
  const colours=[
    ['#af9278','#dfcab3','#f8eddb','#e5d1bb','#c9ae94','#a98b72'],
    ['#876951','#c4a78c','#e7d5c0','#d5b99c','#b7987a','#8c6c54'],
    ['#a08a72','#d4bfa5','#f3e5ce','#decaaf','#bfaa8f','#a38a70'],
    ['#887660','#beaa90','#e8d9bf','#d1bda6','#b09a82','#8c7460']
  ];
  function svg(pose){
    const key=typeof pose==='string'?pose:pose.id;
    const item=byId.get(key);
    if(!item)return '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1" viewBox="0 0 1 1"/>';
    const {g,k,i,data}=item;
    const close=k===3, seated=k===1, pair=g>=2;
    let left=1e3,right=-1e3,top=1e3,bottom=-1e3,defs='',rear='',front='';
    function figure(spec,base,mirror,male,style,scale=1) {
      const [a,b,l,r,t,h]=spec.split(' ');
      const lean=Number(t), headAngle=Number(h), hairStyle=(i+style)%4;
      const reg=(x,y,pad=6,body=false)=>{
        if(body)[x,y]=rotate(lean*rad,x,y);
        if(close && y>0) return;
        x=base+x*scale*mirror; y*=scale;
        left=Math.min(left,x-pad);right=Math.max(right,x+pad);
        top=Math.min(top,y-pad);bottom=Math.max(bottom,y+pad);
      };
      const id=key+'g'+style;
      const palette=colours[style];
      const starts=[0,17,38,62,87,100];
      const neutral=style%2 ? '#e6d1b8':'#fff6e7';
      const dark=style%2 ? '#785b44':'#9b7f67';
      function linear(name,values,x=100,y=0){
        const stops=values.map((s,j)=>'<stop offset="'+starts[j]+'%" stop-color="'+s+'"/>').join('');
        defs+='<linearGradient id="'+id+name+'" x1="0%" y1="0%" x2="'+x+'%" y2="'+y+'%">'+stops+'</linearGradient>';
      }
      linear('arm',palette);
      linear('body',palette,90,18);
      linear('hip',palette.slice().reverse(),85,40);
      linear('cloth',[dark,palette[1],neutral,palette[2],palette[3],palette[4]]);
      defs+='<radialGradient id="'+id+'face" cx="34%" cy="26%" r="79%"><stop stop-color="'+neutral+'"/><stop offset=".52" stop-color="'+palette[3]+'"/><stop offset="1" stop-color="'+palette[5]+'"/></radialGradient>';
      const paint=s=>s[0]==='#'?s:'url(#'+id+s+')';
      const grp=(a,s)=>'<g transform="'+a+'">'+s+'</g>';
      const path=(d,col='body',line=.36)=>'<path d="'+d+'" fill="'+paint(col)+'" stroke="'+dark+'" stroke-opacity=".54" stroke-width="'+line+'"/>';
      const line=(d,c=dark,w=.5,op=.5)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" opacity="'+op+'"/>';
      const oval=(x,y,w,h,c='body',alpha=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+paint(c)+'" opacity="'+alpha+'"/>';
      // Tapered long bones. Control points provide the shoulder, knee and calf profiles.
      const limb=(x0,y0,x1,y1,w,v,bump,fill)=>{
        const len=num(Math.hypot(x1-x0,y1-y0)), theta=num(Math.atan2(x0-x1,y1-y0)/rad);
        const mid=num(len*.38), shoulder=num(w*1.28), end=num(len+v*1.25);
        const d='M-'+w+' 0 Q0 -'+shoulder+' '+w+' 0 Q'+num(w+bump)+' '+mid+' '+v+' '+len+' Q0 '+end+' -'+v+' '+len+' Q-'+num(w+bump*.75)+' '+mid+' -'+w+' 0Z';
        return grp('translate('+x0+' '+y0+') rotate('+theta+')',path(d,fill));
      };
      const side=(d,s)=>grp('scale('+d+' 1)',s);
      const shoe=(x,y,u,v)=>{
        const len=Math.max(10,num(Math.hypot(u-x,v-y)));
        let rot=num(Math.atan2(v-y,u-x)/rad)-26;
        return grp('translate('+x+' '+y+') rotate('+rot+')',
          path('M-3 -1 Q0 -3 3 -2 Q4 1 '+num(len*.67)+' 2 Q'+(len+1)+' 3 '+len+' 6.3 Q5 8 -3 6.3 Q-5 4 -3 -1Z','cloth')+
          line('M-3 5 Q4 6 '+len+' 5',dark,.65,.48));
      };
      const leg=(tag,d)=>{
        const [kx,ky,ax,ay,fx,fy]=legs[tag];
        reg(kx*d,ky,10);reg(ax*d,ay,6);reg(fx*d,fy,6);
        const w=male?9:8.7;
        const shift=male?7.2:7;
        const b=shoe(ax,ay,fx,fy)+limb(kx,ky,ax,ay,6.3,male?4.7:3.6,1.1,'arm')+
          limb(shift,1,kx,ky,w,6.5,1.0,'body')+oval(kx,ky,6.1,5.8,'face',.42);
        return side(d,b);
      };
      const hand=(x,y,ux,uy,tag)=>{
        if (tag==='heart') return grp('translate('+x+' '+y+')',path('M0 -2 Q-6 -7 -8 -2 L-8 0 Q-5 -3 -3 0 L-8 5 L-7 6 L-1 2 L1 1Z','arm',.25));
        const ang=num(Math.atan2(x-ux,uy-y)/rad);
        const fingers=tag==='v'?'M-2 5 L-3.6 12 Q-3.3 13.8 -2 12 L.1 7 L2 12 Q3.6 13.6 3.4 11.7 L2 5Z':
          tag==='point'?'M-2 4 L-2 10 Q-1 11.5 -.4 10 L.2 6 L1 6 L2.2 4Z':'';
        return grp('translate('+x+' '+y+') rotate('+ang+')',
          path(fingers?'M-2 0Q-3 1 -2.5 5Q0 8 2.5 5L2.2 0Z':'M-2 0 Q-2.8 2 -2.4 6 L-1.6 9 Q0 10 1.5 8 L2.5 4 2 0 Z','arm',.21)+
          path('M-1.7 0 Q-4 3 -3.8 4.5 Q-3.3 5.6 -2.5 4.5 L-1 3Z','body',.2)+(fingers?path(fingers,'arm',.12):''));
      };
      const sleeve=(tag,d)=>{
        let [ex,ey,wx,wy,hx,hy]=arm[tag];
        ey-=50;wy-=50;hy-=50;
        const sx=male?17:15;
        reg(ex*d,ey,6,true);reg(wx*d,wy,4,true);reg(hx*d,hy,5,true);
        const topWidth=male?6.2:5;
        let parts=limb(sx,-50,ex,ey,topWidth-1,3.6,.95,'arm')+
          limb(ex,ey,wx,wy,3.65,2.25,.85,'arm')+hand(wx,wy,hx,hy,tag);
        // Rounded fabric cap with a turned-up seam.
        if(male || (i+style)%3!==0){
          const ux=num(sx+(ex-sx)*.46),uy=num(-50+(ey+50)*.46);
          parts+=limb(sx,-50,ux,uy,topWidth+1,topWidth+.85,.12,'cloth');
          const an=num(Math.atan2(sx-ex,ey+50)/rad);
          parts+=grp('translate('+ux+' '+uy+') rotate('+an+')',line('M-'+topWidth+' -1 Q0 1 '+topWidth+' -1',dark,.6,.35));
        }
        return side(d,parts);
      };
      const face=()=>{
        const fx=headAngle>2?1:headAngle< -2?-1:0;
        reg(0,-70,16,true);
        const bob=!male && hairStyle===0;
        const knot=!male && hairStyle===1;
        if(knot)reg(-6,-84,7,true);
        let head='';
        if(male) head+=path('M-9 -4 Q-9 -14 -4 -13 Q10 -16 10 -4 L9 2 L-9 2Z','hip');
        if(!male) head+=path(bob?'M-10 -3 Q-8 -15 1 -14 Q11 -13 11 1 L13 15 Q8 18 3 13 L-13 13Z':'M-9 1 Q-12 -14 0 -14 Q11 -14 10 -1 L9 8 L-8 7Z','hip');
        if(knot) head+=oval(-4,-13,5.5,5.3,'face');
        head+=oval(-8,.6,1.65,3,'arm')+oval(8,.6,1.65,3,'arm');
        head+=path('M-8.6 -3 C-8.6 -15.5 8.6 -15.5 8.6 -3 L7.6 3 Q6.4 9 '+(fx*1.8+2.4)+' 11.3 Q'+fx*1.8+' 12.6 '+(fx*1.8-2.4)+' 11.3 Q-7.4 8.4 -7.8 3Z','face',.28);
        if(bob) head+=path('M-8 -7 Q-3 -15 4 -10 Q-6 -7 -9 4Z','hip',.22);
        if(male && hairStyle!==2) head+=path('M-8 -6 Q-8 -16 6 -12 L9 -7 Q4 -10 2 -8 Q-4 -6 -8 -6Z','hip',.15);
        return grp('translate(0 -69) rotate('+headAngle+')',head);
      };
      const topShape=male?'M-5 -56 Q-18 -55 -20 -50 Q-17 -40 -15 -22 L-16 -2 Q0 1 16 -2 L15 -22 Q17 -40 20 -50 Q18 -55 5 -56Z':
        'M-5 -56 Q-16 -55 -17 -51 L-15 -36 Q-13 -28 -11 -20 L-15 -6 Q0 -2 15 -6 L11 -20 Q13 -28 15 -36 L17 -51 Q16 -55 5 -56Z';
      const waist=male?'M-16 -7 Q0 -3 16 -7 L16 2 Q14 11 5 11 L0 9 L-5 11 Q-16 10 -16 2Z':'M-13 -13 Q0 -9 13 -13 Q17 -7 16 4 Q13 11 0 9 Q-13 11 -16 4 Q-17 -7 -13 -13Z';
      let upper=path(topShape,'cloth')+line('M-14 -16 Q-7 -13 6 -16 M0 -27 Q9 -30 13 -35',dark,.45,.36)
        +path('M-4 -63 L-5 -57 L-7 -55 Q0 -47 7 -55 L5 -57 L4 -63Z','body')
        +line('M-7.5 -55.5 Q0 -45 7.5 -55.5',dark,.75,.6)+face();
      const pants=path(waist,'body')+line(male?'M-15 -4 Q0 0 15 -4 M0 -2 L0 6':'M-14 -10 Q0 -6 14 -10 M0 -8 L0 3',dark,.65,.47);
      let before='',after='';
      for (const [tag,d] of [[a,-1],[b,1]]){
        const sl=sleeve(tag,d);
        if(['behind','reachin','lean'].includes(tag)){before+=sl;}
        else after+=sl;
      }
      let legsArt='';
      if(!close){
        const isRear=s=>['back','kick','skip','heel','pass','folded'].includes(s);
        const first=isRear(l)||['cross','twist','ankle','up'].includes(r);
        legsArt=first?leg(l,-1)+leg(r,1):leg(r,1)+leg(l,-1);
      }
      const tilt=s=>grp('rotate('+lean+')',s);
      const place=s=>grp('translate('+base+' 0) scale('+(scale*mirror)+' '+scale+')',s);
      rear+=place(tilt(before));
      front+=place((seated?'':legsArt)+tilt(upper)+pants+(seated?legsArt:'')+tilt(after));
      reg(-19,-50,7,true);reg(19,-50,7,true);reg(0,-5,18,true);
    }
    if(!pair)figure(data[0],0,g===0?1:-1,g===1,g===0?0:2);
    else {
      const [gap,a,b]=data, twoMen=g===3&&i%3===1;
      figure(a,-gap/2,1,twoMen,g===2?0:2,g===2?.965:1);
      figure(b,gap/2,-1,g===2||twoMen,g===2?1:3,1);
    }
    const x=Math.floor(left)-2,y=Math.floor(top)-2;
    const width=Math.ceil(right)-x+2,height=(close?-14:Math.ceil(bottom)+3)-y;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[x,y,width,height].join(' ')+'" width="'+width*5+'" height="'+height*5+'" preserveAspectRatio="xMidYMid meet" overflow="hidden" stroke-linecap="round" stroke-linejoin="round"><defs>'+defs+'</defs>'+rear+front+'</svg>';
  }
  return {list,svg};
})();
