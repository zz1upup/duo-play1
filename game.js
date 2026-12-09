
/* =====================================
   DUO PLAY V10.0
   游戏大厅 / 50款游戏 / 收藏 / 战绩 / 在线井字棋
===================================== */

const SUPABASE_URL = "https://qqdgamrffgoeffcmgyin.supabase.co";
const SUPABASE_KEY = localStorage.getItem("duo_supabase_key") || "";

const $ = id => document.getElementById(id);

const gameList = [
  ["井字棋","♟️","棋类","tic"],
  ["五子棋","⚫","棋类","gomoku"],
  ["四子棋","🔴","棋类","connect"],
  ["国际象棋","♞","棋类","quick"],
  ["中国象棋","🏮","棋类","quick"],
  ["黑白棋","⚪","棋类","quick"],
  ["跳棋","🔵","棋类","quick"],
  ["围棋入门","⚫","棋类","quick"],

  ["记忆翻牌","🃏","益智","memory"],
  ["数字华容道","🔢","益智","quick"],
  ["数独竞速","🧩","益智","quick"],
  ["猜数字","🎯","益智","guess"],
  ["2048对战","🔳","益智","quick"],
  ["连连看","🀄","益智","memory"],
  ["扫雷竞速","💣","益智","quick"],

  ["反应速度","⚡","反应","reaction"],
  ["颜色挑战","🎨","反应","reaction"],
  ["快速点击","👆","反应","click"],
  ["打字竞速","⌨️","反应","typing"],
  ["眼疾手快","👀","反应","reaction"],

  ["石头剪刀布","✊","竞技","rps"],
  ["乒乓球","🏓","竞技","score"],
  ["桌球","🎱","竞技","score"],
  ["弹球","🏀","竞技","score"],
  ["贪吃蛇对战","🐍","竞技","quick"],
  ["飞机躲避","✈️","竞技","reaction"],

  ["画画猜词","✏️","休闲","quick"],
  ["你画我猜","🖍️","休闲","quick"],
  ["猜谜语","💡","休闲","quiz"],
  ["单词挑战","🔤","休闲","typing"],
  ["数学竞速","➗","休闲","math"],

  ["海战棋","🚢","策略","quick"],
  ["井字连线","❎","策略","tic"],
  ["五子连珠","🔵","策略","gomoku"],
  ["坦克对战","🛡️","策略","score"],
  ["迷宫竞速","🌀","策略","reaction"],

  ["骰子大战","🎲","趣味","dice"],
  ["幸运转盘","🎡","趣味","dice"],
  ["数字比大小","🔢","趣味","guess"],
  ["真假判断","🤔","趣味","quiz"],
  ["记忆顺序","🧠","趣味","memory"],

  ["跳跃挑战","🦘","动作","reaction"],
  ["躲避障碍","🚧","动作","reaction"],
  ["接金币","🪙","动作","click"],
  ["打砖块","🧱","动作","click"],
  ["双人赛车","🏎️","动作","score"],
  ["射击靶场","🎯","动作","click"]
].map((g,i)=>({
  id:i+1,
  name:g[0],
  icon:g[1],
  category:g[2],
  type:g[3]
}));

let activeCategory = "全部";
let searchText = "";
let currentGame = null;
let soundOn = true;
let roomChannel = null;
let roomCode = "";
let mySymbol = "X";
let onlineBoard = Array(9).fill("");
let onlineTurn = "X";
let onlineOver = false;

let stats = JSON.parse(localStorage.getItem("duo_stats") || '{"played":0,"wins":0}');
let favorites = JSON.parse(localStorage.getItem("duo_favorites") || "[]");

function saveStats(){
  localStorage.setItem("duo_stats",JSON.stringify(stats));
  $("played-count").textContent = stats.played;
  $("win-count").textContent = stats.wins;
}

function toast(message){
  const el=$("toast");
  el.textContent=message;
  el.classList.add("show");
  clearTimeout(window.duoToastTimer);
  window.duoToastTimer=setTimeout(()=>el.classList.remove("show"),2300);
}

function renderGames(){
  const grid=$("game-grid");
  if(!grid)return;

  let list=gameList.filter(g=>{
    const categoryOK=activeCategory==="全部" ||
      (activeCategory==="收藏" ? favorites.includes(g.id) : g.category===activeCategory);
    const searchOK=g.name.toLowerCase().includes(searchText.toLowerCase());
    return categoryOK&&searchOK;
  });

  $("result-count").textContent=list.length+" 款游戏";

  if(!list.length){
    grid.innerHTML='<div class="empty-state">没有找到游戏，换个关键词试试。</div>';
    return;
  }

  grid.innerHTML=list.map(g=>`
    <article class="game-card">
      <button class="favorite ${favorites.includes(g.id)?"active":""}"
        data-fav="${g.id}" aria-label="收藏">
        ${favorites.includes(g.id)?"♥":"♡"}
      </button>
      <div class="game-art">${g.icon}</div>
      <h3 class="game-name">${g.name}</h3>
      <div class="game-meta">${g.category} · 双人挑战</div>
      <span class="play-tag">DUO PLAY</span>
      <button class="game-action" data-play="${g.id}">开始游戏 →</button>
    </article>
  `).join("");

  grid.querySelectorAll("[data-play]").forEach(btn=>{
    btn.addEventListener("click",()=>openGame(Number(btn.dataset.play)));
  });

  grid.querySelectorAll("[data-fav]").forEach(btn=>{
    btn.addEventListener("click",()=>{
      const id=Number(btn.dataset.fav);
      favorites=favorites.includes(id)
        ? favorites.filter(x=>x!==id)
        : [...favorites,id];
      localStorage.setItem("duo_favorites",JSON.stringify(favorites));
      renderGames();
      toast(favorites.includes(id)?"已加入收藏":"已取消收藏");
    });
  });
}

function setCategory(category){
  activeCategory=category;
  document.querySelectorAll(".category").forEach(btn=>{
    btn.classList.toggle("active",btn.dataset.category===category);
  });
  renderGames();
}

document.querySelectorAll(".category").forEach(btn=>{
  btn.addEventListener("click",()=>setCategory(btn.dataset.category));
});

$("search").addEventListener("input",e=>{
  searchText=e.target.value.trim();
  renderGames();
});

function openModal(){
  $("game-modal").classList.add("show");
  $("game-modal").setAttribute("aria-hidden","false");
}

function closeModal(){
  $("game-modal").classList.remove("show");
  $("game-modal").setAttribute("aria-hidden","true");
  if(roomChannel){
    roomChannel.unsubscribe();
    roomChannel=null;
  }
}

$("close-modal").addEventListener("click",closeModal);
$("game-modal").addEventListener("click",e=>{
  if(e.target===$("game-modal"))closeModal();
});

function gameHeader(game,subtitle="双人游戏"){
  return `
    <div class="eyebrow">DUO PLAY GAME</div>
    <h2>${game.icon} ${game.name}</h2>
    <p class="game-meta">${subtitle}</p>
  `;
}

function openGame(id){
  const game=gameList.find(g=>g.id===id);
  if(!game)return;
  currentGame=game;
  openModal();

  if(game.type==="tic")return renderTic(game);
  if(game.type==="gomoku")return renderGomoku(game);
  if(game.type==="memory")return renderMemory(game);
  if(game.type==="guess")return renderGuess(game);
  if(game.type==="rps")return renderRPS(game);
  if(game.type==="reaction")return renderReaction(game);
  if(game.type==="click")return renderClick(game);
  if(game.type==="typing")return renderTyping(game);
  if(game.type==="math")return renderMath(game);
  if(game.type==="dice")return renderDice(game);
  if(game.type==="quiz")return renderQuiz(game);
  if(game.type==="connect")return renderConnect(game);
  if(game.type==="score")return renderScore(game);
  renderReaction(game);
}

function finishGame(win){
  stats.played++;
  if(win)stats.wins++;
  saveStats();
}

function gameButton(text,fn){
  return `<button class="action-btn" id="game-action">${text}</button>`;
}

/* 井字棋 */

function renderTic(game){
  let board=Array(9).fill("");
  let turn="X";
  let over=false;

  function draw(message="轮到 X"){
    $("game-content").innerHTML=`
      ${gameHeader(game,"两人轮流下棋")}
      <div class="game-status">${message}</div>
      <div class="game-board" style="grid-template-columns:repeat(3,1fr)">
        ${board.map((v,i)=>`<button class="cell" data-cell="${i}">${v}</button>`).join("")}
      </div>
      <div class="game-control">${gameButton("重新开始",start)}</div>
    `;
    document.querySelectorAll("[data-cell]").forEach(b=>{
      b.addEventListener("click",()=>move(Number(b.dataset.cell)));
    });
  }

  function winner(){
    const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    return lines.find(line=>board[line[0]]&&line.every(i=>board[i]===board[line[0]]));
  }

  function move(i){
    if(over||board[i])return;
    board[i]=turn;
    const win=winner();
    if(win){
      over=true;
      draw(turn+" 获胜！");
      finishGame(turn==="X");
      return;
    }
    if(board.every(Boolean)){
      over=true;
      draw("平局！");
      finishGame(false);
      return;
    }
    turn=turn==="X"?"O":"X";
    draw("轮到 "+turn);
  }

  function start(){
    board=Array(9).fill("");
    turn="X";
    over=false;
    draw();
  }
  start();
}

/* 五子棋 */

function renderGomoku(game){
  let board=Array(225).fill("");
  let turn="●";
  let over=false;

  function draw(message="黑棋先手"){
    $("game-content").innerHTML=`
      ${gameHeader(game,"15×15 五子棋 · 两人轮流")}
      <div class="game-status">${message}</div>
      <div class="game-board" style="grid-template-columns:repeat(15,minmax(0,1fr));gap:2px">
        ${board.map((v,i)=>`<button data-g="${i}" style="aspect-ratio:1;border:0;border-radius:50%;background:${v==="●"?"#111":v==="○"?"#eee":"#b99b70"};min-width:0;padding:0"></button>`).join("")}
      </div>
      <div class="game-control">${gameButton("重新开始",start)}</div>
    `;
    document.querySelectorAll("[data-g]").forEach(b=>b.addEventListener("click",()=>move(+b.dataset.g)));
  }

  function check(i){
    const x=i%15,y=Math.floor(i/15);
    for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
      let count=1;
      for(const sign of [-1,1]){
        let a=x+dx*sign,b=y+dy*sign;
        while(a>=0&&a<15&&b>=0&&b<15&&board[b*15+a]===turn){
          count++;a+=dx*sign;b+=dy*sign;
        }
      }
      if(count>=5)return true;
    }
    return false;
  }

  function move(i){
    if(over||board[i])return;
    board[i]=turn;
    if(check(i)){
      over=true;
      draw(turn+" 获胜！");
      finishGame(turn==="●");
      return;
    }
    turn=turn==="●"?"○":"●";
    draw("轮到 "+turn);
  }

  function start(){
    board=Array(225).fill("");
    turn="●";over=false;draw();
  }
  start();
}

/* 记忆翻牌 */

function renderMemory(game){
  let values=[];
  let opened=[];
  let matched=[];
  let moves=0;

  function start(){
    values=["🍎","🍌","🍇","🍓","🍒","🍉","🍎","🍌","🍇","🍓","🍒","🍉"]
      .sort(()=>Math.random()-.5);
    opened=[];matched=[];moves=0;draw();
  }

  function draw(){
    $("game-content").innerHTML=`
      ${gameHeader(game,"找出所有相同的图案")}
      <div class="game-status">翻牌次数：${moves} · 已配对：${matched.length/2}/6</div>
      <div class="game-board" style="grid-template-columns:repeat(3,1fr)">
        ${values.map((v,i)=>`<button class="cell" data-m="${i}">${matched.includes(i)||opened.includes(i)?v:"❔"}</button>`).join("")}
      </div>
      <div class="game-control">${gameButton("重新开始",start)}</div>
    `;
    document.querySelectorAll("[data-m]").forEach(b=>b.addEventListener("click",()=>flip(+b.dataset.m)));
  }

  function flip(i){
    if(opened.length>=2||opened.includes(i)||matched.includes(i))return;
    opened.push(i);
    if(opened.length===2){
      moves++;
      if(values[opened[0]]===values[opened[1]]){
        matched.push(...opened);opened=[];
        if(matched.length===12){
          draw("恭喜！全部配对成功！");
          finishGame(true);
          return;
        }
        draw();
      }else{
        draw();
        setTimeout(()=>{opened=[];draw();},700);
      }
    }else draw();
  }
  start();
}

/* 猜数字 */

function renderGuess(game){
  let answer=Math.floor(Math.random()*100)+1;
  let attempts=0;
  $("game-content").innerHTML=`
    ${gameHeader(game,"猜出 1 到 100 的数字")}
    <div class="game-status" id="guess-status">数字已经生成，开始猜吧！</div>
    <input id="guess-input" type="number" min="1" max="100" placeholder="输入数字"
      style="width:100%;padding:14px;margin-top:15px;border-radius:12px;background:#252c43;color:white;border:1px solid #555">
    <div class="game-control"><button class="action-btn" id="guess-submit">提交答案</button><button class="action-btn" id="guess-reset">重新开始</button></div>
  `;
  $("guess-submit").onclick=()=>{
    const n=Number($("guess-input").value);
    if(!n||n<1||n>100)return toast("请输入1到100之间的数字");
    attempts++;
    if(n===answer){
      $("guess-status").textContent="猜对了！一共用了 "+attempts+" 次。";
      finishGame(true);
    }else $("guess-status").textContent=n<answer?"太小了，再大一点！":"太大了，再小一点！";
  };
  $("guess-reset").onclick=()=>renderGuess(game);
}

/* 石头剪刀布 */

function renderRPS(game){
  let score=0;
  let other=0;
  const choices=["石头","剪刀","布"];
  const icons=["✊","✌️","✋"];

  $("game-content").innerHTML=`
    ${gameHeader(game,"选择你的出拳")}
    <div class="game-status" id="rps-status">你和电脑进行5轮挑战</div>
    <h3 id="rps-score" style="text-align:center">你 0 : 0 对手</h3>
    <div class="game-control">
      ${choices.map((c,i)=>`<button class="action-btn" data-rps="${i}" style="font-size:23px">${icons[i]}<br>${c}</button>`).join("")}
    </div>
    <div class="game-control">${gameButton("重新开始",()=>renderRPS(game))}</div>
  `;

  let rounds=0;
  document.querySelectorAll("[data-rps]").forEach(b=>{
    b.onclick=()=>{
      if(rounds>=5)return;
      const a=Number(b.dataset.rps);
      const c=Math.floor(Math.random()*3);
      rounds++;
      let result=a===c?"平局":(a-c+3)%3===1?"你赢了":"对手赢了";
      if(result==="你赢了")score++;
      if(result==="对手赢了")other++;
      $("rps-status").textContent="你出"+choices[a]+"，对手出"+choices[c]+"："+result;
      $("rps-score").textContent=`你 ${score} : ${other} 对手`;
      if(rounds===5){
        $("rps-status").textContent=score>other?"你赢得本场挑战！":score===other?"本场平局！":"对手获胜！";
        finishGame(score>other);
      }
    };
  });
}

/* 反应挑战 */

function renderReaction(game){
  let started=false;
  let ready=false;
  let startTime=0;
  let timer=null;

  $("game-content").innerHTML=`
    ${gameHeader(game,"等待绿色信号，出现后立即点击")}
    <button id="reaction-pad" style="width:100%;height:210px;border:0;border-radius:20px;background:#343b53;font-size:23px;font-weight:900;margin:15px 0">点击开始</button>
    <div class="game-status" id="reaction-result">准备好了吗？</div>
  `;

  $("reaction-pad").onclick=()=>{
    const pad=$("reaction-pad");
    if(!started){
      started=true;ready=false;
      pad.textContent="等待绿色信号……";
      pad.style.background="#a14c67";
      $("reaction-result").textContent="不要提前点击！";
      timer=setTimeout(()=>{
        ready=true;startTime=Date.now();
        pad.textContent="现在点击！";
        pad.style.background="#218b69";
      },1000+Math.random()*3000);
      return;
    }
    if(!ready){
      clearTimeout(timer);
      started=false;
      pad.textContent="太早了！再试一次";
      $("reaction-result").textContent="抢跑了，重新开始吧。";
      pad.style.background="#a14c67";
      return;
    }
    const ms=Date.now()-startTime;
    started=false;ready=false;
    pad.textContent="再来一次";
    pad.style.background="#343b53";
    $("reaction-result").textContent="你的反应时间："+ms+" 毫秒";
    finishGame(ms<350);
  };
}

/* 点击挑战 */

function renderClick(game){
  let count=0;
  let time=10;
  let running=false;
  let interval=null;

  $("game-content").innerHTML=`
    ${gameHeader(game,"10秒内尽可能多点击")}
    <div class="game-status" id="click-time">剩余时间：10秒</div>
    <button id="click-pad" style="width:100%;height:190px;border:0;border-radius:20px;background:linear-gradient(135deg,#7058d8,#b65da9);font-size:35px;font-weight:900;margin:15px 0">开始</button>
    <h2 style="text-align:center" id="click-count">0</h2>
  `;

  $("click-pad").onclick=()=>{
    if(!running){
      count=0;time=10;running=true;
      $("click-pad").textContent="点击！";
      interval=setInterval(()=>{
        time--;
        $("click-time").textContent="剩余时间："+time+"秒";
        if(time<=0){
          clearInterval(interval);running=false;
          $("click-pad").textContent="再玩一次";
          finishGame(count>=30);
          toast("本轮点击："+count+" 次");
        }
      },1000);
    }else{
      count++;
      $("click-count").textContent=count;
    }
  };
}

/* 打字挑战 */

function renderTyping(game){
  const words=["apple","friend","happy","game","hello","water","music","today","smile","play"];
  const word=words[Math.floor(Math.random()*words.length)];
  $("game-content").innerHTML=`
    ${gameHeader(game,"正确输入下面的英文单词")}
    <h1 style="text-align:center;font-size:42px;color:#c4aaff">${word}</h1>
    <input id="typing-input" placeholder="输入英文单词" autocapitalize="off"
      style="width:100%;padding:14px;border-radius:12px;background:#252c43;color:white;border:1px solid #555">
    <div class="game-control"><button id="typing-submit" class="action-btn">提交</button></div>
    <div id="typing-result" class="game-status">准备开始</div>
  `;
  $("typing-submit").onclick=()=>{
    const ok=$("typing-input").value.trim().toLowerCase()===word;
    $("typing-result").textContent=ok?"正确！挑战成功！":"不正确，再试一次。";
    if(ok)finishGame(true);
  };
}

/* 数学竞速 */

function renderMath(game){
  const a=Math.floor(Math.random()*30)+1;
  const b=Math.floor(Math.random()*30)+1;
  const answer=a+b;
  $("game-content").innerHTML=`
    ${gameHeader(game,"计算下面的数学题")}
    <h1 style="text-align:center;font-size:44px">${a} + ${b} = ?</h1>
    <input id="math-input" type="number" placeholder="输入答案"
      style="width:100%;padding:14px;border-radius:12px;background:#252c43;color:white;border:1px solid #555">
    <div class="game-control"><button class="action-btn" id="math-submit">提交答案</button></div>
    <div class="game-status" id="math-result">答对即可过关</div>
  `;
  $("math-submit").onclick=()=>{
    const ok=Number($("math-input").value)===answer;
    $("math-result").textContent=ok?"回答正确！":"再算一次吧。";
    if(ok)finishGame(true);
  };
}

/* 骰子大战 */

function renderDice(game){
  $("game-content").innerHTML=`
    ${gameHeader(game,"双方各掷一次骰子")}
    <div style="display:flex;justify-content:space-around;text-align:center;margin:30px 0">
      <div><h3>你</h3><div id="dice-a" style="font-size:65px">🎲</div></div>
      <div><h3>对手</h3><div id="dice-b" style="font-size:65px">🎲</div></div>
    </div>
    <div id="dice-result" class="game-status">点击下方按钮开始</div>
    <div class="game-control"><button class="action-btn" id="dice-roll">掷骰子</button></div>
  `;
  $("dice-roll").onclick=()=>{
    const a=Math.ceil(Math.random()*6);
    const b=Math.ceil(Math.random()*6);
    $("dice-a").textContent=["⚀","⚁","⚂","⚃","⚄","⚅"][a-1];
    $("dice-b").textContent=["⚀","⚁","⚂","⚃","⚄","⚅"][b-1];
    $("dice-result").textContent=a>b?"你赢了！":a===b?"平局！":"对手赢了！";
    finishGame(a>b);
  };
}

/* 猜谜语 */

function renderQuiz(game){
  const questions=[
    ["什么东西越洗越脏？","水"],
    ["什么门永远关不上？","球门"],
    ["什么东西有头无脚？","针"],
    ["什么东西天天走，却永远走不到？","时间"]
  ];
  const q=questions[Math.floor(Math.random()*questions.length)];
  $("game-content").innerHTML=`
    ${gameHeader(game,"猜谜语")}
    <h3 style="text-align:center;margin:30px 0">${q[0]}</h3>
    <input id="quiz-input" placeholder="输入你的答案"
      style="width:100%;padding:14px;border-radius:12px;background:#252c43;color:white;border:1px solid #555">
    <div class="game-control"><button class="action-btn" id="quiz-submit">提交</button></div>
    <div class="game-status" id="quiz-result">猜猜看！</div>
  `;
  $("quiz-submit").onclick=()=>{
    const ok=$("quiz-input").value.trim()===q[1];
    $("quiz-result").textContent=ok?"回答正确！":"答案不对，再想想。";
    if(ok)finishGame(true);
  };
}

/* 四子棋 */

function renderConnect(game){
  let board=Array(42).fill("");
  let turn="🔴";
  let over=false;

  function draw(message="红方先手"){
    $("game-content").innerHTML=`
      ${gameHeader(game,"把四个棋子连成一条线")}
      <div class="game-status">${message}</div>
      <div class="game-board" style="grid-template-columns:repeat(7,1fr);gap:4px">
        ${board.map((v,i)=>`<button data-c="${i}" class="cell" style="background:#273d68;border-radius:50%;font-size:19px">${v||" "}</button>`).join("")}
      </div>
      <div class="game-control">${gameButton("重新开始",start)}</div>
    `;
    document.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>drop(+b.dataset.c));
  }

  function drop(col){
    if(over)return;
    let row=-1;
    for(let r=5;r>=0;r--){
      if(!board[r*7+col]){row=r;break;}
    }
    if(row<0)return;
    const i=row*7+col;
    board[i]=turn;
    if(check(row,col)){
      over=true;draw(turn+" 获胜！");
      finishGame(turn==="🔴");return;
    }
    if(board.every(Boolean)){over=true;draw("平局！");return;}
    turn=turn==="🔴"?"🟡":"🔴";
    draw("轮到 "+turn);
  }

  function check(r,c){
    for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
      let n=1;
      for(const s of [-1,1]){
        let y=r+dr*s,x=c+dc*s;
        while(y>=0&&y<6&&x>=0&&x<7&&board[y*7+x]===turn){
          n++;y+=dr*s;x+=dc*s;
        }
      }
      if(n>=4)return true;
    }
    return false;
  }

  function start(){board=Array(42).fill("");turn="🔴";over=false;draw();}
  start();
}

/* 其他挑战类游戏 */

function renderScore(game){
  let a=0,b=0,round=0;
  $("game-content").innerHTML=`
    ${gameHeader(game,"双方轮流点击，进行10轮挑战")}
    <div class="game-status" id="score-round">第1轮 · 轮到玩家1</div>
    <div style="display:flex;justify-content:space-around;margin:25px 0;text-align:center">
      <div><h3>玩家1</h3><h1 id="score-a">0</h1><button class="action-btn" id="score-hit-a">得分</button></div>
      <div><h3>玩家2</h3><h1 id="score-b">0</h1><button class="action-btn" id="score-hit-b">得分</button></div>
    </div>
    <div class="game-control"><button class="action-btn" id="score-reset">重新开始</button></div>
  `;

  function hit(player){
    if(round>=10)return;
    if(player===1)a++;else b++;
    round++;
    $("score-a").textContent=a;
    $("score-b").textContent=b;
    if(round>=10){
      $("score-round").textContent=a>b?"玩家1获胜！":a===b?"平局！":"玩家2获胜！";
      finishGame(a>b);
    }else $("score-round").textContent="第"+(round+1)+"轮 · "+(round%2===0?"玩家1":"玩家2");
  }
  $("score-hit-a").onclick=()=>hit(1);
  $("score-hit-b").onclick=()=>hit(2);
  $("score-reset").onclick=()=>renderScore(game);
}

/* 好友和在线功能 */

function getSupabase(){
  if(!window.supabase){
    toast("网络加载失败，请刷新页面");
    return null;
  }
  let key=localStorage.getItem("duo_supabase_key");
  if(!key){
    key=prompt("请输入你之前复制的 Supabase Publishable Key：");
    if(!key)return null;
    localStorage.setItem("duo_supabase_key",key.trim());
  }
  try{
    return window.supabase.createClient(SUPABASE_URL,key.trim());
  }catch(e){
    toast("密钥格式有误，请重新填写");
    return null;
  }
}

async function onlineTic(mode,code){
  const client=getSupabase();
  if(!client)return;

  roomCode=code||Math.random().toString(36).slice(2,8).toUpperCase();
  mySymbol=mode==="create"?"X":"O";
  onlineBoard=Array(9).fill("");
  onlineTurn="X";
  onlineOver=false;

  $("game-content").innerHTML=`
    ${gameHeader({name:"在线井字棋",icon:"🌐"},"异地好友实时对战")}
    <div class="game-status">房间号：<strong>${roomCode}</strong><br>把房间号发给好友，让好友加入。</div>
    <div class="game-board" id="online-board" style="grid-template-columns:repeat(3,1fr)">
      ${onlineBoard.map((v,i)=>`<button class="cell" data-online="${i}"></button>`).join("")}
    </div>
    <div class="game-status" id="online-status">你是 ${mySymbol}，等待对手加入。</div>
    <div class="game-control">
      <button class="action-btn" id="copy-room">复制房间号</button>
      <button class="action-btn" id="online-reset">重新开始</button>
    </div>
  `;

  $("copy-room").onclick=()=>{
    if(navigator.clipboard){
      navigator.clipboard.writeText(roomCode).then(()=>toast("房间号已复制"));
    }else toast("房间号："+roomCode);
  };

  roomChannel=client.channel("duoplay-room-"+roomCode,{
    config:{broadcast:{self:false}}
  });

  roomChannel.on("broadcast",{event:"state"},({payload})=>{
    if(!payload)return;
    onlineBoard=payload.board;
    onlineTurn=payload.turn;
    onlineOver=payload.over;
    drawOnline(payload.message||"对战进行中");
  });

  roomChannel.on("broadcast",{event:"hello"},()=>{
    $("online-status").textContent="好友已加入！开始对战。";
  });

  roomChannel.subscribe(async status=>{
    if(status==="SUBSCRIBED"){
      if(mode==="join"){
        await roomChannel.send({type:"broadcast",event:"hello",payload:{joined:true}});
      }else{
        $("online-status").textContent="房间已创建，等待好友加入。";
      }
    }
  });

  function drawOnline(message){
    $("online-status").textContent=message+" · 当前回合："+onlineTurn;
    document.querySelectorAll("[data-online]").forEach(b=>{
      const i=Number(b.dataset.online);
      b.textContent=onlineBoard[i];
    });
  }

  async function sendState(message){
    await roomChannel.send({
      type:"broadcast",
      event:"state",
      payload:{board:onlineBoard,turn:onlineTurn,over:onlineOver,message}
    });
  }

  document.querySelectorAll("[data-online]").forEach(b=>{
    b.onclick=async()=>{
      const i=Number(b.dataset.online);
      if(onlineOver||onlineBoard[i]||onlineTurn!==mySymbol)return;
      onlineBoard[i]=mySymbol;
      const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      const won=lines.some(line=>line.every(x=>onlineBoard[x]===mySymbol));
      onlineOver=won||onlineBoard.every(Boolean);
      const message=won?mySymbol+" 获胜！":onlineOver?"平局！":"等待对方落子";
      if(!onlineOver)onlineTurn=mySymbol==="X"?"O":"X";
      drawOnline(message);
      await sendState(message);
      if(onlineOver)finishGame(won);
    };
  });

  $("online-reset").onclick=async()=>{
    if(mySymbol!=="X")return toast("请房主重新开始");
    onlineBoard=Array(9).fill("");
    onlineTurn="X";
    onlineOver=false;
    drawOnline("新一局开始");
    await sendState("新一局开始");
  };
}

function showFriends(){
  openModal();
  $("game-content").innerHTML=`
    ${gameHeader({name:"好友对战",icon:"👥"},"邀请朋友，异地一起玩")}
    <div class="game-status">在线井字棋支持创建房间和加入房间。</div>
    <div class="game-control">
      <button class="action-btn" id="create-room">创建房间</button>
      <button class="action-btn" id="join-room">加入房间</button>
    </div>
  `;
  $("create-room").onclick=()=>onlineTic("create");
  $("join-room").onclick=()=>{
    const code=prompt("请输入好友发给你的房间号：");
    if(code)onlineTic("join",code.trim().toUpperCase());
  };
}

$("friends-nav").onclick=showFriends;

$("invite-button").onclick=shareGame;
$("banner-invite").onclick=shareGame;

async function shareGame(){
  const url=location.href.split("?")[0];
  const data={title:"DUO PLAY 双人游戏",text:"来和我一起玩双人小游戏！",url};
  if(navigator.share){
    try{await navigator.share(data);}catch(e){}
  }else{
    try{
      await navigator.clipboard.writeText(url);
      toast("游戏链接已复制，发给好友即可");
    }catch(e){
      prompt("复制下面的游戏链接",url);
    }
  }
}

/* 我的页面 */

function showProfile(){
  openModal();
  $("game-content").innerHTML=`
    ${gameHeader({name:"我的 DUO PLAY",icon:"👤"},"个人游戏数据")}
    <div class="stats-strip">
      <div><strong>${stats.played}</strong><span>对战次数</span></div>
      <div><strong>${stats.wins}</strong><span>胜利次数</span></div>
      <div><strong>${favorites.length}</strong><span>收藏游戏</span></div>
    </div>
    <div class="game-control">
      <button class="action-btn" id="profile-share">分享游戏</button>
      <button class="action-btn" id="profile-key">设置联机密钥</button>
    </div>
    <div class="game-status">DUO PLAY V10.0 · 游戏数据保存在当前设备。</div>
  `;
  $("profile-share").onclick=shareGame;
  $("profile-key").onclick=()=>{
    const key=prompt("请输入 Supabase Publishable Key：");
    if(key){
      localStorage.setItem("duo_supabase_key",key.trim());
      toast("密钥已保存在当前设备");
    }
  };
}

$("profile-nav").onclick=showProfile;

$("favorites-nav").onclick=()=>{
  activeCategory="收藏";
  document.querySelectorAll(".category").forEach(b=>b.classList.remove("active"));
  closeModal();
  renderGames();
  toast("正在显示收藏游戏");
};

$("home-nav").onclick=()=>{
  activeCategory="全部";
  document.querySelectorAll(".category").forEach(b=>{
    b.classList.toggle("active",b.dataset.category==="全部");
  });
  closeModal();
  renderGames();
  window.scrollTo({top:0,behavior:"smooth"});
};

/* 音效开关 */

$("sound-toggle").onclick=()=>{
  soundOn=!soundOn;
  $("sound-toggle").textContent=soundOn?"🔊":"🔇";
  toast(soundOn?"音效已开启":"音效已关闭");
};

/* 初始化 */

$("total-games").textContent=gameList.length;
saveStats();
renderGames();

/* 支持通过分享链接打开房间 */
const params=new URLSearchParams(location.search);
if(params.get("room")){
  setTimeout(()=>onlineTic("join",params.get("room").toUpperCase()),500);
}
