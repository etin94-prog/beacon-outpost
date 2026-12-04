// Uniform-cost four-neighbour search. Uses extracted collision bytes, never pixels.
// Occupied cells are supplied anew each decision; dead units do not block paths.
export function findPath(block,start,target,occupied=new Set(),radius=1){
 const width=128,height=256,count=width*height;
 const valid=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<width&&y>=0&&y<height;
 if(!valid(start.x,start.y)||!valid(target.x,target.y))return null;
 const origin=start.y*width+start.x;
 if(block[origin]!==0)return null;
 const reached=i=>Math.abs(i%width-target.x)+Math.abs(Math.floor(i/width)-target.y)<=radius;
 if(reached(origin))return [];
 const parent=new Int32Array(count);parent.fill(-1);parent[origin]=origin;
 const queue=new Int32Array(count);queue[0]=origin;let head=0,tail=1;
 while(head<tail){
  const cell=queue[head++],x=cell%width,y=Math.floor(cell/width);
  // Fixed tie order makes saves and replays deterministic without consuming RNG.
  for(const [nx,ny] of [[x+1,y],[x,y+1],[x-1,y],[x,y-1]]){
   if(!valid(nx,ny))continue;const next=ny*width+nx;
   if(parent[next]!==-1||block[next]!==0||occupied.has(next))continue;
   parent[next]=cell;
   if(reached(next)){const path=[];for(let n=next;n!==origin;n=parent[n])path.push({x:n%width,y:Math.floor(n/width)});return path.reverse();}
   queue[tail++]=next;
  }
 }
 return null;
}
// Multi-goal BFS for footprint-aware melee contact. Same fixed tie order.
export function findPathToGoals(block,start,goals){
 const valid=p=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<128&&p.y>=0&&p.y<256;
 if(!valid(start))return null;const origin=start.y*128+start.x;if(block[origin])return null;
 const targets=new Set(goals.filter(p=>valid(p)&&!block[p.y*128+p.x]).map(p=>p.y*128+p.x));if(targets.has(origin))return [];if(!targets.size)return null;
 const parent=new Int32Array(32768).fill(-1),queue=new Int32Array(32768);parent[origin]=origin;queue[0]=origin;let head=0,tail=1;
 while(head<tail){const at=queue[head++],x=at%128,y=at>>7;for(const [nx,ny]of[[x+1,y],[x,y+1],[x-1,y],[x,y-1]]){
  if(nx<0||ny<0||nx>=128||ny>=256)continue;const next=ny*128+nx;if(parent[next]!==-1||block[next])continue;parent[next]=at;
  if(targets.has(next)){const path=[];for(let n=next;n!==origin;n=parent[n])path.push({x:n%128,y:n>>7});return path.reverse();}queue[tail++]=next;
 }}return null;
}
//Equivalent to testing each goal with findPath(radius0), keeping the first
//shortest nonempty route. One breadth-first search instead of up to16 searches.
export function findPathToOrderedGoals(block,start,goals){
 const valid=p=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<128&&p.y<256;
 if(!valid(start))return null;const origin=start.y*128+start.x;if(block[origin])return null;
 const ranks=new Map();goals.forEach((p,i)=>{if(valid(p)){const at=p.y*128+p.x;if(at!==origin&&!block[at]&&!ranks.has(at))ranks.set(at,i);}});if(!ranks.size)return null;
 const parent=new Int32Array(32768).fill(-1),depth=new Int16Array(32768),queue=new Int32Array(32768);queue[0]=origin;parent[origin]=origin;let head=0,tail=1,best=-1,bestDepth=32767,bestRank=Infinity;
 while(head<tail){const at=queue[head++];if(depth[at]>=bestDepth)break;const x=at%128,y=at>>7;
  for(const [nx,ny]of[[x+1,y],[x,y+1],[x-1,y],[x,y-1]]){if(nx<0||ny<0||nx>=128||ny>=256)continue;const n=ny*128+nx;if(block[n]||parent[n]!==-1)continue;parent[n]=at;depth[n]=depth[at]+1;queue[tail++]=n;
   if(ranks.has(n)&&ranks.get(n)<bestRank){best=n;bestDepth=depth[n];bestRank=ranks.get(n);}
  }
 }
 if(best<0)return null;const path=[];for(let n=best;n!==origin;n=parent[n])path.push({x:n%128,y:n>>7});return path.reverse();
}
