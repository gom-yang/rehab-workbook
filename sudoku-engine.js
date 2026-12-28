/* Offline Sudoku generator and deterministic logical difficulty classifier. */
"use strict";
const SudokuEngine = (() => {
  const models = {};
  const pop = Array.from({length:512}, (_,i)=>i.toString(2).replace(/0/g,"").length);
  const digit = bit => 32-Math.clz32(bit);
  function shuffle(a) { for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
  function model(n) {
    if(models[n]) return models[n];
    const w=n===4?2:3,h=n/w, len=n*n, all=(1<<n)-1;
    const rows=Array.from({length:n},(_,r)=>Array.from({length:n},(_,c)=>r*n+c));
    const cols=Array.from({length:n},(_,c)=>Array.from({length:n},(_,r)=>r*n+c));
    const boxOf=i=>Math.floor(Math.floor(i/n)/h)*(n/w)+Math.floor(i%n/w);
    const boxes=Array.from({length:n},(_,b)=>Array.from({length:len},(_,i)=>i).filter(i=>boxOf(i)===b));
    const units=[...rows,...cols,...boxes], peers=Array.from({length:len},(_,i)=>[...new Set([...rows[Math.floor(i/n)],...cols[i%n],...boxes[boxOf(i)]])].filter(j=>i!==j));
    return models[n]={n,w,h,len,all,rows,cols,boxes,units,peers,boxOf};
  }
  function search(input, n, limit=2, random=false) {
    const m=model(n), a=Array.from(input,Number), rows=new Int32Array(n), cols=new Int32Array(n), boxes=new Int32Array(n);
    let count=0, solution;
    for(let i=0;i<m.len;i++) if(a[i]){
      const r=Math.floor(i/n),c=i%n,b=m.boxOf(i),v=1<<(a[i]-1);
      if(a[i]<1||a[i]>n||((rows[r]|cols[c]|boxes[b])&v)) return {count:0};
      rows[r]|=v; cols[c]|=v; boxes[b]|=v;
    }
    function rec(){
      let best=-1, mask=0, min=n+1;
      for(let i=0;i<m.len;i++) if(!a[i]){
        const v=m.all&~(rows[Math.floor(i/n)]|cols[i%n]|boxes[m.boxOf(i)]), k=pop[v];
        if(!k) return;
        if(k<min){best=i;mask=v;min=k;if(k===1)break;}
      }
      if(best<0){count++; if(!solution)solution=a.slice();return;}
      let choices=[];for(let bits=mask;bits;bits&=bits-1)choices.push(bits&-bits);
      if(random)shuffle(choices);
      const r=Math.floor(best/n),c=best%n,b=m.boxOf(best);
      for(const v of choices){a[best]=digit(v); rows[r]|=v;cols[c]|=v;boxes[b]|=v;rec();a[best]=0;rows[r]^=v;cols[c]^=v;boxes[b]^=v;if(count>=limit)return;}
    }
    rec();return {count,solution};
  }
  // 1 naked single; 2 hidden single; 3 locked candidates / naked pairs;
  // 4 naked triples / X-wing. 0 means unsolved by these techniques.
  function classify(input,n) {
    const m=model(n), a=Array.from(input,Number), cand=a.map((v,i)=>v?0:m.all&~m.peers[i].reduce((s,j)=>s|(a[j]?1<<(a[j]-1):0),0));
    let tier=1, steps=[0,0,0,0,0];
    function put(i,bit,t){a[i]=digit(bit);cand[i]=0;for(const j of m.peers[i])cand[j]&=~bit;tier=Math.max(tier,t);steps[t]++;}
    function remove(indices,bits){let changed=false;for(const i of indices)if(cand[i]&bits){cand[i]&=~bits;changed=true;}return changed;}
    function hidden(){
      for(const unit of m.units){let seen=0, repeated=0;for(const i of unit){repeated|=seen&cand[i];seen|=cand[i];}
        const once=seen&~repeated;if(once){const v=once&-once;put(unit.find(i=>cand[i]&v),v,2);return true;}}
      return false;
    }
    function locked(){
      for(const box of m.boxes)for(let bit=1;bit<=m.all;bit<<=1){
        const cells=box.filter(i=>cand[i]&bit);if(cells.length<2)continue;
        const r=Math.floor(cells[0]/n),c=cells[0]%n,b=m.boxOf(cells[0]);
        if(cells.every(i=>Math.floor(i/n)===r)&&remove(m.rows[r].filter(i=>m.boxOf(i)!==b),bit))return true;
        if(cells.every(i=>i%n===c)&&remove(m.cols[c].filter(i=>m.boxOf(i)!==b),bit))return true;
      }
      for(const unit of [...m.rows,...m.cols])for(let bit=1;bit<=m.all;bit<<=1){
        const cells=unit.filter(i=>cand[i]&bit);if(cells.length<2)continue;const b=m.boxOf(cells[0]);
        if(cells.every(i=>m.boxOf(i)===b)&&remove(m.boxes[b].filter(i=>!unit.includes(i)),bit))return true;
      }return false;
    }
    function subset(k){
      for(const unit of m.units){const cells=unit.filter(i=>pop[cand[i]]>=2&&pop[cand[i]]<=k);
        for(let x=0;x<cells.length;x++)for(let y=x+1;y<cells.length;y++){
          const i=cells[x],j=cells[y],bits=cand[i]|cand[j];
          if(k===2){if(pop[bits]===2&&remove(unit.filter(p=>p!==i&&p!==j),bits))return true;}
          else if(pop[bits]<=3)for(let z=y+1;z<cells.length;z++){const l=cells[z],v=bits|cand[l];if(pop[v]===3&&remove(unit.filter(p=>p!==i&&p!==j&&p!==l),v))return true;}
        }
      }return false;
    }
    function xwing(){
      for(const transpose of [false,true])for(let bit=1;bit<=m.all;bit<<=1){
        const units=transpose?m.cols:m.rows, perpendicular=transpose?m.rows:m.cols;
        const indexes=units.map(u=>u.map((i,j)=>cand[i]&bit?j:-1).filter(j=>j>=0));
        for(let x=0;x<n;x++)if(indexes[x].length===2)for(let y=x+1;y<n;y++)if(indexes[y].length===2&&indexes[x][0]===indexes[y][0]&&indexes[x][1]===indexes[y][1]){
          if(remove(indexes[x].flatMap(j=>perpendicular[j].filter((_,k)=>k!==x&&k!==y)),bit))return true;
        }
      }return false;
    }
    for(let iteration=0;iteration<600;iteration++){
      if(a.every(Boolean))return {tier,steps,solution:a};
      if(a.some((v,i)=>!v&&!cand[i]))break;
      const i=cand.findIndex(v=>pop[v]===1);
      if(i>=0){put(i,cand[i],1);continue;}
      if(hidden())continue;
      if(locked()||subset(2)){tier=Math.max(tier,3);steps[3]++;continue;}
      if(subset(3)||xwing()){tier=4;steps[4]++;continue;}
      break;
    }return {tier:0,steps};
  }
  function signature(p){const map=new Map();return Array.from(p,String).map(v=>v==="0"?v:(map.has(v)?map.get(v):(map.set(v,String(map.size+1)),map.get(v)))).join("");}
  function generate(level, attempts=1000) {
    const n=[4,6,9,9,9,9][level], target=[1,1,1,2,3,4][level], min=[5,15,35,25,23,23][level], max=[10,23,48,37,34,32][level];
    for(let t=0;t<attempts;t++){
      const solution=search(Array(n*n).fill(0),n,1,true).solution, clues=solution.slice();
      let left=clues.length;
      for(const i of shuffle(Array.from({length:clues.length},(_,i)=>i))){
        if(left<=min)break;
        const old=clues[i];clues[i]=0;
        if(search(clues,n).count!==1){clues[i]=old;continue;}
        left--;
        if(left<=max){const result=classify(clues,n);if(result.tier===target)return {clues,solution};}
      }
    }return null;
  }
  return {search,classify,generate,signature};
})();
if(typeof module!=="undefined")module.exports=SudokuEngine;
