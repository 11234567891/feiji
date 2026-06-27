// main.js - 简单的 HTML5 Canvas 飞机大战实现
(function(){
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  // DOM
  const startBtn = document.getElementById('startBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const scoreEl = document.getElementById('score');

  // game state
  let images = {};
  let keys = {};
  let bullets = [];
  let enemies = [];
  let boss = null;
  let running = false;
  let paused = false;
  let score = 0;
  let lastEnemySpawn = 0;
  let lastTime = 0;

  const loadImage = (path)=>{
    const img = new Image(); img.src = path; return img;
  };

  function loadAssets(){
    images.player = loadImage('images/player.svg');
    images.enemy = loadImage('images/enemy.svg');
    images.boss = loadImage('images/boss.svg');
    images.bullet = loadImage('images/bullet.svg');
  }

  class Player{
    constructor(){
      this.w = 48; this.h = 48; this.x = (W-this.w)/2; this.y = H - this.h - 10; this.speed = 5; this.cooldown = 0;
    }
    move(){
      if(keys['ArrowLeft'] || keys['a']) this.x -= this.speed;
      if(keys['ArrowRight'] || keys['d']) this.x += this.speed;
      this.x = Math.max(0, Math.min(W-this.w, this.x));
      if(this.cooldown>0) this.cooldown--;
    }
    shoot(){
      if(this.cooldown===0){
        bullets.push(new Bullet(this.x+this.w/2-4, this.y-8, -8));
        this.cooldown = 12; // fire rate
      }
    }
    draw(){
      ctx.drawImage(images.player, this.x, this.y, this.w, this.h);
    }
  }

  class Bullet{
    constructor(x,y,vy){ this.x=x; this.y=y; this.vy=vy; this.w=8; this.h=16 }
    update(){ this.y += this.vy }
    draw(){ ctx.drawImage(images.bullet, this.x, this.y, this.w, this.h) }
    offscreen(){ return this.y < -20 || this.y>H+20 }
  }

  class Enemy{
    constructor(x,y,vy=2,w=40,h=28){ this.x=x; this.y=y; this.vy=vy; this.w=w; this.h=h; this.hp=1 }
    update(){ this.y += this.vy }
    draw(){ ctx.drawImage(images.enemy, this.x, this.y, this.w, this.h) }
    offscreen(){ return this.y>H+50 }
  }

  class Boss{
    constructor(){ this.w = 140; this.h = 60; this.x=(W-this.w)/2; this.y = -this.h; this.vy=0.6; this.hp = 20 }
    update(){ if(this.y < 40) this.y += this.vy; /* simple movement */ this.x += Math.sin(Date.now()/800)*0.6 }
    draw(){ ctx.drawImage(images.boss, this.x, this.y, this.w, this.h) }
    hitBox(){ return {x:this.x,y:this.y,w:this.w,h:this.h} }
  }

  const player = new Player();

  function rectsIntersect(a,b){
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function spawnEnemy(){
    const x = Math.random()*(W-48);
    enemies.push(new Enemy(x, -30, 1+Math.random()*1.8, 48, 34));
  }

  function update(dt){
    if(!running || paused) return;
    player.move();
    if(keys[' ']) player.shoot();

    bullets.forEach(b=>b.update());
    enemies.forEach(e=>e.update());
    if(boss) boss.update();

    // bullet collisions
    for(let i=bullets.length-1;i>=0;i--){
      const b = bullets[i];
      // enemies
      for(let j=enemies.length-1;j>=0;j--){
        const e = enemies[j];
        if(rectsIntersect({x:b.x,y:b.y,w:b.w,h:b.h},{x:e.x,y:e.y,w:e.w,h:e.h} )){
          bullets.splice(i,1); enemies.splice(j,1); score += 10; break;
        }
      }
      // boss
      if(boss && rectsIntersect({x:b.x,y:b.y,w:b.w,h:b.h},{x:boss.x,y:boss.y,w:boss.w,h:boss.h} )){
        bullets.splice(i,1); boss.hp--; if(boss.hp<=0){ boss=null; score += 500 };
      }
    }

    // enemies hit player
    for(let i=enemies.length-1;i>=0;i--){
      const e = enemies[i];
      if(rectsIntersect({x:player.x,y:player.y,w:player.w,h:player.h},{x:e.x,y:e.y,w:e.w,h:e.h})){
        endGame(); return;
      }
    }
    if(boss && rectsIntersect({x:player.x,y:player.y,w:player.w,h:player.h},{x:boss.x,y:boss.y,w:boss.w,h:boss.h})){ endGame(); return; }

    // cleanup
    bullets = bullets.filter(b=>!b.offscreen());
    enemies = enemies.filter(e=>!e.offscreen());

    // spawn logic
    lastEnemySpawn += dt;
    if(lastEnemySpawn > 800){ spawnEnemy(); lastEnemySpawn = 0 }

    // boss spawn
    if(!boss && score >= 200){ boss = new Boss(); }

    scoreEl.textContent = '得分: ' + score;
  }

  function draw(){
    ctx.clearRect(0,0,W,H);
    // background subtle starfield
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    for(let i=0;i<3;i++){ ctx.fillRect(Math.random()*W, Math.random()*H, 1,1) }

    player.draw();
    bullets.forEach(b=>b.draw());
    enemies.forEach(e=>e.draw());
    if(boss) boss.draw();

    if(!running){ ctx.fillStyle='rgba(0,0,0,0.6)'; ctx.fillRect(0,0,W,H); ctx.fillStyle='#fff'; ctx.font='20px sans-serif'; ctx.fillText('点击 开始 按钮开始游戏', W/2-120, H/2); }
    if(paused){ ctx.fillStyle='rgba(0,0,0,0.4)'; ctx.fillRect(0,0,W,H); ctx.fillStyle='#fff'; ctx.font='24px sans-serif'; ctx.fillText('暂停中', W/2-40, H/2); }
  }

  function loop(ts){
    if(!lastTime) lastTime = ts; const dt = ts - lastTime; lastTime = ts;
    update(dt); draw();
    requestAnimationFrame(loop);
  }

  function startGame(){
    // reset
    bullets = []; enemies = []; boss = null; score = 0; player.x = (W-player.w)/2; running = true; paused = false; lastEnemySpawn = 0; lastTime = 0;
  }

  function endGame(){ running = false; paused = false; alert('游戏结束! 得分: '+score); }

  // input
  window.addEventListener('keydown', (e)=>{ keys[e.key] = true; if(e.key === ' '){ e.preventDefault(); } });
  window.addEventListener('keyup', (e)=>{ keys[e.key] = false; });

  startBtn.addEventListener('click', ()=>{ if(!running) startGame(); else { running=true; paused=false } });
  pauseBtn.addEventListener('click', ()=>{ if(!running) return; paused = !paused });

  loadAssets();
  requestAnimationFrame(loop);
})();
