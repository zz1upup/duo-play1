
const games = [
  ["五子棋","♟️","棋类"],["象棋","🏯","棋类"],
  ["国际象棋","♜","棋类"],["围棋","⚫","棋类"],
  ["跳棋","🔵","棋类"],["军棋","🎖️","棋类"],
  ["黑白棋","⚪","棋类"],["井字棋","❎","棋类"],
  ["四子棋","🔴","棋类"],["六子棋","♟","棋类"],

  ["手速挑战","⚡","反应"],["颜色反应","🎨","反应"],
  ["数字记忆","🔢","反应"],["打地鼠","🐹","反应"],
  ["快速点击","👆","反应"],["找不同","🔍","反应"],
  ["眼力挑战","👀","反应"],["反应测试","⏱️","反应"],
  ["记忆翻牌","🃏","反应"],["真假判断","❓","反应"],

  ["双人桌球","🎱","运动"],["双人冰球","🏒","运动"],
  ["乒乓球","🏓","运动"],["保龄球","🎳","运动"],
  ["弹球","🟣","运动"],["投篮比赛","🏀","运动"],
  ["射箭比赛","🏹","运动"],["高尔夫","⛳","运动"],
  ["赛车竞速","🏎️","运动"],["平衡挑战","🤹","运动"],

  ["数独竞速","🔢","益智"],["连连看","🔗","益智"],
  ["消消乐","💎","益智"],["拼图比赛","🧩","益智"],
  ["数字2048","🔲","益智"],["迷宫挑战","🌀","益智"],
  ["华容道","🚗","益智"],["记忆配对","🧠","益智"],
  ["图形拼接","🔷","益智"],["找规律","🔮","益智"],

  ["石头剪刀布","✊","趣味"],["双人贪吃蛇","🐍","趣味"],
  ["坦克对战","🛡️","趣味"],["飞机大战","✈️","趣味"],
  ["迷你足球","⚽","趣味"],["迷你篮球","🏀","趣味"],
  ["弹射对战","🎯","趣味"],["躲避球","🔵","趣味"],
  ["跳跃竞速","🦘","趣味"],["生存挑战","🔥","趣味"]
];

const playable = ["五子棋","井字棋","猜拳","数字记忆","反应测试"];
let currentCategory = "全部";
let currentSearch = "";
let favorites = JSON.parse(localStorage.getItem("duo-favorites") || "[]");

const grid = document.getElementById("game-grid");
const count = document.getElementById("result-count");
const modal = document.getElementById("game-modal");
const content = document.getElementById("game-content");

function renderGames() {
  let list = games.map((g,i)=>({name:g[0],emoji:g[1],category:g[2],id:i}));

  if(currentCategory === "收藏") {
    list = list.filter(g=>favorites.includes(g.name));
  } else if(currentCategory !== "全部") {
    list = list.filter(g=>g.category === currentCategory);
  }

  if(currentSearch) {
    list = list.filter(g=>g.name.includes(currentSearch));
  }

  count.textContent = list.length + " 款游戏";

  grid.innerHTML = list.map(g=>`
    <div class="game-card" onclick="openGame('${g.name}')">
      <button class="favorite ${favorites.includes(g.name)?"on":""}"
        onclick="toggleFavorite(event,'${g.name}')">
        ${favorites.includes(g.name)?"♥":"♡"}
      </button>
      <div class="game-art">${g.emoji}</div>
      <div class="game-name">${g.name}</div>
      <div class="game-meta">${g.category} · 双人挑战</div>
      <span class="play-tag">${playable.includes(g.name)?"立即体验":"即将开放"}</span>
    </div>
  `).join("");

  if(!list.length) grid.innerHTML='<p style="color:#aaa">没有找到游戏</p>';
}

function toggleFavorite(event,name) {
  event.stopPropagation();
  if(favorites.includes(name)) {
    favorites = favorites.filter(x=>x!==name);
  } else {
    favorites.push(name);
  }
  localStorage.setItem("duo-favorites",JSON.stringify(favorites));
  renderGames();
}

document.getElementById("search").addEventListener("input",e=>{
  currentSearch=e.target.value.trim();
  renderGames();
});

document.querySelectorAll(".category").forEach(btn=>{
  btn.addEventListener("click",()=>{
    document.querySelectorAll(".category").forEach(b=>b.classList.remove("active"));
    btn.classList.add("active");
    currentCategory=btn.dataset.category;
    renderGames();
  });
});

function openGame(name) {
  modal.classList.add("show");
  if(name==="井字棋") return ticTacToe();
  if(name==="猜拳") return rockPaperScissors();
  if(name==="数字记忆") return numberMemory();
  if(name==="反应测试") return reactionGame();
  if(name==="五子棋") return gomoku();

  content.innerHTML=`
    <div style="text-align:center;padding:30px 0">
      <div style="font-size:55px">🎮</div>
      <h2>${name}</h2>
      <p style="color:#aaa">这款游戏正在开发中。</p>
      <p style="color:#aaa;font-size:12px">我们会逐步开放50款游戏。</p>
    </div>`;
}

document.getElementById("close-modal").onclick=()=>modal.classList.remove("show");
modal.addEventListener("click",e=>{
  if(e.target===modal) modal.classList.remove("show");
});

function ticTacToe() {
  let board=Array(9).fill("");
  let player="X", finished=false;

  content.innerHTML=`
    <h2 style="text-align:center">❎ 井字棋</h2>
    <p id="status" style="text-align:center;color:#c2b2ff">玩家 X 的回合</p>
    <div class="game-board" id="board">
      ${board.map((_,i)=>`<button class="cell" data-i="${i}"></button>`).join("")}
    </div>
    <div style="text-align:center"><button class="game-action" id="restart">重新开始</button></div>
    <p style="text-align:center;color:#aaa;font-size:11px">两位玩家轮流操作同一部手机</p>`;

  function check() {
    const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    return lines.find(line=>board[line[0]]&&board[line[0]]===board[line[1]]&&board[line[1]]===board[line[2]]);
  }

  function update() {
    document.querySelectorAll(".cell").forEach((b,i)=>b.textContent=board[i]);
    const win=check();
    if(win) {
      finished=true;
      document.getElementById("status").textContent="🎉 玩家 "+player+" 获胜！";
    } else if(board.every(Boolean)) {
      finished=true;
      document.getElementById("status").textContent="平局！";
    } else {
      document.getElementById("status").textContent="玩家 "+player+" 的回合";
    }
  }

  document.querySelectorAll(".cell").forEach(btn=>{
    btn.onclick=()=>{
      const i=Number(btn.dataset.i);
      if(finished||board[i]) return;
      board[i]=player;
      update();
      if(!finished) player=player==="X"?"O":"X";
      if(!finished) document.getElementById("status").textContent="玩家 "+player+" 的回合";
    };
  });

  document.getElementById("restart").onclick=ticTacToe;
}

function rockPaperScissors() {
  let score=[0,0];
  const choices=["✊","✌️","🖐️"];
  let turn=0, first=-1;

  function draw() {
    content.innerHTML=`
      <h2 style="text-align:center">✊ 石头剪刀布</h2>
      <p style="text-align:center;color:#c2b2ff">玩家1：${score[0]}分　玩家2：${score[1]}分</p>
      <h3 style="text-align:center">${turn===0?"玩家1请选择":"玩家2请选择"}</h3>
      <div style="display:flex;justify-content:center;gap:12px;margin:25px 0">
        ${choices.map((c,i)=>`<button class="game-action" style="font-size:35px" data-choice="${i}">${c}</button>`).join("")}
      </div>
      <p id="rps-result" style="text-align:center;color:#ddd">双方轮流选择，看看谁赢！</p>
      <div style="text-align:center"><button class="game-action" id="reset-rps">重新开始</button></div>`;

    document.querySelectorAll("[data-choice]").forEach(btn=>{
      btn.onclick=()=>{
        const choice=Number(btn.dataset.choice);
        if(turn===0) {
          first=choice;
          turn=1;
          draw();
          document.getElementById("rps-result").textContent="玩家1已选择，请玩家2选择";
        } else {
          const result=(choice-first+3)%3;
          if(result===1) score[0]++;
          if(result===2) score[1]++;
          const msg=result===0?"平局！":result===1?"玩家1获胜！":"玩家2获胜！";
          document.getElementById("rps-result").textContent=
            `${choices[first]} VS ${choices[choice]}：${msg}`;
          turn=0;
          first=-1;
          setTimeout(()=>draw(),1300);
        }
      };
    });
    document.getElementById("reset-rps").onclick=()=>{
      score=[0,0];turn=0;first=-1;draw();
    };
  }
  draw();
}

function numberMemory() {
  const number=String(Math.floor(100+Math.random()*900));
  content.innerHTML=`
    <h2 style="text-align:center">🔢 数字记忆</h2>
    <p style="text-align:center;color:#aaa">记住数字，然后输入它！</p>
    <h1 id="memory-number" style="text-align:center;font-size:50px;letter-spacing:12px">${number}</h1>
    <div style="text-align:center">
      <input id="memory-input" placeholder="输入刚才的数字" inputmode="numeric"
       style="padding:13px;border-radius:10px;border:1px solid #555;background:#302c4c;color:white;width:80%">
      <p id="memory-result"></p>
      <button class="game-action" id="memory-check">确认</button>
      <button class="game-action" id="memory-next">再来一次</button>
    </div>`;
  setTimeout(()=>{
    const el=document.getElementById("memory-number");
    if(el) el.textContent="???";
  },2500);
  document.getElementById("memory-check").onclick=()=>{
    const answer=document.getElementById("memory-input").value;
    document.getElementById("memory-result").textContent=
      answer===number?"🎉 回答正确！":"正确答案是 "+number;
  };
  document.getElementById("memory-next").onclick=numberMemory;
}

function reactionGame() {
  let start=0, active=false;
  content.innerHTML=`
    <h2 style="text-align:center">⚡ 反应测试</h2>
    <p style="text-align:center;color:#aaa">等待绿色出现后，尽快点击！</p>
    <button id="reaction-area" style="width:100%;height:210px;border:0;border-radius:18px;background:#7041a0;color:white;font-size:23px;font-weight:bold">
      点击开始
    </button>
    <p id="reaction-result" style="text-align:center"></p>`;
  const area=document.getElementById("reaction-area");
  area.onclick=()=>{
    if(!active) {
      active=true;
      area.textContent="等待绿色...";
      area.style.background="#9a354f";
      setTimeout(()=>{
        if(!active) return;
        start=performance.now();
        area.textContent="现在点击！";
        area.style.background="#20a66a";
      },1200+Math.random()*2500);
    } else if(start) {
      const ms=Math.round(performance.now()-start);
      active=false;start=0;
      area.textContent="再试一次";
      area.style.background="#7041a0";
      document.getElementById("reaction-result").textContent="你的反应时间："+ms+" 毫秒";
    }
  };
}

function gomoku() {
  let board=Array(225).fill(0), turn=1, done=false;
  content.innerHTML=`
    <h2 style="text-align:center">⚫ 五子棋</h2>
    <p id="gomoku-status" style="text-align:center;color:#c2b2ff">黑棋先行</p>
    <div id="gomoku-board" style="display:grid;grid-template-columns:repeat(15,1fr);gap:1px;background:#8b704d;padding:5px;border-radius:8px;touch-action:manipulation">
      ${board.map((_,i)=>`<button data-pos="${i}" style="padding:0;aspect-ratio:1;border:0;background:#d9b77e;color:#222;font-size:clamp(8px,3vw,17px)"></button>`).join("")}
    </div>
    <div style="text-align:center"><button class="game-action" id="gomoku-reset">重新开始</button></div>
    <p style="text-align:center;color:#aaa;font-size:11px">黑白双方轮流落子，先连成五子获胜。</p>`;

  function wins(i) {
    const x=i%15,y=Math.floor(i/15);
    for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]) {
      let n=1;
      for(const d of [-1,1]) {
        let a=x,b=y;
        while(true) {
          a+=dx*d;b+=dy*d;
          if(a<0||a>=15||b<0||b>=15||board[b*15+a]!==turn) break;
          n++;
        }
      }
      if(n>=5) return true;
    }
    return false;
  }

  document.querySelectorAll("[data-pos]").forEach(btn=>{
    btn.onclick=()=>{
      const i=Number(btn.dataset.pos);
      if(done||board[i]) return;
      board[i]=turn;
      btn.textContent=turn===1?"●":"○";
      btn.style.color=turn===1?"#171717":"#fff";
      if(wins(i)) {
        done=true;
        document.getElementById("gomoku-status").textContent=(turn===1?"黑棋":"白棋")+"获胜！";
      } else if(board.every(Boolean)) {
        done=true;
        document.getElementById("gomoku-status").textContent="平局！";
      } else {
        turn=3-turn;
        document.getElementById("gomoku-status").textContent=turn===1?"黑棋回合":"白棋回合";
      }
    };
  });
  document.getElementById("gomoku-reset").onclick=gomoku;
}

document.getElementById("invite-button").onclick=async()=>{
  const data={title:"DUO PLAY 双人游戏乐园",text:"来和我一起玩50款双人小游戏！",url:location.href};
  if(navigator.share) {
    try { await navigator.share(data); } catch(e) {}
  } else {
    alert("请复制当前网页地址分享给好友。");
  }
};

document.getElementById("friends-nav").onclick=()=>{
  alert("好友房间功能正在开发，后续接入实时联机。");
};
document.getElementById("profile-nav").onclick=()=>{
  alert("个人中心正在开发。");
};

renderGames();
