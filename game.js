
(()=>{
const $=id=>document.getElementById(id),palette=[['Ocean','#35b9dc'],['Berry','#bb70e8'],['Sunset','#ff925e'],['Lime','#75c94d'],['Gold','#e8b83e'],['Ruby','#ed5c78'],['Midnight','#5365a8'],['Mint','#4bc7a0']];
let selected=localStorage.getItem('ds_skin')||palette[0][0],pending=selected,coins=Number(localStorage.getItem('ds_coins')||0);
$('menuCoins').textContent=coins;
function renderSkins(){ $('skinGrid').innerHTML=palette.map(([name,color])=>'<button class="skin '+(name===pending?'selected':'')+'" data-skin="'+name+'"><div class="skin-sample"><div class="sample-snake" style="background:'+color+'"></div></div>'+name+'<small>'+ (name===selected?'EQUIPPED':'AVAILABLE') +'</small></button>').join('');$('skinGrid').querySelectorAll('.skin').forEach(b=>b.onclick=()=>{pending=b.dataset.skin;renderSkins()})}
renderSkins();
window.getSnakeLocalSave=()=>({coins,progress:{saveVersion:1},snake_inventory:palette.map(([name])=>name),selected_snake:selected,stats:{}});
window.applySnakeCloudSave=save=>{
 if(!save)return;
 coins=Number(save.coins)||0;
 selected=save.selected_snake||palette[0][0];
 pending=selected;
 localStorage.setItem('ds_coins',String(coins));
 localStorage.setItem('ds_skin',selected);
 $('menuCoins').textContent=coins;
 renderSkins();
};
function scheduleCloudSave(){
 if(window.deluxeSlitherAuth?.getUser?.())window.deluxeSlitherAuth.queueSave(window.getSnakeLocalSave());
}
if(window.deluxeSlitherAuth?.getUser?.())window.deluxeSlitherAuth.loadSave();
$('openInventory').onclick=()=>{$('inventory').style.display='grid';pending=selected;renderSkins()};
$('closeInventory').onclick=()=>$('inventory').style.display='none';
$('equip').onclick=()=>{selected=pending;localStorage.setItem('ds_skin',selected);$('inventory').style.display='none';scheduleCloudSave()};
const preview=$('preview'),pctx=preview.getContext('2d');let pw=0,ph=0,previewSnakes=[];
function sizePreview(){let r=preview.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);pw=r.width;ph=r.height;preview.width=pw*d;preview.height=ph*d;pctx.setTransform(d,0,0,d,0,0);previewSnakes=Array.from({length:7},(_,i)=>({x:pw*(.18+(i%4)*.2),y:ph*(.25+Math.floor(i/4)*.42),a:Math.random()*6.28,c:palette[(i+1)%palette.length][1],phase:Math.random()*6}))}
new ResizeObserver(sizePreview).observe(preview);sizePreview();
function previewLoop(t){pctx.clearRect(0,0,pw,ph);previewSnakes.forEach((s,i)=>{s.a+=.004*(i%2?1:-1);let x=s.x+Math.sin(t*.00045+s.phase)*24,y=s.y+Math.cos(t*.0005+s.phase)*16;pctx.save();pctx.lineCap='round';pctx.lineJoin='round';pctx.strokeStyle=s.c;pctx.lineWidth=15;pctx.shadowColor=s.c;pctx.shadowBlur=12;pctx.beginPath();for(let j=0;j<7;j++){let xx=x-Math.cos(s.a)*j*14+Math.sin(j*.55+s.phase)*8,yy=y-Math.sin(s.a)*j*14+Math.cos(j*.55+s.phase)*8;j?pctx.lineTo(xx,yy):pctx.moveTo(xx,yy)}pctx.stroke();pctx.fillStyle=s.c;pctx.beginPath();pctx.arc(x,y,9,0,7);pctx.fill();pctx.fillStyle='white';pctx.beginPath();pctx.arc(x+3,y-3,2.3,0,7);pctx.fill();pctx.restore()});requestAnimationFrame(previewLoop)}requestAnimationFrame(previewLoop);
// A lightweight local prototype match. The menu preview is animated independently.
const arenaBackdrop=new Image();arenaBackdrop.crossOrigin='anonymous';let arenaBackdropReady=false;arenaBackdrop.onload=()=>{arenaBackdropReady=true};arenaBackdrop.onerror=()=>{arenaBackdropReady=false;console.warn('Arena background failed to load:',arenaBackdrop.src)};arenaBackdrop.src='https://raw.githubusercontent.com/zacharyceiley-jpg/deluxe-slither/main/snakebackdrop.png';
const canvas=$('game'),ctx=canvas.getContext('2d');let W=innerWidth,H=innerHeight,dpr=1,active=false,paused=false,dead=false,revivesLeft=4,last=0,arenaMode=false,targetArenaBots=19,mouse={x:innerWidth*.7,y:innerHeight*.5},orbs=[],snakes=[],cameraX=0,cameraY=0;const cameraZoom=1.28;const world={w:4600,h:3400,lava:145};
const rand=(a,b)=>a+Math.random()*(b-a),norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
let imageSnakeRig=null,imageSnakeSprite=null,imageSnakeReady=false,imageSnakeOriented=null;
try{imageSnakeRig=JSON.parse(localStorage.getItem('ds_image_snake_rig')||'null');if(imageSnakeRig?.imagePath){imageSnakeSprite=new Image();imageSnakeSprite.crossOrigin='anonymous';imageSnakeSprite.onload=()=>{imageSnakeReady=true};imageSnakeSprite.onerror=()=>{imageSnakeReady=false;console.warn('Custom image snake failed to load')};imageSnakeSprite.src=imageSnakeRig.imageUrl||('https://raw.githubusercontent.com/zacharyceiley-jpg/deluxe-slither/main/'+imageSnakeRig.imagePath.split('/').map(encodeURIComponent).join('/'));}}catch(e){console.warn('Image snake rig could not be loaded',e)}
function getOrientedImageSnakeSprite(){
 if(!imageSnakeReady||!imageSnakeSprite)return null;
 if(imageSnakeOriented)return imageSnakeOriented;
 const turn=((Number(imageSnakeRig?.rotationDegrees)||0)%360+360)%360;
 if(!turn){imageSnakeOriented=imageSnakeSprite;return imageSnakeOriented}
 const c=document.createElement('canvas'),sw=imageSnakeSprite.naturalWidth,sh=imageSnakeSprite.naturalHeight;
 c.width=(turn===90||turn===270)?sh:sw;c.height=(turn===90||turn===270)?sw:sh;
 const cg=c.getContext('2d');cg.translate(c.width/2,c.height/2);cg.rotate(turn*Math.PI/180);cg.drawImage(imageSnakeSprite,-sw/2,-sh/2);
 imageSnakeOriented=c;return c;
}
function drawRiggedImageSnake(s){
 const im=getOrientedImageSnakeSprite();if(!im||s.body.length<2)return false;
 const pts=s.body,iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,vertical=ih>=iw,strip=3;
 const total=vertical?ih:iw,thickness=(vertical?iw:ih)*.62;
 // The image's long axis follows the body. Keep its original slice size; growth
 // repeats a body slice rather than stretching the complete nine-circle artwork.
 const sourceSlice=Math.max(1,Math.round((imageSnakeRig.bodySlicePixels||total/9)));
 const sourceHead=vertical?ih-sourceSlice:0;
 const head=pts[0],tail=pts[pts.length-1];
 const pointAtBody=t=>{const f=Math.max(0,Math.min(1,t))*(pts.length-1),i=Math.min(pts.length-2,Math.floor(f)),u=f-i,a=pts[i],b=pts[i+1];return{x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};};
 const bodyLength=Math.max(1,(pts.length-1)*9);
 const repeatCount=Math.max(1,Math.ceil(bodyLength/Math.max(1,sourceSlice*.62)));
 for(let k=0;k<repeatCount;k++){
  const sourceY=vertical?Math.max(0,sourceHead-k*sourceSlice):k*sourceSlice;
  const sourceX=vertical?0:Math.min(total-sourceSlice,k*sourceSlice);
  const p0=pointAtBody(Math.min(1,k/repeatCount)),p1=pointAtBody(Math.min(1,(k+1)/repeatCount));
  const angle=Math.atan2(p1.y-p0.y,p1.x-p0.x),mid={x:(p0.x+p1.x)/2,y:(p0.y+p1.y)/2};
  ctx.save();ctx.translate(mid.x,mid.y);ctx.rotate(angle);
  if(vertical){ctx.scale(imageSnakeRig.flipHorizontal?-1:1,1);ctx.drawImage(im,0,sourceY,iw,sourceSlice,-thickness/2,-Math.hypot(p1.x-p0.x,p1.y-p0.y)/2,thickness,Math.max(1,Math.hypot(p1.x-p0.x,p1.y-p0.y)));}
  else{ctx.scale(1,imageSnakeRig.flipVertical?-1:1);ctx.drawImage(im,sourceX,0,sourceSlice,ih,-Math.hypot(p1.x-p0.x,p1.y-p0.y)/2,-thickness/2,Math.max(1,Math.hypot(p1.x-p0.x,p1.y-p0.y)),thickness);}
  ctx.restore();
 }
 return true;
}
function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
function makeSnake(name,x,y,color,bot=false){let body=[];for(let i=0;i<12;i++)body.push({x:x-i*9,y});return{name,x,y,a:Math.random()*Math.PI*2,color,body,len:12,bot,alive:true,turnSeed:Math.random()*20,targetTimer:0}}
function spawnOrb(){orbs.push({x:rand(world.lava+35,world.w-world.lava-35),y:rand(world.lava+35,world.h-world.lava-35),r:rand(3,6),c:['#42c8e8','#b783ee','#ffc95e','#73d6a2'][Math.floor(rand(0,4))],v:Math.random()<.12?3:1})}
function start(isArena=false){stopMenuMusic();arenaMode=isArena;targetArenaBots=19;revivesLeft=4;dead=false;$('deathScreen').style.display='none';orbs=[];snakes=[makeSnake('You',world.w*.5,world.h*.5,(palette.find(x=>x[0]===selected)||palette[0])[1])];const count=arenaMode?19:1;for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,r=arenaMode?rand(180,700):rand(250,850);snakes.push(makeSnake('Bot '+(i+1),world.w/2+Math.cos(a)*r,world.h/2+Math.sin(a)*r,palette[(i+1)%palette.length][1],true))}for(let i=0;i<160;i++)spawnOrb();active=true;paused=false;$('menu').style.display='none';$('gameview').style.display='block';$('pause').textContent='Ⅱ PAUSE'}
function finish(won){if(!won){showDeathScreen();return}active=false;if(won){coins+=10;localStorage.setItem('ds_coins',coins);scheduleCloudSave()}$('menuCoins').textContent=coins;$('menu').style.display='flex';$('gameview').style.display='none';$('menu').querySelector('h1').innerHTML='YOU <span>WIN!</span>';$('menu').querySelector('.intro').textContent='You outlasted your rival! You earned 10 coins.'}
function showDeathScreen(){if(dead)return;dead=true;active=false;paused=true;$('menu').style.display='none';$('gameview').style.display='block';$('deathScreen').style.setProperty('display','flex','important');$('deathScreen').style.zIndex='99999';$('freeRevive').style.display='block';$('freeRevive').textContent='↻ REVIVE';$('reviveCount').textContent=revivesLeft+' FREE REVIVE'+(revivesLeft===1?'':'S')+' LEFT';$('freeRevive').disabled=revivesLeft<=0;$('freeRevive').style.opacity=revivesLeft<=0?'.45':'1';$('adRevive').style.display=revivesLeft<=0?'block':'none';$('adNote').textContent=revivesLeft<=0?'Rewarded ads are not connected yet.':'Your match is paused while you choose.'}
function revive(){if(!dead||revivesLeft<=0)return;revivesLeft--;const old=snakes[0],color=old?.color||(palette.find(x=>x[0]===selected)||palette[0])[1];const x=rand(world.lava+350,world.w-world.lava-350),y=rand(world.lava+350,world.h-world.lava-350);snakes[0]=makeSnake('You',x,y,color);cameraX=Math.max(0,Math.min(world.w-W/cameraZoom,x-W/(2*cameraZoom)));cameraY=Math.max(0,Math.min(world.h-H/cameraZoom,y-H/(2*cameraZoom)));dead=false;$('deathScreen').style.removeProperty('display');$('deathScreen').style.display='none';active=true;paused=false;$('pause').textContent='Ⅱ PAUSE';}
function steer(s,dt){
 let target=s.a;
 if(!s.bot){
  target=Math.atan2(mouse.y-s.y,mouse.x-s.x);
 }else{
  s.targetTimer-=dt;
  if(s.targetTimer<=0){
   s.targetTimer=rand(.18,.34);
   const nearby=snakes.filter(o=>o!==s&&o.alive).map(o=>({o,d:Math.hypot(o.x-s.x,o.y-s.y)})).filter(v=>v.d<520);
   const bigger=nearby.filter(v=>v.o.len>s.len*1.18).sort((a,b)=>a.d-b.d)[0];
   const prey=nearby.filter(v=>v.o.len<s.len*.9&&v.d<430).sort((a,b)=>a.d-b.d)[0];
   if(bigger){
    s.aiMode='evade';
    const threat=bigger.o;
    s.wanted=Math.atan2(s.y-threat.y,s.x-threat.x)+rand(-.35,.35);
   }else if(prey){
    s.aiMode='hunt';
    const victim=prey.o;
    const side=Math.sin(s.x*.013+s.y*.009)>0?1:-1;
    const lead=70+Math.min(90,Math.hypot(victim.x-s.x,victim.y-s.y)*.18);
    const tx=victim.x+Math.cos(victim.a)*lead-Math.sin(victim.a)*side*45;
    const ty=victim.y+Math.sin(victim.a)*lead+Math.cos(victim.a)*side*45;
    s.wanted=Math.atan2(ty-s.y,tx-s.x);
   }else{
    s.aiMode='forage';
    const food=orbs.map(o=>({o,d:Math.hypot(o.x-s.x,o.y-s.y)})).filter(v=>v.d<650).sort((a,b)=>a.d-b.d).slice(0,8);
    if(food.length){
     const pick=food[Math.floor(Math.random()*Math.min(3,food.length))].o;
     s.wanted=Math.atan2(pick.y-s.y,pick.x-s.x);
    }else{
     if(!s.roamPoint||Math.hypot(s.roamPoint.x-s.x,s.roamPoint.y-s.y)<100)s.roamPoint={x:rand(world.lava+100,world.w-world.lava-100),y:rand(world.lava+100,world.h-world.lava-100)};
     s.wanted=Math.atan2(s.roamPoint.y-s.y,s.roamPoint.x-s.x);
    }
   }
  }
  target=s.wanted??s.a;
  // A small separation force stops bots from endlessly circling one another.
  let ax=0,ay=0;
  for(const other of snakes){
   if(other===s||!other.alive)continue;
   const dx=s.x-other.x,dy=s.y-other.y,d=Math.hypot(dx,dy);
   if(d>0&&d<78){const force=(78-d)/78;ax+=(dx/d)*force;ay+=(dy/d)*force}
  }
  if(Math.hypot(ax,ay)>.08){
   const avoid=Math.atan2(ay,ax),blend=s.aiMode==='evade'?.7:.34;
   const delta=norm(avoid-target);target+=delta*blend;
  }
 }
 const diff=norm(target-s.a);
 const turnRate=s.bot?3.1:2.8;
 s.a+=Math.max(-turnRate*dt,Math.min(turnRate*dt,diff));
 const speed=s.bot?(s.aiMode==='hunt'?139:128):132;
 s.x+=Math.cos(s.a)*speed*dt;s.y+=Math.sin(s.a)*speed*dt;
 const edge=world.lava+8;
 if(s.x<edge||s.x>world.w-edge||s.y<edge||s.y>world.h-edge){s.alive=false;if(s.name==='You'){finish(false);return}return}

 s.body.unshift({x:s.x,y:s.y});
 while(s.body.length>s.len*4.2)s.body.pop();
}
function update(dt){if(!active||paused)return;for(const s of snakes){if(!s.alive)continue;steer(s,dt);for(let i=0;i<orbs.length;i++){let o=orbs[i];if(Math.hypot(s.x-o.x,s.y-o.y)<13+o.r){s.len+=o.v;if(s.name==='You'){coins+=o.v;localStorage.setItem('ds_coins',coins);scheduleCloudSave()}orbs.splice(i,1);spawnOrb();break}}for(const other of snakes){if(other===s||!other.alive)continue;for(let i=8;i<other.body.length;i+=3)if(Math.hypot(s.x-other.body[i].x,s.y-other.body[i].y)<13){s.alive=false;if(s.name==='You'){finish(false);return}break}}}if(!snakes[0]?.alive&&!dead){showDeathScreen();return}if(arenaMode){let aliveBots=snakes.filter(s=>s.bot&&s.alive).length;while(aliveBots<targetArenaBots){const a=Math.random()*Math.PI*2;snakes.push(makeSnake('Bot '+(snakes.length),rand(world.lava+180,world.w-world.lava-180),rand(world.lava+180,world.h-world.lava-180),palette[Math.floor(rand(1,palette.length))][1],true));aliveBots++}}}
function draw(){const player=snakes[0];if(player){cameraX=Math.max(0,Math.min(world.w-W/cameraZoom,player.x-W/(2*cameraZoom)));cameraY=Math.max(0,Math.min(world.h-H/cameraZoom,player.y-H/(2*cameraZoom)))}ctx.save();ctx.setTransform(dpr*cameraZoom,0,0,dpr*cameraZoom,-cameraX*dpr*cameraZoom,-cameraY*dpr*cameraZoom);ctx.clearRect(cameraX,cameraY,W/cameraZoom,H/cameraZoom);ctx.fillStyle='#eaf2fb';ctx.fillRect(0,0,world.w,world.h);if(arenaBackdropReady&&arenaBackdrop.naturalWidth>0){ctx.drawImage(arenaBackdrop,0,0,world.w,world.h)}else{ctx.strokeStyle='#d5e3f3';ctx.lineWidth=1;for(let x=0;x<world.w;x+=38){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,world.h);ctx.stroke()}for(let y=0;y<world.h;y+=38){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(world.w,y);ctx.stroke()}}ctx.fillStyle='#ff7048';ctx.fillRect(0,0,world.w,world.lava);ctx.fillRect(0,world.h-world.lava,world.w,world.lava);ctx.fillRect(0,0,world.lava,world.h);ctx.fillRect(world.w-world.lava,0,world.lava,world.h);ctx.fillStyle='#ffb05a';for(let x=0;x<world.w;x+=90){ctx.fillRect(x,world.lava+12,42,5);ctx.fillRect(x,world.h-world.lava-17,42,5)}for(let y=0;y<world.h;y+=90){ctx.fillRect(world.lava+12,y,5,42);ctx.fillRect(world.w-world.lava-17,y,5,42)}for(const o of orbs){ctx.shadowBlur=15;ctx.shadowColor=o.c;ctx.fillStyle=o.c;ctx.beginPath();ctx.arc(o.x,o.y,o.r,0,7);ctx.fill()}ctx.shadowBlur=0;for(const s of snakes){if(!s.alive)continue;const useImage=s===snakes[0]&&drawRiggedImageSnake(s);if(!useImage){for(let i=s.body.length-1;i>=0;i--){let p=s.body[i],radius=11.5+(Math.sin(i*.42)*.7);ctx.globalAlpha=.98;ctx.fillStyle=s.color;ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.42)';ctx.lineWidth=1.4;ctx.stroke()}ctx.globalAlpha=1;ctx.fillStyle=s.color;ctx.beginPath();ctx.arc(s.x,s.y,13,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s.x+Math.cos(s.a)*5,s.y+Math.sin(s.a)*5,2.5,0,7);ctx.fill()}}$('length').textContent=snakes[0]?.len||10;$('coins').textContent=coins+' coins';$('ranks').innerHTML=snakes.filter(s=>s.alive).slice().sort((a,b)=>b.len-a.len).slice(0,8).map(s=>'<li>'+s.name+' — '+s.len+'</li>').join('');ctx.restore();drawMap()}
const mapCanvas=$('mapCanvas'),mctx=mapCanvas.getContext('2d');function drawMap(){const r=mapCanvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(mapCanvas.width!==Math.round(r.width*d)||mapCanvas.height!==Math.round(r.height*d)){mapCanvas.width=r.width*d;mapCanvas.height=r.height*d}mctx.setTransform(d,0,0,d,0,0);mctx.clearRect(0,0,r.width,r.height);mctx.fillStyle='#edf5ff';mctx.fillRect(0,0,r.width,r.height);mctx.strokeStyle='#d0dfef';mctx.strokeRect(5,5,r.width-10,r.height-10);for(const s of snakes){if(!s.alive)continue;const x=6+(s.x/world.w)*(r.width-12),y=6+(s.y/world.h)*(r.height-12);mctx.fillStyle=s.name==='You'?'#2879f5':s.color;mctx.beginPath();mctx.arc(x,y,s.name==='You'?4.5:3,0,Math.PI*2);mctx.fill()}}
function loop(t){let dt=Math.min((t-last)/1000||0,.04);last=t;update(dt);if($('gameview').style.display==='block')draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
canvas.addEventListener('pointermove',e=>{let r=canvas.getBoundingClientRect();mouse.x=cameraX+(e.clientX-r.left)/cameraZoom;mouse.y=cameraY+(e.clientY-r.top)/cameraZoom});
$('play').onclick=()=>start(false);$('arenaPlay').onclick=()=>start(true);$('restart').onclick=()=>start(arenaMode);$('pause').onclick=()=>{if(!active)return;paused=!paused;$('pause').textContent=paused?'▶ RESUME':'Ⅱ PAUSE'};$('exit').onclick=()=>{active=false;dead=false;$('deathScreen').style.display='none';$('gameview').style.display='none';$('menu').style.display='flex'};$('freeRevive').onclick=revive;$('returnMenu').onclick=()=>{$('deathScreen').style.display='none';dead=false;paused=false;active=false;$('gameview').style.display='none';$('menu').style.display='flex';startMenuMusic()};$('adRevive').onclick=()=>{$('adNote').textContent='Rewarded ads are not configured yet. Connect an ad provider to enable this.'};

// Play the exact MP3 uploaded in the repository root.
const menuTrack=new Audio('./snakelobbymusic%3Amenutrack.mp3');
menuTrack.loop=true;
menuTrack.preload='auto';
menuTrack.volume=.42;
let musicOn=localStorage.getItem('ds_music_off')!=='1';
menuTrack.addEventListener('error',()=>{$('musicToggle').textContent='♫ AUDIO ERROR';});
function startMenuMusic(){
 if(!musicOn||$('menu').style.display==='none')return;
 menuTrack.play().then(()=>{$('musicToggle').textContent='♫ MUSIC ON';}).catch(()=>{
  $('musicToggle').textContent='♫ TAP FOR MUSIC';
 });
}
function stopMenuMusic(){menuTrack.pause();menuTrack.currentTime=0;}
$('musicToggle').textContent=musicOn?'♫ MUSIC ON':'♫ MUSIC OFF';
$('musicToggle').onclick=()=>{
 musicOn=!musicOn;
 localStorage.setItem('ds_music_off',musicOn?'0':'1');
 $('musicToggle').textContent=musicOn?'♫ MUSIC ON':'♫ MUSIC OFF';
 if(musicOn)startMenuMusic();else stopMenuMusic();
};
// Autoplay is attempted on load; blocked playback retries on a user gesture.
startMenuMusic();
document.addEventListener('pointerdown',()=>{if($('menu').style.display!=='none')startMenuMusic();});
document.addEventListener('keydown',()=>{if($('menu').style.display!=='none')startMenuMusic();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&$('menu').style.display!=='none')startMenuMusic();});
$('exit').addEventListener('click',()=>startMenuMusic());
$('returnMenu').addEventListener('click',()=>startMenuMusic());
function line(t){$('log').textContent+='\n'+t;$('log').scrollTop=$('log').scrollHeight}
addEventListener('keydown',e=>{if(e.key==='~'||e.key==='Backquote'){e.preventDefault();$('console').style.display=$('console').style.display==='block'?'none':'block';if($('console').style.display==='block')$('cmd').focus()}if(e.key==='Escape'){$('console').style.display='none';$('inventory').style.display='none'}});
const adminOnly=new Set(['spawnbot','removebots','clearorbs','setcoins','bots','announce']);
const commandHelp='Public: help, status, clear, pause, resume, restart. Admin: arena, spawnbot, removebots, clearorbs, bots <count>, setcoins <amount>, announce <message>. Admin commands only affect this local prototype; they are not server-wide.';
function runCommand(raw){
 const parts=raw.trim().split(/\s+/),cmd=(parts.shift()||'').toLowerCase(),args=parts;
 const isAdmin=!!window.deluxeSlitherAuth?.isAdmin?.();
 if(!cmd)return;
 if(adminOnly.has(cmd)&&!isAdmin){line('ERROR: This command requires a verified Deluxe admin account.');return}
 switch(cmd){
 case 'help':line(commandHelp);break;
 case 'status':line('Mode: '+(active?(arenaMode?'Arena':'1v1'):'Menu')+' | Snakes: '+snakes.filter(s=>s.alive).length+' | Orbs: '+orbs.length+' | Account: '+(window.deluxeSlitherAuth?.getUser?.()?.username||'Guest')+' | Admin: '+(isAdmin?'yes':'no')+' | Saves: local browser only.');break;
 case 'clear':$('log').textContent='Command history cleared.';break;
 case 'pause':if(active){paused=true;$('pause').textContent='▶ RESUME';line('Game paused.')}else line('No active game.');break;
 case 'resume':if(active){paused=false;$('pause').textContent='Ⅱ PAUSE';line('Game resumed.')}else line('No active game.');break;
 case 'restart':if(active){start(arenaMode);line('Match restarted.')}else line('Start a match first.');break;
 case 'arena':start(true);line('Local arena started with 20 snakes.');break;
 case 'spawnbot':{if(!active){line('Start a match first.');break}const n=snakes.filter(s=>s.bot&&s.alive).length;snakes.push(makeSnake('Admin Bot '+(n+1),rand(world.lava+180,world.w-world.lava-180),rand(world.lava+180,world.h-world.lava-180),palette[Math.floor(rand(1,palette.length))][1],true));line('Spawned one bot.');break}
 case 'removebots':{let n=0;snakes.forEach(s=>{if(s.bot&&s.alive){s.alive=false;n++}});if(arenaMode)targetArenaBots=0;line('Removed '+n+' active bots.');break}
 case 'clearorbs':orbs=[];line('Cleared all orbs.');break;
 case 'bots':{const count=Number(args[0]);if(!Number.isInteger(count)||count<0||count>50){line('Usage: bots <0–50>');break}if(!active){line('Start a match first.');break}if(arenaMode)targetArenaBots=count;let bots=snakes.filter(s=>s.bot&&s.alive);while(bots.length>count){bots.pop().alive=false}while(bots.length<count){const b=makeSnake('Bot '+(snakes.length+1),rand(world.lava+180,world.w-world.lava-180),rand(world.lava+180,world.h-world.lava-180),palette[Math.floor(rand(1,palette.length))][1],true);snakes.push(b);bots.push(b)}line('Active bots set to '+count+'.');break}
 case 'setcoins':{const amount=Number(args[0]);if(!Number.isInteger(amount)||amount<0||amount>1000000){line('Usage: setcoins <0–1000000>');break}coins=amount;localStorage.setItem('ds_coins',coins);$('menuCoins').textContent=coins;scheduleCloudSave();$('coins').textContent=coins+' coins';line('Local coin balance set to '+coins+'.');break}
 case 'announce':line('Local notice: '+(args.join(' ')||'(empty)'));break;
 default:line('Unknown command: '+cmd+'. Type help.');
 }
}
$('cmd').addEventListener('input',()=>{const value=$('cmd').value.toLowerCase();const matches=['help','status','clear','pause','resume','restart','arena','spawnbot','removebots','clearorbs','bots','setcoins','announce'].filter(x=>x.startsWith(value.split(/\\s/)[0]));$('cmd').setAttribute('title',matches.join(' · '))});
$('cmd').addEventListener('keydown',e=>{if(e.key!=='Enter')return;const v=$('cmd').value.trim();$('cmd').value='';if(v){line('slither> '+v);runCommand(v)}});

})();
