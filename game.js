
/* DUO PLAY V4.0 在线双人房间 */
(() => {
  const SUPABASE_URL = "https://qqdgamrffgoeffcmgyin.supabase.co";
const SUPABASE_KEY = "sb_publishable__b276AhtoYYNuoNxoa--Gg_jh-p6tbw";

  const old = document.getElementById("duo-online-panel");
  if (old) old.remove();

  const style = document.createElement("style");
  style.textContent = `
    #duo-online-btn {
      position:fixed;right:18px;bottom:90px;z-index:9998;
      border:0;border-radius:30px;padding:14px 20px;
      background:#6558f5;color:white;font-size:15px;
      box-shadow:0 5px 20px #0003;
    }
    #duo-online-panel {
      position:fixed;inset:0;z-index:9999;
      background:#10121bea;display:none;overflow:auto;
      color:white;padding:25px 18px;
      font-family:Arial,sans-serif;
    }
    #duo-online-panel .duo-box {
      max-width:440px;margin:35px auto;
      background:#202333;border-radius:22px;padding:22px;
    }
    #duo-online-panel input {
      box-sizing:border-box;width:100%;padding:14px;
      border:1px solid #555;border-radius:10px;
      background:#151827;color:white;font-size:16px;margin:8px 0;
    }
    #duo-online-panel button {
      border:0;border-radius:10px;padding:13px;
      font-size:15px;cursor:pointer;
    }
    .duo-action {
      width:100%;background:#6558f5;color:white;margin:7px 0;
    }
    .duo-secondary {
      width:100%;background:#393e53;color:white;margin:7px 0;
    }
    #duo-online-board {
      display:grid;grid-template-columns:repeat(3,1fr);
      gap:8px;margin:20px auto;max-width:300px;
    }
    .duo-cell {
      aspect-ratio:1;background:#30364d;color:white;
      font-size:42px;border-radius:12px;
    }
    #duo-online-status {
      text-align:center;color:#b9baff;line-height:1.7;
    }
  `;
  document.head.appendChild(style);

  document.body.insertAdjacentHTML("beforeend", `
    <button id="duo-online-btn">🌐 异地联机</button>
    <div id="duo-online-panel">
      <div class="duo-box">
        <button id="duo-online-close" class="duo-secondary">返回游戏大厅</button>
        <h2>🌐 DUO PLAY 在线房间</h2>
        <p>创建房间邀请朋友，或输入朋友的房间号加入。</p>
        <button id="duo-create" class="duo-action">创建房间</button>
        <input id="duo-room-input" placeholder="输入朋友的房间号">
        <button id="duo-join" class="duo-action">加入房间</button>
        <p id="duo-room-info"></p>
        <p id="duo-online-status">等待连接</p>
        <hr>
        <h3 style="text-align:center">在线井字棋</h3>
        <div id="duo-online-board"></div>
        <p id="duo-turn" style="text-align:center">创建或加入房间后开始</p>
        <button id="duo-reset" class="duo-secondary">重新开始</button>
      </div>
    </div>
  `);

  const panel = document.getElementById("duo-online-panel");
  const status = document.getElementById("duo-online-status");
  const roomInfo = document.getElementById("duo-room-info");
  const turnInfo = document.getElementById("duo-turn");
  const board = document.getElementById("duo-online-board");

  let supabaseClient = null;
  let channel = null;
  let role = "";
  let room = "";
  let game = {
    cells: Array(9).fill(""),
    turn: "X",
    winner: ""
  };

  function loadSDK() {
    return new Promise((resolve, reject) => {
      if (window.supabase) return resolve();

      const script = document.createElement("script");
      script.src =
        "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      script.onload = resolve;
      script.onerror = () => reject(
        new Error("联机组件加载失败，请检查网络")
      );
      document.head.appendChild(script);
    });
  }

  function render() {
    board.innerHTML = "";

    game.cells.forEach((value, index) => {
      const cell = document.createElement("button");
      cell.className = "duo-cell";
      cell.textContent = value;
      cell.onclick = () => play(index);
      board.appendChild(cell);
    });

    if (game.winner) {
      turnInfo.textContent =
        game.winner === "平局" ? "平局！" : game.winner + " 获胜！";
    } else {
      turnInfo.textContent =
        "当前回合：" + game.turn +
        "（你是 " + (role === "host" ? "X" : "O") + "）";
    }
  }

  function checkWinner(cells) {
    const lines = [
      [0,1,2],[3,4,5],[6,7,8],
      [0,3,6],[1,4,7],[2,5,8],
      [0,4,8],[2,4,6]
    ];

    for (const line of lines) {
      const [a,b,c] = line;
      if (cells[a] && cells[a] === cells[b] &&
          cells[a] === cells[c]) return cells[a];
    }

    return cells.every(Boolean) ? "平局" : "";
  }

  async function sendGame() {
    if (!channel) return;

    await channel.send({
      type: "broadcast",
      event: "game_state",
      payload: game
    });
  }

  async function play(index) {
    if (!channel || game.winner || game.cells[index]) return;

    const mySymbol = role === "host" ? "X" : "O";
    if (game.turn !== mySymbol) return;

    game.cells[index] = mySymbol;
    game.winner = checkWinner(game.cells);

    if (!game.winner) {
      game.turn = mySymbol === "X" ? "O" : "X";
    }

    render();
    await sendGame();
  }

  async function connectRoom(roomCode, myRole) {
    try {
      if (SUPABASE_URL.includes("在这里") ||
          SUPABASE_KEY.includes("在这里")) {
        alert("请先填写 Supabase 项目网址和 Publishable key。");
        return;
      }

      status.textContent = "正在连接……";
      role = myRole;
      room = roomCode;

      if (channel) {
        await supabaseClient.removeChannel(channel);
        channel = null;
      }

      await loadSDK();

      supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
      );

      channel = supabaseClient.channel("duoplay-room-" + room, {
        config: {
          broadcast: { self: false }
        }
      });

      channel
        .on("broadcast", { event: "game_state" }, message => {
          if (message.payload) {
            game = message.payload;
            render();
          }
        })
        .on("broadcast", { event: "hello" }, async () => {
          if (role === "host") await sendGame();
        })
        .subscribe(async state => {
          if (state === "SUBSCRIBED") {
            status.textContent = "🟢 已连接，等待好友进入";
            roomInfo.textContent =
              "房间号：" + room + "（点击复制）";
            roomInfo.style.cursor = "pointer";
            roomInfo.onclick = () => {
              if (navigator.clipboard) {
                navigator.clipboard.writeText(room);
                status.textContent = "房间号已复制，发给好友即可";
              }
            };

            if (role === "guest") {
              await channel.send({
                type: "broadcast",
                event: "hello",
                payload: { joined: true }
              });
            }
          } else if (state === "CHANNEL_ERROR" ||
                     state === "TIMED_OUT") {
            status.textContent = "连接失败，请检查项目网址和密钥";
          }
        });

      render();
    } catch (error) {
      status.textContent = "出错：" + error.message;
    }
  }

  document.getElementById("duo-online-btn").onclick = () => {
    panel.style.display = "block";
  };

  document.getElementById("duo-online-close").onclick = () => {
    panel.style.display = "none";
  };

  document.getElementById("duo-create").onclick = () => {
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    const code = Array.from(bytes)
      .map(x => x.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();

    game = {
      cells: Array(9).fill(""),
      turn: "X",
      winner: ""
    };

    connectRoom(code, "host");
  };

  document.getElementById("duo-join").onclick = () => {
    const code = document.getElementById("duo-room-input")
      .value.trim().toUpperCase();

    if (!/^[A-F0-9]{8}$/.test(code)) {
      alert("请输入正确的8位房间号");
      return;
    }

    game = {
      cells: Array(9).fill(""),
      turn: "X",
      winner: ""
    };

    connectRoom(code, "guest");
  };

  document.getElementById("duo-reset").onclick = async () => {
    if (role !== "host") {
      alert("请房主重新开始游戏");
      return;
    }

    game = {
      cells: Array(9).fill(""),
      turn: "X",
      winner: ""
    };

    render();
    await sendGame();
  };
})();

/* DUO PLAY V3.0 - 游戏体验升级 */

const DuoStats = {
  get() {
    try {
      return JSON.parse(localStorage.getItem("duo-stats") || '{"games":0,"wins":0}');
    } catch {
      return {games:0,wins:0};
    }
  },

  save(win=false) {
    const s=this.get();
    s.games++;
    if(win) s.wins++;
    localStorage.setItem("duo-stats",JSON.stringify(s));
  },

  show() {
    const s=this.get();
    alert(
      "DUO PLAY 游戏统计\n\n"+
      "完成对局："+s.games+"\n"+
      "获胜次数："+s.wins
    );
  }
};

/* 游戏音效 */
const DuoSound = {
  play(type="click") {
    try {
      const ctx=new (window.AudioContext||window.webkitAudioContext)();
      const osc=ctx.createOscillator();
      const gain=ctx.createGain();
      const tones={click:440,win:880,lose:220};
      osc.frequency.value=tones[type]||440;
      osc.type="sine";
      gain.gain.setValueAtTime(.08,ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime+.2);
      osc.onended=()=>ctx.close();
    } catch(e) {}
  }
};

/* 全局游戏快捷功能 */
function duoBackToGames() {
  modal.classList.remove("show");
}

function duoShare() {
  if(navigator.share) {
    navigator.share({
      title:"DUO PLAY",
      text:"来和我一起玩双人游戏！",
      url:location.href
    }).catch(()=>{});
  } else {
    alert(location.href);
  }
}

/* 增加统计入口 */
document.getElementById("profile-nav").onclick=()=>{
  DuoStats.show();
};

/* 增加页面返回顶部功能 */
window.addEventListener("keydown",e=>{
  if(e.key==="Escape") duoBackToGames();
});

/* 游戏点击音效 */
document.addEventListener("click",e=>{
  if(e.target.closest(".game-action,.primary-btn,.category")) {
    DuoSound.play("click");
  }
});

/* ==================================
   DUO PLAY V2.0
   50款游戏大厅 + 首批10款双人游戏
   ================================== */

const games = [
["五子棋","⚫","棋类"],["象棋","🏯","棋类"],
["国际象棋","♜","棋类"],["围棋","⚪","棋类"],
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

const playable = [
"五子棋","井字棋","石头剪刀布","四子棋",
"记忆翻牌","反应测试","国际象棋","象棋",
"双人桌球","乒乓球"
];

let category = "全部";
let search = "";
let favorites = JSON.parse(localStorage.getItem("duo-favorites") || "[]");

const grid = document.getElementById("game-grid");
const count = document.getElementById("result-count");
const modal = document.getElementById("game-modal");
const content = document.getElementById("game-content");

function renderGames(){
  let list = games.map(g=>({name:g[0],emoji:g[1],type:g[2]}));

  if(category==="收藏"){
    list=list.filter(g=>favorites.includes(g.name));
  }else if(category!=="全部"){
    list=list.filter(g=>g.type===category);
  }

  if(search){
    list=list.filter(g=>g.name.includes(search));
  }

  count.textContent=list.length+" 款游戏";

  grid.innerHTML=list.map(g=>`
    <div class="game-card" onclick="openGame('${g.name}')">
      <button class="favorite ${favorites.includes(g.name)?"on":""}"
        onclick="toggleFavorite(event,'${g.name}')">
        ${favorites.includes(g.name)?"♥":"♡"}
      </button>
      <div class="game-art">${g.emoji}</div>
      <div class="game-name">${g.name}</div>
      <div class="game-meta">${g.type} · 双人游戏</div>
      <span class="play-tag">
        ${playable.includes(g.name)?"立即开始":"即将开放"}
      </span>
    </div>
  `).join("");

  if(!list.length) grid.innerHTML="<p>没有找到游戏</p>";
}

function toggleFavorite(e,name){
  e.stopPropagation();
  favorites=favorites.includes(name)
    ?favorites.filter(x=>x!==name)
    :[...favorites,name];
  localStorage.setItem("duo-favorites",JSON.stringify(favorites));
  renderGames();
}

document.getElementById("search").addEventListener("input",e=>{
  search=e.target.value.trim();
  renderGames();
});

document.querySelectorAll(".category").forEach(btn=>{
  btn.addEventListener("click",()=>{
    document.querySelectorAll(".category").forEach(b=>b.classList.remove("active"));
    btn.classList.add("active");
    category=btn.dataset.category;
    renderGames();
  });
});

document.getElementById("close-modal").onclick=()=>{
  modal.classList.remove("show");
};

modal.addEventListener("click",e=>{
  if(e.target===modal) modal.classList.remove("show");
});

function openGame(name){
  modal.classList.add("show");

  const map={
    "五子棋":gomoku,
    "井字棋":ticTacToe,
    "石头剪刀布":rps,
    "四子棋":connect4,
    "记忆翻牌":memory,
    "反应测试":reaction,
    "国际象棋":chess,
    "象棋":xiangqi,
    "双人桌球":pool,
    "乒乓球":pingpong
  };

  if(map[name]) map[name]();
  else content.innerHTML=`
    <h2 style="text-align:center">🎮 ${name}</h2>
    <p style="text-align:center;color:#aaa">这款游戏将在后续版本开放。</p>`;
}

function shell(title,description,html){
  content.innerHTML=`
    <h2 style="text-align:center">${title}</h2>
    <p style="text-align:center;color:#aaa;font-size:12px">${description}</p>
    ${html}
  `;
}

function button(text,fn){
  const b=document.createElement("button");
  b.className="game-action";
  b.textContent=text;
  b.onclick=fn;
  return b;
}

function status(text){
  const el=document.getElementById("game-status");
  if(el) el.textContent=text;
}

/* 1. 井字棋 */

function ticTacToe(){
  let board=Array(9).fill("");
  let player="X",done=false;

  shell("❎ 井字棋","玩家1和玩家2轮流落子",`
    <h3 id="game-status" style="text-align:center">玩家1回合</h3>
    <div class="game-board">
      ${board.map((_,i)=>`<button class="cell" data-i="${i}"></button>`).join("")}
    </div>
    <div id="restart" style="text-align:center"></div>
  `);

  const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  function reset(){ticTacToe();}

  document.querySelectorAll(".cell").forEach(b=>{
    b.onclick=()=>{
      const i=Number(b.dataset.i);
      if(done||board[i])return;

      board[i]=player;
      b.textContent=player;
      b.style.color=player==="X"?"#b89aff":"#70d9ff";

      if(wins.some(line=>line.every(x=>board[x]===player))){
        done=true;
        status("🎉 玩家"+(player==="X"?1:2)+"获胜！");
      }else if(board.every(Boolean)){
        done=true;
        status("平局！");
      }else{
        player=player==="X"?"O":"X";
        status("玩家"+(player==="X"?1:2)+"回合");
      }
    };
  });

  document.getElementById("restart").append(button("重新开始",reset));
}

/* 2. 五子棋 */

function gomoku(){
  let board=Array(225).fill(0),turn=1,done=false;

  shell("⚫ 五子棋","黑棋和白棋轮流落子，先连成五子获胜",`
    <h3 id="game-status" style="text-align:center">黑棋先行</h3>
    <div id="gomoku-board" style="display:grid;grid-template-columns:repeat(15,1fr);gap:1px;background:#a58b65;padding:4px">
      ${board.map((_,i)=>`<button data-pos="${i}" style="aspect-ratio:1;min-width:0;padding:0;border:0;background:#dfbd84;color:#111;font-size:clamp(8px,3vw,17px)"></button>`).join("")}
    </div>
    <div id="restart" style="text-align:center"></div>
  `);

  function win(i){
    const x=i%15,y=Math.floor(i/15);
    for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
      let n=1;
      for(const d of [-1,1]){
        let a=x,b=y;
        while(true){
          a+=dx*d;b+=dy*d;
          if(a<0||a>=15||b<0||b>=15||board[b*15+a]!==turn)break;
          n++;
        }
      }
      if(n>=5)return true;
    }
    return false;
  }

  document.querySelectorAll("[data-pos]").forEach(b=>{
    b.onclick=()=>{
      const i=Number(b.dataset.pos);
      if(done||board[i])return;
      board[i]=turn;
      b.textContent=turn===1?"●":"○";
      b.style.color=turn===1?"#111":"#fff";

      if(win(i)){
        done=true;
        status(turn===1?"🎉 黑棋获胜！":"🎉 白棋获胜！");
      }else if(board.every(Boolean)){
        done=true;status("平局！");
      }else{
        turn=3-turn;
        status(turn===1?"黑棋回合":"白棋回合");
      }
    };
  });

  document.getElementById("restart").append(button("重新开始",gomoku));
}

/* 3. 石头剪刀布 */

function rps(){
  let score=[0,0],first=null,turn=0;
  const choices=["✊","✌️","🖐️"];
  const names=["石头","剪刀","布"];

  shell("✊ 石头剪刀布","双方轮流选择，不让对方看到自己的选择",`
    <h3 id="game-status" style="text-align:center">玩家1选择</h3>
    <h2 id="score" style="text-align:center">0 : 0</h2>
    <div id="choices" style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap"></div>
    <p id="rps-result" style="text-align:center"></p>
    <div id="restart" style="text-align:center"></div>
  `);

  function draw(){
    const box=document.getElementById("choices");
    box.innerHTML="";
    choices.forEach((c,i)=>{
      const b=button(c+" "+names[i],()=>choose(i));
      b.style.fontSize="15px";
      box.append(b);
    });
  }

  function choose(i){
    if(turn===0){
      first=i;turn=1;
      status("玩家1已选择，请把手机交给玩家2");
      document.getElementById("choices").innerHTML="";
      document.getElementById("choices").append(button("玩家2准备好了，开始选择",draw));
    }else{
      const result=(i-first+3)%3;
      let msg=result===0?"平局":result===1?"玩家1获胜":"玩家2获胜";
      if(result===1)score[0]++;
      if(result===2)score[1]++;
      document.getElementById("score").textContent=score.join(" : ");
      document.getElementById("rps-result").textContent=
        names[first]+" VS "+names[i]+"，"+msg;
      turn=0;first=null;
      status("下一局：玩家1选择");
      document.getElementById("choices").innerHTML="";
      document.getElementById("choices").append(button("开始下一局",draw));
    }
  }

  draw();
  document.getElementById("restart").append(button("清零比分",rps));
}

/* 4. 四子棋 */

function connect4(){
  let board=Array(42).fill(0),turn=1,done=false;

  shell("🔴 四子棋","选择列，让自己的棋子先连成四个",`
    <h3 id="game-status" style="text-align:center">红棋先行</h3>
    <div id="c4" style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;background:#2458a5;padding:7px;border-radius:12px">
      ${board.map((_,i)=>`<button data-c4="${i}" style="aspect-ratio:1;border:0;border-radius:50%;background:#e8e8f2;padding:0;font-size:20px"></button>`).join("")}
    </div>
    <div id="restart" style="text-align:center"></div>
  `);

  function won(i){
    const x=i%7,y=Math.floor(i/7);
    for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
      let n=1;
      for(const d of [-1,1]){
        let a=x,b=y;
        while(true){
          a+=dx*d;b+=dy*d;
          if(a<0||a>=7||b<0||b>=6||board[b*7+a]!==turn)break;
          n++;
        }
      }
      if(n>=4)return true;
    }
    return false;
  }

  document.querySelectorAll("[data-c4]").forEach(b=>{
    b.onclick=()=>{
      if(done)return;
      const col=Number(b.dataset.c4)%7;
      let row=-1;
      for(let y=5;y>=0;y--){
        if(!board[y*7+col]){row=y;break;}
      }
      if(row<0)return;
      const i=row*7+col;
      board[i]=turn;
      const cell=document.querySelector(`[data-c4="${i}"]`);
      cell.textContent="●";
      cell.style.color=turn===1?"#e83e56":"#f4d94b";

      if(won(i)){
        done=true;status(turn===1?"🎉 红棋获胜！":"🎉 黄棋获胜！");
      }else if(board.every(Boolean)){
        done=true;status("平局！");
      }else{
        turn=3-turn;
        status(turn===1?"红棋回合":"黄棋回合");
      }
    };
  });

  document.getElementById("restart").append(button("重新开始",connect4));
}

/* 5. 记忆翻牌 */

function memory(){
  let cards=[1,1,2,2,3,3,4,4,5,5,6,6];
  cards.sort(()=>Math.random()-.5);
  let opened=[],matched=[],turn=1,score=[0,0],lock=false;

  shell("🃏 记忆翻牌","轮流翻牌，找到相同图案得1分",`
    <h3 id="game-status" style="text-align:center">玩家1回合</h3>
    <p id="memory-score" style="text-align:center">玩家1：0分　玩家2：0分</p>
    <div id="memory-grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:9px">
      ${cards.map((_,i)=>`<button data-card="${i}" style="aspect-ratio:1;border-radius:12px;border:1px solid #ffffff22;background:#51417c;color:white;font-size:28px">?</button>`).join("")}
    </div>
    <div id="restart" style="text-align:center"></div>
  `);

  const symbols=["","🍎","🍋","🍇","🍉","⭐","❤️"];

  function draw(){
    document.querySelectorAll("[data-card]").forEach(b=>{
      const i=Number(b.dataset.card);
      b.textContent=matched.includes(i)||opened.includes(i)?symbols[cards[i]]:"?";
      b.style.background=matched.includes(i)?"#246a54":"#51417c";
    });
  }

  document.querySelectorAll("[data-card]").forEach(b=>{
    b.onclick=()=>{
      const i=Number(b.dataset.card);
      if(lock||matched.includes(i)||opened.includes(i))return;
      opened.push(i);draw();
      if(opened.length===2){
        lock=true;
        const same=cards[opened[0]]===cards[opened[1]];
        setTimeout(()=>{
          if(same){
            matched.push(...opened);
            score[turn-1]++;
          }else{
            turn=3-turn;
          }
          opened=[];lock=false;draw();
          document.getElementById("memory-score").textContent=
            `玩家1：${score[0]}分　玩家2：${score[1]}分`;
          status(matched.length===cards.length
            ?(score[0]===score[1]?"平局！":score[0]>score[1]?"🎉 玩家1获胜！":"🎉 玩家2获胜！")
            :"玩家"+turn+"回合");
        },800);
      }
    };
  });

  document.getElementById("restart").append(button("重新开始",memory));
}

/* 6. 反应测试 */

function reaction(){
  let player=1,times=[null,null],started=0,waiting=false,finished=false,timer=null;

  shell("⚡ 双人反应测试","等待绿色出现，尽快点击。每人测试一次",`
    <h3 id="game-status" style="text-align:center">玩家1准备</h3>
    <button id="reaction-area" style="width:100%;height:190px;border:0;border-radius:18px;background:#7650a5;color:white;font-size:22px">
      点击开始
    </button>
    <p id="reaction-result" style="text-align:center"></p>
    <div id="restart" style="text-align:center"></div>
  `);

  const area=document.getElementById("reaction-area");

  area.onclick=()=>{
    if(finished)return;

    if(!waiting){
      waiting=true;started=0;
      area.style.background="#a83d55";
      area.textContent="等待绿色...";
      status("玩家"+player+"准备...");
      timer=setTimeout(()=>{
        if(!waiting)return;
        started=performance.now();
        area.style.background="#168c58";
        area.textContent="现在点击！";
      },1200+Math.random()*2500);
    }else if(!started){
      clearTimeout(timer);
      waiting=false;
      area.style.background="#7650a5";
      area.textContent="太早了！再试一次";
      status("玩家"+player+"抢跑，请重新开始");
    }else{
      times[player-1]=Math.round(performance.now()-started);
      waiting=false;started=0;
      area.style.background="#7650a5";
      area.textContent="本轮完成";
      if(player===1){
        player=2;
        status("玩家1："+times[0]+"毫秒，请交给玩家2");
        area.textContent="玩家2点击开始";
      }else{
        finished=true;
        const winner=times[0]<times[1]?"玩家1获胜！":times[0]>times[1]?"玩家2获胜！":"平局！";
        document.getElementById("reaction-result").textContent=
          `玩家1：${times[0]}ms　玩家2：${times[1]}ms。${winner}`;
        status("挑战结束！");
      }
    }
  };

  document.getElementById("restart").append(button("重新挑战",reaction));
}

/* 7. 国际象棋移动练习模式 */

function chess(){
  const initial=[
    "♜","♞","♝","♛","♚","♝","♞","♜",
    "♟","♟","♟","♟","♟","♟","♟","♟",
    "","","","","","","","",
    "","","","","","","","",
    "","","","","","","","",
    "","","","","","","","",
    "♙","♙","♙","♙","♙","♙","♙","♙",
    "♖","♘","♗","♕","♔","♗","♘","♖"
  ];
  let board=[...initial],selected=null,turn=1;

  draw();

  function draw(){
    shell("♜ 国际象棋","双人棋子移动练习模式，轮流选择棋子和目标位置",`
      <h3 id="game-status" style="text-align:center">${turn===1?"白棋":"黑棋"}回合</h3>
      <div id="chess-board" style="display:grid;grid-template-columns:repeat(8,1fr);border:3px solid #9e8059">
        ${board.map((p,i)=>`<button data-chess="${i}" style="aspect-ratio:1;border:0;padding:0;background:${(Math.floor(i/8)+i%8)%2===0?"#e9d5af":"#97724f"};color:${i<16?"#171717":"#fff"};font-size:clamp(17px,6vw,31px)">${p}</button>`).join("")}
      </div>
      <p style="text-align:center;color:#aaa;font-size:11px">此版本提供棋子移动练习，尚未实现完整国际象棋规则和将死判定。</p>
      <div id="restart" style="text-align:center"></div>
    `);

    document.querySelectorAll("[data-chess]").forEach(b=>{
      b.onclick=()=>{
        const i=Number(b.dataset.chess);
        if(selected===null){
          if(!board[i])return;
          selected=i;
          status("已选中棋子，请选择目标位置");
        }else{
          if(i===selected){selected=null;draw();return;}
          if(board[i]&&((i<16)===(selected<16))){
            selected=i;status("选择了另一个己方棋子");return;
          }
          board[i]=board[selected];board[selected]="";
          selected=null;turn=3-turn;draw();
        }
      };
    });
    document.getElementById("restart").append(button("重新开始",chess));
  }
}

/* 8. 中国象棋移动练习模式 */

function xiangqi(){
  const pieces=[
    "車","馬","象","士","將","士","象","馬","車",
    "","","","","","","","","",
    "","砲","","","","","","砲","",
    "卒","","卒","","卒","","卒","","卒",
    "","","","","","","","","",
    "","","","","","","","","",
    "兵","","兵","","兵","","兵","","兵",
    "","炮","","","","","","炮","",
    "","","","","","","","","",
    "车","马","相","仕","帅","仕","相","马","车"
  ];
  let board=[...pieces],turn=1,selected=null;

  function draw(){
    shell("🏯 中国象棋","双人棋子移动练习模式",`
      <h3 id="game-status" style="text-align:center">${turn===1?"红方":"黑方"}回合</h3>
      <div style="display:grid;grid-template-columns:repeat(9,1fr);gap:2px;background:#9b754b;padding:4px">
        ${board.map((p,i)=>`<button data-xq="${i}" style="aspect-ratio:1;padding:0;border:1px solid #a17a4b;border-radius:50%;background:#f0d8ac;color:${i<45?"#a22":"#222"};font-size:clamp(12px,4vw,22px)">${p}</button>`).join("")}
      </div>
      <p style="text-align:center;color:#aaa;font-size:11px">此版本为棋子移动练习，尚未实现完整中国象棋走棋规则和将军判定。</p>
      <div id="restart" style="text-align:center"></div>
    `);
    document.querySelectorAll("[data-xq]").forEach(b=>{
      b.onclick=()=>{
        const i=Number(b.dataset.xq);
        if(selected===null){
          if(!board[i])return;
          selected=i;status("已选中，请选择目标位置");
        }else{
          if(i===selected){selected=null;draw();return;}
          if(board[i]&&((i<45)===(selected<45))){
            selected=i;status("请选择己方棋子");return;
          }
          board[i]=board[selected];board[selected]="";
          selected=null;turn=3-turn;draw();
        }
      };
    });
    document.getElementById("restart").append(button("重新开始",xiangqi));
  }
  draw();
}

/* 9. 双人桌球：回合计分小游戏 */

function pool(){
  let score=[0,0],turn=0;

  function draw(){
    shell("🎱 双人桌球","轮流瞄准并击球，先获得5分获胜",`
      <h3 id="game-status" style="text-align:center">玩家${turn+1}击球</h3>
      <div style="background:#12664d;padding:22px 12px;border-radius:35px;border:7px solid #80522c;text-align:center">
        <div style="font-size:55px">🎱</div>
        <p style="color:white">球桌挑战</p>
        <div style="font-size:25px;color:white">${score[0]} : ${score[1]}</div>
      </div>
      <div style="text-align:center;margin-top:15px">
        <button class="game-action" id="hit">🎯 击球</button>
        <p id="pool-result"></p>
      </div>
      <div id="restart" style="text-align:center"></div>
    `);

    document.getElementById("hit").onclick=()=>{
      if(score.some(s=>s>=5))return;
      const hit=Math.random()<.65;
      if(hit)score[turn]++;
      document.getElementById("pool-result").textContent=hit?"🎉 进球！":"没进球，再接再厉！";
      if(score[turn]>=5)status("🎉 玩家"+(turn+1)+"获胜！");
      else{turn=1-turn;status("玩家"+(turn+1)+"击球");}
      document.getElementById("hit").disabled=score.some(s=>s>=5);
      document.getElementById("game-status").textContent=score.some(s=>s>=5)?"比赛结束":"玩家"+(turn+1)+"击球";
      document.querySelector("#pool-result").textContent+=` 比分：${score[0]} : ${score[1]}`;
    };
    document.getElementById("restart").append(button("重新比赛",pool));
  }
  draw();
}

/* 10. 乒乓球：双人反应计分 */

function pingpong(){
  let score=[0,0],turn=1;

  function draw(){
    shell("🏓 乒乓球","轮流击球，点击按钮争取得分，先得7分获胜",`
      <h3 id="game-status" style="text-align:center">玩家1发球</h3>
      <div style="background:#176d68;border-radius:18px;padding:35px 10px;text-align:center">
        <div style="font-size:65px">🏓</div>
        <div style="font-size:30px;color:white">${score[0]} : ${score[1]}</div>
        <p style="color:#d5ffff">双人乒乓挑战</p>
      </div>
      <div style="text-align:center;margin-top:18px">
        <button class="game-action" id="serve" style="font-size:18px">🏓 击球！</button>
        <p id="ping-result"></p>
      </div>
      <div id="restart" style="text-align:center"></div>
    `);

    document.getElementById("serve").onclick=()=>{
      if(score.some(s=>s>=7))return;
      const winner=Math.random()<.5?turn:3-turn;
      score[winner-1]++;
      document.querySelector("#ping-result").textContent="这一球玩家"+winner+"得分！";
      document.getElementById("serve").disabled=score.some(s=>s>=7);
      if(score.some(s=>s>=7)){
        status("🎉 玩家"+winner+"获胜！");
      }else{
        turn=3-turn;
        status("玩家"+turn+"发球");
      }
      document.getElementById("game-status").textContent=
        score.some(s=>s>=7)?"比赛结束":"玩家"+turn+"发球";
      document.querySelector("#ping-result").textContent+=` 比分 ${score[0]} : ${score[1]}`;
    };
    document.getElementById("restart").append(button("重新比赛",pingpong));
  }
  draw();
}

/* 邀请好友分享 */

document.getElementById("invite-button").onclick=async()=>{
  const data={
    title:"DUO PLAY 双人游戏乐园",
    text:"来和我一起玩双人小游戏！",
    url:location.href
  };
  if(navigator.share){
    try{await navigator.share(data);}catch(e){}
  }else{
    alert("请复制当前网页地址分享给好友。");
  }
};

document.getElementById("friends-nav").onclick=()=>{
  alert("好友实时房间功能正在开发中。");
};

document.getElementById("profile-nav").onclick=()=>{
  alert("个人中心正在开发中。");
};

renderGames();

/* DUO PLAY V5.0 - 在线五子棋 */
(() => {
  const URL = "https://qqdgamrffgoeffcmgyin.supabase.co";
  const KEY = "把你自己的Publishable key粘贴到这里";

  if (document.getElementById("duo-gomoku-entry")) return;

  const css = document.createElement("style");
  css.textContent = `
    #duo-gomoku-entry {
      position:fixed;right:18px;bottom:145px;z-index:9997;
      border:0;border-radius:30px;padding:14px 19px;
      background:#e7a83e;color:#191919;font-weight:bold;
      box-shadow:0 5px 18px #0003;
    }
    #duo-gomoku {
      display:none;position:fixed;inset:0;z-index:10000;
      overflow:auto;background:#111522;color:#fff;
      padding:16px;box-sizing:border-box;
      font-family:Arial,sans-serif;
    }
    #duo-gomoku .gm-wrap {
      max-width:540px;margin:12px auto;
      background:#20283a;border-radius:20px;padding:16px;
    }
    #duo-gomoku button,#duo-gomoku input {
      box-sizing:border-box;font-size:15px;border-radius:10px;
    }
    #duo-gomoku button {
      border:0;padding:12px;background:#e7a83e;
      color:#171717;font-weight:bold;
    }
    #duo-gomoku input {
      width:100%;padding:13px;margin:8px 0;
      border:1px solid #596176;background:#151b29;color:white;
    }
    #duo-gomoku .gm-wide {
      width:100%;margin:6px 0;
    }
    #duo-gomoku .gm-dark {
      background:#39445c;color:white;
    }
    #duo-gomoku-board {
      display:grid;grid-template-columns:repeat(15,minmax(0,1fr));
      width:min(92vw,480px);aspect-ratio:1;
      margin:16px auto;background:#d9ae68;
      border:5px solid #9a6d36;border-radius:5px;
      gap:0;padding:2px;box-sizing:border-box;
    }
    #duo-gomoku-board button {
      min-width:0;min-height:0;padding:0;
      border-radius:0;background:transparent;
      color:#151515;font-size:clamp(9px,2.8vw,17px);
      position:relative;font-weight:bold;
      border-right:1px solid #896b42;
      border-bottom:1px solid #896b42;
    }
    #duo-gomoku-board button.gm-black::after,
    #duo-gomoku-board button.gm-white::after {
      content:"";position:absolute;
      width:78%;height:78%;left:11%;top:11%;
      border-radius:50%;
    }
    #duo-gomoku-board button.gm-black::after {
      background:#171717;box-shadow:0 1px 3px #333;
    }
    #duo-gomoku-board button.gm-white::after {
      background:#fff;border:1px solid #777;
      box-sizing:border-box;box-shadow:0 1px 3px #555;
    }
    #duo-gomoku-status {
      text-align:center;min-height:25px;color:#f2cf83;
      line-height:1.6;
    }
    #duo-gomoku-info {text-align:center;line-height:1.8}
  `;
  document.head.appendChild(css);

  document.body.insertAdjacentHTML("beforeend", `
    <button id="duo-gomoku-entry">⚫ 在线五子棋</button>
    <div id="duo-gomoku">
      <div class="gm-wrap">
        <button class="gm-wide gm-dark" id="gm-close">返回游戏大厅</button>
        <h2 style="text-align:center">⚫ DUO PLAY 五子棋</h2>
        <p style="text-align:center">创建房间，邀请朋友在线对战</p>
        <button class="gm-wide" id="gm-create">创建五子棋房间</button>
        <input id="gm-code-input" maxlength="8"
          placeholder="输入好友的8位房间号">
        <button class="gm-wide" id="gm-join">加入好友房间</button>
        <p id="duo-gomoku-info">尚未加入房间</p>
        <button class="gm-wide gm-dark" id="gm-copy">复制房间号</button>
        <p id="duo-gomoku-status">等待创建或加入房间</p>
        <div id="duo-gomoku-board"></div>
        <button class="gm-wide" id="gm-reset">重新开始（仅房主）</button>
      </div>
    </div>
  `);

  const $ = id => document.getElementById(id);
  const panel = $("duo-gomoku");
  const board = $("duo-gomoku-board");
  const status = $("duo-gomoku-status");
  const info = $("duo-gomoku-info");

  let client = null;
  let channel = null;
  let room = "";
  let role = "";
  let state = newGame();

  function newGame() {
    return {
      cells: Array(225).fill(""),
      turn: "B",
      winner: ""
    };
  }

  function setStatus(message) {
    status.textContent = message;
  }

  function render() {
    board.innerHTML = "";

    state.cells.forEach((piece, index) => {
      const cell = document.createElement("button");
      if (piece === "B") cell.className = "gm-black";
      if (piece === "W") cell.className = "gm-white";

      cell.setAttribute("aria-label",
        "第" + (Math.floor(index / 15) + 1) +
        "行第" + (index % 15 + 1) + "列");

      cell.onclick = () => makeMove(index);
      board.appendChild(cell);
    });

    const myPiece = role === "host" ? "B" : "W";

    if (state.winner === "DRAW") {
      setStatus("平局！房主可以重新开始");
    } else if (state.winner) {
      setStatus((state.winner === "B" ? "黑棋" : "白棋") +
        "获胜！房主可以重新开始");
    } else {
      setStatus(
        "你是" + (myPiece === "B" ? "黑棋" : "白棋") +
        "｜当前：" + (state.turn === "B" ? "黑棋" : "白棋") +
        (state.turn === myPiece ? "｜轮到你了" : "｜等待对方落子")
      );
    }
  }

  function validState(value) {
    return value &&
      Array.isArray(value.cells) &&
      value.cells.length === 225 &&
      value.cells.every(x => x === "" || x === "B" || x === "W") &&
      (value.turn === "B" || value.turn === "W") &&
      (value.winner === "" || value.winner === "B" ||
       value.winner === "W" || value.winner === "DRAW");
  }

  function hasFive(index, piece) {
    const row = Math.floor(index / 15);
    const col = index % 15;
    const directions = [[1,0],[0,1],[1,1],[1,-1]];

    return directions.some(([dr, dc]) => {
      let count = 1;

      for (const sign of [-1, 1]) {
        let r = row + dr * sign;
        let c = col + dc * sign;

        while (
          r >= 0 && r < 15 &&
          c >= 0 && c < 15 &&
          state.cells[r * 15 + c] === piece
        ) {
          count++;
          r += dr * sign;
          c += dc * sign;
        }
      }
      return count >= 5;
    });
  }

  async function broadcastState() {
    if (!channel) return;
    await channel.send({
      type: "broadcast",
      event: "gomoku_state",
      payload: state
    });
  }

  async function makeMove(index) {
    if (!channel || state.winner || state.cells[index]) return;

    const mine = role === "host" ? "B" : "W";
    if (state.turn !== mine) return;

    state.cells[index] = mine;

    if (hasFive(index, mine)) {
      state.winner = mine;
    } else if (state.cells.every(Boolean)) {
      state.winner = "DRAW";
    } else {
      state.turn = mine === "B" ? "W" : "B";
    }

    render();
    await broadcastState();
  }

  async function connect(code, myRole) {
    try {
      if (KEY.includes("把你自己的")) {
        alert("请先把自己的 Publishable key 填入代码。");
        return;
      }

      if (channel && client) {
        await client.removeChannel(channel);
        channel = null;
      }

      room = code;
      role = myRole;
      state = newGame();

      setStatus("正在连接房间……");
      info.textContent = "房间号：" + room;

      if (!window.supabase) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src =
            "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
          script.onload = resolve;
          script.onerror = () => reject(
            new Error("联机组件加载失败")
          );
          document.head.appendChild(script);
        });
      }

      client = window.supabase.createClient(URL, KEY);

      channel = client.channel("duoplay-gomoku-" + room, {
        config: { broadcast: { self: false } }
      });

      channel
        .on("broadcast", { event: "gomoku_state" }, message => {
          if (validState(message.payload)) {
            state = message.payload;
            render();
          }
        })
        .on("broadcast", { event: "gomoku_hello" }, async () => {
          if (role === "host") await broadcastState();
        })
        .subscribe(async connection => {
          if (connection === "SUBSCRIBED") {
            setStatus("🟢 已连接，等待好友");

            if (role === "guest") {
              await channel.send({
                type: "broadcast",
                event: "gomoku_hello",
                payload: { joined: true }
              });
            }
            render();
          } else if (
            connection === "CHANNEL_ERROR" ||
            connection === "TIMED_OUT"
          ) {
            setStatus("连接失败，请检查网络和密钥");
          }
        });
    } catch (error) {
      setStatus("连接出错：" + error.message);
    }
  }

  $("duo-gomoku-entry").onclick = () => {
    panel.style.display = "block";
  };

  $("gm-close").onclick = () => {
    panel.style.display = "none";
  };

  $("gm-create").onclick = () => {
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    const code = Array.from(bytes)
      .map(x => x.toString(16).padStart(2, "0"))
      .join("").toUpperCase();

    connect(code, "host");
  };

  $("gm-join").onclick = () => {
    const code = $("gm-code-input").value.trim().toUpperCase();

    if (!/^[A-F0-9]{8}$/.test(code)) {
      alert("请输入8位正确的房间号");
      return;
    }

    connect(code, "guest");
  };

  $("gm-copy").onclick = async () => {
    if (!room) {
      alert("请先创建或加入房间");
      return;
    }

    try {
      await navigator.clipboard.writeText(room);
      setStatus("房间号已复制：" + room);
    } catch {
      prompt("请复制房间号：", room);
    }
  };

  $("gm-reset").onclick = async () => {
    if (role !== "host" || !channel) {
      alert("只有已连接的房主可以重新开始");
      return;
    }

    state = newGame();
    render();
    await broadcastState();
  };

  render();
})();
