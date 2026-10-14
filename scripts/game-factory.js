/**
 * Nexora Automated Game Factory Engine v2.0
 * Procedurally mass-produces 8 distinct engine archetypes with full "game juice":
 * - Delta-time physics (frame-rate independent)
 * - Reverse-iteration (no splice-in-forEach bugs)
 * - Particle systems, screen shake, motion trails
 * - localStorage highscores
 * - Seeded PRNG for deterministic builds
 * - AdBlock-proof contextual billboards
 * - Full Nexora SDK teardown support
 */

import fs from 'fs';
import path from 'path';

const GAMES_DIR = path.resolve('games/active');
const GAMES_DB_PATH = path.resolve('portal/metadata/games-db.js');

// ─── Shared Engine Core (injected into every game) ───────────────────────────
const ENGINE_CORE = `
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    let W = 800, H = 600, loopId = null, over = false, score = 0, hi = 0, muted = false;
    let particles = [], shakeT = 0, lastT = 0;
    let audioCtx = null;
    const LS_KEY = document.title.replace(/[^a-z0-9]/gi,'_').toLowerCase();

    // Load highscore
    try { hi = parseInt(localStorage.getItem('nx_'+LS_KEY)) || 0; } catch(e){}

    function initAudio() {
      if (audioCtx) return;
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){}
    }

    function snd(freq, dur, type) {
      if (muted || !audioCtx) return;
      try {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(freq, audioCtx.currentTime);
        g.gain.setValueAtTime(0.07, audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(); o.stop(audioCtx.currentTime + dur);
      } catch(e){}
    }

    function resize() {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W; canvas.height = H;
    }
    window.addEventListener('resize', resize); resize();

    function emit(x, y, col, n) {
      for (let i = 0; i < (n||8); i++) {
        const a = Math.random()*Math.PI*2, s = Math.random()*3+1;
        particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:Math.random()*2.5+0.5,o:1,c:col,d:0.02+Math.random()*0.02});
      }
    }

    function shake(ms) { shakeT = ms || 150; }

    function drawParticles(dt) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt * 60; p.y += p.vy * dt * 60; p.o -= p.d * dt * 60;
        if (p.o <= 0) { particles.splice(i, 1); continue; }
        ctx.globalAlpha = p.o;
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function applyShake(dt) {
      if (shakeT > 0) {
        shakeT -= dt * 1000;
        ctx.save();
        ctx.translate((Math.random()-0.5)*8, (Math.random()-0.5)*8);
        return true;
      }
      return false;
    }
    function endShake(didShake) { if (didShake) ctx.restore(); }

    function gameOver() {
      over = true;
      if (score > hi) { hi = score; try { localStorage.setItem('nx_'+LS_KEY, hi); } catch(e){} }
      if (window.parent) {
        window.parent.postMessage({type:'NEXORA_GAME_OVER',payload:{}}, '*');
        window.parent.postMessage({type:'NEXORA_SUBMIT_SCORE',payload:{score}}, '*');
      }
    }

    function drawBillboard(col, label) {
      ctx.fillStyle = col.replace(')', ',0.015)').replace('rgb','rgba');
      ctx.strokeStyle = col.replace(')', ',0.08)').replace('rgb','rgba');
      ctx.lineWidth = 1;
      ctx.fillRect(W/2-170, 28, 340, 40);
      ctx.strokeRect(W/2-170, 28, 340, 40);
      ctx.fillStyle = col.replace(')', ',0.35)').replace('rgb','rgba');
      ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center';
      ctx.fillText('[ '+(label||'SPONSOR LINK')+' ]', W/2, 42);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif';
      ctx.fillText('NEXORA OS \\u2022 PLAY FREE FUTURISTIC HTML5 GAMES', W/2, 58);
    }

    function drawHUD() {
      ctx.fillStyle = '#fff'; ctx.font = '500 15px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('SCORE: '+score, 20, 28);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '12px sans-serif';
      ctx.fillText('BEST: '+hi, W-20, 28);
      ctx.textAlign = 'left';
    }

    function drawGameOver(msg, sub) {
      ctx.fillStyle = 'rgba(4,5,8,0.88)'; ctx.fillRect(0,0,W,H);
      ctx.fillStyle = '#ff3b30'; ctx.font = 'bold 32px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(msg || 'SYSTEM CRASH', W/2, H/2-30);
      ctx.fillStyle = '#fff'; ctx.font = '15px sans-serif';
      ctx.fillText('Score: '+score+' | Best: '+hi, W/2, H/2+15);
      ctx.fillStyle = '\\$CLR'; ctx.font = 'bold 13px sans-serif';
      ctx.fillText(sub || 'CLICK TO REBOOT', W/2, H/2+70);
      ctx.textAlign = 'left';
    }

    // Teardown
    window.addEventListener('message', (e) => {
      if (e.data?.type === 'NEXORA_DESTROY_GAME') {
        cancelAnimationFrame(loopId);
        window.removeEventListener('resize', resize);
        if (audioCtx) audioCtx.close();
      }
      if (e.data?.type === 'NEXORA_SDK_MUTE_TOGGLE') {
        muted = e.data.payload.isMuted;
        if (muted && audioCtx) audioCtx.suspend();
        else if (!muted && audioCtx) audioCtx.resume();
      }
    });
    if (window.parent) window.parent.postMessage({type:'NEXORA_SDK_READY',payload:{}}, '*');
`;

// ─── 8 Engine Archetypes ─────────────────────────────────────────────────────

const TEMPLATES = {

  // ═══ A: REFLEX RUNNER — dodge obstacles moving left-to-right ═══
  runner: (title, color) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${title}</title>
<style>*{margin:0;padding:0}html,body{width:100%;height:100%;overflow:hidden;background:#040508}#canvas{display:block;width:100%;height:100%}</style>
</head><body><canvas id="canvas"></canvas><script>
${ENGINE_CORE.replace(/\\\$CLR/g, color)}
    let obs = [], nextT = 0, spd = 4;
    const pl = {x:100, y:300, r:14, ty:300, trail:[]};

    window.addEventListener('mousemove', e => { initAudio(); pl.ty = e.clientY; });
    window.addEventListener('touchmove', e => { initAudio(); if(e.touches[0]) pl.ty = e.touches[0].clientY; }, {passive:true});
    window.addEventListener('click', () => { if(over){over=false;score=0;obs=[];spd=4;snd(300,0.25);} });

    function loop(t) {
      const dt = Math.min((t - lastT)/1000, 0.05); lastT = t;
      ctx.fillStyle='#040508'; ctx.fillRect(0,0,W,H);
      const didShake = applyShake(dt);
      drawBillboard('${color}','VELOCITY STACK');

      if(!over) {
        if(Date.now()>nextT) {
          obs.push({x:W+30, y:Math.random()*(H-80)+40, s:Math.random()*18+14, p:false});
          nextT = Date.now() + Math.max(300, 800 - spd*15);
        }
        pl.y += (pl.ty - pl.y) * Math.min(1, 8*dt);
        pl.y = Math.max(pl.r, Math.min(H-pl.r, pl.y));
        pl.trail.push({x:pl.x,y:pl.y,o:0.6});
        if(pl.trail.length>16) pl.trail.shift();

        // Draw trail
        for(let i=0;i<pl.trail.length;i++){
          const tr=pl.trail[i]; tr.o-=0.04;
          if(tr.o>0){ctx.globalAlpha=tr.o;ctx.fillStyle='${color}';ctx.beginPath();ctx.arc(tr.x,tr.y,pl.r*0.6,0,Math.PI*2);ctx.fill();}
        }
        ctx.globalAlpha=1;

        ctx.shadowBlur=14;ctx.shadowColor='${color}';ctx.fillStyle='${color}';
        ctx.beginPath();ctx.arc(pl.x,pl.y,pl.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;

        for(let i=obs.length-1;i>=0;i--){
          const o=obs[i]; o.x -= spd*dt*60;
          ctx.fillStyle='#ff3b30'; ctx.fillRect(o.x-o.s/2,o.y-o.s/2,o.s,o.s);
          if(Math.hypot(pl.x-o.x,pl.y-o.y)<pl.r+o.s/2){
            gameOver();snd(180,0.6);shake(200);emit(pl.x,pl.y,'#ff3b30',15);
          }
          if(!o.p&&o.x<pl.x){o.p=true;score+=100;spd+=0.06;snd(640,0.08);emit(o.x,o.y,'${color}',4);}
          if(o.x<-50) obs.splice(i,1);
        }
      } else { drawGameOver('CRASH LOGGED','CLICK TO REBOOT'); }
      drawParticles(dt); drawHUD(); endShake(didShake);
      loopId = requestAnimationFrame(loop);
    }
    lastT = performance.now(); loop(lastT);
</script></body></html>`,

  // ═══ B: RHYTHM TAPPER — tap shrinking circles ═══
  tapper: (title, color) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${title}</title>
<style>*{margin:0;padding:0}html,body{width:100%;height:100%;overflow:hidden;background:#040507}#canvas{display:block;width:100%;height:100%}</style>
</head><body><canvas id="canvas"></canvas><script>
${ENGINE_CORE.replace(/\\\$CLR/g, color)}
    let nodes = [], nextN = 0, combo = 0;

    function tap(cx,cy) {
      initAudio(); if(over){over=false;score=0;nodes=[];combo=0;snd(350,0.25);return;}
      let hit=false;
      for(let i=nodes.length-1;i>=0;i--){
        if(Math.hypot(cx-nodes[i].x,cy-nodes[i].y)<42){
          hit=true; combo++; score+=100*Math.min(combo,8);
          snd(880+combo*60,0.15,'sine'); emit(nodes[i].x,nodes[i].y,'${color}',6);
          nodes.splice(i,1); break;
        }
      }
      if(!hit){combo=0;snd(120,0.1);}
    }
    window.addEventListener('mousedown', e=>tap(e.clientX,e.clientY));
    window.addEventListener('touchstart', e=>{if(e.touches[0])tap(e.touches[0].clientX,e.touches[0].clientY);},{passive:true});

    function loop(t) {
      const dt = Math.min((t-lastT)/1000,0.05); lastT=t;
      ctx.fillStyle='#040507'; ctx.fillRect(0,0,W,H);
      const didShake = applyShake(dt);
      drawBillboard('${color}','SYNAPSE LINK');

      if(!over){
        if(Date.now()>nextN){
          nodes.push({x:Math.random()*(W-160)+80,y:Math.random()*(H-160)+80,s:80});
          nextN=Date.now()+Math.max(400,1000-score/50);
        }
        for(let i=nodes.length-1;i>=0;i--){
          const n=nodes[i]; n.s-=dt*50;
          if(n.s<28){
            nodes.splice(i,1); score=Math.max(0,score-50); combo=0;
            snd(150,0.15); shake(80);
            if(score===0&&hi>500){gameOver();snd(100,0.5);emit(W/2,H/2,'#ff3b30',20);}
            continue;
          }
          ctx.shadowBlur=15;ctx.shadowColor='${color}';
          ctx.strokeStyle='${color}';ctx.lineWidth=3;
          ctx.beginPath();ctx.arc(n.x,n.y,35,0,Math.PI*2);ctx.stroke();
          ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(n.x,n.y,n.s,0,Math.PI*2);ctx.stroke();
          ctx.shadowBlur=0;
        }
        // Combo display
        if(combo>1){ctx.fillStyle='${color}';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.fillText('x'+combo+' COMBO',W/2,H-40);ctx.textAlign='left';}
      } else { drawGameOver('SYNC OVERFLOW','CLICK TO SYNC'); }
      drawParticles(dt); drawHUD(); endShake(didShake);
      loopId = requestAnimationFrame(loop);
    }
    lastT = performance.now(); loop(lastT);
</script></body></html>`,

  // ═══ C: TUNNEL RACER — dodge falling obstacles ═══
  racer: (title, color) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${title}</title>
<style>*{margin:0;padding:0}html,body{width:100%;height:100%;overflow:hidden;background:#040508}#canvas{display:block;width:100%;height:100%}</style>
</head><body><canvas id="canvas"></canvas><script>
${ENGINE_CORE.replace(/\\\$CLR/g, color)}
    let obs = [], nextT = 0, spd = 5;
    const pl = {x:400,tx:400,r:15};

    window.addEventListener('mousemove',e=>{initAudio();pl.tx=e.clientX;});
    window.addEventListener('touchmove',e=>{initAudio();if(e.touches[0])pl.tx=e.touches[0].clientX;},{passive:true});
    window.addEventListener('click',()=>{if(over){over=false;score=0;obs=[];spd=5;snd(330,0.25);}});

    function loop(t){
      const dt=Math.min((t-lastT)/1000,0.05);lastT=t;
      ctx.fillStyle='#040508';ctx.fillRect(0,0,W,H);
      // Perspective grid lines
      for(let i=0;i<W;i+=40){ctx.strokeStyle='rgba(255,255,255,0.012)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,H);ctx.stroke();}
      const didShake=applyShake(dt);
      drawBillboard('${color}','VELOCITY CORE');

      if(!over){
        if(Date.now()>nextT){
          obs.push({y:-30,x:Math.random()*(W-100)+50,s:Math.random()*18+18,p:false});
          nextT=Date.now()+Math.max(250,600-spd*10);
        }
        pl.x+=(pl.tx-pl.x)*Math.min(1,8*dt);
        pl.x=Math.max(pl.r,Math.min(W-pl.r,pl.x));

        ctx.shadowBlur=15;ctx.shadowColor='${color}';ctx.fillStyle='${color}';
        ctx.beginPath();ctx.moveTo(pl.x,H-70);ctx.lineTo(pl.x-pl.r,H-30);ctx.lineTo(pl.x+pl.r,H-30);ctx.closePath();ctx.fill();
        ctx.shadowBlur=0;

        for(let i=obs.length-1;i>=0;i--){
          const o=obs[i];o.y+=spd*dt*60;
          ctx.fillStyle='#ff9500';ctx.beginPath();ctx.arc(o.x,o.y,o.s/2,0,Math.PI*2);ctx.fill();
          if(Math.hypot(pl.x-o.x,(H-50)-o.y)<pl.r+o.s/2){
            gameOver();snd(120,0.7);shake(250);emit(pl.x,H-50,'#ff3b30',18);
          }
          if(!o.p&&o.y>H-50){o.p=true;score+=100;spd+=0.06;snd(520,0.08);emit(o.x,o.y,'${color}',4);}
          if(o.y>H+50)obs.splice(i,1);
        }
      } else { drawGameOver('CRASH LOGGED','CLICK TO REBOOT'); }
      drawParticles(dt);drawHUD();endShake(didShake);
      loopId=requestAnimationFrame(loop);
    }
    lastT=performance.now();loop(lastT);
</script></body></html>`,

  // ═══ D: SLIDER MATCHER — 2048-style grid puzzle ═══
  matcher: (title, color) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${title}</title>
<style>*{margin:0;padding:0}html,body{width:100%;height:100%;overflow:hidden;background:#040507;display:flex;align-items:center;justify-content:center}#canvas{display:block;max-width:400px;max-height:400px;width:90vw;height:90vw;border:1px solid rgba(0,243,255,0.15);border-radius:8px;background:#07090e}</style>
</head><body><canvas id="canvas"></canvas><script>
    const canvas=document.getElementById('canvas');const ctx=canvas.getContext('2d');
    let W=400,H=400;canvas.width=W;canvas.height=H;
    let over=false,score=0,hi=0,muted=false,loopId=null,particles=[],shakeT=0,lastT=0;
    let audioCtx=null;
    const LS_KEY=document.title.replace(/[^a-z0-9]/gi,'_').toLowerCase();
    try{hi=parseInt(localStorage.getItem('nx_'+LS_KEY))||0;}catch(e){}
    function initAudio(){if(audioCtx)return;try{audioCtx=new(window.AudioContext||window.webkitAudioContext)();}catch(e){}}
    function snd(f,d,tp){if(muted||!audioCtx)return;try{if(audioCtx.state==='suspended')audioCtx.resume();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=tp||'sine';o.frequency.setValueAtTime(f,audioCtx.currentTime);g.gain.setValueAtTime(0.06,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+d);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+d);}catch(e){}}
    function emit(x,y,col,n){for(let i=0;i<(n||6);i++){const a=Math.random()*Math.PI*2,s=Math.random()*3+1;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:Math.random()*2+0.5,o:1,c:col,d:0.03});}}
    function gameOver(){over=true;if(score>hi){hi=score;try{localStorage.setItem('nx_'+LS_KEY,hi);}catch(e){}}if(window.parent){window.parent.postMessage({type:'NEXORA_GAME_OVER',payload:{}},'*');window.parent.postMessage({type:'NEXORA_SUBMIT_SCORE',payload:{score}},'*');}}

    let grid=Array(16).fill(0);
    function addTile(){const e=[];grid.forEach((v,i)=>{if(v===0)e.push(i);});if(e.length>0)grid[e[Math.floor(Math.random()*e.length)]]=Math.random()<0.9?2:4;}
    function reset(){grid.fill(0);score=0;over=false;addTile();addTile();snd(440,0.2);}

    function slide(dir){
      initAudio();if(over){reset();return;}
      let moved=false;
      const gR=(r)=>[grid[r*4],grid[r*4+1],grid[r*4+2],grid[r*4+3]];
      const gC=(c)=>[grid[c],grid[c+4],grid[c+8],grid[c+12]];
      const sR=(r,rw)=>{grid[r*4]=rw[0];grid[r*4+1]=rw[1];grid[r*4+2]=rw[2];grid[r*4+3]=rw[3];};
      const sC=(c,cl)=>{grid[c]=cl[0];grid[c+4]=cl[1];grid[c+8]=cl[2];grid[c+12]=cl[3];};
      function compress(ln){
        const f=ln.filter(v=>v!==0),res=Array(4).fill(0);let w=0;
        for(let i=0;i<f.length;i++){
          if(f[i]===f[i+1]){res[w]=f[i]*2;score+=res[w];snd(261+Math.log2(res[w])*80,0.1);emit(w*90+55,0,\'${color}\',4);moved=true;i++;}
          else{res[w]=f[i];}w++;
        }
        return{result:res,changed:JSON.stringify(ln)!==JSON.stringify(res)};
      }
      for(let i=0;i<4;i++){
        let ln,isC=false;
        if(dir==='left')ln=gR(i);else if(dir==='right')ln=gR(i).reverse();
        else if(dir==='up'){ln=gC(i);isC=true;}else{ln=gC(i).reverse();isC=true;}
        const c=compress(ln);let fl=c.result;
        if(dir==='right'||dir==='down')fl.reverse();
        if(c.changed)moved=true;
        if(isC)sC(i,fl);else sR(i,fl);
      }
      if(moved){addTile();checkDefeat();snd(220,0.05);}
    }

    function checkDefeat(){
      if(grid.includes(0))return;
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){
        if(grid[i*4+j]===grid[i*4+j+1])return;
        if(grid[j*4+i]===grid[(j+1)*4+i])return;
      }
      gameOver();snd(150,0.5);shakeT=200;
    }

    window.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='a')slide('left');
      if(e.key==='ArrowRight'||e.key==='d')slide('right');
      if(e.key==='ArrowUp'||e.key==='w')slide('up');
      if(e.key==='ArrowDown'||e.key==='s')slide('down');
    });
    let sx=0,sy=0;
    window.addEventListener('touchstart',e=>{initAudio();if(e.touches[0]){sx=e.touches[0].clientX;sy=e.touches[0].clientY;}},{passive:true});
    window.addEventListener('touchend',e=>{if(e.changedTouches[0]){const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>Math.abs(dy)){if(Math.abs(dx)>30)slide(dx>0?'right':'left');}else{if(Math.abs(dy)>30)slide(dy>0?'down':'up');}}});
    canvas.addEventListener('click',()=>{if(over)reset();});

    function draw(t){
      const dt=Math.min((t-lastT)/1000,0.05);lastT=t;
      ctx.fillStyle='#07090e';ctx.fillRect(0,0,W,H);
      if(shakeT>0){shakeT-=dt*1000;ctx.save();ctx.translate((Math.random()-0.5)*6,(Math.random()-0.5)*6);}
      const tW=80,gap=14;
      for(let r=0;r<4;r++)for(let c=0;c<4;c++){
        const gx=gap+c*(tW+gap),gy=gap+r*(tW+gap);
        ctx.fillStyle='rgba(255,255,255,0.015)';ctx.fillRect(gx,gy,tW,tW);
        ctx.strokeStyle='rgba(0,243,255,0.05)';ctx.lineWidth=1;ctx.strokeRect(gx,gy,tW,tW);
        const val=grid[r*4+c];
        if(val>0){
          ctx.fillStyle='rgba(0,243,255,0.06)';ctx.strokeStyle='${color}';ctx.lineWidth=2;
          ctx.shadowBlur=8;ctx.shadowColor='${color}';
          ctx.fillRect(gx,gy,tW,tW);ctx.strokeRect(gx,gy,tW,tW);ctx.shadowBlur=0;
          ctx.fillStyle='#fff';ctx.font='bold '+(val>=1024?'18px':val>=128?'22px':'28px')+' sans-serif';
          ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(val,gx+tW/2,gy+tW/2);
        }
      }
      // Particles
      for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx;p.y+=p.vy;p.o-=p.d;if(p.o<=0){particles.splice(i,1);continue;}ctx.globalAlpha=p.o;ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}
      ctx.globalAlpha=1;

      if(over){
        ctx.fillStyle='rgba(7,9,14,0.9)';ctx.fillRect(0,0,W,H);
        ctx.fillStyle='#ff007f';ctx.font='bold 24px sans-serif';ctx.textAlign='center';
        ctx.fillText('GRID FULL',W/2,H/2-20);
        ctx.fillStyle='#fff';ctx.font='14px sans-serif';
        ctx.fillText('Score: '+score+' | Best: '+hi,W/2,H/2+15);
        ctx.fillStyle='${color}';ctx.font='bold 12px sans-serif';
        ctx.fillText('TAP TO REBOOT',W/2,H/2+55);
      }
      ctx.textAlign='left';ctx.textBaseline='top';
      ctx.fillStyle='${color}';ctx.font='bold 7px monospace';ctx.textAlign='center';
      ctx.fillText('NEXORA OS CONSOLE',W/2,H-10);ctx.textAlign='left';
      if(shakeT>0)ctx.restore();
      loopId=requestAnimationFrame(draw);
    }
    // Teardown
    window.addEventListener('message',e=>{if(e.data?.type==='NEXORA_DESTROY_GAME'){cancelAnimationFrame(loopId);if(audioCtx)audioCtx.close();}if(e.data?.type==='NEXORA_SDK_MUTE_TOGGLE'){muted=e.data.payload.isMuted;if(muted&&audioCtx)audioCtx.suspend();else if(!muted&&audioCtx)audioCtx.resume();}});
    if(window.parent)window.parent.postMessage({type:'NEXORA_SDK_READY',payload:{}},'*');
    reset();lastT=performance.now();draw(lastT);
</script></body></html>`,

  // ═══ E: SPACE SHOOTER — vertical shoot-em-up ═══
  shooter: (title, color) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${title}</title>
<style>*{margin:0;padding:0}html,body{width:100%;height:100%;overflow:hidden;background:#020408}#canvas{display:block;width:100%;height:100%}</style>
</head><body><canvas id="canvas"></canvas><script>
${ENGINE_CORE.replace(/\\\$CLR/g, color)}
    let enemies=[],bullets=[],nextE=0,spd=2,fireCD=0;
    const pl={x:400,tx:400,shooting:false};

    window.addEventListener('mousemove',e=>{initAudio();pl.tx=e.clientX;pl.shooting=true;});
    window.addEventListener('touchmove',e=>{initAudio();if(e.touches[0]){pl.tx=e.touches[0].clientX;pl.shooting=true;}},{passive:true});
    window.addEventListener('touchend',()=>{pl.shooting=false;});
    window.addEventListener('click',()=>{if(over){over=false;score=0;enemies=[];bullets=[];spd=2;snd(400,0.25);}else{pl.shooting=true;}});

    function loop(t){
      const dt=Math.min((t-lastT)/1000,0.05);lastT=t;
      ctx.fillStyle='#020408';ctx.fillRect(0,0,W,H);
      // Starfield
      for(let i=0;i<40;i++){ctx.fillStyle='rgba(255,255,255,'+(0.1+Math.random()*0.15)+')';ctx.fillRect(((i*137+t*0.02*((i%3)+1))%W),((i*97+t*0.01*((i%4)+1))%H),1,1);}
      const didShake=applyShake(dt);
      drawBillboard('${color}','WEAPONS CORE');

      if(!over){
        if(Date.now()>nextE){
          enemies.push({x:Math.random()*(W-60)+30,y:-20,s:16+Math.random()*10,hp:1});
          nextE=Date.now()+Math.max(300,800-spd*20);
        }
        pl.x+=(pl.tx-pl.x)*Math.min(1,10*dt);
        pl.x=Math.max(20,Math.min(W-20,pl.x));

        // Auto-fire
        fireCD-=dt;
        if(pl.shooting&&fireCD<=0){
          bullets.push({x:pl.x,y:H-80,vy:-600});
          snd(800,0.04,'square');fireCD=0.15;
        }

        // Draw ship
        ctx.shadowBlur=12;ctx.shadowColor='${color}';ctx.fillStyle='${color}';
        ctx.beginPath();ctx.moveTo(pl.x,H-80);ctx.lineTo(pl.x-12,H-55);ctx.lineTo(pl.x+12,H-55);ctx.closePath();ctx.fill();
        ctx.shadowBlur=0;
        // Engine glow
        ctx.fillStyle='rgba(255,200,50,0.6)';ctx.beginPath();ctx.arc(pl.x,H-52,4+Math.random()*2,0,Math.PI*2);ctx.fill();

        // Bullets
        for(let i=bullets.length-1;i>=0;i--){
          const b=bullets[i];b.y+=b.vy*dt;
          if(b.y<-10){bullets.splice(i,1);continue;}
          ctx.fillStyle='${color}';ctx.fillRect(b.x-1.5,b.y,3,10);
        }

        // Enemies
        for(let i=enemies.length-1;i>=0;i--){
          const e=enemies[i];e.y+=spd*dt*60;
          ctx.fillStyle='#ff3b30';ctx.fillRect(e.x-e.s/2,e.y-e.s/2,e.s,e.s);
          // Bullet collision
          for(let j=bullets.length-1;j>=0;j--){
            if(Math.hypot(bullets[j].x-e.x,bullets[j].y-e.y)<e.s){
              bullets.splice(j,1);e.hp--;
              if(e.hp<=0){score+=150;spd+=0.03;enemies.splice(i,1);snd(520,0.1);emit(e.x,e.y,'${color}',8);}
              break;
            }
          }
          if(e.y>H+30){enemies.splice(i,1);score=Math.max(0,score-50);shake(60);}
          // Ship collision
          if(Math.hypot(pl.x-e.x,(H-65)-e.y)<20+e.s/2){
            gameOver();snd(100,0.8);shake(300);emit(pl.x,H-65,'#ff3b30',25);
          }
        }
      } else { drawGameOver('SHIP DESTROYED','CLICK TO RELAUNCH'); }
      drawParticles(dt);drawHUD();endShake(didShake);
      loopId=requestAnimationFrame(loop);
    }
    lastT=performance.now();loop(lastT);
</script></body></html>`,

  // ═══ F: CLIMBER — vertical platformer climbing upward ═══
  climber: (title, color) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${title}</title>
<style>*{margin:0;padding:0}html,body{width:100%;height:100%;overflow:hidden;background:#040510}#canvas{display:block;width:100%;height:100%}</style>
</head><body><canvas id="canvas"></canvas><script>
${ENGINE_CORE.replace(/\\\$CLR/g, color)}
    let plats=[],cam=0,maxH=0;
    const pl={x:200,y:400,vx:0,vy:0,w:20,h:20,onGround:false};

    function genPlats(startY){
      for(let y=startY;y>startY-H*2;y-=60+Math.random()*40){
        plats.push({x:Math.random()*(W-80)+20,y:y,w:60+Math.random()*40});
      }
    }

    let keys={};
    window.addEventListener('keydown',e=>{keys[e.key]=true;initAudio();});
    window.addEventListener('keyup',e=>{keys[e.key]=false;});
    let touchX=null;
    window.addEventListener('touchstart',e=>{initAudio();if(e.touches[0])touchX=e.touches[0].clientX;},{passive:true});
    window.addEventListener('touchmove',e=>{if(e.touches[0])touchX=e.touches[0].clientX;},{passive:true});
    window.addEventListener('touchend',()=>{touchX=null;});
    window.addEventListener('click',()=>{if(over){over=false;score=0;maxH=0;cam=0;plats=[];pl.x=W/2;pl.y=H-60;pl.vy=0;pl.vx=0;genPlats(H);snd(300,0.25);}});

    genPlats(H);

    function loop(t){
      const dt=Math.min((t-lastT)/1000,0.05);lastT=t;
      ctx.fillStyle='#040510';ctx.fillRect(0,0,W,H);
      const didShake=applyShake(dt);

      if(!over){
        // Input
        if(keys['ArrowLeft']||keys['a'])pl.vx=-200;
        else if(keys['ArrowRight']||keys['d'])pl.vx=200;
        else if(touchX!==null){pl.vx=(touchX-pl.x)*3;}
        else pl.vx*=0.85;

        pl.vy+=800*dt; // gravity
        pl.x+=pl.vx*dt; pl.y+=pl.vy*dt;
        if(pl.x<0)pl.x=W; if(pl.x>W)pl.x=0; // wrap

        // Platform collision (only falling)
        if(pl.vy>0){
          for(const p of plats){
            if(pl.x+pl.w/2>p.x&&pl.x-pl.w/2<p.x+p.w&&pl.y+pl.h>p.y-cam&&pl.y+pl.h<p.y-cam+15){
              pl.vy=-420; pl.y=p.y-cam-pl.h;
              snd(440+Math.random()*200,0.06);emit(pl.x,pl.y+pl.h,'${color}',4);
              break;
            }
          }
        }

        // Camera follows
        const targetCam=Math.min(cam,pl.y-H*0.4);
        if(pl.y<H*0.4+cam){cam=pl.y-H*0.4;}

        const height=Math.floor((-cam)/10);
        if(height>maxH){score=height;maxH=height;}

        // Generate more platforms
        while(plats.length===0||plats[plats.length-1].y>cam-H){
          const lastY=plats.length>0?plats[plats.length-1].y:H;
          genPlats(lastY-H);
        }
        // Remove far below
        while(plats.length>0&&plats[0].y>cam+H*2)plats.shift();

        // Draw platforms
        for(const p of plats){
          const sy=p.y-cam;
          if(sy>-20&&sy<H+20){
            ctx.fillStyle='${color}';ctx.shadowBlur=6;ctx.shadowColor='${color}';
            ctx.fillRect(p.x,sy,p.w,6);ctx.shadowBlur=0;
          }
        }

        // Draw player
        ctx.fillStyle='${color}';ctx.shadowBlur=10;ctx.shadowColor='${color}';
        ctx.fillRect(pl.x-pl.w/2,pl.y-cam,pl.w,pl.h);ctx.shadowBlur=0;

        // Fell off
        if(pl.y-cam>H+100){gameOver();snd(100,0.6);shake(200);emit(W/2,H/2,'#ff3b30',20);}

        // Height display
        ctx.fillStyle='${color}';ctx.font='bold 14px sans-serif';ctx.textAlign='right';
        ctx.fillText('HEIGHT: '+score+'m',W-20,50);ctx.textAlign='left';
      } else { drawGameOver('SIGNAL LOST','CLICK TO RELAUNCH'); }
      drawParticles(dt);drawHUD();endShake(didShake);
      loopId=requestAnimationFrame(loop);
    }
    lastT=performance.now();loop(lastT);
</script></body></html>`,

  // ═══ G: SNAKE — classic growing snake ═══
  snake: (title, color) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${title}</title>
<style>*{margin:0;padding:0}html,body{width:100%;height:100%;overflow:hidden;background:#020408}#canvas{display:block;width:100%;height:100%}</style>
</head><body><canvas id="canvas"></canvas><script>
${ENGINE_CORE.replace(/\\\$CLR/g, color)}
    const CELL=20;let cols,rows,snake,food,dir,nextDir,moveT,spd;

    function init(){
      cols=Math.floor(W/CELL);rows=Math.floor(H/CELL);
      snake=[{x:Math.floor(cols/2),y:Math.floor(rows/2)}];
      dir={x:1,y:0};nextDir={x:1,y:0};
      placeFood();score=0;spd=0.12;moveT=0;over=false;
    }
    function placeFood(){
      do{food={x:Math.floor(Math.random()*cols),y:Math.floor(Math.random()*rows)};}
      while(snake.some(s=>s.x===food.x&&s.y===food.y));
    }

    window.addEventListener('keydown',e=>{
      initAudio();
      if((e.key==='ArrowUp'||e.key==='w')&&dir.y!==1)nextDir={x:0,y:-1};
      if((e.key==='ArrowDown'||e.key==='s')&&dir.y!==-1)nextDir={x:0,y:1};
      if((e.key==='ArrowLeft'||e.key==='a')&&dir.x!==1)nextDir={x:-1,y:0};
      if((e.key==='ArrowRight'||e.key==='d')&&dir.x!==-1)nextDir={x:1,y:0};
    });
    // Swipe controls
    let sx=0,sy=0;
    window.addEventListener('touchstart',e=>{initAudio();if(e.touches[0]){sx=e.touches[0].clientX;sy=e.touches[0].clientY;}},{passive:true});
    window.addEventListener('touchend',e=>{
      if(e.changedTouches[0]){const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
      if(Math.abs(dx)>Math.abs(dy)){if(Math.abs(dx)>20){if(dx>0&&dir.x!==-1)nextDir={x:1,y:0};else if(dx<0&&dir.x!==1)nextDir={x:-1,y:0};}}
      else{if(Math.abs(dy)>20){if(dy>0&&dir.y!==-1)nextDir={x:0,y:1};else if(dy<0&&dir.y!==1)nextDir={x:0,y:-1};}}}
    });
    window.addEventListener('click',()=>{if(over)init();});

    function loop(t){
      const dt=Math.min((t-lastT)/1000,0.05);lastT=t;
      ctx.fillStyle='#020408';ctx.fillRect(0,0,W,H);
      // Grid
      ctx.strokeStyle='rgba(255,255,255,0.015)';ctx.lineWidth=1;
      for(let x=0;x<W;x+=CELL){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
      for(let y=0;y<H;y+=CELL){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
      const didShake=applyShake(dt);

      if(!over){
        moveT+=dt;
        if(moveT>=spd){
          moveT=0;dir=nextDir;
          const head={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
          // Wall wrap
          if(head.x<0)head.x=cols-1;if(head.x>=cols)head.x=0;
          if(head.y<0)head.y=rows-1;if(head.y>=rows)head.y=0;
          // Self collision
          if(snake.some(s=>s.x===head.x&&s.y===head.y)){
            gameOver();snd(100,0.5);shake(200);emit(head.x*CELL+CELL/2,head.y*CELL+CELL/2,'#ff3b30',15);
          } else {
            snake.unshift(head);
            if(head.x===food.x&&head.y===food.y){
              score+=100;spd=Math.max(0.05,spd-0.003);
              snd(660,0.1);emit(food.x*CELL+CELL/2,food.y*CELL+CELL/2,'${color}',8);
              placeFood();
            } else snake.pop();
          }
        }
        // Draw snake
        snake.forEach((s,i)=>{
          const alpha=1-i/snake.length*0.5;
          ctx.globalAlpha=alpha;ctx.fillStyle='${color}';
          ctx.shadowBlur=i===0?10:0;ctx.shadowColor='${color}';
          ctx.fillRect(s.x*CELL+1,s.y*CELL+1,CELL-2,CELL-2);
        });
        ctx.globalAlpha=1;ctx.shadowBlur=0;
        // Draw food
        ctx.fillStyle='#ff007f';ctx.shadowBlur=8;ctx.shadowColor='#ff007f';
        ctx.beginPath();ctx.arc(food.x*CELL+CELL/2,food.y*CELL+CELL/2,CELL/2-2,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
      } else { drawGameOver('SELF COLLISION','CLICK TO RESTART'); }
      drawParticles(dt);drawHUD();endShake(didShake);
      loopId=requestAnimationFrame(loop);
    }
    init();lastT=performance.now();loop(lastT);
</script></body></html>`,

  // ═══ H: BREAKOUT — classic brick breaker ═══
  breakout: (title, color) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${title}</title>
<style>*{margin:0;padding:0}html,body{width:100%;height:100%;overflow:hidden;background:#030408}#canvas{display:block;width:100%;height:100%}</style>
</head><body><canvas id="canvas"></canvas><script>
${ENGINE_CORE.replace(/\\\$CLR/g, color)}
    let bricks=[],ball,paddle,lives;
    const ROWS=5,COLS=10,BH=18,GAP=4;

    function initLevel(){
      bricks=[];
      const BW=(W-GAP*(COLS+1))/COLS;
      for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
        bricks.push({x:GAP+c*(BW+GAP),y:80+r*(BH+GAP),w:BW,h:BH,alive:true,
          col:'hsl('+(r*40+c*15)+',80%,60%)'});
      }
      ball={x:W/2,y:H-80,vx:200+Math.random()*100,vy:-300,r:6};
      paddle={x:W/2,w:80,h:10,tx:W/2};
      lives=3;over=false;score=0;
    }

    window.addEventListener('mousemove',e=>{initAudio();paddle.tx=e.clientX;});
    window.addEventListener('touchmove',e=>{initAudio();if(e.touches[0])paddle.tx=e.touches[0].clientX;},{passive:true});
    window.addEventListener('click',()=>{if(over)initLevel();});

    function loop(t){
      const dt=Math.min((t-lastT)/1000,0.05);lastT=t;
      ctx.fillStyle='#030408';ctx.fillRect(0,0,W,H);
      const didShake=applyShake(dt);
      drawBillboard('${color}','ARCADE CORE');

      if(!over){
        paddle.x+=(paddle.tx-paddle.x)*Math.min(1,12*dt);
        paddle.x=Math.max(paddle.w/2,Math.min(W-paddle.w/2,paddle.x));

        ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
        // Wall bounce
        if(ball.x<ball.r){ball.x=ball.r;ball.vx*=-1;}
        if(ball.x>W-ball.r){ball.x=W-ball.r;ball.vx*=-1;}
        if(ball.y<ball.r){ball.y=ball.r;ball.vy*=-1;}
        // Paddle bounce
        if(ball.vy>0&&ball.y+ball.r>H-40&&ball.y+ball.r<H-25&&ball.x>paddle.x-paddle.w/2&&ball.x<paddle.x+paddle.w/2){
          ball.vy=-Math.abs(ball.vy)*1.02;
          ball.vx+=(ball.x-paddle.x)*5;
          snd(440,0.06);emit(ball.x,ball.y,'${color}',4);
        }
        // Fell below
        if(ball.y>H+20){
          lives--;shake(150);snd(120,0.3);
          if(lives<=0){gameOver();emit(W/2,H/2,'#ff3b30',20);}
          else{ball.x=W/2;ball.y=H-80;ball.vy=-300;ball.vx=200*(Math.random()>0.5?1:-1);}
        }
        // Brick collision
        for(let i=bricks.length-1;i>=0;i--){
          const b=bricks[i];if(!b.alive)continue;
          if(ball.x+ball.r>b.x&&ball.x-ball.r<b.x+b.w&&ball.y+ball.r>b.y&&ball.y-ball.r<b.y+b.h){
            b.alive=false;ball.vy*=-1;score+=50;
            snd(600+Math.random()*400,0.08);emit(b.x+b.w/2,b.y+b.h/2,b.col,6);
          }
        }
        // Win check
        if(!bricks.some(b=>b.alive)){score+=500;initLevel();score=score;}

        // Draw paddle
        ctx.fillStyle='${color}';ctx.shadowBlur=10;ctx.shadowColor='${color}';
        ctx.fillRect(paddle.x-paddle.w/2,H-40,paddle.w,paddle.h);ctx.shadowBlur=0;
        // Draw ball
        ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r,0,Math.PI*2);ctx.fill();
        // Draw bricks
        for(const b of bricks){
          if(!b.alive)continue;
          ctx.fillStyle=b.col;ctx.shadowBlur=4;ctx.shadowColor=b.col;
          ctx.fillRect(b.x,b.y,b.w,b.h);ctx.shadowBlur=0;
        }
        // Lives
        ctx.fillStyle='#ff3b30';ctx.font='12px sans-serif';ctx.textAlign='right';
        ctx.fillText('LIVES: '+lives,W-20,H-10);ctx.textAlign='left';
      } else { drawGameOver('GAME OVER','CLICK TO RESTART'); }
      drawParticles(dt);drawHUD();endShake(didShake);
      loopId=requestAnimationFrame(loop);
    }
    initLevel();lastT=performance.now();loop(lastT);
</script></body></html>`
};

// ─── Genre Properties Matrix ─────────────────────────────────────────────────

const GENRE_PROPERTIES = {
  runner: {
    category: 'action',
    titlePrefixes: ['Cyber','Vector','Grid','Void','Hyper','Shadow','Flux','Apex'],
    titleSuffixes: ['Runner','Dash','Escape','Slide','Evasion','Chaser','Sprint','Surge'],
    colors: ['#00f3ff','#00ff7f','#af52de','#5ac8fa'],
    descriptions: [
      'Dodge lethal obstacles at breakneck speed in this neon-drenched reflex runner.',
      'Navigate a glowing cyber corridor — one mistake and the system crashes.',
      'Push your reflexes to the limit dodging cascading threats at light speed.'
    ]
  },
  tapper: {
    category: 'arcade',
    titlePrefixes: ['Neon','Pulse','Beat','Rhythm','Sync','Echo','Flux','Holo'],
    titleSuffixes: ['Tapper','Pulse','Overdrive','Match','Synapse','Circle','Burst','Cascade'],
    colors: ['#ff007f','#00ff7f','#ff9500','#af52de'],
    descriptions: [
      'Tap shrinking neon rings with precision timing. Build combos for explosive scores.',
      'A rhythm-reflex hybrid — sync your taps to the cascading glow targets.',
      'Lightning reflexes required. Tap before the rings collapse and the system overloads.'
    ]
  },
  racer: {
    category: 'racing',
    titlePrefixes: ['Retro','Cyber','Drift','Aero','Horizon','Infinity','Nitro','Turbo'],
    titleSuffixes: ['Rider','Drifter','Racer','Velocity','Highway','Tunnel','Blitz','Rush'],
    colors: ['#00f3ff','#ff9500','#ff007f','#ffcc00'],
    descriptions: [
      'Weave through incoming traffic in a glowing neon tunnel at impossible speed.',
      'Pilot your craft through cascading obstacles. How far can you drift?',
      'High-velocity tunnel racing — dodge, weave, survive.'
    ]
  },
  matcher: {
    category: 'puzzle',
    titlePrefixes: ['Grid','Quantum','Vector','Hexa','Matrix','Data','Logic','Bit'],
    titleSuffixes: ['Matcher','Fusion','Combiner','Connect','Grid','Blocks','Merge','Stack'],
    colors: ['#ffcc00','#00ff7f','#af52de','#00f3ff'],
    descriptions: [
      'Slide and merge glowing tiles in this addictive 2048-style cyberpunk puzzler.',
      'Combine data blocks to reach higher values. Strategy meets neon aesthetics.',
      'A mesmerizing merge puzzle — plan each swipe to maximize your score.'
    ]
  },
  shooter: {
    category: 'arcade',
    titlePrefixes: ['Star','Nova','Plasma','Ion','Photon','Quasar','Blaster','Particle'],
    titleSuffixes: ['Assault','Storm','Strike','Barrage','Rain','Fury','Blitz','Core'],
    colors: ['#00f3ff','#ff3b30','#ff9500','#00ff7f'],
    descriptions: [
      'Blast waves of alien threats in this vertical shoot-em-up with auto-fire.',
      'Defend the frontier — incoming hostiles require precision elimination.',
      'A relentless space shooter with escalating difficulty and neon firepower.'
    ]
  },
  climber: {
    category: 'action',
    titlePrefixes: ['Sky','Cloud','Tower','Peak','Summit','Altitude','Rise','Apex'],
    titleSuffixes: ['Climber','Ascent','Jump','Leap','Hop','Rise','Boost','Scale'],
    colors: ['#5ac8fa','#00ff7f','#af52de','#ff007f'],
    descriptions: [
      'Leap from platform to platform, climbing ever higher into the neon sky.',
      'A vertical platformer where every jump counts. How high can you reach?',
      'Ascend the infinite tower — miss a platform and plummet into the void.'
    ]
  },
  snake: {
    category: 'arcade',
    titlePrefixes: ['Neon','Cyber','Data','Grid','Pixel','Vector','Glow','Circuit'],
    titleSuffixes: ['Snake','Worm','Trail','Path','Serpent','Coil','Chain','Link'],
    colors: ['#00ff7f','#00f3ff','#af52de','#ffcc00'],
    descriptions: [
      'Guide a growing neon serpent through the grid. Eat data, avoid yourself.',
      'Classic snake reimagined with glowing cyberpunk aesthetics and wrap-around mechanics.',
      'Collect glowing orbs to grow your trail. One self-collision ends everything.'
    ]
  },
  breakout: {
    category: 'arcade',
    titlePrefixes: ['Prism','Shatter','Neon','Block','Pixel','Laser','Grid','Arc'],
    titleSuffixes: ['Breaker','Smash','Crush','Blast','Strike','Break','Demolish','Burst'],
    colors: ['#ff007f','#00f3ff','#ffcc00','#ff9500'],
    descriptions: [
      'Smash through colorful brick walls with precision paddle control and a bouncing energy ball.',
      'A classic brick breaker with neon visuals, particle explosions, and escalating challenge.',
      'Break every block to advance. 3 lives, infinite bricks, pure arcade bliss.'
    ]
  }
};

const creators = ['Apex Systems','Pixel Forge','Ghost Networks','Retro Synapse','Quantum Byte','Vector Wheels','Grandmaster AI','Neon Labs','Circuit Core'];

// ─── Seeded PRNG for deterministic builds ────────────────────────────────────
function mulberry32(seed) {
  return function() {
    let t = seed += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/**
 * Main Build Pipeline
 */
function build() {
  const rng = mulberry32(42); // Deterministic seed

  // Premium flagship & hand-crafted titles (pre-registered)
  const finalGamesDb = [
    {
      id: "cyber-drifter-2099",
      title: "Cyber Drifter 2099",
      category: "racing",
      creator: "Antigravity Premium",
      description: "Speed through high-octane pseudo-3D curves under neon cyberpunk skyscrapers. Avoid structural hazards, steer past competitor vehicles, and drift on dynamic curves using real generated sprites and scrolling city parallax backgrounds!",
      thumbnail: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=400&q=80",
      tags: ["Drifting","Pseudo-3D","Outrun","Racing","Parallax"],
      src: "/games/active/cyber-drifter-2099/index.html"
    },
    {
      id: "neon-knight",
      title: "Neon Knight: Grid Quest",
      category: "action",
      creator: "Antigravity Premium",
      description: "An action-packed futuristic platformer featuring a cybernetic knight. Jump over spiked hazards, collect gold data-chips, and use a sword attack with neon particle trails to delete hovering hover drones!",
      thumbnail: "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=400&q=80",
      tags: ["Platformer","Sword","Adventure","Action","Drones"],
      src: "/games/active/neon-knight/index.html"
    },
    {
      id: "cosmic-swarm",
      title: "Cosmic Swarm: Defender",
      category: "arcade",
      creator: "Antigravity Premium",
      description: "A vertical-scrolling tactical space shooter. Navigate a cyber fighter ship, dodge bio-mechanical insectoid alien fire, and harvest glowing energy cores to unlock Double Lasers, Plasma Shields, and Exploding Rockets!",
      thumbnail: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80",
      tags: ["Shooter","Space","Upgrades","Rockets","Shields"],
      src: "/games/active/cosmic-swarm/index.html"
    },
    {
      id: "laser-path",
      title: "Laser Path",
      category: "puzzle",
      creator: "Antigravity Core",
      description: "An addictive, research-baked physics slinger puzzle. Draw glowing vector elastic bridges to guide an energy sphere. Snapping bridges trigger shock ripple cascades and gravity shifts!",
      thumbnail: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=400&q=80",
      tags: ["Physics","Slinger","Drawing","Puzzle","High-Retention"],
      src: "/games/active/laser-path/index.html"
    },
    {
      id: "grid-overload",
      title: "Grid Overload",
      category: "action",
      creator: "Antigravity Core",
      description: "A high-octane twin-stick survivors roguelike arena. Dodge swarms of virus bugs, harvest glowing green XP gems, level up, and dynamically choose lethal weapon mutators like Orbital Shield and Laser Whip!",
      thumbnail: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=400&q=80",
      tags: ["Roguelike","Survival","Shooter","Mutators","Adrenaline"],
      src: "/games/active/grid-overload/index.html"
    },
    {
      id: 'galaxy-dash',
      title: 'Galaxy Dash',
      category: 'action',
      creator: 'Nexora Labs',
      description: 'Pilot an agile cyber-cruiser through an intense, shifting neon asteroid belt. Dodge laser blockades, grab power cells, and survive in space.',
      thumbnail: 'https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=400&q=80',
      tags: ['Space','Arcade','Fast-Paced'],
      src: '/games/active/galaxy-dash/index.html'
    },
    {
      id: 'neon-racer',
      title: 'Neon Racer',
      category: 'racing',
      creator: 'Apex Systems',
      description: 'Speed through cyber-grid highways under towering glass skyscrapers. Outrun challenger bots in high-speed, futuristic retro drift racing.',
      thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=400&q=80',
      tags: ['Drifting','Retro-Future','Speed'],
      src: '/games/active/neon-racer/index.html'
    },
    {
      id: 'retro-blocks',
      title: 'Retro Blocks',
      category: 'puzzle',
      creator: 'Pixel Forge',
      description: 'Solve neon grid puzzles by matching glowing cyan tetromino shapes. Clear rows and trigger massive light explosions in a futuristic tetris layout.',
      thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=400&q=80',
      tags: ['Matching','Blocks','Mind-Game'],
      src: '/games/active/retro-blocks/index.html'
    },
    {
      id: 'cyber-runner',
      title: 'Cyber Runner',
      category: 'action',
      creator: 'Ghost Networks',
      description: 'Dash, jump, and slide along rooftops in an endless cyberpunk sky-city. Avoid static security barriers and collect system integrity files.',
      thumbnail: 'https://images.unsplash.com/photo-1563089145-599997674d42?auto=format&fit=crop&w=400&q=80',
      tags: ['Platformer','Parkour','Survival'],
      src: '/games/active/cyber-runner/index.html'
    },
    {
      id: 'neon-chess',
      title: 'Neon Chess',
      category: 'puzzle',
      creator: 'Grandmaster AI',
      description: 'Experience the classic game of strategy fully re-imagined with glowing cyber pieces, holographic boards, and responsive AI adversaries.',
      thumbnail: 'https://images.unsplash.com/photo-1529699211952-734e80c4d42b?auto=format&fit=crop&w=400&q=80',
      tags: ['Board','Strategic','Classic'],
      src: '/games/active/neon-chess/index.html'
    },
    {
      id: 'cyber-drift',
      title: 'Cyber Drift',
      category: 'racing',
      creator: 'Vector Wheels',
      description: 'Perform extreme drift maneuvers on glowing neon loops suspended over deep blue obsidian horizons. Beat the speed records.',
      thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=400&q=80',
      tags: ['Drifting','Loops','Hologram'],
      src: '/games/active/cyber-drift/index.html'
    },
    {
      id: 'grid-shooter',
      title: 'Grid Shooter',
      category: 'arcade',
      creator: 'Retro Synapse',
      description: 'Blast waves of neon red bugs in a high-octane twin-stick space shooter layout. Gather shields and scale weapon lasers.',
      thumbnail: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=400&q=80',
      tags: ['Shooter','Wave-Defense','Sci-Fi'],
      src: '/games/active/grid-shooter/index.html'
    },
    {
      id: 'void-ping',
      title: 'Void Ping',
      category: 'arcade',
      creator: 'Quantum Byte',
      description: 'An elegant cybernetic re-imagination of classic arcade table tennis. Play against smart physics engines with bending cyan ball trails.',
      thumbnail: 'https://images.unsplash.com/photo-1544652478-6653e09f18a2?auto=format&fit=crop&w=400&q=80',
      tags: ['Paddle','Retro','Physics'],
      src: '/games/active/void-ping/index.html'
    },
    {
      id: 'floppy-league-x',
      title: 'Floppy League X',
      category: 'action',
      creator: 'Antigravity Core',
      description: 'Fly a glowing neon cruiser through scrolling, highly dangerous laser blockades. Features flawless physics gravity and adrenaline-inducing near-miss multipliers.',
      thumbnail: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=400&q=80',
      tags: ['Physics','Flawless','Adrenaline','Near-Miss'],
      src: '/games/active/floppy-league-x/index.html'
    },
    {
      id: 'neon-pulse',
      title: 'Neon Pulse',
      category: 'arcade',
      creator: 'Antigravity Core',
      description: 'A glowing, high-contrast Cyberpunk rhythm/reflex game. Tap circular target nodes the exact millisecond expanding cyber-concentric rings overlap. Programmatic retro sound chords.',
      thumbnail: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=400&q=80',
      tags: ['Rhythm','Cyberpunk','Reflex','Synth'],
      src: '/games/active/neon-pulse/index.html'
    },
    {
      id: 'neon-fusion',
      title: 'Neon Fusion',
      category: 'puzzle',
      creator: 'Antigravity Core',
      description: 'An addictive subatomic drop-and-merge physics puzzle. Drop quarks, hadrons, and electrons to merge them into larger elements. Double-click to trigger the Gravity EMP Well and pull matching particles together for massive chain reaction cascades!',
      thumbnail: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80',
      tags: ['Puzzle','Merge','Suika','Physics','Adrenaline'],
      src: '/games/active/neon-fusion/index.html'
    }
  ];

  // Build missing HTML for any pre-registered games without physical files
  finalGamesDb.forEach(game => {
    const gameFolderPath = path.join(GAMES_DIR, game.id);
    const htmlPath = path.join(gameFolderPath, 'index.html');
    if (!fs.existsSync(htmlPath)) {
      console.log(`[Factory] Compiling physical file for: ${game.id}`);
      let arch = 'runner';
      if (game.category === 'arcade') arch = 'tapper';
      else if (game.category === 'racing') arch = 'racer';
      else if (game.category === 'puzzle') arch = 'matcher';
      const props = GENRE_PROPERTIES[arch];
      const color = props.colors[Math.floor(rng() * props.colors.length)];
      const htmlCode = TEMPLATES[arch](game.title, color);
      if (!fs.existsSync(gameFolderPath)) fs.mkdirSync(gameFolderPath, { recursive: true });
      fs.writeFileSync(htmlPath, htmlCode, 'utf8');
    }
  });

  const targetScale = 130;
  const initialRegisteredCount = finalGamesDb.length;
  const remainingCount = targetScale - initialRegisteredCount;

  const stockThumbnails = [
    'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1563089145-599997674d42?auto=format&fit=crop&w=400&q=80'
  ];

  const archetypeKeys = Object.keys(TEMPLATES);
  const usedIds = new Set(finalGamesDb.map(g => g.id));

  for (let i = 1; i <= remainingCount; i++) {
    // Distribute evenly across 8 archetypes, then randomize
    const archIdx = i <= archetypeKeys.length ? (i - 1) % archetypeKeys.length : Math.floor(rng() * archetypeKeys.length);
    const selectedArch = archetypeKeys[archIdx];
    const props = GENRE_PROPERTIES[selectedArch];

    const prefix = props.titlePrefixes[Math.floor(rng() * props.titlePrefixes.length)];
    const suffix = props.titleSuffixes[Math.floor(rng() * props.titleSuffixes.length)];
    const title = `${prefix} ${suffix} ${i}`;
    let id = `${prefix.toLowerCase()}-${suffix.toLowerCase()}-${i}`;

    // Ensure unique ID
    while (usedIds.has(id)) id += 'x';
    usedIds.add(id);

    const color = props.colors[Math.floor(rng() * props.colors.length)];
    const creator = creators[Math.floor(rng() * creators.length)];
    const thumbnail = stockThumbnails[Math.floor(rng() * stockThumbnails.length)];
    const description = props.descriptions[Math.floor(rng() * props.descriptions.length)];
    const tags = [prefix, suffix, 'Futuristic', 'High-FPS'];

    const htmlCode = TEMPLATES[selectedArch](title, color);

    const gameFolderPath = path.join(GAMES_DIR, id);
    if (!fs.existsSync(gameFolderPath)) fs.mkdirSync(gameFolderPath, { recursive: true });
    fs.writeFileSync(path.join(gameFolderPath, 'index.html'), htmlCode, 'utf8');

    finalGamesDb.push({
      id, title,
      category: props.category,
      creator, description, thumbnail, tags,
      src: `/games/active/${id}/index.html`
    });
  }

  // Write central games-db.js
  const dbFileContent = `/**
 * Nexora Core Games Database
 * Static metadata registry for platform catalog matching and SEO indices.
 * Procedurally generated by the Automated Game Factory Engine v2.0.
 */

export const GAMES_DATABASE = ${JSON.stringify(finalGamesDb, null, 2)};

/**
 * Utility: Resolves active category listing details
 */
export function getCategoryDetails(catId) {
  const mapping = {
    arcade: { title: 'Arcade Arena', description: 'Retro classics re-imagined with glowing trails, neon grids, and intense mechanics.' },
    action: { title: 'Tactical Action', description: 'Reflex testing sci-fi platformers, dodging lasers, and high-speed parkour.' },
    puzzle: { title: 'Grid Puzzles', description: 'Mind-bending blocks, matching layouts, and futuristic strategy boards.' },
    racing: { title: 'Cyber Racing', description: 'Slipstream drifts, neon loops, and high-velocity challenges suspended in space.' }
  };
  return mapping[catId] || { title: 'Unknown Category', description: 'Explore games.' };
}
`;

  fs.writeFileSync(GAMES_DB_PATH, dbFileContent, 'utf8');

  console.log(`[Nexora Factory v2.0] ✅ Generated ${remainingCount} games across ${archetypeKeys.length} archetypes.`);
  console.log(`[Nexora Factory v2.0] 📦 Total catalog: ${finalGamesDb.length} active titles.`);
  console.log(`[Nexora Factory v2.0] 🎮 Archetypes: ${archetypeKeys.join(', ')}`);
}

// Execute
build();
