'use strict';
const canvas=document.querySelector('#guitar'),c=canvas.getContext('2d',{alpha:true}),tracks=[...document.querySelectorAll('audio')],hall=new Image;
let drawHall;const soft=document.createElement('canvas');
hall.onload=()=>{
 try{drawHall=theatre(hall)}catch(e){console.warn(e)};soft.width=960;soft.height=540;
 const b=soft.getContext('2d');b.filter='blur(6px)';b.drawImage(hall,-5,-3,970,546)
};
hall.src='hall.webp';
const audio=tracks[0],$=s=>document.querySelector(s);
let state='ready',free=0,prev=0,T=0,selected=-1,bank,ctx,loading,range=0,energy=0;
const chordNames=['G♯m','D♯m','E','F♯'],shapes=[[4,6,6,4,4,4],[-1,6,8,8,7,6],[-1,7,9,9,9,7],[-1,9,11,11,11,9]],lower=[[-1,-1,6,4,4,4],[-1,-1,1,3,4,2],[0,2,2,1,0,0],[2,4,4,3,2,2]];
const {sin,cos,exp,PI,max,min,abs,sqrt}=Math,clamp=x=>min(1,max(0,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x)),lerp=(a,b,t)=>a+(b-a)*t;
let W,H,R,unit,phone,limit=3,slow=0;
function size(){
 W=innerWidth;H=innerHeight;phone=W/H<.94;R=min(limit,max(devicePixelRatio,1.25),sqrt(3950000/(W*H)));
 canvas.width=W*R;canvas.height=H*R;c.setTransform(R,0,0,R,0,0);unit=min(W,H);
 c.lineJoin='round';c.lineCap='round'
}
size();addEventListener('resize',size);
const playBtn=$('#play');
function init(){
 if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();
 ctx.resume();
 if(!loading)loading=fetch(samples).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>bank=b).catch(()=>{loading=null})
}
function icon(){
 playBtn.setAttribute('aria-label',audio.paused?'Play intro':'Pause');
 $('#play path').setAttribute('d',audio.paused?'M4 1L19 10L4 19Z':'M4 2h4v16H4ZM12 2h4v16h-4Z')
}
function toggle(){
 init();touches.clear();if(state==='free'||audio.ended){audio.currentTime=0;active=[];idx=0;clock=-1;document.body.classList.remove('free')}
 state='intro';if(audio.paused)audio.play().catch(icon);else audio.pause()
}
function enter(){
 init();touches.clear();audio.pause();active=[];document.body.classList.add('free');state='free';select(-1)
}
function count(){return W<600?6:12}
function spacing(){return min(63,H*.078,max(31,W*.044))}
function lens(){let l=F(range+count()),r=F(range);return [l,r,W*.88/(r-l)]}
function select(i){
 selected=i;range=count()===6&&i>=0?[2,4,5,6][i]:0;
 Array.from($('#chords').children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j-1));
 $('#tip').textContent=i<0?'Tap a fret or swipe across the strings':'Swipe to strum  ·  Tap a string to pick';
 updateRange()
}
function updateRange(){
 $('#range').textContent=(range+1)+' – '+(range+count())+(count()===6&&selected<0?'   ⇄':'');
 $('#range').disabled=selected>=0||count()===12
}
$('#range').onclick=()=>{range=6-range;updateRange()};
addEventListener('resize',()=>select(selected));
['Open',...chordNames].forEach((name,i)=>{
 let b=document.createElement('button');b.textContent=name;b.onclick=()=>{init();select(i-1);strum()};$('#chords').append(b)
});
audio.onended=enter;audio.onplay=audio.onpause=icon;
$('#back').onclick=playBtn.onclick=toggle;$('#enter').onclick=enter;
document.onvisibilitychange=()=>{if(document.hidden)audio.pause()};
let voices=[],touches=new Map;
function pick(s,n,delay=0){
 if(selected>=0)n=shapes[selected][s];if(n<0)return;
 let pitch=[0,5,10,15,19,24][s]+n,at=ctx.currentTime+delay;
 let gain=ctx.createGain(),src;
 if(voices[s])voices[s].gain.setTargetAtTime(0,at,.024);
 voices[s]=gain;gain.connect(ctx.destination);
 if(bank){
  src=ctx.createBufferSource();src.buffer=bank;src.connect(gain);gain.gain.value=.41;src.start(at,pitch*2,1.997)
 }else{
  let size=Math.round(ctx.sampleRate/(82.407*2**(pitch/12))),b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),v=b.getChannelData(0);
  for(let i=0;i<v.length;i++)v[i]=i<size?Math.random()-.5:.497*(v[i-size]+(v[i-size+1]||0));
  src=ctx.createBufferSource();src.buffer=b;src.connect(gain);gain.gain.value=.34;src.start(at)
 }
 gain.gain.setTargetAtTime(0,at+1.55,.10);
 active[s]=[T+delay,s,n,96,T+delay+1.9];energy=1
}
function strum(){for(let i=0;i<6;i++)pick(i,0,i*.027)}
function target(e){
 let [left,right,k]=lens(),x=left+(e.clientX-W*.06)/k;
 let f=x>=900?0:min(range+count(),max(1,Math.ceil(-12*Math.log2(max(.001,x/900)))));
 return [Math.round(2.5-(e.clientY-H*.5)/spacing()),f]
}
canvas.onpointerdown=e=>{
 if(state!=='free'||free<.95)return;
 init();canvas.setPointerCapture(e.pointerId);let [s,f]=target(e);touches.set(e.pointerId,s);
 if(s>=0&&s<6)pick(s,f)
};
canvas.onpointermove=e=>{
 if(!touches.has(e.pointerId))return;
 let [end,n]=target(e),s=touches.get(e.pointerId);
 while(s!==end){s+=Math.sign(end-s);if(s>=0&&s<6)pick(s,n)}
 touches.set(e.pointerId,s)
};
canvas.onpointercancel=canvas.onpointerup=e=>touches.delete(e.pointerId);
canvas.onclick=()=>{if(state!=='free')toggle()};
onkeydown=e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 let k=e.key.toLowerCase();
 if(k===' '){e.preventDefault();if(state==='free'){init();strum()}else toggle()}
 if(k==='r' || (k==='escape'&&state==='free')){audio.pause();audio.currentTime=0;toggle()}
 if(k==='f'&&state!=='free')enter();
 if(state!=='free')return;
 if(/^[0-4]$/.test(k)){init();select(+k-1);strum()}
 let s='asdjkl'.indexOf(k);if(s>=0){init();pick(s,0)}
};
const beat=60/102,F=n=>900*2**(-n/12),Y=(s,x)=>(2.5-s)*(17-6*x/900);
let focus,ca,sa,el,ce,zoom,midx,midy,dist;
function project(x,y,z=0){
 let u=(x-focus)*ca+y*sa,v=y*ca-(x-focus)*sa,q=zoom*dist/(dist-v*ce-z*el);
 let X=midx+q*u,Y=midy+q*(v*el-z*ce);
 if(!free)return [X,Y,q];
 const [left,right,k]=lens();
 return [lerp(X,W*.06+(x-left)*k,free),lerp(Y,H*.5+y*spacing()/(17-6*x/900)+(26-z)*.14,free),lerp(q,min(k,spacing()/16),free)]
}
const ink='#240f1a';
function pen(fill,stroke=ink,width=1.8){
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function ellipse(x,y,w,h,col,angle=0,stroke=null,width=1){c.beginPath();c.ellipse(x,y,w,h,angle,0,2*PI);pen(col,stroke,width)}
function glow(x,y,r,color,p=1,ratio=1){
 c.save();c.translate(x,y);c.scale(1,ratio);c.globalAlpha*=p;
 let g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
}
function grad(x,y,u,v,...cols){let g=c.createLinearGradient(x,y,u,v);cols.forEach((a,i)=>g.addColorStop(i/(cols.length-1),a));return g}
function line(a,b,col,width){c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);pen(null,col,width)}
function poly(points,col,stroke=ink,width=1){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();pen(col,stroke,width)
}
// Paths are built in local coordinates on the instrument and projected at the current focal distance.
function curve(data,z,fill,stroke=ink,w=1.8,side=1,f=1,ox=0,oy=0,theta=0){
 let co=cos(theta)*f,si=sin(theta)*f;
 function pt(i){let x=data[i],y=data[i+1];return project(ox+x*co-y*si,side*(oy+x*si+y*co),z)}
 let v=pt(0);c.beginPath();c.moveTo(v[0],v[1]);
 for(let j=2;j<data.length;j+=6){let a=pt(j),b=pt(j+2),d=pt(j+4);c.bezierCurveTo(a[0],a[1],b[0],b[1],d[0],d[1])}
 pen(fill,stroke,max(.45,w*v[2]*f))
}
function plank(x,u,y,v,z,fill,edge=ink,w=1){poly([project(x,-y,z),project(u,-v,z),project(u,v,z),project(x,y,z)],fill,edge,w*zoom)}
function stud(x,y,z,r){
 let [a,b,k]=project(x,y,z),s=k*r;
 ellipse(a,b+s*.22,s,s*el,'#140b14');ellipse(a,b,s,s*el,grad(a-s,b-s,a+s,b+s,'#ffe39c','#be7136','#501f21'),0,ink,k*1.3);ellipse(a-s*.29,b-s*.28,s*.29,s*.15,'#ffefbb',-.45)
}
const body=[-114,-3,-113,38,-199,134,-115,206,-64,253,19,214,63,238,124,271,256,404,392,330,418,313,370,215,301,139,250,79,189,49,187,-3];
const lobe=[0,0,38,-18,129,-56,200,-26,252,-5,225,29,176,33,111,38,43,14,0,0];
const shine=[12,0,69,-11,157,-32,184,-18,157,-16,69,-4,12,0];
// Sample cubic wing contours once, then extrude the rim in world space.
const edge=[[body[0],body[1]]];
for(let j=2;j<body.length;j+=6)for(let i=1;i<=20;i++){
 let t=i/20,u=1-t;edge.push([0,1].map(k=>body[j+k-2]*u**3+3*body[j+k]*u*u*t+3*body[j+k+2]*u*t*t+body[j+k+4]*t**3))
}
function instrument(T,pulse){
 let p=project(160,0),g=grad(p[0]-zoom*140,p[1]-zoom*210,p[0]+zoom*110,p[1]+zoom*160,'#ffb497','#d87878','#ba565d','#f39888');
 if(free<1){for(let s of [-1,1]){
  curve(body,-48,'#19051290',null,1,s,1,7,15);
  for(let i=1;i<edge.length;i++){
   let [a,b]=edge[i-1],[u,v]=edge[i],k=sin(i*.29+s+T*.6);
   poly([project(a,s*b,-38),project(u,s*v,-38),project(u,s*v,0),project(a,s*b,0)],'rgb('+[55+k*14,25+k*6,25+k*5]+')','#27121a',.55)
  }
  curve(body,0,'#35212a','#180b10',5,s);
  curve(body,1,'#27121c','#100b10',2.4,s,.94,5,0);
  curve([70,239,151,297,269,386,383,329],2,null,'#ffcc8c',2,s);
  curve([-127,196,-66,266,22,206,65,239],1,null,'#f7a674',1.5,s);
  c.save();curve(body,1,null,null,1,s,.96,3,0);c.clip();
  for(let i=0;i<10;i++){
   let a=[.71,.92,1.14,1.36,1.59,1.83,2.07,2.34,2.60,2.89][i],len=[348,336,316,271,222,202,212,223,210,195][i],
   w=len/229,X=102+(i<5?21:-36),yy=6;
   curve(lobe,2,'#30141c','#220e1a',1.4,s,w,X,yy,a);
   curve(lobe,3,i%3===0?'#b95360':g,'#371624',1.45,s,w*.925,X,yy,a);
   curve(shine,4,'#ffd0b24d',null,1,s,w,X,yy,a);
   curve([3,0,79,1,161,13,189,1],4,null,'#90455588',.78,s,w,X,yy,a)
  }
  c.restore();
  for(let i=9;i<94;i+=4){
   let [a,b]=edge[i];stud(100+(a-100)*.964,s*b*.963,4,i%12===1?4.9:3)
  }
  curve(body,4,null,'#f4b670',1.6,s,.986,1);
  curve([-89,0,-17,60,175,42,210,0],7,'#30161b','#be8047',2,s)
 }
 plank(84,131,54,54,10,'#1c1015','#ab7744',3);
 for(let i=0;i<6;i++)stud(109,Y(i,109),12,4);
 }
 let [x,y]=project(360,0);
 if(free<1)for(let s of [-1,1]){
  curve(body,6,'#3b1e26',ink,6,s,.247,963,0);
  curve(body,8,'#df8982',ink,4,s,.222,965,0);
  for(let i=0;i<5;i++)curve(lobe,9,'#f0ac9d','#531d2c',3,s,[.34,.31,.25,.245,.21][i],987,2,.83+i*.41);
  for(let i=0;i<3;i++){let X=930+i*43;line(project(X,s*20,3),project(X,s*69,3),'#a9693f',5*zoom);stud(X,s*69,5,9)}
 }
 for(let z=-17;z<18;z+=3)plank(210,903,57,37,z,'#321721','#190c14',2.2);
 plank(210,903,57,37,19,grad(x-zoom*120,y-zoom*130,x+zoom*120,y+zoom*130,'#673532','#321b23','#552928','#331821'),ink,2);
 for(let i=0;i<37;i++){
  let start=215+i*119%514,u=sin(i*71.4)*.97;line(project(start,(63-start*.028)*u,20),project(start+145,(59-start*.028)*u,20),i%2?'#c978562d':'#19081457',zoom*(.45+i%3*.27))
 }
 for(let n=0;n<=24;n++){
  let x=F(n),w=62-x*.028;
  if([3,5,7,9,12,15,17,19,21,24].includes(n)){
   for(let y of n%12?[0]:[-w*.49,w*.49]){
    let a=(x+F(n-1))/2;poly([project(a-6,y,20),project(a,y-4,20),project(a+6,y,20),project(a,y+4,20)],'#dab895','#723e38',.6*zoom)
   }
  }
  plank(x-2,x+2,w,w,21,'#b8743e','#190d14',1.2);line(project(x+1,-w,22),project(x+1,w,22),'#ffdb93',1.25*zoom)
 }
 plank(-29,29,65,65,5,'#281019',ink,4);plank(-29,29,65,65,16,'#502624',ink,2);plank(-2,3,50,50,19,'#f6c88f');
 for(let s=0;s<6;s++){
  let sign=s<3?1:-1,h=934+min(s,5-s)*44;
  if(free<1)line(project(900,Y(s,900),26),project(h,sign*23,12),'#efbb84',1.3*zoom);
  if(free<1)stud(h,sign*23,12,5);stud(-15,Y(s,0),18,6.3)
 }
}
let active=[],idx=0,clock=-1;
function sync(t){
 if(t<clock||t-clock>1){idx=0;active=[]}
 while(idx<score.length&&score[idx][0]<=t){let a=score[idx++];active[a[1]]=a}
 clock=t
}
function strings(t,T){
 let sparks=[];
 for(let s=0;s<6;s++){
  let nt=active[s],f=nt?nt[2]:0,X=F(f),age=nt?t-nt[0]:100,amp=nt&&age>=0?clamp((nt[4]-t)*18)*exp(-age*3)*nt[3]/85:0;
  let p=project(0,Y(s,0),26),q=project(900,Y(s,900),26);
  let l=grad(...p.slice(0,2),...q.slice(0,2),'#c27e54','#ffecba','#e29861','#fff1c9','#c17d55');
  c.beginPath();
  for(let i=0;i<=40;i++){
   let x=i*X/40,v=amp*sin(PI*i/40)*(1.55*sin(113*age+s)+.62*sin(193*age)*cos(i*.16)),[a,b]=project(x,Y(s,x)+v,26+v*.36);
   if(i)c.lineTo(a,b);else c.moveTo(a,b)
  }
  c.lineTo(q[0],q[1]);c.lineWidth=zoom*(3.8-.36*s);c.strokeStyle='#1e0e16';c.stroke();c.lineWidth=zoom*(2.4-.275*s);c.strokeStyle=l;c.stroke();
  let xr=200+180*sin(T*.96)+s*16,[a,b,k]=project(xr,Y(s,xr),26);
  glow(a,b,11*k,'#ffcd89',.48,.29);
  if(amp>.01){
   let hit=X+(f?(F(f-1)-X)*lerp(.19,.5,free):0);
   let u=project(hit,Y(s,hit),26);sparks.push([...u,amp,age]);
   line(p,u,'rgba(255,176,103,'+(.74*amp)+')',zoom*2.4);
   for(let j=0;j<4;j++){let r=hit*(1-age*2.6+.018*j);if(r<0||r>hit)continue;let [xx,yy,m]=project(r,Y(s,r),26);glow(xx,yy,13*m,'#ff8c51',.33*amp)}
  }
 }
 c.save();c.globalCompositeOperation='lighter';
 for(let [x,y,q,a,d] of sparks){
  let b=min(q,4)*(.71+a*.42);glow(x,y,49*b,'#ff5931',a*.42);glow(x,y,19*b,'#ff743f',a*.97);
  glow(x,y,6*b,'#fff3ab',min(1,a*2.7));glow(x,y,30*b,'#ffc067',a,.048);
  ellipse(x,y,3*b,2.7*b,'rgba(255,234,166,'+clamp(a*2)+')');
  for(let j=0;j<4;j++)ellipse(x+sin(j*4+x)*d*96,y-d*(29+13*j),a*b,a*b,'#ffd29b');
 }
 c.restore()
}
const petal=new Path2D('M0 5 Q-13 10 -24 -7 Q-34 -20 -20 -26 Q-14 -32 -2 -29 Q12 -35 20 -26 Q31 -26 27 -12 Q18 1 0 5Z');
const rim=new Path2D('M-25 -19 Q-18 -32 -5 -27 Q16 -32 22 -24 Q10 -26 6 -23 Q-7 -27 -25 -19');
function rose(x,y,r,open,ang){
 c.save();c.translate(x,y);c.rotate(ang);c.scale(r/60,r/65);
 for(let i=0;i<6;i++){
  c.rotate(2.39);c.fillStyle=i%2?'#49432a':'#686035';let leaf=new Path2D('M5 2 Q16 -20 45 -14L42 -10Q60 -16 84 -4Q60 15 45 11L46 14Q19 17 5 2');c.fill(leaf);c.strokeStyle=ink;c.lineWidth=1;c.stroke(leaf);line([9,1],[76,-5],'#2e2320',1.3)
 }
 ellipse(0,0,34,28,'#722636');
 for(let i=0;i<28;i++){
  c.rotate(2.394);c.save();let u=1-i/30,sz=(.19+u*1.19)*(.6+.43*open);
  c.translate(0,-u*(7+21*open));c.scale(sz,sz*(.65+.32*open));c.rotate(.31+.19*sin(i));
  c.fillStyle=i<9?['#c86e69','#df8275','#b96060'][i%3]:i<17?['#b85458','#ca685e','#dd8177'][i%3]:['#86333f','#a7424a','#c3655c'][i%3];
  c.fill(petal);c.lineWidth=1.22;c.strokeStyle='#591e2b';c.stroke(petal);c.fillStyle='#ffb394af';c.fill(rim);c.restore()
 }
 c.restore()
}
function surroundings(T,t,pulse){
 c.clearRect(0,0,W,H);
 let z=zoom/(phone?W/800:min(W/1390,H/790)),fac=1.11+z*.054+free*.74;
 let w=max(W,H*1.777)*fac,h=w*.5628,x=(W-w)/2+unit*.034*sin(T*.26),y=-h*.054-H*.24*min(1,(z-1)*.48)+unit*.022*sin(T*.49);
 if(hall.naturalWidth){
  y=max(y-H*.695*free,H-h-1);
  const mix=soft.width===960?smooth((z-1.1)/1.6):0;
  if(!drawHall||!drawHall(w,h,x,y,T,mix,pulse)){if(mix<1)c.drawImage(hall,x,y,w,h);
  if(mix){c.globalAlpha=mix;c.drawImage(soft,x,y,w,h);c.globalAlpha=1}}
 }
 c.fillStyle='rgba(28,5,18,'+(.18+.08*sin(T*.46))+')';c.fillRect(0,0,W,H);
 c.save();c.globalCompositeOperation='lighter';
 for(let [a,b] of [[.264,.048],[.404,.094],[.56,.146],[.664,.188],[.805,.213],[.91,.26]]){
  let m=.29+.12*sin(T*4+a*65)+.05*cos(T*12+b*128)+pulse*.12;
  glow(x+a*w,y+b*h,w*.087,'#ff9b2f',m)
 }
 glow(W*(.46+.29*sin(T*.52)),H*.39,W*.55,'#ff7e3e',.096+pulse*.05);
 c.restore()
}
function air(T,t,pulse){
 let q=.5+.44*sin(T*.38);
 c.save();c.globalCompositeOperation='screen';
 let u=W*(.12+.66*q);
 let g=grad(u-unit*.35,0,u+unit*.35,unit*.3,'#ffb34e00','#ffc68017','#ffbe7806','#ffa55b00');c.fillStyle=g;c.fillRect(0,0,W,H);
 for(let i=0;i<100;i++){
  let x=((.34+sin(i*61.4)*2+T*(.009+.003*sin(i))+4)%1)*W,y=((3+sin(i*35.4)-T*.013+4)%1)*H,r=.55+1.1*sin(i*.58)**4;
  c.globalAlpha=(.45+.37*cos(i+T*.97))*min(1,r*.75);ellipse(x,y,r,r,'#ffde93')
 }
 c.restore();
 let v=c.createRadialGradient(W*.5,H*.48,unit*.33,W*.5,H*.5,Math.hypot(W,H)*.51);v.addColorStop(0,'#13041300');v.addColorStop(1,'#11031785');c.fillStyle=v;c.fillRect(0,0,W,H);
 for(let i=0;i<10;i++){
  let d=(T*(.082+i*.003)+i*.347)%1,x=(.08+.92*((i*.382)%1)+.108*sin(i+7*d)-.09*d)*W,y=H*(d*1.38-.2),r=unit*(.00037+.00052*sin(i*6.8)**4);
  c.save();c.translate(x,y);c.rotate(i+7*d+sin(d*7));c.scale(r,r*cos(d*12+i));c.fillStyle=i%2?'#d6706a':'#b35354';c.fill(petal);c.fillStyle='#ffb29591';c.fill(rim);c.restore()
 }
}
const poses=[
 [360,1,31,39,.55],[443,1.31,24,36,.57],[677,2.85,22,48,.58],[721,3.52,16,64,.54],
 [646,2.98,29,39,.58],[462,2.14,39,28,.59],[210,1.58,33,45,.61],[338,1.16,23,53,.57],
 [664,3.31,21,46,.59],[718,4.03,12,58,.54],[670,3,25,41,.59],[546,2.12,39,45,.6],[360,1,31,39,.55],[360,1,31,39,.55]
];
function camera(t,pulse){
 let a=min(12,t*12/27.92),i=Math.floor(a),u=a-i;
 let [f,z,yaw,e,cy]=poses[i].map((b,j)=>{
  let a=poses[max(0,i-1)][j],c=poses[i+1][j],d=poses[min(13,i+2)][j];
  return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
 });
 let follow=0,total=0;
 for(let k=max(0,idx-12);k<min(score.length,idx+13);k++){
  let [at,s,n]=score[k],weight=exp(-((at-t)**2)*5);
  if(n){follow+=F(n)*weight;total+=weight}
 }
 if(total>.05)f=lerp(f,follow/total,smooth((z-1.49)/2.2)*.68);
 focus=f+12*sin(T*.69);let angle=(yaw+2.4*sin(T*.37))*.0174533;
 if(phone)angle=lerp(1.32,angle+.50,smooth((z-1)/2));
 ca=cos(angle);sa=sin(angle);e=(e+3*cos(T*.59))*.0174533;if(phone)e=max(e,.97);
 el=sin(e);ce=cos(e);
 zoom=(phone?min(W/877,H/1490):min(W/1470,H/902))*z*(1+.017*sin(T*.92)+.023*pulse);
 midx=W*(phone?.501:.48)+unit*.013*cos(T*.67);midy=H*(phone?.53:cy)+unit*.014*sin(T*.81);dist=2050+220*cos(T*.34)
}
function candles(close){
 c.save();c.globalAlpha=(1-close)*(1-free);
 for(let i=0;i<2;i++){
 let x=W*(phone?.075:.145)+unit*(i*.049+.016*sin(T*.46)),y=H*(.265+i*.063),w=unit*.011;
 c.fillStyle=grad(x-w,y,x+w,y,'#663527','#edb46f','#fbe5a9','#95522f');c.fillRect(x-w,y,w*2,H*.385-y);
 ellipse(x,y,w,w*.28,'#ffe0a2');line([x,y],[x,y-w],'#351621',1.6);
 glow(x,y-w*2,w*10,'#ff8a18',.42+.07*cos(7*T+i));
 let flick=sin(T*6+i)*.42+.28*sin(T*11);
 c.beginPath();c.moveTo(x,y-w*.36);c.bezierCurveTo(x-w*2,y-w*1.5,x+w*flick,y-w*2,x+w*flick,y-w*(4+flick));c.quadraticCurveTo(x+2*w,y-w,x,y-w*.36);pen('#ffc052',null);ellipse(x,y-w*1.52,.47*w,.99*w,'#fff5c2')
 }
 c.restore()
}
function label(v,x,y,size,color='#ffebc7',font='Georgia',align='center'){
 c.font=size+'px '+font;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(v,x,y)
}
function hud(t){
 let gap=min(22,max(11,H*.022)),w=min(620,W*.88),x=phone?W*.06:W*.046,y=H*.064;
 c.save();c.globalAlpha=(1-free)*smooth(t/.65)*smooth((27.9-t)/.55);
 c.fillStyle=grad(0,0,0,y+gap*8,'#120810ed','#130813c0','#17081200');c.fillRect(0,0,W,y+gap*8);
 let cursor=x+w*.21,rate=w/(phone?1.6:2.66);
 c.shadowColor='#170917';c.shadowBlur=3;
 for(let i=0;i<6;i++){
  let yy=y+i*gap;
  label('eBGDAE'[i],x+4,yy,gap*.81);
  line([x+19,yy],[x+w,yy],'#fdd6a469',.85)
 }
 line([cursor,y-7],[cursor,y+gap*5+7],'#ffcf79',1.4);
 ellipse(cursor,y-8,2.6,2.6,'#ffcf79');
 for(let j=max(0,idx-8);j<score.length;j++){
  let [at,s,n]=score[j],xx=cursor+(at-t)*rate,yy=y+(5-s)*gap;
  if(xx>x+w-6)break;if(xx<x+26)continue;
  let lit=abs(at-t)<.093;
  ellipse(xx,yy,gap*.55,gap*.51,lit?'#ffd999':'#27141b');
  label(n,xx,yy,gap*.9,lit?'#32151a':'#ffebc7')
 }
 let yy=y+gap*6.2;
 line([x,yy],[x+w,yy],'#ffde9c55',1.3);line([x,yy],[x+w*t/27.92,yy],'#ffdfa0',2);
 let b=max(0,Math.floor((t-.028)/(beat*2))),n=b%4,shape=(b>=16?lower:shapes)[n],first=min(...shape.filter(f=>f>0)),d=min(13,max(8,unit*.016));
 x+=d*1.8;y=H-max(H*.055,24)-4*d;
 c.fillStyle=grad(0,H-d*11,0,H,'#19080d00','#12050be6');c.fillRect(0,H-d*11,W,d*11);
 for(let i=0;i<6;i++){
  let v=x+i*d;
  line([v,y],[v,y+4*d],'#f0d7b6bc',.8);
  if(shape[i]<=0)label(shape[i]<0?'×':'○',v,y-d*.83,d);
 }
 for(let i=0;i<=4;i++)line([x,y+i*d],[x+5*d,y+i*d],'#f0d7b6bc',i===0?1.6:.75);
 if(first>1)label(first,x-d,y+d*.52,d);
 shape.forEach((f,i)=>{if(f>0)ellipse(x+i*d,y+(f-first+.5)*d,d*.35,d*.35,'#ffcf85')});
 label(chordNames[n],x+6.8*d,y+1.35*d,d*2.55,'#ffebc7','Georgia','left');
 label('Standard tuning',x+6.8*d,y+3.46*d,max(10,d*.94),'#eacdb1','system-ui','left');
 c.restore()
}
function markers(){
 const [l,r,k]=lens(),d=spacing();
 for(let i=range+1;i<=range+count();i++){
  let x=.06*W+((F(i)+F(i-1))/2-l)*k;
  label(i,x,H*.5-4.04*d,14);
  if(selected>=0)shapes[selected].forEach((n,s)=>{if(n===i){
   let y=H*.5+(2.5-s)*d;
   ellipse(x,y,d*.212,d*.212,'#e6b579','#511915',1);ellipse(x-1,y-1,d*.13,d*.13,'#ffe9b5')
  }})
 }
 for(let s=0;s<6;s++)label(selected>=0&&shapes[selected][s]<0?'×':'EADGBe'[s],W*.968,H*.5+(2.5-s)*d,14)
}
let blend=0;
function frame(ms){
 let dt=prev?(ms-prev)*.001:0;prev=ms;
 if(dt>.034&&dt<.5)slow++;else slow=max(0,slow-1);
 if(slow>24&&limit>1.05){limit=max(1,limit*.83);size();slow=0}
 blend=clamp(blend+(state==='free'?1:-1)*dt*1.18);free=smooth(blend);
 let t=audio.currentTime;
 if(!audio.paused||state!=='intro'||free>0)T+=min(.3,dt);
 if(state!=='free')sync(t);
 let phase=((t-.028+beat*2)%(2*beat))/(2*beat),pulse=state==='intro'?sin(PI*phase)*exp(-phase*6)*5:energy;
 energy*=exp(-dt*6);
 camera(t,pulse);surroundings(T,t,pulse);
 let near=smooth((zoom/(phone?W/824:min(W/1470,H/853))-1)/1.2);
 candles(near);
 if(free<1){
 c.save();c.globalAlpha=.42*(1-free);
 for(let s of [-1,1])curve(body,-67,'#110411',null,1,s,1.07,3,3);
 plank(160,1040,73,47,-60,'#15071a',null);c.restore()
 }
 instrument(T,pulse);strings(state==='free'?T:t,T);
 let blossom=.24+.66*smooth(t/19)+.1*sin(T*.62);
 for(let i=0;i<4;i++){
  let x=W*(phone?.86:.88)+[0,.086,.072,-.145][i]*unit+near*unit*.36+unit*.022*sin(T*.55+i*.2),y=H*lerp(phone?.785:.766,.11,free)+[0,-.135,.114,.072][i]*unit;
  if(x<W+.2*unit&&!(free>.25&&free<.75)){
   c.save();c.globalAlpha=1-smooth(min(free,1-free)*4);
   rose(x,y,unit*[.126,.075,.098,.06][i],clamp(blossom+.24*cos(i*2+T*.51)),i+.12*sin(T*.39));c.restore()
  }
 }
 air(T,t,pulse);
 if(state==='free'&&free===1)markers();else if(state==='intro')hud(t);
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
