import {findPath} from './src/pathfinding.mjs';
import {installDirectionPad} from './src/direction-pad.mjs';
import {readCampaignSave, writeCampaignSave} from './src/campaign-storage.mjs';

const width = 11;
const height = 8;
const cell = 40;
const walls = new Set(['3,2','3,3','3,4','3,5','7,1','7,2','7,3','7,4','5,5','6,5','7,5']);
const beacon = {x:9,y:0};
const origin = {x:1,y:7};
const starts = [{x:8,y:3},{x:9,y:1}];
const key = ({x,y}) => x + ',' + y;
const distance = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const index = ({x,y}) => y*128+x;
const walkable = ({x,y}) => x>=0 && y>=0 && x<width && y<height && !walls.has(x+','+y);
const grid = new Uint8Array(128*256).fill(1);
for(let y=0;y<height;y++) for(let x=0;x<width;x++) if(walkable({x,y})) grid[index({x,y})]=0;
const start = () => ({player:{...origin,hp:10}, enemies:starts.map(p=>({...p,hp:2})), turn:0, won:false});
const directions = {ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowRight:[1,0]};
const canvas = document.querySelector('#field');
const ctx = canvas.getContext('2d');
const status = document.querySelector('#status');
const saveKey = 'beacon-outpost-v1';
let state = start();
let message = '';
const keyboard = new Set();
const active = () => state.player.hp>0 && !state.won;
let repeatAfter = 0;
const pad = installDirectionPad(document.querySelector('#pad'),active,key => {
  repeatAfter = performance.now()+210;
  move(directions[key]);
});
const enemies = () => state.enemies.filter(e=>e.hp>0);

function render() {
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    ctx.fillStyle=walls.has(key({x,y}))?'#53647b':(x+y)%2?'#25394b':'#203243';
    ctx.fillRect(x*cell,y*cell,cell-1,cell-1);
  }
  const badge = (p,fill,label) => {
    ctx.fillStyle=fill;
    ctx.beginPath();
    ctx.arc(p.x*cell+20,p.y*cell+20,15,0,2*Math.PI);
    ctx.fill();
    ctx.fillStyle='#16202a';
    ctx.font='bold 15px system-ui';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(label,p.x*cell+20,p.y*cell+20);
  };
  badge(beacon,'#ffcc73','◆');
  for(const e of enemies()) badge(e,'#f59284',e.hp);
  badge(state.player,'#81dbc5',state.player.hp);
  status.textContent=state.won?'봉화에 불을 붙였습니다. 임무 완료!':state.player.hp===0?'부대가 쓰러졌습니다. 다시 시작하거나 불러오세요.':
    (message?message+' · ':'')+'체력 '+state.player.hp+'/10 · 남은 적 '+enemies().length;
}
function advance() {
  state.turn++;
  for(const e of enemies()) {
    if(distance(e,state.player)===1) {
      state.player.hp=Math.max(0,state.player.hp-1);
      continue;
    }
    if(state.turn%2!==0 || distance(e,state.player)>5) continue;
    const occupied=new Set(enemies().filter(other=>other!==e).map(index));
    const step=findPath(grid,e,state.player,occupied,1)?.[0];
    if(step) Object.assign(e,step);
  }
  if(state.player.hp>0 && !enemies().length && distance(state.player,beacon)===0) state.won=true;
  render();
}
function move(direction) {
  if(!direction || !active()) return;
  const [dx,dy]=direction;
  const p={x:state.player.x+dx,y:state.player.y+dy};
  if(!walkable(p) || enemies().some(e=>distance(e,p)===0)) return;
  Object.assign(state.player,p);
  message='';
  advance();
}
function strike() {
  const enemy=enemies().find(e=>distance(e,state.player)===1);
  if(!active()) return;
  if(!enemy) {message='인접한 적이 없습니다';render();return;}
  enemy.hp--;
  message='공격 성공';
  advance();
}
function validState(s) {
  const validActor=(p,max)=>p && Number.isInteger(p.x) && Number.isInteger(p.y) && walkable(p) &&
    Number.isInteger(p.hp) && p.hp>=0 && p.hp<=max;
  return s && validActor(s.player,10) && Array.isArray(s.enemies) && s.enemies.length===2 &&
    s.enemies.every(e=>validActor(e,2)) && Number.isInteger(s.turn) && s.turn>=0 && typeof s.won==='boolean';
}
function clearInput() {keyboard.clear();pad.clear();}
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',clearInput);
window.addEventListener('keydown',event=>{
  if(Object.hasOwn(directions,event.code)) {event.preventDefault();keyboard.add(event.code);}
  if(event.code==='Space' && event.target.tagName!=='BUTTON') {event.preventDefault();if(!event.repeat) strike();}
});
window.addEventListener('keyup',event=>keyboard.delete(event.code));
document.querySelector('#strike').onclick=strike;
document.querySelector('#reset').onclick=()=>{clearInput();state=start();message='';render();};
document.querySelector('#save').onclick=async()=>{
  try {await writeCampaignSave(saveKey,JSON.stringify(state)); message='저장했습니다';}
  catch {message='저장할 수 없습니다';}
  render();
};
document.querySelector('#load').onclick=async()=>{
  try {
    const raw=await readCampaignSave(saveKey);
    if(!raw) {message='저장 기록이 없습니다';render();return;}
    const next=JSON.parse(raw);
    if(!validState(next)) throw Error('Invalid save');
    clearInput();
    state=next;message='불러왔습니다';
  } catch {message='불러올 수 없습니다';}
  render();
};
for(const b of document.querySelectorAll('#pad button')) {
  b.addEventListener('click',event=>{if(event.detail===0) move(directions[b.dataset.direction]);});
}
setInterval(()=>{
  if(document.hidden) return;
  const touch=pad.current();
  if(touch && performance.now()<repeatAfter) return;
  move(directions[touch??[...keyboard].at(-1)]);
},130);
render();
