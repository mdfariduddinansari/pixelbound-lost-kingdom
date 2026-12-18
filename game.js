(() => {
  "use strict";
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const W = 960, H = 540, TILE = 48;
  const $ = id => document.getElementById(id);
  const ui = {overlay:$("overlay"), panelKicker:$("panelKicker"), panelTitle:$("panelTitle"), panelText:$("panelText"), mainBtn:$("mainBtn"), lives:$("lives"), coins:$("coins"), stars:$("stars"), score:$("score"), best:$("bestScore"), level:$("levelLabel"), progress:$("progressFill"), percent:$("worldProgress"), toast:$("toast"), sound:$("soundBtn")};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  let state="menu", last=0, camera=0, score=0, coins=0, lives=3, starCount=0, levelIndex=0, soundOn=true, audioCtx=null, toastTimer=0;
  let world, player, particles=[], keys={left:false,right:false,jump:false}, jumpQueued=false, best=Number(localStorage.getItem("pixelboundBest")||0);
  ui.best.textContent=fmt(best);
  function fmt(n){return String(Math.max(0,n)).padStart(6,"0")}
  function audio(freq=440,dur=.08,type="square",vol=.035){if(!soundOn)return;try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+dur);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+dur)}catch(e){}}
  function toast(msg){ui.toast.textContent=msg;ui.toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>ui.toast.classList.remove("show"),1400)}
  function platform(x,y,w,h=24,type="grass"){return{x,y,w,h,type}}
  function buildWorld(level=0){
    const plats=[platform(0,450,520),platform(590,450,330),platform(1000,450,380),platform(1450,450,420),platform(1940,450,360),platform(2360,450,430),platform(2840,450,480),platform(3410,450,520),platform(4020,450,500),platform(4650,450,500),platform(5280,450,600)];
    [[250,365,150],[510,320,110],[760,370,130],[1080,350,120],[1300,300,110],[1580,350,150],[1810,300,100],[2070,355,120],[2280,310,120],[2510,360,150],[2740,300,120],[3020,350,130],[3260,300,110],[3510,360,150],[3780,310,120],[4050,350,120],[4300,295,130],[4540,355,130],[4810,310,150],[5100,360,120],[5480,330,130]].forEach(a=>plats.push(platform(a[0],a[1],a[2],20,"floating")));
    const coinPts=[[280,325],[330,325],[380,325],[540,280],[800,330],[1120,310],[1360,260],[1610,310],[1660,310],[1850,260],[2100,315],[2320,270],[2550,320],[2800,260],[3060,310],[3300,260],[3550,320],[3820,270],[4080,310],[4350,255],[4590,315],[4850,270],[5140,320],[5520,290]];
    const starPts=[[820,300],[2870,235],[4900,245]];
    const difficulty=1+level*.22; const enemies=[{x:700,y:418,min:620,max:900,v:55*difficulty,alive:true},{x:1510,y:418,min:1480,max:1820,v:62*difficulty,alive:true},{x:2430,y:418,min:2380,max:2700,v:70*difficulty,alive:true},{x:3470,y:418,min:3440,max:3860,v:75*difficulty,alive:true},{x:4700,y:418,min:4680,max:5050,v:80*difficulty,alive:true}];
    return{width:5880,plats,coins:coinPts.map(([x,y])=>({x,y,taken:false})),stars:starPts.map(([x,y])=>({x,y,taken:false})),enemies,checkpoint:0,exitX:5660,decor:Array.from({length:95},(_,i)=>({x:i*67+((i*19)%31),y:390+(i*17)%45,type:i%4}))};
  }
  function resetGame(){levelIndex=0;world=buildWorld(levelIndex);player={x:70,y:360,vx:0,vy:0,w:30,h:42,onGround:false,face:1,invuln:0,anim:0};camera=0;score=coins=starCount=0;lives=3;particles=[];updateHud()}
  function updateHud(){ui.level.innerHTML=`WORLD ${levelIndex+1}-1 <span>•</span> ${["GREENWIND MEADOW","DUSKWOOD RUINS","THE STARFALL KEEP"][levelIndex]}`;ui.lives.textContent=lives;ui.coins.textContent=coins;ui.stars.textContent=starCount+"/3";ui.score.textContent=fmt(score);const pct=clamp((player?player.x/world.exitX:0)*100,0,100);ui.progress.style.width=pct+"%";ui.percent.textContent=Math.floor(pct)+"% COMPLETE"}
  function showPanel(mode){ui.overlay.classList.remove("hidden");if(mode==="menu"){ui.panelKicker.textContent="A PIXEL ADVENTURE AWAITS";ui.panelTitle.textContent="THE LOST KINGDOM";ui.panelText.innerHTML="The kingdom's three star shards have vanished.<br>Find them, brave the wilds, and reach the old gate.";ui.mainBtn.innerHTML="START ADVENTURE <span>▶</span>"}else if(mode==="paused"){ui.panelKicker.textContent="TAKE A BREATHER";ui.panelTitle.textContent="GAME PAUSED";ui.panelText.textContent="The meadow can wait. Your adventure will be right here.";ui.mainBtn.innerHTML="RESUME <span>▶</span>"}else if(mode==="won"){ui.panelKicker.textContent="THE KINGDOM REMEMBERS";ui.panelTitle.textContent="YOU DID IT!";ui.panelText.innerHTML=`You brought the light back home.<br>Final score: ${fmt(score)} · Star shards: ${starCount}/3`;ui.mainBtn.innerHTML="PLAY AGAIN <span>↻</span>"}else{ui.panelKicker.textContent="EVERY HERO FALLS";ui.panelTitle.textContent="TRY AGAIN, HERO";ui.panelText.innerHTML=`The meadow is still waiting for you.<br>Score: ${fmt(score)} · Star shards: ${starCount}/3`;ui.mainBtn.innerHTML="RESTART <span>↻</span>"}}
  function start(){resetGame();state="playing";ui.overlay.classList.add("hidden");audio(660,.12)}
  ui.mainBtn.addEventListener("click",()=>{if(state==="paused"){state="playing";ui.overlay.classList.add("hidden")}else start()});
  function pause(){if(state==="playing"){state="paused";showPanel("paused")}else if(state==="paused"){state="playing";ui.overlay.classList.add("hidden")}}
  $("pauseBtn").addEventListener("click",pause);
  ui.sound.addEventListener("click",()=>{soundOn=!soundOn;ui.sound.innerHTML=`♫ <span>${soundOn?"ON":"OFF"}</span>`;if(soundOn)audio(600,.08)});
  window.addEventListener("keydown",e=>{if(["ArrowLeft","ArrowRight","ArrowUp"," ","Escape"].includes(e.key))e.preventDefault();if(e.key==="Escape"){pause();return}if(e.key==="ArrowLeft"||e.key==="a"||e.key==="A")keys.left=true;if(e.key==="ArrowRight"||e.key==="d"||e.key==="D")keys.right=true;if(e.key===" "||e.key==="ArrowUp"||e.key==="w"||e.key==="W"){if(!keys.jump)jumpQueued=true;keys.jump=true}});
  window.addEventListener("keyup",e=>{if(e.key==="ArrowLeft"||e.key==="a"||e.key==="A")keys.left=false;if(e.key==="ArrowRight"||e.key==="d"||e.key==="D")keys.right=false;if(e.key===" "||e.key==="ArrowUp"||e.key==="w"||e.key==="W")keys.jump=false});
  document.querySelectorAll("[data-key]").forEach(b=>{const k=b.dataset.key;const on=e=>{e.preventDefault();if(k==="jump"){if(!keys.jump)jumpQueued=true;keys.jump=true}else keys[k]=true};const off=e=>{e.preventDefault();if(k==="jump")keys.jump=false;else keys[k]=false};b.addEventListener("pointerdown",on);b.addEventListener("pointerup",off);b.addEventListener("pointerleave",off);b.addEventListener("pointercancel",off)});
  function rects(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
  function burst(x,y,color,n=8){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*210,vy:-Math.random()*180-25,life:.5+Math.random()*.35,color,size:3+Math.random()*4})}
  function hurt(){if(player.invuln>0)return;lives--;player.invuln=1.5;player.vy=-340;player.vx=-player.face*210;audio(130,.25,"sawtooth");burst(player.x+15,player.y+20,"#ff8092",12);if(lives<=0){state="dead";saveBest();showPanel("dead")}updateHud()}
  function update(dt){if(state!=="playing")return;const p=player;p.anim+=dt*10;p.invuln=Math.max(0,p.invuln-dt);
    const accel=keys.left?-1:keys.right?1:0;if(accel){p.vx+=accel*1450*dt;p.face=accel}else p.vx*=Math.pow(.0008,dt);p.vx=clamp(p.vx,-245,245);
    if(jumpQueued&&p.onGround){p.vy=-600;p.onGround=false;audio(330,.09);burst(p.x+15,p.y+40,"#d7f6d2",4)}jumpQueued=false;
    p.vy+=1550*dt;p.vy=Math.min(p.vy,850);
    const oldY=p.y;p.x+=p.vx*dt;p.x=clamp(p.x,0,world.width-p.w);
    for(const pl of world.plats){if(rects(p,pl)){if(p.vx>0)p.x=pl.x-p.w;else if(p.vx<0)p.x=pl.x+pl.w;p.vx=0}}
    p.y+=p.vy*dt;p.onGround=false;
    for(const pl of world.plats){if(rects(p,pl)){if(p.vy>0&&oldY+p.h<=pl.y+12){p.y=pl.y-p.h;p.vy=0;p.onGround=true}else if(p.vy<0&&oldY>=pl.y+pl.h-8){p.y=pl.y+pl.h;p.vy=0}}}
    if(p.y>H+90){hurt();p.y=350;p.x=Math.max(world.checkpoint,p.x-120);p.vy=0}
    world.coins.forEach(c=>{if(!c.taken&&Math.hypot(p.x+15-c.x,p.y+20-c.y)<28){c.taken=true;coins++;score+=100;audio(780,.08);burst(c.x,c.y,"#ffd36e",7);updateHud()}});
    world.stars.forEach(s=>{if(!s.taken&&Math.hypot(p.x+15-s.x,p.y+20-s.y)<32){s.taken=true;starCount++;score+=500;audio(950,.22,"triangle");burst(s.x,s.y,"#a1f5d1",15);toast("STAR SHARD FOUND!");updateHud()}});
    world.enemies.forEach(e=>{if(!e.alive)return;e.x+=e.v*dt;if(e.x<e.min||e.x>e.max)e.v*=-1;e.y=418;if(rects(p,{x:e.x,y:e.y,w:34,h:30})){if(p.vy>100&&oldY+p.h<e.y+16){e.alive=false;p.vy=-390;score+=200;audio(190,.1);burst(e.x+17,e.y+12,"#b5e98d",10);updateHud()}else hurt()}});
    if(p.x>world.exitX){if(starCount<3){toast("FIND ALL 3 STAR SHARDS!");p.x=world.exitX-10}else if(levelIndex<2){levelIndex++;world=buildWorld(levelIndex);player.x=70;player.y=360;player.vx=0;player.vy=0;camera=0;starCount=0;toast(["","DUSKWOOD RUINS — LEVEL 2!","THE STARFALL KEEP — FINAL LEVEL!"][levelIndex]);audio(720,.25,"triangle");updateHud()}else{state="won";score+=Math.max(0,Math.floor((world.width-p.x)*.1));saveBest();showPanel("won");audio(520,.5,"triangle")}}
    camera=clamp(p.x-W*.36,0,world.width-W);updateHud();
    particles.forEach(a=>{a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=450*dt;a.life-=dt});particles=particles.filter(a=>a.life>0);
  }
  function saveBest(){best=Math.max(best,score);localStorage.setItem("pixelboundBest",best);ui.best.textContent=fmt(best)}
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  function drawCloud(x,y,s){rect(x,y,70*s,16*s,"#e9f3dc");rect(x+15*s,y-12*s,35*s,16*s,"#e9f3dc");rect(x+48*s,y-5*s,25*s,12*s,"#e9f3dc")}
  function drawBackground(){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#78c8d0");g.addColorStop(.7,"#b2dfc0");g.addColorStop(1,"#e6dba0");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    // distant hills
    for(let i=0;i<8;i++){let x=((i*210-camera*.18)%(W+240))-120;ctx.fillStyle=i%2?"#75b8a0":"#8ac8a6";ctx.beginPath();ctx.moveTo(x,400);ctx.lineTo(x+100,220+(i%3)*35);ctx.lineTo(x+220,400);ctx.fill()}
    drawCloud(((150-camera*.12)%(W+130))-70,85,1);drawCloud(((580-camera*.1)%(W+130))-70,140,.7);drawCloud(((900-camera*.14)%(W+130))-70,65,.85);
    // distant castle
    const cx=790-camera*.28;rect(cx,220,110,170,"#739b9a");rect(cx+18,180,30,45,"#739b9a");rect(cx+70,190,24,35,"#739b9a");rect(cx+42,285,27,105,"#4e7e7c");rect(cx+25,245,12,18,"#f8d58c");rect(cx+82,250,10,17,"#f8d58c");
    world.decor.forEach(d=>{const x=d.x-camera*.72;if(x<-25||x>W+25)return;if(d.type===0){rect(x,375,8,70,"#397b63");rect(x-14,365,36,22,"#478f6d");rect(x-8,348,24,22,"#58a77a")}else if(d.type===1){rect(x,414,4,22,"#46865e");rect(x-5,405,14,12,"#e9a7a9")}else if(d.type===2){rect(x,425,7,12,"#dfbd72");rect(x+3,421,7,16,"#f1d68a")}else{rect(x,432,5,7,"#fff0bb")}})
  }
  function drawWorld(){ctx.save();ctx.translate(-camera,0);
    world.plats.forEach(pl=>{rect(pl.x,pl.y,pl.w,pl.h,pl.type==="grass"?"#79543e":"#876448");rect(pl.x,pl.y,pl.w,8,"#62a75e");for(let x=pl.x+8;x<pl.x+pl.w-5;x+=24){rect(x,pl.y+13,9,5,"#a77a51");rect(x+12,pl.y+27,7,4,"#624b40")}});
    world.coins.forEach(c=>{if(c.taken)return;const wob=Math.sin(performance.now()/130+c.x)*2;rect(c.x-5,c.y-10+wob,10,20,"#f6b83e");rect(c.x-3,c.y-8+wob,5,15,"#ffe78a");rect(c.x+2,c.y-5+wob,2,8,"#d88a2d")});
    world.stars.forEach(s=>{if(s.taken)return;const bob=Math.sin(performance.now()/190+s.x)*4;ctx.save();ctx.translate(s.x,s.y+bob);ctx.fillStyle="#a4f5d0";ctx.strokeStyle="#3b987f";ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?8:17;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()});
    world.enemies.forEach(e=>{if(!e.alive)return;rect(e.x,e.y+8,34,20,"#79ad62");rect(e.x+4,e.y,26,16,"#91c878");rect(e.x+8,e.y+9,5,7,"#243c42");rect(e.x+23,e.y+9,5,7,"#243c42");rect(e.x+10,e.y+11,2,3,"#fff");rect(e.x+25,e.y+11,2,3,"#fff");rect(e.x+4,e.y+25,8,5,"#527d54");rect(e.x+23,e.y+25,8,5,"#527d54")});
    // checkpoint flag
    rect(1920,370,6,80,"#785b43");rect(1926,372,35,23,"#f1d06f");rect(1926,372,17,11,"#f28a75");
    // exit gate
    rect(world.exitX,350,70,100,"#554c70");rect(world.exitX+9,360,52,90,"#9c7ab0");rect(world.exitX+17,375,36,75,"#273c56");rect(world.exitX+25,386,20,64,"#a7f3d0");rect(world.exitX+31,405,7,7,"#fff1a6");
    drawPlayer();ctx.restore();
    particles.forEach(a=>{ctx.globalAlpha=clamp(a.life*2,0,1);rect(a.x-camera,a.y,a.size,a.size,a.color);ctx.globalAlpha=1});
  }
  function drawPlayer(){const p=player;if(p.invuln>0&&Math.floor(performance.now()/85)%2===0)return;const x=Math.round(p.x),y=Math.round(p.y);const step=p.onGround&&Math.abs(p.vx)>30?Math.floor(p.anim)%2:0;
    // scarf
    rect(x+7,y+13,18,5,"#e56d65");rect(x+(p.face<0?-5:25),y+14,10,4,"#f08a70");
    // boots
    rect(x+3+(step?2:0),y+35,11,7,"#4b3c4c");rect(x+17-(step?2:0),y+35,11,7,"#4b3c4c");
    // body + arms
    rect(x+5,y+17,21,19,"#397b9d");rect(x+2,y+20,6,13,"#e9a85e");rect(x+24,y+20,6,13,"#e9a85e");
    // head
    rect(x+4,y+2,23,19,"#f0bd78");rect(x+2,y+7,27,10,"#f0bd78");
    // hair
    rect(x+2,y,26,8,"#533f4b");rect(x+1,y+4,7,8,"#533f4b");rect(x+20,y+4,8,7,"#533f4b");
    // hat
    rect(x+1,y-4,28,6,"#4f9c78");rect(x+7,y-10,17,8,"#65bb88");rect(x+18,y-8,5,5,"#f6d36f");
    // face
    const eyeX=p.face>0?19:8;rect(x+eyeX,y+10,4,5,"#263d4d");rect(x+(p.face>0?20:9),y+11,2,2,"#fff");
  }
  function render(){drawBackground();drawWorld();if(state==="menu"){ctx.fillStyle="#294a4a";ctx.font="bold 13px monospace";ctx.fillText("PRESS START TO PLAY",W/2-80,500)}}
  function loop(t){const dt=Math.min((t-last)/1000||0,.033);last=t;update(dt);render();requestAnimationFrame(loop)}
  resetGame();showPanel("menu");requestAnimationFrame(loop);
})();