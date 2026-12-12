/* Ultimate 3x3 Tic-Tac-Toe - deterministic, host-authoritative rules. */
(function(root){
  'use strict';
  const WIN_LINES = Object.freeze([[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]);
  const isIndex=i=>Number.isInteger(i)&&i>=0&&i<9;
  function winLine(cells){
    for(const line of WIN_LINES){
      const value=cells[line[0]];
      if((value===1||value===2)&&line.every(i=>cells[i]===value))return {winner:value,line:[...line]};
    }
    return null;
  }
  function initial(players, phase='playing'){
    return {version:1,phase,players:[
      {name:String(players?.[0]?.name||'Player 1').slice(0,24)},
      {name:String(players?.[1]?.name||'Player 2').slice(0,24)}
    ],boards:Array.from({length:9},()=>Array(9).fill(0)),owners:Array(9).fill(0),
    forced:null,turn:1,winner:0,winLine:null,revision:0,history:[],scores:{1:0,2:0,draws:0}};
  }
  function isLegal(g,board,cell,player=g?.turn){
    return !!g&&g.phase==='playing'&&g.winner===0&&
      (player===1||player===2)&&player===g.turn&&isIndex(board)&&isIndex(cell)&&
      Array.isArray(g.boards?.[board])&&g.owners?.[board]===0&&g.boards[board][cell]===0&&
      (g.forced===null||g.owners[g.forced]!==0||g.forced===board);
  }
  function moves(g){
    if(!g||g.phase!=='playing'||g.winner!==0)return [];
    const allowed=(g.forced!==null&&g.owners[g.forced]===0)?[g.forced]:[0,1,2,3,4,5,6,7,8].filter(i=>g.owners[i]===0);
    return allowed.flatMap(b=>g.boards[b].flatMap((v,c)=>v===0?[{board:b,cell:c}]:[]));
  }
  function play(g,board,cell,player=g?.turn){
    if(!isLegal(g,board,cell,player))return null;
    const next={...g,boards:g.boards.map((b,i)=>i===board?b.slice():b),
      owners:g.owners.slice(),history:g.history.slice(),revision:g.revision+1,winLine:null};
    next.boards[board][cell]=player;
    const small=winLine(next.boards[board]);
    if(small)next.owners[board]=player;
    else if(next.boards[board].every(Boolean))next.owners[board]=-1;
    const big=winLine(next.owners);
    if(big){
      next.winner=big.winner;next.winLine=big.line;next.phase='finished';next.scores={...g.scores,[big.winner]:(g.scores[big.winner]||0)+1};
      next.forced=null;
    }else if(next.owners.every(x=>x!==0)){
      next.winner=-1;next.phase='finished';next.forced=null;next.scores={...g.scores,draws:(g.scores.draws||0)+1};
    }else{
      next.forced=next.owners[cell]===0?cell:null;
      next.turn=player===1?2:1;
    }
    next.history.push({player,board,cell,claimed:small?board:null,forced:next.forced});
    return next;
  }
  function rematch(g){
    if(!g||g.phase!=='finished')return null;
    const next=initial(g.players);
    next.revision=g.revision+1;
    next.scores={...g.scores};
    return next;
  }
  function isSnapshot(data){
    return !!data&&data.version===1&&
      ['lobby','playing','finished'].includes(data.phase)&&
      Array.isArray(data.boards)&&data.boards.length===9&&data.boards.every(b=>Array.isArray(b)&&b.length===9&&b.every(c=>c===0||c===1||c===2))&&
      Array.isArray(data.owners)&&data.owners.length===9&&data.owners.every(c=>[-1,0,1,2].includes(c))&&
      Array.isArray(data.players)&&data.players.length===2&&
      Number.isSafeInteger(data.revision)&&data.revision>=0&&
      [1,2].includes(data.turn)&&
      (data.forced===null||isIndex(data.forced))&&
      [-1,0,1,2].includes(data.winner)&&Array.isArray(data.history)&&data.history.length<=81&&
      data.scores&&[data.scores[1],data.scores[2],data.scores.draws].every(v=>Number.isSafeInteger(v)&&v>=0);
  }
  root.UltimateTicTacToeRules=Object.freeze({WIN_LINES,winLine,initial,isLegal,moves,play,rematch,isSnapshot});
})(typeof window!=='undefined'?window:globalThis);
